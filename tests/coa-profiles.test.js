// Business profile "jewelry_online" (js/coa-profiles.js) on a company that runs the jewelry chart. Run with: npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const { freshApp } = require("./helpers");

const jewelryCompany = () => freshApp({ mem: { laobooks_db_slot: "cj1", "laobooks_slot_init__cj1": JSON.stringify({ name: "ST Jewelry", tin: "", coa: "jewelry_lt" }) } });

test("profile: codes are new and valid, every POS target exists in chart + profile", async () => {
  const app = await freshApp();
  const P = app.COA_PROFILES.jewelry_online, base = new Set(app.COA_TEMPLATES.jewelry_lt.accounts.map(r => r[0]));
  P.add.forEach(r => { assert.ok(!base.has(r[0]), r[0] + " already in the base chart"); assert.ok(["Asset", "Liability", "Equity", "Revenue", "Expense"].includes(r[2])); });
  const all = new Set([...base, ...P.add.map(r => r[0])]);
  P.hide.concat(Object.keys(P.rename)).forEach(c => assert.ok(base.has(c), c));
  Object.values(P.pos_exp).concat(Object.values(P.pos_methods), [P.pos_sales, P.inventory, P.cogs]).forEach(c => assert.ok(c === "INV" || c === "SKIP" || all.has(c), c));
});

test("apply: adds, renames, hides (not deletes); twice = no change; refuses another chart", async () => {
  const c = await jewelryCompany(), n = c.Store.all("accounts").length;
  const r = c.applyCoaProfile("jewelry_online");
  assert.equal(r.added, c.COA_PROFILES.jewelry_online.add.length);
  assert.equal(c.Store.all("accounts").length, n + r.added);
  assert.equal(c.Acc.acc("1271.01").is_active, 0, "pawn account hidden");
  assert.ok(c.Acc.acc("1271.01"), "…but still there");
  assert.equal(c.Acc.acc("309.01").name, "ຜູ້ບໍລິຫານ ຖອນ / ຮັບສ່ວນແບ່ງ");
  assert.equal(c.Store.get("settings", "posting").INV, "1371.05");
  assert.deepEqual({ ...c.applyCoaProfile("jewelry_online") }, { added: 0, renamed: 0, hidden: 0 });
  const plain = await freshApp();
  assert.throws(() => plain.applyCoaProfile("jewelry_online"), /jewelry_lt/);
});

test("a hand-made POS mapping is kept", async () => {
  const c = await jewelryCompany();
  c.Posin.setMapping({ exp: { "Ads TikTok": "622.03" } });
  c.applyCoaProfile("jewelry_online");
  assert.equal(c.Posin.mapping().exp["Ads TikTok"], "622.03");
  assert.equal(c.Posin.mapping().exp["ຄ່າທຳນຽມ TikTok/FB"], "627.02");
});

test("a ST Jewelry day posts to the online-shop accounts and balances", async () => {
  const c = await jewelryCompany();
  c.applyCoaProfile("jewelry_online");
  const day = { date: "2026-11-26", bills: 3, sales: 900000, svc: 0, vat: 0, tips: 0, fees: 0, refunds: 0, cogs: 400000,
    pay: { "ເງິນສົດ": 300000, "COD": 600000 }, credit: 0, creditPays: {}, deposits: {}, depUsed: 0, byCat: { "-": 900000 }, voids: { n: 0, amt: 0 },
    expenses: { "ວັດຖຸດິບ/ສິນຄ້າ": 1000000, "Ads TikTok": 200000, "ຄ່າຂົນສົ່ງ/ຫຸ້ມຫໍ່": 50000, "ຄ່າທຳນຽມ TikTok/FB": 30000, "ອຸປະກອນຖ່າຍທຳ": 5000000 },
    waste: 0, shortage: 0, cashDiff: 0, svcPct: 0, vatPct: 0 };
  const L = Array.from(c.Posin.buildLines(day)), t = c.Posin.totals(L);
  assert.equal(t.dr, t.cr, "balanced");
  const at = code => L.filter(l => c.Acc.alias(l.account) === code).reduce((s, l) => s + (l.debit || 0) - (l.credit || 0), 0);
  assert.equal(at("1028.02"), 600000, "COD waiting at the courier");
  assert.equal(at("622.02"), 200000, "TikTok ads");
  assert.equal(at("624.03"), 50000);
  assert.equal(at("627.02"), 30000);
  assert.equal(at("6011.05"), 400000, "cost of sales");
  assert.equal(at("1371.05"), 1000000 - 400000, "stock bought − sold");
  assert.equal(at("7011.05"), -900000, "sales");
  assert.ok(!L.some(l => /ອຸປະກອນຖ່າຍທຳ/.test(l.memo || "")), "equipment is not booked from POS");
});

test("online shop money: COD settle (net + fee) and partner capital post to the right accounts and balance", async () => {
  const c = await jewelryCompany();
  c.applyCoaProfile("jewelry_online");
  const P = c.COA_PROFILES.jewelry_online, all = new Set(c.Store.all("accounts").map(a => a.code));
  Object.values(P.pos_accts).forEach(code => assert.ok(all.has(code), code + " exists"));
  const day = { date: "2026-11-28", bills: 0, sales: 0, svc: 0, vat: 0, tips: 0, fees: 0, refunds: 0, cogs: 0, pay: {}, credit: 0, creditPays: {}, deposits: {}, depUsed: 0, byCat: {}, voids: { n: 0, amt: 0 },
    expenses: {}, waste: 0, shortage: 0, cashDiff: 0, svcPct: 0, vatPct: 0,
    settles: { "COD>ໂອນ BCEL": { gross: 1000000, fee: 30000 }, "TikTok Shop>ໂອນ LDB": { gross: 500000, fee: 40000 } },
    capital: { "in|inv|ໂອນ BCEL": 20000000, "in|inv|EQUIP": 8000000, "in|inv|GOODS": 5000000, "draw|inv|ໂອນ BCEL": 1500000, "draw|op|ໂອນ LDB": 1500000 } };
  const L = Array.from(c.Posin.buildLines(day)), t = c.Posin.totals(L);
  assert.equal(t.dr, t.cr, "balanced");
  const at = code => L.filter(l => c.Acc.alias(l.account) === code).reduce((s, l) => s + l.debit - l.credit, 0);
  assert.equal(at("1028.02"), -1000000, "COD waiting account cleared");
  assert.equal(at("1028.03"), -500000, "TikTok waiting account cleared");
  assert.equal(at("627.02"), 70000, "courier + platform fees");
  assert.equal(at("1021.01"), 970000 + 460000 + 20000000 - 1500000 - 1500000, "bank: net settles + capital in − partners paid");
  assert.equal(at("303.01"), -33000000, "investor capital (cash + equipment + goods)");
  assert.equal(at("2413.02"), 8000000); assert.equal(at("1371.05"), 5000000);
  assert.equal(at("309.02"), 1500000); assert.equal(at("309.01"), 1500000);
  assert.equal(c.Posin.check(day).filter(x => x.level === "block").map(x => x.msg).join(" | "), "", "no blocking issue");
});

test("profile maps the new split Ads categories and the TikTok Shop payment", async () => {
  const c = await jewelryCompany();
  c.applyCoaProfile("jewelry_online");
  const m = c.Posin.mapping();
  assert.equal(m.exp["Ads TikTok"], "622.02"); assert.equal(m.exp["Ads Facebook"], "622.03");
  assert.equal(m.methods["TikTok Shop"], "1028.03"); assert.equal(m.capInv, "303.01");
});
