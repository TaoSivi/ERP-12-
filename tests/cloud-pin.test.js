// PIN sign-in for a Google Sheet company (gas/Cloud.gs + js/erpremote.js ?gs=…): link + name + PIN, no ERP_TOKEN on the device.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");
const { freshApp } = require("./helpers");

const GSID = "AKfycbTESTdeploymentID0123456789", URL = "https://script.google.com/macros/s/" + GSID + "/exec", TOKEN = "erp-test-token-1";

function fakeSheet(name) {
  const rows = [];
  return {
    name, rows, getName: () => name, getLastRow: () => rows.length, setFrozenRows() {},
    deleteRow: r => { rows.splice(r - 1, 1); },
    getRange: (r, c, nr, nc) => ({
      getValues: () => rows.slice(r - 1, r - 1 + (nr || 1)).map(x => x.slice(c - 1, c - 1 + (nc || 1)).map(v => (v === undefined ? "" : v))),
      setValues: v => v.forEach((line, i) => { const at = r - 1 + i; while (rows.length <= at) rows.push([]); line.forEach((val, j) => { rows[at][c - 1 + j] = val; }); })
    })
  };
}
function fakeGas() {
  const sheets = {}, props = {};
  const ss = { getName: () => "ST ERP DB", getUrl: () => "x", getId: () => "ss1", getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = fakeSheet(n)), getSheets: () => Object.values(sheets) };
  let uuid = 0;
  const ctx = {
    console, JSON, Date, Math, Object, Array, String, Number,
    SpreadsheetApp: { getActiveSpreadsheet: () => ss, openById: () => ss, create: () => ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; }, getProperties: () => Object.assign({}, props) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: "json" }, createTextOutput: t => ({ t, setMimeType() { return this; } }) },
    Utilities: {
      getUuid: () => crypto.randomUUID ? crypto.randomUUID() : "00000000-0000-0000-0000-" + String(++uuid).padStart(12, "0"),
      DigestAlgorithm: { SHA_256: "sha256" },
      computeDigest: (alg, str) => Array.from(crypto.createHash(alg).update(str, "utf8").digest()).map(b => (b > 127 ? b - 256 : b))
    },
    Logger: { log() {} }
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "gas", "Cloud.gs"), "utf8"), ctx, { filename: "Cloud.gs" });
  props.ERP_TOKEN = TOKEN;
  const post = (action, payload, token) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify({ action, payload, token }) } }).t);
  const fetch = async (url, init) => { assert.equal(url, URL); return { text: async () => ctx.doPost({ postData: { contents: init.body } }).t }; };
  // users + company name, the way the ERP saves them
  post("batch", { ops: [
    { op: "put", sheet: "users", id: "u_own", row: { id: "u_own", name: "TaoSivi", role: "Admin", status: "active" } },
    { op: "put", sheet: "users", id: "u_acc", row: { id: "u_acc", name: "ບັນຊີ", role: "Accountant", status: "active" } },
    { op: "put", sheet: "users", id: "u_inv", row: { id: "u_inv", name: "Dr Chonny", role: "Viewer", status: "active" } },
    { op: "put", sheet: "users", id: "u_old", row: { id: "u_old", name: "ອອກແລ້ວ", role: "Sales", status: "inactive" } },
    { op: "put", sheet: "settings", id: "company", row: { id: "company", name: "Medical Jewelry" } }
  ] }, TOKEN);
  return { ctx, sheets, props, post, fetch };
}

test("PIN: only users with a PIN are listed; PIN hashes never reach the Sheet", () => {
  const g = fakeGas();
  assert.deepEqual(g.post("loginInfo", {}).data, { company: "Medical Jewelry", users: [] });
  assert.equal(g.post("setPin", { uid: "u_own", pin: "4826" }, TOKEN).ok, true);
  assert.equal(g.post("setPin", { uid: "u_acc", pin: "12" }, TOKEN).ok, false, "too short");
  assert.equal(g.post("setPin", { uid: "u_old", pin: "1111" }, TOKEN).ok, false, "inactive user");
  assert.equal(g.post("setPin", { uid: "u_own", pin: "4826" }, "nope").error, "token", "needs ERP_TOKEN or an Admin session");
  assert.deepEqual(g.post("loginInfo", {}).data.users, [{ id: "u_own", name: "TaoSivi" }]);
  const sheetText = JSON.stringify(Object.values(g.sheets).map(s => s.rows));
  assert.ok(!/4826/.test(sheetText) && !/PIN_/.test(sheetText), "no PIN in the Sheet");
  assert.ok(g.props.PIN_u_own && g.props.PIN_u_own !== "4826", "stored as a hash");
});

test("PIN: right PIN gives a session that acts as the user; wrong PIN 5 times locks the user", () => {
  const g = fakeGas();
  g.post("setPin", { uid: "u_acc", pin: "7391" }, TOKEN);
  for (let i = 0; i < 4; i++) assert.equal(g.post("login", { uid: "u_acc", pin: "0000" }).error, "pin");
  assert.equal(g.post("login", { uid: "u_acc", pin: "0000" }).error, "pin");
  const lk = g.post("login", { uid: "u_acc", pin: "7391" });
  assert.equal(lk.error, "locked", "locked after 5 wrong tries, even with the right PIN");
  g.props.F_u_acc = JSON.stringify({ n: 0, until: Date.now() - 1 });   // lock time over
  const ok = g.post("login", { uid: "u_acc", pin: "7391" });
  assert.equal(ok.ok, true); assert.match(ok.data.tk, /^[a-f0-9]{64}$/);
  assert.deepEqual(ok.data.user, { id: "u_acc", name: "ບັນຊີ", role: "Accountant" });
  const tk = ok.data.tk;
  assert.equal(g.post("whoami", {}, tk).data.user.role, "Accountant");
  assert.ok(g.post("loadAll", {}, tk).data.users, "a session can read");
  assert.equal(g.post("batch", { ops: [{ op: "put", sheet: "customers", id: "c1", row: { id: "c1", name: "A" } }] }, tk).ok, true, "and write");
  assert.equal(g.post("setPin", { uid: "u_own", pin: "1234" }, tk).ok, false, "only Admin sets PINs");
  assert.equal(g.post("loadAll", {}, "f".repeat(64)).error, "auth", "unknown session → sign in again");
});

test("PIN: Viewer (investor) reads only; logout and removing the PIN end the session", () => {
  const g = fakeGas();
  g.post("setPin", { uid: "u_inv", pin: "5550" }, TOKEN);
  const tk = g.post("login", { uid: "u_inv", pin: "5550" }).data.tk;
  assert.ok(g.post("loadAll", {}, tk).ok);
  assert.match(g.post("batch", { ops: [] }, tk).error, /ເບິ່ງໄດ້ຢ່າງດຽວ/);
  assert.match(g.post("uploadFile", { name: "a", b64: "QQ==" }, tk).error, /ເບິ່ງໄດ້ຢ່າງດຽວ/);
  g.post("setPin", { uid: "u_inv", pin: "" }, TOKEN);
  assert.equal(g.post("loadAll", {}, tk).error, "auth", "PIN removed → out everywhere");
  g.post("setPin", { uid: "u_own", pin: "4826" }, TOKEN);
  const t2 = g.post("login", { uid: "u_own", pin: "4826" }).data.tk;
  assert.equal(g.post("setPin", { uid: "u_acc", pin: "2468" }, t2).ok, true, "an Admin session sets PINs");
  assert.ok(g.post("logout", {}, t2).ok);
  assert.equal(g.post("whoami", {}, t2).error, "auth");
  // an inactive user cannot use an old session
  const t3 = g.post("login", { uid: "u_acc", pin: "2468" }).data.tk;
  g.post("batch", { ops: [{ op: "put", sheet: "users", id: "u_acc", row: { id: "u_acc", name: "ບັນຊີ", role: "Accountant", status: "inactive" } }] }, TOKEN);
  assert.equal(g.post("loadAll", {}, t3).error, "auth");
});

/* ---- the browser side: ?gs= link remembered, PIN session used for every call, role = the signed-in user ---- */
function loadRemote(ctx, search) {
  ctx.location = { search, pathname: "/", origin: "https://x" };
  ctx.sessionStorage = ctx.localStorage;
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "js", "erpremote.js"), "utf8"), ctx, { filename: "erpremote.js" });
}
test("PIN link: ?gs= is remembered on the device, the store uses the session, no ERP_TOKEN kept", async () => {
  const g = fakeGas();
  g.post("setPin", { uid: "u_acc", pin: "7391" }, TOKEN);
  const s = g.post("login", { uid: "u_acc", pin: "7391" }).data;
  const mem = { erp_gs: GSID, erp_gs_tk: s.tk, erp_gs_user: JSON.stringify(s.user) };   // signed in earlier on this device
  const c = await freshApp({ mem, beforeBoot: ctx => { ctx.fetch = g.fetch; ctx.setTimeout = fn => setImmediate(fn); loadRemote(ctx, "?gs=" + GSID); } });
  for (let i = 0; i < 20; i++) await new Promise(r => setImmediate(r));
  assert.equal(c.ERPRemote.mode, "gs");
  assert.equal(mem.erp_gs, GSID, "link remembered");
  assert.equal(c.Store.mode, "cloud");
  assert.equal(c.ERPRemote.user().role, "Accountant");
  assert.ok(!("laobooks_cloud" in mem) && !Object.values(mem).some(v => String(v).includes(TOKEN)), "no ERP_TOKEN saved on this device");
  c.Store.insert("customers", { name: "ລູກຄ້າ PIN" });
  for (let i = 0; i < 20; i++) await new Promise(r => setImmediate(r));
  assert.ok(JSON.stringify(g.sheets.customers.rows).includes("ລູກຄ້າ PIN"), "writes go up with the session");
  // next visit without ?gs= still opens the same company
  const c2 = await freshApp({ mem, beforeBoot: ctx => { ctx.fetch = g.fetch; ctx.setTimeout = fn => setImmediate(fn); loadRemote(ctx, ""); } });
  assert.equal(c2.ERPRemote.mode, "gs");
  assert.ok(c2.Store.all("customers").some(x => x.name === "ລູກຄ້າ PIN"));
});
test("PIN link: a bad id is ignored; another company's link drops the old sign-in", () => {
  const mem = { erp_gs: GSID, erp_gs_tk: "a".repeat(64), erp_gs_user: "{}" };
  const ctx = { console, localStorage: { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } } };
  ctx.window = ctx; vm.createContext(ctx);
  loadRemote(ctx, "?gs=" + encodeURIComponent("evil/../x"));
  assert.equal(ctx.ERPRemote.url, URL, "bad id ignored, the remembered company stays");
  loadRemote(ctx, "?gs=AKfycbOTHERcompany9876543210");
  assert.equal(mem.erp_gs, "AKfycbOTHERcompany9876543210");
  assert.equal(mem.erp_gs_tk, undefined, "signed out of the old company");
});
