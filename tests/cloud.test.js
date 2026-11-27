// Cloud mode end-to-end: the real browser store talks to the real gas/Cloud.gs running on an in-memory fake Google Sheet.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { freshApp } = require("./helpers");

const URL = "https://script.google.com/macros/s/AKfyTEST123/exec", TOKEN = "erp-test-token-1";

/* ---- a tiny Google Sheet: rows are arrays, row 1 = header ---- */
function fakeSheet(name) {
  const rows = [];
  const sh = {
    name, rows,
    getName: () => name,
    getLastRow: () => rows.length,
    setFrozenRows() {},
    appendRow: r => { rows.push(r.slice()); },
    deleteRow: r => { rows.splice(r - 1, 1); },
    getRange: (r, c, nr, nc) => ({
      getValues: () => rows.slice(r - 1, r - 1 + (nr || 1)).map(x => x.slice(c - 1, c - 1 + (nc || 1)).map(v => (v === undefined ? "" : v))),
      setValues: v => v.forEach((line, i) => { const at = r - 1 + i; while (rows.length <= at) rows.push([]); line.forEach((val, j) => { rows[at][c - 1 + j] = val; }); })
    })
  };
  return sh;
}
function fakeGas() {
  const sheets = {}, props = {}, calls = [];
  const ss = { getName: () => "ST ERP DB", getUrl: () => "https://docs.google.com/x", getId: () => "ss1",
    getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = fakeSheet(n)), getSheets: () => Object.values(sheets) };
  const ctx = {
    console, JSON, Date, Math, Object, Array, String, Number,
    SpreadsheetApp: { getActiveSpreadsheet: () => ss, openById: () => ss, create: () => ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = v; }, deleteProperty: k => { delete props[k]; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: "json" }, createTextOutput: t => ({ t, setMimeType() { return this; } }) },
    Utilities: { getUuid: () => "11111111-2222-3333-4444-555555555555" },
    Logger: { log() {} }
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "gas", "Cloud.gs"), "utf8"), ctx, { filename: "Cloud.gs" });
  props.ERP_TOKEN = TOKEN;
  let down = false;
  const fetch = async (url, init) => {
    if (down) throw new Error("Failed to fetch");
    assert.equal(url, URL);
    const body = JSON.parse(init.body); calls.push(body.action + (body.action === "batch" ? ":" + body.payload.ops.length : ""));
    const out = ctx.doPost({ postData: { contents: init.body } }).t;
    return { text: async () => out };
  };
  return { ctx, sheets, props, calls, fetch, setDown: v => { down = v; } };
}
const settle = async () => { for (let i = 0; i < 20; i++) await new Promise(r => setImmediate(r)); };
async function cloudApp(g, mem) {
  mem = mem || {};
  mem.laobooks_cloud = JSON.stringify({ url: URL, token: TOKEN });
  const c = await freshApp({ mem, beforeBoot: ctx => { ctx.fetch = g.fetch; ctx.setTimeout = (fn) => setImmediate(fn); } });
  await settle();
  return c;
}
const rowsOf = (g, name) => (g.sheets[name] ? g.sheets[name].rows.slice(1).map(r => JSON.parse(r[1])) : []);

test("server refuses a wrong or missing token", () => {
  const g = fakeGas();
  const r = JSON.parse(g.ctx.doPost({ postData: { contents: JSON.stringify({ action: "loadAll", token: "nope" }) } }).t);
  assert.equal(r.ok, false); assert.equal(r.error, "token");
  const r2 = JSON.parse(g.ctx.doPost({ postData: { contents: JSON.stringify({ action: "loadAll" }) } }).t);
  assert.equal(r2.ok, false);
});

test("a new cloud company: chart of accounts goes up in a few batches, no sample (demo) data", async () => {
  const g = fakeGas();
  const c = await cloudApp(g);
  assert.equal(c.Store.mode, "cloud");
  assert.ok(rowsOf(g, "accounts").length > 20, "accounts uploaded");
  assert.equal(rowsOf(g, "items").length, 0, "no sample items in a real company");
  assert.equal(rowsOf(g, "customers").length, 0);
  assert.ok(g.calls.filter(x => x.startsWith("batch")).length <= 5, "batched: " + g.calls.join(","));
  assert.equal(c.Store.cloudInfo().pending, 0);
});

test("insert / update / remove reach the Sheet in order, and a second browser sees the same data", async () => {
  const g = fakeGas();
  const c = await cloudApp(g);
  const cu = c.Store.insert("customers", { name: "ຮ້ານ A", phone: "020" });
  c.Store.update("customers", cu.id, { phone: "021" });
  const tmp = c.Store.insert("customers", { name: "ລຶບ" });
  c.Store.remove("customers", tmp.id);
  await settle();
  const rs = rowsOf(g, "customers");
  assert.equal(rs.length, 1); assert.equal(rs[0].phone, "021");
  // nested values survive (arrays / numbers)
  c.Store.insert("items", { name: "ແຫວນ", price: 1500000, tags: ["gold", "18k"], meta: { w: 3.5 } });
  await settle();
  const it = rowsOf(g, "items")[0]; assert.deepEqual(it.tags, ["gold", "18k"]); assert.equal(it.meta.w, 3.5); assert.equal(it.price, 1500000);
  const c2 = await cloudApp(g);
  assert.equal(c2.Store.all("customers").length, 1);
  assert.equal(c2.Store.all("customers")[0].phone, "021");
  assert.equal(c2.Store.all("accounts").length, c.Store.all("accounts").length, "no duplicate accounts on the 2nd open");
  assert.equal(rowsOf(g, "accounts").length, c.Store.all("accounts").length);
});

test("offline: changes wait in the queue (kept across a reload) and go up when the server is back", async () => {
  const g = fakeGas(), mem = {};
  const c = await cloudApp(g, mem);
  g.setDown(true);
  c.Store.insert("vendors", { name: "ຜູ້ສະໜອງ ຄຳ" });
  await settle();
  assert.equal(c.Store.cloudInfo().pending, 1);
  assert.ok(c.Store.cloudInfo().error);
  assert.equal(rowsOf(g, "vendors").length, 0);
  // reload while still offline is impossible (loadAll fails) → once back, the reloaded page re-sends the waiting change
  g.setDown(false);
  const c2 = await cloudApp(g, mem);
  assert.equal(c2.Store.all("vendors").length, 1, "the waiting change shows after reload");
  await settle();
  assert.equal(rowsOf(g, "vendors").length, 1);
  assert.equal(c2.Store.cloudInfo().pending, 0);
});

test("a journal posted in cloud mode is balanced in the Sheet", async () => {
  const g = fakeGas();
  const c = await cloudApp(g);
  const A = code => code;
  c.Acc.postJournal({ date: "2026-11-27", source_type: "MANUAL", memo: "ທຶນນາຍທຸນ", lines: [{ account: A("1100"), debit: 50000000, credit: 0 }, { account: A("3100"), debit: 0, credit: 50000000 }] });
  await settle();
  const L = rowsOf(g, "journal_lines");
  assert.equal(L.reduce((s, l) => s + (+l.debit || 0), 0), 50000000);
  assert.equal(L.reduce((s, l) => s + (+l.credit || 0), 0), 50000000);
});

test("cloudConnect: checks the URL shape and the token, uploads only into an empty Sheet", async () => {
  const g = fakeGas();
  const c = await freshApp({ beforeBoot: ctx => { ctx.fetch = g.fetch; ctx.setTimeout = fn => setImmediate(fn); } });
  await assert.rejects(c.Store.cloudConnect("https://evil.example/exec", TOKEN), /URL/);
  await assert.rejects(c.Store.cloudConnect(URL, "bad"), /ERP_TOKEN/);
  const n = c.Store.all("accounts").length;
  const r = await c.Store.cloudConnect(URL, TOKEN, { upload: true });
  assert.equal(r.remoteRows, 0);
  assert.equal(rowsOf(g, "accounts").length, n);
  await assert.rejects(c.Store.cloudConnect(URL, TOKEN, { upload: true }), /ມີຂໍ້ມູນແລ້ວ/);
});

test("POS link: Apps Script /exec URL gets ?hq=acct (no slash); server URL keeps /?hq=acct", async () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "js", "posin.js"), "utf8");
  assert.match(src, /\/exec\$\/\.test\(lk\.url\) \? lk\.url \+ "\?" : lk\.url \+ "\/\?"/);
});

test("a server without 'batch' (company server / older Apps Script) gets the same changes one call at a time, in order", async () => {
  const calls = [], rows = {};
  const c = await freshApp({ beforeBoot: ctx => {
    ctx.ERP_CONFIG.APPS_SCRIPT_URL = "https://example.invalid/exec";
    ctx.setTimeout = fn => setImmediate(fn);
    ctx.fetch = async (url, init) => {
      const { action, payload } = JSON.parse(init.body); calls.push(action);
      if (action === "loadAll") return { text: async () => JSON.stringify({ ok: true, data: {} }) };
      if (action === "batch") return { text: async () => JSON.stringify({ ok: false, error: "action" }) };
      if (action === "append") (rows[payload.sheet] = rows[payload.sheet] || {})[payload.row.id] = payload.row;
      if (action === "remove") delete (rows[payload.sheet] || {})[payload.id];
      return { text: async () => JSON.stringify({ ok: true, data: null }) };
    };
  } });
  await settle();
  const v = c.Store.insert("vendors", { name: "A" }); c.Store.update("vendors", v.id, { name: "B" });
  const t = c.Store.insert("vendors", { name: "tmp" }); c.Store.remove("vendors", t.id);
  await settle();
  assert.ok(!calls.includes("batch"));
  assert.deepEqual(Object.values(rows.vendors).map(r => r.name), ["B"]);
  assert.equal(c.Store.cloudInfo().pending, 0);
});
