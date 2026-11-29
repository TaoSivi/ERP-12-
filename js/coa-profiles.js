/* Business profiles: tune an EXISTING company that already runs on a template chart (js/coa-jewelry.js).
   A profile only ADDS accounts, renames a few, hides the ones this kind of business never uses
   (is_active = 0 → gone from the pickers, still counted in every report and balance), and maps the
   ST POS expense categories / payment methods (POS inbox). Nothing is deleted; running it twice changes nothing.

   jewelry_online: jewelry sold online (TikTok, Facebook), one investor + one operator sharing net profit,
   investor buys stock, shoot equipment and ads. No pawn, rental, consignment or workshop. */
(function () {
  const A = "Asset", L = "Liability", Q = "Equity", X = "Expense", R = "Revenue";
  const PROFILES = {
    jewelry_online: {
      name: "ຮ້ານເຄື່ອງປະດັບ ຂາຍອອນລາຍ (TikTok / FB) · ນາຍທຸນ + ຜູ້ບໍລິຫານ",
      base: "jewelry_lt",
      add: [
        // money waiting at the courier / platform
        ["1028.02", "ເງິນ COD ລໍຮັບຈາກບໍລິສັດຂົນສົ່ງ", A, "ເງິນສົດ & ທະນາຄານ"],
        ["1028.03", "ເງິນລໍໂອນຈາກ TikTok Shop / Platform", A, "ເງິນສົດ & ທະນາຄານ"],
        // what the shop sells
        ["1371.05", "ສິນຄ້າ – ເຄື່ອງປະດັບແຟຊັ່ນ / ສະແຕນເລດ / ໄທເທນຽມ", A, "ສິນຄ້າຄົງເຫຼືອ"],
        ["6011.05", "ຕົ້ນທຶນຂາຍ – ເຄື່ອງປະດັບແຟຊັ່ນ / ສະແຕນເລດ / ໄທເທນຽມ", X, "ຕົ້ນທຶນຂາຍ"],
        ["7011.05", "ລາຍຮັບຂາຍ – ເຄື່ອງປະດັບແຟຊັ່ນ / ສະແຕນເລດ / ໄທເທນຽມ", R, "ລາຍຮັບຂາຍ"],
        // shoot equipment (investor's money) as a fixed asset, written off over its life
        ["2413.02", "ອຸປະກອນຖ່າຍທຳ (ກ້ອງ, ໄຟ, ຂາຕັ້ງ, ມືຖືໄລຟ໌)", A, "ຊັບສິນຖາວອນ"],
        ["2841.6", "ຄ່າຫຼຸ້ຍຫ້ຽນສະສົມ – ອຸປະກອນຖ່າຍທຳ", A, "ຊັບສິນຖາວອນ"],
        ["681.03", "ຄ່າຫຼຸ້ຍຫ້ຽນ ອຸປະກອນຖ່າຍທຳ", X, "ອື່ນໆ"],
        // partners: each one's capital, what each took out, profit owed to each, the reserve
        ["303.01", "ທຶນ – ນາຍທຸນ (ເງິນ, ສິນຄ້າ, ອຸປະກອນ ທີ່ລົງ)", Q, "ທຶນ"],
        ["303.02", "ທຶນ – ຜູ້ບໍລິຫານ", Q, "ທຶນ"],
        ["309.02", "ນາຍທຸນ ຖອນທຶນ / ຮັບສ່ວນແບ່ງ", Q, "ທຶນ"],
        ["322", "ກັນທຶນໝູນວຽນ (ກຳໄລທີ່ບໍ່ແບ່ງ)", Q, "ທຶນ"],
        ["448.04", "ສ່ວນແບ່ງກຳໄລ ຄ້າງຈ່າຍ – ນາຍທຸນ", L, "ໜີ້ຕ້ອງສົ່ງ"],
        ["448.05", "ສ່ວນແບ່ງກຳໄລ ຄ້າງຈ່າຍ – ຜູ້ບໍລິຫານ", L, "ໜີ້ຕ້ອງສົ່ງ"],
        // online selling costs
        ["622.02", "ຄ່າໂຄສະນາ TikTok Ads", X, "ລາຍຈ່າຍດຳເນີນງານ"],
        ["622.03", "ຄ່າໂຄສະນາ Facebook / Meta Ads", X, "ລາຍຈ່າຍດຳເນີນງານ"],
        ["622.04", "ຄ່າ KOL / ລີວິວ / ຖ່າຍທຳ ຈ້າງນອກ", X, "ລາຍຈ່າຍດຳເນີນງານ"],
        ["624.03", "ຄ່າຂົນສົ່ງໃຫ້ລູກຄ້າ & ຫຸ້ມຫໍ່", X, "ລາຍຈ່າຍດຳເນີນງານ"],
        ["627.02", "ຄ່າທຳນຽມ TikTok Shop / Platform / COD", X, "ລາຍຈ່າຍດຳເນີນງານ"],
        ["6013.02", "ສິນຄ້າຄືນ / ເຄລມ / ເສຍຫາຍໃນການຂົນສົ່ງ", X, "ຕົ້ນທຶນຂາຍ"]
      ],
      rename: { "309.01": "ຜູ້ບໍລິຫານ ຖອນ / ຮັບສ່ວນແບ່ງ", "622.01": "ຄ່າໂຄສະນາ & ການຕະຫຼາດ ອື່ນໆ" },
      // pawn, rental, consignment, workshop: not this business
      hide: ["1271.01", "1271.02", "7612.01", "758.01", "2415.01", "2841.5", "681.02", "706.02", "706.03", "448.01", "448.02", "708.01", "1311.01", "1331.01", "6012.01"],
      // ST Jewelry (ST POS) expense categories → account; "INV" = into stock; "SKIP" = book it in ERP by hand
      pos_exp: {
        "ວັດຖຸດິບ/ສິນຄ້າ": "INV",
        "ໂຄສະນາ (Ads)": "622.01",         // old single Ads category (kept for older records)
        "Ads TikTok": "622.02",
        "Ads Facebook": "622.03",
        "KOL / ລີວິວ": "622.04",
        "ການຕະຫຼາດ": "622.01",
        "ຄ່າຂົນສົ່ງ/ຫຸ້ມຫໍ່": "624.03",
        "ຄ່າທຳນຽມ TikTok/FB": "627.02",
        "ເຄລມ/ສິນຄ້າເສຍຫາຍ": "6013.02",
        "ອຸປະກອນຖ່າຍທຳ": "SKIP",        // a fixed asset: register it in ERP (ຊັບສິນ), usually as the investor's capital
        "ອຸປະກອນ/ສ້ອມແປງ": "614.01",
        "ເງິນເດືອນພະນັກງານ": "631.01",
        "ຄ່າເຊົ່າ": "612.01",
        "ໄຟຟ້າ-ນ້ຳ-ເນັດ": "623.01",
        "ອື່ນໆ": "606.09"
      },
      // ST POS payment types → account
      pos_methods: { "ເງິນສົດ": "1011.01", "ໂອນ BCEL": "1021.01", "ໂອນ LDB": "1021.01", "ໂອນ LDB(VISA)": "1028.01", "COD": "1028.02", "TikTok": "1028.03", "TikTok Shop": "1028.03", "ກະເປົາລູກຄ້າ": "447.02" },
      // money from courier / platform (fee) and partner capital (ST POS: COD settle, capital ledger)
      pos_accts: { settleFee: "627.02", capInv: "303.01", capOp: "303.02", drawInv: "309.02", drawOp: "309.01", equip: "2413.02" },
      pos_sales: "7011.05",
      inventory: "1371.05", cogs: "6011.05"
    }
  };

  // apply a profile to the open company (Store); returns what changed
  function applyProfile(key) {
    const P = PROFILES[key]; if (!P) throw new Error("ບໍ່ມີ profile: " + key);
    const co = Store.get("settings", "company") || {};
    if (P.base && co.coa_template !== P.base) throw new Error("ບໍລິສັດນີ້ບໍ່ໄດ້ໃຊ້ຜັງ " + P.base);
    const out = { added: 0, renamed: 0, hidden: 0 }, byCode = c => Store.where("accounts", a => a.code === c)[0];
    P.add.forEach(([code, name, type, group]) => { if (byCode(code)) return; Store.insert("accounts", { id: "acc_" + code, code, name, type, group, is_header: 0, is_active: 1 }); out.added++; });
    Object.keys(P.rename).forEach(code => { const a = byCode(code); if (a && a.name !== P.rename[code]) { Store.update("accounts", a.id, { name: P.rename[code] }); out.renamed++; } });
    P.hide.forEach(code => { const a = byCode(code); if (a && a.is_active !== 0) { Store.update("accounts", a.id, { is_active: 0 }); out.hidden++; } });
    // stock / cost of sales of this shop's own goods
    const post = Store.get("settings", "posting");
    if (post && (post.INV !== P.inventory || post.COGS !== P.cogs)) Store.update("settings", "posting", { INV: P.inventory, COGS: P.cogs });
    // POS inbox mapping (keeps anything the user mapped by hand)
    const cur = Store.get("settings", "pos_map") || {}, patch = {
      exp: Object.assign({}, P.pos_exp, cur.exp || {}),
      methods: Object.assign({}, P.pos_methods, cur.methods || {}),
      sales: cur.sales || P.pos_sales,
      expDefault: cur.expDefault || "606.09"
    };
    Object.keys(P.pos_accts || {}).forEach(k => { patch[k] = cur[k] || P.pos_accts[k]; });
    if (cur.id) Store.update("settings", "pos_map", patch); else Store.insert("settings", Object.assign({ id: "pos_map" }, patch));
    Store.update("settings", "company", { business_profile: key });
    return out;
  }

  window.COA_PROFILES = PROFILES;
  window.applyCoaProfile = applyProfile;
})();
