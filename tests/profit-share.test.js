// Profit share investor/operator (Acc.profitShare): loss carries forward by itself, reserve stays in equity, entries balance.
const test = require("node:test");
const assert = require("node:assert/strict");
const { freshApp } = require("./helpers");

const jewelryCompany = async () => {
  const c = await freshApp({ mem: { laobooks_db_slot: "cj1", "laobooks_slot_init__cj1": JSON.stringify({ name: "ST Jewelry", tin: "", coa: "jewelry_lt" }) } });
  c.applyCoaProfile("jewelry_online");
  return c;
};
const jv = (c, date, lines) => c.Acc.postJournal({ date, source_type: "MANUAL", source_id: "", memo: "t", lines });
const sale = (c, d, amt) => jv(c, d, [{ account: "1011.01", debit: amt, credit: 0 }, { account: "7011.05", debit: 0, credit: amt }]);
const cost = (c, d, amt) => jv(c, d, [{ account: "606.09", debit: amt, credit: 0 }, { account: "1011.01", debit: 0, credit: amt }]);

test("profit share: 50/50, reserve 10%, balanced, then nothing left to share", async () => {
  const c = await jewelryCompany();
  sale(c, "2026-11-10", 5000000); cost(c, "2026-11-12", 2000000);
  assert.equal(c.Acc.profitShareInfo().available, 3000000);
  const r = c.Acc.profitShare({ invPct: 50, reservePct: 10, date: "2026-11-30" });
  assert.deepEqual([r.reserve, r.inv, r.op], [300000, 1350000, 1350000]);
  assert.equal(c.Acc.accountBalance("448.04"), 1350000);
  assert.equal(c.Acc.accountBalance("448.05"), 1350000);
  assert.equal(c.Acc.accountBalance("309.02"), -1350000, "equity draw account: debit = negative");
  assert.equal(c.Acc.profitShareInfo().available, 0);
  assert.throws(() => c.Acc.profitShare({ invPct: 50, reservePct: 0 }), /ຍັງບໍ່ມີກຳໄລ/);
  const tb = c.Store.all("journal_lines").reduce((s, l) => s + (Number(l.debit) || 0) - (Number(l.credit) || 0), 0);
  assert.equal(Math.round(tb), 0, "Dr = Cr");
});

test("profit share: a loss month is carried into the next month before anything is shared", async () => {
  const c = await jewelryCompany();
  sale(c, "2026-11-10", 1000000); cost(c, "2026-11-12", 1800000);       // month 1: −800,000
  assert.throws(() => c.Acc.profitShare({ invPct: 50, reservePct: 0 }), /ຍັງບໍ່ມີກຳໄລ/);
  sale(c, "2026-12-10", 2000000);                                         // month 2: +2,000,000
  assert.equal(c.Acc.profitShareInfo().available, 1200000, "2,000,000 − 800,000 carried");
  const r = c.Acc.profitShare({ invPct: 50, reservePct: 0, date: "2026-12-31" });
  assert.deepEqual([r.inv, r.op], [600000, 600000]);
  sale(c, "2027-01-10", 1000000);                                         // month 3 shares only the new profit
  assert.equal(c.Acc.profitShareInfo().available, 1000000);
  assert.throws(() => c.Acc.profitShare({ invPct: 120, reservePct: 0 }), /ເປີເຊັນ/);
});

test("profit share: needs the jewelry profile accounts", async () => {
  const c = await freshApp({ mem: { laobooks_db_slot: "cj1", "laobooks_slot_init__cj1": JSON.stringify({ name: "ST Jewelry", tin: "", coa: "jewelry_lt" }) } });
  jv(c, "2026-11-10", [{ account: "1011.01", debit: 100, credit: 0 }, { account: "7011.01", debit: 0, credit: 100 }]);
  assert.throws(() => c.Acc.profitShare({ invPct: 50, reservePct: 0 }), /ປັບໃຫ້ເຂົ້າກັບທຸລະກິດ/);
});
