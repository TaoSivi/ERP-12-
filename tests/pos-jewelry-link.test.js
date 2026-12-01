// End to end: the REAL ST Jewelry Apps Script (ST Jewelry/google-sheet/Acct.gs) builds the day summary from a POS state,
// the ERP (Posin) posts it on the jewelry chart. Checks the two systems agree and nothing is dropped.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { freshApp } = require("./helpers");

const GS = path.join(__dirname, "..", "..", "ST Jewelry", "google-sheet", "Acct.gs");
function posSummary(state, from, to) {
  const ctx = { Utilities: { formatDate: (d, tz, f) => new Date(d.getTime() + 7 * 3600e3).toISOString().slice(0, 10), getUuid: () => "x" }, PropertiesService: { getScriptProperties: () => ({ getProperty: () => "", setProperty() {} }) }, Logger: { log() {} }, Math, JSON, Date, Object, Array, String, Number };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(GS, "utf8"), ctx);
  return JSON.parse(JSON.stringify(ctx.hqAcct_({ from, to }, JSON.stringify(state))));
}
const T = d => Date.parse(d + "T10:00:00+07:00");
const STATE = {
  shopName: "Medical Jewelry", catalog: { "ເຄື່ອງປະດັບ": { x: [{ c: "BG001", n: "BG001", p: 2600 }] } },
  ingredients: { BG001: { cost: 590 } },
  bills: [
    { ts: T("2026-12-01"), total: 2600, cogs: 590, pay: "COD", items: [{ code: "BG001", price: 2600, qty: 1 }] },
    { ts: T("2026-12-01"), total: 2600, cogs: 590, pay: "ເງິນສົດ", items: [{ code: "BG001", price: 2600, qty: 1 }] }
  ],
  expenses: [{ ts: T("2026-12-01"), cat: "Ads TikTok", amount: 700 }, { ts: T("2026-12-01"), cat: "ຄ່າຂົນສົ່ງ/ຫຸ້ມຫໍ່", amount: 150 }, { ts: T("2026-12-01"), cat: "ວັດຖຸດິບ/ສິນຄ້າ", amount: 1000 }],
  jwSettles: [{ ts: T("2026-12-02"), method: "COD", to: "ໂອນ BCEL", gross: 2600, fee: 60 }],
  jwCap: [{ ts: T("2026-12-01"), kind: "in", who: "inv", via: "ໂອນ BCEL", amt: 5000 }, { ts: T("2026-12-02"), kind: "draw", who: "op", via: "ໂອນ LDB", amt: 300 }],
  stockLog: [{ ts: T("2026-12-02"), code: "BG001", delta: -2, reason: "ເສຍຫາຍ" }]
};

test("POS (real Acct.gs) → ERP: every day balances and every POS figure lands in the right account", async () => {
  const c = await freshApp({ mem: { laobooks_db_slot: "cj1", "laobooks_slot_init__cj1": JSON.stringify({ name: "ST Jewelry", tin: "", coa: "jewelry_lt" }) } });
  c.applyCoaProfile("jewelry_online");
  const resp = posSummary(STATE, "2026-12-01", "2026-12-02");
  assert.equal(resp.ok, true);
  c.Posin.setTransport(async () => JSON.parse(JSON.stringify(resp)));
  c.Posin.setLink({ url: "http://pos.test/api/b1", auto: true, hold_on_warn: false }, "tok");
  const r = await c.Posin.sync({ all: true });
  const jes = c.Store.all("journal_entries").filter(j => j.source_type === "POS_DAILY");
  assert.equal(jes.length, 2, "both days posted: " + JSON.stringify(r));
  const tb = c.Store.all("journal_lines").reduce((s, l) => s + (Number(l.debit) || 0) - (Number(l.credit) || 0), 0);
  assert.equal(Math.round(tb), 0, "Dr = Cr");
  const B = code => c.Acc.accountBalance(code);
  assert.equal(B("7011.05"), 5200, "online jewelry sales");
  assert.equal(B("6011.05") >= 1180, true, "cost of goods sold");
  assert.equal(B("622.02"), 700, "TikTok ads");
  assert.equal(B("624.03"), 150, "shipping");
  assert.equal(B("627.02"), 60, "COD fee");
  assert.equal(B("1028.02"), 0, "COD receivable cleared by the settle (2,600 in, 2,600 out)");
  assert.equal(B("303.01"), 5000, "investor capital");
  assert.equal(B("309.01"), -300, "operator draw");
  assert.ok(B("6013.01") >= 0);
  // products: POS list → ERP items (catalog only), second pull changes nothing, a POS cost change reaches ERP, stock/journals untouched
  const it = () => c.Store.where("items", i => i.sku === "BG001")[0];
  assert.equal(it().buy_price, 590); assert.equal(it().sell_price, 2600); assert.equal(it().name, "BG001"); assert.equal(it().qty, 0);
  const n0 = c.Store.all("items").length, j0 = c.Store.all("journal_entries").length;
  assert.deepEqual({ ...c.Posin.syncItems(resp) }, { created: 0, updated: 0 });
  const st2 = JSON.parse(JSON.stringify(STATE)); st2.ingredients.BG001.cost = 600; st2.ingredients.BG002 = { code: "BG002", name: "ສ້ອຍຄໍ B", unit: "ເສັ້ນ", cost: 1000 };
  assert.deepEqual({ ...c.Posin.syncItems(posSummary(st2, "2026-12-01", "2026-12-02")) }, { created: 1, updated: 1 });
  const sb = c.Posin.stockByItem(); assert.equal(sb.rows.length, 2); assert.equal(sb.total, sb.rows.reduce((a, r) => a + r.value, 0)); assert.equal(sb.gl, c.Acc.accountBalance(c.Acc.PA("INV")));
  assert.equal(it().buy_price, 600); assert.equal(c.Store.all("items").length, n0 + 1); assert.equal(c.Store.all("journal_entries").length, j0, "no journal from a product list");
});
