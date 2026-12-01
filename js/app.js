/* ============================================================
   LaoBooks ERP – Application (router + 12 module screens)
   ============================================================ */
(function () {
  const view = () => document.getElementById("view");
  const M = UI.money, E = UI.esc;

  /* ---------------- Navigation ---------------- */
  const NAV = [
    { group: "🏠 ພາບລວມ & ອະນຸມັດ", items: [
      ["dashboard", "", "ໜ້າຫຼັກ"],
      ["hub", "", "ເອກະສານທັງໝົດ (11 ປະເພດ)"],
      ["mytasks", "", "ວຽກຂອງຂ້ອຍ"],
      ["gate", "", "ເອກະສານລໍອະນຸມັດ"],
      ["requests", "", "ຄຳຂໍ & ອະນຸມັດ"],
      ["docs", "", "ຈັດການເອກະສານ"],
      ["announce", "", "ແຈ້ງການ"] ] },
    { group: "🛒 ຂາຍ", items: [
      ["invoices", "", "Invoice & CN (ໃບບິນຂາຍ)"],
      ["customers", "", "ລູກຄ້າ & ໃບສະເໜີ"] ] },
    { group: "📥 ຊື້ & ສາງ", items: [
      ["procure", "", "ຈັດຊື້ (ຂໍ → ຮັບ → ຈ່າຍ)"],
      ["vendors", "", "ຜູ້ສະໜອງ & ໃບສັ່ງຊື້ (PO)"],
      ["bills", "", "Bill & ຄ່າໃຊ້ຈ່າຍ"],
      ["inventory", "", "ສິນຄ້າຄົງເຫຼືອ & ເອກະສານສາງ"] ] },
    { group: "🏦 ເງິນ", items: [
      ["banking", "", "ທະນາຄານ & ເງິນສົດ"],
      ["advances", "", "ເງິນແຮ"],
      ["posin", "", "ຮັບຈາກ POS"] ] },
    { group: "📗 ບັນຊີ & ລາຍງານ", items: [
      ["gl", "", "ບັນຊີແຍກປະເພດ"],
      ["review", "", "ກວດບັນຊີ"],
      ["assets", "", "ຊັບສິນຖາວອນ & ຄ່າເສື່ອມ"],
      ["budget", "", "ງົບປະມານ"],
      ["reports", "", "ລາຍງານ"],
      ["fs", "", "ງົບການເງິນ"] ] },
    { group: "👥 ຄົນ", items: [
      ["payroll", "", "ເງິນເດືອນ & HR"],
      ["departments", "", "ໂຄງສ້າງອົງກອນ"],
      ["usersadmin", "", "ຜູ້ໃຊ້ & ສິດ"] ] },
    { group: "⚙️ ລະບົບ", items: [
      ["settings", "", "ຕັ້ງຄ່າ (ຂັ້ນອະນຸມັດ, API, ຜັງບັນຊີ)"] ] },
    { group: "📁 ຕັ້ງຄ່າເອກະສານ", adv: true, items: [
      ["tags", "", "Tags"],
      ["workflows", "", "ຂະບວນການເອກະສານ"],
      ["doctemplates", "", "ແມ່ແບບເອກະສານ"] ] }
  ];
  const ROLE_PERMS = { Admin: null, Accountant: ["dashboard","hub","mytasks","requests","gate","procure","invoices","bills","banking","advances","posin","gl","review","assets","budget","reports","fs","settings","docs","announce","tags","workflows","doctemplates"], Sales: ["dashboard","hub","mytasks","requests","procure","customers","invoices","docs","announce"], Purchasing: ["dashboard","hub","mytasks","requests","gate","procure","vendors","bills","inventory","docs","announce"], Warehouse: ["dashboard","hub","mytasks","requests","procure","inventory","docs","announce"], HR: ["dashboard","hub","mytasks","requests","procure","payroll","departments","docs","announce"], Cashier: ["dashboard","hub","mytasks","requests","gate","procure","banking","advances","posin","docs","announce"], Manager: null, Auditor: ["dashboard","hub","mytasks","requests","gate","procure","gl","review","reports","fs","docs","announce","tags","workflows","doctemplates"], Viewer: ["dashboard","hub","mytasks","requests","gate","reports","docs","announce","tags","workflows","doctemplates"], Custom: null };
  // "Advanced mode" (Settings): shows the DMS menu and the niche accounting buttons (see css/styles.css .adv rules)
  function advancedOn() { const c = Store.get("settings", "company") || {}; return !!c.show_advanced; }
  function applyAdvanced() { document.body.classList.toggle("adv-on", advancedOn()); }
  // A signed-in USER (picked with the name button, top right) overrides the plain role. Browser-side only, like the role itself.
  // PIN sign-in (link ?gs=…): the signed-in person IS the user, their role is the role — no switching
  function pinUser() { const s = window.ERPRemote && ERPRemote.user ? ERPRemote.user() : null; return s ? Object.assign({}, Store.get("users", s.id) || {}, s) : null; }
  function currentUser() { const p = pinUser(); if (p) return p; try { const id = localStorage.getItem("laobooks_user"); return id ? (Store.get("users", id) || null) : null; } catch (e) { return null; } }
  function currentRole() { const u = currentUser(); if (u && u.role) return u.role; try { return localStorage.getItem("laobooks_role") || "Admin"; } catch (e) { return "Admin"; } }
  function renderUserChip() {
    const b = document.getElementById("userBtn"); if (!b) return;
    const u = currentUser(); b.textContent = (u ? u.name : currentRole()).trim().slice(0, 1).toUpperCase();
    b.title = u ? u.name + " · " + u.role : "ບົດບາດ " + currentRole() + " (ບໍ່ລະບຸຊື່)";
  }
  function pinUserModal() {
    const u = pinUser(), R = (window.Entry && Entry.ROLE_LAO) || {};
    UI.modal("ຜູ້ໃຊ້", `<div class="text-center"><div class="text-lg font-bold">${E(u.name)}</div><div class="hint">${E(R[u.role] || u.role)} · ${E((activeCompany() || {}).name || "")}</div>
      <p class="hint mt-3">ເຂົ້າລະບົບດ້ວຍ PIN — ບົດບາດຕາມຜູ້ໃຊ້ນີ້ (Admin ປ່ຽນໃຫ້ໄດ້ທີ່ ຜູ້ໃຊ້ & ສິດ).</p></div>
      <div class="flex justify-end gap-2 mt-4"><button class="btn btn-ghost" data-cancel>ປິດ</button><button class="btn btn-primary" id="pu-out">ອອກຈາກລະບົບ</button></div>`,
      { onMount: (bd, close) => { bd.querySelector("[data-cancel]").onclick = close; bd.querySelector("#pu-out").onclick = async () => { if (Store.cloudInfo().pending) await Store.syncNow(); ERPRemote.logout(); }; } });
  }
  function userSwitchModal() {
    const users = Store.where("users", u => (u.status || "active") === "active"), me = currentUser();
    UI.modal("ເຂົ້າໃຊ້ເປັນ", `<p class="hint mb-3">ເລືອກຊື່ເພື່ອໃຫ້ລະບົບຮູ້ວ່າໃຜເປັນຜູ້ຂໍ / ຜູ້ອະນຸມັດ (ສິດຕາມບົດບາດຂອງຜູ້ໃຊ້ນັ້ນ). ເກັບໃນ browser ນີ້ ບໍ່ແມ່ນການ login ຈິງ.</p>
      <div class="space-y-1">${users.map(u => `<label class="flex items-center gap-3 p-2 rounded hover:bg-slate-50 cursor-pointer"><input type="radio" name="su" value="${E(u.id)}" ${me && me.id === u.id ? "checked" : ""}><b>${E(u.name)}</b><span class="hint">${E(u.role)}</span></label>`).join("") || '<div class="hint">ຍັງບໍ່ມີຜູ້ໃຊ້ — ເພີ່ມທີ່ ຜູ້ໃຊ້ & ສິດ</div>'}
        <label class="flex items-center gap-3 p-2 rounded hover:bg-slate-50 cursor-pointer"><input type="radio" name="su" value="" ${me ? "" : "checked"}><b>ບໍ່ລະບຸຊື່</b><span class="hint">ໃຊ້ແຕ່ບົດບາດ (${E(currentRole())}) — ປ່ຽນໄດ້ທີ່ ຕັ້ງຄ່າ</span></label></div>
      <div class="flex justify-end gap-2 mt-4"><button class="btn btn-ghost" data-cancel>ປິດ</button><button class="btn btn-primary" id="su-ok">ຢືນຢັນ</button></div>`, { onMount: (bd, close) => {
        bd.querySelector("[data-cancel]").onclick = close;
        bd.querySelector("#su-ok").onclick = () => {
          const v = (bd.querySelector('input[name="su"]:checked') || {}).value || "";
          try { if (v) localStorage.setItem("laobooks_user", v); else localStorage.removeItem("laobooks_user"); } catch (e) {}
          close(); renderUserChip(); buildNav(); router(); UI.toast(v ? "ເຂົ້າໃຊ້ເປັນ " + (Store.get("users", v) || {}).name : "ໃຊ້ບົດບາດ " + currentRole(), "ok");
        };
      } });
  }
  Perms.configure({ base: ROLE_PERMS, modules: NAV.reduce((a, g) => a.concat(g.items.map(([route, , label]) => [route, label])), []) });
  function allowed(route) { return Perms.can(currentRole(), route, "view"); }
  function modOf() { return (location.hash.replace("#/", "") || "dashboard").split("?")[0]; }
  // can the current role do `fn` (create/edit/post/delete/export) in the module on screen?
  function canDo(fn, mod) { return Perms.can(currentRole(), mod || modOf(), fn); }
  // hide buttons the role may not use, and refuse their clicks even if something re-shows them
  function applyGates(root) {
    const mod = modOf(), role = currentRole();
    if (role === "Admin") return;
    (root || document).querySelectorAll("button[id], a[id], [data-ue], [data-ut], [data-edit], [data-ud], [data-del], [data-delp]").forEach(el => {
      const fn = Perms.classify(el);
      if (fn && !Perms.can(role, mod, fn)) el.hidden = true;
    });
    // a "more" menu whose buttons are all hidden has nothing left to show
    (root || document).querySelectorAll("details.more-menu").forEach(d => { if (!d.querySelector(".more-pop .btn:not([hidden])")) d.hidden = true; });
  }
  const FN_LABEL = { create: "ສ້າງ", edit: "ແກ້ໄຂ", post: "Post/ອະນຸມັດ", delete: "ລຶບ/Void", export: "Export/ພິມ" };
  function installGates() {
    document.addEventListener("click", e => {
      const el = e.target.closest && e.target.closest("button[id], a[id], [data-ue], [data-ut], [data-edit], [data-ud], [data-del], [data-delp]");
      const fn = el && Perms.classify(el);
      if (fn && !Perms.can(currentRole(), modOf(), fn)) { e.preventDefault(); e.stopImmediatePropagation(); UI.toast("ບົດບາດ " + currentRole() + " ບໍ່ມີສິດ " + FN_LABEL[fn] + " ໃນໂມດູນນີ້", "warn"); }
    }, true);
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) applyGates(n); }))).observe(document.body, { childList: true, subtree: true });
  }
  // Menu groups fold/unfold; the choice is remembered, and the group holding the open page always opens.
  const navClosed = () => { try { return JSON.parse(localStorage.getItem("st_nav_closed") || "[]"); } catch (e) { return []; } };
  function buildNav() {
    const nav = document.getElementById("nav"), closed = navClosed();
    nav.innerHTML = NAV.map((g, gi) => {
      if (g.adv && !advancedOn()) return "";
      const items = g.items.filter(([route]) => allowed(route));
      if (!items.length) return "";
      return `<div class="nav-box ${closed.indexOf(gi) >= 0 ? "" : "open"}" data-g="${gi}"><button type="button" class="nav-group" aria-expanded="${closed.indexOf(gi) < 0}"><span>${E(g.group)}</span><i class="nav-chev"></i></button><div class="nav-sub">` +
        items.map(([route, ico, label]) => `<a class="nav-item" href="#/${route}"><span>${E(label)}</span></a>`).join("") + `</div></div>`;
    }).join("");
    nav.querySelectorAll(".nav-group").forEach(b => b.onclick = () => {
      const box = b.parentNode, gi = Number(box.dataset.g), open = box.classList.toggle("open"), cl = navClosed().filter(x => x !== gi);
      if (!open) cl.push(gi);
      b.setAttribute("aria-expanded", open);
      try { localStorage.setItem("st_nav_closed", JSON.stringify(cl)); } catch (e) {}
    });
    buildBottomNav();
    if (window.Review) Review.applyView();
    if (window.Entry) Entry.viewAsRefresh();
  }
  // phone-only tab bar: first 4 modules this role may open + "ເມນູ" (opens the full sidebar)
  const BOTTOM = [["dashboard", "home", "ໜ້າຫຼັກ"], ["hub", "receipt", "ເອກະສານ"], ["mytasks", "checkcircle", "ວຽກຂ້ອຍ"], ["invoices", "receipt", "Invoice"], ["bills", "inbox", "Bill"], ["inventory", "package", "ສິນຄ້າ"], ["reports", "trending", "ລາຍງານ"]];
  function buildBottomNav() {
    let bn = document.getElementById("bottomNav");
    if (!bn) { bn = document.createElement("nav"); bn.id = "bottomNav"; document.body.appendChild(bn); }
    bn.innerHTML = BOTTOM.filter(([r]) => allowed(r)).slice(0, 4).map(([r, ic, l]) => `<a class="bn-item" href="#/${r}">${Icons.svg(ic, 22)}<span>${E(l)}</span></a>`).join("") + `<button class="bn-item" id="bnMenu">${Icons.svg("menu", 22)}<span>ເມນູ</span></button>`;
    bn.querySelector("#bnMenu").onclick = () => document.getElementById("sidebar").classList.toggle("-translate-x-full");
  }
  function setActive(route) {
    document.querySelectorAll(".nav-item, .bn-item[href]").forEach(a =>
      a.classList.toggle("active", a.getAttribute("href") === "#/" + route));
    const on = document.querySelector('#nav .nav-item.active'), box = on && on.closest(".nav-box");
    if (box && !box.classList.contains("open")) { box.classList.add("open"); const g = box.querySelector(".nav-group"); if (g) g.setAttribute("aria-expanded", "true"); }
  }

  /* ---------------- Form helpers ---------------- */
  // ---- ຈຸດຄັ່ນພັນ (thousands separator) ----
  function fmtNumStr(s) {
    s = String(s == null ? "" : s).replace(/,/g, "");
    if (s === "" || s === "-" || s === ".") return s;
    const neg = s.charAt(0) === "-"; if (neg) s = s.slice(1);
    const dot = s.indexOf(".");
    let intPart = dot === -1 ? s : s.slice(0, dot);
    let decPart = dot === -1 ? "" : s.slice(dot + 1);
    intPart = intPart.replace(/\D/g, ""); decPart = decPart.replace(/\D/g, "");
    let out = intPart ? Number(intPart).toLocaleString("en-US") : (dot !== -1 ? "0" : "");
    if (dot !== -1) out += "." + decPart;
    return (neg ? "-" : "") + out;
  }
  function numVal(v) { return parseFloat(String(v == null ? "" : v).replace(/,/g, "")) || 0; }
  function bindMoneyInput(el) {
    if (!el || el._moneyBound) return; el._moneyBound = true;
    el.addEventListener("input", () => {
      const old = el.value; let caret = el.selectionStart == null ? old.length : el.selectionStart;
      const digitsRight = old.slice(caret).replace(/[^0-9]/g, "").length;
      const f = fmtNumStr(old); el.value = f;
      let seen = 0, pos = 0;
      for (let i = f.length; i >= 0; i--) { if (i < f.length && /[0-9]/.test(f[i])) seen++; if (seen === digitsRight) { pos = i; break; } }
      try { el.setSelectionRange(pos, pos); } catch (e) {}
    });
  }
  function bindAllMoney(root) { (root || document).querySelectorAll("[data-num]").forEach(bindMoneyInput); }

  function fieldInput(f, val) {
    val = val == null ? (f.default != null ? f.default : "") : val;
    if (f.type === "select") {
      const opts = (f.options || []).map(o => `<option value="${E(o.value)}" ${String(o.value) === String(val) ? "selected" : ""}>${E(o.label)}</option>`).join("");
      return `<select class="input" name="${f.name}">${opts}</select>`;
    }
    if (f.type === "file") return `<input class="input" name="${f.name}" type="file" accept="image/*,application/pdf" />`;
    if (f.type === "textarea") return `<textarea class="input" name="${f.name}" rows="2">${E(val)}</textarea>`;
    if (f.type === "number") return `<input class="input" name="${f.name}" type="text" inputmode="decimal" data-num value="${E(fmtNumStr(val))}" ${f.step ? `step="${f.step}"` : ""}/>`;
    return `<input class="input" name="${f.name}" type="${f.type || "text"}" value="${E(val)}" ${f.step ? `step="${f.step}"` : ""}/>`;
  }
  function formModal(title, fields, values, onSave) {
    values = values || {};
    const grid = fields.map(f => `<div class="${f.col || "col-span-2"}"><label class="field">${E(f.label)}</label>${fieldInput(f, values[f.name])}</div>`).join("");
    UI.modal(title, `<form data-form><div class="grid grid-cols-2 gap-3">${grid}</div>
      <div class="flex justify-end gap-2 mt-5"><button type="button" class="btn btn-ghost" data-cancel>ຍົກເລີກ</button><button class="btn btn-primary">ບັນທຶກ</button></div></form>`,
      { onMount: (body, close) => {
        body.querySelector("[data-cancel]").onclick = close;
        bindAllMoney(body);
        body.querySelector("[data-form]").onsubmit = e => {
          e.preventDefault();
          const data = {};
          fields.forEach(f => { const el = body.querySelector(`[name="${f.name}"]`); data[f.name] = f.type === "number" ? numVal(el.value) : f.type === "file" ? ((el.files && el.files[0]) || null) : el.value; });
          onSave(data, close);
        };
      }});
  }

  /* ---------------- Document (line item) editor ---------------- */
  // config: title, lineType 'item'|'expense', parties [{value,label}], onSave(header, lines)
  function docEditor(cfg) {
    let lines = cfg.lines ? cfg.lines.slice() : [];
    const items = Store.where("items", i => i.status === "active");
    const expAccts = Store.where("accounts", a => a.is_active !== 0 && !a.is_header && (a.type === "Expense" || a.code === "1300"));
    const taxes = Store.all("taxcodes");
    const h = cfg.header || {};

    const partyOptions = cfg.parties.map(p => `<option value="${E(p.value)}" ${p.value === h.party ? "selected" : ""}>${E(p.label)}</option>`).join("");
    const html = `
      <div class="grid grid-cols-2 gap-3 mb-3">
        <div><label class="field">${E(cfg.partyLabel)}</label><select class="input" id="d-party">${partyOptions}</select></div>
        <div><label class="field">ວັນທີ</label><input class="input" id="d-date" type="date" value="${h.date || UI.today()}"/></div>
        <div><label class="field">ກຳນົດຈ່າຍ (ວັນ)</label><input class="input" id="d-terms" type="number" value="${h.terms != null ? h.terms : 30}"/></div>
        <div><label class="field">ໝາຍເຫດ</label><input class="input" id="d-note" value="${E(h.note || "")}"/></div>
        <details class="col-span-2" ${h.project_id || h.cc_id || Number(h.retention_pct) ? "open" : ""}><summary class="cursor-pointer text-sm font-semibold" style="color:#0A7E7A">ຕົວເລືອກເພີ່ມເຕີມ (ໂຄງການ, Cost Centre, Retention) — ບໍ່ຈຳເປັນ</summary><div class="grid grid-cols-2 gap-3 mt-3">
        <div><label class="field">ໂຄງການ (ທາງເລືອກ)</label><select class="input" id="d-project"><option value="">— ບໍ່ມີ —</option>${Store.all("projects").map(p => `<option value="${p.id}" ${p.id === h.project_id ? "selected" : ""}>${E(p.name)}</option>`).join("")}</select></div>
        <div><label class="field">Cost Centre (ທາງເລືອກ)</label><select class="input" id="d-cc"><option value="">— ບໍ່ມີ —</option>${Store.all("cost_centres").map(c => `<option value="${c.id}" ${c.id === h.cc_id ? "selected" : ""}>${E(c.name)}</option>`).join("")}</select></div>
        <div><label class="field">ຫັກຄ້ຳປະກັນ % (Retention — ງານກໍ່ສ້າງ)</label><input class="input" id="d-ret" type="number" value="${h.retention_pct || 0}"/></div>
        </div></details>
      </div>
      <div class="border border-slate-200 rounded-lg overflow-hidden">
        <table class="data"><thead><tr>
          <th>${cfg.lineType === "item" ? "ສິນຄ້າ/ບໍລິການ" : "ບັນຊີ / ລາຍລະອຽດ"}</th>
          <th style="width:80px" class="num">ຈຳນວນ</th><th style="width:110px" class="num">ລາຄາ</th>
          ${cfg.lineType === "item" ? '<th style="width:90px" class="num">ຫຼຸດ</th>' : ""}
          <th style="width:110px">VAT</th><th style="width:110px" class="num">ລວມ</th><th style="width:30px"></th>
        </tr></thead><tbody id="d-lines"></tbody></table>
      </div>
      <button class="btn btn-ghost btn-sm mt-2" id="d-add">+ ເພີ່ມແຖວ</button>
      <div class="flex justify-end mt-3"><div class="text-right text-sm space-y-1">
        <div>ຍອດກ່ອນ VAT: <b id="d-sub">0</b></div>
        <div>VAT: <b id="d-vat">0</b></div>
        <div class="text-lg">ຍອດລວມ: <b id="d-total" class="text-brand-700">0</b></div>
      </div></div>
      <div class="flex justify-end gap-2 mt-4">
        <button class="btn btn-ghost" data-cancel>ຍົກເລີກ</button>
        <button class="btn btn-primary" id="d-save">ບັນທຶກ (ຮ່າງ)</button>
      </div>`;

    UI.modal(cfg.title, html, { wide: true, onMount: (body, close) => {
      const $ = s => body.querySelector(s);
      function blankLine() { return cfg.lineType === "item" ? { item_id: items[0] ? items[0].id : "", qty: 1, price: items[0] ? items[0].sell_price : 0, discount: 0, tax_code: taxes[0].id } : { account_id: "5200", description: "", qty: 1, price: 0, tax_code: cfg.defaultTax || "tax_0" }; }
      function renderLines() {
        const tb = $("#d-lines");
        tb.innerHTML = lines.map((l, idx) => {
          const sel = cfg.lineType === "item"
            ? `<select class="input" data-f="item_id" data-i="${idx}">${items.map(it => `<option value="${it.id}" ${it.id === l.item_id ? "selected" : ""}>${E(it.name)}</option>`).join("")}</select>`
            : `<select class="input" data-f="account_id" data-i="${idx}">${Cat.accounts(expAccts, "expense", l.account_id).map(a => `<option value="${a.code}" ${a.code === l.account_id ? "selected" : ""}>${E(Cat.label(a, "expense"))}</option>`).join("")}</select>
               <input class="input mt-1" data-f="description" data-i="${idx}" placeholder="ລາຍລະອຽດ" value="${E(l.description || "")}"/>`;
          const taxSel = `<select class="input" data-f="tax_code" data-i="${idx}">${taxes.map(t => `<option value="${t.id}" ${t.id === l.tax_code ? "selected" : ""}>${E(t.name)}</option>`).join("")}</select>`;
          const gross = (Number(l.qty) || 0) * (Number(l.price) || 0) - (Number(l.discount) || 0);
          return `<tr>
            <td>${sel}</td>
            <td><input class="input num" data-f="qty" data-i="${idx}" type="number" value="${l.qty}"/></td>
            <td><input class="input num" data-f="price" data-i="${idx}" type="number" value="${l.price}"/></td>
            ${cfg.lineType === "item" ? `<td><input class="input num" data-f="discount" data-i="${idx}" type="number" value="${l.discount || 0}"/></td>` : ""}
            <td>${taxSel}</td>
            <td class="num">${M(gross)}</td>
            <td><button class="text-red-500" data-del="${idx}">✕</button></td>
          </tr>`;
        }).join("");
        tb.querySelectorAll("input,select").forEach(el => {
          el.onchange = () => {
            const i = +el.dataset.i, f = el.dataset.f;
            let v = el.value;
            if (["qty", "price", "discount"].includes(f)) v = parseFloat(v) || 0;
            lines[i][f] = v;
            if (f === "item_id") { const it = Store.get("items", v); if (it) { lines[i].price = it.sell_price; lines[i].tax_code = it.tax_code; } }
            renderLines(); calc();
          };
        });
        tb.querySelectorAll("[data-del]").forEach(b => b.onclick = () => { lines.splice(+b.dataset.del, 1); renderLines(); calc(); });
        calc();
      }
      function calc() {
        const t = cfg.lineType === "item" ? Acc.invoiceTotals(lines) : Acc.billTotals(lines);
        $("#d-sub").textContent = M(t.subtotal - (t.discount || 0));
        $("#d-vat").textContent = M(t.vat);
        $("#d-total").textContent = M(t.total);
      }
      $("#d-add").onclick = () => { lines.push(blankLine()); renderLines(); };
      body.querySelector("[data-cancel]").onclick = close;
      $("#d-save").onclick = () => {
        if (!lines.length) return UI.toast("ເພີ່ມຢ່າງໜ້ອຍ 1 ແຖວ", "warn");
        const badIdx = lines.findIndex(l => (Number(l.qty) || 0) <= 0 || (Number(l.price) || 0) < 0 || (Number(l.discount) || 0) < 0 || (Number(l.discount) || 0) > (Number(l.qty) || 0) * (Number(l.price) || 0));
        if (badIdx !== -1) return UI.toast("ແຖວ " + (badIdx + 1) + " ບໍ່ຖືກຕ້ອງ: ຈຳນວນຕ້ອງ > 0, ລາຄາຕ້ອງບໍ່ຕິດລົບ, ສ່ວນຫຼຸດຕ້ອງບໍ່ເກີນຍອດແຖວ", "warn");
        const header = { party: $("#d-party").value, date: $("#d-date").value, terms: parseInt($("#d-terms").value) || 0, note: $("#d-note").value, project_id: ($("#d-project") || {}).value || "", cc_id: ($("#d-cc") || {}).value || "", retention_pct: parseFloat(($("#d-ret") || {}).value) || 0 };
        cfg.onSave(header, lines, close);
      };
      if (!lines.length) lines.push(blankLine());
      renderLines();
    }});
  }

  /* ================= 01 · DASHBOARD ================= */
  // a brand-new company: three plain steps instead of "nothing to do"
  function firstStepsCard() {
    if (Store.all("invoices").length || Store.all("bills").length) return "";
    const step = (n, done, title, hint, btn) => `<div class="flex items-center gap-3 py-2"><span class="count ${done ? "" : "zero"}">${done ? "✓" : n}</span><div class="flex-1"><b>${title}</b><div class="hint">${hint}</div></div>${btn}</div>`;
    return `<div class="card p-5 mb-5"><div class="section-title">ເລີ່ມໃຊ້ໃນ 3 ຂັ້ນ</div>
      ${step(1, Store.all("customers").length > 0, "ໃສ່ລູກຄ້າ", "ໃຜຊື້ເຄື່ອງເຮົາ — ຕ້ອງມີກ່ອນອອກໃບ", '<button class="btn btn-ghost btn-sm" data-goto="#/customers">ໄປໜ້າລູກຄ້າ</button>')}
      ${step(2, Store.all("items").length > 0, "ໃສ່ສິນຄ້າ ຫຼື ບໍລິການ", "ສິ່ງທີ່ເຮົາຂາຍ ພ້ອມລາຄາ", '<button class="btn btn-ghost btn-sm" data-goto="#/inventory">ໄປໜ້າສິນຄ້າ</button>')}
      ${step(3, false, "ອອກໃບແຈ້ງໜີ້ (Invoice) ໃບທຳອິດ", "ກົດ → ເລືອກລູກຄ້າ → ບັນທຶກ → ຢືນຢັນ & ລົງບັນຊີ → ຮັບເງິນເມື່ອລູກຄ້າຈ່າຍ", '<button class="btn btn-primary btn-sm" data-tool="invoice">ອອກ Invoice</button>')}
    </div>`;
  }
  function dashboard() {
    const pl = Acc.plData();
    const ar = Acc.arOutstanding(), ap = Acc.apOutstanding(), cash = Acc.cashBalance();
    const vatPay = Acc.accountBalance("2200") - Acc.accountBalance("1400") + Acc.accountBalance(Acc.PA("VAT_PAY"));
    const agingAr = Acc.aging("ar");
    const low = Store.where("items", i => i.type === "stock" && Number(i.qty) <= Number(i.reorder_point));
    const recentJe = Store.all("journal_entries").sort((a, b) => (b.created_at || "").localeCompare(a.created_at || "")).slice(0, 6);

    view().innerHTML = UI.pageHead("ໜ້າຫຼັກ", "ວັນທີ " + UI.today(), "") + firstStepsCard() + actionCenter() +
      `<div class="bento">
        <a class="bn-hero" href="#/reports"><div class="bn-lbl">ກຳໄລສຸດທິ (ຕັ້ງແຕ່ຕົ້ນປີ)</div><div class="bn-big" style="${pl.net < 0 ? "color:#ffb4a8" : ""}">${M(pl.net)}</div>
          <div class="bn-pills"><span>ລາຍຮັບ ${M(pl.revenue)}</span><span>ຄ່າໃຊ້ຈ່າຍ ${M(pl.expense)}</span><span class="go">ເບິ່ງລາຍງານ ↗</span></div></a>
        <div class="bn-kpi"><div class="bn-ico">💵</div><div class="bn-lbl">ເງິນສົດ & ທະນາຄານ</div><div class="bn-num">${M(cash)}</div><div class="bn-sub">ເງິນທີ່ມີຢູ່ຕອນນີ້</div></div>
        <div class="bn-kpi"><div class="bn-ico">📥</div><div class="bn-lbl">ລູກຄ້າຄ້າງຈ່າຍເຮົາ (AR)</div><div class="bn-num">${M(ar)}</div><div class="bn-sub">ເງິນທີ່ລໍຖ້າຮັບ</div></div>
        <div class="bn-kpi"><div class="bn-ico">📤</div><div class="bn-lbl">ເຮົາຄ້າງຈ່າຍ (AP)</div><div class="bn-num">${M(ap)}</div><div class="bn-sub">ເງິນທີ່ຕ້ອງຈ່າຍຜູ້ສະໜອງ</div></div>
        <div class="bn-kpi"><div class="bn-ico">🧾</div><div class="bn-lbl">VAT ຕ້ອງຍື່ນລັດ</div><div class="bn-num">${M(vatPay)}</div><div class="bn-sub">VAT ຂາຍ − VAT ຊື້</div></div>
        <a class="bn-dark" href="#/gate"><div class="bn-lbl">ເອກະສານຄ້າງ</div>
          <div class="bn-cnt"><div><b>${Store.where("invoices", x => x.status === "draft").length}</b><small>Invoice draft</small></div><div><b>${Store.where("bills", x => x.status === "draft").length}</b><small>Bill draft</small></div><div><b>${Store.where("purchase_orders", x => x.status === "open").length}</b><small>PO ເປີດ</small></div><div><b>${Store.where("purchase_requisitions", x => x.status === "pending").length}</b><small>PR ລໍ</small></div></div></a>
      </div>
      ${fableChartsCard()}
      <div class="grid lg:grid-cols-3 gap-4 mb-5">
        <div class="card p-5 lg:col-span-2">
          <h3 class="font-semibold mb-3">ກຳໄລ-ຂາດທຶນ (ຕັ້ງແຕ່ຕົ້ນປີ)</h3>
          <div class="space-y-2 text-sm">
            ${plRow("ລາຍຮັບ", pl.revenue)}
            ${plRow("ຕົ້ນທຶນສິນຄ້າທີ່ຂາຍ (COGS)", -pl.cogs)}
            ${plRow("ກຳໄລຂັ້ນຕົ້ນ", pl.grossProfit, true)}
            ${plRow("ຄ່າໃຊ້ຈ່າຍ", -pl.expense)}
            ${plRow("ກຳໄລສຸດທິ", pl.net, true, pl.net >= 0 ? "#15803d" : "#b91c1c")}
          </div>
        </div>
        <div class="card p-5">
          <h3 class="font-semibold mb-3">AR ຕາມອາຍຸໜີ້</h3>
          <div class="space-y-2 text-sm">
            ${Object.entries(agingAr).map(([k, v]) => `<div class="flex justify-between"><span class="text-slate-500">${k} ວັນ</span><b>${M(v)}</b></div>`).join("")}
          </div>
        </div>
      </div>
      <div class="grid lg:grid-cols-2 gap-4 mb-4">
        <div class="card p-5"><h3 class="font-semibold mb-3">🔴 Top 5 ເກີນກຳນົດ</h3>
          ${Store.where("invoices",i=>(i.status==="posted"||i.status==="partial")&&new Date(i.due_date||i.date)<new Date()).sort((a,b)=>(a.due_date||"").localeCompare(b.due_date||"")).slice(0,5).map(i=>`<div class="flex justify-between text-sm py-1 border-b border-slate-100"><span>${E(i.number)} · ${E((Store.get("customers",i.customer_id)||{}).name||"")}</span><b>${M(Number(i.total)-(Number(i.paid)||0))}</b></div>`).join("")||'<p class="text-slate-400 text-sm">ບໍ່ມີ</p>'}
        </div>
        <div class="card p-5"><h3 class="font-semibold mb-3">📄 ເອກະສານຄ້າງ</h3>
          <div class="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            <div class="flex justify-between"><span class="text-slate-500">Invoice draft</span><b>${Store.where("invoices",i=>i.status==="draft").length}</b></div>
            <div class="flex justify-between"><span class="text-slate-500">Bill draft</span><b>${Store.where("bills",b=>b.status==="draft").length}</b></div>
            <div class="flex justify-between"><span class="text-slate-500">PO ເປີດ</span><b>${Store.where("purchase_orders",p=>p.status==="open").length}</b></div>
            <div class="flex justify-between"><span class="text-slate-500">PR ລໍ</span><b>${Store.where("purchase_requisitions",p=>p.status==="pending").length}</b></div>
            <div class="flex justify-between"><span class="text-slate-500">GR/IR</span><b>${M(Acc.accountBalance("1500"))}</b></div>
            <div class="flex justify-between"><span class="text-slate-500">Overdue</span><b>${Store.where("invoices",i=>(i.status==="posted"||i.status==="partial")&&new Date(i.due_date||i.date)<new Date()).length}</b></div>
          </div>
        </div>
      </div>
      <div class="grid lg:grid-cols-2 gap-4">
        <div class="card p-5">
          <h3 class="font-semibold mb-3">⚠️ ສິນຄ້າໃກ້ໝົດ (${low.length})</h3>
          ${low.length ? low.map(i => `<div class="flex justify-between text-sm py-1 border-b border-slate-100"><span>${E(i.name)}</span><span class="badge ${Number(i.qty) <= 0 ? "red" : "amber"}">${i.qty} ${E(i.uom || "")}</span></div>`).join("") : '<p class="text-slate-400 text-sm">ບໍ່ມີ</p>'}
        </div>
        <div class="card p-5">
          <h3 class="font-semibold mb-3">📒 Journal ລ່າສຸດ</h3>
          ${recentJe.length ? recentJe.map(j => `<div class="flex justify-between text-sm py-1 border-b border-slate-100"><span>${E(j.number)} · ${E(j.memo)}</span><b>${M(j.total_debit)}</b></div>`).join("") : '<p class="text-slate-400 text-sm">ຍັງບໍ່ມີ</p>'}
        </div>
      </div>`;
  }
  const plRow = (label, val, bold, color) => `<div class="flex justify-between ${bold ? "font-semibold border-t border-slate-200 pt-2" : ""}"><span class="text-slate-600">${E(label)}</span><span style="color:${color || "inherit"}">${M(val)}</span></div>`;

  /* ================= 02 · CUSTOMERS ================= */
  function customers() {
    const rows = Store.all("customers");
    view().innerHTML = UI.pageHead("ລູກຄ້າ & ໃບສະເໜີ", "Sales", `<button class="btn btn-ghost" id="so">Sales Order</button><button class="btn btn-ghost" id="deliv">Delivery</button><button class="btn btn-ghost" id="c-imp">Import</button><button class="btn btn-ghost" id="c-exp">Export</button><button class="btn btn-ghost" id="cscore">Scorecard</button><button class="btn btn-ghost" id="cstmt">Statement</button><button class="btn btn-ghost" id="quote">+ ໃບສະເໜີ</button><button class="btn btn-primary" id="add">+ ລູກຄ້າໃໝ່</button>`) +
      `<div class="flex gap-6 mb-4 border-b border-slate-200"><span class="tab active">ລູກຄ້າ (${rows.length})</span><a class="tab" href="#/invoices">ໄປ Invoice →</a></div>` +
      UI.table([
        { h: "ຊື່ລູກຄ້າ", key: "name" },
        { h: "TIN", key: "tin" },
        { h: "ໂທ", key: "phone" },
        { h: "ວົງເງິນເຄຣດິດ", cls: "num", render: r => M(r.credit_limit) },
        { h: "AR ຄ້າງ", cls: "num", render: r => M(custAR(r.id)) },
        { h: "", render: r => `<button class="btn btn-ghost btn-sm" data-edit="${r.id}">ແກ້</button>` }
      ], rows);
    view().querySelector("#add").onclick = () => custForm();
    view().querySelector("#quote").onclick = () => quotesModal();
    view().querySelector("#so").onclick = () => salesOrderModal();
    view().querySelector("#deliv").onclick = () => deliveryModal();
    view().querySelector("#cstmt").onclick = () => statementModal("cust");
    view().querySelector("#cscore").onclick = () => customerScorecard();
    view().querySelector("#c-imp").onclick = () => importCustomersCSV();
    view().querySelector("#c-exp").onclick = () => exportCustomersCSV();
    view().querySelectorAll("[data-edit]").forEach(b => b.onclick = () => custForm(Store.get("customers", b.dataset.edit)));
  }
  const custAR = id => Store.where("invoices", i => i.customer_id === id && (i.status === "posted" || i.status === "partial")).reduce((s, i) => s + (Number(i.total) - (Number(i.paid) || 0)), 0);
  function custForm(c) {
    formModal(c ? "ແກ້ໄຂລູກຄ້າ" : "ລູກຄ້າໃໝ່", [
      { name: "name", label: "ຊື່ລູກຄ້າ", col: "col-span-2" },
      { name: "tin", label: "ເລກ TIN", col: "col-span-1" }, { name: "phone", label: "ເບີໂທ", col: "col-span-1" },
      { name: "email", label: "ອີເມລ", col: "col-span-1" }, { name: "terms", label: "ເງື່ອນໄຂຈ່າຍ (ວັນ)", type: "number", col: "col-span-1" },
      { name: "credit_limit", label: "ວົງເງິນເຄຣດິດ", type: "number", col: "col-span-1" }, { name: "currency", label: "ສະກຸນ", type: "select", options: [{ value: "LAK", label: "LAK ₭" }, { value: "USD", label: "USD $" }, { value: "THB", label: "THB ฿" }], col: "col-span-1" },
      { name: "address", label: "ທີ່ຢູ່", type: "textarea", col: "col-span-2" }
    ], c || { terms: 30, currency: "LAK", credit_limit: 0 }, (data, close) => {
      if (!data.name) return UI.toast("ໃສ່ຊື່ລູກຄ້າ", "warn");
      if (c) Store.update("customers", c.id, data);
      else Store.insert("customers", Object.assign({ ar_account: "1200", status: "active", created_at: new Date().toISOString() }, data));
      Acc.audit(c ? "edit" : "create", "customers", c ? c.id : "", data.name);
      close(); customers(); UI.toast("ບັນທຶກແລ້ວ", "ok");
    });
  }

  /* ================= 03 · INVOICES ================= */
  /* ---------- Invoice / Bill lists: tabs by "what needs doing" + one next step per row ---------- */
  const listFilter = { invoices: "todo", bills: "todo" };
  function docBuckets(coll) {
    const t = UI.today(), rows = Store.all(coll).sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
    const open = r => r.status === "posted" || r.status === "partial";
    const overdue = r => open(r) && r.due_date && r.due_date < t;
    return { rows, overdue, sets: {
      todo: rows.filter(r => r.status === "draft" || r.status === "pending" || overdue(r)),
      open: rows.filter(open), done: rows.filter(r => r.status === "paid"), all: rows } };
  }
  function docTabsHtml(coll, b) {
    return `<div class="seg mb-3">${[["todo", "ຕ້ອງເຮັດ"], ["open", coll === "bills" ? "ຄ້າງຈ່າຍ" : "ຄ້າງຮັບ"], ["done", coll === "bills" ? "ຈ່າຍແລ້ວ" : "ຮັບແລ້ວ"], ["all", "ທັງໝົດ"]]
      .map(([k, l]) => `<button data-df="${k}" class="${listFilter[coll] === k ? "on" : ""}">${l} (${b.sets[k].length})</button>`).join("")}</div>`;
  }
  function docNextCell(coll, r, b) {
    const s = r.status;
    if (s === "draft") return `<button class="btn btn-primary btn-sm" data-view="${r.id}">ກວດ & ລົງບັນຊີ →</button>`;
    if (s === "pending") return canApprove() ? `<button class="btn btn-ok btn-sm" data-view="${r.id}">ອະນຸມັດ →</button>` : `<span class="hint">ລໍ Manager/Admin</span>`;
    if (s === "posted" || s === "partial") return `<button class="btn ${b.overdue(r) ? "btn-danger" : "btn-primary"} btn-sm" data-pay="${r.id}">${b.overdue(r) ? "⏰ " : ""}${coll === "bills" ? "ຈ່າຍເງິນ" : "ຮັບເງິນ"} →</button>`;
    return `<button class="btn btn-ghost btn-sm" data-view="${r.id}">ເບິ່ງ</button>`;
  }
  function bindDocTabs(coll, rerender) {
    view().querySelectorAll("[data-df]").forEach(x => x.onclick = () => { listFilter[coll] = x.dataset.df; rerender(); });
  }

  function invoices() {
    const bk = docBuckets("invoices"), rows = bk.rows, shown = bk.sets[listFilter.invoices] || rows;
    const outstanding = Acc.arOutstanding();
    view().innerHTML = UI.pageHead("Invoice & Credit Note", "Invoicing", `<button class="btn btn-ghost" id="iimport">Import</button><button class="btn btn-ghost" id="recinv">Recurring</button><button class="btn btn-ghost" id="baddebt">ຕັດໜີ້ສູນ</button><button class="btn btn-ghost" id="cn">+ Credit Note</button><button class="btn btn-primary" id="add">+ ສ້າງ Invoice</button>`) +
      `<div class="grid grid-cols-3 gap-3 mb-4">${UI.kpi("ຍອດຄ້າງ AR", M(outstanding))}${UI.kpi("ເກີນກຳນົດ", M(rows.filter(bk.overdue).reduce((s, r) => s + Number(r.total) - (Number(r.paid) || 0), 0)), "", "#b91c1c")}${UI.kpi("ຕ້ອງເຮັດ", bk.sets.todo.length)}</div>` + docTabsHtml("invoices", bk) +
      UI.table([
        { h: "ເລກທີ", key: "number" },
        { h: "ລູກຄ້າ", render: r => E((Store.get("customers", r.customer_id) || {}).name || "-") },
        { h: "ວັນທີ", render: r => UI.fmtDate(r.date) },
        { h: "ຍອດລວມ", cls: "num", render: r => M(r.total) },
        { h: "ຄ້າງ", cls: "num", render: r => M(Number(r.total) - (Number(r.paid) || 0)) },
        { h: "ສະຖານະ", render: r => UI.statusBadge(r.status) + (bk.overdue(r) ? `<div class="hint text-red-600">ກຳນົດ ${E(r.due_date)}</div>` : "") },
        { h: "ຂັ້ນຕໍ່ໄປ", render: r => docNextCell("invoices", r, bk) }
      ], shown);
    bindDocTabs("invoices", invoices);
    view().querySelector("#add").onclick = () => newInvoice();
    view().querySelector("#cn").onclick = () => creditNoteModal();
    view().querySelector("#baddebt").onclick = () => badDebtModal();
    view().querySelector("#recinv").onclick = () => recurringInvoiceModal();
    view().querySelector("#iimport").onclick = () => importInvoicesX();
    view().querySelectorAll("[data-view]").forEach(b => b.onclick = () => viewInvoice(b.dataset.view));
    view().querySelectorAll("[data-pay]").forEach(b => b.onclick = () => receiveModal(Store.get("invoices", b.dataset.pay)));
  }
  function newInvoice() {
    const custs = Store.all("customers");
    if (!custs.length) return UI.toast("ເພີ່ມລູກຄ້າກ່ອນ", "warn");
    if (!Store.all("items").length) return UI.toast("ເພີ່ມສິນຄ້າກ່ອນ", "warn");
    docEditor({
      title: "ສ້າງ Invoice", lineType: "item", partyLabel: "ລູກຄ້າ",
      parties: custs.map(c => ({ value: c.id, label: c.name })),
      onSave: (h, lines, close) => {
        const cust = Store.get("customers", h.party);
        const due = new Date(new Date(h.date).getTime() + (h.terms || 0) * 86400000).toISOString().slice(0, 10);
        // FIX v1.1: ໃຊ້ອັດຕາແລກປ່ຽນຈິງ ຕາມສະກຸນລູກຄ້າ (ອັດຕາລ່າສຸດຈາກ ຕັ້ງຄ່າ → ອັດຕາແລກປ່ຽນ)
        const _cur = cust.currency || "LAK";
        let _fxr = 1;
        if (_cur !== "LAK") {
          const _fx = Store.where("fx_rates", r => r.currency === _cur && Number(r.rate) > 0).sort((a, b) => (b.date || "").localeCompare(a.date || ""))[0];
          if (_fx) { _fxr = Number(_fx.rate); UI.toast("ສະກຸນ " + _cur + " · ໃຊ້ອັດຕາ " + _fxr.toLocaleString() + " ກີບ/" + _cur, "info"); }
          else UI.toast("⚠️ ບໍ່ພົບອັດຕາແລກປ່ຽນ " + _cur + " — ຈະລົງບັນຊີ 1:1! ໄປໃສ່ທີ ຕັ້ງຄ່າ → ອັດຕາແລກປ່ຽນ ກ່ອນ Post", "warn");
        }
        // ລະບົບອະນຸມັດ: ເກີນວົງເງິນ ແລະ ຜູ້ສ້າງບໍ່ແມ່ນ Manager/Admin → ລໍອະນຸມັດ
        const _t0 = Acc.invoiceTotals(lines);
        const _st = needsApproval(_t0.total * _fxr) ? "pending" : "draft";
        const inv = Store.insert("invoices", { number: Acc.nextNumber("INV", "invoices", h.date), customer_id: h.party, date: h.date, due_date: due, currency: _cur, fx_rate: _fxr, note: h.note, project_id: h.project_id || "", cc_id: h.cc_id || "", retention_pct: h.retention_pct || 0, status: _st, paid: 0, created_at: new Date().toISOString() });
        if (_st === "pending") { UI.toast("⏳ ເກີນວົງເງິນ " + M(getApprovalLimit()) + " — ສົ່ງໃຫ້ Manager/Admin ອະນຸມັດ", "warn"); Acc.audit("submit_approval", "invoices", inv.id, inv.number); }
        lines.forEach(l => Store.insert("invoice_lines", { invoice_id: inv.id, item_id: l.item_id, qty: l.qty, price: l.price, discount: l.discount || 0, tax_code: l.tax_code }));
        // credit limit check
        const t = Acc.invoiceTotals(lines);
        const exposure = custAR(cust.id) + t.total;
        if (Number(cust.credit_limit) > 0 && exposure > Number(cust.credit_limit))
          UI.toast("⚠️ ເກີນວົງເງິນເຄຣດິດ (" + M(cust.credit_limit) + ")", "warn");
        close(); UI.toast("ສ້າງ Invoice ຮ່າງແລ້ວ", "ok"); viewInvoice(inv.id);
      }
    });
  }
  // invoices / bills use the same document page as every approval document (DocView)
  const DOC_ST = { draft: ["ຮ່າງ", "draft"], pending: ["ລໍອະນຸມັດ", "wait"], posted: ["ລົງບັນຊີແລ້ວ", "wait"], partial: ["ຮັບ/ຈ່າຍບາງສ່ວນ", "wait"], paid: ["ສຳເລັດແລ້ວ", "ok"], void: ["ຍົກເລີກ", "bad"], rejected: ["ປະຕິເສດ", "bad"] };
  const blockBtns = h => String(h).replace(/class="btn /g, 'class="btn btn-block ');
  function docJournal(je_id) {
    const j = je_id && Store.get("journal_entries", je_id); if (!j) return null;
    return [{ memo: j.number + " · " + j.memo, lines: Store.where("journal_lines", l => l.je_id === j.id).map(l => ({ account: l.account, name: l.account_name, debit: l.debit, credit: l.credit })) }];
  }
  function docSteps(status, labels) { // labels: [create, (approve), post, settle]
    const order = { draft: 0, pending: 1, posted: 2, partial: 3, paid: 4 }, at = order[status] == null ? 0 : order[status];
    return labels.map((l, i) => ({ label: l, state: status === "void" || status === "rejected" ? (i === 0 ? "done" : "wait") : i < at ? "done" : i === at ? "cur" : "wait" }));
  }
  // receipts / payment vouchers of one document as a tab (shown faded when there are none yet)
  function payTab(refType, refId, partyName, label, tone) {
    const ps = Store.where("payments", x => x.ref_type === refType && x.ref_id === refId);
    if (!ps.length) return { key: "pay", label, tone, ready: false };
    const rec = x => x.type === "receive", docNo = (Store.get(refType === "INVOICE" ? "invoices" : "bills", refId) || {}).number;
    return { key: "pay", label, tone, html: ps.map(x => DocView.paper({ titles: [rec(x) ? "ໃບຮັບເງິນ" : "ໃບຈ່າຍເງິນ", rec(x) ? "RECEIPT VOUCHER" : "PAYMENT VOUCHER"], number: x.number, date: x.date,
      meta: [[rec(x) ? "ລູກຄ້າ" : "ຜູ້ສະໜອງ", partyName], [rec(x) ? "ເຂົ້າບັນຊີ" : "ຈ່າຍຈາກ", (Store.get("bank_accounts", x.bank_account) || {}).name || ""]],
      cols: ["ລາຍການ", "ຍອດ"], rows: [[(rec(x) ? "ຮັບຊຳລະ " : "ຈ່າຍຕາມ ") + docNo, M(x.amount)]], totals: [["ຍອດ", M(x.amount), true]] })).join('<div style="height:26px"></div>') };
  }

  function viewInvoice(id) {
    const inv = Store.get("invoices", id);
    const cust = Store.get("customers", inv.customer_id) || {};
    const lines = Store.where("invoice_lines", l => l.invoice_id === id);
    const t = Acc.invoiceTotals(lines);
    const bal = Number(inv.total || t.total) - (Number(inv.paid) || 0);
    const linesHtml = lines.map(l => { const it = Store.get("items", l.item_id) || {}; const g = l.qty * l.price - (l.discount || 0); return `<tr><td>${E(it.name)}</td><td class="num">${l.qty}</td><td class="num">${M(l.price)}</td><td class="num">${M(l.discount || 0)}</td><td class="num">${M(g)}</td></tr>`; }).join("");
    let actions = "";
    if (inv.status === "pending") actions = canApprove()
      ? `<button class="btn btn-ok" id="approve">✅ ອະນຸມັດ & ລົງບັນຊີ</button> <button class="btn btn-danger" id="reject">✕ ປະຕິເສດ</button>`
      : `<span class="hint">⏳ ລໍ Manager/Admin ອະນຸມັດ</span>`;
    else if (inv.status === "rejected") actions = `<button class="btn btn-danger" id="del">ລຶບ</button>`;
    else if (inv.status === "draft") actions = `<button class="btn btn-primary" id="post">✔ ຢືນຢັນ & ລົງບັນຊີ</button> <button class="btn btn-danger" id="del">ລຶບ</button>`;
    else if (inv.status !== "paid" && inv.status !== "void") actions = `<button class="btn btn-primary" id="receive">💰 ຮັບເງິນ</button>`;
    if (inv.status !== "draft" && inv.status !== "void") actions += ` <button class="btn btn-danger" id="voidinv">ຍົກເລີກໃບ</button>`;
    if (inv.status !== "draft" && inv.status !== "void") actions += ` <button class="btn btn-ghost" id="assignser">ຜູກ Serial</button>`;
    const invModel = { tabs: [payTab("INVOICE", id, cust.name, "ໃບຮັບເງິນ", "grn")], titles: ["ໃບແຈ້ງໜີ້ / Invoice", "TAX INVOICE"], number: inv.number, date: inv.date, status: { label: (DOC_ST[inv.status] || [inv.status, "draft"])[0], tone: (DOC_ST[inv.status] || [0, "draft"])[1] },
      stepper: docSteps(inv.status, ["ສ້າງ", "ລົງບັນຊີ", "ຮັບເງິນບາງສ່ວນ", "ຮັບເງິນຄົບ"]), meta: [["ລູກຄ້າ", cust.name], ["ທີ່ຢູ່", cust.address], ["TIN", cust.tin], ["ຄົບກຳນົດ", UI.fmtDate(inv.due_date)]], cols: ["ລາຍການ", "ຈຳນວນ", "ລາຄາ", "ຫຼຸດ", "ລວມ"],
      rows: lines.map(l => { const it = Store.get("items", l.item_id) || {}; return [it.name || "", String(l.qty), M(l.price), M(l.discount || 0), M(l.qty * l.price - (l.discount || 0))]; }),
      totals: [["ຍອດກ່ອນ VAT", M(t.subtotal - t.discount)], ["VAT", M(t.vat)], ["ຍອດລວມ", M(inv.total || t.total), true], ["ຈ່າຍແລ້ວ", M(inv.paid || 0)], ["ຄ້າງຮັບ", M(bal)]], note: inv.note, journal: docJournal(inv.je_id), steps: [], log: [],
      actions: blockBtns(`${actions}<button class="btn btn-ghost" id="iattach">📎 ເອກະສານ (${docsFor("invoices", id).length})</button><button class="btn btn-ghost" id="icopy">ສຳເນົາ</button><button class="btn btn-ghost" id="iprint">🖨 ພິມ</button>`) };
    UI.modal("Invoice " + inv.number, DocView.page(invModel), { wide: true, onMount: (body, close) => {
        const post = body.querySelector("#post"), rec = body.querySelector("#receive"), del = body.querySelector("#del");
        const iat = body.querySelector("#iattach"); if (iat) iat.onclick = () => { close(); attachDocsModal("invoices", id, "Invoice " + inv.number); };
        const ipr = body.querySelector("#iprint"); if (ipr) ipr.onclick = () => invoicePrint(inv);
        const icp = body.querySelector("#icopy"); if (icp) icp.onclick = () => { close(); copyInvoice(inv); };
        if (post) post.onclick = () => previewPost("Invoice " + inv.number, () => Acc.postInvoice(inv), () => guardedPost("invoice", inv, () => { try { Acc.postInvoice(inv); close(); listFilter.invoices = "open"; UI.toast("ລົງບັນຊີແລ້ວ ✓ ໃບນີ້ຢູ່ແທັບ \"ຄ້າງຮັບ\" — ກົດ \"ຮັບເງິນ\" ເມື່ອລູກຄ້າຈ່າຍ", "ok"); invoices(); } catch (e) { UI.toast(e.message, "err"); } }));
        if (del) del.onclick = () => { Store.remove("invoices", id); lines.forEach(l => Store.remove("invoice_lines", l.id)); close(); invoices(); UI.toast("ລຶບແລ້ວ", "ok"); };
        if (rec) rec.onclick = () => receiveModal(inv, close);
        const vi = body.querySelector("#voidinv"); if (vi) vi.onclick = () => UI.confirmDialog("Void invoice " + inv.number + "?", () => { Acc.voidInvoice(inv); close(); invoices(); UI.toast("Void ສຳເລັດ", "ok"); });
        const asr = body.querySelector("#assignser"); if (asr) asr.onclick = () => assignSerialModal(inv);
        const apv = body.querySelector("#approve"); if (apv) apv.onclick = () => { // approving IS posting — no second click, nothing forgotten in draft
          Store.update("invoices", id, { status: "draft", approved_by: currentRole(), approved_at: new Date().toISOString() }); Acc.audit("approve", "invoices", id, inv.number);
          const fresh = Store.get("invoices", id);
          guardedPost("invoice", fresh, () => { try { Acc.postInvoice(fresh); listFilter.invoices = "open"; UI.toast("✅ ອະນຸມັດ & ລົງບັນຊີແລ້ວ", "ok"); } catch (e) { UI.toast("ອະນຸມັດແລ້ວ ແຕ່ລົງບັນຊີບໍ່ໄດ້: " + e.message, "err"); } close(); invoices(); fableRefreshNotifs(); }, { onCancel: () => { invoices(); fableRefreshNotifs(); } });
        };
        const rej = body.querySelector("#reject"); if (rej) rej.onclick = () => UI.confirmDialog("ປະຕິເສດ " + inv.number + "?", () => { Store.update("invoices", id, { status: "rejected", approved_by: currentRole() }); Acc.audit("reject", "invoices", id, inv.number); close(); invoices(); UI.toast("ປະຕິເສດແລ້ວ", "warn"); fableRefreshNotifs(); });
      }});
  }
  function receiveModal(inv, parentClose) {
    const banks = Store.all("bank_accounts");
    const bal = Number(inv.total) - (Number(inv.paid) || 0);
    formModal("ຮັບເງິນ Invoice " + inv.number, [
      { name: "bank_id", label: "ບັນຊີຮັບເງິນ", type: "select", options: banks.map(b => ({ value: b.id, label: b.name })) },
      { name: "amount", label: "ຈຳນວນ", type: "number" }, { name: "date", label: "ວັນທີ", type: "date" }
    ], { amount: bal, date: UI.today() }, (d, close) => {
      if (d.amount <= 0) return UI.toast("ໃສ່ຈຳນວນ", "warn");
      close(); if (parentClose) parentClose();
      GateUI.send("RCPT", { invoice_id: inv.id, bank_id: d.bank_id, amount: d.amount, date: d.date }, { done: "ຮັບເງິນສຳເລັດ ✓" }); invoices();
    });
  }

  /* ================= 04 · VENDORS + PO ================= */
  function vendors() {
    const rows = Store.all("vendors");
    const pos = Store.all("purchase_orders");
    view().innerHTML = UI.pageHead("ຜູ້ສະໜອງ & PO", "Purchasing", `<button class="btn btn-primary" id="addPO">＋ ຂໍຊື້ / ສັ່ງຊື້</button><button class="btn btn-ghost" id="v-imp">Import</button><button class="btn btn-ghost" id="v-exp">Export</button><button class="btn btn-ghost" id="vscore">Scorecard</button><button class="btn btn-ghost" id="landed">Landed Cost</button><button class="btn btn-ghost" id="vstmt">Statement</button><button class="btn btn-ghost" id="dn">+ ສົ່ງຄືນ (DN)</button><button class="btn btn-ghost" id="add">+ ຜູ້ສະໜອງ</button>`) +
      `<h3 class="font-semibold mb-2">ຜູ້ສະໜອງ (${rows.length})</h3>` +
      UI.table([{ h: "ຊື່", key: "name" }, { h: "TIN", key: "tin" }, { h: "ໂທ", key: "phone" }, { h: "AP ຄ້າງ", cls: "num", render: r => M(vendAP(r.id)) }, { h: "", render: r => `<button class="btn btn-ghost btn-sm" data-edit="${r.id}">ແກ້</button>` }], rows) +
      `<h3 class="font-semibold mb-2 mt-6">ໃບສັ່ງຊື້ PO (${pos.length})</h3>` +
      UI.table([{ h: "ເລກທີ", key: "number" }, { h: "ຜູ້ສະໜອງ", render: r => E((Store.get("vendors", r.vendor_id) || {}).name) }, { h: "ວັນທີ", render: r => UI.fmtDate(r.date) }, { h: "ຍອດ", cls: "num", render: r => M(r.total) }, { h: "ສະຖານະ", render: r => UI.statusBadge(r.status) }, { h: "", render: r => r.case_id ? `<a class="btn btn-primary btn-sm" href="#/procure?id=${r.case_id}">ເປີດໃນຂະບວນການຈັດຊື້ →</a>` : `<button class="btn btn-ghost btn-sm" data-po="${r.id}">ພິມ</button>` + (r.status === "open" ? `<button class="btn btn-ghost btn-sm" data-posend="${r.id}">Send</button>` : "") + (r.status !== "received" && r.status !== "cancelled" ? `<button class="btn btn-ghost btn-sm" data-grn="${r.id}">GRN</button>` : "") + (r.status !== "received" && r.status !== "cancelled" ? `<button class="btn btn-ghost btn-sm" data-pocancel="${r.id}">Cancel</button>` : "") + `<button class="btn btn-ghost btn-sm" data-podup="${r.id}">Dup</button>` + (r.status === "received" ? `<button class="btn btn-ghost btn-sm" data-pobill="${r.id}">→ Bill</button><button class="btn btn-danger btn-sm" data-govoid="${r.id}">Void GRN</button>` : "") }], pos);
    view().querySelector("#add").onclick = () => vendForm();
    view().querySelector("#addPO").onclick = () => ProcureUI.newCase();
    view().querySelector("#dn").onclick = () => debitNoteModal();
    view().querySelector("#landed").onclick = () => landedCostAllocModal();
    view().querySelector("#vscore").onclick = () => vendorScorecard();
    view().querySelector("#v-imp").onclick = () => importVendorsCSV();
    view().querySelector("#v-exp").onclick = () => exportVendorsCSV();
    view().querySelector("#vstmt").onclick = () => statementModal("vend");
    view().querySelectorAll("[data-edit]").forEach(b => b.onclick = () => vendForm(Store.get("vendors", b.dataset.edit)));
    view().querySelectorAll("[data-grn]").forEach(b => b.onclick = () => receivePO(b.dataset.grn));
    view().querySelectorAll("[data-po]").forEach(b => b.onclick = () => poPrint(Store.get("purchase_orders", b.dataset.po)));
    view().querySelectorAll("[data-posend]").forEach(b => b.onclick = () => poSend(b.dataset.posend));
    view().querySelectorAll("[data-pocancel]").forEach(b => b.onclick = () => poCancel(b.dataset.pocancel));
    view().querySelectorAll("[data-podup]").forEach(b => b.onclick = () => poDuplicate(b.dataset.podup));
    view().querySelectorAll("[data-pobill]").forEach(b => b.onclick = () => billFromPO(b.dataset.pobill));
    view().querySelectorAll("[data-govoid]").forEach(b => b.onclick = () => voidGRNAction(b.dataset.govoid));
  }
  const vendAP = id => Store.where("bills", x => x.vendor_id === id && (x.status === "posted" || x.status === "partial")).reduce((s, x) => s + (Number(x.total) - (Number(x.paid) || 0)), 0);
  function vendForm(c) {
    formModal(c ? "ແກ້ໄຂຜູ້ສະໜອງ" : "ຜູ້ສະໜອງໃໝ່", [
      { name: "name", label: "ຊື່ຜູ້ສະໜອງ" }, { name: "tin", label: "TIN", col: "col-span-1" }, { name: "phone", label: "ໂທ", col: "col-span-1" },
      { name: "email", label: "ອີເມລ", col: "col-span-1" }, { name: "terms", label: "ເງື່ອນໄຂ (ວັນ)", type: "number", col: "col-span-1" }, { name: "address", label: "ທີ່ຢູ່", type: "textarea" }
    ], c || { terms: 30 }, (data, close) => {
      if (!data.name) return UI.toast("ໃສ່ຊື່", "warn");
      if (c) Store.update("vendors", c.id, data);
      else Store.insert("vendors", Object.assign({ ap_account: "2100", currency: "LAK", status: "active", created_at: new Date().toISOString() }, data));
      close(); vendors(); UI.toast("ບັນທຶກແລ້ວ", "ok");
    });
  }
  function receivePO(id) {
    const po = Store.get("purchase_orders", id);
    const lines = Store.where("po_lines", l => l.po_id === id);
    UI.confirmDialog("ຮັບສິນຄ້າເຂົ້າ (GRN) ຕາມ PO " + po.number + "? ຈະເພີ່ມ stock + ສ້າງ JE (Dr ສິນຄ້າ / Cr GR-IR).", () => {
      const jl = []; let tot = 0;
      lines.forEach(l => { const it = Store.get("items", l.item_id); if (it && it.type === "stock") Acc.recordMove(it.id, "in", l.qty, l.price, "GRN", po.id); tot += l.qty * l.price; });
      jl.push({ account: "1300", debit: tot, credit: 0, memo: "ຮັບສິນຄ້າ GRN" });
      jl.push({ account: "1500", debit: 0, credit: tot, memo: "GR/IR " + po.number });
      Acc.postJournal({ date: UI.today(), source_type: "GRN", source_id: po.id, memo: "GRN " + po.number, lines: jl });
      Store.update("purchase_orders", id, { status: "received" });
      vendors(); UI.toast("ຮັບເຂົ້າ stock ສຳເລັດ", "ok");
    });
  }

  /* ================= 05 · BILLS ================= */
  function bills() {
    const bk = docBuckets("bills"), rows = bk.rows, shown = bk.sets[listFilter.bills] || rows;
    view().innerHTML = UI.pageHead("Bill & ຄ່າໃຊ້ຈ່າຍ", "Bills", `<button class="btn btn-ghost" id="bimport">Import</button><button class="btn btn-ghost" id="wht">WHT</button><button class="btn btn-ghost" id="qexp">⚡ Quick Expense</button><button class="btn btn-primary" id="add">+ ສ້າງ Bill</button>`) +
      `<div class="grid grid-cols-3 gap-3 mb-4">${UI.kpi("ຍອດຄ້າງ AP", M(Acc.apOutstanding()))}${UI.kpi("ເກີນກຳນົດ", M(rows.filter(bk.overdue).reduce((s, r) => s + Number(r.total) - (Number(r.paid) || 0), 0)), "", "#b91c1c")}${UI.kpi("ຕ້ອງເຮັດ", bk.sets.todo.length)}</div>` + docTabsHtml("bills", bk) +
      UI.table([{ h: "ເລກທີ", key: "number" }, { h: "ຜູ້ສະໜອງ", render: r => E((Store.get("vendors", r.vendor_id) || {}).name) }, { h: "ວັນທີ", render: r => UI.fmtDate(r.date) }, { h: "ຍອດ", cls: "num", render: r => M(r.total) }, { h: "ຄ້າງ", cls: "num", render: r => M(Number(r.total) - (Number(r.paid) || 0)) }, { h: "ສະຖານະ", render: r => UI.statusBadge(r.status) + (bk.overdue(r) ? `<div class="hint text-red-600">ກຳນົດ ${E(r.due_date)}</div>` : "") }, { h: "ຂັ້ນຕໍ່ໄປ", render: r => docNextCell("bills", r, bk) }], shown);
    bindDocTabs("bills", bills);
    view().querySelector("#add").onclick = () => newBill();
    view().querySelector("#qexp").onclick = () => quickExpenseModal();
    view().querySelector("#wht").onclick = () => whtEntryModal();
    view().querySelector("#bimport").onclick = () => importBillsX();
    view().querySelectorAll("[data-view]").forEach(b => b.onclick = () => viewBill(b.dataset.view));
    view().querySelectorAll("[data-pay]").forEach(b => b.onclick = () => payBillModal(Store.get("bills", b.dataset.pay)));
  }
  function payBillModal(bill, parentClose) {
    const banks = Store.all("bank_accounts"), bal = Number(bill.total) - (Number(bill.paid) || 0);
    formModal("ຈ່າຍ Bill " + bill.number, [{ name: "bank_id", label: "ຈ່າຍຈາກບັນຊີ", type: "select", options: banks.map(b => ({ value: b.id, label: b.name })) }, { name: "amount", label: "ຈຳນວນ", type: "number" }, { name: "date", label: "ວັນທີ", type: "date" }], { amount: bal, date: UI.today() }, (d, c2) => {
      if (d.amount <= 0) return UI.toast("ໃສ່ຈຳນວນ", "warn");
      c2(); if (parentClose) parentClose();
      GateUI.send("PAYV", { bill_id: bill.id, bank_id: d.bank_id, amount: d.amount, date: d.date }, { done: "ຈ່າຍເງິນສຳເລັດ ✓" }); bills();
    });
  }
  function newBill() {
    const vends = Store.all("vendors"); if (!vends.length) return UI.toast("ເພີ່ມຜູ້ສະໜອງກ່ອນ", "warn");
    docEditor({ title: "ສ້າງ Bill", lineType: "expense", partyLabel: "ຜູ້ສະໜອງ", defaultTax: "tax_in10", parties: vends.map(v => ({ value: v.id, label: v.name })),
      onSave: (h, lines, close) => {
        const due = new Date(new Date(h.date).getTime() + (h.terms || 0) * 86400000).toISOString().slice(0, 10);
        const _t0 = Acc.billTotals(lines);
        const _st = needsApproval(_t0.total) ? "pending" : "draft";
        const bill = Store.insert("bills", { number: Acc.nextNumber("BILL", "bills", h.date), vendor_id: h.party, date: h.date, due_date: due, currency: "LAK", fx_rate: 1, note: h.note, project_id: h.project_id || "", cc_id: h.cc_id || "", status: _st, paid: 0, created_at: new Date().toISOString() });
        lines.forEach(l => Store.insert("bill_lines", { bill_id: bill.id, account_id: l.account_id, description: l.description, qty: l.qty, price: l.price, tax_code: l.tax_code }));
        if (_st === "pending") { UI.toast("⏳ ເກີນວົງເງິນ " + M(getApprovalLimit()) + " — ສົ່ງໃຫ້ Manager/Admin ອະນຸມັດ", "warn"); Acc.audit("submit_approval", "bills", bill.id, bill.number); }
        close(); UI.toast(_st === "pending" ? "ສ້າງ Bill — ລໍອະນຸມັດ" : "ສ້າງ Bill ຮ່າງແລ້ວ", "ok"); viewBill(bill.id);
      }});
  }
  function viewBill(id) {
    const bill = Store.get("bills", id); const vend = Store.get("vendors", bill.vendor_id) || {};
    const lines = Store.where("bill_lines", l => l.bill_id === id); const t = Acc.billTotals(lines);
    const bal = Number(bill.total || t.total) - (Number(bill.paid) || 0);
    const lh = lines.map(l => `<tr><td>${E(Acc.accName(l.account_id))}<div class="hint">${E(l.description || "")}</div></td><td class="num">${M(l.qty * l.price)}</td></tr>`).join("");
    let actions = "";
    if (bill.status === "pending") actions = canApprove()
      ? `<button class="btn btn-ok" id="approve">✅ ອະນຸມັດ & ລົງບັນຊີ</button> <button class="btn btn-danger" id="reject">✕ ປະຕິເສດ</button>`
      : `<span class="hint">⏳ ລໍ Manager/Admin ອະນຸມັດ</span>`;
    else if (bill.status === "rejected") actions = `<button class="btn btn-danger" id="del">ລຶບ</button>`;
    else if (bill.status === "draft") actions = `<button class="btn btn-primary" id="post">✔ ຢືນຢັນ & ລົງບັນຊີ</button> <button class="btn btn-danger" id="del">ລຶບ</button>`;
    else if (bill.status !== "paid" && bill.status !== "void") actions = `<button class="btn btn-primary" id="pay">💸 ຈ່າຍເງິນ</button>`;
    if (bill.status !== "draft" && bill.status !== "void" && bill.status !== "pending" && bill.status !== "rejected") actions += ` <button class="btn btn-danger" id="voidbill">Void</button>`;
    const billModel = { tabs: (bill.case_id ? ProcureUI.tabsFor(bill.case_id) : []).concat([payTab("BILL", id, vend.name, "ໃບຈ່າຍເງິນ", "pay")]), tabTone: "bill", titles: ["ໃບບິນຊື້ / Bill", "SUPPLIER BILL"], number: bill.number, date: bill.date, status: { label: (DOC_ST[bill.status] || [bill.status, "draft"])[0], tone: (DOC_ST[bill.status] || [0, "draft"])[1] },
      stepper: docSteps(bill.status, ["ສ້າງ", "ລົງບັນຊີ", "ຈ່າຍບາງສ່ວນ", "ຈ່າຍຄົບ"]), meta: [["ຜູ້ສະໜອງ", vend.name], ["ຄົບກຳນົດ", UI.fmtDate(bill.due_date)]], cols: ["ບັນຊີ / ລາຍລະອຽດ", "ຍອດ"], rows: lines.map(l => [(Acc.accName(l.account_id) || "") + (l.description ? " — " + l.description : ""), M((Number(l.qty) || 1) * (Number(l.price) || 0))]),
      totals: [["ກ່ອນ VAT", M(t.subtotal)], ["VAT", M(t.vat)], ["ຍອດລວມ", M(bill.total || t.total), true], ["ຄ້າງຈ່າຍ", M(bal)]], note: bill.note, journal: docJournal(bill.je_id), steps: [], log: [],
      actions: blockBtns(`<button class="btn btn-ghost" id="battach">📎 ເອກະສານ (${docsFor("bills", id).length})</button><button class="btn btn-ghost" id="bcopy">ສຳເນົາ</button><button class="btn btn-ghost" id="bprint">🖨 ພິມ</button>${actions}`) };
    UI.modal("Bill " + bill.number, DocView.page(billModel), { wide: true, onMount: (body, close) => {
        const p = body.querySelector("#post"), pay = body.querySelector("#pay"), del = body.querySelector("#del");
        const bat = body.querySelector("#battach"); if (bat) bat.onclick = () => { close(); attachDocsModal("bills", id, "Bill " + bill.number); };
        const bpr = body.querySelector("#bprint"); if (bpr) bpr.onclick = () => billPrint(bill);
        const bcp = body.querySelector("#bcopy"); if (bcp) bcp.onclick = () => { close(); copyBill(bill); };
        const vbl = body.querySelector("#voidbill"); if (vbl) vbl.onclick = () => UI.confirmDialog("Void bill " + bill.number + "?", () => { Acc.voidBill(bill); close(); bills(); UI.toast("Void ສຳເລັດ", "ok"); });
        if (p) p.onclick = () => previewPost("Bill " + bill.number, () => Acc.postBill(bill), () => guardedPost("bill", bill, () => { try { Acc.postBill(bill); close(); listFilter.bills = "open"; UI.toast("ລົງບັນຊີແລ້ວ ✓ ໃບນີ້ຢູ່ແທັບ \"ຄ້າງຈ່າຍ\" — ກົດ \"ຈ່າຍເງິນ\" ເມື່ອຈ່າຍ", "ok"); bills(); } catch (e) { UI.toast(e.message, "err"); } }));
        if (del) del.onclick = () => { Store.remove("bills", id); lines.forEach(l => Store.remove("bill_lines", l.id)); close(); bills(); };
        const apv = body.querySelector("#approve"); if (apv) apv.onclick = () => { // approving IS posting
          Store.update("bills", id, { status: "draft", approved_by: currentRole(), approved_at: new Date().toISOString() }); Acc.audit("approve", "bills", id, bill.number);
          const fresh = Store.get("bills", id);
          guardedPost("bill", fresh, () => { try { Acc.postBill(fresh); listFilter.bills = "open"; UI.toast("✅ ອະນຸມັດ & ລົງບັນຊີແລ້ວ", "ok"); } catch (e) { UI.toast("ອະນຸມັດແລ້ວ ແຕ່ລົງບັນຊີບໍ່ໄດ້: " + e.message, "err"); } close(); bills(); fableRefreshNotifs(); }, { onCancel: () => { bills(); fableRefreshNotifs(); } });
        };
        const rej = body.querySelector("#reject"); if (rej) rej.onclick = () => UI.confirmDialog("ປະຕິເສດ " + bill.number + "?", () => { Store.update("bills", id, { status: "rejected", approved_by: currentRole() }); Acc.audit("reject", "bills", id, bill.number); close(); bills(); UI.toast("ປະຕິເສດແລ້ວ", "warn"); fableRefreshNotifs(); });
        if (pay) pay.onclick = () => payBillModal(bill, close);
      }});
  }

  /* ================= 06 · INVENTORY ================= */
  function inventory() {
    const rows = Store.all("items");
    view().innerHTML = UI.pageHead("ສິນຄ້າຄົງເຫຼືອ", "Inventory (FIFO)", `<button class="btn btn-ghost" id="openstock">Stock ຍົກມາ</button><button class="btn btn-ghost" id="bom">BOM/ສູດ</button><button class="btn btn-ghost" id="recipecost">Recipe Cost</button><button class="btn btn-ghost" id="i-imp">Import</button><button class="btn btn-ghost" id="i-exp">Export</button><button class="btn btn-ghost" id="serial">Serial</button><button class="btn btn-ghost" id="location">Location</button><button class="btn btn-ghost" id="abc">ABC</button><button class="btn btn-ghost" id="nrv">NRV</button><button class="btn btn-ghost" id="adjust">ປັບ Stock</button><button class="btn btn-primary" id="add">+ ສິນຄ້າໃໝ່</button>`) +
      UI.table([
        { h: "SKU", key: "sku" }, { h: "ຊື່", key: "name" }, { h: "ປະເພດ", render: r => r.type === "stock" ? '<span class="badge blue">ສິນຄ້າ</span>' : '<span class="badge violet">ບໍລິການ</span>' },
        { h: "ຄົງເຫຼືອ", cls: "num", render: r => r.type === "stock" ? `${Acc.stockQty(r.id)} ${E(r.uom || "")}` : "-" },
        { h: "ຕົ້ນທຶນສະເລ່ຍ", cls: "num", render: r => r.type === "stock" ? M(r.avg_cost) : "-" },
        { h: "ລາຄາຂາຍ", cls: "num", render: r => M(r.sell_price) },
        { h: "", render: r => `<button class="btn btn-ghost btn-sm" data-card="${r.id}">Stock Card</button> <button class="btn btn-ghost btn-sm" data-kardex="${r.id}">Kardex</button> <button class="btn btn-ghost btn-sm" data-edit="${r.id}">ແກ້</button>` }
      ], rows);
    view().querySelector("#add").onclick = () => itemForm();
    view().querySelector("#adjust").onclick = () => StockDocUI.list();
    view().querySelector("#nrv").onclick = () => nrvModal();
    view().querySelector("#serial").onclick = () => serialModal();
    view().querySelector("#i-imp").onclick = () => importItemsCSV();
    view().querySelector("#bom").onclick = () => bomModal();
    view().querySelector("#openstock").onclick = () => importOpeningStockX();
    view().querySelector("#recipecost").onclick = () => recipeCostReport();
    view().querySelector("#i-exp").onclick = () => exportItemsCSV();
    view().querySelector("#location").onclick = () => locationModal();
    view().querySelector("#abc").onclick = () => stockAgingModal();
    view().querySelectorAll("[data-edit]").forEach(b => b.onclick = () => itemForm(Store.get("items", b.dataset.edit)));
    view().querySelectorAll("[data-card]").forEach(b => b.onclick = () => stockCard(b.dataset.card));
    view().querySelectorAll("[data-kardex]").forEach(b => b.onclick = () => exportKardexCSV(b.dataset.kardex));
  }
  function itemForm(it) {
    formModal(it ? "ແກ້ໄຂສິນຄ້າ" : "ສິນຄ້າໃໝ່", [
      { name: "sku", label: "SKU", col: "col-span-1" }, { name: "name", label: "ຊື່ສິນຄ້າ", col: "col-span-1" },
      { name: "type", label: "ປະເພດ", type: "select", options: [{ value: "stock", label: "ສິນຄ້າ (ມີ stock)" }, { value: "service", label: "ບໍລິການ" }], col: "col-span-1" },
      { name: "uom", label: "ຫົວໜ່ວຍ (UOM)", col: "col-span-1" },
      { name: "sell_price", label: "ລາຄາຂາຍ", type: "number", col: "col-span-1" }, { name: "buy_price", label: "ລາຄາຊື້", type: "number", col: "col-span-1" },
      { name: "reorder_point", label: "ຈຸດສັ່ງຊື້ໃໝ່", type: "number", col: "col-span-1" },
      { name: "tax_code", label: "ລະຫັດ VAT", type: "select", options: Store.all("taxcodes").map(t => ({ value: t.id, label: t.name })), col: "col-span-1" },
      ...[["income_account", "ບັນຊີລາຍຮັບ", "Revenue"], ["cogs_account", "ບັນຊີຕົ້ນທຶນຂາຍ", "Expense"], ["inventory_account", "ບັນຊີສິນຄ້າຄົງເຫຼືອ", "Asset"]].map(([name, label, type]) => ({ name, label, type: "select", col: "col-span-1", options: Store.where("accounts", a => a.type === type && !a.is_header && a.is_active !== 0).map(a => ({ value: a.code, label: a.code + " " + a.name })) }))
    ], it || { type: "stock", uom: "ອັນ", sell_price: 0, buy_price: 0, reorder_point: 0, tax_code: "tax_out10", income_account: Acc.PA("REV"), cogs_account: Acc.PA("COGS"), inventory_account: Acc.PA("INV") }, (d, close) => {
      if (!d.name) return UI.toast("ໃສ່ຊື່", "warn");
      if (it) Store.update("items", it.id, d);
      else Store.insert("items", Object.assign({ income_account: "4100", inventory_account: "1300", cogs_account: "5100", qty: 0, avg_cost: d.buy_price || 0, status: "active" }, d));
      close(); inventory(); UI.toast("ບັນທຶກແລ້ວ", "ok");
    });
  }
  function stockCard(id) {
    const it = Store.get("items", id);
    const moves = Store.where("stock_moves", m => m.item_id === id).sort((a, b) => (a.date + a.seq).localeCompare(b.date + b.seq));
    let bal = 0;
    const rows = moves.map(m => { bal += m.type === "in" ? Number(m.qty) : -Number(m.qty); return `<tr><td>${UI.fmtDate(m.date)}</td><td>${E(m.ref_type)}</td><td class="num" style="color:${m.type === "in" ? "#15803d" : "#b91c1c"}">${m.type === "in" ? "+" : "−"}${m.qty}</td><td class="num">${M(m.unit_cost)}</td><td class="num">${bal}</td></tr>`; }).join("");
    UI.modal("Stock Card · " + it.name, `<div class="hint mb-3">ຄົງເຫຼືອ ${Acc.stockQty(id)} ${E(it.uom || "")} · ມູນຄ່າ ${M(Acc.stockValue(id))}</div>
      <table class="data"><thead><tr><th>ວັນທີ</th><th>ອ້າງອີງ</th><th class="num">ເຄື່ອນໄຫວ</th><th class="num">ຕົ້ນທຶນ</th><th class="num">ຄົງເຫຼືອ</th></tr></thead><tbody>${rows || '<tr><td colspan=5 class="text-center text-slate-400 py-4">ຍັງບໍ່ມີ</td></tr>'}</tbody></table>`, { wide: true });
  }

  /* ================= 07 · BANKING ================= */
  function banking() {
    const banks = Store.all("bank_accounts");
    const pays = Store.all("payments").sort((a, b) => (b.date || "").localeCompare(a.date || "")).slice(0, 50);
    view().innerHTML = UI.pageHead("ທະນາຄານ & ເງິນສົດ", "Banking", `<button class="btn btn-ghost" id="paycsv">Export CSV</button><button class="btn btn-primary" id="recon">⚡ ຈັບຄູ່ທະນາຄານ</button><button class="btn btn-ghost" id="batchpay">Batch Pay</button><button class="btn btn-ghost" id="transfer">ໂອນລະຫວ່າງບັນຊີ</button><button class="btn btn-ghost" id="advance">ຮັບເງິນມັດຈຳ</button><button class="btn btn-ghost" id="add">+ ບັນຊີທະນາຄານ</button>`) +
      `<div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-5">${banks.map(b => `<div class="kpi"><div class="label">${E(b.name)}</div><div class="value">${M(Acc.accountBalance(b.gl_account) + Number(b.opening_balance || 0))}</div><div class="hint">${E(b.number)}</div></div>`).join("")}</div>
      <h3 class="font-semibold mb-2">ລາຍການ Payment ລ່າສຸດ</h3>` +
      UI.table([{ h: "ເລກທີ", key: "number" }, { h: "ວັນທີ", render: r => UI.fmtDate(r.date) }, { h: "ປະເພດ", render: r => r.type === "receive" ? '<span class="badge green">ຮັບ</span>' : '<span class="badge red">ຈ່າຍ</span>' }, { h: "ອ້າງອີງ", render: r => E(r.ref_type) }, { h: "ຈຳນວນ", cls: "num", render: r => M(r.amount) }, { h: "", render: r => `<button class="btn btn-ghost btn-sm" data-pv="${r.id}">Voucher</button><button class="btn btn-ghost btn-sm" data-patt="${r.id}" title="ແນບໄຟລ໌ / ຮູບ">📎${docsFor("payments", r.id).length || ""}</button>` + (r.status !== "void" && r.type !== "transfer" ? `<button class="btn btn-danger btn-sm" data-pvoid="${r.id}">Void</button>` : "") }], pays);
    view().querySelector("#transfer").onclick = () => transferModal();
    view().querySelector("#advance").onclick = () => advanceModal();
    view().querySelector("#batchpay").onclick = () => batchPayModal();
    view().querySelector("#recon").onclick = () => bankReconModal();
    view().querySelector("#paycsv").onclick = () => exportPaymentsCSV();
    view().querySelectorAll("[data-pv]").forEach(b => b.onclick = () => paymentVoucherPrint(Store.get("payments", b.dataset.pv)));
    view().querySelectorAll("[data-patt]").forEach(b => b.onclick = () => attachDocsModal("payments", b.dataset.patt, "Payment " + (Store.get("payments", b.dataset.patt) || {}).number));
    view().querySelectorAll("[data-pvoid]").forEach(b => b.onclick = () => UI.confirmDialog("Void payment?", () => { Acc.voidPayment(Store.get("payments", b.dataset.pvoid)); banking(); UI.toast("Void ສຳເລັດ", "ok"); }));
    view().querySelector("#add").onclick = () => formModal("ບັນຊີທະນາຄານໃໝ່", [{ name: "name", label: "ຊື່ບັນຊີ" }, { name: "number", label: "ເລກບັນຊີ", col: "col-span-1" }, { name: "currency", label: "ສະກຸນ", col: "col-span-1" }, { name: "opening_balance", label: "ຍອດເປີດ", type: "number" }], { currency: "LAK", opening_balance: 0 }, (d, close) => { Store.insert("bank_accounts", Object.assign({ gl_account: "1100", created_at: new Date().toISOString() }, d)); close(); banking(); UI.toast("ເພີ່ມແລ້ວ", "ok"); });
  }

  /* ================= 08 · GENERAL LEDGER ================= */
  function gl() {
    let tab = "coa";
    function render() {
      view().innerHTML = UI.pageHead("ບັນຊີແຍກປະເພດ", "General Ledger", `<button class="btn btn-ghost" id="ptax">ອາກອນກຳໄລ</button><button class="btn btn-ghost" id="pshare">💰 ແບ່ງກຳໄລ</button><button class="btn btn-ghost" id="obimport">Opening Bal</button><button class="btn btn-ghost" id="jvimport">ນຳເຂົ້າປຶ້ມບັນຊີປະຈຳວັນ</button><button class="btn btn-ghost" id="coalt">ນຳເຂົ້າຜັງບັນຊີ ລາວໃຕ້ (LT)</button><button class="btn btn-ghost" id="coajw">💍 ຜັງບັນຊີ ຮ້ານເຄື່ອງປະດັບ (LT)</button>${profileFor() ? '<button class="btn btn-ghost" id="coapf">⚙ ປັບໃຫ້ເຂົ້າກັບທຸລະກິດ</button>' : ""}<button class="btn btn-ghost" id="coaimport">Import CoA</button><button class="btn btn-primary" id="quickrec">⚡ Quick Record</button><button class="btn btn-ghost" id="coaexp">Export CoA</button><button class="btn btn-ghost" id="recur">Recurring</button><button class="btn btn-ghost" id="fxadj">FX Adjust</button><button class="btn btn-ghost" id="yearend">ປິດສິ້ນປີ</button><button class="btn btn-primary" id="je">+ ບັນທຶກ JE</button>`) +
        `<div class="flex gap-1 mb-4 border-b border-slate-200 flex-wrap">
          ${["coa|ຜັງບັນຊີ", "tb|Trial Balance", "journal|Journal", "pl|ກຳໄລ-ຂາດທຶນ", "bs|ໃບດຸ່ນດ່ຽງ"].map(t => { const [k, l] = t.split("|"); return `<span class="tab ${tab === k ? "active" : ""}" data-tab="${k}">${l}</span>`; }).join("")}
        </div><div id="glbody"></div>`;
      view().querySelectorAll("[data-tab]").forEach(s => s.onclick = () => { tab = s.dataset.tab; render(); });
      view().querySelector("#je").onclick = () => jeForm(render);
      view().querySelector("#yearend").onclick = () => yearEndModal(render);
      view().querySelector("#fxadj").onclick = () => fxAdjustModal();
      view().querySelector("#recur").onclick = () => recurringModal();
      view().querySelector("#coaexp").onclick = () => exportCoaCSV();
      view().querySelector("#quickrec").onclick = () => quickRecordModal();
      view().querySelector("#obimport").onclick = () => importOpeningBalanceModal();
      view().querySelector("#ptax").onclick = () => profitTaxModal();
      view().querySelector("#pshare").onclick = () => profitShareModal();
      view().querySelector("#coaimport").onclick = () => importCoaCSV();
      view().querySelector("#coalt").onclick = () => importCoaLT();
      view().querySelector("#coajw").onclick = () => importCoaJewelry();
      const pf = view().querySelector("#coapf"); if (pf) pf.onclick = () => profileModal();
      view().querySelector("#jvimport").onclick = () => JVImport.modal();
      const b = view().querySelector("#glbody");
      if (tab === "coa") b.innerHTML = glCoA();
      else if (tab === "tb") b.innerHTML = glTB();
      else if (tab === "journal") { b.innerHTML = glJournal(); b.querySelectorAll("[data-je]").forEach(x => x.onclick = () => jeDetail(x.dataset.je)); }
      else if (tab === "pl") b.innerHTML = glPL();
      else if (tab === "bs") b.innerHTML = glBS();
    }
    render();
  }
  function glCoA() {
    return UI.table([{ h: "ລະຫັດ", key: "code" }, { h: "ຊື່ບັນຊີ", render: r => (r.is_header ? "<b>" : "") + E(r.name) + (r.is_header ? "</b>" : "") }, { h: "ປະເພດ", key: "type" }, { h: "ຍອດ", cls: "num", render: r => r.is_header ? "" : M(Acc.accountBalance(r.code)) }], Store.all("accounts"));
  }
  function glTB() {
    const rows = Store.where("accounts", a => a.is_active !== 0 && !a.is_header).map(a => { const b = Acc.accountBalance(a.code); const dr = (a.type === "Asset" || a.type === "Expense") ? b : 0; const cr = (a.type === "Asset" || a.type === "Expense") ? 0 : b; return { a, dr: dr > 0 ? dr : (dr < 0 ? 0 : 0), cr: cr > 0 ? cr : 0, raw: b }; }).filter(x => x.raw !== 0);
    let td = 0, tc = 0; rows.forEach(r => { if (r.raw >= 0) { if (r.a.type === "Asset" || r.a.type === "Expense") td += r.raw; else tc += r.raw; } });
    const body = rows.map(r => { const isDr = (r.a.type === "Asset" || r.a.type === "Expense"); const v = Math.abs(r.raw); return `<tr><td>${E(r.a.code)}</td><td>${E(r.a.name)}</td><td class="num">${isDr ? M(v) : ""}</td><td class="num">${!isDr ? M(v) : ""}</td></tr>`; }).join("");
    return `<div class="card overflow-hidden"><table class="data"><thead><tr><th>ລະຫັດ</th><th>ບັນຊີ</th><th class="num">Debit</th><th class="num">Credit</th></tr></thead><tbody>${body}<tr class="font-bold bg-slate-50"><td colspan=2>ລວມ</td><td class="num">${M(td)}</td><td class="num">${M(tc)}</td></tr></tbody></table></div>
      <p class="hint mt-2">${Math.abs(td - tc) < 1 ? "✔ ສົມດຸນ (Dr = Cr)" : "⚠️ ບໍ່ສົມດຸນ!"}</p>`;
  }
  function glJournal() {
    const jes = Store.all("journal_entries").sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
    return UI.table([{ h: "ເລກທີ", key: "number" }, { h: "ວັນທີ", render: r => UI.fmtDate(r.date) }, { h: "ແຫຼ່ງ", key: "source_type" }, { h: "ລາຍລະອຽດ", key: "memo" }, { h: "ຍອດ", cls: "num", render: r => M(r.total_debit) }, { h: "ສະຖານະ", render: r => UI.statusBadge(r.status) }, { h: "", render: r => `<button class="btn btn-ghost btn-sm" data-je="${r.id}">ເບິ່ງ</button>` }], jes);
  }
  function jeDetail(id) {
    const je = Store.get("journal_entries", id); const lines = Store.where("journal_lines", l => l.je_id === id);
    const nm = l => String(l.account_name || "").replace(String(l.account || "") + " ", "");
    const srcColl = { INVOICE: "invoices", BILL: "bills", PAYMENT: "payments", CREDIT_NOTE: "credit_notes", DEBIT_NOTE: "debit_notes" }[String(je.source_type).replace(/_VOID$/, "")], srcDoc = srcColl && je.source_id ? Store.get(srcColl, je.source_id) : null;
    UI.modal("JE " + je.number, `<div class="hint mb-2">${UI.fmtDate(je.date)} · ${E(je.memo)}</div><div class="mb-2"><button class="btn btn-ghost btn-sm" id="je-print">ພິມໃບສຳຄັນ</button> <button class="btn btn-ghost btn-sm" id="je-attach">📎 ເອກະສານ (${docsFor("journal_entries", id).length})</button></div><div class="hint mb-2">ແຫຼ່ງ: ${E(je.source_type || "-")}${srcDoc ? " · ເອກະສານ " + E(srcDoc.number || srcDoc.id) : ""} · ຜູ້ລົງບັນຊີ: ${E(je.posted_by || "-")}</div>
      <div class="tbl-wrap"><table class="data"><thead><tr><th>ເລກບັນຊີ</th><th>ຊື່ບັນຊີ</th><th class="num">Debit</th><th class="num">Credit</th></tr></thead><tbody>
      ${lines.map(l => `<tr><td>${E(l.account || "")}</td><td>${E(nm(l))}</td><td class="num">${l.debit ? M(l.debit) : ""}</td><td class="num">${l.credit ? M(l.credit) : ""}</td></tr>`).join("")}
      <tr class="font-bold bg-slate-50"><td colspan="2">ລວມ</td><td class="num">${M(je.total_debit)}</td><td class="num">${M(je.total_credit)}</td></tr></tbody></table></div>`, { wide: true }); { const pb = document.getElementById("je-print"); if (pb) pb.onclick = () => jePrint(id); } { const ab = document.getElementById("je-attach"); if (ab) ab.onclick = () => { attachDocsModal("journal_entries", id, "JE " + je.number); }; }
  }
  function glPL() {
    const pl = Acc.plData();
    return `<div class="card p-6">
      ${plRow("ລາຍຮັບ", pl.revenue)}${plRow("ຕົ້ນທຶນຂາຍ (COGS)", -pl.cogs)}${plRow("ກຳໄລຂັ້ນຕົ້ນ", pl.grossProfit, true)}
      ${plRow("ຄ່າໃຊ້ຈ່າຍອື່ນ", -pl.expense)}${plRow("ກຳໄລສຸດທິ", pl.net, true, pl.net >= 0 ? "#15803d" : "#b91c1c")}</div>`;
  }
  function glBS() {
    const assets = Acc.sumByType("Asset"), liab = Acc.sumByType("Liability"), eq = Acc.sumByType("Equity"), ni = Acc.plData().net;
    const totalEq = eq + ni;
    return `<div class="grid md:grid-cols-2 gap-4">
      <div class="card p-5"><h3 class="font-semibold mb-3">ຊັບສິນ (Assets)</h3>${Store.where("accounts", a => a.type === "Asset" && !a.is_header && a.is_active !== 0).map(a => plRow(a.name, Acc.accountBalance(a.code))).join("")}${plRow("ລວມຊັບສິນ", assets, true)}</div>
      <div class="card p-5"><h3 class="font-semibold mb-3">ໜີ້ສິນ & ທຶນ</h3>${Store.where("accounts", a => a.type === "Liability" && !a.is_header && a.is_active !== 0).map(a => plRow(a.name, Acc.accountBalance(a.code))).join("")}${plRow("ກຳໄລສະສົມ (ງວດນີ້)", ni)}${plRow("ລວມໜີ້ສິນ+ທຶນ", liab + totalEq, true)}</div>
      <div class="md:col-span-2 hint">${Math.abs(assets - (liab + totalEq)) < 1 ? "✔ ສົມດຸນ: A = L + E" : "⚠️ ຄວນກວດ: A ≠ L+E (ຕ່າງ " + M(assets - liab - totalEq) + ")"}</div></div>`;
  }
  function jeForm(after) {
    const accts = Store.where("accounts", a => a.is_active !== 0 && !a.is_header);
    let rows = [{ account: accts[0].code, debit: 0, credit: 0 }, { account: accts[1].code, debit: 0, credit: 0 }];
    function html() {
      return `<div class="grid grid-cols-2 gap-3 mb-3"><div><label class="field">ວັນທີ</label><input class="input" id="je-date" type="date" value="${UI.today()}"></div><div><label class="field">ລາຍລະອຽດ</label><input class="input" id="je-memo"></div></div>
      <table class="data"><thead><tr><th>ບັນຊີ</th><th class="num" style="width:130px">Debit</th><th class="num" style="width:130px">Credit</th><th></th></tr></thead><tbody id="je-rows"></tbody></table>
      <button class="btn btn-ghost btn-sm mt-2" id="je-add">+ ແຖວ</button> <button class="btn btn-ghost btn-sm mt-2" id="je-paste">Paste Excel</button>
      <div class="text-right text-sm mt-2">Dr <b id="je-td">0</b> · Cr <b id="je-tc">0</b></div>
      <div class="mt-2"><label class="field">📎 ແນບຮູບ / ໃບບິນ (ທາງເລືອກ)</label><input class="input" id="je-photo" type="file" accept="image/*,application/pdf"></div>
      <div class="flex justify-end gap-2 mt-4"><button class="btn btn-ghost" data-cancel>ຍົກເລີກ</button><button class="btn btn-primary" id="je-save">Post</button></div>`;
    }
    UI.modal("ບັນທຶກ Journal Entry", html(), { wide: true, onMount: (body, close) => {
      function renderRows() {
        body.querySelector("#je-rows").innerHTML = rows.map((r, i) => `<tr>
          <td><select class="input" data-f="account" data-i="${i}">${accts.map(a => `<option value="${a.code}" ${a.code === r.account ? "selected" : ""}>${E(a.code + " " + a.name)}</option>`).join("")}</select></td>
          <td><input class="input num" data-f="debit" data-i="${i}" type="number" value="${r.debit}"></td>
          <td><input class="input num" data-f="credit" data-i="${i}" type="number" value="${r.credit}"></td>
          <td><button class="text-red-500" data-del="${i}">✕</button></td></tr>`).join("");
        body.querySelectorAll("#je-rows input,#je-rows select").forEach(el => el.onchange = () => { const i = +el.dataset.i, f = el.dataset.f; rows[i][f] = f === "account" ? el.value : (parseFloat(el.value) || 0); totals(); });
        body.querySelectorAll("[data-del]").forEach(b => b.onclick = () => { rows.splice(+b.dataset.del, 1); renderRows(); });
        totals();
      }
      function totals() { const td = rows.reduce((s, r) => s + (+r.debit || 0), 0), tc = rows.reduce((s, r) => s + (+r.credit || 0), 0); body.querySelector("#je-td").textContent = M(td); body.querySelector("#je-tc").textContent = M(tc); }
      body.querySelector("#je-add").onclick = () => { rows.push({ account: accts[0].code, debit: 0, credit: 0 }); renderRows(); };
      body.querySelector("#je-paste").onclick = () => { UI.modal("Paste (account,debit,credit)", `<textarea class="input" id="jp" rows="6" placeholder="1200,5000,0"></textarea><div class="flex justify-end mt-3"><button class="btn btn-primary" id="jpgo">ເພີ່ມ</button></div>`, { onMount: (b2, c2) => { b2.querySelector("#jpgo").onclick = () => { b2.querySelector("#jp").value.trim().split("\n").forEach(ln => { const p = ln.split(/[,\t]/); if (p[0]) rows.push({ account: p[0].trim(), debit: parseFloat(p[1]) || 0, credit: parseFloat(p[2]) || 0 }); }); c2(); renderRows(); }; } }); };
      body.querySelector("[data-cancel]").onclick = close;
      body.querySelector("#je-save").onclick = () => { const jd = { date: body.querySelector("#je-date").value, memo: body.querySelector("#je-memo").value, lines: rows }; const jph = (body.querySelector("#je-photo").files || [])[0] || null; guardedPost("journal", jd, () => { try { const je = Acc.postJournal({ date: jd.date, source_type: "MANUAL", source_id: "", memo: jd.memo, lines: rows }); close(); if (jph && je) attachFileToRef(jph, "journal_entries", je.id); UI.toast("Post JE ສຳເລັດ", "ok"); after && after(); } catch (e) { UI.toast(e.message, "err"); } }); };
      renderRows();
    }});
  }

  /* ================= 09 · FIXED ASSETS ================= */
  function assets() {
    const rows = Store.all("assets");
    view().innerHTML = UI.pageHead("ຊັບສິນຖາວອນ", "Fixed Assets", `<button class="btn btn-ghost" id="run">▶ Run ຄ່າເສື່ອມ (ເດືອນນີ້)</button><button class="btn btn-ghost" id="deprdocs">ໃບຄ່າເສື່ອມ</button><button class="btn btn-ghost" id="aimport">Import</button><button class="btn btn-ghost" id="atransfer">ໂອນຊັບ</button><button class="btn btn-ghost" id="catchdep">Catch-up ເສື່ອມ</button><button class="btn btn-ghost" id="impair">ດ້ອຍຄ່າ</button><button class="btn btn-ghost" id="dispose">ຂາຍ/ກຳຈັດ</button><button class="btn btn-ghost" id="prepaid">ຄ່າລ່ວງໜ້າ</button><button class="btn btn-ghost" id="deferred">ລາຍຮັບລ່ວງໜ້າ</button><button class="btn btn-primary" id="add">+ ລົງທະບຽນຊັບ</button>`) +
      UI.table([{ h: "ຊື່", key: "name" }, { h: "ໝວດ", key: "category" }, { h: "ຕົ້ນທຶນ", cls: "num", render: r => M(r.cost) }, { h: "ເສື່ອມສະສົມ", cls: "num", render: r => M(r.acc_dep) }, { h: "NBV", cls: "num", render: r => M(Number(r.cost) - Number(r.acc_dep)) }, { h: "ອາຍຸ(ເດືອນ)", key: "life_months" }, { h: "ສະຖານະ", render: r => UI.statusBadge(r.status) }], rows);
    view().querySelector("#deprdocs").onclick = () => depreciationDocsModal();
    view().querySelector("#dispose").onclick = () => disposeModal();
    view().querySelector("#impair").onclick = () => impairModal();
    view().querySelector("#catchdep").onclick = () => catchDepModal();
    view().querySelector("#atransfer").onclick = () => assetTransferModal();
    view().querySelector("#aimport").onclick = () => importAssetsX();
    view().querySelector("#prepaid").onclick = () => prepaidModal();
    view().querySelector("#deferred").onclick = () => deferredModal();
    view().querySelector("#add").onclick = () => formModal("ລົງທະບຽນຊັບສິນ", [{ name: "name", label: "ຊື່ຊັບສິນ" }, { name: "category", label: "ໝວດ", col: "col-span-1" }, { name: "cost", label: "ຕົ້ນທຶນ", type: "number", col: "col-span-1" }, { name: "life_months", label: "ອາຍຸໃຊ້ (ເດືອນ)", type: "number", col: "col-span-1" }, { name: "date", label: "ວັນທີໄດ້ມາ", type: "date", col: "col-span-1" },
      { name: "booking", label: "ການລົງບັນຊີ", type: "select", options: [{ value: "purchase", label: "ຊື້ໃໝ່ — Dr ຊັບສິນ · Cr ທະນາຄານ/ເງິນສົດ (ຍອດບໍ່ລວມ VAT)" }, { value: "opening", label: "ຊັບສິນເດີມ (ຍອດຍົກມາ) — Dr ຊັບສິນ · Cr Opening Balance Equity" }, { value: "none", label: "ລົງທະບຽນເທົ່ານັ້ນ (ບັນຊີລົງແລ້ວ ຫຼື ມາຈາກການຈັດຊື້)" }] },
      { name: "bank_id", label: "ຈ່າຍຈາກບັນຊີ (ກໍລະນີຊື້ໃໝ່)", type: "select", options: Store.all("bank_accounts").map(b => ({ value: b.id, label: b.name })) }], { life_months: 60, date: UI.today(), booking: "purchase" }, (d, close) => {
      if (!(Number(d.cost) > 0)) return UI.toast("ໃສ່ຕົ້ນທຶນ", "warn");
      try {
        if (d.booking === "purchase" || d.booking === "opening") {
          const bank = Store.get("bank_accounts", d.bank_id), cr = d.booking === "purchase" ? (bank || {}).gl_account : "3900";
          if (!cr) return UI.toast("ເລືອກບັນຊີທະນາຄານ", "warn");
          Acc.postJournal({ date: d.date, source_type: "ASSET", source_id: "", memo: (d.booking === "purchase" ? "ຊື້ຊັບສິນ " : "ຊັບສິນຍົກມາ ") + d.name, lines: [{ account: "1700", debit: Number(d.cost), credit: 0, memo: d.name }, { account: cr, debit: 0, credit: Number(d.cost), memo: d.name }] });
        }
        const rest = Object.assign({}, d); delete rest.booking; delete rest.bank_id;
        Store.insert("assets", Object.assign({ method: "straight", acc_dep: 0, status: "active" }, rest));
        close(); assets(); UI.toast("ລົງທະບຽນແລ້ວ" + (d.booking === "none" ? " (ບໍ່ມີ Journal)" : " + ລົງບັນຊີ"), "ok");
      } catch (e) { UI.toast(e.message, "err"); }
    });
    view().querySelector("#run").onclick = () => {
      try {
        const day0 = UI.today(), period = day0.slice(0, 7), sim = PostMon.simulate(() => Autopost.manual("DEPR", "", day0));
        if (!sim.ok) throw new Error(sim.error);
        const amt = ((sim.entries[0] || { lines: [] }).lines.find(l => l.debit) || { debit: 0 }).debit;
        GateUI.send("DEPR", { period, date: day0, amount: amt }, { key: "DEPR:" + period, done: "Run ຄ່າເສື່ອມ " + M(amt) + " ສຳເລັດ", after: () => assets() });
      } catch (e) { UI.toast(e.message, "warn"); }
    };
  }

  /* ================= 10 · PAYROLL ================= */
  const PIT_BRACKETS = [[1500000, 5], [3000000, 10], [6000000, 15], [9000000, 20], [12000000, 25], [Infinity, 30]];
  function calcPIT(taxable) { let last = 0, tax = 0; for (const [cap, rate] of getPitBrackets()) { if (taxable > last) { const amt = Math.min(taxable, cap) - last; tax += amt * rate / 100; last = cap; } else break; } return Acc.round(tax); }
  function payroll() {
    const emps = Store.all("employees");
    const runs = Store.all("payroll").sort((a, b) => (b.period || "").localeCompare(a.period || ""));
    view().innerHTML = UI.pageHead("ເງິນເດືອນ & HR", "Payroll (ກົດໝາຍລາວ)", `<button class="btn btn-primary" id="run">▶ ຄິດເງິນເດືອນ</button><button class="btn btn-ghost" id="bankfile">Bank File</button><button class="btn btn-ghost" id="holidays">ວັນພັກ</button><button class="btn btn-ghost" id="payperiod">Pay Period</button><button class="btn btn-ghost" id="filing">Filing</button><button class="btn btn-ghost" id="pitcfg">ຕັ້ງ PIT</button><button class="btn btn-ghost" id="e-imp">Import</button><button class="btn btn-ghost" id="e-exp">Export</button><button class="btn btn-ghost" id="salrev">ປັບເງິນເດືອນ</button><button class="btn btn-ghost" id="attend">ລາພັກ</button><button class="btn btn-ghost" id="pitrec">PIT Recon</button><button class="btn btn-ghost" id="pslip">ພິມ Payslip</button><button class="btn btn-primary" id="add">+ ພະນັກງານ</button>`) +
      `<h3 class="font-semibold mb-2">ພະນັກງານ (${emps.length})</h3>` +
      UI.table([{ h: "ຊື່", key: "name" }, { h: "ພະແນກ", key: "dept" }, { h: "ຕຳແໜ່ງ", key: "position" }, { h: "ເງິນເດືອນພື້ນຖານ", cls: "num", render: r => M(r.base_salary) }, { h: "ສະຖານະ", render: r => UI.statusBadge(r.status) }], emps) +
      `<h3 class="font-semibold mb-2 mt-6">ປະຫວັດຄິດເງິນເດືອນ</h3>` +
      UI.table([{ h: "ງວດ", key: "period" }, { h: "ພະນັກງານ", key: "count" }, { h: "ລວມສຸດທິ", cls: "num", render: r => M(r.net_total) }, { h: "PIT", cls: "num", render: r => M(r.pit_total) }, { h: "LSSO", cls: "num", render: r => M(r.lsso_total) }, { h: "ສະຖານະ", render: r => UI.statusBadge(r.status) }, { h: "", render: r => (canApprovePayroll(r) ? `<button class="btn btn-ok btn-sm" data-apr="${r.id}">✓ ອະນຸມັດ & ລົງບັນຊີ</button> ` : r.status === "pending" ? `<span class="hint">ລໍ Manager/Admin</span> ` : "") + (r.status !== "void" ? `<button class="btn btn-ghost btn-sm" data-vr="${r.id}">${r.status === "pending" ? "ຍົກເລີກ" : "Void"}</button>` : "") }], runs);
    view().querySelector("#add").onclick = () => formModal("ພະນັກງານໃໝ່", [{ name: "name", label: "ຊື່" }, { name: "dept", label: "ພະແນກ", col: "col-span-1" }, { name: "position", label: "ຕຳແໜ່ງ", col: "col-span-1" }, { name: "phone", label: "ໂທ", col: "col-span-1" }, { name: "base_salary", label: "ເງິນເດືອນພື້ນຖານ", type: "number", col: "col-span-1" }, { name: "allowance", label: "ເງິນເພີ່ມ", type: "number", col: "col-span-1" }, { name: "deduction", label: "ຫັກ", type: "number", col: "col-span-1" }, { name: "start_date", label: "ວັນເລີ່ມວຽກ", type: "date" }], { start_date: UI.today() }, (d, close) => { Store.insert("employees", Object.assign({ status: "active" }, d)); close(); payroll(); UI.toast("ເພີ່ມແລ້ວ", "ok"); });
    view().querySelector("#run").onclick = () => runPayroll();
    view().querySelectorAll("[data-vr]").forEach(b => b.onclick = () => voidPayrollRun(b.dataset.vr));
    view().querySelectorAll("[data-apr]").forEach(b => b.onclick = () => approvePayrollRun(b.dataset.apr));
    view().querySelector("#pslip").onclick = () => payslipPrint();
    view().querySelector("#attend").onclick = () => attendanceLeaveModal();
    view().querySelector("#salrev").onclick = () => salaryRevisionModal();
    view().querySelector("#e-imp").onclick = () => importEmployeesCSV();
    view().querySelector("#bankfile").onclick = () => bankFileCSV();
    view().querySelector("#holidays").onclick = () => holidaysModal();
    view().querySelector("#filing").onclick = () => filingTrackerModal();
    view().querySelector("#payperiod").onclick = () => payPeriodModal();
    view().querySelector("#pitcfg").onclick = () => payrollConfigModal();
    view().querySelector("#e-exp").onclick = () => exportEmployeesCSV();
    view().querySelector("#pitrec").onclick = () => pitReconModal();
  }
  function runPayroll() {
    const emps = Store.where("employees", e => e.status === "active");
    if (!emps.length) return UI.toast("ບໍ່ມີພະນັກງານ", "warn");
    const period = UI.today().slice(0, 7);
    if (Store.where("payroll", p => p.period === period && p.status === "posted").length)
      return UI.toast("ງວດ " + period + " ຄິດ & Post ແລ້ວ — ຫ້າມຄິດຊ້ຳ (ຖ້າຜິດ ໃຫ້ Void ກ່ອນ)", "warn");
    let rowsHtml = "", grossT = 0, pitT = 0, lssoEmpT = 0, lssoErT = 0, netT = 0;
    const _ls = getLsso();
    const calc = emps.map(e => {
      const gross = (Number(e.base_salary) || 0) + (Number(e.allowance) || 0) - (Number(e.deduction) || 0);
      const lssoBase = Math.min(gross, _ls.cap); // ເພດານຖານ LSSO 4.5M
      const lssoEmp = Acc.round(lssoBase * _ls.emp / 100), lssoEr = Acc.round(lssoBase * _ls.er / 100);
      const taxable = gross - lssoEmp;
      const pit = calcPIT(taxable);
      const net = Acc.round(gross - lssoEmp - pit);
      grossT += gross; pitT += pit; lssoEmpT += lssoEmp; lssoErT += lssoEr; netT += net;
      rowsHtml += `<tr><td>${E(e.name)}</td><td class="num">${M(gross)}</td><td class="num">${M(pit)}</td><td class="num">${M(lssoEmp)}</td><td class="num">${M(net)}</td></tr>`;
      return { e, gross, lssoEmp, lssoEr, pit, net };
    });
    UI.modal("ຄິດເງິນເດືອນ ງວດ " + period, `<table class="data"><thead><tr><th>ພະນັກງານ</th><th class="num">Gross</th><th class="num">PIT</th><th class="num">LSSO ${_ls.emp}%</th><th class="num">ສຸດທິ</th></tr></thead><tbody>${rowsHtml}
      <tr class="font-bold bg-slate-50"><td>ລວມ</td><td class="num">${M(grossT)}</td><td class="num">${M(pitT)}</td><td class="num">${M(lssoEmpT)}</td><td class="num">${M(netT)}</td></tr></tbody></table>
      <p class="hint mt-2">LSSO ນາຍຈ້າງ ${_ls.er}% = ${M(lssoErT)} (ຄ່າໃຊ້ຈ່າຍ) · ເພດານຖານ LSSO ${M(_ls.cap)}</p>
      <div class="flex justify-end gap-2 mt-4"><button class="btn btn-ghost" data-cancel>ຍົກເລີກ</button><button class="btn btn-primary btn-lg" id="pp">${currentRole() === "Admin" ? "✔ ອະນຸມັດ & ລົງບັນຊີ" : "ສົ່ງຂໍອະນຸມັດ →"}</button></div>`, { wide: true, onMount: (body, close) => {
        body.querySelector("[data-cancel]").onclick = close;
        body.querySelector("#pp").onclick = () => {
          if (Store.where("payroll", p => p.period === period && (p.status === "posted" || p.status === "pending")).length) { close(); return UI.toast("ງວດ " + period + " ມີແລ້ວ (ລໍອະນຸມັດ ຫຼື Post ແລ້ວ)", "warn"); }
          const run = Store.insert("payroll", { period, count: emps.length, gross_total: Acc.round(grossT), net_total: Acc.round(netT), pit_total: Acc.round(pitT), lsso_emp: Acc.round(lssoEmpT), lsso_er: Acc.round(lssoErT), lsso_total: Acc.round(lssoEmpT + lssoErT), status: "pending", prepared_by: currentRole(), created_at: new Date().toISOString() });
          Acc.audit("submit_approval", "payroll", run.id, period);
          close();
          const rs = GateUI.send("PAYROLL", { run_id: run.id, date: UI.today() }, { key: "PAYROLL:" + period, done: "ຄິດ & ລົງບັນຊີເງິນເດືອນງວດ " + period + " ແລ້ວ ✓" });
          if (!rs) Store.remove("payroll", run.id);
          payroll();
        };
      }});
  }

  /* ================= 11 · BUDGET ================= */
  function budget() {
    const yr = UI.today().slice(0, 4);
    const plAccts = Store.where("accounts", a => a.is_active !== 0 && !a.is_header && (a.type === "Revenue" || a.type === "Expense"));
    view().innerHTML = UI.pageHead("ງົບປະມານ", "Budgeting (ປີ " + yr + ")", `<button class="btn btn-ghost" id="jobcost">Job Costing</button><button class="btn btn-ghost" id="retention">Retention</button><button class="btn btn-ghost" id="bmonthly">Monthly</button><button class="btn btn-ghost" id="bforecast">Forecast</button><button class="btn btn-ghost" id="bprefill">Pre-fill</button><button class="btn btn-ghost" id="bprojbs">Project BS</button><button class="btn btn-ghost" id="balloc">Allocation</button><button class="btn btn-ghost" id="b-imp">Import</button><button class="btn btn-ghost" id="b-exp">Export</button><button class="btn btn-ghost" id="cc">Cost Centre</button><button class="btn btn-ghost" id="proj">Project</button><button class="btn btn-primary" id="edit">✎ ຕັ້ງງົບປະມານ</button>`) +
      UI.table([
        { h: "ບັນຊີ", render: r => E(r.code + " " + r.name) },
        { h: "ງົບປະມານ", cls: "num", render: r => M(budgetOf(r.code, yr)) },
        { h: "ຈິງ (Actual)", cls: "num", render: r => M(Math.abs(Acc.accountBalance(r.code))) },
        { h: "ຕ່າງ", cls: "num", render: r => { const b = budgetOf(r.code, yr), a = Math.abs(Acc.accountBalance(r.code)); const v = b - a; return `<span style="color:${v < 0 ? "#b91c1c" : "#15803d"}">${M(v)}</span>`; } }
      ], plAccts);
    view().querySelector("#cc").onclick = () => costCentreModal();
    view().querySelector("#proj").onclick = () => projectModal();
    view().querySelector("#b-imp").onclick = () => importBudgetCSV();
    view().querySelector("#bmonthly").onclick = () => monthlyBudgetModal();
    view().querySelector("#jobcost").onclick = () => jobCostingModal();
    view().querySelector("#retention").onclick = () => retentionModal();
    view().querySelector("#bforecast").onclick = () => forecastModal();
    view().querySelector("#bprefill").onclick = () => prefillBudgetModal();
    view().querySelector("#bprojbs").onclick = () => projectBSModal();
    view().querySelector("#balloc").onclick = () => allocationWeightModal();
    view().querySelector("#b-exp").onclick = () => exportBudgetCSV();
    view().querySelector("#edit").onclick = () => {
      const fields = plAccts.map(a => ({ name: a.code, label: a.code + " " + a.name, type: "number" }));
      const vals = {}; plAccts.forEach(a => vals[a.code] = budgetOf(a.code, yr));
      formModal("ຕັ້ງງົບປະມານ ປີ " + yr, fields, vals, (d, close) => {
        plAccts.forEach(a => { const existing = Store.where("budgets", x => x.account_id === a.code && x.period === yr)[0]; if (existing) Store.update("budgets", existing.id, { amount: d[a.code] }); else Store.insert("budgets", { account_id: a.code, period: yr, amount: d[a.code] }); });
        close(); budget(); UI.toast("ບັນທຶກງົບປະມານແລ້ວ", "ok");
      });
    };
  }
  const budgetOf = (code, yr) => Store.where("budgets", x => x.account_id === code && (x.period === yr || String(x.period || "").indexOf(yr + "-") === 0)).reduce((s, x) => s + Number(x.amount), 0);

  /* ================= 12 · REPORTS & GOVERNANCE ================= */
  function reports() {
    const vatOut = Acc.accountBalance("2200"), vatIn = Acc.accountBalance("1400");
    const audit = Store.all("audit_log").sort((a, b) => (b.ts || "").localeCompare(a.ts || "")).slice(0, 20);
    view().innerHTML = UI.pageHead("ລາຍງານ", "Reports & Governance", `<button class="btn btn-primary" data-tool="anomaly">🔎 ກວດຄວາມຜິດປົກກະຕິ</button><button class="btn btn-ghost" id="r-chart">ກຣາຟ 12ດ</button><button class="btn btn-ghost" id="r-cbs">BS ປຽບທຽບ</button><button class="btn btn-ghost" id="r-fasch">ຄ່າເສື່ອມ</button><button class="btn btn-ghost" id="r-vatd">VAT ລະອຽດ</button><button class="btn btn-ghost" id="r-tbcsv">TB CSV</button><button class="btn btn-ghost" id="r-ppc">Prepaid Sheet</button><button class="btn btn-ghost" id="r-lslot">Low/Lot</button><button class="btn btn-ghost" id="r-ctb">TB ປຽບທຽບ</button><button class="btn btn-ghost" id="r-rvi">ລາຍຮັບ/ສິນຄ້າ</button><button class="btn btn-ghost" id="r-exp">ຄ່າໃຊ້ຈ່າຍ/ໝວດ</button><button class="btn btn-ghost" id="r-apage">AP Aging</button><button class="btn btn-ghost" id="r-ccpl">CC P&L</button><button class="btn btn-ghost" id="r-cmp">P&L ປຽບທຽບ</button><button class="btn btn-ghost" id="r-aged">Stock Aging</button><button class="btn btn-ghost" id="r-proj">Project P&L</button><button class="btn btn-ghost" id="r-grir">GR/IR</button><button class="btn btn-ghost" id="r-pur">ຊື້</button><button class="btn btn-ghost" id="r-me">Month-end</button><button class="btn btn-ghost" id="r-fc">Cash 13w</button><button class="btn btn-ghost" id="r-rev">ວິເຄາະລາຍຮັບ</button><button class="btn btn-ghost" id="r-gl">GL</button><button class="btn btn-ghost" id="r-wc">Working Capital</button><button class="btn btn-ghost" id="r-ecl">ECL</button><button class="btn btn-ghost" id="r-fa">ຊັບສິນ</button><button class="btn btn-ghost" id="r-cf">ກະແສເງິນສົດ</button><button class="btn btn-ghost" id="r-sv">ມູນຄ່າສະຕັອກ</button><button class="btn btn-ghost" id="r-wht">WHT</button><button class="btn btn-primary" id="r-csv">Export CSV</button>`) +
      `<div class="grid md:grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        ${reportCard("fs", "📑 ງົບການເງິນ", "ກຳໄລ-ຂາດທຶນ, ໃບດຸ່ນດ່ຽງ, ກະແສເງິນສົດ — ເລືອກປີ/ທຽບ 2 ປີ")}
        ${reportCard("gl", "📗 ບັນຊີແຍກປະເພດ", "Trial Balance, GL, P&L, ໃບດຸ່ນດ່ຽງ")}
        ${reportCard("banking", "🏦 ກະແສເງິນສົດ", "ລາຍການ Payment ຮັບ/ຈ່າຍ")}
        ${reportCard("inventory", "📦 ມູນຄ່າສະຕັອກ", "Stock valuation & Stock Card")}
      </div>
      <div class="card p-5 mb-5"><h3 class="font-semibold mb-3">🧾 VAT Return (ຍືນ DRD)</h3>
        <div class="space-y-1 text-sm">${plRow("Output VAT (ຂາຍ)", vatOut)}${plRow("Input VAT (ຊື້)", -vatIn)}${plRow("VAT ຕ້ອງຍືນ", vatOut - vatIn, true)}</div></div>
      <div class="card p-5"><h3 class="font-semibold mb-3">🛡️ Audit Log (ລ່າສຸດ)</h3>
        <div class="tbl-wrap"><table class="data"><thead><tr><th>ເວລາ</th><th>ຜູ້ໃຊ້</th><th>ການກະທຳ</th><th>ລາຍລະອຽດ</th></tr></thead><tbody>
        ${audit.map(a => `<tr><td data-label="ເວລາ">${E((a.ts || "").slice(0, 16).replace("T", " "))}</td><td data-label="ຜູ້ໃຊ້">${E(a.user)}</td><td data-label="ການກະທຳ">${E(a.action)} · ${E(a.entity)}</td><td data-label="ລາຍລະອຽດ">${E(a.detail)}</td></tr>`).join("") || '<tr><td colspan=4 class="text-center text-slate-400 py-4">ຍັງບໍ່ມີ</td></tr>'}
        </tbody></table></div></div>`;
    view().querySelectorAll("[data-goto]").forEach(c => c.onclick = () => location.hash = "#/" + c.dataset.goto);
    { const q = z => view().querySelector(z); q("#r-cf").onclick = () => cashFlowModal(); q("#r-sv").onclick = () => stockValModal(); q("#r-wht").onclick = () => whtModal(); q("#r-csv").onclick = () => exportJournalCSV(); q("#r-gl").onclick = () => glReportModal(); q("#r-wc").onclick = () => workingCapitalModal(); q("#r-ecl").onclick = () => eclModal(); q("#r-fa").onclick = () => fixedAssetReport(); q("#r-fc").onclick = () => cashForecastModal(); q("#r-rev").onclick = () => revenueAnalysisModal(); q("#r-proj").onclick = () => projectPLReport(); q("#r-grir").onclick = () => grirReport(); q("#r-pur").onclick = () => purchaseAnalysis(); q("#r-me").onclick = () => monthEndChecklist(); q("#r-aged").onclick = () => stockAgingDays(); q("#r-cmp").onclick = () => comparativePLModal(); q("#r-ccpl").onclick = () => costCentrePLReport(); q("#r-rvi").onclick = () => revenueByItemModal(); q("#r-exp").onclick = () => expenseByCategoryModal(); q("#r-apage").onclick = () => apAgingModal(); q("#r-ctb").onclick = () => comparativeTBModal(); q("#r-chart").onclick = () => chart12Modal(); q("#r-cbs").onclick = () => comparativeBSModal(); q("#r-fasch").onclick = () => faScheduleModal(); q("#r-vatd").onclick = () => vatReturnDetailModal(); q("#r-tbcsv").onclick = () => exportTrialBalanceCSV(); q("#r-ppc").onclick = () => prepaidControlSheet(); q("#r-lslot").onclick = () => lowStockLotModal(); }
  }
  const reportCard = (route, title, desc) => `<div class="card p-5 cursor-pointer hover:border-brand-300" data-goto="${route}"><div class="font-semibold">${title}</div><div class="hint mt-1">${desc}</div></div>`;

  /* ================= SETTINGS ================= */
  function settings() {
    const c = Store.get("settings", "company") || {};
    const taxes = Store.all("taxcodes");
    const tile = (id, ic, t, d, extra) => `<button class="st-tile" ${id ? `id="${id}"` : ""} ${extra || ""}><span class="st-ic">${ic}</span><span><b>${t}</b><small>${d}</small></span></button>`;
    const secs = [["co", "🏢", "ບໍລິສັດ"], ["tax", "🧾", "ພາສີ & ອັດຕາ"], ["post", "📒", "ການລົງບັນຊີ"], ["sec", "🛡", "ສິດ & ຄວາມປອດໄພ"], ["data", "💾", "ຂໍ້ມູນ & ສຳຮອງ"]];
    view().innerHTML = UI.pageHead("ຕັ້ງຄ່າ", "ບໍລິສັດ · ພາສີ · ການລົງບັນຊີ · ຄວາມປອດໄພ") +
      `<div class="st-wrap"><nav class="st-nav" role="tablist">${secs.map(([k, ic, t], i) => `<button role="tab" class="st-tab${i ? "" : " on"}" data-sec="${k}"><span>${ic}</span>${t}</button>`).join("")}</nav>
      <div class="st-body">
        <section class="st-sec" data-s="co"><div class="card p-5">
          <h3 class="st-h">ຂໍ້ມູນບໍລິສັດ</h3>
          <div class="grid sm:grid-cols-2 gap-3">
            <div class="sm:col-span-2"><label class="field">ຊື່ບໍລິສັດ</label><input class="input" id="s-name" value="${E(c.name || "")}"></div>
            <div><label class="field">TIN</label><input class="input" id="s-tin" value="${E(c.tin || "")}"></div>
            <div><label class="field">ລະຫັດນິຕິບຸກຄົນ (ໃນເລກ Voucher)</label><input class="input" id="s-ent" maxlength="8" placeholder="ເຊັ່ນ LT" value="${E(c.entity_code || "")}"></div>
            <div class="sm:col-span-2"><label class="field">ທີ່ຢູ່ (ຂຶ້ນໃນໃບ Invoice)</label><input class="input" id="s-addr" value="${E(c.address || "")}"></div>
            <div><label class="field">ເບີໂທ</label><input class="input" id="s-phone" value="${E(c.phone || "")}"></div>
            <div><label class="field">ໂລໂກ້ (ຮູບນ້ອຍ &lt; 200KB)</label><div class="flex items-center gap-3">${c.logo ? `<img src="${c.logo}" style="height:36px;border-radius:6px">` : ""}<input type="file" id="s-logo" accept="image/*" class="text-sm"></div></div>
            <div class="sm:col-span-2"><label class="field">ຂໍ້ມູນ QR ຮັບເງິນ <span class="hint">(ເລກບັນຊີ/LaoQR — ຂຶ້ນເປັນ QR ໃນໃບ Invoice)</span></label><input class="input" id="s-qr" value="${E(c.qr_payload || "")}" placeholder="ເຊັ່ນ: BCEL 010-12-00-xxxxxxx-001 ${E(c.name || "")}"></div>
          </div>
          <div class="mt-4"><button class="btn btn-ghost btn-sm" id="s-company">🏢 ຈັດການບໍລິສັດ (Multi-company)</button></div>
        </div></section>
        <section class="st-sec" data-s="tax" hidden><div class="card p-5">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3"><h3 class="st-h" style="margin:0">ລະຫັດ VAT</h3><div class="flex gap-2"><button class="btn btn-primary btn-sm" id="s-tax">+ ເພີ່ມລະຫັດ</button><button class="btn btn-ghost btn-sm" id="s-fx">💱 ອັດຕາແລກປ່ຽນ</button></div></div>
          <table class="data"><thead><tr><th>ຊື່</th><th class="num">ອັດຕາ%</th><th>ປະເພດ</th></tr></thead><tbody>
          ${taxes.map(t => `<tr><td>${E(t.name)}</td><td class="num">${t.rate}</td><td>${E(t.type)}</td></tr>`).join("")}</tbody></table>
        </div></section>
        <section class="st-sec" data-s="post" hidden><div class="card p-5">
          <h3 class="st-h">ກົດ ແລະ ເຄື່ອງມືລົງບັນຊີ</h3>
          <div class="st-tiles">
            ${tile("s-posting", "📐", "ກົດການລົງບັນຊີ", "ປະເພດເອກະສານ → ບັນຊີ Dr/Cr")}${tile("s-map", "🗺", "ຕາຕະລາງແມບປິ້ງ", "ຜັງບັນຊີທີ່ລະບົບໃຊ້")}${tile("s-mon", "📡", "ຕິດຕາມການລົງບັນຊີ", "ເບິ່ງສິ່ງທີ່ລົງແລ້ວ/ຕົກຄ້າງ")}
            ${tile("autopost", "⏱", "Auto-Posting", "ຄ່າເສື່ອມ, ລ່ວງໜ້າ, ຄ້າງຈ່າຍ + ກຳນົດວັນທີ")}${tile("", "✍️", "ຂັ້ນອະນຸມັດ", "ໂຊ່ຜູ້ອະນຸມັດຕາມປະເພດ", 'data-tool="matrix"')}
          </div>
          <div class="grid sm:grid-cols-2 gap-3 mt-5">
            <div><label class="field">ວັນລັອກບັນຊີ <span class="hint">(ຫ້າມ Post ກ່ອນວັນນີ້)</span></label><input class="input" id="s-lock" type="date" value="${E(c.lock_date || "")}"></div>
            <div><label class="field">ວົງເງິນຕ້ອງອະນຸມັດ <span class="hint">(0 = ປິດ)</span></label><input class="input" id="s-aplimit" type="text" inputmode="numeric" data-num value="${E((c.approval_limit || 0).toLocaleString("en-US"))}"></div>
          </div>
        </div></section>
        <section class="st-sec" data-s="sec" hidden><div class="card p-5">
          <h3 class="st-h">ສິດ ແລະ ຄວາມປອດໄພ</h3>
          <div class="st-tiles">
            ${tile("s-users", "👥", "ຜູ້ໃຊ້ & ຕຳແໜ່ງ", "ເພີ່ມຄົນ, ກຳນົດຕຳແໜ່ງ")}${tile("s-perms", "🔐", "Permissions Matrix", "ສິດແຕ່ລະຕຳແໜ່ງ")}${tile("guardlog", "🛡", "Guard Log", "ບັນທຶກການຖືກສະກັດ")}${tile("s-api", "🔌", "API ເຊື່ອມແອັບອື່ນ", "ຮັບຂໍ້ມູນຈາກ POS ແລະອື່ນໆ")}
          </div>
          <label class="st-check mt-5"><input type="checkbox" id="s-adv" ${c.show_advanced ? "checked" : ""}><span><b>ໂໝດຂັ້ນສູງ</b><small>ສະແດງ Tags, ຂະບວນການເອກະສານ, ແມ່ແບບ + ບັນຊີຂັ້ນສູງ (ECL, NRV, Impairment, Landed Cost, FX Adjust, Job Costing, Retention, BOM)</small></span></label>
        </div></section>
        <section class="st-sec" data-s="data" hidden><div class="card p-5">
          <h3 class="st-h">ການເກັບຂໍ້ມູນ</h3>
          <div class="text-sm mb-3">${Store.mode === "cloud" ? '<span class="badge green">☁ Cloud · Google Sheet</span>' : '<span class="badge amber">💾 Demo Mode · ເກັບໃນ browser</span>'}</div>
          <div class="flex flex-wrap gap-2 mb-2"><button class="btn btn-primary btn-sm" id="s-backup">⬇ ສຳຮອງຂໍ້ມູນ (Backup)</button><button class="btn btn-ghost btn-sm" id="s-restore">⬆ ກູ້ຄືນ (Restore)</button></div>
          <p class="hint mb-3" id="s-backup-hint">${fableLastBackupText()}</p>
          ${cloudPanelHTML()}
          ${Store.mode === "demo" ? '<div class="st-danger"><b>ເຂດອັນຕະລາຍ</b><div class="flex flex-wrap gap-2 mt-2"><button class="btn btn-danger btn-sm" id="s-reset">ລ້າງຂໍ້ມູນ Demo</button><button class="btn btn-danger btn-sm" id="s-wipe">ລ້າງທັງໝົດ — ເລີ່ມບໍລິສັດເປົ່າ</button></div></div>' : ""}
        </div></section>
        <div class="st-save" id="s-savebar"><span class="hint">ການປ່ຽນໃນແຖບ ບໍລິສັດ / ການລົງບັນຊີ / ຂັ້ນສູງ ຈະບັນທຶກພ້ອມກັນ</span><button class="btn btn-primary" id="s-save">💾 ບັນທຶກ</button></div>
      </div></div>`;
    const showSec = k => { view().querySelectorAll(".st-sec").forEach(x => { x.hidden = x.dataset.s !== k; }); view().querySelectorAll(".st-tab").forEach(x => x.classList.toggle("on", x.dataset.sec === k)); view().querySelector("#s-savebar").hidden = k === "tax" || k === "data"; };
    view().querySelectorAll(".st-tab").forEach(b => b.onclick = () => showSec(b.dataset.sec));
    bindMoneyInput(view().querySelector("#s-aplimit"));
    let _newLogo = null;
    const slg = view().querySelector("#s-logo");
    if (slg) slg.onchange = () => {
      const f = slg.files[0]; if (!f) return;
      if (f.size > 200 * 1024) return UI.toast("ຮູບໃຫຍ່ເກີນ 200KB — ຫຍໍ້ຮູບກ່ອນ", "warn");
      const rd = new FileReader(); rd.onload = () => { _newLogo = rd.result; UI.toast("ໂຫລດໂລໂກ້ແລ້ວ — ຢ່າລືມກົດບັນທຶກ", "ok"); }; rd.readAsDataURL(f);
    };
    view().querySelector("#guardlog").onclick = guardLogModal;
    view().querySelector("#autopost").onclick = autopostModal;
    view().querySelector("#s-save").onclick = () => {
      const upd = { name: view().querySelector("#s-name").value, tin: view().querySelector("#s-tin").value, lock_date: view().querySelector("#s-lock").value, entity_code: view().querySelector("#s-ent").value.trim().toUpperCase(), show_advanced: view().querySelector("#s-adv").checked,
        address: view().querySelector("#s-addr").value, phone: view().querySelector("#s-phone").value, approval_limit: numVal(view().querySelector("#s-aplimit").value), qr_payload: view().querySelector("#s-qr").value };
      if (_newLogo) upd.logo = _newLogo; else if (c.logo) upd.logo = c.logo;
      Store.update("settings", "company", upd);
      const ac = activeCompany(); if (ac && ac.id) Store.update("companies", ac.id, { name: upd.name, tin: upd.tin, logo: upd.logo || "", address: upd.address, phone: upd.phone, qr_payload: upd.qr_payload });
      UI.toast("ບັນທຶກການຕັ້ງຄ່າແລ້ວ", "ok"); boot(); buildNav(); location.hash = "#/dashboard";
    };
    const stx = view().querySelector("#s-tax"); if (stx) stx.onclick = () => taxCodeModal(); const sfx = view().querySelector("#s-fx"); if (sfx) sfx.onclick = () => fxRateModal();
    const spo = view().querySelector("#s-posting"); if (spo) spo.onclick = () => postingRulesModal();
    const sam = view().querySelector("#s-map"); if (sam) sam.onclick = () => accountMappingModal();
    const smon = view().querySelector("#s-mon"); if (smon) smon.onclick = () => postingMonitorModal();
    const scmp = view().querySelector("#s-company"); if (scmp) scmp.onclick = () => companySwitchModal();
    const sapi = view().querySelector("#s-api"); if (sapi) sapi.onclick = () => ExtInUI.open();
    const sus = view().querySelector("#s-users"); if (sus) sus.onclick = () => { location.hash = "#/usersadmin"; };
    const spm = view().querySelector("#s-perms"); if (spm) spm.onclick = () => permissionsMatrixModal();
    cloudPanelBind(view());
    const sbk = view().querySelector("#s-backup"); if (sbk) sbk.onclick = () => { fableBackup(); const h = view().querySelector("#s-backup-hint"); if (h) h.textContent = fableLastBackupText(); };
    const srt = view().querySelector("#s-restore"); if (srt) srt.onclick = () => fableRestore();
    const wp = view().querySelector("#s-wipe"); if (wp) wp.onclick = () => UI.confirmDialog("ລ້າງຂໍ້ມູນທັງໝົດ ແລ້ວເລີ່ມບໍລິສັດເປົ່າ (ບໍ່ມີລູກຄ້າ/ສິນຄ້າຕົວຢ່າງ)? ແນະນຳໃຫ້ 'ສຳຮອງຂໍ້ມູນ' ກ່ອນ — ກູ້ຄືນບໍ່ໄດ້", () => { Store.resetDemo(true); location.reload(); });
    const rs = view().querySelector("#s-reset"); if (rs) rs.onclick = () => UI.confirmDialog("ລ້າງຂໍ້ມູນ Demo ທັງໝົດ? ແນະນຳໃຫ້ກົດ 'ສຳຮອງຂໍ້ມູນ' ກ່ອນ — ຂໍ້ມູນທີ່ລ້າງແລ້ວກູ້ຄືນບໍ່ໄດ້", () => { Store.resetDemo(); location.reload(); });
  }

  /* ---------------- Global search ---------------- */
  function setupSearch() {
    const inp = document.getElementById("globalSearch"), box = document.getElementById("searchResults");
    inp.oninput = () => {
      const q = inp.value.trim().toLowerCase();
      if (!q) { box.classList.add("hidden"); return; }
      const hits = [];
      Store.all("customers").forEach(c => c.name.toLowerCase().includes(q) && hits.push(["👥 ລູກຄ້າ", c.name, "#/customers"]));
      Store.all("vendors").forEach(v => v.name.toLowerCase().includes(q) && hits.push(["🏭 ຜູ້ສະໜອງ", v.name, "#/vendors"]));
      Store.all("items").forEach(i => (i.name.toLowerCase().includes(q) || (i.sku || "").toLowerCase().includes(q)) && hits.push(["📦 ສິນຄ້າ", i.name, "#/inventory"]));
      Store.all("invoices").forEach(i => (i.number || "").toLowerCase().includes(q) && hits.push(["🧾 Invoice", i.number, "#/invoices"]));
      Store.all("bills").forEach(b => (b.number || "").toLowerCase().includes(q) && hits.push(["📥 Bill", b.number, "#/bills"]));
      Store.all("documents").filter(Filing.visible).forEach(dd => ((dd.name || "").toLowerCase().includes(q) || String(dd.tags || "").toLowerCase().includes(q)) && hits.push(["📁 ເອກະສານ", dd.name, "#/docs"]));
      box.innerHTML = hits.length ? hits.slice(0, 12).map(([t, n, h]) => `<a href="${h}" class="block px-3 py-2 hover:bg-slate-50 text-sm border-b border-slate-100"><span class="text-slate-400">${t}</span> · ${E(n)}</a>`).join("") : '<div class="px-3 py-3 text-sm text-slate-400">ບໍ່ພົບ</div>';
      box.classList.remove("hidden");
    };
    document.addEventListener("click", e => { if (!box.contains(e.target) && e.target !== inp) box.classList.add("hidden"); });
  }

  /* ================= EXTRA FEATURES (batch 2) ================= */
  function printHTML(title, html) {
    const w = window.open("", "_blank");
    if (!w) { UI.toast("ກະລຸນາອະນຸຍາດ popup", "warn"); return; }
    w.document.write('<html><head><title>' + title + '</title><style>body{font-family:"Noto Sans Lao",sans-serif;padding:24px;color:#0f172a}table{width:100%;border-collapse:collapse;margin-top:8px}td,th{border:1px solid #cbd5e1;padding:6px 8px;font-size:13px}.r{text-align:right}h2,h3{margin:4px 0}hr{border:none;border-top:1px solid #cbd5e1;margin:10px 0}</style></head><body>' + html + '</body></html>');
    w.document.close(); w.focus(); setTimeout(function () { w.print(); }, 350);
  }
  // ພິມທາງການ ໃຊ້ຮ່ວມ (ໂລໂກ້+ຫົວບໍລິສັດ+QR ຄືໃບ Invoice) — opts: {docTitle, party:{title,name,sub}, meta:[[k,v]], cols:[], rows:[[...]], totals:[[label,val,bold]], note, qrData, signLabels:[a,b]}
  function proPrint(title, opts) {
    const comp = Object.assign({}, Store.get("settings", "company") || {}, activeCompany() || {});
    const logo = comp.logo ? `<img src="${comp.logo}" style="height:52px;max-width:160px;object-fit:contain">` : `<div style="width:52px;height:52px;background:#0abab5;color:#fff;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:bold">${E((comp.name || "L").charAt(0))}</div>`;
    const qr = opts.qrData ? `<div style="text-align:center;font-size:10px;color:#64748b"><img src="https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(opts.qrData)}" style="width:90px;height:90px"><br>ສະແກນກວດສອບ</div>` : "";
    const th = (opts.cols || []).map((c, i) => `<th style="${i === 0 ? "" : "text-align:right"}">${E(c)}</th>`).join("");
    const trs = (opts.rows || []).map(r => `<tr>${r.map((c, i) => `<td class="${i === 0 ? "" : "r"}">${c}</td>`).join("")}</tr>`).join("");
    const totalRows = (opts.totals || []).map(t => `<tr><td style="border:none;${t[2] ? "font-weight:bold;font-size:15px;border-top:2px solid #0abab5" : ""}">${E(t[0])}</td><td class="r" style="border:none;${t[2] ? "font-weight:bold;font-size:15px;border-top:2px solid #0abab5" : ""}">${t[1]}</td></tr>`).join("");
    const metaHtml = (opts.meta || []).map(m => `${E(m[0])}: <b>${E(m[1])}</b>`).join(" · ");
    const p = opts.party || {};
    const signs = opts.signLabels || ["ຜູ້ອອກເອກະສານ", "ຜູ້ຮັບ"];
    printHTML(title, `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #0abab5;padding-bottom:14px">
        <div style="display:flex;gap:12px;align-items:center">${logo}<div><div style="font-size:19px;font-weight:bold">${E(comp.name || "")}</div><div style="font-size:12px;color:#475569">${E(comp.address || "")}${comp.address ? "<br>" : ""}TIN: ${E(comp.tin || "-")}${comp.phone ? " · ໂທ " + E(comp.phone) : ""}</div></div></div>
        <div style="text-align:right"><div style="font-size:22px;font-weight:bold;color:#0c7c79">${E(opts.docTitle || title)}</div><div style="font-size:12px;color:#475569">${metaHtml}</div></div>
      </div>
      <div style="display:flex;justify-content:space-between;margin:12px 0">
        <div style="font-size:13px"><div style="color:#64748b;font-size:11px;text-transform:uppercase">${E(p.title || "ຮຽນ")}</div><div style="font-weight:bold;font-size:15px">${E(p.name || "")}</div>${p.sub ? `<div style="color:#475569">${E(p.sub)}</div>` : ""}</div>
        ${qr}
      </div>
      <table><tr>${th}</tr>${trs}</table>
      ${totalRows ? `<div style="display:flex;justify-content:flex-end;margin-top:10px"><table style="width:280px">${totalRows}</table></div>` : ""}
      ${opts.note ? `<p style="font-size:12px;color:#475569;margin-top:8px">ໝາຍເຫດ: ${E(opts.note)}</p>` : ""}
      <table style="margin-top:36px"><tr><td style="border:none;text-align:center;width:50%;padding-top:28px">______________________<br>${E(signs[0])}</td><td style="border:none;text-align:center;padding-top:28px">______________________<br>${E(signs[1])}</td></tr></table>
      <p style="text-align:center;font-size:11px;color:#94a3b8;margin-top:18px">${E(comp.name || "")}</p>`);
  }
  function downloadCSV(name, csv) {
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  }

  /* Credit Note */
  function creditNoteModal() {
    const invs = Store.where("invoices", i => i.status === "posted" || i.status === "partial" || i.status === "paid");
    if (!invs.length) return UI.toast("ບໍ່ມີ Invoice ທີ່ Post ແລ້ວ", "warn");
    formModal("Credit Note — ເລືອກ Invoice", [
      { name: "invoice_id", label: "Invoice", type: "select", options: invs.map(i => ({ value: i.id, label: i.number + " · " + ((Store.get("customers", i.customer_id) || {}).name || "") })) }
    ], {}, (d, close) => { close(); cnLinesModal(Store.get("invoices", d.invoice_id)); });
  }
  function cnLinesModal(inv) {
    const lines = Store.where("invoice_lines", l => l.invoice_id === inv.id);
    const rowsHtml = lines.map((l, i) => { const it = Store.get("items", l.item_id) || {}; return `<tr><td>${E(it.name)}</td><td class="num">${l.qty}</td><td><input class="input num" data-i="${i}" type="number" value="0"></td></tr>`; }).join("");
    UI.modal("Credit Note ຈາກ " + inv.number, `<p class="hint mb-2">ໃສ່ຈຳນວນທີ່ຄືນຕໍ່ແຖວ</p>
      <table class="data"><thead><tr><th>ລາຍການ</th><th class="num">ຂາຍ</th><th class="num">ຄືນ</th></tr></thead><tbody>${rowsHtml}</tbody></table>
      <label class="flex items-center gap-2 mt-3"><input type="checkbox" id="cn-stock" checked> ຄືນສິນຄ້າເຂົ້າ stock</label>
      <div class="flex justify-end gap-2 mt-4"><button class="btn btn-ghost" data-cancel>ຍົກເລີກ</button><button class="btn btn-primary" id="cn-post">✔ ສ້າງ & Post CN</button></div>`,
      { wide: true, onMount: (body, close) => {
        body.querySelector("[data-cancel]").onclick = close;
        body.querySelector("#cn-post").onclick = () => {
          const rets = []; body.querySelectorAll("[data-i]").forEach(el => { const q = parseFloat(el.value) || 0; if (q > 0) rets.push({ line: lines[+el.dataset.i], qty: q }); });
          if (!rets.length) return UI.toast("ໃສ່ຈຳນວນຄືນ", "warn");
          const cn = Store.insert("credit_notes", { number: Acc.nextNumber("CN", "credit_notes", UI.today()), customer_id: inv.customer_id, invoice_id: inv.id, date: UI.today(), return_stock: body.querySelector("#cn-stock").checked, status: "draft", created_at: new Date().toISOString() });
          rets.forEach(r => Store.insert("cn_lines", { cn_id: cn.id, item_id: r.line.item_id, qty: r.qty, price: r.line.price, discount: 0, tax_code: r.line.tax_code }));
          try { Acc.postCreditNote(Store.get("credit_notes", cn.id)); close(); invoices(); UI.toast("ສ້າງ & Post CN ສຳເລັດ", "ok"); } catch (e) { UI.toast(e.message, "err"); }
        };
      }});
  }

  /* Purchase Return (Debit Note) */
  function debitNoteModal() {
    const vends = Store.all("vendors"), items = Store.where("items", i => i.type === "stock");
    if (!vends.length || !items.length) return UI.toast("ຕ້ອງມີຜູ້ສະໜອງ ແລະ ສິນຄ້າ", "warn");
    formModal("ສົ່ງຄືນຜູ້ສະໜອງ (Debit Note)", [
      { name: "vendor_id", label: "ຜູ້ສະໜອງ", type: "select", options: vends.map(v => ({ value: v.id, label: v.name })) },
      { name: "item_id", label: "ສິນຄ້າ", type: "select", options: items.map(i => ({ value: i.id, label: i.name + " (ຄົງ " + Acc.stockQty(i.id) + ")" })) },
      { name: "qty", label: "ຈຳນວນຄືນ", type: "number", col: "col-span-1" },
      { name: "price", label: "ລາຄາຕໍ່ໜ່ວຍ", type: "number", col: "col-span-1" }
    ], { qty: 1 }, (d, close) => {
      if (d.qty <= 0) return UI.toast("ໃສ່ຈຳນວນ", "warn");
      const dn = Store.insert("debit_notes", { number: Acc.nextNumber("DN", "debit_notes", UI.today()), vendor_id: d.vendor_id, date: UI.today(), status: "draft", created_at: new Date().toISOString() });
      Store.insert("dn_lines", { dn_id: dn.id, item_id: d.item_id, qty: d.qty, price: d.price });
      try { Acc.postDebitNote(Store.get("debit_notes", dn.id)); close(); vendors(); UI.toast("ສົ່ງຄືນ & Post ສຳເລັດ", "ok"); } catch (e) { UI.toast(e.message, "err"); }
    });
  }

  /* Bank transfer */
  function transferModal() {
    const banks = Store.all("bank_accounts"); if (banks.length < 2) return UI.toast("ຕ້ອງມີ 2 ບັນຊີຂຶ້ນໄປ", "warn");
    formModal("ໂອນລະຫວ່າງບັນຊີ", [
      { name: "from_id", label: "ຈາກບັນຊີ", type: "select", options: banks.map(b => ({ value: b.id, label: b.name })) },
      { name: "to_id", label: "ໄປບັນຊີ", type: "select", options: banks.map(b => ({ value: b.id, label: b.name })) },
      { name: "amount", label: "ຈຳນວນ", type: "number", col: "col-span-1" },
      { name: "fee", label: "ຄ່າທຳນຽມ", type: "number", col: "col-span-1" }
    ], { fee: 0 }, (d, close) => {
      if (d.from_id === d.to_id) return UI.toast("ເລືອກບັນຊີຕ່າງກັນ", "warn");
      Acc.bankTransfer({ from_id: d.from_id, to_id: d.to_id, amount: d.amount, fee: d.fee, date: UI.today() }); close(); banking(); UI.toast("ໂອນສຳເລັດ", "ok");
    });
  }

  /* Customer advance */
  function advanceModal() {
    const custs = Store.all("customers"), banks = Store.all("bank_accounts");
    if (!custs.length) return UI.toast("ຕ້ອງມີລູກຄ້າ", "warn");
    formModal("ຮັບເງິນມັດຈຳ/ລ່ວງໜ້າ", [
      { name: "customer_id", label: "ລູກຄ້າ", type: "select", options: custs.map(c => ({ value: c.id, label: c.name })) },
      { name: "bank_id", label: "ບັນຊີຮັບ", type: "select", options: banks.map(b => ({ value: b.id, label: b.name })) },
      { name: "amount", label: "ຈຳນວນ", type: "number" }
    ], {}, (d, close) => { if (d.amount <= 0) return UI.toast("ໃສ່ຈຳນວນ", "warn"); Acc.customerAdvance({ customer_id: d.customer_id, bank_id: d.bank_id, amount: d.amount, date: UI.today() }); close(); banking(); UI.toast("ຮັບເງິນມັດຈຳສຳເລັດ", "ok"); });
  }

  /* Stock adjustment */

  /* Asset dispose */
  function disposeModal() {
    const act = Store.where("assets", a => a.status === "active"), banks = Store.all("bank_accounts");
    if (!act.length) return UI.toast("ບໍ່ມີຊັບທີ່ໃຊ້ງານ", "warn");
    formModal("ຂາຍ/ກຳຈັດຊັບສິນ", [
      { name: "asset_id", label: "ຊັບສິນ", type: "select", options: act.map(a => ({ value: a.id, label: a.name + " (NBV " + M(Number(a.cost) - Number(a.acc_dep)) + ")" })) },
      { name: "proceeds", label: "ຍອດຂາຍໄດ້ (0=ຖິ້ມ)", type: "number", col: "col-span-1" },
      { name: "bank_id", label: "ຮັບເງິນເຂົ້າ", type: "select", options: banks.map(b => ({ value: b.id, label: b.name })), col: "col-span-1" }
    ], { proceeds: 0 }, (d, close) => { Acc.disposeAsset(Store.get("assets", d.asset_id), d.proceeds, d.bank_id, UI.today()); close(); assets(); UI.toast("ກຳຈັດຊັບສຳເລັດ", "ok"); });
  }

  /* Prepaid */
  function prepaidModal() {
    const rows = Store.all("prepaids"), banks = Store.all("bank_accounts");
    const body = rows.map(p => { const rem = Number(p.total) - Number(p.amortised || 0); return `<tr><td>${E(p.name)}</td><td class="num">${M(p.total)}</td><td class="num">${M(p.amortised || 0)}</td><td class="num">${M(rem)}</td><td>${p.status !== "active" ? `<button class="btn btn-ghost btn-sm" data-cap="${p.id}">ນຳເຂົ້າ</button>` : (rem > 0 ? `<button class="btn btn-ghost btn-sm" data-amt="${p.id}">ຕັດງວດ</button> <button class="btn btn-ghost btn-sm" data-amtc="${p.id}">Catch-up</button>` : "ຄົບ")}</td></tr>`; }).join("");
    UI.modal("ຄ່າໃຊ້ຈ່າຍລ່ວງໜ້າ (Prepaid)", `<button class="btn btn-primary btn-sm mb-3" id="pp-add">+ ໃໝ່</button>
      <table class="data"><thead><tr><th>ຊື່</th><th class="num">ລວມ</th><th class="num">ຕັດແລ້ວ</th><th class="num">ຄ້າງ</th><th></th></tr></thead><tbody>${body || '<tr><td colspan=5 class="text-center text-slate-400 py-3">ຍັງບໍ່ມີ</td></tr>'}</tbody></table>`,
      { wide: true, onMount: (bd, close) => {
        bd.querySelector("#pp-add").onclick = () => formModal("ຄ່າລ່ວງໜ້າໃໝ່", [{ name: "name", label: "ຊື່" }, { name: "total", label: "ຍອດລວມ", type: "number", col: "col-span-1" }, { name: "periods", label: "ຈຳນວນງວດ", type: "number", col: "col-span-1" }], { periods: 12 }, (d, c2) => { Store.insert("prepaids", { name: d.name, total: d.total, periods: d.periods, amortised: 0, status: "draft" }); c2(); close(); prepaidModal(); });
        bd.querySelectorAll("[data-cap]").forEach(b => b.onclick = () => { Acc.capitalisePrepaid(Store.get("prepaids", b.dataset.cap), banks[0] ? banks[0].id : null, UI.today()); close(); prepaidModal(); UI.toast("ນຳເຂົ້າແລ້ວ", "ok"); });
        bd.querySelectorAll("[data-amt]").forEach(b => b.onclick = () => { try { Autopost.manual("PREPAID", b.dataset.amt, UI.today()); close(); prepaidModal(); UI.toast("ຕັດງວດແລ້ວ", "ok"); } catch (e) { UI.toast(e.message, "warn"); } });
        bd.querySelectorAll("[data-amtc]").forEach(b => b.onclick = () => { const r = Autopost.run(UI.today(), { type: "PREPAID", ref: b.dataset.amtc, ignoreStart: true }); close(); prepaidModal(); UI.toast("Catch-up: ບັນທຶກ " + r.posted.length + " ງວດ (ແຕ່ລະງວດໃຊ້ວັນທີທ້າຍເດືອນ)", r.errors.length ? "warn" : "ok"); });
      }});
  }

  /* Deferred revenue */
  function deferredModal() {
    const rows = Store.all("deferreds"), banks = Store.all("bank_accounts");
    const body = rows.map(p => { const rem = Number(p.total) - Number(p.recognised || 0); return `<tr><td>${E(p.name)}</td><td class="num">${M(p.total)}</td><td class="num">${M(p.recognised || 0)}</td><td class="num">${M(rem)}</td><td>${p.status !== "active" ? `<button class="btn btn-ghost btn-sm" data-book="${p.id}">ຮັບເງິນ</button>` : (rem > 0 ? `<button class="btn btn-ghost btn-sm" data-rec="${p.id}">ຮັບຮອງງວດ</button> <button class="btn btn-ghost btn-sm" data-recc="${p.id}">Catch-up</button>` : "ຄົບ")}</td></tr>`; }).join("");
    UI.modal("ລາຍຮັບຮັບລ່ວງໜ້າ (Deferred)", `<button class="btn btn-primary btn-sm mb-3" id="df-add">+ ໃໝ່</button>
      <table class="data"><thead><tr><th>ຊື່</th><th class="num">ລວມ</th><th class="num">ຮັບຮອງແລ້ວ</th><th class="num">ຄ້າງ</th><th></th></tr></thead><tbody>${body || '<tr><td colspan=5 class="text-center text-slate-400 py-3">ຍັງບໍ່ມີ</td></tr>'}</tbody></table>`,
      { wide: true, onMount: (bd, close) => {
        bd.querySelector("#df-add").onclick = () => formModal("ລາຍຮັບລ່ວງໜ້າໃໝ່", [{ name: "name", label: "ຊື່" }, { name: "total", label: "ຍອດລວມ", type: "number", col: "col-span-1" }, { name: "periods", label: "ຈຳນວນງວດ", type: "number", col: "col-span-1" }], { periods: 6 }, (d, c2) => { Store.insert("deferreds", { name: d.name, total: d.total, periods: d.periods, recognised: 0, status: "draft" }); c2(); close(); deferredModal(); });
        bd.querySelectorAll("[data-book]").forEach(b => b.onclick = () => { if (!banks[0]) return UI.toast("ຕ້ອງມີບັນຊີທະນາຄານ", "warn"); Acc.bookDeferred(Store.get("deferreds", b.dataset.book), banks[0].id, UI.today()); close(); deferredModal(); UI.toast("ຮັບເງິນແລ້ວ", "ok"); });
        bd.querySelectorAll("[data-rec]").forEach(b => b.onclick = () => { try { Autopost.manual("DEFERRED", b.dataset.rec, UI.today()); close(); deferredModal(); UI.toast("ຮັບຮອງງວດແລ້ວ", "ok"); } catch (e) { UI.toast(e.message, "warn"); } });
        bd.querySelectorAll("[data-recc]").forEach(b => b.onclick = () => { const r = Autopost.run(UI.today(), { type: "DEFERRED", ref: b.dataset.recc, ignoreStart: true }); close(); deferredModal(); UI.toast("Catch-up: ບັນທຶກ " + r.posted.length + " ງວດ (ແຕ່ລະງວດໃຊ້ວັນທີທ້າຍເດືອນ)", r.errors.length ? "warn" : "ok"); });
      }});
  }

  /* Year-end close */
  function yearEndModal(after) {
    UI.confirmDialog("ປິດສິ້ນປີບັນຊີ? ຈະໂອນຍອດ Revenue/Expense ໄປ ກຳໄລສະສົມ.", () => { try { Acc.yearEndClose(UI.today()); UI.toast("ປິດປີສຳເລັດ", "ok"); after && after(); } catch (e) { UI.toast(e.message, "err"); } });
  }

  /* Tax code + FX rate */
  function taxCodeModal() {
    formModal("ເພີ່ມລະຫັດ VAT", [{ name: "name", label: "ຊື່" }, { name: "rate", label: "ອັດຕາ %", type: "number", col: "col-span-1" }, { name: "type", label: "ປະເພດ", type: "select", options: [{ value: "Output", label: "Output (ຂາຍ)" }, { value: "Input", label: "Input (ຊື້)" }, { value: "None", label: "ບໍ່ມີ" }], col: "col-span-1" }], { rate: 10, type: "Output" }, (d, close) => { Store.insert("taxcodes", { name: d.name, rate: d.rate, type: d.type }); close(); settings(); UI.toast("ເພີ່ມແລ້ວ", "ok"); });
  }
  function fxRateModal() {
    const rows = Store.all("fx_rates").sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    UI.modal("ອັດຕາແລກປ່ຽນ", `<button class="btn btn-primary btn-sm mb-3" id="fx-add">+ ເພີ່ມ</button>
      <table class="data"><thead><tr><th>ວັນທີ</th><th>ສະກຸນ</th><th class="num">ຕໍ່ LAK</th></tr></thead><tbody>${rows.map(r => `<tr><td>${UI.fmtDate(r.date)}</td><td>${E(r.currency)}</td><td class="num">${M(r.rate)}</td></tr>`).join("") || '<tr><td colspan=3 class="text-center text-slate-400 py-3">ຍັງບໍ່ມີ</td></tr>'}</tbody></table>`,
      { onMount: (bd, close) => { bd.querySelector("#fx-add").onclick = () => formModal("ອັດຕາໃໝ່", [{ name: "date", label: "ວັນທີ", type: "date" }, { name: "currency", label: "ສະກຸນ", col: "col-span-1" }, { name: "rate", label: "ຕໍ່ LAK", type: "number", col: "col-span-1" }], { date: UI.today(), currency: "USD" }, (d, c2) => { Store.insert("fx_rates", { date: d.date, currency: d.currency, rate: d.rate }); c2(); close(); fxRateModal(); }); }});
  }

  /* Quotes */
  function quotesModal() {
    const rows = Store.all("quotes");
    const body = rows.map(q => { const c = Store.get("customers", q.customer_id) || {}; return `<tr><td>${E(q.number)}</td><td>${E(c.name)}</td><td class="num">${M(q.total)}</td><td>${UI.statusBadge(q.status)}</td><td><button class="btn btn-ghost btn-sm" data-qp="${q.id}">ພິມ</button> <button class="btn btn-ghost btn-sm" data-qatt="${q.id}" title="ແນບໄຟລ໌ / ຮູບ">📎${docsFor("quotes", q.id).length || ""}</button> ${q.status !== "accepted" ? `<button class="btn btn-ghost btn-sm" data-conv="${q.id}">→ Invoice</button>` : ""}${q.status === "open" ? ` <button class="btn btn-ghost btn-sm" data-lost="${q.id}">Lost</button>` : ""}</td></tr>`; }).join("");
    UI.modal("ໃບສະເໜີລາຄາ (Quote)", `<div class="hint mb-2">ເປີດ: ${Store.where("quotes", x => x.status === "open").length} · ຍອມຮັບ: ${Store.where("quotes", x => x.status === "accepted").length} · Lost: ${Store.where("quotes", x => x.status === "lost").length}</div><button class="btn btn-primary btn-sm mb-3" id="q-add">+ ສ້າງ Quote</button>
      <table class="data"><thead><tr><th>ເລກທີ</th><th>ລູກຄ້າ</th><th class="num">ຍອດ</th><th>ສະຖານະ</th><th></th></tr></thead><tbody>${body || '<tr><td colspan=5 class="text-center text-slate-400 py-3">ຍັງບໍ່ມີ</td></tr>'}</tbody></table>`,
      { wide: true, onMount: (bd, close) => {
        bd.querySelector("#q-add").onclick = () => {
          const custs = Store.all("customers"); if (!custs.length) return UI.toast("ເພີ່ມລູກຄ້າກ່ອນ", "warn");
          close();
          docEditor({ title: "ສ້າງ Quote", lineType: "item", partyLabel: "ລູກຄ້າ", parties: custs.map(c => ({ value: c.id, label: c.name })), onSave: (h, lines, c2) => { const t = Acc.invoiceTotals(lines); const q = Store.insert("quotes", { number: Acc.nextNumber("QT", "quotes", h.date), customer_id: h.party, date: h.date, total: t.total, status: "open", created_at: new Date().toISOString() }); lines.forEach(l => Store.insert("quote_lines", { quote_id: q.id, item_id: l.item_id, qty: l.qty, price: l.price, discount: l.discount || 0, tax_code: l.tax_code })); c2(); UI.toast("ສ້າງ Quote ແລ້ວ", "ok"); quotesModal(); } });
        };
        bd.querySelectorAll("[data-qp]").forEach(b => b.onclick = () => quotePrint(Store.get("quotes", b.dataset.qp)));
        bd.querySelectorAll("[data-qatt]").forEach(b => b.onclick = () => { close(); attachDocsModal("quotes", b.dataset.qatt, "Quote " + (Store.get("quotes", b.dataset.qatt) || {}).number); });
        bd.querySelectorAll("[data-lost]").forEach(b => b.onclick = () => { Store.update("quotes", b.dataset.lost, { status: "lost" }); close(); quotesModal(); });
        bd.querySelectorAll("[data-conv]").forEach(b => b.onclick = () => { const q = Store.get("quotes", b.dataset.conv); const ql = Store.where("quote_lines", l => l.quote_id === q.id); const due = new Date(new Date(q.date).getTime() + 30 * 86400000).toISOString().slice(0, 10); const inv = Store.insert("invoices", { number: Acc.nextNumber("INV", "invoices", UI.today()), customer_id: q.customer_id, date: UI.today(), due_date: due, currency: "LAK", fx_rate: 1, status: "draft", paid: 0, created_at: new Date().toISOString() }); ql.forEach(l => Store.insert("invoice_lines", { invoice_id: inv.id, item_id: l.item_id, qty: l.qty, price: l.price, discount: l.discount || 0, tax_code: l.tax_code })); Store.update("quotes", q.id, { status: "accepted" }); close(); UI.toast("ແປງເປັນ Invoice ແລ້ວ", "ok"); viewInvoice(inv.id); });
      }});
  }

  /* Prints */
  function invoicePrint(inv) {
    const cust = Store.get("customers", inv.customer_id) || {};
    const comp = Object.assign({}, Store.get("settings", "company") || {}, activeCompany() || {});
    const lines = Store.where("invoice_lines", l => l.invoice_id === inv.id), t = Acc.invoiceTotals(lines);
    const total = inv.total || t.total;
    const rows = lines.map((l, i) => { const it = Store.get("items", l.item_id) || {}; const g = l.qty * l.price - (l.discount || 0); return `<tr><td class="r" style="width:30px">${i + 1}</td><td>${E(it.name)}</td><td class="r">${l.qty} ${E(it.uom || "")}</td><td class="r">${M(l.price)}</td><td class="r">${M(l.discount || 0)}</td><td class="r">${M(g)}</td></tr>`; }).join("");
    const qrData = (comp.qr_payload || "").trim() || ("INVOICE " + inv.number + " " + M(total) + " " + (comp.name || ""));
    const qrImg = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=110x110&data=${encodeURIComponent(qrData)}" style="width:96px;height:96px" alt="QR">`;
    const logo = comp.logo ? `<img src="${comp.logo}" style="height:52px;max-width:160px;object-fit:contain">` : `<div style="width:52px;height:52px;background:#0abab5;color:#fff;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:bold">${E((comp.name || "L").charAt(0))}</div>`;
    const bal = total - (Number(inv.paid) || 0);
    printHTML("Invoice " + inv.number, `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #0abab5;padding-bottom:14px">
        <div style="display:flex;gap:12px;align-items:center">${logo}<div><div style="font-size:19px;font-weight:bold">${E(comp.name || "")}</div><div style="font-size:12px;color:#475569">${E(comp.address || "")}${comp.address ? "<br>" : ""}TIN: ${E(comp.tin || "-")}${comp.phone ? " · ໂທ " + E(comp.phone) : ""}</div></div></div>
        <div style="text-align:right"><div style="font-size:22px;font-weight:bold;color:#0c7c79">ໃບເກັບເງິນ / INVOICE</div><div style="font-size:13px">ເລກທີ <b>${E(inv.number)}</b></div><div style="font-size:12px;color:#475569">ວັນທີ ${UI.fmtDate(inv.date)} · ຄົບກຳນົດ ${UI.fmtDate(inv.due_date)}</div>${inv.currency && inv.currency !== "LAK" ? `<div style="font-size:12px;color:#475569">ສະກຸນ ${E(inv.currency)} · ອັດຕາ ${Number(inv.fx_rate || 1).toLocaleString()}</div>` : ""}</div>
      </div>
      <div style="display:flex;justify-content:space-between;margin:12px 0">
        <div style="font-size:13px"><div style="color:#64748b;font-size:11px;text-transform:uppercase">ຮຽນ / Bill To</div><div style="font-weight:bold;font-size:15px">${E(cust.name || "")}</div><div style="color:#475569">${E(cust.address || "")}${cust.address ? "<br>" : ""}${cust.tin ? "TIN: " + E(cust.tin) : ""}${cust.phone ? " · ໂທ " + E(cust.phone) : ""}</div></div>
        <div style="text-align:center;font-size:10px;color:#64748b">${qrImg}<br>ສະແກນຈ່າຍ / ກວດສອບ</div>
      </div>
      <table><tr><th style="width:30px">#</th><th>ລາຍການ</th><th class="r">ຈຳນວນ</th><th class="r">ລາຄາ/ຫົວໜ່ວຍ</th><th class="r">ຫຼຸດ</th><th class="r">ລວມ</th></tr>${rows}</table>
      <div style="display:flex;justify-content:flex-end;margin-top:10px"><table style="width:280px"><tr><td style="border:none">ຍອດກ່ອນ VAT</td><td class="r" style="border:none">${M(t.subtotal - t.discount)}</td></tr><tr><td style="border:none">VAT</td><td class="r" style="border:none">${M(t.vat)}</td></tr><tr><td style="border:none;font-weight:bold;font-size:15px;border-top:2px solid #0abab5">ຍອດລວມ</td><td class="r" style="border:none;font-weight:bold;font-size:15px;border-top:2px solid #0abab5">${M(total)}</td></tr>${Number(inv.paid) ? `<tr><td style="border:none">ຈ່າຍແລ້ວ</td><td class="r" style="border:none">${M(inv.paid)}</td></tr><tr><td style="border:none;font-weight:bold">ຍອດຄ້າງ</td><td class="r" style="border:none;font-weight:bold">${M(bal)}</td></tr>` : ""}</table></div>
      <p style="margin-top:8px"><b>ຈຳນວນເງິນ (ຕົວໜັງສື):</b> ${E(laoWords(total))}</p>
      ${inv.note ? `<p style="font-size:12px;color:#475569">ໝາຍເຫດ: ${E(inv.note)}</p>` : ""}
      <table style="margin-top:36px"><tr><td style="border:none;text-align:center;width:50%;padding-top:28px">______________________<br>ຜູ້ອອກໃບເກັບເງິນ / Issued by</td><td style="border:none;text-align:center;padding-top:28px">______________________<br>ຜູ້ຮັບເງິນ · ລູກຄ້າ / Customer</td></tr></table>
      <p style="text-align:center;font-size:11px;color:#94a3b8;margin-top:18px">ຂອບໃຈທີ່ໃຊ້ບໍລິການ · ${E(comp.name || "")}</p>`);
  }
  function payslipPrint() {
    const runs = Store.all("payroll").sort((a, b) => (b.period || "").localeCompare(a.period || ""));
    if (!runs.length) return UI.toast("ຍັງບໍ່ໄດ້ຄິດເງິນເດືອນ", "warn");
    const r = runs[0], comp = activeCompany();
    const emps = Store.where("employees", e => e.status === "active");
    const _pls = getLsso();
    const rows = emps.map(e => { const g = Number(e.base_salary) || 0, lsso = Math.round(Math.min(g, _pls.cap) * _pls.emp / 100); return `<tr><td>${E(e.name)}</td><td>${E(e.dept || "")}</td><td class="r">${M(g)}</td><td class="r">${M(lsso)}</td></tr>`; }).join("");
    printHTML("Payslip " + r.period, `<h2>${E(comp.name || "")}</h2><h3>ໃບຄິດເງິນເດືອນ ງວດ ${r.period}</h3><table><tr><th>ພະນັກງານ</th><th>ພະແນກ</th><th>Gross</th><th>LSSO ${_pls.emp}%</th></tr>${rows}</table><p class="r"><b>ລວມສຸດທິ: ${M(r.net_total)}</b> · PIT: ${M(r.pit_total)} · LSSO: ${M(r.lsso_total)}</p>`);
  }

  /* Reports extras */
  function cashFlowModal() {
    const c = Acc.cashFlowGL(), cashNow = [...Acc.cashAccountCodes()].reduce((x, code) => x + Acc.accountBalance(code), 0);
    const sec = ["ດຳເນີນງານ", "ລົງທຶນ (ຊັບສິນຖາວອນ)", "ການເງິນ (ທຶນ / ກູ້ຢືມ)"];
    const body = sec.map(sc => { const rs = c.rows.filter(r => r.section === sc); if (!rs.length) return ""; const i = rs.reduce((x, r) => x + r.inflow, 0), o = rs.reduce((x, r) => x + r.outflow, 0);
      return `<tr><td colspan="3" class="font-semibold bg-slate-50">${E(sc)}</td></tr>` + rs.map(r => `<tr><td>${E(r.label)}</td><td class="num">${r.inflow ? M(r.inflow) : ""}</td><td class="num">${r.outflow ? M(r.outflow) : ""}</td></tr>`).join("") + `<tr><td class="text-right text-slate-500">ສຸດທິ ${E(sc)}</td><td class="num" colspan="2"><b>${M(i - o)}</b></td></tr>`; }).join("");
    UI.modal("ກະແສເງິນສົດ (ຈາກບັນຊີ — ທຸກ Journal ທີ່ແຕະເງິນສົດ/ທະນາຄານ)", `<table class="data"><thead><tr><th>ລາຍການ</th><th class="num">ເຂົ້າ</th><th class="num">ອອກ</th></tr></thead><tbody>${body || '<tr><td colspan=3 class="text-slate-400 py-4 text-center">ຍັງບໍ່ມີກະແສເງິນສົດ</td></tr>'}</tbody></table>
      <div class="space-y-1 text-sm mt-3">${plRow("ເງິນຕົ້ນງວດ", c.opening)}${plRow("ເຂົ້າທັງໝົດ", c.inflow)}${plRow("ອອກທັງໝົດ", -c.outflow)}${plRow("ເງິນຄົງເຫຼືອ", c.closing, true)}</div>
      <p class="hint mt-2">${Math.abs(c.closing - cashNow) < 1 ? "✓ ກົງກັບຍອດເງິນສົດ + ທະນາຄານໃນບັນຊີ " + M(cashNow) : "⚠ ບໍ່ກົງກັບຍອດໃນບັນຊີ " + M(cashNow)}</p>`, { wide: true });
  }
  function stockValModal() { const items = Store.where("items", i => i.type === "stock"); const body = items.map(i => `<tr><td>${E(i.name)}</td><td class="num">${Acc.stockQty(i.id)}</td><td class="num">${M(i.avg_cost)}</td><td class="num">${M(Acc.stockValue(i.id))}</td></tr>`).join(""); const tot = items.reduce((s, i) => s + Acc.stockValue(i.id), 0); UI.modal("ມູນຄ່າສະຕັອກ", `<table class="data"><thead><tr><th>ສິນຄ້າ</th><th class="num">ຈຳນວນ</th><th class="num">ຕົ້ນທຶນ</th><th class="num">ມູນຄ່າ</th></tr></thead><tbody>${body}<tr class="font-bold bg-slate-50"><td colspan=3>ລວມ</td><td class="num">${M(tot)}</td></tr></tbody></table>`, { wide: true }); }
  function whtModal() { const w = Acc.accountBalance("2400"); UI.modal("WHT (ອາກອນຫັກທີ່ແຫຼ່ງ)", `<div class="space-y-2 text-sm">${plRow("WHT ຄ້າງຈ່າຍ (ຕ້ອງຍືນ)", w, true)}</div><p class="hint mt-2">ຍືນ DRD ພາຍໃນ 15 ວັນ</p>`); }
  function exportJournalCSV() { const jes = Store.all("journal_entries"); let csv = "Number,Date,Source,Account,Debit,Credit,Memo\n"; jes.forEach(j => { Store.where("journal_lines", l => l.je_id === j.id).forEach(l => { csv += `${j.number},${j.date},${j.source_type},"${(l.account_name || "").replace(/"/g, "")}",${l.debit},${l.credit},"${(l.memo || "").replace(/"/g, "")}"\n`; }); }); downloadCSV("journal.csv", csv); UI.toast("ດາວໂຫລດ journal.csv", "ok"); }


  /* ================= EXTRA FEATURES (batch 3) ================= */
  function badDebtModal() {
    const invs = Store.where("invoices", i => (i.status === "posted" || i.status === "partial" || i.status === "overdue"));
    if (!invs.length) return UI.toast("ບໍ່ມີ Invoice ຄ້າງ", "warn");
    formModal("ຕັດໜີ້ສູນ (Bad Debt)", [
      { name: "invoice_id", label: "Invoice", type: "select", options: invs.map(i => ({ value: i.id, label: i.number + " · ຄ້າງ " + M(Number(i.total) - (Number(i.paid) || 0)) })) },
      { name: "amount", label: "ຈຳນວນທີ່ຕັດ", type: "number" }
    ], {}, (d, close) => { const inv = Store.get("invoices", d.invoice_id); const amt = d.amount || (Number(inv.total) - (Number(inv.paid) || 0)); Acc.writeOffBadDebt(d.invoice_id, amt, UI.today()); close(); invoices(); UI.toast("ຕັດໜີ້ສູນສຳເລັດ", "ok"); });
  }

  function fxAdjustModal() {
    formModal("ປັບປຸງອັດຕາແລກປ່ຽນ (FX Adjustment)", [
      { name: "account", label: "ບັນຊີ", type: "select", options: [{ value: "1200", label: "ລູກໜີ້ AR" }, { value: "2100", label: "ເຈົ້າໜີ້ AP" }] },
      { name: "gain", label: "ຜົນ", type: "select", options: [{ value: "1", label: "ກຳໄລ (Gain)" }, { value: "0", label: "ຂາດທຶນ (Loss)" }] },
      { name: "amount", label: "ຈຳນວນ (LAK)", type: "number" }
    ], { gain: "1" }, (d, close) => { if (d.amount <= 0) return UI.toast("ໃສ່ຈຳນວນ", "warn"); Acc.fxAdjust({ account: d.account, amount: d.amount, gain: d.gain === "1", date: UI.today() }); close(); UI.toast("ປັບ FX ສຳເລັດ", "ok"); if (typeof gl === "function") gl(); });
  }

  function landedCostModal() {
    formModal("Landed Cost (ຄ່າຂົນສົ່ງ/ພາສີ)", [{ name: "amount", label: "ຈຳນວນທີ່ເພີ່ມເຂົ້າມູນຄ່າສິນຄ້າ", type: "number" }], {}, (d, close) => { if (d.amount <= 0) return UI.toast("ໃສ່ຈຳນວນ", "warn"); Acc.landedCost({ amount: d.amount, date: UI.today() }); close(); vendors(); UI.toast("ບັນທຶກ Landed Cost ສຳເລັດ", "ok"); });
  }

  function eclModal() {
    const suggested = Acc.computeECL();
    const b = Acc.aging("ar");
    UI.modal("ECL — Expected Credit Loss (IFRS 9)", `<div class="space-y-1 text-sm mb-3">
      ${plRow("0-30 ວັນ × 5%", b["0-30"] * 0.05)}${plRow("31-60 × 15%", b["31-60"] * 0.15)}${plRow("61-90 × 50%", b["61-90"] * 0.5)}${plRow(">90 × 100%", b[">90"])}
      ${plRow("ECL ແນະນຳ", suggested, true)}</div>
      <div class="flex justify-end gap-2"><button class="btn btn-ghost" data-cancel>ປິດ</button><button class="btn btn-primary" id="ecl-post">Post ECL</button></div>`,
      { onMount: (bd, close) => { bd.querySelector("[data-cancel]").onclick = close; bd.querySelector("#ecl-post").onclick = () => { if (suggested <= 0) return UI.toast("ບໍ່ມີ ECL", "warn"); Acc.recogniseECL(suggested, UI.today()); close(); UI.toast("Post ECL ສຳເລັດ", "ok"); }; } });
  }

  function nrvModal() {
    const items = Store.where("items", i => i.type === "stock" && Acc.stockQty(i.id) > 0);
    if (!items.length) return UI.toast("ບໍ່ມີສິນຄ້າ", "warn");
    formModal("NRV Write-down (IAS 2)", [
      { name: "item_id", label: "ສິນຄ້າ", type: "select", options: items.map(i => ({ value: i.id, label: i.name + " (ມູນຄ່າ " + M(Acc.stockValue(i.id)) + ")" })) },
      { name: "newValue", label: "ມູນຄ່າຂາຍໄດ້ຈິງ (NRV) ລວມ", type: "number" }
    ], {}, (d, close) => { const down = Acc.nrvWritedown(d.item_id, d.newValue, UI.today()); close(); inventory(); UI.toast(down > 0 ? "ລົດມູນຄ່າ " + M(down) : "ບໍ່ຕ້ອງລົດ", down > 0 ? "ok" : "warn"); });
  }

  function impairModal() {
    const act = Store.where("assets", a => a.status === "active");
    if (!act.length) return UI.toast("ບໍ່ມີຊັບ", "warn");
    formModal("ການດ້ອຍຄ່າ (Impairment IAS 36)", [
      { name: "asset_id", label: "ຊັບສິນ", type: "select", options: act.map(a => ({ value: a.id, label: a.name + " (NBV " + M(Number(a.cost) - Number(a.acc_dep)) + ")" })) },
      { name: "amount", label: "ຈຳນວນດ້ອຍຄ່າ", type: "number" }
    ], {}, (d, close) => { if (d.amount <= 0) return UI.toast("ໃສ່ຈຳນວນ", "warn"); Acc.impairAsset(Store.get("assets", d.asset_id), d.amount, UI.today()); close(); assets(); UI.toast("ບັນທຶກ Impairment ສຳເລັດ", "ok"); });
  }

  function batchPayModal() {
    const bills = Store.where("bills", b => b.status === "posted" || b.status === "partial");
    const banks = Store.all("bank_accounts");
    if (!bills.length) return UI.toast("ບໍ່ມີ Bill ຄ້າງ", "warn");
    const rows = bills.map(b => { const v = Store.get("vendors", b.vendor_id) || {}; const bal = Number(b.total) - (Number(b.paid) || 0); return `<tr><td><input type="checkbox" data-b="${b.id}" checked></td><td>${E(b.number)}</td><td>${E(v.name)}</td><td class="num">${M(bal)}</td></tr>`; }).join("");
    UI.modal("Batch Pay — ຈ່າຍຫຼາຍ Bill", `<div class="mb-2"><label class="field">ຈ່າຍຈາກບັນຊີ</label><select class="input" id="bp-bank">${banks.map(b => `<option value="${b.id}">${E(b.name)}</option>`).join("")}</select></div>
      <table class="data"><thead><tr><th></th><th>ເລກທີ</th><th>ຜູ້ສະໜອງ</th><th class="num">ຄ້າງ</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="flex justify-end gap-2 mt-4"><button class="btn btn-ghost" data-cancel>ຍົກເລີກ</button><button class="btn btn-primary" id="bp-go">ຈ່າຍທັງໝົດ</button></div>`,
      { wide: true, onMount: (bd, close) => {
        bd.querySelector("[data-cancel]").onclick = close;
        bd.querySelector("#bp-go").onclick = () => {
          const bank = bd.querySelector("#bp-bank").value; let n = 0;
          bd.querySelectorAll("[data-b]").forEach(cb => { if (cb.checked) { const b = Store.get("bills", cb.dataset.b); const bal = Number(b.total) - (Number(b.paid) || 0); if (bal > 0) { Acc.payBill({ bill_id: b.id, bank_id: bank, amount: bal, date: UI.today() }); n++; } } });
          close(); banking(); UI.toast("ຈ່າຍ " + n + " ບິນສຳເລັດ", "ok");
        };
      }});
  }

  function statementModal(kind) {
    const list = kind === "cust" ? Store.all("customers") : Store.all("vendors");
    if (!list.length) return UI.toast("ບໍ່ມີຂໍ້ມູນ", "warn");
    formModal("ໃບແຈ້ງຍອດ (Statement)", [{ name: "id", label: kind === "cust" ? "ລູກຄ້າ" : "ຜູ້ສະໜອງ", type: "select", options: list.map(x => ({ value: x.id, label: x.name })) }], {}, (d, close) => { close(); printStatement(kind, d.id); });
  }
  function printStatement(kind, id) {
    const comp = activeCompany();
    if (kind === "cust") {
      const c = Store.get("customers", id); const invs = Store.where("invoices", i => i.customer_id === id && i.status !== "draft");
      const rows = invs.map(i => [E(i.number), UI.fmtDate(i.date), M(i.total), M(i.paid || 0), M(Number(i.total) - (Number(i.paid) || 0))]);
      const bal = invs.reduce((s, i) => s + Number(i.total) - (Number(i.paid) || 0), 0);
      proPrint("Statement " + c.name, { docTitle: "ໃບແຈ້ງຍອດ / STATEMENT", meta: [["ວັນທີ", UI.today()]], party: { title: "ລູກຄ້າ / Customer", name: c.name, sub: (c.address || "") + (c.phone ? " · ໂທ " + c.phone : "") }, cols: ["ເລກທີ", "ວັນທີ", "ຍອດ", "ຈ່າຍແລ້ວ", "ຄ້າງ"], rows, totals: [["ຍອດຄ້າງລວມ", M(bal), true]], signLabels: ["ຝ່າຍບັນຊີ", "ລູກຄ້າ"] });
    } else {
      const v = Store.get("vendors", id); const bills = Store.where("bills", b => b.vendor_id === id && b.status !== "draft");
      const rows = bills.map(b => [E(b.number), UI.fmtDate(b.date), M(b.total), M(b.paid || 0), M(Number(b.total) - (Number(b.paid) || 0))]);
      const bal = bills.reduce((s, b) => s + Number(b.total) - (Number(b.paid) || 0), 0);
      proPrint("Statement " + v.name, { docTitle: "ໃບແຈ້ງຍອດ / STATEMENT", meta: [["ວັນທີ", UI.today()]], party: { title: "ຜູ້ສະໜອງ / Vendor", name: v.name, sub: (v.address || "") + (v.phone ? " · ໂທ " + v.phone : "") }, cols: ["ເລກທີ", "ວັນທີ", "ຍອດ", "ຈ່າຍແລ້ວ", "ຄ້າງ"], rows, totals: [["ຍອດຄ້າງລວມ", M(bal), true]], signLabels: ["ຝ່າຍບັນຊີ", "ຜູ້ສະໜອງ"] });
    }
  }

  function costCentreModal() {
    const rows = Store.all("cost_centres");
    UI.modal("Cost Centre (ແຜນກ/ຝ່າຍ)", `<button class="btn btn-primary btn-sm mb-3" id="cc-add">+ ໃໝ່</button>
      <table class="data"><thead><tr><th>ລະຫັດ</th><th>ຊື່</th><th>ຜູ້ຮັບຜິດຊອບ</th></tr></thead><tbody>${rows.map(c => `<tr><td>${E(c.code)}</td><td>${E(c.name)}</td><td>${E(c.owner || "")}</td></tr>`).join("") || '<tr><td colspan=3 class="text-center text-slate-400 py-3">ຍັງບໍ່ມີ</td></tr>'}</tbody></table>`,
      { onMount: (bd, close) => { bd.querySelector("#cc-add").onclick = () => formModal("Cost Centre ໃໝ່", [{ name: "code", label: "ລະຫັດ", col: "col-span-1" }, { name: "name", label: "ຊື່", col: "col-span-1" }, { name: "owner", label: "ຜູ້ຮັບຜິດຊອບ" }], {}, (d, c2) => { Store.insert("cost_centres", { code: d.code, name: d.name, owner: d.owner }); c2(); close(); costCentreModal(); }); } });
  }
  function projectModal() {
    const rows = Store.all("projects");
    UI.modal("ໂຄງການ (Project)", `<button class="btn btn-primary btn-sm mb-3" id="pj-add">+ ໃໝ່</button>
      <table class="data"><thead><tr><th>ຊື່</th><th>ລູກຄ້າ</th><th class="num">ງົບປະມານ</th></tr></thead><tbody>${rows.map(p => `<tr><td>${E(p.name)}</td><td>${E((Store.get("customers", p.customer_id) || {}).name || "")}</td><td class="num">${M(p.budget)}</td></tr>`).join("") || '<tr><td colspan=3 class="text-center text-slate-400 py-3">ຍັງບໍ່ມີ</td></tr>'}</tbody></table>`,
      { onMount: (bd, close) => { bd.querySelector("#pj-add").onclick = () => { const custs = Store.all("customers"); formModal("ໂຄງການໃໝ່", [{ name: "name", label: "ຊື່ໂຄງການ" }, { name: "customer_id", label: "ລູກຄ້າ", type: "select", options: custs.map(c => ({ value: c.id, label: c.name })) }, { name: "budget", label: "ງົບປະມານ", type: "number" }], {}, (d, c2) => { Store.insert("projects", { name: d.name, customer_id: d.customer_id, budget: d.budget }); c2(); close(); projectModal(); }); }; } });
  }

  function glReportModal() {
    const accts = Store.where("accounts", a => a.is_active !== 0 && !a.is_header);
    formModal("General Ledger — ເລືອກບັນຊີ", [{ name: "account", label: "ບັນຊີ", type: "select", options: accts.map(a => ({ value: a.code, label: a.code + " " + a.name })) }], {}, (d, close) => {
      close();
      const lines = [];
      Store.all("journal_entries").filter(j => j.status === "posted").sort((a, b) => (a.date + a.number).localeCompare(b.date + b.number)).forEach(j => { Store.where("journal_lines", l => l.je_id === j.id && l.account === d.account).forEach(l => lines.push({ j, l })); });
      let bal = 0; const body = lines.map(({ j, l }) => { bal += (Number(l.debit) || 0) - (Number(l.credit) || 0); return `<tr><td>${UI.fmtDate(j.date)}</td><td>${E(j.number)}</td><td>${E(l.memo || j.memo)}</td><td class="num">${l.debit ? M(l.debit) : ""}</td><td class="num">${l.credit ? M(l.credit) : ""}</td><td class="num">${M(bal)}</td></tr>`; }).join("");
      UI.modal("GL: " + Acc.accName(d.account), `<table class="data"><thead><tr><th>ວັນທີ</th><th>JE</th><th>ລາຍລະອຽດ</th><th class="num">Debit</th><th class="num">Credit</th><th class="num">ຍອດ</th></tr></thead><tbody>${body || '<tr><td colspan=6 class="text-center text-slate-400 py-4">ບໍ່ມີ</td></tr>'}</tbody></table>`, { wide: true });
    });
  }

  function workingCapitalModal() {
    const w = Acc.workingCapital(), dd = v => v == null ? "-" : v + " ວັນ";
    const row = (l, v, bold) => `<div class="flex justify-between ${bold ? "font-semibold border-t border-slate-200 pt-2" : ""}"><span class="text-slate-600">${l}</span><span>${v}</span></div>`;
    UI.modal("Working Capital", `<div class="space-y-2 text-sm">
      ${plRow("ລູກໜີ້ AR", w.ar)}${plRow("ເຈົ້າໜີ້ AP", w.ap)}${plRow("ສິນຄ້າຄົງເຫຼືອ", w.inv)}
      <hr class="my-2">${row("DSO (ວັນຮັບໜີ້)", dd(w.dso))}${row("DPO (ວັນຈ່າຍໜີ້)", dd(w.dpo))}${row("DIO (ວັນສະຕັອກ)", dd(w.dio))}${row("CCC (Cash Cycle)", dd(w.ccc), true)}</div>`);
  }

  function fixedAssetReport() {
    const rows = Store.all("assets");
    const body = rows.map(a => `<tr><td>${E(a.name)}</td><td>${E(a.category || "")}</td><td class="num">${M(a.cost)}</td><td class="num">${M(a.acc_dep)}</td><td class="num">${M(Number(a.cost) - Number(a.acc_dep))}</td><td>${UI.statusBadge(a.status)}</td></tr>`).join("");
    UI.modal("ລາຍງານຊັບສິນຖາວອນ (Register)", `<table class="data"><thead><tr><th>ຊື່</th><th>ໝວດ</th><th class="num">ຕົ້ນທຶນ</th><th class="num">ເສື່ອມສະສົມ</th><th class="num">NBV</th><th>ສະຖານະ</th></tr></thead><tbody>${body || '<tr><td colspan=6 class="text-center text-slate-400 py-4">ບໍ່ມີ</td></tr>'}</tbody></table>`, { wide: true });
  }

  function agingCSV() {
    const invs = Store.where("invoices", i => (i.status === "posted" || i.status === "partial"));
    let csv = "Invoice,Customer,Date,Due,Total,Paid,Outstanding\n";
    invs.forEach(i => { const c = Store.get("customers", i.customer_id) || {}; csv += `${i.number},"${(c.name || "").replace(/"/g, "")}",${i.date},${i.due_date || ""},${i.total},${i.paid || 0},${Number(i.total) - (Number(i.paid) || 0)}\n`; });
    downloadCSV("ar_aging.csv", csv); UI.toast("ດາວໂຫລດ ar_aging.csv", "ok");
  }


  /* ================= EXTRA FEATURES (batch 4) ================= */
  function serialModal() {
    const items = Store.where("items", i => i.type === "stock");
    if (!items.length) return UI.toast("ບໍ່ມີສິນຄ້າ", "warn");
    formModal("Serial Tracking — ເລືອກສິນຄ້າ", [{ name: "item_id", label: "ສິນຄ້າ", type: "select", options: items.map(i => ({ value: i.id, label: i.name })) }], {}, (d, close) => { close(); serialList(d.item_id); });
  }
  function serialList(itemId) {
    const it = Store.get("items", itemId); const sers = Store.where("stock_serials", s => s.item_id === itemId);
    UI.modal("Serial: " + it.name, `<button class="btn btn-primary btn-sm mb-3" id="sr-add">+ ເພີ່ມ Serial</button>
      <table class="data"><thead><tr><th>Serial</th><th>ສະຖານະ</th><th></th></tr></thead><tbody>${sers.map(s => `<tr><td>${E(s.serial)}</td><td>${s.status === "SOLD" ? '<span class="badge gray">ຂາຍແລ້ວ</span>' : '<span class="badge green">ຄົງເຫຼືອ</span>'}</td><td>${s.status !== "SOLD" ? `<button class="btn btn-ghost btn-sm" data-sold="${s.id}">ໝາຍຂາຍ</button>` : ""}</td></tr>`).join("") || '<tr><td colspan=3 class="text-center text-slate-400 py-3">ຍັງບໍ່ມີ</td></tr>'}</tbody></table>`,
      { wide: true, onMount: (bd, close) => {
        bd.querySelector("#sr-add").onclick = () => formModal("ເພີ່ມ Serial", [{ name: "serial", label: "ເລກ Serial" }], {}, (d, c2) => { Store.insert("stock_serials", { item_id: itemId, serial: d.serial, status: "AVAILABLE" }); c2(); close(); serialList(itemId); });
        bd.querySelectorAll("[data-sold]").forEach(b => b.onclick = () => { Store.update("stock_serials", b.dataset.sold, { status: "SOLD" }); close(); serialList(itemId); });
      }});
  }

  function locationModal() {
    const locs = Store.all("locations");
    UI.modal("ສະຖານທີ່ເກັບ (Location) & ໂອນສາງ", `<button class="btn btn-primary btn-sm mb-2" id="lo-add">+ Location</button> <button class="btn btn-ghost btn-sm mb-2" id="lo-tr">ໂອນ Stock</button>
      <table class="data"><thead><tr><th>ຊື່ສະຖານທີ່</th></tr></thead><tbody>${locs.map(l => `<tr><td>${E(l.name)}</td></tr>`).join("") || '<tr><td class="text-center text-slate-400 py-3">ຍັງບໍ່ມີ</td></tr>'}</tbody></table>
      <h4 class="font-semibold mt-4 mb-1 text-sm">ປະຫວັດການໂອນ</h4>
      <table class="data"><thead><tr><th>ວັນທີ</th><th>ສິນຄ້າ</th><th>ຈາກ</th><th>ໄປ</th><th class="num">ຈຳນວນ</th></tr></thead><tbody>${Store.all("stock_transfers").map(t => `<tr><td>${UI.fmtDate(t.date)}</td><td>${E((Store.get("items", t.item_id) || {}).name || "")}</td><td>${E(t.from)}</td><td>${E(t.to)}</td><td class="num">${t.qty}</td></tr>`).join("") || '<tr><td colspan=5 class="text-center text-slate-400 py-3">ຍັງບໍ່ມີ</td></tr>'}</tbody></table>`,
      { wide: true, onMount: (bd, close) => {
        bd.querySelector("#lo-add").onclick = () => formModal("Location ໃໝ່", [{ name: "name", label: "ຊື່ສະຖານທີ່" }], {}, (d, c2) => { Store.insert("locations", { name: d.name }); c2(); close(); locationModal(); });
        bd.querySelector("#lo-tr").onclick = () => { const items = Store.where("items", i => i.type === "stock"); const locs2 = Store.all("locations"); if (locs2.length < 2) return UI.toast("ຕ້ອງມີ 2 location", "warn"); formModal("ໂອນ Stock ລະຫວ່າງ Location", [{ name: "item_id", label: "ສິນຄ້າ", type: "select", options: items.map(i => ({ value: i.id, label: i.name })) }, { name: "from", label: "ຈາກ", type: "select", options: locs2.map(l => ({ value: l.name, label: l.name })), col: "col-span-1" }, { name: "to", label: "ໄປ", type: "select", options: locs2.map(l => ({ value: l.name, label: l.name })), col: "col-span-1" }, { name: "qty", label: "ຈຳນວນ", type: "number" }], {}, (d, c2) => { Store.insert("stock_transfers", { date: UI.today(), item_id: d.item_id, from: d.from, to: d.to, qty: d.qty }); c2(); close(); locationModal(); UI.toast("ໂອນແລ້ວ", "ok"); }); };
      }});
  }

  function recurringModal() {
    const rows = Store.where("recurring", r => r.rtype !== "invoice");
    const body = rows.map(r => `<tr><td>${E(r.name)}${r.auto ? ' <span class="hint">⏱ auto ວັນທີ ' + (r.day || 1) + "</span>" : ""}</td><td class="num">${M(r.amount)}</td><td>${E(Acc.accName(r.account))}</td><td><button class="btn btn-ghost btn-sm" data-gen="${r.id}">ສ້າງ JE ດຽວນີ້</button></td></tr>`).join("");
    UI.modal("ລາຍການຊ້ຳ (Recurring JE)", `<button class="btn btn-primary btn-sm mb-3" id="rc-add">+ ໃໝ່</button>
      <table class="data"><thead><tr><th>ຊື່</th><th class="num">ຍອດ</th><th>ບັນຊີ</th><th></th></tr></thead><tbody>${body || '<tr><td colspan=4 class="text-center text-slate-400 py-3">ຍັງບໍ່ມີ</td></tr>'}</tbody></table>`,
      { wide: true, onMount: (bd, close) => {
        bd.querySelector("#rc-add").onclick = () => { const accts = Store.where("accounts", a => a.is_active !== 0 && !a.is_header && a.type === "Expense"); formModal("Recurring ໃໝ່", [{ name: "name", label: "ຊື່ (ເຊັ່ນ ຄ່າເຊົ່າ)" }, { name: "amount", label: "ຍອດ/ເດືອນ", type: "number", col: "col-span-1" }, { name: "account", label: "ບັນຊີຄ່າໃຊ້ຈ່າຍ", type: "select", options: accts.map(a => ({ value: a.code, label: a.code + " " + a.name })), col: "col-span-1" }, { name: "auto", label: "Auto-post ທຸກເດືອນ?", type: "select", options: [{ value: "0", label: "ບໍ່ (ກົດເອງ)" }, { value: "1", label: "ແມ່ນ (ອັດຕະໂນມັດ)" }], col: "col-span-1" }, { name: "day", label: "ວັນທີ່ຂອງເດືອນ (1-28)", type: "number", col: "col-span-1" }], { auto: "0", day: 1 }, (d, c2) => { Store.insert("recurring", { name: d.name, amount: d.amount, account: d.account, auto: String(d.auto) === "1", day: Math.min(28, Math.max(1, Number(d.day) || 1)), start: Autopost.periodOf(UI.today()) }); c2(); close(); recurringModal(); }); };
        bd.querySelectorAll("[data-gen]").forEach(b => b.onclick = () => { try { Autopost.manual("REC_JE", b.dataset.gen, UI.today()); close(); recurringModal(); UI.toast("ສ້າງ JE ຊ້ຳສຳເລັດ", "ok"); } catch (e) { UI.toast(e.message, "warn"); } });
      }});
  }

  function bankReconModal() {
    const stmts = Store.all("bank_statements").sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    const open = stmts.filter(x => !x.matched), banks = Store.all("bank_accounts");
    const how = { ref: "ເລກອ້າງອີງ", "amount+date": "ຍອດ + ວັນທີ", booked: "ລົງບັນຊີແລ້ວ" };
    UI.modal("ຈັບຄູ່ທະນາຄານ (Reconciliation)", `
      <div class="next-box ${open.length ? "" : "done"} mb-4"><div class="nb-kicker">${open.length ? "ທ່ານຕ້ອງເຮັດ" : "ສຳເລັດ"}</div>
        <div class="nb-title">${open.length ? "ຄ້າງຈັບຄູ່ " + open.length + " ລາຍການ" : "✓ ຈັບຄູ່ຄົບທຸກລາຍການ"}</div>
        <p class="text-sm text-slate-600">ລະບົບຈັບຄູ່ກັບບັນຊີທະນາຄານໃນບັນຊີແຍກປະເພດ: ຍອດເທົ່າກັນ + ວັນທີຫ່າງບໍ່ເກີນ 3 ວັນ, ເລກອ້າງອີງກົງກັນໄດ້ກ່ອນ, ແຕ່ລະລາຍການຈັບຄູ່ໄດ້ເທື່ອດຽວ.</p>
        <div class="flex flex-wrap gap-2 mt-3"><button class="btn btn-primary btn-lg" id="br-auto" ${open.length ? "" : "disabled"}>⚡ ຈັບຄູ່ອັດຕະໂນມັດ</button><button class="btn btn-ghost" id="br-imp">ນຳເຂົ້າ statement (CSV)</button></div></div>
      <div class="overflow-x-auto"><table class="data"><thead><tr><th>ວັນທີ</th><th>ອ້າງອີງ</th><th class="num">ຍອດ</th><th>ຜົນ</th></tr></thead><tbody>
      ${stmts.map(x => { const je = x.matched_je ? Store.get("journal_entries", x.matched_je) : null; return `<tr><td>${UI.fmtDate(x.date)}</td><td>${E(x.ref || "")}</td><td class="num">${M(x.amount)}</td><td>${x.matched
        ? `<span class="badge green">ຄູ່ແລ້ວ</span> <span class="hint">${E(how[x.matched_by] || "")}${je ? " · " + E(je.number) : ""}</span>`
        : `<span class="badge amber">ຄ້າງ</span> <button class="btn btn-ghost btn-sm" data-book="${x.id}">${Number(x.amount) < 0 ? "ລົງເປັນຄ່າທຳນຽມທະນາຄານ" : "ລົງເປັນລາຍຮັບອື່ນ (ດອກເບ້ຍ)"}</button>`}</td></tr>`; }).join("") || '<tr><td colspan=4 class="text-center text-slate-400 py-3">ຍັງບໍ່ມີ — ກົດ ນຳເຂົ້າ statement</td></tr>'}
      </tbody></table></div>`,
      { wide: true, onMount: (bd, close) => {
        bd.querySelector("#br-auto").onclick = () => { const n = Checks.matchBank(); close(); bankReconModal(); UI.toast("ຈັບຄູ່ໄດ້ " + n + " ລາຍການ", n ? "ok" : "warn"); };
        bd.querySelectorAll("[data-book]").forEach(b => b.onclick = () => { try { Checks.postBankItem(b.dataset.book); close(); bankReconModal(); UI.toast("ລົງບັນຊີແລ້ວ", "ok"); } catch (e) { UI.toast(e.message, "err"); } });
        bd.querySelector("#br-imp").onclick = () => UI.modal("ນຳເຂົ້າ statement", `<label class="field">ບັນຊີທະນາຄານ</label><select class="input mb-2" id="br-bank">${banks.map(b => `<option value="${b.id}">${E(b.name)}</option>`).join("")}</select>
            <label class="field">ວາງແຖວ CSV: ວັນທີ,ອ້າງອີງ,ຍອດ (ເງິນອອກເປັນລົບ)</label><textarea class="input" id="br-csv" rows="6" placeholder="2026-07-01,TRF 123,385000&#10;2026-07-02,SMS FEE,-15000"></textarea>
            <div class="flex justify-end gap-2 mt-3"><button class="btn btn-ghost" data-cancel>ຍົກເລີກ</button><button class="btn btn-primary" id="br-save">ນຳເຂົ້າ & ຈັບຄູ່</button></div>`,
          { onMount: (b2, c2) => { b2.querySelector("[data-cancel]").onclick = c2; b2.querySelector("#br-save").onclick = () => { const n = Checks.importStatement(b2.querySelector("#br-csv").value, b2.querySelector("#br-bank").value); const m = Checks.matchBank(); c2(); bankReconModal(); UI.toast("ນຳເຂົ້າ " + n + " · ຈັບຄູ່ " + m, "ok"); }; } });
      }});
  }

  function anomalyModal() {
    const f = Checks.scan(UI.today()), SEV = { high: ["red", "ສູງ"], mid: ["amber", "ກາງ"], low: ["gray", "ຕ່ຳ"] };
    UI.modal("🔎 ກວດຄວາມຜິດປົກກະຕິ", f.length ? `<p class="hint mb-3">ລາຍການທີ່ມັກໝາຍເຖິງຄວາມຜິດພາດ ຫຼື ການຫຼົບການຄວບຄຸມ — ກວດສອບແຕ່ລະອັນ.</p>
      <div class="overflow-x-auto"><table class="data"><thead><tr><th>ລະດັບ</th><th>ເລື່ອງ</th><th>ລາຍລະອຽດ</th><th></th></tr></thead><tbody>
      ${f.map(x => `<tr><td><span class="badge ${SEV[x.sev][0]}">${SEV[x.sev][1]}</span></td><td>${E(x.title)}</td><td>${E(x.detail)}</td><td>${x.link ? `<a class="btn btn-ghost btn-sm" href="${E(x.link)}" data-x>ເປີດ →</a>` : ""}</td></tr>`).join("")}
      </tbody></table></div>` : `<div class="ac-empty">✓ ບໍ່ພົບຄວາມຜິດປົກກະຕິ</div>`, { wide: true, onMount: (bd, close) => { bd.querySelectorAll("[data-x]").forEach(a => a.addEventListener("click", close)); } });
  }

  function attendanceLeaveModal() {
    const leaves = Store.all("leaves");
    UI.modal("ລາພັກ & ວັນເຮັດວຽກ", `<button class="btn btn-primary btn-sm mb-3" id="lv-add">+ ຂໍລາພັກ</button>
      <table class="data"><thead><tr><th>ພະນັກງານ</th><th>ປະເພດ</th><th>ວັນທີ</th><th class="num">ຈຳນວນວັນ</th></tr></thead><tbody>${leaves.map(l => `<tr><td>${E((Store.get("employees", l.emp_id) || {}).name || "")}</td><td>${E(l.ltype)}</td><td>${UI.fmtDate(l.date)}</td><td class="num">${l.days}</td></tr>`).join("") || '<tr><td colspan=4 class="text-center text-slate-400 py-3">ຍັງບໍ່ມີ</td></tr>'}</tbody></table>`,
      { onMount: (bd, close) => { bd.querySelector("#lv-add").onclick = () => { const emps = Store.where("employees", e => e.status === "active"); formModal("ຂໍລາພັກ", [{ name: "emp_id", label: "ພະນັກງານ", type: "select", options: emps.map(e => ({ value: e.id, label: e.name })) }, { name: "ltype", label: "ປະເພດ", type: "select", options: [{ value: "ພັກປົກກະຕິ", label: "ພັກປົກກະຕິ" }, { value: "ພັກປ່ວຍ", label: "ພັກປ່ວຍ" }, { value: "ບໍ່ຮັບເງິນ", label: "ບໍ່ຮັບເງິນ" }] }, { name: "date", label: "ວັນທີ", type: "date", col: "col-span-1" }, { name: "days", label: "ຈຳນວນວັນ", type: "number", col: "col-span-1" }], { date: UI.today(), days: 1 }, (d, c2) => { Store.insert("leaves", { emp_id: d.emp_id, ltype: d.ltype, date: d.date, days: d.days }); c2(); close(); attendanceLeaveModal(); }); }; } });
  }

  function pitReconModal() {
    const emps = Store.where("employees", e => e.status === "active");
    const _rls = getLsso();
    const body = emps.map(e => { const g = (Number(e.base_salary) || 0) + (Number(e.allowance) || 0) - (Number(e.deduction) || 0); const lsso = Math.round(Math.min(g, _rls.cap) * _rls.emp / 100); const monthlyPIT = calcPIT(g - lsso); const withheld = monthlyPIT * 12; const annual = calcPIT((g - lsso) * 12 / 12) * 12; return `<tr><td>${E(e.name)}</td><td class="num">${M(withheld)}</td><td class="num">${M(annual)}</td><td class="num">${M(withheld - annual)}</td></tr>`; }).join("");
    UI.modal("PIT Annual Reconciliation", `<table class="data"><thead><tr><th>ພະນັກງານ</th><th class="num">PIT ຫັກ ×12</th><th class="num">PIT ຄວນຈ່າຍປີ</th><th class="num">ຕ່າງ</th></tr></thead><tbody>${body || '<tr><td colspan=4 class="text-center text-slate-400 py-3">ບໍ່ມີ</td></tr>'}</tbody></table><p class="hint mt-2">ຖ້າຕ່າງ → ປັບຕອນສິ້ນປີ</p>`, { wide: true });
  }

  function stockAgingModal() {
    const items = Store.where("items", i => i.type === "stock");
    const withVal = items.map(i => ({ i, v: Acc.stockValue(i.id) })).sort((a, b) => b.v - a.v);
    const total = withVal.reduce((s, x) => s + x.v, 0) || 1; let cum = 0;
    const body = withVal.map(x => { cum += x.v; const pct = cum / total * 100; const cls = pct <= 80 ? "A" : (pct <= 95 ? "B" : "C"); return `<tr><td>${E(x.i.name)}</td><td class="num">${M(x.v)}</td><td class="num">${(x.v / total * 100).toFixed(1)}%</td><td><span class="badge ${cls === "A" ? "green" : cls === "B" ? "amber" : "gray"}">${cls}</span></td></tr>`; }).join("");
    UI.modal("Stock ABC Analysis", `<table class="data"><thead><tr><th>ສິນຄ້າ</th><th class="num">ມູນຄ່າ</th><th class="num">% ສະສົມ</th><th>ABC</th></tr></thead><tbody>${body || '<tr><td colspan=4 class="text-center text-slate-400 py-3">ບໍ່ມີ</td></tr>'}</tbody></table><p class="hint mt-2">A = 80% ຂອງມູນຄ່າ · B = ຕໍ່ໄປ 15% · C = 5% ສຸດທ້າຍ</p>`, { wide: true });
  }

  function cashForecastModal() {
    let opening = Acc.cashBalance();
    const invs = Store.where("invoices", i => i.status === "posted" || i.status === "partial");
    const bills = Store.where("bills", b => b.status === "posted" || b.status === "partial");
    const now = new Date(); const weeks = [];
    for (let w = 0; w < 13; w++) {
      const start = new Date(now.getTime() + w * 7 * 86400000), end = new Date(now.getTime() + (w + 1) * 7 * 86400000);
      let inflow = 0, outflow = 0;
      invs.forEach(i => { const due = new Date(i.due_date || i.date); if (due >= start && due < end) inflow += Number(i.total) - (Number(i.paid) || 0); });
      bills.forEach(b => { const due = new Date(b.due_date || b.date); if (due >= start && due < end) outflow += Number(b.total) - (Number(b.paid) || 0); });
      opening = opening + inflow - outflow; weeks.push({ w: w + 1, inflow, outflow, close: opening });
    }
    const body = weeks.map(x => `<tr><td>ອາທິດ ${x.w}</td><td class="num">${M(x.inflow)}</td><td class="num">${M(x.outflow)}</td><td class="num" style="color:${x.close < 0 ? "#b91c1c" : "#0f172a"}">${M(x.close)}</td></tr>`).join("");
    UI.modal("13-Week Cash Forecast", `<table class="data"><thead><tr><th>ໄລຍະ</th><th class="num">ຄາດຮັບ</th><th class="num">ຄາດຈ່າຍ</th><th class="num">ຍອດຄົງ</th></tr></thead><tbody>${body}</tbody></table>`, { wide: true });
  }

  function revenueAnalysisModal() {
    const byCust = {};
    Store.where("invoices", i => i.status !== "draft").forEach(i => { const n = (Store.get("customers", i.customer_id) || {}).name || "-"; byCust[n] = (byCust[n] || 0) + Number(i.total); });
    const rows = Object.entries(byCust).sort((a, b) => b[1] - a[1]).map(([n, v]) => `<tr><td>${E(n)}</td><td class="num">${M(v)}</td></tr>`).join("");
    UI.modal("ວິເຄາະລາຍຮັບ ຕາມລູກຄ້າ", `<table class="data"><thead><tr><th>ລູກຄ້າ</th><th class="num">ຍອດຂາຍ</th></tr></thead><tbody>${rows || '<tr><td colspan=2 class="text-center text-slate-400 py-3">ບໍ່ມີ</td></tr>'}</tbody></table>`, { wide: true });
  }


  /* ================= EXTRA FEATURES (batch 5) ================= */
  function catchDepModal() {
    formModal("Catch-up ຄ່າເສື່ອມ", [{ name: "months", label: "ຈຳນວນເດືອນ", type: "number" }], { months: 3 }, (d, close) => { try { const je = Acc.depreciateCatchUp(parseInt(d.months) || 1, UI.today()); close(); assets(); UI.toast("Post ຄ່າເສື່ອມ " + M(je.total_debit), "ok"); } catch (e) { UI.toast(e.message, "err"); } });
  }

  function customerScorecard() {
    const custs = Store.all("customers"); if (!custs.length) return UI.toast("ບໍ່ມີລູກຄ້າ", "warn");
    formModal("Customer Scorecard", [{ name: "id", label: "ລູກຄ້າ", type: "select", options: custs.map(c => ({ value: c.id, label: c.name })) }], {}, (d, close) => {
      close(); const c = Store.get("customers", d.id);
      const invs = Store.where("invoices", i => i.customer_id === d.id && i.status !== "draft");
      const sales = invs.reduce((s, i) => s + Number(i.total), 0);
      const ar = invs.reduce((s, i) => s + Number(i.total) - (Number(i.paid) || 0), 0);
      UI.modal("Scorecard: " + c.name, `<div class="space-y-2 text-sm">${plRow("ຍອດຂາຍລວມ", sales)}${plRow("AR ຄ້າງ", ar)}${plRow("ຈຳນວນ Invoice", invs.length)}${plRow("ວົງເງິນເຄຣດິດ", Number(c.credit_limit))}</div>`);
    });
  }
  function vendorScorecard() {
    const vends = Store.all("vendors"); if (!vends.length) return UI.toast("ບໍ່ມີຜູ້ສະໜອງ", "warn");
    formModal("Vendor Scorecard", [{ name: "id", label: "ຜູ້ສະໜອງ", type: "select", options: vends.map(v => ({ value: v.id, label: v.name })) }], {}, (d, close) => {
      close(); const v = Store.get("vendors", d.id);
      const bills = Store.where("bills", b => b.vendor_id === d.id && b.status !== "draft");
      const buy = bills.reduce((s, b) => s + Number(b.total), 0);
      const ap = bills.reduce((s, b) => s + Number(b.total) - (Number(b.paid) || 0), 0);
      UI.modal("Scorecard: " + v.name, `<div class="space-y-2 text-sm">${plRow("ຍອດຊື້ລວມ", buy)}${plRow("AP ຄ້າງ", ap)}${plRow("ຈຳນວນ Bill", bills.length)}</div>`);
    });
  }

  function projectPLReport() {
    const projs = Store.all("projects"); if (!projs.length) return UI.toast("ຍັງບໍ່ມີໂຄງການ (ສ້າງໃນ ງົບປະມານ)", "warn");
    const body = projs.map(p => { const r = Acc.projectPL(p.id); const m = r.revenue ? (r.profit / r.revenue * 100).toFixed(1) : "0"; return `<tr><td>${E(p.name)}</td><td class="num">${M(r.revenue)}</td><td class="num">${M(r.cost)}</td><td class="num">${M(r.profit)}</td><td class="num">${m}%</td></tr>`; }).join("");
    UI.modal("Project Profitability", `<table class="data"><thead><tr><th>ໂຄງການ</th><th class="num">ລາຍຮັບ</th><th class="num">ຕົ້ນທຶນ</th><th class="num">ກຳໄລ</th><th class="num">Margin</th></tr></thead><tbody>${body}</tbody></table><p class="hint mt-2">ຕິດ tag ໂຄງການໃສ່ Invoice/Bill ຕອນສ້າງເພື່ອໃຫ້ນັບເຂົ້າ</p>`, { wide: true });
  }

  function grirReport() {
    UI.modal("GR/IR & Clearing", `<div class="space-y-2 text-sm">
      ${plRow("GR/IR Clearing (1500)", Acc.accountBalance("1500"))}
      ${plRow("ຄ່າໃຊ້ຈ່າຍລ່ວງໜ້າ (1600)", Acc.accountBalance("1600"))}
      ${plRow("ເງິນຮັບລ່ວງໜ້າ (2500)", Acc.accountBalance("2500"))}</div>
      <p class="hint mt-2">GR/IR ຄວນເປັນ 0 ຫຼັງ Bill ຄົບທຸກ GRN</p>`);
  }

  function purchaseAnalysis() {
    const byVend = {};
    Store.where("bills", b => b.status !== "draft").forEach(b => { const n = (Store.get("vendors", b.vendor_id) || {}).name || "-"; byVend[n] = (byVend[n] || 0) + Number(b.total); });
    const rows = Object.entries(byVend).sort((a, b) => b[1] - a[1]).map(([n, v]) => `<tr><td>${E(n)}</td><td class="num">${M(v)}</td></tr>`).join("");
    UI.modal("ວິເຄາະການຊື້ ຕາມຜູ້ສະໜອງ", `<table class="data"><thead><tr><th>ຜູ້ສະໜອງ</th><th class="num">ຍອດຊື້</th></tr></thead><tbody>${rows || '<tr><td colspan=2 class="text-center text-slate-400 py-3">ບໍ່ມີ</td></tr>'}</tbody></table>`, { wide: true });
  }

  const CHECKLIST = ["ບັນທຶກ Invoice ຄົບ", "ບັນທຶກ Bill ຄົບ", "ຮັບ Stock (GRN) ຄົບ", "ຈັບຄູ່ທະນາຄານ (Reconcile)", "ຄຳນວນຄ່າເສື່ອມ", "ຄຳນວນເງິນເດືອນ", "ກວດ Trial Balance ສົມດຸນ", "ລັອກປີ/ເດືອນ"];
  function monthEndChecklist() {
    let state = {}; try { state = JSON.parse(localStorage.getItem("laobooks_checklist") || "{}"); } catch (e) {}
    const rows = CHECKLIST.map((t, i) => `<label class="flex items-center gap-2 py-1.5 border-b border-slate-100"><input type="checkbox" data-ck="${i}" ${state[i] ? "checked" : ""}> ${E(t)}</label>`).join("");
    UI.modal("Month-end Checklist", `<div>${rows}</div>`, { onMount: (bd, close) => { bd.querySelectorAll("[data-ck]").forEach(cb => cb.onchange = () => { state[cb.dataset.ck] = cb.checked; try { localStorage.setItem("laobooks_checklist", JSON.stringify(state)); } catch (e) {} }); } });
  }


  /* ================= EXTRA FEATURES (batch 6) ================= */
  function activeCompany() {
    let id; try { id = localStorage.getItem("laobooks_company"); } catch (e) {}
    if (id) { const c = Store.get("companies", id); if (c) return c; }
    const cs = Store.all("companies"); if (cs.length) return cs[0];
    return Store.get("settings", "company") || {};
  }
  // Every company is its own database in this browser (accounts, journals, stock ... never mix). The list lives outside the databases.
  const slotList = () => { try { return JSON.parse(localStorage.getItem("laobooks_db_slots") || "[]"); } catch (e) { return []; } };
  function slotSave(list) { try { localStorage.setItem("laobooks_db_slots", JSON.stringify(list)); } catch (e) {} }
  function slotRemember() { const c = activeCompany() || {}, l = slotList().filter(x => x.slot !== Store.slot); l.push({ slot: Store.slot, name: c.name || "ບໍລິສັດ", tin: c.tin || "" }); l.sort((x, y) => (x.slot === "" ? -1 : y.slot === "" ? 1 : 0)); slotSave(l); }
  function switchSlot(slot) { try { if (slot) localStorage.setItem("laobooks_db_slot", slot); else localStorage.removeItem("laobooks_db_slot"); } catch (e) {} location.hash = "#/dashboard"; location.reload(); }
  // new company = new empty database; optional chart template (js/coa-jewelry.js) is applied on its first start
  function newCompanyForm(coa) {
    const opts = [{ value: "", label: "ມາດຕະຖານ (4 ຫຼັກ)" }].concat(Object.keys(window.COA_TEMPLATES || {}).map(k => ({ value: k, label: COA_TEMPLATES[k].name })));
    formModal("ບໍລິສັດໃໝ່ (ຖານຂໍ້ມູນເປົ່າ)", [{ name: "name", label: "ຊື່ບໍລິສັດ" }, { name: "tin", label: "TIN" }, { name: "coa", label: "ຜັງບັນຊີ", type: "select", options: opts }], { coa: coa || "" }, (d, c2) => {
      if (!String(d.name || "").trim()) return UI.toast("ໃສ່ຊື່ບໍລິສັດ", "warn");
      const slot = "c" + Date.now().toString(36), l = slotList(); l.push({ slot, name: d.name.trim(), tin: d.tin || "" }); slotSave(l);
      try { localStorage.setItem("laobooks_slot_init__" + slot, JSON.stringify({ name: d.name.trim(), tin: d.tin || "", coa: d.coa || "" })); } catch (e) {}
      c2(); switchSlot(slot);
    });
  }
  function companySwitchModal() {
    slotRemember();
    const rows = slotList(), cloud = Store.mode === "cloud";
    const body = rows.map(c => `<tr><td><b>${E(c.name)}</b></td><td>${E(c.tin || "")}</td><td>${c.slot === Store.slot ? '<span class="badge green">ໃຊ້ຢູ່</span>' : `<button class="btn btn-ghost btn-sm" data-set="${E(c.slot)}">ເປີດບໍລິສັດນີ້</button>`}</td></tr>`).join("");
    UI.modal("ບໍລິສັດ (ແຕ່ລະບໍລິສັດມີຖານຂໍ້ມູນແຍກ)", `<p class="hint mb-2">ແຕ່ລະບໍລິສັດມີບັນຊີ, ສະຕັອກ, ເອກະສານຂອງຕົນເອງ ບໍ່ປົນກັນ. ສະຫຼັບໄດ້ທຸກເວລາ. ${cloud ? '<b class="text-amber-700">ໂໝດ Google Sheet ໃຊ້ Sheet ດຽວ — ຫຼາຍບໍລິສັດຕ້ອງໃຊ້ໂໝດ Demo ຫຼື ແຍກ Sheet.</b>' : "ຂໍ້ມູນເກັບໃນ browser ນີ້ — Export ສຳຮອງເປັນໄລຍະ."}</p>
      <div class="flex justify-end mb-2"><button class="btn btn-primary btn-sm" id="cmp-add">+ ບໍລິສັດໃໝ່ (ຖານຂໍ້ມູນເປົ່າ)</button></div>
      <table class="data"><thead><tr><th>ຊື່</th><th>TIN</th><th></th></tr></thead><tbody>${body}</tbody></table>`,
      { wide: true, onMount: (bd, close) => {
        bd.querySelector("#cmp-add").onclick = () => newCompanyForm("");
        bd.querySelectorAll("[data-set]").forEach(b => b.onclick = () => switchSlot(b.dataset.set));
      }});
  }

  function salaryRevisionModal() {
    const emps = Store.where("employees", e => e.status === "active"); if (!emps.length) return UI.toast("ບໍ່ມີພະນັກງານ", "warn");
    formModal("ປັບເງິນເດືອນ (Salary Revision)", [{ name: "emp_id", label: "ພະນັກງານ", type: "select", options: emps.map(e => ({ value: e.id, label: e.name + " (" + M(e.base_salary) + ")" })) }, { name: "new_salary", label: "ເງິນເດືອນໃໝ່", type: "number", col: "col-span-1" }, { name: "effective", label: "ວັນມີຜົນ", type: "date", col: "col-span-1" }], { effective: UI.today() }, (d, close) => { const e = Store.get("employees", d.emp_id); Store.insert("salary_revisions", { emp_id: e.id, old_salary: e.base_salary, new_salary: d.new_salary, effective: d.effective }); Store.update("employees", e.id, { base_salary: d.new_salary }); Acc.audit("salary", "employees", e.id, M(e.base_salary) + " → " + M(d.new_salary)); close(); payroll(); UI.toast("ປັບເງິນເດືອນແລ້ວ", "ok"); });
  }

  function poPrint(po) {
    const v = Store.get("vendors", po.vendor_id) || {};
    const lines = Store.where("po_lines", l => l.po_id === po.id);
    const rows = lines.map((l, i) => { const it = Store.get("items", l.item_id) || {}; return [`${i + 1}. ${E(it.name)}`, l.qty + " " + E(it.uom || ""), M(l.price), M(l.qty * l.price)]; });
    proPrint("PO " + po.number, {
      docTitle: "ໃບສັ່ງຊື້ / PURCHASE ORDER", meta: [["ເລກທີ", po.number], ["ວັນທີ", UI.fmtDate(po.date)]],
      party: { title: "ຮຽນ ຜູ້ສະໜອງ / To Vendor", name: v.name, sub: (v.address || "") + (v.phone ? " · ໂທ " + v.phone : "") },
      cols: ["ລາຍການ", "ຈຳນວນ", "ລາຄາ", "ລວມ"], rows, totals: [["ຍອດລວມ", M(po.total), true]],
      note: po.note, qrData: "PO " + po.number + " " + M(po.total), signLabels: ["ຜູ້ສັ່ງຊື້ / Buyer", "ຜູ້ສະໜອງ / Vendor"]
    });
  }

  function stockAgingDays() {
    const items = Store.where("items", i => i.type === "stock"); const today = new Date();
    const rows = items.map(i => { const moves = Store.where("stock_moves", m => m.item_id === i.id && m.type === "in").sort((a, b) => (b.date || "").localeCompare(a.date || "")); const last = moves[0]; const days = last ? Math.floor((today - new Date(last.date)) / 86400000) : 0; const bucket = days <= 30 ? "0-30" : days <= 60 ? "31-60" : ">60"; const cls = days <= 30 ? "green" : days <= 60 ? "amber" : "red"; return `<tr><td>${E(i.name)}</td><td class="num">${Acc.stockQty(i.id)}</td><td class="num">${days}</td><td><span class="badge ${cls}">${bucket} ວັນ</span></td></tr>`; }).join("");
    UI.modal("Stock Aging (ຕາມວັນ)", `<table class="data"><thead><tr><th>ສິນຄ້າ</th><th class="num">ຄົງເຫຼືອ</th><th class="num">ອາຍຸ(ວັນ)</th><th>ຊ່ວງ</th></tr></thead><tbody>${rows || '<tr><td colspan=4 class="text-center text-slate-400 py-3">ບໍ່ມີ</td></tr>'}</tbody></table>`, { wide: true });
  }


  /* ================= EXTRA FEATURES (batch 7) ================= */
  function parseCSVLine(line) { const res = []; let cur = "", q = false; for (let i = 0; i < line.length; i++) { const ch = line[i]; if (ch === '"') q = !q; else if (ch === "," && !q) { res.push(cur.trim()); cur = ""; } else cur += ch; } res.push(cur.trim()); return res; }
  function csvImportModal(title, hint, onRow, after) {
    UI.modal(title, `<p class="hint mb-1">ຮູບແບບຖັນ: ${hint}</p>
      <label class="field">ອັບໂຫລດ Excel / CSV</label><input type="file" id="csv-file" accept=".xlsx,.xls,.csv" class="input mb-2">
      <p class="hint mb-1">ຫຼື ວາງຂໍ້ຄວາມ CSV:</p><textarea class="input" id="csv-in" rows="5"></textarea>
      <div class="flex justify-end gap-2 mt-3"><button class="btn btn-ghost" data-cancel>ຍົກເລີກ</button><button class="btn btn-primary" id="csv-go">ນຳເຂົ້າ</button></div>`,
      { onMount: (bd, close) => {
        bd.querySelector("[data-cancel]").onclick = close;
        let fileRows = null;
        bd.querySelector("#csv-file").onchange = ev => { const f = ev.target.files[0]; if (!f) return; if (typeof XLSX === "undefined") { UI.toast("ຍັງໂຫລດ Excel reader ບໍ່ທັນ, ລອງໃໝ່", "warn"); return; } const rd = new FileReader(); rd.onload = e => { try { const wb = XLSX.read(e.target.result, { type: "array" }); const ws = wb.Sheets[wb.SheetNames[0]]; fileRows = XLSX.utils.sheet_to_json(ws, { header: 1, blankrows: false }); UI.toast("ອ່ານໄຟລ໌ໄດ້ " + fileRows.length + " ແຖວ", "ok"); } catch (err) { UI.toast("ອ່ານໄຟລ໌ບໍ່ໄດ້: " + err.message, "err"); } }; rd.readAsArrayBuffer(f); };
        bd.querySelector("#csv-go").onclick = () => {
          let rows = fileRows ? fileRows.map(r => (r || []).map(c => String(c == null ? "" : c))) : bd.querySelector("#csv-in").value.trim().split("\n").filter(l => l.trim()).map(ln => parseCSVLine(ln));
          let n = 0; rows.forEach(cols => { if (!cols || !cols.length || !cols[0]) return; const h = String(cols[0]).toLowerCase().trim(); if (["name","sku","code","account","date","number","finished_sku","item_sku","vendor_name","customer_name"].indexOf(h) !== -1) return; onRow(cols); n++; }); close(); if (after) after(); UI.toast("ນຳເຂົ້າ " + n + " ແຖວ", "ok");
        };
      }});
  }
  function exportItemsCSV() { let csv = "sku,name,type,uom,sell_price,buy_price,reorder_point\n"; Store.all("items").forEach(i => { csv += `${i.sku},"${(i.name || "").replace(/"/g, "")}",${i.type},${i.uom || ""},${i.sell_price || 0},${i.buy_price || 0},${i.reorder_point || 0}\n`; }); downloadCSV("items.csv", csv); UI.toast("ດາວໂຫລດ items.csv", "ok"); }
  function importItemsCSV() { csvImportModal("ນຳເຂົ້າສິນຄ້າ", "sku,name,type,uom,sell_price,buy_price", cols => { Store.insert("items", { sku: cols[0], name: cols[1], type: cols[2] || "stock", uom: cols[3] || "ອັນ", sell_price: parseFloat(cols[4]) || 0, buy_price: parseFloat(cols[5]) || 0, income_account: "4100", inventory_account: "1300", cogs_account: "5100", tax_code: "tax_out10", reorder_point: 0, qty: 0, avg_cost: parseFloat(cols[5]) || 0, status: "active" }); }, inventory); }
  function exportCustomersCSV() { let csv = "name,tin,phone,email,terms,credit_limit\n"; Store.all("customers").forEach(c => { csv += `"${(c.name || "").replace(/"/g, "")}",${c.tin || ""},${c.phone || ""},${c.email || ""},${c.terms || 0},${c.credit_limit || 0}\n`; }); downloadCSV("customers.csv", csv); UI.toast("ດາວໂຫລດ customers.csv", "ok"); }
  function importCustomersCSV() { csvImportModal("ນຳເຂົ້າລູກຄ້າ", "name,tin,phone,email,terms,credit_limit", cols => { Store.insert("customers", { name: cols[0], tin: cols[1] || "", phone: cols[2] || "", email: cols[3] || "", terms: parseInt(cols[4]) || 30, credit_limit: parseFloat(cols[5]) || 0, currency: "LAK", ar_account: "1200", status: "active", created_at: new Date().toISOString() }); }, customers); }
  function exportCoaCSV() { let csv = "code,name,type\n"; Store.all("accounts").forEach(a => { csv += `${a.code},"${(a.name || "").replace(/"/g, "")}",${a.type}\n`; }); downloadCSV("chart_of_accounts.csv", csv); UI.toast("ດາວໂຫລດ CoA", "ok"); }

  function billPrint(bill) {
    const v = Store.get("vendors", bill.vendor_id) || {}, comp = activeCompany();
    const lines = Store.where("bill_lines", l => l.bill_id === bill.id);
    const rows = lines.map(l => `<tr><td>${E(Acc.accName(l.account_id))}<br><small>${E(l.description || "")}</small></td><td class="r">${M((l.qty || 1) * l.price)}</td></tr>`).join("");
    const t = Acc.billTotals(lines);
    printHTML("Bill " + bill.number, `<h2>${E(comp.name || "")}</h2><h3>ໃບຮັບບິນ ${E(bill.number)}</h3><p>ຜູ້ສະໜອງ: ${E(v.name)}<br>ວັນທີ: ${UI.fmtDate(bill.date)}</p><table><tr><th>ລາຍການ</th><th>ຍອດ</th></tr>${rows}</table><p class="r">VAT: ${M(t.vat)}<br><b>ຍອດລວມ: ${M(bill.total || t.total)}</b></p>`);
  }
  function paymentVoucherPrint(pay) {
    const comp = activeCompany();
    const party = pay.party_type === "customer" ? (Store.get("customers", pay.party_id) || {}).name : (Store.get("vendors", pay.party_id) || {}).name;
    const bank = Store.get("bank_accounts", pay.bank_account) || {};
    printHTML("Voucher " + pay.number, `<h2>${E(comp.name || "")}</h2><h3>${pay.type === "receive" ? "ໃບຮັບເງິນ" : (pay.type === "transfer" ? "ໃບໂອນເງິນ" : "ໃບຈ່າຍເງິນ")} ${E(pay.number)}</h3><p>ວັນທີ: ${UI.fmtDate(pay.date)}<br>${pay.type === "receive" ? "ຮັບຈາກ" : "ຈ່າຍໃຫ້"}: ${E(party || "-")}<br>ບັນຊີ: ${E(bank.name || "")}</p><p class="r" style="font-size:18px"><b>${M(pay.amount)}</b></p><br><br><p>ລາຍເຊັນ ...........................</p>`);
  }

  function periodPL(start, end) {
    let rev = 0, exp = 0, cogs = 0;
    Store.all("journal_entries").filter(j => j.status === "posted" && j.date >= start && j.date <= end).forEach(j => {
      Store.where("journal_lines", l => l.je_id === j.id).forEach(l => {
        const a = Acc.acc(l.account); if (!a) return;
        if (a.type === "Revenue") rev += (Number(l.credit) || 0) - (Number(l.debit) || 0);
        else if (a.type === "Expense") { const v = (Number(l.debit) || 0) - (Number(l.credit) || 0); exp += v; if (l.account === "5100") cogs += v; }
      });
    });
    return { rev: Acc.round(rev), exp: Acc.round(exp), cogs: Acc.round(cogs), net: Acc.round(rev - exp) };
  }
  function comparativePLModal() {
    const now = new Date();
    const iso = d => d.toISOString().slice(0, 10);
    const cur = periodPL(iso(new Date(now.getFullYear(), now.getMonth(), 1)), iso(new Date(now.getFullYear(), now.getMonth() + 1, 0)));
    const prev = periodPL(iso(new Date(now.getFullYear(), now.getMonth() - 1, 1)), iso(new Date(now.getFullYear(), now.getMonth(), 0)));
    const row = (label, a, b) => `<tr><td>${label}</td><td class="num">${M(a)}</td><td class="num">${M(b)}</td><td class="num">${M(a - b)}</td></tr>`;
    UI.modal("P&L ປຽບທຽບ (ເດືອນນີ້ vs ເດືອນກ່ອນ)", `<table class="data"><thead><tr><th>ລາຍການ</th><th class="num">ເດືອນນີ້</th><th class="num">ເດືອນກ່ອນ</th><th class="num">ຕ່າງ</th></tr></thead><tbody>${row("ລາຍຮັບ", cur.rev, prev.rev)}${row("ຕົ້ນທຶນຂາຍ", cur.cogs, prev.cogs)}${row("ຄ່າໃຊ້ຈ່າຍ", cur.exp, prev.exp)}${row("ກຳໄລສຸດທິ", cur.net, prev.net)}</tbody></table>`, { wide: true });
  }


  /* ================= EXTRA FEATURES (batch 8) ================= */
  function recurringInvoiceModal() {
    const rows = Store.where("recurring", r => r.rtype === "invoice");
    const body = rows.map(r => `<tr><td>${E(r.name)}</td><td>${E((Store.get("customers", r.customer_id) || {}).name || "")}</td><td class="num">${M((r.qty || 1) * (r.price || 0))}</td><td><button class="btn btn-ghost btn-sm" data-gen="${r.id}">ອອກ Invoice ດຽວນີ້</button></td></tr>`).join("");
    UI.modal("Recurring Invoice", `<button class="btn btn-primary btn-sm mb-3" id="ri-add">+ ໃໝ່</button><table class="data"><thead><tr><th>ຊື່</th><th>ລູກຄ້າ</th><th class="num">ຍອດ</th><th></th></tr></thead><tbody>${body || '<tr><td colspan=4 class="text-center text-slate-400 py-3">ຍັງບໍ່ມີ</td></tr>'}</tbody></table>`,
      { wide: true, onMount: (bd, close) => {
        bd.querySelector("#ri-add").onclick = () => { const custs = Store.all("customers"); const items = Store.where("items", i => i.status === "active"); if (!custs.length || !items.length) return UI.toast("ຕ້ອງມີລູກຄ້າ ແລະ ສິນຄ້າ", "warn"); formModal("Recurring Invoice ໃໝ່", [{ name: "name", label: "ຊື່ (ເຊັ່ນ ຄ່າເຊົ່າ)" }, { name: "customer_id", label: "ລູກຄ້າ", type: "select", options: custs.map(c => ({ value: c.id, label: c.name })) }, { name: "item_id", label: "ສິນຄ້າ/ບໍລິການ", type: "select", options: items.map(i => ({ value: i.id, label: i.name })) }, { name: "qty", label: "ຈຳນວນ", type: "number", col: "col-span-1" }, { name: "price", label: "ລາຄາ", type: "number", col: "col-span-1" }, { name: "auto", label: "ອອກ & Post ອັດຕະໂນມັດທຸກເດືອນ?", type: "select", options: [{ value: "0", label: "ບໍ່ (ກົດເອງ)" }, { value: "1", label: "ແມ່ນ (ອັດຕະໂນມັດ)" }], col: "col-span-1" }, { name: "day", label: "ວັນທີ່ຂອງເດືອນ (1-28)", type: "number", col: "col-span-1" }], { qty: 1, auto: "0", day: 1 }, (d, c2) => { Store.insert("recurring", { rtype: "invoice", name: d.name, customer_id: d.customer_id, item_id: d.item_id, qty: d.qty, price: d.price, tax_code: "tax_out10", auto: String(d.auto) === "1", day: Math.min(28, Math.max(1, Number(d.day) || 1)), start: Autopost.periodOf(UI.today()) }); c2(); close(); recurringInvoiceModal(); }); };
        bd.querySelectorAll("[data-gen]").forEach(b => b.onclick = () => { try { const r = Autopost.manual("REC_INV", b.dataset.gen, UI.today()); UI.toast("ອອກ & Post Invoice ສຳເລັດ (" + M(r.amount) + ")", "ok"); close(); if (typeof invoices === "function") invoices(); } catch (e) { UI.toast(e.message, "warn"); } }); }});
  }

  function quotePrint(q) {
    const c = Store.get("customers", q.customer_id) || {};
    const lines = Store.where("quote_lines", l => l.quote_id === q.id);
    const rows = lines.map((l, i) => { const it = Store.get("items", l.item_id) || {}; return [`${i + 1}. ${E(it.name)}`, l.qty + " " + E(it.uom || ""), M(l.price), M(l.qty * l.price - (l.discount || 0))]; });
    proPrint("Quote " + q.number, {
      docTitle: "ໃບສະເໜີລາຄາ / QUOTATION", meta: [["ເລກທີ", q.number], ["ວັນທີ", UI.fmtDate(q.date)]],
      party: { title: "ຮຽນ ລູກຄ້າ / To", name: c.name, sub: (c.address || "") + (c.phone ? " · ໂທ " + c.phone : "") },
      cols: ["ລາຍການ", "ຈຳນວນ", "ລາຄາ", "ລວມ"], rows, totals: [["ຍອດລວມ", M(q.total), true]],
      note: q.note || "ໃບສະເໜີລາຄານີ້ມີຜົນ 30 ວັນ", qrData: "QUOTE " + q.number, signLabels: ["ຜູ້ສະເໜີ", "ລູກຄ້າຮັບຮອງ"]
    });
  }

  function exportBudgetCSV() { const yr = UI.today().slice(0, 4); let csv = "account,amount\n"; Store.where("budgets", b => b.period === yr).forEach(b => { csv += `${b.account_id},${b.amount}\n`; }); downloadCSV("budget_" + yr + ".csv", csv); UI.toast("ດາວໂຫລດ budget", "ok"); }
  function importBudgetCSV() { const yr = UI.today().slice(0, 4); csvImportModal("ນຳເຂົ້າ Budget " + yr, "account,amount", cols => { const code = cols[0]; const amt = parseFloat(cols[1]) || 0; const ex = Store.where("budgets", x => x.account_id === code && x.period === yr)[0]; if (ex) Store.update("budgets", ex.id, { amount: amt }); else Store.insert("budgets", { account_id: code, period: yr, amount: amt }); }, budget); }

  function costCentrePLReport() {
    const ccs = Store.all("cost_centres"); if (!ccs.length) return UI.toast("ຍັງບໍ່ມີ Cost Centre", "warn");
    const body = ccs.map(c => { const rev = Store.where("invoices", i => i.cc_id === c.id && i.status !== "draft").reduce((s, i) => s + Number(i.total), 0); const exp = Store.where("bills", b => b.cc_id === c.id && b.status !== "draft").reduce((s, b) => s + Number(b.total), 0); return `<tr><td>${E(c.name)}</td><td class="num">${M(rev)}</td><td class="num">${M(exp)}</td><td class="num">${M(rev - exp)}</td></tr>`; }).join("");
    UI.modal("P&L ຕາມ Cost Centre", `<table class="data"><thead><tr><th>Cost Centre</th><th class="num">ລາຍຮັບ</th><th class="num">ຄ່າໃຊ້ຈ່າຍ</th><th class="num">ສຸດທິ</th></tr></thead><tbody>${body}</tbody></table><p class="hint mt-2">ຕິດ tag Cost Centre ໃສ່ Invoice/Bill ຕອນສ້າງ</p>`, { wide: true });
  }


  /* ================= EXTRA FEATURES (batch 9) ================= */
  function revenueByItemModal() {
    const byItem = {};
    Store.where("invoices", i => i.status !== "draft" && i.status !== "void").forEach(i => { Store.where("invoice_lines", l => l.invoice_id === i.id).forEach(l => { const n = (Store.get("items", l.item_id) || {}).name || "-"; byItem[n] = (byItem[n] || 0) + (l.qty * l.price - (l.discount || 0)); }); });
    const rows = Object.entries(byItem).sort((a, b) => b[1] - a[1]).map(([n, v]) => `<tr><td>${E(n)}</td><td class="num">${M(v)}</td></tr>`).join("");
    UI.modal("ລາຍຮັບ ຕາມສິນຄ້າ", `<table class="data"><thead><tr><th>ສິນຄ້າ</th><th class="num">ຍອດຂາຍ</th></tr></thead><tbody>${rows || '<tr><td colspan=2 class="text-center text-slate-400 py-3">ບໍ່ມີ</td></tr>'}</tbody></table>`, { wide: true });
  }

  function expenseByCategoryModal() {
    const rows = Store.where("accounts", a => a.type === "Expense" && !a.is_header && a.is_active !== 0).map(a => ({ a, v: Acc.accountBalance(a.code) })).filter(x => Math.abs(x.v) > 0.5).sort((a, b) => b.v - a.v).map(x => `<tr><td>${E(x.a.code + " " + x.a.name)}</td><td class="num">${M(x.v)}</td></tr>`).join("");
    UI.modal("ຄ່າໃຊ້ຈ່າຍ ຕາມໝວດ", `<table class="data"><thead><tr><th>ບັນຊີ</th><th class="num">ຍອດ</th></tr></thead><tbody>${rows || '<tr><td colspan=2 class="text-center text-slate-400 py-3">ບໍ່ມີ</td></tr>'}</tbody></table>`, { wide: true });
  }

  function apAgingModal() {
    const b = Acc.aging("ap");
    UI.modal("AP Aging (ເຈົ້າໜີ້ຕາມອາຍຸ)", `<div class="space-y-2 text-sm">${Object.entries(b).map(([k, v]) => plRow(k + " ວັນ", v)).join("")}${plRow("ລວມ", Object.values(b).reduce((s, v) => s + v, 0), true)}</div><div class="mt-3"><button class="btn btn-ghost btn-sm" id="ap-csv">Export CSV</button></div>`,
      { onMount: (bd, close) => { bd.querySelector("#ap-csv").onclick = () => { const bills = Store.where("bills", x => x.status === "posted" || x.status === "partial"); let csv = "Bill,Vendor,Date,Due,Total,Paid,Outstanding\n"; bills.forEach(x => { const v = Store.get("vendors", x.vendor_id) || {}; csv += `${x.number},"${(v.name || "").replace(/"/g, "")}",${x.date},${x.due_date || ""},${x.total},${x.paid || 0},${Number(x.total) - (Number(x.paid) || 0)}\n`; }); downloadCSV("ap_aging.csv", csv); UI.toast("ດາວໂຫລດ ap_aging.csv", "ok"); }; } });
  }


  /* ================= EXTRA FEATURES (batch 10) ================= */
  function assignSerialModal(inv) {
    const lines = Store.where("invoice_lines", l => l.invoice_id === inv.id);
    const items = lines.map(l => Store.get("items", l.item_id)).filter(it => it && it.type === "stock");
    let html = "";
    items.forEach(it => { const sers = Store.where("stock_serials", s => s.item_id === it.id && s.status === "AVAILABLE"); if (sers.length) html += `<div class="font-semibold mt-2">${E(it.name)}</div>` + sers.map(s => `<label class="flex items-center gap-2 py-0.5"><input type="checkbox" data-ser="${s.id}"> ${E(s.serial)}</label>`).join(""); });
    if (!html) return UI.toast("ບໍ່ມີ Serial ຫວ່າງ (ເພີ່ມທີ່ ໂມດູນສິນຄ້າ → Serial)", "warn");
    UI.modal("ຜູກ Serial ໃສ່ " + inv.number, html + `<div class="flex justify-end gap-2 mt-4"><button class="btn btn-ghost" data-cancel>ຍົກເລີກ</button><button class="btn btn-primary" id="ser-go">ບັນທຶກ</button></div>`,
      { onMount: (bd, close) => { bd.querySelector("[data-cancel]").onclick = close; bd.querySelector("#ser-go").onclick = () => { let n = 0; bd.querySelectorAll("[data-ser]").forEach(cb => { if (cb.checked) { Store.update("stock_serials", cb.dataset.ser, { status: "SOLD", invoice_id: inv.id }); n++; } }); close(); UI.toast("ຜູກ " + n + " serial", "ok"); }; } });
  }

  function asOfBal(code, date) {
    let d = 0, c = 0;
    Store.all("journal_entries").filter(j => j.status === "posted" && j.date <= date).forEach(j => { Store.where("journal_lines", l => l.je_id === j.id && l.account === code).forEach(l => { d += Number(l.debit) || 0; c += Number(l.credit) || 0; }); });
    const a = Acc.acc(code); const t = a ? a.type : "Asset";
    return (t === "Asset" || t === "Expense") ? Acc.round(d - c) : Acc.round(c - d);
  }
  function comparativeTBModal() {
    const now = new Date(); const iso = d => d.toISOString().slice(0, 10);
    const d0 = iso(new Date(now.getFullYear(), now.getMonth() + 1, 0));
    const d1 = iso(new Date(now.getFullYear(), now.getMonth(), 0));
    const rows = Store.where("accounts", a => a.is_active !== 0 && !a.is_header).map(a => { const c = asOfBal(a.code, d0), p = asOfBal(a.code, d1); if (Math.abs(c) < 0.5 && Math.abs(p) < 0.5) return ""; return `<tr><td>${E(a.code + " " + a.name)}</td><td class="num">${M(c)}</td><td class="num">${M(p)}</td><td class="num">${M(c - p)}</td></tr>`; }).join("");
    UI.modal("Trial Balance ປຽບທຽບ (ເດືອນນີ້ vs ເດືອນກ່ອນ)", `<table class="data"><thead><tr><th>ບັນຊີ</th><th class="num">ເດືອນນີ້</th><th class="num">ເດືອນກ່ອນ</th><th class="num">ຕ່າງ</th></tr></thead><tbody>${rows}</tbody></table>`, { wide: true });
  }

  function exportEmployeesCSV() { let csv = "name,dept,position,phone,base_salary,allowance,deduction\n"; Store.all("employees").forEach(e => { csv += `"${(e.name || "").replace(/"/g, "")}",${e.dept || ""},${e.position || ""},${e.phone || ""},${e.base_salary || 0},${e.allowance || 0},${e.deduction || 0}\n`; }); downloadCSV("employees.csv", csv); UI.toast("ດາວໂຫລດ employees.csv", "ok"); }
  function importEmployeesCSV() { csvImportModal("ນຳເຂົ້າພະນັກງານ", "name,dept,position,phone,base_salary,allowance,deduction", cols => { Store.insert("employees", { name: cols[0], dept: cols[1] || "", position: cols[2] || "", phone: cols[3] || "", base_salary: parseFloat(cols[4]) || 0, allowance: parseFloat(cols[5]) || 0, deduction: parseFloat(cols[6]) || 0, start_date: UI.today(), status: "active" }); }, payroll); }
  function exportVendorsCSV() { let csv = "name,tin,phone,email,terms\n"; Store.all("vendors").forEach(v => { csv += `"${(v.name || "").replace(/"/g, "")}",${v.tin || ""},${v.phone || ""},${v.email || ""},${v.terms || 0}\n`; }); downloadCSV("vendors.csv", csv); UI.toast("ດາວໂຫລດ vendors.csv", "ok"); }
  function importVendorsCSV() { csvImportModal("ນຳເຂົ້າຜູ້ສະໜອງ", "name,tin,phone,email,terms", cols => { Store.insert("vendors", { name: cols[0], tin: cols[1] || "", phone: cols[2] || "", email: cols[3] || "", terms: parseInt(cols[4]) || 30, currency: "LAK", ap_account: "2100", status: "active", created_at: new Date().toISOString() }); }, vendors); }


  /* ================= EXTRA FEATURES (batch 11 - final) ================= */
  function chart12Modal() {
    const now = new Date(); const iso = d => d.toISOString().slice(0, 10); const months = [];
    for (let k = 11; k >= 0; k--) { const st = new Date(now.getFullYear(), now.getMonth() - k, 1); const en = new Date(now.getFullYear(), now.getMonth() - k + 1, 0); const pl = periodPL(iso(st), iso(en)); months.push({ label: (st.getMonth() + 1) + "/" + String(st.getFullYear()).slice(2), rev: pl.rev, exp: pl.exp }); }
    const max = Math.max(1, ...months.map(m => Math.max(m.rev, m.exp))); const bw = 44, gap = 14, h = 180;
    let bars = ""; months.forEach((m, i) => { const x = i * (bw + gap) + 40; const rh = m.rev / max * h, eh = m.exp / max * h; bars += `<rect x="${x}" y="${20 + h - rh}" width="18" height="${rh}" fill="#1f66f0"/><rect x="${x + 20}" y="${20 + h - eh}" width="18" height="${eh}" fill="#f59e0b"/><text x="${x + 18}" y="${20 + h + 14}" font-size="10" text-anchor="middle" fill="#64748b">${m.label}</text>`; });
    UI.modal("ກຣາຟ 12 ເດືອນ", `<svg viewBox="0 0 ${months.length * (bw + gap) + 60} ${h + 50}" style="width:100%"><g>${bars}</g></svg><div class="hint">🟦 ລາຍຮັບ · 🟧 ລາຍຈ່າຍ</div>`, { wide: true });
  }

  function typeAsOf(type, date) { return Store.where("accounts", a => a.type === type && !a.is_header && a.is_active !== 0).reduce((s, a) => s + asOfBal(a.code, date), 0); }
  function comparativeBSModal() {
    const now = new Date(); const iso = d => d.toISOString().slice(0, 10);
    const d0 = iso(new Date(now.getFullYear(), now.getMonth() + 1, 0)), d1 = iso(new Date(now.getFullYear(), now.getMonth(), 0));
    let A0 = typeAsOf("Asset", d0), A1 = typeAsOf("Asset", d1), L0 = typeAsOf("Liability", d0), L1 = typeAsOf("Liability", d1), E0 = typeAsOf("Equity", d0), E1 = typeAsOf("Equity", d1);
    E0 += (typeAsOf("Revenue", d0) - typeAsOf("Expense", d0)); E1 += (typeAsOf("Revenue", d1) - typeAsOf("Expense", d1));
    const row = (l, a, b) => `<tr><td>${l}</td><td class="num">${M(a)}</td><td class="num">${M(b)}</td><td class="num">${M(a - b)}</td></tr>`;
    UI.modal("ໃບດຸ່ນດ່ຽງ ປຽບທຽບ", `<table class="data"><thead><tr><th></th><th class="num">ເດືອນນີ້</th><th class="num">ເດືອນກ່ອນ</th><th class="num">ຕ່າງ</th></tr></thead><tbody>${row("ຊັບສິນ", A0, A1)}${row("ໜີ້ສິນ", L0, L1)}${row("ທຶນ+ກຳໄລ", E0, E1)}</tbody></table>`, { wide: true });
  }

  function faScheduleModal() {
    const rows = Store.where("assets", a => Number(a.cost) > 0).map(a => { const monthly = Acc.round(Number(a.cost) / Number(a.life_months || 1)); return `<tr><td>${E(a.name)}</td><td class="num">${M(a.cost)}</td><td class="num">${a.life_months}</td><td class="num">${M(monthly)}</td><td class="num">${M(a.acc_dep)}</td><td class="num">${M(Number(a.cost) - Number(a.acc_dep))}</td></tr>`; }).join("");
    UI.modal("ຕາຕະລາງຄ່າເສື່ອມ (Depreciation Schedule)", `<table class="data"><thead><tr><th>ຊັບ</th><th class="num">ຕົ້ນທຶນ</th><th class="num">ອາຍຸ(ດ)</th><th class="num">ເສື່ອມ/ເດືອນ</th><th class="num">ສະສົມ</th><th class="num">NBV</th></tr></thead><tbody>${rows || '<tr><td colspan=6 class="text-center text-slate-400 py-3">ບໍ່ມີ</td></tr>'}</tbody></table>`, { wide: true });
  }

  function vatReturnDetailModal() {
    const invs = Store.where("invoices", i => i.status !== "draft" && i.status !== "void"), bills = Store.where("bills", b => b.status !== "draft" && b.status !== "void");
    const irows = invs.map(i => `<tr><td>${E(i.number)}</td><td class="num">${M(i.vat || 0)}</td></tr>`).join(""), brows = bills.map(b => `<tr><td>${E(b.number)}</td><td class="num">${M(b.vat || 0)}</td></tr>`).join("");
    const out = invs.reduce((s, i) => s + Number(i.vat || 0), 0), inp = bills.reduce((s, b) => s + Number(b.vat || 0), 0);
    // what the LEDGER says (turnover on the VAT accounts, ignoring the month-end clearing entry): includes POS summaries and requests that have no Invoice/Bill
    const turn = code => { let n = 0; Store.all("journal_entries").forEach(j => { if (j.status === "void" || j.source_type === "VAT_CLOSE") return; Store.where("journal_lines", l => l.je_id === j.id && String(l.account) === code).forEach(l => { n += (Number(l.credit) || 0) - (Number(l.debit) || 0); }); }); return Acc.round(n); };
    const outGL = turn(Acc.PA("VAT_OUT")), inGL = -turn(Acc.PA("VAT_IN")), dOut = Acc.round(outGL - out), dIn = Acc.round(inGL - inp);
    const recon = `<div class="booking mb-3" style="${dOut || dIn ? "background:#fffbeb;border-color:#fcd34d" : ""}">ຕາມບັນຊີ (GL): Output <b>${M(outGL)}</b> · Input <b>${M(inGL)}</b> · ຕ້ອງຍື່ນ <b>${M(outGL - inGL)}</b>${dOut || dIn ? `<br>⚠ ຕ່າງຈາກເອກະສານ: Output ${M(dOut)} · Input ${M(dIn)} — ແມ່ນ VAT ທີ່ລົງດ້ວຍ Journal (ສະຫຼຸບ POS, ຄຳຂໍເບີກ) ທີ່ບໍ່ມີ Invoice/Bill. ໃຊ້ຕົວເລກ GL ໃນການຍື່ນ.` : " · ກົງກັບເອກະສານ"}</div>`;
    UI.modal("VAT Return (ລະອຽດ)", recon + `<div class="grid md:grid-cols-2 gap-4"><div><h4 class="font-semibold mb-1">Output VAT ${M(out)}</h4><table class="data"><thead><tr><th>Invoice</th><th class="num">VAT</th></tr></thead><tbody>${irows || '<tr><td colspan=2 class="text-slate-400 py-2">-</td></tr>'}</tbody></table></div><div><h4 class="font-semibold mb-1">Input VAT ${M(inp)}</h4><table class="data"><thead><tr><th>Bill</th><th class="num">VAT</th></tr></thead><tbody>${brows || '<tr><td colspan=2 class="text-slate-400 py-2">-</td></tr>'}</tbody></table></div></div><p class="text-right mt-3 font-semibold">VAT ຕ້ອງຍືນ: ${M(out - inp)}</p>`, { wide: true });
  }

  function exportTrialBalanceCSV() { let csv = "code,name,type,balance\n"; Store.where("accounts", a => a.is_active !== 0 && !a.is_header).forEach(a => { const b = Acc.accountBalance(a.code); if (Math.abs(b) > 0.5) csv += `${a.code},"${(a.name || "").replace(/"/g, "")}",${a.type},${b}\n`; }); downloadCSV("trial_balance.csv", csv); UI.toast("ດາວໂຫລດ trial_balance.csv", "ok"); }


  /* ================= EXTRA FEATURES (batch 12) ================= */
  function quickRecordModal() {
    UI.modal("Quick Record — ບັນທຶກງ່າຍ (ບໍ່ຕ້ອງຮູ້ Dr/Cr)", `<div class="grid grid-cols-1 gap-2">
      <button class="btn btn-ghost" data-qr="receive">① ຮັບເງິນ (ລາຍຮັບອື່ນ)</button>
      <button class="btn btn-ghost" data-qr="pay">② ຈ່າຍເງິນ (ຄ່າໃຊ້ຈ່າຍ)</button>
      <button class="btn btn-ghost" data-qr="sale">③ ຂາຍ ເງິນສົດ</button>
      <button class="btn btn-ghost" data-qr="buy">④ ຊື້ ເງິນສົດ</button>
      <button class="btn btn-ghost" data-qr="expense">⑤ ຄ່າໃຊ້ຈ່າຍ (ຄ້າງຈ່າຍ)</button>
    </div>`, { onMount: (bd, close) => { bd.querySelectorAll("[data-qr]").forEach(b => b.onclick = () => { close(); quickRecordForm(b.dataset.qr); }); } });
  }
  function quickRecordForm(kind) {
    const banks = Store.all("bank_accounts");
    const expAccts = Store.where("accounts", a => a.is_active !== 0 && !a.is_header && a.type === "Expense");
    const revAccts = Store.where("accounts", a => a.is_active !== 0 && !a.is_header && a.type === "Revenue");
    const labels = { receive: "ຮັບເງິນ", pay: "ຈ່າຍເງິນ", sale: "ຂາຍເງິນສົດ", buy: "ຊື້ເງິນສົດ", expense: "ຄ່າໃຊ້ຈ່າຍຄ້າງຈ່າຍ" };
    const fields = [{ name: "amount", label: "ຈຳນວນເງິນ", type: "number" }, { name: "date", label: "ວັນທີ", type: "date" }, { name: "memo", label: "ລາຍລະອຽດ" }, { name: "photo", label: "📎 ແນບຮູບ / ໃບບິນ (ທາງເລືອກ)", type: "file" }];
    if (kind !== "expense") fields.splice(1, 0, { name: "bank", label: "ບັນຊີເງິນ", type: "select", options: banks.map(b => ({ value: b.id, label: b.name })) });
    if (kind === "pay" || kind === "buy" || kind === "expense") fields.push({ name: "acct", label: "ໝວດຄ່າໃຊ້ຈ່າຍ", type: "select", options: Cat.accounts(expAccts, "expense").map(a => ({ value: a.code, label: Cat.label(a, "expense") })) });
    if (kind === "sale" || kind === "receive") fields.push({ name: "acct", label: "ໝວດລາຍຮັບ", type: "select", options: Cat.accounts(revAccts, "revenue").map(a => ({ value: a.code, label: Cat.label(a, "revenue") })) });
    formModal("Quick Record — " + labels[kind], fields, { date: UI.today() }, (d, close) => {
      const amt = d.amount; if (amt <= 0) return UI.toast("ໃສ່ຈຳນວນ", "warn");
      const bankGL = d.bank ? (Store.get("bank_accounts", d.bank) || {}).gl_account : "1100";
      let lines;
      if (kind === "receive") lines = [{ account: bankGL, debit: amt, credit: 0, memo: d.memo }, { account: d.acct || "4200", debit: 0, credit: amt, memo: d.memo }];
      else if (kind === "sale") lines = [{ account: bankGL, debit: amt, credit: 0, memo: d.memo }, { account: d.acct || "4100", debit: 0, credit: amt, memo: d.memo }];
      else if (kind === "pay" || kind === "buy") lines = [{ account: d.acct || "5200", debit: amt, credit: 0, memo: d.memo }, { account: bankGL, debit: 0, credit: amt, memo: d.memo }];
      else lines = [{ account: d.acct || "5200", debit: amt, credit: 0, memo: d.memo }, { account: "2100", debit: 0, credit: amt, memo: d.memo }];
      guardedPost("journal", { date: d.date, memo: d.memo || labels[kind], lines }, () => { try { const je = Acc.postJournal({ date: d.date, source_type: "QUICK", source_id: "", memo: d.memo || labels[kind], lines }); close(); UI.toast("ບັນທຶກ & Post ສຳເລັດ", "ok"); if (d.photo && je) attachFileToRef(d.photo, "journal_entries", je.id); if (typeof gl === "function") gl(); } catch (e) { UI.toast(e.message, "err"); } }, { skipMemo: true });
    });
  }

  function copyInvoice(inv) {
    const lines = Store.where("invoice_lines", l => l.invoice_id === inv.id);
    const due = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    const ni = Store.insert("invoices", { number: Acc.nextNumber("INV", "invoices", UI.today()), customer_id: inv.customer_id, date: UI.today(), due_date: due, currency: inv.currency, fx_rate: inv.fx_rate || 1, note: inv.note, project_id: inv.project_id || "", cc_id: inv.cc_id || "", status: "draft", paid: 0, created_at: new Date().toISOString() });
    lines.forEach(l => Store.insert("invoice_lines", { invoice_id: ni.id, item_id: l.item_id, qty: l.qty, price: l.price, discount: l.discount || 0, tax_code: l.tax_code }));
    UI.toast("ສຳເນົາເປັນ draft ໃໝ່", "ok"); viewInvoice(ni.id);
  }
  function copyBill(bill) {
    const lines = Store.where("bill_lines", l => l.bill_id === bill.id);
    const due = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    const nb = Store.insert("bills", { number: Acc.nextNumber("BILL", "bills", UI.today()), vendor_id: bill.vendor_id, date: UI.today(), due_date: due, currency: bill.currency, fx_rate: bill.fx_rate || 1, note: bill.note, project_id: bill.project_id || "", cc_id: bill.cc_id || "", status: "draft", paid: 0, created_at: new Date().toISOString() });
    lines.forEach(l => Store.insert("bill_lines", { bill_id: nb.id, account_id: l.account_id, description: l.description, qty: l.qty, price: l.price, tax_code: l.tax_code }));
    UI.toast("ສຳເນົາເປັນ draft ໃໝ່", "ok"); viewBill(nb.id);
  }

  function exportPaymentsCSV() { let csv = "number,date,type,ref,amount\n"; Store.all("payments").forEach(p => { csv += `${p.number},${p.date},${p.type},${p.ref_type},${p.amount}\n`; }); downloadCSV("payments.csv", csv); UI.toast("ດາວໂຫລດ payments.csv", "ok"); }
  function exportKardexCSV(itemId) {
    const it = Store.get("items", itemId); const moves = Store.where("stock_moves", m => m.item_id === itemId).sort((a, b) => (a.date + (a.seq || 0)).localeCompare(b.date + (b.seq || 0)));
    let bal = 0; let csv = "date,ref,in,out,unit_cost,balance\n";
    moves.forEach(m => { bal += m.type === "in" ? Number(m.qty) : -Number(m.qty); csv += `${m.date},${m.ref_type},${m.type === "in" ? m.qty : 0},${m.type === "out" ? m.qty : 0},${m.unit_cost},${bal}\n`; });
    downloadCSV("kardex_" + (it.sku || itemId) + ".csv", csv); UI.toast("ດາວໂຫລດ Kardex", "ok");
  }


  /* ================= EXTRA FEATURES (batch 13) ================= */
  function salesOrderModal() {
    const rows = Store.all("sales_orders");
    const body = rows.map(o => `<tr><td>${E(o.number)}</td><td>${E((Store.get("customers", o.customer_id) || {}).name || "")}</td><td class="num">${M(o.total)}</td><td>${UI.statusBadge(o.status)}</td><td>${o.status === "draft" ? `<button class="btn btn-ghost btn-sm" data-cf="${o.id}">ຢືນຢັນ</button>` : ""}${o.status !== "invoiced" ? `<button class="btn btn-ghost btn-sm" data-inv="${o.id}">→ Invoice</button><button class="btn btn-ghost btn-sm" data-dn="${o.id}">→ DN</button>` : ""}</td></tr>`).join("");
    UI.modal("Sales Order (ໃບຢັ້ງຢືນສັ່ງຊື້)", `<button class="btn btn-primary btn-sm mb-3" id="so-add">+ ສ້າງ SO</button><table class="data"><thead><tr><th>ເລກທີ</th><th>ລູກຄ້າ</th><th class="num">ຍອດ</th><th>ສະຖານະ</th><th></th></tr></thead><tbody>${body || '<tr><td colspan=5 class="text-center text-slate-400 py-3">ຍັງບໍ່ມີ</td></tr>'}</tbody></table>`,
      { wide: true, onMount: (bd, close) => {
        bd.querySelector("#so-add").onclick = () => { const custs = Store.all("customers"); if (!custs.length) return UI.toast("ເພີ່ມລູກຄ້າກ່ອນ", "warn"); close(); docEditor({ title: "ສ້າງ Sales Order", lineType: "item", partyLabel: "ລູກຄ້າ", parties: custs.map(c => ({ value: c.id, label: c.name })), onSave: (h, lines, c2) => { const t = Acc.invoiceTotals(lines); const o = Store.insert("sales_orders", { number: Acc.nextNumber("SO", "sales_orders", h.date), customer_id: h.party, date: h.date, total: t.total, status: "draft", created_at: new Date().toISOString() }); lines.forEach(l => Store.insert("so_lines", { so_id: o.id, item_id: l.item_id, qty: l.qty, price: l.price, discount: l.discount || 0, tax_code: l.tax_code })); c2(); UI.toast("ສ້າງ SO ແລ້ວ", "ok"); salesOrderModal(); } }); };
        bd.querySelectorAll("[data-cf]").forEach(b => b.onclick = () => { Store.update("sales_orders", b.dataset.cf, { status: "confirmed" }); close(); salesOrderModal(); });
        bd.querySelectorAll("[data-inv]").forEach(b => b.onclick = () => { const o = Store.get("sales_orders", b.dataset.inv); const ol = Store.where("so_lines", l => l.so_id === o.id); const due = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10); const inv = Store.insert("invoices", { number: Acc.nextNumber("INV", "invoices", UI.today()), customer_id: o.customer_id, date: UI.today(), due_date: due, currency: "LAK", fx_rate: 1, note: "SO " + o.number, project_id: "", cc_id: "", status: "draft", paid: 0, created_at: new Date().toISOString() }); ol.forEach(l => Store.insert("invoice_lines", { invoice_id: inv.id, item_id: l.item_id, qty: l.qty, price: l.price, discount: l.discount || 0, tax_code: l.tax_code })); Store.update("sales_orders", o.id, { status: "invoiced" }); close(); UI.toast("ແປງເປັນ Invoice", "ok"); viewInvoice(inv.id); });
        bd.querySelectorAll("[data-dn]").forEach(b => b.onclick = () => { const o = Store.get("sales_orders", b.dataset.dn); const ol = Store.where("so_lines", l => l.so_id === o.id); const dn = Store.insert("deliveries", { number: Acc.nextNumber("DLV", "deliveries", UI.today()), so_id: o.id, customer_id: o.customer_id, date: UI.today(), status: "pending", created_at: new Date().toISOString() }); ol.forEach(l => Store.insert("delivery_lines", { dnote_id: dn.id, item_id: l.item_id, qty: l.qty })); close(); UI.toast("ສ້າງ Delivery Note", "ok"); deliveryModal(); });
      }});
  }
  function deliveryModal() {
    const rows = Store.all("deliveries");
    const body = rows.map(d => `<tr><td>${E(d.number)}</td><td>${E((Store.get("customers", d.customer_id) || {}).name || "")}</td><td>${UI.fmtDate(d.date)}</td><td>${d.status === "delivered" ? '<span class="badge green">ສົ່ງແລ້ວ</span>' : '<span class="badge amber">ລໍ</span>'}</td><td>${d.status !== "delivered" ? `<button class="btn btn-ghost btn-sm" data-md="${d.id}">Mark Delivered</button>` : ""}</td></tr>`).join("");
    UI.modal("Delivery Note (ໃບສົ່ງເຄື່ອງ)", `<p class="hint mb-2">DN ເປັນເອກະສານສົ່ງເຄື່ອງ — ຕັດ stock ແລະ COGS ເຮັດຕອນ Post Invoice</p><table class="data"><thead><tr><th>ເລກທີ</th><th>ລູກຄ້າ</th><th>ວັນທີ</th><th>ສະຖານະ</th><th></th></tr></thead><tbody>${body || '<tr><td colspan=5 class="text-center text-slate-400 py-3">ຍັງບໍ່ມີ</td></tr>'}</tbody></table>`,
      { wide: true, onMount: (bd, close) => { bd.querySelectorAll("[data-md]").forEach(b => b.onclick = () => { Store.update("deliveries", b.dataset.md, { status: "delivered" }); close(); deliveryModal(); UI.toast("ໝາຍສົ່ງແລ້ວ", "ok"); }); } });
  }


  /* ================= EXTRA FEATURES (batch 14 - payroll) ================= */
  // ຄ່າຕັ້ງຕົ້ນຕາມກົດໝາຍລາວ: PIT (ກົດໝາຍອາກອນລາຍໄດ້ 67/ສພຊ 2019) — 0-1.3M: 0%, 1.3-5M: 5%, 5-15M: 10%, 15-25M: 15%, 25-65M: 20%, >65M: 25%
  // LSSO: ລູກຈ້າງ 5.5% / ນາຍຈ້າງ 6% ຂອງຖານເງິນເດືອນ ເພດານ 4,500,000 ກີບ
  function getPayrollConfig() {
    let c; try { c = JSON.parse(localStorage.getItem("laobooks_pit") || "null"); } catch (e) {}
    // migration: ຖ້າຍັງເປັນຄ່າຕັ້ງຕົ້ນເກົ່າ (ບໍ່ຕົງກົດໝາຍ) ທີ່ຜູ້ໃຊ້ບໍ່ໄດ້ຕັ້ງເອງ → ໃຊ້ຄ່າໃໝ່
    if (c && !c.lssoCap && c.lssoEmp === 2 && c.lssoEr === 1.5 && c.brackets && c.brackets[0] && c.brackets[0][0] === 1500000 && c.brackets[0][1] === 5) c = null;
    return c || { brackets: [[1300000, 0], [5000000, 5], [15000000, 10], [25000000, 15], [65000000, 20], [999999999999, 25]], lssoEmp: 5.5, lssoEr: 6, lssoCap: 4500000 };
  }
  function getPitBrackets() { return getPayrollConfig().brackets; }
  function getLsso() { const c = getPayrollConfig(); return { emp: c.lssoEmp, er: c.lssoEr, cap: Number(c.lssoCap) > 0 ? Number(c.lssoCap) : 4500000 }; }

  function payrollConfigModal() {
    const c = getPayrollConfig();
    const f = [{ name: "lssoEmp", label: "LSSO ລູກຈ້າງ %", type: "number", col: "col-span-1" }, { name: "lssoEr", label: "LSSO ນາຍຈ້າງ %", type: "number", col: "col-span-1" }, { name: "lssoCap", label: "ເພດານຖານ LSSO (ກີບ)", type: "number", col: "col-span-2" }];
    c.brackets.forEach((b, i) => f.push({ name: "r" + i, label: "PIT ຂັ້ນ " + (i + 1) + " (≤" + (b[0] >= 1e11 ? "∞" : M(b[0])) + ") %", type: "number", col: "col-span-1" }));
    const vals = { lssoEmp: c.lssoEmp, lssoEr: c.lssoEr, lssoCap: c.lssoCap || 4500000 }; c.brackets.forEach((b, i) => vals["r" + i] = b[1]);
    formModal("ຕັ້ງ PIT & LSSO", f, vals, (d, close) => { const nb = c.brackets.map((b, i) => [b[0], parseFloat(d["r" + i]) || 0]); const cfg = { brackets: nb, lssoEmp: parseFloat(d.lssoEmp) || 0, lssoEr: parseFloat(d.lssoEr) || 0, lssoCap: parseFloat(d.lssoCap) || 4500000 }; try { localStorage.setItem("laobooks_pit", JSON.stringify(cfg)); } catch (e) {} close(); UI.toast("ບັນທຶກ PIT/LSSO ແລ້ວ", "ok"); });
  }

  function canApprovePayroll(run) { return run && run.status === "pending" && canApprove() && (currentRole() === "Admin" || currentRole() !== run.prepared_by); }
  function approvePayrollRun(id) {
    const run = Store.get("payroll", id);
    if (!canApprovePayroll(run)) return UI.toast("ຜູ້ຄິດເງິນເດືອນ ອະນຸມັດເອງບໍ່ໄດ້ — ໃຫ້ Manager/Admin ອື່ນອະນຸມັດ", "warn");
    try {
      const bank = Store.all("bank_accounts")[0];
      Acc.postJournal({ date: UI.today(), source_type: "PAYROLL", source_id: run.period, memo: "ເງິນເດືອນ " + run.period, lines: [
        { account: Acc.PA("SALARY"), debit: run.gross_total, credit: 0, memo: "ເງິນເດືອນ" },
        { account: Acc.PA("LSSO_EXP"), debit: run.lsso_er, credit: 0, memo: "LSSO ນາຍຈ້າງ" },
        { account: Acc.PA("PIT"), debit: 0, credit: run.pit_total, memo: "PIT ຄ້າງຈ່າຍ" },
        { account: Acc.PA("LSSO_PAY"), debit: 0, credit: run.lsso_total, memo: "LSSO ຄ້າງຈ່າຍ" },
        { account: bank ? bank.gl_account : "1100", debit: 0, credit: run.net_total, memo: "ຈ່າຍເງິນເດືອນສຸດທິ" }
      ]});
      Store.update("payroll", id, { status: "posted", approved_by: currentRole(), approved_at: new Date().toISOString() });
      Acc.audit("approve", "payroll", id, run.period);
      payroll(); UI.toast("✅ ອະນຸມັດ & ລົງບັນຊີເງິນເດືອນ " + run.period, "ok");
    } catch (e) { UI.toast(e.message, "err"); }
  }
  function voidPayrollRun(id) {
    const run = Store.get("payroll", id); if (!run || run.status === "void") return;
    if (run.status === "pending") return UI.confirmDialog("ຍົກເລີກເງິນເດືອນງວດ " + run.period + " ທີ່ລໍອະນຸມັດ?", () => { Store.update("payroll", id, { status: "void" }); payroll(); });
    UI.confirmDialog("Void payroll ງວດ " + run.period + "?", () => { Acc.reverseJournal("PAYROLL", run.period); Store.update("payroll", id, { status: "void" }); Acc.audit("void", "payroll", id, run.period); payroll(); UI.toast("Void payroll ສຳເລັດ", "ok"); });
  }

  function bankFileCSV() {
    const emps = Store.where("employees", e => e.status === "active"); if (!emps.length) return UI.toast("ບໍ່ມີພະນັກງານ", "warn");
    let csv = "account,name,amount\n";
    emps.forEach(e => { const g = (Number(e.base_salary) || 0) + (Number(e.allowance) || 0) - (Number(e.deduction) || 0); const lsso = Math.round(g * getLsso().emp / 100); const pit = calcPIT(g - lsso); const net = g - lsso - pit; csv += `,"${(e.name || "").replace(/"/g, "")}",${net}\n`; });
    downloadCSV("bank_file.csv", csv); UI.toast("ດາວໂຫລດ bank_file.csv (BCEL/LDB/JDB)", "ok");
  }

  function holidaysModal() {
    const rows = Store.all("holidays");
    UI.modal("ວັນພັກລັດຖະການ", `<button class="btn btn-primary btn-sm mb-3" id="hd-add">+ ເພີ່ມ</button><table class="data"><thead><tr><th>ວັນທີ</th><th>ຊື່</th></tr></thead><tbody>${rows.map(h => `<tr><td>${UI.fmtDate(h.date)}</td><td>${E(h.name)}</td></tr>`).join("") || '<tr><td colspan=2 class="text-center text-slate-400 py-3">ຍັງບໍ່ມີ</td></tr>'}</tbody></table>`,
      { onMount: (bd, close) => { bd.querySelector("#hd-add").onclick = () => formModal("ວັນພັກໃໝ່", [{ name: "date", label: "ວັນທີ", type: "date" }, { name: "name", label: "ຊື່ວັນພັກ" }], { date: UI.today() }, (d, c2) => { Store.insert("holidays", { date: d.date, name: d.name }); c2(); close(); holidaysModal(); }); } });
  }

  function filingTrackerModal() {
    const runs = Store.where("payroll", r => r.status === "posted");
    const pit = runs.reduce((s, r) => s + Number(r.pit_total || 0), 0), lsso = runs.reduce((s, r) => s + Number(r.lsso_total || 0), 0);
    UI.modal("ຕິດຕາມ PIT / LSSO ນຳສົ່ງ", `<div class="space-y-2 text-sm">${plRow("PIT ຕ້ອງຍືນ (2300)", Acc.accountBalance("2300"))}${plRow("LSSO ຕ້ອງຍືນ (2350)", Acc.accountBalance("2350"))}${plRow("PIT ຈາກ payroll ທັງໝົດ", pit)}${plRow("LSSO ຈາກ payroll ທັງໝົດ", lsso)}</div><p class="hint mt-2">⏰ ນຳສົ່ງພາຍໃນວັນທີ 15 ຂອງເດືອນຖັດໄປ</p>`);
  }


  /* ================= EXTRA FEATURES (batch 15 - budgeting) ================= */
  function monthlyBudgetModal() {
    const accts = Store.where("accounts", a => a.is_active !== 0 && !a.is_header && (a.type === "Revenue" || a.type === "Expense"));
    formModal("ງົບປະມານລາຍເດືອນ — ເລືອກບັນຊີ", [{ name: "account", label: "ບັນຊີ", type: "select", options: accts.map(a => ({ value: a.code, label: a.code + " " + a.name })) }], {}, (d, close) => { close(); monthlyGrid(d.account, UI.today().slice(0, 4)); });
  }
  function monthlyGrid(code, yr) {
    const months = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"];
    const names = ["ມ.ກ", "ກ.ພ", "ມ.ນ", "ມ.ສ", "ພ.ພ", "ມິ.ຖ", "ກ.ລ", "ສ.ຫ", "ກ.ຍ", "ຕ.ລ", "ພ.ຈ", "ທ.ວ"];
    const f = months.map((m, i) => ({ name: "m" + m, label: names[i], type: "number", col: "col-span-1" }));
    const vals = {}; months.forEach(m => { const r = Store.where("budgets", x => x.account_id === code && x.period === yr + "-" + m)[0]; vals["m" + m] = r ? r.amount : 0; });
    formModal("ງົບປະມານ " + Acc.accName(code) + " (" + yr + ")", f, vals, (d, close) => { months.forEach(m => { const amt = parseFloat(d["m" + m]) || 0; const r = Store.where("budgets", x => x.account_id === code && x.period === yr + "-" + m)[0]; if (r) Store.update("budgets", r.id, { amount: amt }); else if (amt) Store.insert("budgets", { account_id: code, period: yr + "-" + m, amount: amt }); }); close(); budget(); UI.toast("ບັນທຶກງົບປະມານລາຍເດືອນ", "ok"); });
  }

  function forecastModal() {
    const yr = UI.today().slice(0, 4);
    const accts = Store.where("accounts", a => a.is_active !== 0 && !a.is_header && (a.type === "Revenue" || a.type === "Expense"));
    const body = accts.map(a => { const actual = Math.abs(Acc.accountBalance(a.code)); const annual = Store.where("budgets", x => x.account_id === a.code && (x.period === yr || String(x.period || "").indexOf(yr + "-") === 0)).reduce((s, x) => s + Number(x.amount), 0); const remaining = Math.max(0, annual - actual); return `<tr><td>${E(a.code + " " + a.name)}</td><td class="num">${M(actual)}</td><td class="num">${M(remaining)}</td><td class="num">${M(actual + remaining)}</td></tr>`; }).filter((r, i) => true).join("");
    UI.modal("Forecast (Actual YTD + Plan)", `<table class="data"><thead><tr><th>ບັນຊີ</th><th class="num">Actual YTD</th><th class="num">Plan ຄ້າງ</th><th class="num">Forecast</th></tr></thead><tbody>${body}</tbody></table>`, { wide: true });
  }

  function prefillBudgetModal() {
    const yr = UI.today().slice(0, 4), prev = String(Number(yr) - 1);
    formModal("Pre-fill ຈາກປີກ່ອນ + Uplift", [{ name: "uplift", label: "Uplift %", type: "number" }], { uplift: 10 }, (d, close) => { const up = 1 + (parseFloat(d.uplift) || 0) / 100; let n = 0; Store.where("budgets", x => x.period === prev).forEach(x => { const ex = Store.where("budgets", y => y.account_id === x.account_id && y.period === yr)[0]; const amt = Acc.round(Number(x.amount) * up); if (ex) Store.update("budgets", ex.id, { amount: amt }); else Store.insert("budgets", { account_id: x.account_id, period: yr, amount: amt }); n++; }); close(); budget(); UI.toast("Pre-fill " + n + " ລາຍການ", n ? "ok" : "warn"); });
  }

  function projectBSModal() {
    const projs = Store.all("projects"); if (!projs.length) return UI.toast("ຍັງບໍ່ມີໂຄງການ", "warn");
    const body = projs.map(p => { const inv = Store.where("invoices", i => i.project_id === p.id); const ar = inv.filter(i => i.status === "posted" || i.status === "partial").reduce((s, i) => s + Number(i.total) - (Number(i.paid) || 0), 0); const r = Acc.projectPL(p.id); return `<tr><td>${E(p.name)}</td><td class="num">${M(ar)}</td><td class="num">${M(r.revenue)}</td><td class="num">${M(r.cost)}</td><td class="num">${M(r.profit)}</td></tr>`; }).join("");
    UI.modal("Balance Sheet ຕໍ່ Project", `<table class="data"><thead><tr><th>ໂຄງການ</th><th class="num">AR ຄ້າງ</th><th class="num">ລາຍຮັບ</th><th class="num">ຕົ້ນທຶນ</th><th class="num">ກຳໄລ</th></tr></thead><tbody>${body}</tbody></table>`, { wide: true });
  }


  /* ================= EXTRA FEATURES (batch 16 - governance) ================= */
  function permissionsMatrixModal() {
    const roles = Object.keys(ROLE_PERMS);
    const mods = [["dashboard", "Dashboard"], ["customers", "ຂາຍ"], ["invoices", "Invoice"], ["vendors", "ຊື້"], ["bills", "Bill"], ["inventory", "ສິນຄ້າ"], ["banking", "ທະນາຄານ"], ["gl", "GL"], ["assets", "ຊັບສິນ"], ["payroll", "ເງິນເດືອນ"], ["budget", "ງົບປະມານ"], ["reports", "ລາຍງານ"], ["settings", "ຕັ້ງຄ່າ"]];
    const head = `<th>ໂມດູນ</th>` + roles.map(r => `<th style="font-size:10px">${r}</th>`).join("");
    const rows = mods.map(([route, label]) => `<tr><td>${label}</td>` + roles.map(r => { const p = ROLE_PERMS[r]; const ok = !p || p.indexOf(route) !== -1; return `<td class="num" style="color:${ok ? "#15803d" : "#cbd5e1"}">${ok ? "✓" : "·"}</td>`; }).join("") + `</tr>`).join("");
    UI.modal("Permissions Matrix (11 ບົດບາດ)", `<div class="overflow-x-auto"><table class="data"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`, { wide: true });
  }


  /* ================= EXTRA FEATURES (batch 17) ================= */
  function quickExpenseModal() {
    const vends = Store.all("vendors");
    // FIX v1.1: ຕັດ 5100 COGS ອອກຈາກຕົວເລືອກທຳອິດ — ຄ່າໃຊ້ຈ່າຍທົ່ວໄປບໍ່ຄວນລົງ COGS ໂດຍບໍ່ຕັ້ງໃຈ (margin ຈະເພ້ຽນ)
    const expAccts = Store.where("accounts", a => a.is_active !== 0 && !a.is_header && a.type === "Expense").sort((a, b) => (a.code === "5100" ? 1 : 0) - (b.code === "5100" ? 1 : 0) || String(a.code).localeCompare(String(b.code)));
    const banksQ = Store.all("bank_accounts");
    formModal("ບັນທຶກຄ່າໃຊ້ຈ່າຍ", [
      { name: "paid", label: "ຈ່າຍເງິນແລ້ວບໍ?", type: "select", options: [{ value: "now", label: "ຈ່າຍແລ້ວ — ຫັກເງິນຈາກບັນຊີ" }, { value: "later", label: "ຍັງບໍ່ຈ່າຍ — ຄ້າງຈ່າຍຜູ້ສະໜອງ" }] },
      { name: "bank_id", label: "ຈ່າຍຈາກບັນຊີ (ຖ້າຈ່າຍແລ້ວ)", type: "select", options: banksQ.map(b => ({ value: b.id, label: b.name })) },
      { name: "vendor_id", label: "ຜູ້ສະໜອງ", type: "select", options: [{ value: "", label: "— ບໍ່ລະບຸ —" }].concat(vends.map(v => ({ value: v.id, label: v.name }))) },
      { name: "acct", label: "ໝວດຄ່າໃຊ້ຈ່າຍ", type: "select", options: Cat.accounts(expAccts, "expense").map(a => ({ value: a.code, label: Cat.label(a, "expense") })) },
      { name: "amount", label: "ຍອດ (ກ່ອນ VAT)", type: "number", col: "col-span-1" },
      { name: "vat", label: "VAT?", type: "select", options: [{ value: "tax_0", label: "ບໍ່ມີ" }, { value: "tax_in10", label: "VAT 10%" }], col: "col-span-1" },
      { name: "desc", label: "ລາຍລະອຽດ" }
    ], { paid: "now" }, (d, close) => {
      if (d.amount <= 0) return UI.toast("ໃສ່ຈຳນວນ", "warn");
      if (d.paid === "now" && !d.bank_id) return UI.toast("ເລືອກບັນຊີທີ່ຈ່າຍ", "warn");
      let vid = d.vendor_id; if (!vid) { if (!vends.length) return UI.toast("ເພີ່ມຜູ້ສະໜອງກ່ອນ", "warn"); vid = vends[0].id; }
      const bill = Store.insert("bills", { number: Acc.nextNumber("BILL", "bills", UI.today()), vendor_id: vid, date: UI.today(), due_date: UI.today(), currency: "LAK", fx_rate: 1, note: d.desc, project_id: "", cc_id: "", status: "draft", paid: 0, created_at: new Date().toISOString() });
      Store.insert("bill_lines", { bill_id: bill.id, account_id: d.acct || "5200", description: d.desc, qty: 1, price: d.amount, tax_code: d.vat || "tax_0" });
      guardedPost("bill", bill, () => { try {
        Acc.postBill(bill);
        if (d.paid === "now") { const total = Number((Store.get("bills", bill.id) || {}).total) || 0; Acc.payBill({ bill_id: bill.id, bank_id: d.bank_id, amount: total, date: UI.today() }); }
        close(); listFilter.bills = d.paid === "now" ? "done" : "open";
        UI.toast(d.paid === "now" ? "ບັນທຶກຄ່າໃຊ້ຈ່າຍ ແລະ ຈ່າຍເງິນແລ້ວ ✓" : "ບັນທຶກຄ່າໃຊ້ຈ່າຍແລ້ວ — ຄ້າງຈ່າຍ (ກົດ \"ຈ່າຍເງິນ\" ໃນແທັບຄ້າງຈ່າຍ ເມື່ອຈ່າຍ)", "ok"); bills();
      } catch (e) { UI.toast(e.message, "err"); } });
    });
  }

  function assetTransferModal() {
    const act = Store.where("assets", a => a.status === "active"); if (!act.length) return UI.toast("ບໍ່ມີຊັບ", "warn");
    formModal("ໂອນຊັບສິນ (Transfer)", [{ name: "asset_id", label: "ຊັບສິນ", type: "select", options: act.map(a => ({ value: a.id, label: a.name })) }, { name: "location", label: "ສະຖານທີ່ໃໝ່", col: "col-span-1" }, { name: "owner", label: "ຜູ້ຮັບຜິດຊອບ", col: "col-span-1" }], {}, (d, close) => { Store.update("assets", d.asset_id, { location: d.location, owner: d.owner }); Acc.audit("transfer", "assets", d.asset_id, d.location + " / " + d.owner); close(); UI.toast("ໂອນຊັບແລ້ວ (ບໍ່ມີ JE)", "ok"); });
  }

  function importOpeningBalanceModal() {
    UI.modal("ນຳເຂົ້າຍອດຍົກມາ (account,debit,credit)", `<textarea class="input" id="ob-csv" rows="6" placeholder="1200,5000000,0"></textarea><div class="flex justify-end gap-2 mt-3"><button class="btn btn-ghost" data-cancel>ຍົກເລີກ</button><button class="btn btn-primary" id="ob-go">Post JE</button></div>`,
      { onMount: (bd, close) => { bd.querySelector("[data-cancel]").onclick = close; bd.querySelector("#ob-go").onclick = () => { const lines = []; bd.querySelector("#ob-csv").value.trim().split("\n").forEach(ln => { const c = parseCSVLine(ln); if (c[0] && c[0].toLowerCase() !== "account") lines.push({ account: c[0], debit: parseFloat(c[1]) || 0, credit: parseFloat(c[2]) || 0, memo: "Opening" }); }); try { Acc.postJournal({ date: UI.today(), source_type: "OPENING_IMPORT", source_id: "", memo: "ຍອດຍົກມາ (import)", lines }); close(); UI.toast("Post ຍອດຍົກມາສຳເລັດ", "ok"); gl(); } catch (e) { UI.toast(e.message, "err"); } }; } });
  }
  // Lao Tai chart of accounts (554 accounts from TB-LT). Adds only codes that do not exist yet; nothing is deleted or renamed.
  function importCoaLT() {
    if (!canAdmin()) return UI.toast("ສະເພາະ Admin", "warn");
    const rows = window.COA_LT || [], fresh = rows.filter(r => !Store.where("accounts", a => a.code === r[0]).length);
    if (!fresh.length) return UI.toast("ມີຜັງບັນຊີ LT ຄົບແລ້ວ", "info");
    UI.confirmDialog("ເພີ່ມ " + fresh.length + " ບັນຊີຈາກ TB-LT (ມີຢູ່ແລ້ວ " + (rows.length - fresh.length) + " ຂ້າມ). ບໍ່ລຶບ ຫຼື ປ່ຽນບັນຊີເດີມ. ຫຼັງນຳເຂົ້າ ໃຫ້ໄປ ຕັ້ງຄ່າ → Posting ເພື່ອຜູກບົດບາດ (AR, AP, VAT...) ກັບບັນຊີຂອງ LT.", () => {
      fresh.forEach(([code, name, type]) => Store.insert("accounts", { id: "acc_" + code, code, name, type, is_header: 0, is_active: 1 }));
      Acc.audit("create", "accounts", "COA_LT", fresh.length + " accounts");
      UI.toast("ນຳເຂົ້າ " + fresh.length + " ບັນຊີແລ້ວ", "ok"); gl();
    });
  }
  // Chart template for a NEW company (js/coa-jewelry.js): preview, then create the company with it.
  // business profiles (js/coa-profiles.js) that fit this company's chart template
  function profileFor() { const t = (Store.get("settings", "company") || {}).coa_template; return t ? Object.keys(window.COA_PROFILES || {}).filter(k => COA_PROFILES[k].base === t) : null; }
  function profileModal() {
    const keys = profileFor() || [], cur = (Store.get("settings", "company") || {}).business_profile;
    if (!keys.length) return UI.toast("ບໍ່ມີ profile ສຳລັບຜັງບັນຊີນີ້", "warn");
    const k = keys[0], P = COA_PROFILES[k];
    UI.modal("⚙ " + P.name, `<p class="hint mb-3">ເພີ່ມບັນຊີ, ປ່ຽນຊື່ບາງບັນຊີ, ເຊື່ອງບັນຊີທີ່ທຸລະກິດນີ້ບໍ່ໃຊ້ (ຍັງນັບໃນລາຍງານ), ແລະ ຈັບຄູ່ໝວດຄ່າໃຊ້ຈ່າຍ / ວິທີຈ່າຍ ຂອງ ST POS. ບໍ່ລຶບຫຍັງ — ກົດຊ້ຳກໍບໍ່ປ່ຽນ.${cur === k ? " <b>ໃຊ້ແລ້ວ</b>" : ""}</p>
      <div class="section-title">ເພີ່ມ ${P.add.length} ບັນຊີ</div><div class="overflow-x-auto"><table class="data"><tbody>${P.add.map(r => `<tr><td style="width:90px"><b>${E(r[0])}</b></td><td>${E(r[1])}</td><td class="hint">${E(r[3])}</td></tr>`).join("")}</tbody></table></div>
      <div class="section-title mt-3">ເຊື່ອງ ${P.hide.length} ບັນຊີ</div><p class="hint">${P.hide.map(c => E(c + " " + ((Acc.acc(c) || {}).name || ""))).join(" · ")}</p>
      <div class="section-title mt-3">ST POS → ບັນຊີ</div><div class="overflow-x-auto"><table class="data"><tbody>${Object.keys(P.pos_exp).map(c => `<tr><td>${E(c)}</td><td>${P.pos_exp[c] === "INV" ? "ສິນຄ້າຄົງເຫຼືອ " + E(P.inventory) : P.pos_exp[c] === "SKIP" ? "ບໍ່ລົງອັດຕະໂນມັດ — ລົງທະບຽນຊັບສິນ" : E(P.pos_exp[c])}</td></tr>`).join("")}${Object.keys(P.pos_methods).map(m => `<tr><td>ຈ່າຍ: ${E(m)}</td><td>${E(P.pos_methods[m])}</td></tr>`).join("")}</tbody></table></div>
      <div class="flex justify-end gap-2 mt-4"><button class="btn btn-ghost" data-x>ປິດ</button>${canAdmin() ? '<button class="btn btn-primary" id="pf-go">ນຳໃຊ້</button>' : ""}</div>`,
      { wide: true, onMount: (bd, close) => {
        bd.querySelector("[data-x]").onclick = close;
        const go = bd.querySelector("#pf-go"); if (go) go.onclick = () => { try { const r = applyCoaProfile(k); Acc.audit("profile", "settings", "company", k); close(); UI.toast("ເພີ່ມ " + r.added + " · ປ່ຽນຊື່ " + r.renamed + " · ເຊື່ອງ " + r.hidden, "ok"); router(); } catch (e) { UI.toast(e.message, "err"); } };
      } });
  }
  function importCoaJewelry() {
    const tpl = window.COA_TEMPLATES.jewelry_lt, groups = [];
    tpl.accounts.forEach(r => { if (groups.indexOf(r[3]) < 0) groups.push(r[3]); });
    UI.modal("💍 " + tpl.name, `<p class="hint mb-3">ຜັງບັນຊີໃໝ່ ${tpl.accounts.length} ບັນຊີ ສຳລັບ<b>ບໍລິສັດໃໝ່</b> (ຖານຂໍ້ມູນແຍກ ບໍ່ປົນກັບບໍລິສັດນີ້). ຜູກ ລູກໜີ້, ເຈົ້າໜີ້, VAT, ສິນຄ້າ, ຕົ້ນທຶນ… ກັບຜັງນີ້ໃຫ້ອັດຕະໂນມັດ.</p>
      ${groups.map(g => `<div class="section-title mt-3">${E(g)}</div><div class="overflow-x-auto"><table class="data"><tbody>${tpl.accounts.filter(r => r[3] === g).map(r => `<tr><td style="width:90px"><b>${E(r[0])}</b></td><td>${E(r[1])}</td><td style="width:90px" class="hint">${E(r[2])}</td></tr>`).join("")}</tbody></table></div>`).join("")}
      <p class="hint mt-3">ຂອງທີ່ລູກຄ້າເອົາມາຈຳນຳ ແລະ ສິນຄ້າຂາຍຝາກ ບໍ່ແມ່ນສິນຄ້າຂອງຮ້ານ — ບໍ່ລົງບັນຊີສິນຄ້າ. ບັນທຶກແຕ່ ເງິນໃຫ້ຈຳນຳ (1271.01) ແລະ ຄ້າງຈ່າຍເຈົ້າຂອງຂາຍຝາກ (448.02).</p>
      <div class="flex justify-end gap-2 mt-4"><button class="btn btn-ghost" data-x>ປິດ</button>${canAdmin() ? '<button class="btn btn-primary" id="cj-new">＋ ສ້າງບໍລິສັດໃໝ່ດ້ວຍຜັງນີ້</button>' : ""}</div>`,
      { wide: true, onMount: (bd, close) => {
        bd.querySelector("[data-x]").onclick = close;
        const nb = bd.querySelector("#cj-new"); if (nb) nb.onclick = () => { close(); newCompanyForm("jewelry_lt"); };
      } });
  }
  function importCoaCSV() { csvImportModal("ນຳເຂົ້າ Chart of Accounts", "code,name,type", cols => { const code = cols[0]; if (Store.where("accounts", a => a.code === code).length) return; Store.insert("accounts", { id: "acc_" + code, code, name: cols[1] || code, type: cols[2] || "Expense", is_header: 0, is_active: 1 }); }, gl); }

  function prepaidControlSheet() {
    const pp = Store.all("prepaids");
    const rows = pp.map(p => `<tr><td>${E(p.name)}</td><td class="num">${M(p.total)}</td><td class="num">${M(p.amortised || 0)}</td><td class="num">${M(Number(p.total) - Number(p.amortised || 0))}</td></tr>`).join("");
    const tot = pp.reduce((s, p) => s + (Number(p.total) - Number(p.amortised || 0)), 0);
    UI.modal("Prepaid Control Sheet (Roll-forward)", `<table class="data"><thead><tr><th>ຊື່</th><th class="num">ລວມ</th><th class="num">ຕັດແລ້ວ</th><th class="num">ຄ້າງ</th></tr></thead><tbody>${rows || '<tr><td colspan=4 class="text-center text-slate-400 py-3">ບໍ່ມີ</td></tr>'}<tr class="font-bold bg-slate-50"><td colspan=3>ຍອດຄ້າງລວມ</td><td class="num">${M(tot)}</td></tr></tbody></table>`, { wide: true });
  }

  function lowStockLotModal() {
    const low = Store.where("items", i => i.type === "stock" && Acc.stockQty(i.id) <= Number(i.reorder_point || 0));
    const lowRows = low.map(i => `<tr><td>${E(i.name)}</td><td class="num">${Acc.stockQty(i.id)}</td><td class="num">${i.reorder_point || 0}</td></tr>`).join("");
    let lotRows = ""; Store.where("items", i => i.type === "stock").forEach(i => { Acc.lotsFor(i.id).forEach(l => { lotRows += `<tr><td>${E(i.name)}</td><td class="num">${l.qty}</td><td class="num">${M(l.cost)}</td></tr>`; }); });
    UI.modal("Low Stock & Lot Register", `<h4 class="font-semibold mb-1">Low Stock</h4><table class="data"><thead><tr><th>ສິນຄ້າ</th><th class="num">ຄົງ</th><th class="num">Reorder</th></tr></thead><tbody>${lowRows || '<tr><td colspan=3 class="text-slate-400 py-2">ບໍ່ມີ</td></tr>'}</tbody></table><h4 class="font-semibold mb-1 mt-4">Lot Register</h4><table class="data"><thead><tr><th>ສິນຄ້າ</th><th class="num">ຈຳນວນ</th><th class="num">ຕົ້ນທຶນ</th></tr></thead><tbody>${lotRows || '<tr><td colspan=3 class="text-slate-400 py-2">ບໍ່ມີ</td></tr>'}</tbody></table>`, { wide: true });
  }


  /* ================= EXTRA FEATURES (batch 18 - final variants) ================= */
  function poSend(id) { Store.update("purchase_orders", id, { status: "sent" }); vendors(); UI.toast("ສົ່ງ PO ໃຫ້ຜູ້ສະໜອງ", "ok"); }
  function poCancel(id) { const po = Store.get("purchase_orders", id); if (po.status === "received") return UI.toast("ຮັບເຂົ້າແລ້ວ ຍົກເລີກບໍ່ໄດ້", "warn"); Store.update("purchase_orders", id, { status: "cancelled" }); vendors(); UI.toast("ຍົກເລີກ PO", "ok"); }
  function poDuplicate(id) { const po = Store.get("purchase_orders", id); const lines = Store.where("po_lines", l => l.po_id === id); const np = Store.insert("purchase_orders", { number: Acc.nextNumber("PO", "purchase_orders", UI.today()), vendor_id: po.vendor_id, date: UI.today(), total: po.total, status: "open", created_at: new Date().toISOString() }); lines.forEach(l => Store.insert("po_lines", { po_id: np.id, item_id: l.item_id, qty: l.qty, price: l.price })); vendors(); UI.toast("ສຳເນົາ PO", "ok"); }
  function voidGRNAction(id) { const po = Store.get("purchase_orders", id); UI.confirmDialog("Void GRN ຂອງ " + po.number + "? (ຄືນ stock + reverse JE)", () => { Acc.voidGRN(id); Store.update("purchase_orders", id, { status: "open" }); vendors(); UI.toast("Void GRN ສຳເລັດ", "ok"); }); }
  function billFromPO(id) { const po = Store.get("purchase_orders", id); const due = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10); const bill = Store.insert("bills", { number: Acc.nextNumber("BILL", "bills", UI.today()), vendor_id: po.vendor_id, date: UI.today(), due_date: due, currency: "LAK", fx_rate: 1, note: "3-Way Match " + po.number, project_id: "", cc_id: "", status: "draft", paid: 0, created_at: new Date().toISOString() }); Store.insert("bill_lines", { bill_id: bill.id, account_id: "1500", description: "ຮັບບິນ clear GR/IR " + po.number, qty: 1, price: po.total, tax_code: "tax_0" }); UI.toast("ສ້າງ Bill ຈາກ PO (clear GR/IR)", "ok"); viewBill(bill.id); }

  function landedCostAllocModal() {
    const pos = Store.where("purchase_orders", p => p.status === "received"); if (!pos.length) return UI.toast("ບໍ່ມີ PO ທີ່ຮັບເຂົ້າ", "warn");
    formModal("Landed Cost Allocation", [{ name: "po_id", label: "PO", type: "select", options: pos.map(p => ({ value: p.id, label: p.number })) }, { name: "amount", label: "ຄ່າ Landed Cost ລວມ", type: "number", col: "col-span-1" }, { name: "method", label: "ວິທີແຈກ", type: "select", options: [{ value: "value", label: "ຕາມມູນຄ່າ" }, { value: "qty", label: "ຕາມຈຳນວນ" }], col: "col-span-1" }], {}, (d, close) => {
      if (d.amount <= 0) return UI.toast("ໃສ່ຈຳນວນ", "warn");
      const lines = Store.where("po_lines", l => l.po_id === d.po_id);
      const base = (d.method === "qty" ? lines.reduce((s, l) => s + l.qty, 0) : lines.reduce((s, l) => s + l.qty * l.price, 0)) || 1;
      let detail = lines.map(l => { const w = (d.method === "qty" ? l.qty : l.qty * l.price) / base; return (Store.get("items", l.item_id) || {}).name + ": " + M(Acc.round(d.amount * w)); }).join(" · ");
      Acc.landedCost({ amount: d.amount, date: UI.today() });
      close(); UI.toast("ແຈກ & Post: " + detail, "ok");
    });
  }

  function allocationWeightModal() {
    const ccs = Store.all("cost_centres"); if (ccs.length < 1) return UI.toast("ສ້າງ Cost Centre ກ່ອນ (ໃນ ງົບປະມານ)", "warn");
    const html = `<div class="mb-2"><label class="field">ຄ່າ Overhead ລວມ</label><input class="input" id="aw-amt" type="number"></div>` + ccs.map(c => `<div class="flex items-center gap-2 mb-1"><span style="width:150px">${E(c.name)}</span><input class="input" data-w="${c.id}" type="number" placeholder="ນ້ຳໜັກ %" style="width:130px"></div>`).join("") + `<div class="flex justify-end mt-3"><button class="btn btn-primary" id="aw-calc">ຄຳນວນ</button></div><div id="aw-res" class="mt-3 text-sm space-y-1"></div>`;
    UI.modal("Allocation Weight (Overhead pool)", html, { onMount: (bd, close) => { bd.querySelector("#aw-calc").onclick = () => { const amt = parseFloat(bd.querySelector("#aw-amt").value) || 0; let tot = 0; const ws = []; bd.querySelectorAll("[data-w]").forEach(el => { const w = parseFloat(el.value) || 0; tot += w; ws.push({ id: el.dataset.w, w }); }); bd.querySelector("#aw-res").innerHTML = ws.map(x => `<div class="flex justify-between"><span>${E((Store.get("cost_centres", x.id) || {}).name)}</span><b>${M(tot ? amt * x.w / tot : 0)}</b></div>`).join(""); }; } });
  }

  function payPeriodModal() {
    const runs = Store.all("payroll"); const cur = UI.today().slice(0, 7); const hasCur = runs.some(r => r.period === cur && r.status !== "void");
    const body = runs.map(r => `<tr><td>${E(r.period)}</td><td>${r.status === "void" ? '<span class="badge gray">Void</span>' : '<span class="badge green">Closed</span>'}</td></tr>`).join("");
    UI.modal("Pay Period", `<div class="mb-3">ງວດປັດຈຸບັນ <b>${cur}</b>: ${hasCur ? '<span class="badge green">Closed (ຄິດແລ້ວ)</span>' : '<span class="badge amber">Open</span>'}</div><table class="data"><thead><tr><th>ງວດ</th><th>ສະຖານະ</th></tr></thead><tbody>${body || '<tr><td colspan=2 class="text-slate-400 py-2">ຍັງບໍ່ມີ</td></tr>'}</tbody></table><p class="hint mt-2">ງວດຈະ Closed ອັດຕະໂນມັດເມື່ອ Post payroll</p>`);
  }


  /* ================= Job costing + Retention + BOM + Tax ================= */
  function jobCostingModal() {
    const projs = Store.all("projects"); if (!projs.length) return UI.toast("ຍັງບໍ່ມີໂຄງການ (ສ້າງໃນ ງົບປະມານ)", "warn");
    const body = projs.map(p => { const r = Acc.projectPL(p.id); const budget = Number(p.budget) || 0; const pctCost = budget ? Math.round(r.cost / budget * 100) : 0; const margin = r.revenue ? Math.round(r.profit / r.revenue * 100) : 0; return `<tr><td>${E(p.name)}</td><td class="num">${M(budget)}</td><td class="num">${M(r.revenue)}</td><td class="num">${M(r.cost)}</td><td class="num">${M(r.profit)}</td><td class="num">${margin}%</td><td class="num">${pctCost}%</td></tr>`; }).join("");
    UI.modal("Job Costing (ຕົ້ນທຶນໂຄງການ)", `<table class="data"><thead><tr><th>ໂຄງການ</th><th class="num">ສັນຍາ/ງົບ</th><th class="num">ບິນແລ້ວ</th><th class="num">ຕົ້ນທຶນ</th><th class="num">ກຳໄລ</th><th class="num">Margin</th><th class="num">%ຕົ້ນທຶນ</th></tr></thead><tbody>${body}</tbody></table><p class="hint mt-2">ຕິດ tag ໂຄງການໃສ່ Invoice/Bill ເພື່ອໃຫ້ນັບເຂົ້າ</p>`, { wide: true });
  }
  function retentionModal() {
    const bal = Acc.accountBalance("1250"), banks = Store.all("bank_accounts"), projs = Store.all("projects");
    UI.modal("ເງິນຄ້ຳປະກັນ (Retention Receivable)", `<div class="mb-3 text-sm">${plRow("Retention ຄ້າງຮັບ (1250)", bal, true)}</div><button class="btn btn-primary btn-sm" id="rt-recv">ຮັບເງິນຄ້ຳປະກັນ</button>`,
      { onMount: (bd, close) => { bd.querySelector("#rt-recv").onclick = () => formModal("ຮັບເງິນຄ້ຳປະກັນ", [{ name: "project_id", label: "ໂຄງການ", type: "select", options: [{ value: "", label: "—" }].concat(projs.map(p => ({ value: p.id, label: p.name }))) }, { name: "bank_id", label: "ບັນຊີ", type: "select", options: banks.map(b => ({ value: b.id, label: b.name })) }, { name: "amount", label: "ຈຳນວນ", type: "number" }], {}, (d, c2) => { if (d.amount <= 0) return UI.toast("ໃສ່ຈຳນວນ", "warn"); Acc.releaseRetention({ project_id: d.project_id, bank_id: d.bank_id, amount: d.amount, date: UI.today() }); c2(); close(); UI.toast("ຮັບເງິນຄ້ຳປະກັນສຳເລັດ", "ok"); }); } });
  }

  function bomModal() {
    const boms = Store.all("boms");
    const body = boms.map(b => { const it = Store.get("items", b.item_id) || {}; const n = Store.where("bom_lines", l => l.bom_id === b.id).length; return `<tr><td>${E(it.name)}</td><td class="num">${n}</td><td class="num">${M(Acc.computeBomCost(b.id))}</td><td><button class="btn btn-ghost btn-sm" data-ed="${b.id}">ອົງປະກອບ</button><button class="btn btn-ghost btn-sm" data-bd="${b.id}">ຜະລິດ</button></td></tr>`; }).join("");
    UI.modal("BOM / ສູດ (Recipe)", `<button class="btn btn-ghost btn-sm mb-3" id="bom-imp">Import BOM</button> <button class="btn btn-primary btn-sm mb-3" id="bom-add">+ ສ້າງ BOM</button><table class="data"><thead><tr><th>ສິນຄ້າສຳເລັດຮູບ</th><th class="num">ອົງປະກອບ</th><th class="num">ຕົ້ນທຶນ</th><th></th></tr></thead><tbody>${body || '<tr><td colspan=4 class="text-center text-slate-400 py-3">ຍັງບໍ່ມີ</td></tr>'}</tbody></table>`,
      { wide: true, onMount: (bd, close) => {
        bd.querySelector("#bom-imp").onclick = () => { close(); importBOMX(); };
        bd.querySelector("#bom-add").onclick = () => { const items = Store.all("items"); if (!items.length) return UI.toast("ເພີ່ມສິນຄ້າກ່ອນ", "warn"); formModal("ສ້າງ BOM", [{ name: "item_id", label: "ສິນຄ້າສຳເລັດຮູບ", type: "select", options: items.map(i => ({ value: i.id, label: i.name })) }], {}, (d, c2) => { const b = Store.insert("boms", { item_id: d.item_id, created_at: new Date().toISOString() }); c2(); close(); bomLinesModal(b.id); }); };
        bd.querySelectorAll("[data-ed]").forEach(x => x.onclick = () => { close(); bomLinesModal(x.dataset.ed); });
        bd.querySelectorAll("[data-bd]").forEach(x => x.onclick = () => { const id = x.dataset.bd; formModal("ຜະລິດ (Build)", [{ name: "qty", label: "ຈຳນວນທີ່ຜະລິດ", type: "number" }], { qty: 1 }, (d, c2) => { if (d.qty <= 0) return UI.toast("ໃສ່ຈຳນວນ", "warn"); try { const cost = Acc.buildProduct(id, d.qty); c2(); close(); UI.toast("ຜະລິດສຳເລັດ ຕົ້ນທຶນ " + M(cost), "ok"); if (typeof inventory === "function") inventory(); } catch (e) { UI.toast(e.message, "err"); } }); });
      }});
  }
  function bomLinesModal(bomId) {
    const bom = Store.get("boms", bomId); const it = Store.get("items", bom.item_id) || {}; const lines = Store.where("bom_lines", l => l.bom_id === bomId); const items = Store.all("items");
    const body = lines.map(l => { const ci = Store.get("items", l.item_id) || {}; return `<tr><td>${E(ci.name)}</td><td class="num">${l.qty}</td><td><button class="text-red-500" data-del="${l.id}">✕</button></td></tr>`; }).join("");
    UI.modal("ອົງປະກອບຂອງ " + it.name, `<div class="flex gap-2 mb-3"><select class="input" id="bl-item">${items.map(i => `<option value="${i.id}">${E(i.name)}</option>`).join("")}</select><input class="input" id="bl-qty" type="number" value="1" style="width:120px"><button class="btn btn-primary" id="bl-add">ເພີ່ມ</button></div><table class="data"><thead><tr><th>ອົງປະກອບ</th><th class="num">ຈຳນວນ</th><th></th></tr></thead><tbody>${body || '<tr><td colspan=3 class="text-slate-400 py-2">ຍັງບໍ່ມີ</td></tr>'}</tbody></table><p class="hint mt-2">ຕົ້ນທຶນສູດ: ${M(Acc.computeBomCost(bomId))}</p>`,
      { wide: true, onMount: (bd, close) => {
        bd.querySelector("#bl-add").onclick = () => { const iid = bd.querySelector("#bl-item").value; const q = parseFloat(bd.querySelector("#bl-qty").value) || 0; if (q <= 0) return; Store.insert("bom_lines", { bom_id: bomId, item_id: iid, qty: q }); close(); bomLinesModal(bomId); };
        bd.querySelectorAll("[data-del]").forEach(b => b.onclick = () => { Store.remove("bom_lines", b.dataset.del); close(); bomLinesModal(bomId); });
      }});
  }
  function recipeCostReport() {
    const boms = Store.all("boms"); const body = boms.map(b => { const it = Store.get("items", b.item_id) || {}; const cost = Acc.computeBomCost(b.id); const sp = Number(it.sell_price) || 0; const m = sp ? Math.round((sp - cost) / sp * 100) : 0; return `<tr><td>${E(it.name)}</td><td class="num">${M(cost)}</td><td class="num">${M(sp)}</td><td class="num">${M(sp - cost)}</td><td class="num">${m}%</td></tr>`; }).join("");
    UI.modal("ຕົ້ນທຶນສູດ (Recipe Cost)", `<table class="data"><thead><tr><th>ເມນູ/ສິນຄ້າ</th><th class="num">ຕົ້ນທຶນ</th><th class="num">ລາຄາຂາຍ</th><th class="num">ກຳໄລ</th><th class="num">Margin</th></tr></thead><tbody>${body || '<tr><td colspan=5 class="text-center text-slate-400 py-3">ຍັງບໍ່ມີ BOM</td></tr>'}</tbody></table>`, { wide: true });
  }

  function profitShareModal() {
    const i = Acc.profitShareInfo();
    const hist = i.log.length ? '<div class="hint mt-2">' + i.log.slice(-5).map(x => E(x.date) + " · ແບ່ງ " + M(x.net) + " (ນາຍທຶນ " + M(x.inv) + " / ຜູ້ບໍລິຫານ " + M(x.op) + (x.reserve ? " / ສຳຮອງ " + M(x.reserve) : "") + ")").join("<br>") + "</div>" : "";
    UI.modal("💰 ແບ່ງກຳໄລ ນາຍທຶນ / ຜູ້ບໍລິຫານ", `<form data-form>
      <div class="hint mb-3">ກຳໄລສຸດທິສະສົມ <b>${M(i.net)}</b> − ແບ່ງແລ້ວ <b>${M(i.allocated)}</b> = ແບ່ງໄດ້ <b>${M(i.available)}</b><br>ຂາດທຶນເດືອນກ່ອນຖືກຫັກອອກເອງ (ຍົກໄປເດືອນໜ້າ).</div>
      <div class="grid grid-cols-2 gap-3"><div><label class="field">ນາຍທຶນ %</label><input class="input" name="inv" type="number" value="50" min="0" max="100"></div>
      <div><label class="field">ກັນສຳຮອງ % (ກ່ອນແບ່ງ)</label><input class="input" name="res" type="number" value="0" min="0" max="99"></div>
      <div class="col-span-2"><div id="ps-prev" class="p-3 bg-slate-50 rounded"></div></div></div>${hist}
      <div class="flex justify-end gap-2 mt-4"><button type="button" class="btn btn-ghost" data-cancel>ຍົກເລີກ</button><button class="btn btn-primary">ບັນທຶກການແບ່ງ</button></div></form>`,
      { onMount: (bd, close) => {
        const f = bd.querySelector("[data-form]"), prev = () => { const p = Number(f.inv.value) || 0, r = Number(f.res.value) || 0, a = Math.max(i.available, 0), res = a * r / 100, pool = a - res, inv = pool * p / 100;
          bd.querySelector("#ps-prev").innerHTML = "ນາຍທຶນ <b>" + M(Math.round(inv)) + "</b> · ຜູ້ບໍລິຫານ <b>" + M(Math.round(pool - inv)) + "</b> · ສຳຮອງ <b>" + M(Math.round(res)) + "</b>"; };
        f.oninput = prev; prev();
        bd.querySelector("[data-cancel]").onclick = close;
        f.onsubmit = e => { e.preventDefault(); try { const r = Acc.profitShare({ invPct: f.inv.value, reservePct: f.res.value, date: UI.today() }); close(); UI.toast("ແບ່ງກຳໄລແລ້ວ — ນາຍທຶນ " + M(r.inv) + " / ຜູ້ບໍລິຫານ " + M(r.op), "ok"); } catch (x) { UI.toast(x.message, "err"); } };
      } });
  }
  function profitTaxModal() {
    const ni = Acc.plData().net;
    formModal("ຕັ້ງສຳຮອງອາກອນກຳໄລ (ກຳໄລສຸດທິ " + M(ni) + ")", [{ name: "rate", label: "ອັດຕາ % (ລາວ ປົກກະຕິ 20%)", type: "number" }], { rate: 20 }, (d, close) => { try { const t = Acc.profitTaxProvision(d.rate, UI.today()); close(); UI.toast("ຕັ້ງອາກອນກຳໄລ " + M(t), "ok"); if (typeof gl === "function") gl(); } catch (e) { UI.toast(e.message, "err"); } });
  }
  function whtEntryModal() {
    const vends = Store.all("vendors"); if (!vends.length) return UI.toast("ເພີ່ມຜູ້ສະໜອງກ່ອນ", "warn");
    formModal("ຫັກ WHT (ອາກອນຫັກທີ່ແຫຼ່ງ)", [{ name: "bill_id", label: "ຫັກຈາກ Bill (ແນະນຳ — ໃຫ້ຍອດເຈົ້າໜີ້ຕໍ່ Bill ຖືກ)", type: "select", options: [{ value: "", label: "— ບໍ່ຜູກ Bill —" }].concat(Store.where("bills", b => b.status === "posted" || b.status === "partial").map(b => ({ value: b.id, label: b.number + " · " + ((Store.get("vendors", b.vendor_id) || {}).name || "") + " · ຄ້າງ " + M(Number(b.total) - Number(b.paid || 0)) }))) }, { name: "vendor_id", label: "ຜູ້ສະໜອງ (ຖ້າບໍ່ຜູກ Bill)", type: "select", options: vends.map(v => ({ value: v.id, label: v.name })) }, { name: "base", label: "ຍອດຖານ", type: "number", col: "col-span-1" }, { name: "rate", label: "ອັດຕາ %", type: "number", col: "col-span-1" }], { rate: 10 }, (d, close) => { if (d.base <= 0) return UI.toast("ໃສ່ຍອດ", "warn"); let tax; try { tax = Acc.whtEntry({ vendor_id: d.vendor_id, bill_id: d.bill_id || "", base: d.base, rate: d.rate, date: UI.today() }); } catch (e) { return UI.toast(e.message, "err"); } const vid = d.bill_id ? (Store.get("bills", d.bill_id) || {}).vendor_id : d.vendor_id; close(); UI.toast("ຫັກ WHT " + M(tax), "ok"); whtCertPrint(vid, d.base, d.rate, tax); bills(); });
  }
  function whtCertPrint(vid, base, rate, tax) {
    const v = Store.get("vendors", vid) || {}, comp = activeCompany();
    printHTML("WHT Certificate", `<h2>${E(comp.name || "")}</h2><h3>ໃບຢັ້ງຢືນການຫັກອາກອນທີ່ແຫຼ່ງ (WHT)</h3><p>ຜູ້ຖືກຫັກ: ${E(v.name)} · TIN ${E(v.tin || "-")}<br>ວັນທີ: ${UI.fmtDate(UI.today())}</p><table><tr><th>ຍອດຖານ</th><th>ອັດຕາ</th><th>ອາກອນຫັກ</th></tr><tr><td class="r">${M(base)}</td><td class="r">${rate}%</td><td class="r">${M(tax)}</td></tr></table><br><br><p>ລາຍເຊັນຜູ້ຫັກ ...........................</p>`);
  }


  /* ================= Quick-action map (data-tool buttons) ================= */
  const TOOLS = {
    procure: () => (location.hash = "#/procure"), newpr: () => ProcureUI.newCase(),
    requests: () => (location.hash = "#/requests"), newreq: () => FlowsUI.newRequest(), newclr: () => FlowsUI.newRequest("CLR"), matrix: () => FlowsUI.matrixModal(), payroll: () => (location.hash = "#/payroll"), invoices: () => (location.hash = "#/invoices"),
    autopost: () => autopostModal(), guardlog: () => guardLogModal(), anomaly: () => anomalyModal(), recon: () => bankReconModal(),
    invoice: () => newInvoice(), quick: () => quickRecordModal(), qexp: () => quickExpenseModal(),
    gate: () => (location.hash = "#/gate"), reports: () => (location.hash = "#/reports"), inventory: () => (location.hash = "#/inventory"),
    banking: () => (location.hash = "#/banking"), bills: () => (location.hash = "#/bills"), assets: () => (location.hash = "#/assets"),
    bom: () => bomModal(), recipe: () => recipeCostReport(),
    jobcost: () => jobCostingModal(), retention: () => retentionModal(), projects: () => projectModal(), pr: () => (location.hash = "#/procure"),
    abc: () => stockAgingModal(), location: () => locationModal(), serial: () => serialModal(),
    landed: () => landedCostAllocModal(), fx: () => fxRateModal(), fxadj: () => fxAdjustModal(),
    recinv: () => recurringInvoiceModal(), deferred: () => deferredModal(), quote: () => quotesModal(), so: () => salesOrderModal(), deliv: () => deliveryModal(), cn: () => creditNoteModal()
  };

  /* ================= Posting Rules + Excel import ================= */
  const POSTING_META = { AR:["ລູກໜີ້ (AR) — ຕອນຂາຍ","Dr"], REV:["ລາຍຮັບຂາຍ","Cr"], VAT_OUT:["VAT ຂາຍ (Output)","Cr"], VAT_IN:["VAT ຊື້ (Input)","Dr"], INV:["ສິນຄ້າຄົງເຫຼືອ","Dr/Cr"], COGS:["ຕົ້ນທຶນຂາຍ (COGS)","Dr"], AP:["ເຈົ້າໜີ້ (AP) — ຕອນຊື້","Cr"], GRIR:["GR/IR (ຮັບຍັງບໍ່ Bill)","Cr"], RETENTION:["ເງິນຄ້ຳປະກັນຮັບ","Dr"], WHT:["WHT ຄ້າງຍືນ","Cr"], PIT:["PIT ຄ້າງຈ່າຍ","Cr"], LSSO_PAY:["LSSO ຄ້າງຈ່າຍ","Cr"], SALARY:["ຄ່າເງິນເດືອນ","Dr"], LSSO_EXP:["LSSO ນາຍຈ້າງ","Dr"], DEPR:["ຄ່າເສື່ອມລາຄາ","Dr"], ACC_DEPR:["ຄ່າເສື່ອມສະສົມ","Cr"], PREPAID:["ຄ່າໃຊ້ຈ່າຍລ່ວງໜ້າ","Dr"], DEFERRED:["ຮັບລ່ວງໜ້າ","Cr"], BADDEBT:["ໜີ້ສູນ","Dr"], FX:["ກຳໄລ/ຂາດທຶນ FX","Dr/Cr"], PTAX_EXP:["ຄ່າອາກອນກຳໄລ","Dr"], PTAX_PAY:["ອາກອນກຳໄລຄ້າງ","Cr"], RETAINED:["ກຳໄລສະສົມ","Cr"], OTHER_INC:["ລາຍຮັບອື່ນ","Cr"], GEN_EXP:["ຄ່າໃຊ້ຈ່າຍທົ່ວໄປ","Dr"], OBE:["ຍອດຍົກມາ (OBE)","Cr"] };
  function savePosting(nm) { if (Store.get("settings", "posting")) Store.update("settings", "posting", nm); else Store.insert("settings", Object.assign({ id: "posting" }, nm)); PostMon.logRules(nm); }
  function autoDetectPosting() {
    const accts = Store.where("accounts", a => a.is_active !== 0 && !a.is_header);
    const find = (kws, type) => { const a = accts.find(x => kws.some(k => (String(x.name || "").toLowerCase().indexOf(k) !== -1) || String(x.code || "") === k) && (!type || x.type === type)); return a ? a.code : null; };
    const map = Object.assign({}, Acc.POSTING_DEFAULTS);
    const rules = { AR:[["ລູກໜີ້","receivable","1200"],"Asset"], REV:[["ລາຍຮັບ","sales","revenue","4100"],"Revenue"], VAT_OUT:[["output","2200"],"Liability"], VAT_IN:[["input","1400"],"Asset"], INV:[["ສິນຄ້າ","inventory","stock","1300"],"Asset"], COGS:[["ຕົ້ນທຶນ","cogs","5100"],"Expense"], AP:[["ເຈົ້າໜີ້","payable","2100"],"Liability"], GRIR:[["gr/ir","1500"],null], DEPR:[["ຄ່າເສື່ອມ","deprec","5400"],"Expense"], ACC_DEPR:[["ເສື່ອມສະສົມ","accum","1750"],null], SALARY:[["ເງິນເດືອນ","salary","5300"],"Expense"], PIT:[["pit","2300"],"Liability"], LSSO_PAY:[["lsso","2350"],"Liability"], BADDEBT:[["ໜີ້ສູນ","bad","5500"],"Expense"], RETAINED:[["ກຳໄລສະສົມ","retained","3200"],"Equity"], OBE:[["opening","ຍົກມາ","3900"],"Equity"], PREPAID:[["ລ່ວງໜ້າ","prepaid","1600"],"Asset"], DEFERRED:[["ຮັບລ່ວງໜ້າ","deferred","2500"],"Liability"], GEN_EXP:[["ທົ່ວໄປ","5200"],"Expense"] };
    Object.keys(rules).forEach(r => { const c = find(rules[r][0], rules[r][1]); if (c) map[r] = c; });
    return map;
  }
  function exportPostingExcel() {
    const map = Object.assign({}, Acc.POSTING_DEFAULTS, Store.get("settings", "posting") || {});
    const split = Store.get("settings", "posting_split") || {};
    const nmeta = (typeof POSTING_META !== "undefined") ? POSTING_META : {};
    const anm = c => (Store.where("accounts", x => x.code === c)[0] || {}).name || "";
    const q = v => '"' + String(v == null ? "" : v).replace(/"/g, "") + '"';
    let csv = "transaction,side,role,logic,account_code,account_name\n";
    POSTING_TX2.forEach(tx => {
      ["Dr", "Cr"].forEach(side => {
        const roles = side === "Dr" ? tx.dr : tx.cr;
        roles.forEach((r, i) => {
          const code = map[r];
          csv += [q(tx.label), side, r, q((nmeta[r] || [r])[0]), code, q(anm(code))].join(",") + "\n";
          if (i === 0) { const key = code + "|" + side; (split[key] || []).forEach(c => { const cc = c.code || c; csv += [q(tx.label), side, "SPLIT", q("ແບ່ງເພີ່ມ"), cc, q(anm(cc))].join(",") + "\n"; }); }
        });
      });
    });
    downloadCSV("posting_rules.csv", csv);
    UI.toast("ດາວໂຫລດ posting_rules.csv", "ok");
  }
  function importPostingExcel(reopen) {
    const rows = [];
    csvImportModal("ນຳເຂົ້າ Posting Rules", "transaction,side,role,logic,account_code,account_name", cols => {
      const tr = String(cols[0] || "").trim(), side = String(cols[1] || "").trim(), role = String(cols[2] || "").trim(), code = String(cols[4] || "").trim();
      if (!side || !code || role.toLowerCase() === "role" || side.toLowerCase() === "side") return;
      rows.push({ tr, side, role, code });
    }, () => {
      const map = Object.assign({}, Acc.POSTING_DEFAULTS, Store.get("settings", "posting") || {});
      rows.forEach(x => { if (Acc.POSTING_DEFAULTS[x.role] !== undefined) map[x.role] = x.code; });
      const byLabel = {}; POSTING_TX2.forEach(t => byLabel[t.label] = t);
      const groups = {}; rows.forEach(x => { const k = x.tr + "||" + x.side; (groups[k] = groups[k] || []).push(x); });
      const split = {};
      Object.keys(groups).forEach(k => {
        const idx = k.lastIndexOf("||"); const label = k.slice(0, idx), side = k.slice(idx + 2);
        const tx = byLabel[label]; if (!tx) return; const roles = side === "Dr" ? tx.dr : tx.cr; if (!roles.length) return;
        const primary = map[roles[0]]; if (!primary) return;
        const adds = groups[k].filter(x => Acc.POSTING_DEFAULTS[x.role] === undefined && x.code).map(x => ({ code: x.code }));
        if (adds.length) split[primary + "|" + side] = adds;
      });
      savePosting(map); saveSplit(split);
      if (reopen) reopen();
    });
  }

  const POSTING_TX2 = [
    { label: "ຂາຍ / Invoice", dr: ["AR"], cr: ["REV", "VAT_OUT"], note: "+ ຕົ້ນທຶນຂາຍ: ຕັ້ງທີ່ລາຍການ ‘ຕົ້ນທຶນຂາຍ’" },
    { label: "ຕົ້ນທຶນຂາຍ (COGS)", dr: ["COGS"], cr: ["INV"] },
    { label: "ຮັບສິນຄ້າ (GRN)", dr: ["INV"], cr: ["GRIR"] },
    { label: "ຮັບ Bill / ຄ່າໃຊ້ຈ່າຍ", dr: ["GEN_EXP", "VAT_IN"], cr: ["AP"] },
    { label: "ຄ່າເສື່ອມລາຄາ", dr: ["DEPR"], cr: ["ACC_DEPR"] },
    { label: "ໜີ້ສູນ (Bad Debt)", dr: ["BADDEBT"], cr: ["AR"] },
    { label: "ເງິນຄ້ຳປະກັນ (Retention)", dr: ["RETENTION"], cr: ["AR"] },
    { label: "WHT (ຫັກທີ່ແຫຼ່ງ)", dr: ["AP"], cr: ["WHT"] },
    { label: "ເງິນເດືອນ (Payroll)", dr: ["SALARY", "LSSO_EXP"], cr: ["PIT", "LSSO_PAY"], note: "+ ຈ່າຍສຸດທິ: Cr ທະນາຄານ/ເງິນສົດ" },
    { label: "Prepaid — ຕັດງວດ", dr: ["GEN_EXP"], cr: ["PREPAID"] },
    { label: "Deferred — ຮັບຮອງລາຍຮັບ", dr: ["DEFERRED"], cr: ["REV"] },
    { label: "ຂາຍຊັບ — ກຳໄລ", dr: [], cr: ["OTHER_INC"] },
    { label: "FX Gain / Loss", dr: ["FX"], cr: ["FX"] },
    { label: "ອາກອນກຳໄລ (Profit Tax)", dr: ["PTAX_EXP"], cr: ["PTAX_PAY"] },
    { label: "ປິດປີ → ກຳໄລສະສົມ", dr: ["RETAINED"], cr: ["RETAINED"] },
    { label: "Stock ຍົກມາ (Opening)", dr: ["INV"], cr: ["OBE"] }
  ];
  function saveSplit(clean) { if (Store.get("settings", "posting_split")) Store.remove("settings", "posting_split"); Store.insert("settings", Object.assign({ id: "posting_split" }, clean)); }
  // show the Dr/Cr a posting WOULD create (run on a copy of the data), then post for real on confirm
  function previewPost(title, run, proceed) {
    if (window.Cat && !Cat.sees()) return proceed(); // staff do not see debits and credits
    const sim = PostMon.simulate(run);
    const plain = sim.entries.map(j => j.lines.map(l => { const a = Acc.acc(l.account) || {}, nm = String(l.name || a.name || l.account).replace(l.account + " ", ""), v = M(l.debit || l.credit), dr = !!l.debit;
      const up = (dr && (a.type === "Asset" || a.type === "Expense")) || (!dr && (a.type === "Liability" || a.type === "Equity" || a.type === "Revenue"));
      return `<li>${E(nm)} <b>${up ? "ເພີ່ມ" : "ຫຼຸດ"} ${v}</b></li>`; }).join("")).join("");
    const rows = (plain ? `<div class="mb-3 p-3 rounded-lg" style="background:#f2f9f8"><div class="font-semibold mb-1">ສິ່ງທີ່ຈະເກີດຂຶ້ນ:</div><ul class="text-sm" style="list-style:disc;padding-left:18px">${plain}</ul></div>` : "") + sim.entries.map(j => `<div class="mb-3"><div class="hint mb-1">${E(j.memo)} · Dr = ດ້ານໜີ້, Cr = ດ້ານມີ (ຕ້ອງເທົ່າກັນ)</div><table class="data"><thead><tr><th>ບັນຊີ</th><th class="num">Dr</th><th class="num">Cr</th></tr></thead><tbody>${j.lines.map(l => `<tr><td>${E(l.account + " " + String(l.name || "").replace(l.account + " ", ""))}</td><td class="num">${l.debit ? M(l.debit) : ""}</td><td class="num">${l.credit ? M(l.credit) : ""}</td></tr>`).join("")}</tbody></table></div>`).join("");
    UI.modal("ເບິ່ງ Journal ກ່ອນລົງບັນຊີ · " + title, `${sim.ok ? "" : `<p class="mb-3" style="color:#b91c1c">⚠ ລົງບັນຊີບໍ່ໄດ້: ${E(sim.error)}</p>`}${rows || (sim.ok ? '<p class="hint">ບໍ່ມີ Journal</p>' : "")}
      <div class="flex justify-end gap-2 mt-3"><button class="btn btn-ghost" data-c>ປິດ</button>${sim.ok ? '<button class="btn btn-primary" id="pp-go">ລົງບັນຊີ</button>' : ""}</div>`, { wide: true });
    const go = document.getElementById("pp-go"); if (go) go.onclick = () => { document.querySelectorAll("[data-c]").forEach(b => b.click()); proceed(); };
  }
  function jePrint(id) {
    const je = Store.get("journal_entries", id); if (!je) return;
    const rows = Store.where("journal_lines", l => l.je_id === id).map(l => [E(l.account + " " + String(l.account_name || "").replace(l.account + " ", "")), l.debit ? M(l.debit) : "", l.credit ? M(l.credit) : ""]);
    proPrint("JE " + je.number, { docTitle: "ໃບສຳຄັນບັນຊີ / JOURNAL VOUCHER", meta: [["ເລກທີ", je.number], ["ວັນທີ", UI.fmtDate(je.date)], ["ແຫຼ່ງ", je.source_type || "-"]], party: { title: "ລາຍລະອຽດ", name: je.memo || "", sub: "ຜູ້ລົງບັນຊີ: " + (je.posted_by || "-") },
      cols: ["ບັນຊີ", "Dr", "Cr"], rows, totals: [["ລວມ", M(je.total_debit), true]], signLabels: ["ຜູ້ກຽມ", "ຜູ້ກວດ / ອະນຸມັດ"] });
  }
  // "ໃບຄ່າເສື່ອມ": every depreciation journal, one click to open / print
  function depreciationDocsModal() {
    const jes = Store.all("journal_entries").filter(j => /^DEPR/.test(j.source_type || "")).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    UI.modal("ໃບຄ່າເສື່ອມລາຄາ", `<div class="tbl-wrap"><table class="data"><thead><tr><th>ເລກທີ</th><th>ວັນທີ</th><th>ລາຍລະອຽດ</th><th class="num">ຍອດ</th><th></th></tr></thead><tbody>${jes.map(j => `<tr><td>${E(j.number)}</td><td>${E(j.date)}</td><td>${E(j.memo)}</td><td class="num">${M(j.total_debit)}</td><td><button class="btn btn-ghost btn-sm" data-pj="${j.id}">ພິມ</button></td></tr>`).join("") || '<tr><td colspan="5" class="text-center text-slate-400 py-4">ຍັງບໍ່ມີ</td></tr>'}</tbody></table></div>`, { wide: true });
    document.querySelectorAll("[data-pj]").forEach(b => b.onclick = () => jePrint(b.dataset.pj));
  }
  function postingMonitorModal() {
    const h = PostMon.health(), src = PostMon.bySource(30), snaps = PostMon.snapshots(), hist = PostMon.ruleHistory(), errs = PostMon.errors();
    const dimName = { branch: "ສາຂາ", project: "ໂຄງການ" }, dimRows = k => PostMon.plBy(k).filter(r => r.value);
    const dimHtml = ["branch", "project"].map(k => { const r = dimRows(k); return r.length ? `<h4 class="font-semibold mb-2 text-sm">ກຳໄລ-ຂາດທຶນ ຕາມ${dimName[k]}</h4><table class="data mb-4"><thead><tr><th>${dimName[k]}</th><th class="num">ລາຍຮັບ</th><th class="num">ຄ່າໃຊ້ຈ່າຍ</th><th class="num">ກຳໄລ</th></tr></thead><tbody>${r.map(x => `<tr><td>${E((k === "project" ? (Store.get("projects", x.value) || {}).name : x.value) || x.value)}</td><td class="num">${M(x.revenue)}</td><td class="num">${M(x.expense)}</td><td class="num">${M(x.profit)}</td></tr>`).join("")}</tbody></table>` : ""; }).join("");
    const ok = (b, t) => `<span class="badge ${b ? "green" : "red"}">${b ? "✓" : "⚠"} ${t}</span>`;
    UI.modal("ຕິດຕາມການລົງບັນຊີ", `<div class="grid sm:grid-cols-2 gap-3 mb-4">
        <div class="card p-4"><div class="hint">Journal ທັງໝົດ</div><div class="text-2xl font-bold">${h.journals}</div>${ok(!h.unbalanced.length, h.unbalanced.length ? "ບໍ່ດຸ່ນ: " + h.unbalanced.join(", ") : "ທຸກ Journal ດຸ່ນ (Dr = Cr)")}</div>
        <div class="card p-4"><div class="hint">ວັນລັອກບັນຊີ</div><div class="text-2xl font-bold">${E(h.lock_date || "—")}</div><div class="hint">ກ່ອນວັນນີ້ ລົງ/ແກ້ບໍ່ໄດ້</div></div></div>
      <h4 class="font-semibold mb-2 text-sm">ບັນຊີຍ່ອຍ ທຽບ ບັນຊີແຍກປະເພດ</h4>
      <table class="data mb-4"><thead><tr><th>ລາຍການ</th><th class="num">ບັນຊີຍ່ອຍ</th><th class="num">ບັນຊີແຍກປະເພດ</th><th class="num">ຕ່າງ</th></tr></thead><tbody>${h.subledgers.map(s => `<tr><td>${E(s.name)}</td><td class="num">${M(s.subledger)}</td><td class="num">${M(s.gl)}</td><td class="num" style="color:${s.ok ? "#15803d" : "#b91c1c"}">${s.ok ? "✓" : M(s.diff)}</td></tr>`).join("")}</tbody></table>
      <h4 class="font-semibold mb-2 text-sm">ຄິວທີ່ຕ້ອງຈັດການ</h4>
      <div class="flex gap-2 mb-2"><button class="btn btn-ghost btn-sm" id="pm-retry-pos">ລອງດຶງ POS ອີກ</button><button class="btn btn-ghost btn-sm" id="pm-retry-api">ລອງດຶງ API ອີກ</button></div>
      ${errs.length ? `<table class="data mb-2"><tbody>${errs.slice(0, 8).map(x => `<tr><td>${E(x.ts.slice(5, 16).replace("T", " "))}</td><td>${E(x.by)}</td><td>${E(x.fn)}</td><td>${E(x.msg)}</td></tr>`).join("")}</tbody></table><button class="btn btn-ghost btn-sm mb-3" id="pm-clear">ລ້າງຄິວຂໍ້ຜິດພາດ (${errs.length})</button>` : '<p class="hint mb-2">ບໍ່ມີ Post ທີ່ລົ້ມເຫຼວ</p>'}
      <p class="text-sm mb-4">POS ຕິດຂັດ <b>${h.inbox.pos_blocked}</b> · POS ລໍກວດ <b>${h.inbox.pos_held}</b> · API ຕິດຂັດ <b>${h.inbox.api_blocked}</b> <span class="hint">(ແກ້ໃນໜ້າ "ຮັບຈາກ POS" / Settings › API)</span></p>
      ${dimHtml}
      <h4 class="font-semibold mb-2 text-sm">Journal ແຍກຕາມໂມດູນ (30 ວັນ)</h4>
      <table class="data mb-4"><tbody>${src.map(s => `<tr><td>${E(s.source)}</td><td class="num">${s.count}</td><td class="num">${M(s.total)}</td></tr>`).join("") || '<tr><td class="hint">ຍັງບໍ່ມີ</td></tr>'}</tbody></table>
      <h4 class="font-semibold mb-2 text-sm">ປິດງວດ (ເກັບ Trial Balance ກ່ອນ ແລ້ວລັອກ)</h4>
      <div class="flex gap-2 mb-2"><input class="input" type="date" id="pm-date"><button class="btn btn-primary btn-sm" id="pm-close">ປິດງວດ</button></div>
      ${snaps.length ? `<table class="data mb-4"><tbody>${snaps.map(s => `<tr><td>${E(s.date)}</td><td class="num">Dr ${M(s.dr)}</td><td>${E(s.by)} · ${E((s.taken_at || "").slice(0, 16).replace("T", " "))}</td></tr>`).join("")}</tbody></table>` : '<p class="hint mb-4">ຍັງບໍ່ເຄີຍປິດງວດ</p>'}
      <h4 class="font-semibold mb-2 text-sm">ປະຫວັດການປ່ຽນກົດລົງບັນຊີ (${hist.length})</h4>
      <p class="hint">${hist.length ? hist.slice(0, 5).map((x, i) => E(x.ts.slice(0, 16).replace("T", " ")) + " · " + E(x.by) + (x.note ? " · " + E(x.note) : "") + ` <button class="btn btn-ghost btn-sm" data-rv="${i}">ກູ້ຄືນ</button>`).join("<br>") : "ຍັງບໍ່ມີການປ່ຽນ (ໃຊ້ກົດເລີ່ມຕົ້ນ)"}</p>`, { wide: true });
    const rp = document.getElementById("pm-retry-pos"); if (rp) rp.onclick = async () => { try { const r = await Posin.sync({ role: currentRole() }); UI.toast("POS: ລົງ " + r.posted + " · ຕິດ " + r.blocked, r.blocked ? "warn" : "ok"); postingMonitorModal(); } catch (e) { UI.toast(e.message, "err"); } };
    const ra = document.getElementById("pm-retry-api"); if (ra) ra.onclick = async () => { try { const r = await ExtIn.pull(); UI.toast("API: ລົງ " + r.posted + " · ຕິດ " + r.blocked, r.blocked ? "warn" : "ok"); postingMonitorModal(); } catch (e) { UI.toast(e.message, "err"); } };
    const pc = document.getElementById("pm-clear"); if (pc) pc.onclick = () => { PostMon.clearErrors(); postingMonitorModal(); };
    document.querySelectorAll("[data-rv]").forEach(b => b.onclick = () => UI.confirmDialog("ກູ້ຄືນກົດລົງບັນຊີເວີຊັນນີ້? (Journal ເກົ່າບໍ່ປ່ຽນ)", () => { try { PostMon.restoreRules(Number(b.dataset.rv)); UI.toast("ກູ້ຄືນແລ້ວ", "ok"); postingMonitorModal(); } catch (e) { UI.toast(e.message, "err"); } }));
    const cb = document.getElementById("pm-close");
    if (cb) cb.onclick = () => { const d = document.getElementById("pm-date").value; if (!d) return UI.toast("ເລືອກວັນທີ", "warn"); UI.confirmDialog("ປິດງວດ " + d + "? ຈະເກັບ Trial Balance ແລ້ວລັອກ — ກ່ອນວັນນີ້ ລົງ/ແກ້ບໍ່ໄດ້ອີກ", () => { try { PostMon.closePeriod(d); UI.toast("ປິດງວດແລ້ວ", "ok"); postingMonitorModal(); } catch (e) { UI.toast(e.message, "err"); } }); };
  }
  // read-only overview of every posting rule (document → Dr / Cr), item exceptions and splits; printable
  function accountMappingModal() {
    const map = Object.assign({}, Acc.POSTING_DEFAULTS, Store.get("settings", "posting") || {}), meta = (typeof POSTING_META !== "undefined") ? POSTING_META : {};
    const nm = c => c ? c + " " + (((Acc.acc(c) || {}).name) || "?") : "";
    const side = roles => roles.length ? roles.map(r => `${E((meta[r] || [r])[0])}: <b>${E(nm(map[r]))}</b>`).join("<br>") : "—";
    const rows = POSTING_TX2.map(t => `<tr><td>${E(t.label)}${t.note ? `<div class="hint">${E(t.note)}</div>` : ""}</td><td>${side(t.dr)}</td><td>${side(t.cr)}</td></tr>`).join("");
    const ex = Store.all("items").filter(i => (i.income_account && i.income_account !== map.REV) || (i.cogs_account && i.cogs_account !== map.COGS) || (i.inventory_account && i.inventory_account !== map.INV));
    const exRows = ex.map(i => `<tr><td>${E(i.name)}</td><td>${E(nm(i.income_account))}</td><td>${E(nm(i.cogs_account))}</td><td>${E(nm(i.inventory_account))}</td></tr>`).join("");
    const sp = Object.assign({}, Store.get("settings", "posting_split") || {}); delete sp.id;
    const spRows = Object.keys(sp).map(k => { const [code, sd] = k.split("|"); return `<tr><td>${E(nm(code))} (${sd})</td><td>${sp[k].map(c => E(nm(c.code || c))).join(", ")}</td></tr>`; }).join("");
    const html = `<table class="data"><thead><tr><th>ເອກະສານ / ທຸລະກຳ</th><th>Dr</th><th>Cr</th></tr></thead><tbody>${rows}</tbody></table>
      <h4 class="font-semibold mt-4 mb-2 text-sm">ສິນຄ້າທີ່ມີບັນຊີສະເພາະ (ຕ່າງຈາກກົດຫຼັກ) — ${ex.length}</h4>
      ${exRows ? `<table class="data"><thead><tr><th>ສິນຄ້າ</th><th>ລາຍຮັບ</th><th>ຕົ້ນທຶນ</th><th>ສິນຄ້າຄົງເຫຼືອ</th></tr></thead><tbody>${exRows}</tbody></table>` : '<p class="hint">ບໍ່ມີ — ທຸກສິນຄ້າໃຊ້ກົດຫຼັກ (ຕັ້ງໃນຟອມສິນຄ້າ)</p>'}
      ${spRows ? `<h4 class="font-semibold mt-4 mb-2 text-sm">ແຍກບັນຊີ (Split)</h4><table class="data"><tbody>${spRows}</tbody></table>` : ""}
      <p class="hint mt-3">ຄວບຄຸມ: Dr = Cr ບັງຄັບທຸກ Journal · ຫ້າມລົງບັນຊີກ່ອນວັນລັອກ · ແກ້ໄຂ = Reverse ບໍ່ແມ່ນລຶບ · ຜູ້ລົງບັນຊີບັນທຶກທຸກ Journal ແລະ Audit Log</p>`;
    UI.modal("ຕາຕະລາງແມບປິ້ງບັນຊີ", `<div class="mb-3"><button class="btn btn-ghost btn-sm" id="am-print">ພິມ</button></div>${html}`, { wide: true });
    const pb = document.getElementById("am-print"); if (pb) pb.onclick = () => printHTML("Account mapping", `<h2>${E((Store.get("settings", "company") || {}).name || "")}</h2><h3>ຕາຕະລາງແມບປິ້ງບັນຊີ</h3>${html}`);
  }
  function postingRulesModal() {
    const accts = Store.where("accounts", a => a.is_active !== 0 && !a.is_header);
    const map = Object.assign({}, Acc.POSTING_DEFAULTS, Store.get("settings", "posting") || {});
    const meta = (typeof POSTING_META !== "undefined") ? POSTING_META : {};
    const splitMap = JSON.parse(JSON.stringify(Store.get("settings", "posting_split") || {})); delete splitMap.id;
    const optHtml = code => accts.map(a => `<option value="${a.code}" ${a.code === code ? "selected" : ""}>${E(a.code + " " + a.name)}</option>`).join("");
    const primaryOf = (tx, side) => { const rs = side === "Dr" ? tx.dr : tx.cr; return rs.length ? map[rs[0]] : null; };
    const roleLine = (r, side) => `<div class="flex items-center gap-2 mb-2"><span class="badge ${side === "Dr" ? "blue" : "green"}">${side}</span><span style="min-width:130px" class="text-sm">${E((meta[r] || [r])[0])}</span><select class="input" data-role="${r}">${optHtml(map[r])}</select></div>`;
    const splitRow = (side, code) => `<div class="flex items-center gap-2 mb-1 split-row" data-side="${side}"><span class="badge ${side === "Dr" ? "blue" : "green"}">${side}</span><span style="min-width:130px" class="text-xs text-slate-400">↳ ແບ່ງເພີ່ມ</span><select class="input split-acc">${optHtml(code)}</select><button type="button" class="btn btn-ghost btn-sm split-del">×</button></div>`;
    let sel = 0;
    function collectSplits(bd) {
      const tx = POSTING_TX2[sel];
      ["Dr", "Cr"].forEach(side => {
        const cont = bd.querySelector("#split-" + side); if (!cont) return;
        const primary = primaryOf(tx, side); if (!primary) return;
        const arr = [];
        cont.querySelectorAll(".split-row").forEach(row => { const code = row.querySelector(".split-acc").value; if (code) arr.push({ code }); });
        const key = primary + "|" + side;
        if (arr.length) splitMap[key] = arr; else delete splitMap[key];
      });
    }
    function sideBlock(tx, side) {
      const roles = side === "Dr" ? tx.dr : tx.cr;
      let h = `<h4 class="font-semibold mb-2 text-sm">ລົງ ${side} (${side === "Dr" ? "ໜີ້" : "ມີ"})</h4>`;
      h += roles.length ? roles.map(r => roleLine(r, side)).join("") : `<div class="hint mb-1">— ບໍ່ມີ</div>`;
      const primary = primaryOf(tx, side);
      if (primary) {
        const rows = (splitMap[primary + "|" + side] || []).map(c => splitRow(side, c.code || c)).join("");
        h += `<div id="split-${side}">${rows}</div><button type="button" class="btn btn-ghost btn-sm mt-1" id="add-${side}">+ ເພີ່ມ ${side}</button>`;
      }
      return h;
    }
    function render(bd) {
      const tx = POSTING_TX2[sel];
      bd.querySelector("#pr-body").innerHTML = `<div class="grid md:grid-cols-2 gap-4"><div>${sideBlock(tx, "Dr")}</div><div>${sideBlock(tx, "Cr")}</div></div>
        ${tx.note ? `<p class="hint mt-2">ໝາຍເຫດ: ${E(tx.note)}</p>` : ""}
        <p class="hint mt-1">ປຸ່ມ <b>+ ເພີ່ມ</b> = ແບ່ງຍອດຝັ່ງນັ້ນ<b>ເທົ່າກັນ</b>ທຸກບັນຊີ (ບັນຊີຫຼັກ + ທີ່ເພີ່ມ).</p>`;
      bd.querySelectorAll("#pr-body select[data-role]").forEach(s2 => s2.onchange = () => { collectSplits(bd); map[s2.dataset.role] = s2.value; render(bd); });
      ["Dr", "Cr"].forEach(side => { const b = bd.querySelector("#add-" + side); if (b) b.onclick = () => { collectSplits(bd); const primary = primaryOf(POSTING_TX2[sel], side); if (!primary) return; const key = primary + "|" + side; (splitMap[key] = splitMap[key] || []).push({ code: accts[0].code }); render(bd); }; });
      bd.querySelectorAll(".split-del").forEach(b => b.onclick = () => { b.closest(".split-row").remove(); collectSplits(bd); render(bd); });
    }
    const txOpts = POSTING_TX2.map((t, i) => `<option value="${i}">${E(t.label)}</option>`).join("");
    UI.modal("ກົດການລົງບັນຊີ (Posting Rules)", `<div class="mb-3"><label class="field">ເລືອກລາຍການ (Transaction)</label><select class="input" id="pr-tx">${txOpts}</select></div>
      <div class="flex flex-wrap gap-2 mb-3"><button class="btn btn-ghost btn-sm" id="pr-auto">🔎 ຕັ້ງອັດຕະໂນມັດ</button><button class="btn btn-ghost btn-sm" id="pr-exp">Export Excel</button><button class="btn btn-ghost btn-sm" id="pr-imp">Import Excel</button></div>
      <div id="pr-body" class="card p-4" style="background:#f8fafb"></div>
      <div class="flex justify-end gap-2 mt-4"><button class="btn btn-ghost" data-cancel>ຍົກເລີກ</button><button class="btn btn-primary" id="pr-save">ບັນທຶກ</button></div>`,
      { wide: true, onMount: (bd, close) => {
        render(bd);
        bd.querySelector("#pr-tx").onchange = () => { collectSplits(bd); sel = parseInt(bd.querySelector("#pr-tx").value) || 0; render(bd); };
        bd.querySelector("[data-cancel]").onclick = close;
        bd.querySelector("#pr-save").onclick = () => {
          collectSplits(bd); savePosting(map);
          const clean = {}; Object.keys(splitMap).forEach(k => { const a = (splitMap[k] || []).filter(x => x.code); if (a.length) clean[k] = a; });
          saveSplit(clean); close(); UI.toast("ບັນທຶກກົດການລົງບັນຊີແລ້ວ", "ok");
        };
        bd.querySelector("#pr-auto").onclick = () => { savePosting(autoDetectPosting()); close(); postingRulesModal(); UI.toast("ຕັ້ງອັດຕະໂນມັດຈາກຊື່ບັນຊີແລ້ວ", "ok"); };
        bd.querySelector("#pr-exp").onclick = () => exportPostingExcel();
        bd.querySelector("#pr-imp").onclick = () => importPostingExcel(() => { close(); postingRulesModal(); });
      }});
  }

  function importInvoicesX() {
    csvImportModal("ນຳເຂົ້າ Invoice", "customer_name,item_sku,qty,price,[date]", cols => {
      const cust = Store.where("customers", c => c.name === cols[0])[0]; const it = Store.where("items", i => i.sku === cols[1])[0]; if (!cust || !it) return;
      const date = cols[4] || UI.today();
      const inv = Store.insert("invoices", { number: Acc.nextNumber("INV", "invoices", date), customer_id: cust.id, date, due_date: date, currency: "LAK", fx_rate: 1, note: "import", project_id: "", cc_id: "", retention_pct: 0, status: "draft", paid: 0, created_at: new Date().toISOString() });
      Store.insert("invoice_lines", { invoice_id: inv.id, item_id: it.id, qty: parseFloat(cols[2]) || 1, price: parseFloat(cols[3]) || 0, discount: 0, tax_code: it.tax_code || "tax_out10" });
      try { Acc.postInvoice(inv); } catch (e) {}
    }, invoices);
  }
  function importBillsX() {
    csvImportModal("ນຳເຂົ້າ Bill", "vendor_name,expense_code,amount,[vat_rate],[date]", cols => {
      const v = Store.where("vendors", x => x.name === cols[0])[0]; if (!v) return;
      const date = cols[4] || UI.today(); const vatrate = parseFloat(cols[3]) || 0;
      const bill = Store.insert("bills", { number: Acc.nextNumber("BILL", "bills", date), vendor_id: v.id, date, due_date: date, currency: "LAK", fx_rate: 1, note: "import", project_id: "", cc_id: "", status: "draft", paid: 0, created_at: new Date().toISOString() });
      Store.insert("bill_lines", { bill_id: bill.id, account_id: cols[1] || "5200", description: "import", qty: 1, price: parseFloat(cols[2]) || 0, tax_code: vatrate ? "tax_in10" : "tax_0" });
      try { Acc.postBill(bill); } catch (e) {}
    }, bills);
  }
  function importAssetsX() {
    csvImportModal("ນຳເຂົ້າ ຊັບສິນຖາວອນ", "name,category,cost,life_months,[date]", cols => { Store.insert("assets", { name: cols[0], category: cols[1] || "", cost: parseFloat(cols[2]) || 0, life_months: parseInt(cols[3]) || 60, method: "straight", acc_dep: 0, status: "active", date: cols[4] || UI.today() }); }, assets);
  }
  function importBOMX() {
    csvImportModal("ນຳເຂົ້າ BOM", "finished_sku,component_sku,qty", cols => { const fg = Store.where("items", i => i.sku === cols[0])[0]; const comp = Store.where("items", i => i.sku === cols[1])[0]; if (!fg || !comp) return; let bom = Store.where("boms", b => b.item_id === fg.id)[0]; if (!bom) bom = Store.insert("boms", { item_id: fg.id, created_at: new Date().toISOString() }); Store.insert("bom_lines", { bom_id: bom.id, item_id: comp.id, qty: parseFloat(cols[2]) || 1 }); }, null);
  }
  function importOpeningStockX() {
    csvImportModal("ນຳເຂົ້າ Stock ຍົກມາ", "item_sku,qty,unit_cost", cols => {
      const it = Store.where("items", i => i.sku === cols[0])[0]; if (!it) return;
      const qty = parseFloat(cols[1]) || 0, cost = parseFloat(cols[2]) || 0; if (qty <= 0) return;
      Acc.recordMove(it.id, "in", qty, cost, "OPENING", ""); const val = qty * cost;
      try { Acc.postJournal({ date: UI.today(), source_type: "OPENING", source_id: it.id, memo: "Stock ຍົກມາ " + it.name, lines: [{ account: Acc.PA("INV"), debit: val, credit: 0, memo: "ສິນຄ້າຍົກມາ" }, { account: Acc.PA("OBE"), debit: 0, credit: val, memo: "ຍອດຍົກມາ" }] }); } catch (e) {}
    }, inventory);
  }


  /* ---------------- Router ---------------- */
  /* ================= UPGRADE BATCH v1.1 =================
     Backup/Restore · ສູນແຈ້ງເຕືອນ · ກຣາຟ SVG · Command Palette (Ctrl+K)
     · ຕົວເລກເປັນຕົວໜັງສືລາວ · ຄູ່ມືການໃຊ້
     ======================================================= */

  /* ---------- ຕົວເລກ → ຕົວໜັງສືລາວ ---------- */
  const LAO_DIG = ["ສູນ","ໜຶ່ງ","ສອງ","ສາມ","ສີ່","ຫ້າ","ຫົກ","ເຈັດ","ແປດ","ເກົ້າ"];
  function laoUnder1M(n) { // 0..999999
    n = Math.floor(n); if (!n) return "";
    let s = "";
    const d5 = Math.floor(n / 100000) % 10, d4 = Math.floor(n / 10000) % 10, d3 = Math.floor(n / 1000) % 10, d2 = Math.floor(n / 100) % 10, d1 = Math.floor(n / 10) % 10, d0 = n % 10;
    if (d5) s += LAO_DIG[d5] + "ແສນ";
    if (d4) s += LAO_DIG[d4] + "ໝື່ນ";
    if (d3) s += LAO_DIG[d3] + "ພັນ";
    if (d2) s += LAO_DIG[d2] + "ຮ້ອຍ";
    if (d1) s += d1 === 1 ? "ສິບ" : d1 === 2 ? "ຊາວ" : LAO_DIG[d1] + "ສິບ";
    if (d0) s += (d0 === 1 && n >= 11) ? "ເອັດ" : LAO_DIG[d0];
    return s;
  }
  function laoWords(num) {
    const v = Number(num) || 0;
    let n = Math.round(Math.abs(v));
    if (n === 0) return "ສູນກີບ";
    let s = "";
    const bil = Math.floor(n / 1e9); n %= 1e9;
    const mil = Math.floor(n / 1e6); n %= 1e6;
    if (bil) s += laoUnder1M(bil) + "ຕື້";
    if (mil) s += laoUnder1M(mil) + "ລ້ານ";
    s += laoUnder1M(n);
    return (v < 0 ? "ລົບ" : "") + s + "ກີບຖ້ວນ";
  }
  window.laoWords = laoWords;

  /* ---------- Backup / Restore ---------- */
  const FABLE_COLLECTIONS = [
    "settings","accounts","taxcodes","customers","vendors","items",
    "invoices","invoice_lines","bills","bill_lines",
    "journal_entries","journal_lines","payments","bank_accounts","stock_moves",
    "quotes","quote_lines","purchase_orders","po_lines",
    "credit_notes","cn_lines","debit_notes","dn_lines","prepaids","deferreds","fx_rates",
    "cost_centres","projects",
    "purchase_requisitions","pr_lines","recurring","bank_statements","locations","stock_serials","stock_transfers","leaves",
    "companies","salary_revisions",
    "sales_orders","so_lines","deliveries","delivery_lines","users","holidays",
    "boms","bom_lines",
    "employees","payroll","assets","budgets","audit_log",
    "documents","doc_folders","announcements","announcement_acks","workflows","doc_templates","departments"
  ];
  const FABLE_LOCAL_KEYS = ["laobooks_role","laobooks_company","laobooks_pit","laobooks_checklist"];
  function fableLastBackupText() {
    let ts; try { ts = localStorage.getItem("laobooks_last_backup"); } catch (e) {}
    if (!ts) return "ຍັງບໍ່ເຄີຍສຳຮອງຂໍ້ມູນ — ແນະນຳໃຫ້ສຳຮອງເປັນປະຈຳ";
    const days = Math.floor((Date.now() - Number(ts)) / 864e5);
    return "ສຳຮອງລ່າສຸດ: " + new Date(Number(ts)).toISOString().slice(0, 10) + (days > 0 ? ` (${days} ວັນກ່ອນ)` : " (ມື້ນີ້)");
  }
  function fableBackup() {
    const collections = {};
    FABLE_COLLECTIONS.forEach(c => { try { collections[c] = Store.all(c) || []; } catch (e) { collections[c] = []; } });
    const localKeys = {};
    FABLE_LOCAL_KEYS.forEach(k => { try { const val = localStorage.getItem(k); if (val != null) localKeys[k] = val; } catch (e) {} });
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf("laobooks_docfile_") === 0) localKeys[k] = localStorage.getItem(k); } } catch (e) {}
    const data = { app: "LaoBooks", version: "1.1", ts: new Date().toISOString(), mode: Store.mode, collections, localKeys };
    const d = new Date(), pad = x => String(x).padStart(2, "0");
    const name = `laobooks_backup_${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}.json`;
    const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click();
    try { localStorage.setItem("laobooks_last_backup", String(Date.now())); } catch (e) {}
    try { Acc.audit("backup", "system", "", name); } catch (e) {}
    UI.toast("ດາວໂຫລດໄຟລ໌ສຳຮອງແລ້ວ: " + name, "ok");
    fableRefreshNotifs();
  }
  function fableRestore() {
    const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".json,application/json";
    inp.onchange = () => {
      const f = inp.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const data = JSON.parse(rd.result);
          if (!data || data.app !== "LaoBooks" || !data.collections) return UI.toast("ໄຟລ໌ນີ້ບໍ່ແມ່ນ backup ຂອງ ST ERP", "err");
          const nRows = Object.values(data.collections).reduce((s, arr) => s + (Array.isArray(arr) ? arr.length : 0), 0);
          const cloudWarn = Store.mode === "cloud" ? " (ໝາຍເຫດ: ຢູ່ Cloud Mode ການກູ້ຄືນຈະຂຽນໃສ່ຂໍ້ມູນ browser ເທົ່ານັ້ນ)" : "";
          UI.confirmDialog(`ກູ້ຄືນຂໍ້ມູນຈາກ ${String(data.ts || "").slice(0, 10)} — ${nRows.toLocaleString()} ແຖວ? ຂໍ້ມູນປັດຈຸບັນໃນ browser ຈະຖືກແທນທີທັງໝົດ${cloudWarn}`, () => {
            try {
              localStorage.setItem("laobooks_db_v1", JSON.stringify(data.collections));
              if (data.localKeys) Object.keys(data.localKeys).forEach(k => { try { localStorage.setItem(k, data.localKeys[k]); } catch (e) {} });
              UI.toast("ກູ້ຄືນສຳເລັດ — ກຳລັງໂຫລດແອັບໃໝ່...", "ok");
              setTimeout(() => location.reload(), 700);
            } catch (e) { UI.toast("ກູ້ຄືນບໍ່ສຳເລັດ: " + e.message, "err"); }
          });
        } catch (e) { UI.toast("ອ່ານໄຟລ໌ບໍ່ໄດ້: " + e.message, "err"); }
      };
      rd.readAsText(f);
    };
    inp.click();
  }

  /* ---------- ສູນແຈ້ງເຕືອນ 🔔 ---------- */
  function fableNotifs() {
    const out = [];
    const now = new Date(), in7 = new Date(Date.now() + 7 * 864e5);
    const openInv = i => (i.status === "posted" || i.status === "partial");
    const bal = x => Number(x.total) - (Number(x.paid) || 0);
    const odInv = Store.where("invoices", i => openInv(i) && i.due_date && new Date(i.due_date) < now);
    if (odInv.length) out.push({ ic: "🔴", t: `Invoice ເກີນກຳນົດ ${odInv.length} ໃບ · ${M(odInv.reduce((s, i) => s + bal(i), 0))}`, h: "#/invoices" });
    const dueInv = Store.where("invoices", i => openInv(i) && i.due_date && new Date(i.due_date) >= now && new Date(i.due_date) <= in7);
    if (dueInv.length) out.push({ ic: "🟠", t: `Invoice ໃກ້ຄົບກຳນົດ (7 ວັນ) ${dueInv.length} ໃບ · ${M(dueInv.reduce((s, i) => s + bal(i), 0))}`, h: "#/invoices" });
    const odBill = Store.where("bills", b => openInv(b) && b.due_date && new Date(b.due_date) < now);
    if (odBill.length) out.push({ ic: "📥", t: `Bill ຄ້າງຈ່າຍເກີນກຳນົດ ${odBill.length} ໃບ · ${M(odBill.reduce((s, b) => s + bal(b), 0))}`, h: "#/bills" });
    const dueBill = Store.where("bills", b => openInv(b) && b.due_date && new Date(b.due_date) >= now && new Date(b.due_date) <= in7);
    if (dueBill.length) out.push({ ic: "🟡", t: `Bill ໃກ້ຄົບກຳນົດ ${dueBill.length} ໃບ`, h: "#/bills" });
    const low = Store.where("items", i => i.type === "stock" && Number(i.qty) <= Number(i.reorder_point));
    if (low.length) out.push({ ic: "📦", t: `ສິນຄ້າໃກ້ໝົດ/ໝົດ ${low.length} ລາຍການ`, h: "#/inventory" });
    const drafts = Store.where("invoices", i => i.status === "draft").length + Store.where("bills", b => b.status === "draft").length;
    if (drafts) out.push({ ic: "📝", t: `ເອກະສານຮ່າງຍັງບໍ່ Post ${drafts} ໃບ`, h: "#/invoices" });
    const pend = Store.where("invoices", i => i.status === "pending").length + Store.where("bills", b => b.status === "pending").length;
    if (pend) out.push({ ic: "⏳", t: canApprove() ? `ລໍທ່ານອະນຸມັດ ${pend} ໃບ — ກົດເບິ່ງ` : `ເອກະສານລໍອະນຸມັດ ${pend} ໃບ`, h: "#/invoices" });
    const dpend = Store.where("documents", x => x.status === "pending" && docCanApproveThis(x)).length;
    if (dpend) out.push({ ic: "📁", t: `ໄຟລ໌ເອກະສານລໍທ່ານອະນຸມັດ ${dpend} ໄຟລ໌`, h: "#/docs" });
    const drev = Store.where("documents", x => x.status === "revision" && x.created_role === currentRole()).length;
    if (drev) out.push({ ic: "✎", t: `ເອກະສານທ່ານຕ້ອງແກ້ໄຂ ${drev} ໄຟລ໌`, h: "#/docs" });
    try { const acks = myPendingAcks(); if (acks.length) out.push({ ic: "📢", t: `ແຈ້ງການທີ່ຕ້ອງຮັບຊາບ ${acks.length} ລາຍການ`, h: "#/announce" }); } catch (e) {}
    try { if (docStoreUsed() > DOC_STORE_WARN) out.push({ ic: "💽", t: "ບ່ອນເກັບໄຟລ໌ໃກ້ເຕັມ (" + docSizeFmt(docStoreUsed()) + ") — ເຊື່ອມ Google Drive", h: "#/settings" }); } catch (e) {}
    let lastBk; try { lastBk = Number(localStorage.getItem("laobooks_last_backup")) || 0; } catch (e) { lastBk = 0; }
    const hasData = Store.all("journal_entries").length > 0;
    if (hasData && (Date.now() - lastBk) > 7 * 864e5) out.push({ ic: "💾", t: lastBk ? "ບໍ່ໄດ້ສຳຮອງຂໍ້ມູນເກີນ 7 ວັນ — ແນະນຳໃຫ້ Backup" : "ຍັງບໍ່ເຄີຍສຳຮອງຂໍ້ມູນ — ແນະນຳໃຫ້ Backup", h: "#/settings" });
    return out;
  }
  function fableRefreshNotifs() {
    const badge = document.getElementById("notifBadge");
    if (!badge) return;
    let n = 0; try { n = fableNotifs().length; } catch (e) {}
    badge.textContent = n > 9 ? "9+" : String(n);
    badge.classList.toggle("hidden", n === 0);
  }
  function fableRenderNotifPanel() {
    const panel = document.getElementById("notifPanel");
    if (!panel) return;
    let items = []; try { items = fableNotifs(); } catch (e) {}
    panel.innerHTML = `<div class="px-4 py-3 border-b border-slate-100 font-semibold text-sm flex items-center justify-between"><span>🔔 ແຈ້ງເຕືອນ</span><span class="text-xs text-slate-400">${items.length} ລາຍການ</span></div>` +
      (items.length ? items.map((x, i) => `<a href="${x.h}" data-ni="${i}" class="flex items-start gap-2 px-4 py-2.5 text-sm hover:bg-slate-50 border-b border-slate-50"><span>${x.ic}</span><span class="text-slate-700">${E(x.t)}</span></a>`).join("")
        : '<div class="px-4 py-6 text-center text-sm text-slate-400">✅ ບໍ່ມີແຈ້ງເຕືອນ — ທຸກຢ່າງຮຽບຮ້ອຍ</div>');
    panel.querySelectorAll("[data-ni]").forEach(a => a.addEventListener("click", () => panel.classList.add("hidden")));
  }

  /* ---------- ກຣາຟ SVG (ບໍ່ໃຊ້ library) ---------- */
  function fableMonthlySeries() {
    const nowD = new Date(), months = [], labels = [];
    const LAO_M = ["ມ.ກ", "ກ.ພ", "ມ.ນ", "ມ.ສ", "ພ.ພ", "ມິ.ຖ", "ກ.ລ", "ສ.ຫ", "ກ.ຍ", "ຕ.ລ", "ພ.ຈ", "ທ.ວ"];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(nowD.getFullYear(), nowD.getMonth() - i, 1);
      months.push(d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"));
      labels.push(LAO_M[d.getMonth()]);
    }
    const rev = months.map(() => 0), exp = months.map(() => 0);
    const jeMonth = {}; Store.all("journal_entries").forEach(j => { jeMonth[j.id] = String(j.date || "").slice(0, 7); });
    const typeOf = {}; Store.all("accounts").forEach(a => { typeOf[String(a.code)] = a.type; });
    Store.all("journal_lines").forEach(l => {
      const idx = months.indexOf(jeMonth[l.je_id]); if (idx < 0) return;
      const t = typeOf[String(l.account)];
      if (t === "Revenue") rev[idx] += (Number(l.credit) || 0) - (Number(l.debit) || 0);
      else if (t === "Expense") exp[idx] += (Number(l.debit) || 0) - (Number(l.credit) || 0);
    });
    return { labels, rev, exp };
  }
  function fableShortMoney(v) {
    const a = Math.abs(v);
    if (a >= 1e9) return (v / 1e9).toFixed(1) + "ຕື້";
    if (a >= 1e6) return (v / 1e6).toFixed(1) + "ລ";
    if (a >= 1e3) return (v / 1e3).toFixed(0) + "ພ";
    return String(Math.round(v));
  }
  function fableChartsCard() {
    let s; try { s = fableMonthlySeries(); } catch (e) { return ""; }
    const hasData = s.rev.some(v => v > 0) || s.exp.some(v => v > 0);
    if (!hasData) return "";
    const W = 760, H = 230, padL = 56, padB = 26, padT = 14, padR = 8;
    const cw = W - padL - padR, ch = H - padT - padB;
    const maxV = Math.max(...s.rev, ...s.exp, 1) * 1.1;
    const y = v => padT + ch - (Math.max(v, 0) / maxV) * ch;
    const groupW = cw / 12, barW = Math.min(14, groupW / 3);
    let bars = "", labels = "", grid = "";
    for (let g = 0; g <= 4; g++) {
      const gv = maxV * g / 4, gy = y(gv);
      grid += `<line x1="${padL}" y1="${gy}" x2="${W - padR}" y2="${gy}" stroke="#e2e8f0" stroke-width="1"/><text x="${padL - 6}" y="${gy + 4}" text-anchor="end" font-size="10" fill="#94a3b8">${fableShortMoney(gv)}</text>`;
    }
    s.labels.forEach((lb, i) => {
      const cx = padL + groupW * i + groupW / 2;
      bars += `<rect x="${cx - barW - 1}" y="${y(s.rev[i])}" width="${barW}" height="${Math.max(padT + ch - y(s.rev[i]), 0)}" rx="2" fill="#0abab5"><title>ລາຍຮັບ ${lb}: ${M(s.rev[i])}</title></rect>`;
      bars += `<rect x="${cx + 1}" y="${y(s.exp[i])}" width="${barW}" height="${Math.max(padT + ch - y(s.exp[i]), 0)}" rx="2" fill="#f59e0b"><title>ລາຍຈ່າຍ ${lb}: ${M(s.exp[i])}</title></rect>`;
      labels += `<text x="${cx}" y="${H - 8}" text-anchor="middle" font-size="10" fill="#64748b">${lb}</text>`;
    });
    const netPts = s.labels.map((lb, i) => {
      const cx = padL + groupW * i + groupW / 2;
      const net = s.rev[i] - s.exp[i];
      return `${cx},${padT + ch - (Math.max(Math.min(net, maxV), 0) / maxV) * ch}`;
    }).join(" ");
    return `<div class="card p-5 mb-5">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
        <h3 class="font-semibold">📊 ລາຍຮັບ vs ລາຍຈ່າຍ (12 ເດືອນ)</h3>
        <div class="flex items-center gap-4 text-xs text-slate-500">
          <span class="flex items-center gap-1"><span style="width:10px;height:10px;border-radius:2px;background:#0abab5;display:inline-block"></span>ລາຍຮັບ</span>
          <span class="flex items-center gap-1"><span style="width:10px;height:10px;border-radius:2px;background:#f59e0b;display:inline-block"></span>ລາຍຈ່າຍ</span>
          <span class="flex items-center gap-1"><span style="width:14px;height:2px;background:#6d28d9;display:inline-block"></span>ກຳໄລສຸດທິ</span>
        </div>
      </div>
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img" aria-label="ກຣາຟລາຍຮັບ-ລາຍຈ່າຍ 12 ເດືອນ">${grid}${bars}<polyline points="${netPts}" fill="none" stroke="#6d28d9" stroke-width="2" stroke-linejoin="round"/>${labels}</svg>
    </div>`;
  }

  /* ---------- Command Palette (Ctrl+K) ---------- */
  function fablePaletteItems(q) {
    const items = [];
    NAV.forEach(g => g.items.forEach(([route, ico, label]) => { if (allowed(route)) items.push({ ic: "➜", t: label, sub: g.group, run: () => { location.hash = "#/" + route; } }); }));
    items.push({ ic: "💾", t: "ສຳຮອງຂໍ້ມູນ (Backup)", sub: "ຄຳສັ່ງ", run: () => fableBackup() });
    items.push({ ic: "📘", t: "ຄູ່ມືການໃຊ້", sub: "ຄຳສັ່ງ", run: () => fableHelpModal() });
    items.push({ ic: "🖨", t: "Export Journal CSV", sub: "ຄຳສັ່ງ", run: () => exportJournalCSV() });
    if (q && q.length >= 2) {
      const ql = q.toLowerCase();
      Store.all("customers").forEach(c => { if ((c.name || "").toLowerCase().includes(ql)) items.push({ ic: "👥", t: c.name, sub: "ລູກຄ້າ", run: () => { location.hash = "#/customers"; } }); });
      Store.all("vendors").forEach(v => { if ((v.name || "").toLowerCase().includes(ql)) items.push({ ic: "🏭", t: v.name, sub: "ຜູ້ສະໜອງ", run: () => { location.hash = "#/vendors"; } }); });
      Store.all("items").forEach(i => { if ((i.name || "").toLowerCase().includes(ql) || (i.sku || "").toLowerCase().includes(ql)) items.push({ ic: "📦", t: i.name, sub: "ສິນຄ້າ", run: () => { location.hash = "#/inventory"; } }); });
      Store.all("invoices").forEach(i => { if ((i.number || "").toLowerCase().includes(ql)) items.push({ ic: "🧾", t: i.number, sub: "Invoice", run: () => { location.hash = "#/invoices"; setTimeout(() => { try { viewInvoice(i.id); } catch (e) {} }, 150); } }); });
      Store.all("bills").forEach(b => { if ((b.number || "").toLowerCase().includes(ql)) items.push({ ic: "📥", t: b.number, sub: "Bill", run: () => { location.hash = "#/bills"; } }); });
      Store.all("documents").filter(Filing.visible).forEach(dd => { if ((dd.name || "").toLowerCase().includes(ql) || String(dd.tags || "").toLowerCase().includes(ql)) items.push({ ic: "📁", t: dd.name, sub: "ເອກະສານ", run: () => { location.hash = "#/docs"; } }); });
    }
    const ql2 = (q || "").toLowerCase();
    return items.filter(x => !ql2 || x.t.toLowerCase().includes(ql2) || (x.sub || "").toLowerCase().includes(ql2)).slice(0, 10);
  }
  function fableOpenPalette() {
    if (document.getElementById("fablePalette")) return;
    const wrap = document.createElement("div");
    wrap.id = "fablePalette";
    wrap.innerHTML = `<div style="position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:60;display:flex;align-items:flex-start;justify-content:center;padding-top:12vh" data-pbg>
      <div style="width:min(560px,92vw);background:#fff;border-radius:14px;box-shadow:0 24px 64px rgba(0,0,0,.3);overflow:hidden">
        <div style="display:flex;align-items:center;gap:8px;padding:12px 16px;border-bottom:1px solid #e2e8f0">
          <span>⌘</span><input id="fpq" placeholder="ພິມເພື່ອຄົ້ນຫາ ຫຼື ໄປໜ້າ... (Esc ປິດ)" style="flex:1;outline:none;font-size:15px;border:none" autocomplete="off"/>
        </div>
        <div id="fplist" style="max-height:46vh;overflow-y:auto"></div>
      </div></div>`;
    document.body.appendChild(wrap);
    const inp = wrap.querySelector("#fpq"), list = wrap.querySelector("#fplist");
    let active = 0, cur = [];
    const close = () => wrap.remove();
    const render = () => {
      cur = fablePaletteItems(inp.value.trim());
      if (active >= cur.length) active = Math.max(cur.length - 1, 0);
      list.innerHTML = cur.length ? cur.map((x, i) => `<div data-fi="${i}" style="display:flex;gap:10px;align-items:center;padding:10px 16px;cursor:pointer;font-size:14px;${i === active ? "background:#effdfb" : ""}"><span>${x.ic}</span><span style="flex:1">${E(x.t)}</span><span style="font-size:11px;color:#94a3b8">${E(x.sub || "")}</span></div>`).join("")
        : '<div style="padding:20px;text-align:center;color:#94a3b8;font-size:14px">ບໍ່ພົບ</div>';
      list.querySelectorAll("[data-fi]").forEach(el => {
        el.onmouseenter = () => { active = Number(el.dataset.fi); render(); };
        el.onclick = () => { const it = cur[Number(el.dataset.fi)]; close(); if (it) it.run(); };
      });
    };
    inp.oninput = () => { active = 0; render(); };
    inp.onkeydown = e => {
      if (e.key === "ArrowDown") { e.preventDefault(); active = Math.min(active + 1, cur.length - 1); render(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); active = Math.max(active - 1, 0); render(); }
      else if (e.key === "Enter") { e.preventDefault(); const it = cur[active]; close(); if (it) it.run(); }
      else if (e.key === "Escape") close();
    };
    wrap.querySelector("[data-pbg]").addEventListener("mousedown", e => { if (e.target === e.currentTarget) close(); });
    render(); inp.focus();
  }

  /* ---------- ຄູ່ມືການໃຊ້ ---------- */
  function fableHelpModal() {
    const sec = (t, d) => `<div class="mb-3"><div class="font-semibold text-sm">${t}</div><div class="hint">${d}</div></div>`;
    UI.modal("📘 ຄູ່ມືການໃຊ້ ST ERP", `
      <div class="grid sm:grid-cols-2 gap-x-6">
        ${sec("🏠 Dashboard", "ພາບລວມ: ເງິນສົດ, AR/AP, VAT, ກຣາຟ 12 ເດືອນ, ແຈ້ງເຕືອນ")}
        ${sec("✅ ວຽກຂອງຂ້ອຍ", "ໜ້າລວມສິ່ງທີ່ທ່ານຕ້ອງເຮັດ: ອະນຸມັດ, ແກ້ໄຂ, ຮັບຊາບແຈ້ງການ, ທວງໜີ້, ຈ່າຍ — ຕາມບົດບາດ")}
        ${sec("🛒 POS ຂາຍໜ້າຮ້ານ", "ກົດສິນຄ້າ → ເລືອກລູກຄ້າ+ສ່ວນຫຼຸດ → ຊຳລະ&ພິມ · ຄືນສິນຄ້າ ↩ · ສະຫຼຸບຍອດມື້ 📊 · ຕັດສະຕັອກ+ລົງບັນຊີເອງ")}
        ${sec("📁 ຈັດການເອກະສານ", "ອັບໂຫລດ/preview/ດາວໂຫລດ, ໂຟນເດີ, Tags, ໂຊ່ອະນຸມັດຫຼາຍຂັ້ນ (ຮ່າງ→ຂໍອະນຸມັດ→ອະນຸມັດ/ຂໍແກ້ໄຂ→ເຜີຍແຜ່) · ຕົວກອງ+ເລືອກຫຼາຍ · ແນບໃສ່ Invoice/Bill 📎")}
        ${sec("📢 ແຈ້ງການ", "ອອກແຈ້ງການ → ພະນັກງານກົດ 'ຮັບຊາບແລ້ວ' · ຕິດຕາມໃຜຮັບຊາບ %")}
        ${sec("👥 ລູກຄ້າ & Invoice", "ສ້າງລູກຄ້າ → Quote/SO → Invoice → Post (ສ້າງ JE ອັດຕະໂນມັດ) → ຮັບເງິນ · ເກີນວົງເງິນອະນຸມັດ → ⏳ ລໍ Manager/Admin")}
        ${sec("🏭 ຜູ້ສະໜອງ & Bill", "PO → GRN ຮັບເຄື່ອງ → Bill → ຈ່າຍເງິນ · ມີ 3-Way Match")}
        ${sec("📦 ສິນຄ້າ", "ຕົ້ນທຶນ FIFO ອັດຕະໂນມັດ · ຕັ້ງຈຸດສັ່ງຊື້ເພື່ອເຕືອນສິນຄ້າໃກ້ໝົດ")}
        ${sec("🏦 ທະນາຄານ", "ບັນຊີເງິນສົດ/ທະນາຄານ, ໂອນເງິນ, ກະທົບຍອດ")}
        ${sec("📗 ບັນຊີ GL", "Trial Balance, P&L, ໃບດຸ່ນດ່ຽງ · ທຸກ Post ກວດ Dr = Cr")}
        ${sec("💼 ເງິນເດືອນ", "PIT 6 ຂັ້ນ + LSSO ຕາມກົດໝາຍລາວ · ປັບອັດຕາໄດ້ໃນ Payroll")}
        ${sec("📊 ລາຍງານ", "25+ ລາຍງານ: VAT Return, Aging, Cash 13w, ECL, Project P&L...")}
      </div>
      <hr class="my-3 border-slate-200">
      <div class="text-sm font-semibold mb-2">⌨️ ຄີລັດ</div>
      <div class="grid grid-cols-2 gap-y-1 text-sm text-slate-600">
        <div><kbd class="px-1.5 py-0.5 bg-slate-100 rounded border border-slate-300 text-xs">Ctrl+K</kbd> ຄົ້ນຫາ/ໄປໜ້າດ່ວນ</div>
        <div><kbd class="px-1.5 py-0.5 bg-slate-100 rounded border border-slate-300 text-xs">F1</kbd> ເປີດຄູ່ມືນີ້</div>
        <div><kbd class="px-1.5 py-0.5 bg-slate-100 rounded border border-slate-300 text-xs">Esc</kbd> ປິດໜ້າຕ່າງ</div>
      </div>
      <hr class="my-3 border-slate-200">
      <div class="text-sm text-slate-600">💾 <b>ຄວາມປອດໄພຂໍ້ມູນ:</b> Demo Mode ເກັບໃນ browser — ຖ້າລ້າງ browser ຂໍ້ມູນຫາຍ! ກົດ <a href="#/settings" class="text-brand-700 underline" data-close-help>ຕັ້ງຄ່າ → ສຳຮອງຂໍ້ມູນ</a> ເປັນປະຈຳ ຫຼື ເຊື່ອມ Google Sheet ຕາມ README</div>
      <div class="mt-4"><button class="btn btn-primary btn-sm" data-replay-tour>🎓 ຊົມທົວຣ໌ນຳໃຊ້ຄືນ</button></div>
    `, { wide: true, onMount: (body, close) => { const a = body.querySelector("[data-close-help]"); if (a) a.addEventListener("click", () => close()); const rt = body.querySelector("[data-replay-tour]"); if (rt) rt.onclick = () => { close(); fableTour(true); }; } });
  }

  /* ---------- ລະບົບອະນຸມັດ (Approval) ---------- */
  function getApprovalLimit() { const c = Store.get("settings", "company") || {}; return Number(c.approval_limit) || 0; }
  function canApprove() { return ["Admin", "Manager"].indexOf(currentRole()) !== -1; }
  /* ---------- Guard: ກວດກ່ອນ Post (ເບິ່ງ js/guard.js) ---------- */
  // proceed() runs only if the check passes, or the user supplies an accepted reason.
  function guardedPost(kind, doc, proceed, opts) {
    let res;
    try { res = Guard.review(kind, doc, opts); }
    catch (e) { console.warn("Guard:", e); UI.toast("ດ່ານກວດມີບັນຫາ — ຂ້າມການກວດຄັ້ງນີ້", "warn"); return proceed(); }
    if (res.status === "ok") return proceed();
    const role = currentRole(), isApprover = canApprove();
    if (res.status === "precedent") {
      Guard.record({ kind, doc, result: res, reason: "", role, isApprover });
      UI.toast("ຜ່ານດ່ານກວດ — ເຄີຍອະນຸມັດແລ້ວ: " + (res.findings[0].precedent.reason || ""), "info");
      return proceed();
    }
    const blocked = res.needsApprover && !isApprover;
    const rows = res.findings.map(f => `<li class="mb-2 p-2 rounded ${f.severity === "block" ? "bg-red-50 border border-red-200" : "bg-amber-50 border border-amber-200"}">
        <b>${f.severity === "block" ? "🛑 ຕ້ອງ Manager" : "⚠️ ເຕືອນ"}</b> · ${E(f.msg)}
        ${f.precedent ? `<div class="hint mt-1">✓ ເຄີຍອະນຸມັດ: ${E(f.precedent.reason)}</div>` : ""}</li>`).join("");
    UI.modal("ກວດກ່ອນ Post — ພົບ " + res.findings.length + " ລາຍການ", `
      <ul class="text-sm">${rows}</ul>
      ${blocked ? `<p class="text-sm text-red-600 mb-3">ມີລາຍການທີ່ຕ້ອງໃຫ້ Manager/Admin ຢືນຢັນ — ບົດບາດຂອງທ່ານ (${E(role)}) ບໍ່ສາມາດຜ່ານໄດ້. ກະລຸນາແກ້ໄຂ ຫຼືແຈ້ງຜູ້ຈັດການ.</p>` : `
      <label class="field">ເຫດຜົນ (ຢ່າງໜ້ອຍ 5 ຕົວອັກສອນ) — ຖ້າຖືກຕ້ອງ ໃຫ້ອະທິບາຍ</label>
      <textarea class="input" id="gd-reason" rows="3" placeholder="ເຊັ່ນ: ລູກຄ້າສັ່ງຊື້ລ່ວງໜ້າ 3 ເດືອນ ຕາມສັນຍາ #123"></textarea>
      <p class="hint mt-1">${isApprover ? "ເຫດຜົນນີ້ຈະຖືກຈື່ ແລະໃຊ້ຜ່ານອັດຕະໂນມັດໃນຄັ້ງຕໍ່ໄປ ສຳລັບກໍລະນີຄ້າຍກັນ." : "ເຫດຜົນຈະຖືກບັນທຶກ ແລະ Manager ຈະທົບທວນພາຍຫຼັງ."}</p>`}
      <div class="flex justify-end gap-2 mt-4">
        <button class="btn btn-ghost" data-cancel>ກັບໄປແກ້ໄຂ</button>
        ${blocked ? "" : `<button class="btn btn-primary" id="gd-go" disabled>ຢືນຢັນ & Post</button>`}
      </div>`, { onMount: (bd, close) => {
        bd.querySelector("[data-cancel]").onclick = () => { close(); if (opts && opts.onCancel) opts.onCancel(); };
        if (blocked) return;
        const ta = bd.querySelector("#gd-reason"), go = bd.querySelector("#gd-go");
        ta.oninput = () => { go.disabled = ta.value.trim().length < 5; };
        go.onclick = () => { Guard.record({ kind, doc, result: res, reason: ta.value.trim(), role, isApprover }); close(); proceed(); };
      } });
  }

  /* ---------- Auto-Posting (ເບິ່ງ js/autopost.js) ---------- */
  function autopostModal() {
    const cfg = Autopost.getConfig(), plan = Autopost.buildPlan(UI.today());
    const runs = Store.all("auto_runs").sort((a, b) => b.ts.localeCompare(a.ts)).slice(0, 30);
    const ready = plan.filter(t => !t.locked).length;
    const can = canApprove();
    UI.modal("⏱ Auto-Posting — ບັນທຶກບັນຊີຕາມເວລາ", `
      <div class="p-3 rounded mb-3 ${cfg.enabled ? "bg-green-50 border border-green-200" : "bg-slate-50 border border-slate-200"}">
        <b>${cfg.enabled ? "● ເປີດໃຊ້ງານ" : "○ ປິດຢູ່"}</b> · ເລີ່ມຕັ້ງແຕ່ງວດ <b>${E(cfg.start)}</b>
        <div class="hint mt-1">ລະບົບຈະບັນທຶກຄ່າເສື່ອມ, ຕັດຄ່າລ່ວງໜ້າ, ຮັບຮອງລາຍຮັບລ່ວງໜ້າ, Recurring (ທີ່ຕັ້ງ auto) ໃຫ້ເອງ ຕອນເປີດໂປຣແກຣມ. ແຕ່ລະງວດບັນທຶກໄດ້ເທື່ອດຽວ ແລະຈະບໍ່ບັນທຶກຍ້ອນຫຼັງກ່ອນງວດເລີ່ມ ຫຼືງວດທີ່ລັອກ.</div>
      </div>
      ${can ? `<div class="flex flex-wrap items-end gap-2 mb-4">
        <div><label class="field">ງວດເລີ່ມຕົ້ນ</label><input class="input" type="month" id="ap-start" value="${E(cfg.start)}"></div>
        <button class="btn btn-ghost" id="ap-save">ບັນທຶກງວດເລີ່ມ</button>
        <button class="btn ${cfg.enabled ? "btn-ghost" : "btn-primary"}" id="ap-toggle">${cfg.enabled ? "ປິດ Auto-Posting" : "ເປີດ Auto-Posting"}</button>
        <button class="btn btn-primary" id="ap-run" ${ready ? "" : "disabled"}>▶ ແລ່ນດຽວນີ້ (${ready})</button>
      </div>` : '<p class="hint mb-3">ສະເພາະ Manager/Admin ປ່ຽນການຕັ້ງຄ່າໄດ້</p>'}
      ${can ? `<div class="card p-4 mb-4"><div class="font-semibold mb-1">📅 ກຳນົດວັນທີລົງບັນຊີອັດຕະໂນມັດ</div><div class="hint mb-2">ເລືອກວ່າແຕ່ລະລາຍການລົງວັນທີເທົ່າໃດຂອງເດືອນ (ຄ່າເລີ່ມຕົ້ນ = ທ້າຍເດືອນ). ລະບົບລົງໃຫ້ເມື່ອເປີດແອັບຫຼັງຮອດວັນນັ້ນ. Recurring ຕັ້ງວັນໄດ້ຢູ່ໜ້າ Recurring ຂອງມັນເອງ.</div>
        <div class="grid sm:grid-cols-2 gap-3">${[["DEPR", "ຄ່າເສື່ອມລາຄາ"], ["PREPAID", "ຕັດຄ່າໃຊ້ຈ່າຍຈ່າຍລ່ວງໜ້າ (Prepaid)"], ["DEFERRED", "ຮັບຮອງລາຍຮັບຮັບລ່ວງໜ້າ"], ["ACCRUAL", "ຄ່າໃຊ້ຈ່າຍຄ້າງຈ່າຍ"]].map(([k, l]) => `<div><label class="field">${l}</label><select class="input" data-pd="${k}"><option value="0" ${!(cfg.post_day || {})[k] ? "selected" : ""}>ທ້າຍເດືອນ</option>${Array.from({ length: 28 }, (_, i) => `<option value="${i + 1}" ${Number((cfg.post_day || {})[k]) === i + 1 ? "selected" : ""}>ວັນທີ ${i + 1}</option>`).join("")}</select></div>`).join("")}</div>
        <div class="flex justify-end mt-3"><button class="btn btn-primary" id="ap-days-save">ບັນທຶກວັນທີ</button></div></div>
      <details class="card p-4 mb-4"><summary class="font-semibold cursor-pointer">⚙️ ຕັ້ງຄ່າເພີ່ມ: ຄ້າງຈ່າຍ · ປິດ VAT · ອາກອນກຳໄລ · ລັອກງວດ</summary>
        <div class="grid sm:grid-cols-3 gap-3 mt-3">
          <label class="flex items-center gap-2 text-sm"><input type="checkbox" id="ap-vat" ${cfg.vat_close ? "checked" : ""}> ປິດ VAT ທຸກທ້າຍເດືອນ (ໂອນເຂົ້າ VAT ຕ້ອງຍື່ນ)</label>
          <div><label class="field">ສຳຮອງອາກອນກຳໄລ % (0 = ປິດ)</label><input class="input num" type="number" id="ap-ptax" value="${cfg.ptax_rate || 0}"></div>
          <div><label class="field">ລັອກງວດອັດຕະໂນມັດ ຫຼັງທ້າຍເດືອນ (ວັນ, 0 = ປິດ)</label><input class="input num" type="number" id="ap-lock" value="${cfg.autolock_days || 0}"></div>
        </div>
        <h4 class="font-semibold mt-4 mb-2">ຄ່າໃຊ້ຈ່າຍຄ້າງຈ່າຍປະຈຳເດືອນ <span class="hint">(ລົງທ້າຍເດືອນ, ກັບລາຍການວັນທີ 1 ໃຫ້ເອງ)</span></h4>
        <table class="data"><thead><tr><th>ຊື່</th><th>ບັນຊີ</th><th class="num">ຍອດ/ເດືອນ</th><th></th></tr></thead><tbody>
          ${Store.where("accruals", a => a.active !== false).map(a => `<tr><td>${E(a.name)}</td><td>${E(Acc.accName(a.account))}</td><td class="num">${M(a.amount)}</td><td><button class="text-red-500" data-acc-del="${a.id}">ປິດ</button></td></tr>`).join("") || '<tr><td colspan="4" class="hint">ຍັງບໍ່ມີ</td></tr>'}
        </tbody></table>
        <div class="grid sm:grid-cols-4 gap-2 mt-2 items-end">
          <div><label class="field">ຊື່</label><input class="input" id="ac-name" placeholder="ຄ່າໄຟ (ປະມານ)"></div>
          <div><label class="field">ບັນຊີ</label><select class="input" id="ac-acct">${Store.where("accounts", a => a.is_active !== 0 && !a.is_header && a.type === "Expense").map(a => `<option value="${a.code}">${E(a.code + " " + a.name)}</option>`).join("")}</select></div>
          <div><label class="field">ຍອດ/ເດືອນ</label><input class="input num" type="number" id="ac-amt"></div>
          <button class="btn btn-ghost" id="ac-add">＋ ເພີ່ມ</button>
        </div>
        <div class="flex justify-end mt-3"><button class="btn btn-primary" id="ap-more-save">ບັນທຶກການຕັ້ງຄ່າ</button></div>
      </details>` : ""}
      <h4 class="font-semibold mb-2">ລໍຖ້າບັນທຶກ (${plan.length})</h4>
      <div class="overflow-x-auto mb-4" style="max-height:240px"><table class="data"><thead><tr><th>ວັນທີ</th><th>ລາຍການ</th><th class="num">ຍອດ</th><th></th></tr></thead><tbody>
      ${plan.slice(0, 100).map(t => `<tr><td>${E(t.date)}</td><td>${E(t.label)}</td><td class="num">${M(t.amount)}</td><td>${t.locked ? '<span class="text-red-500">ງວດລັອກ — ຂ້າມ</span>' : "ພ້ອມ"}</td></tr>`).join("") || '<tr><td colspan="4" class="hint">ບໍ່ມີລາຍການຄ້າງ</td></tr>'}
      </tbody></table></div>
      <h4 class="font-semibold mb-2">ປະຫວັດ 30 ລ່າສຸດ</h4>
      <div class="overflow-x-auto" style="max-height:200px"><table class="data"><thead><tr><th>ເວລາ</th><th>ລາຍການ</th><th>ງວດ</th><th class="num">ຍອດ</th></tr></thead><tbody>
      ${runs.map(r => `<tr><td>${E(r.ts.slice(0, 16).replace("T", " "))}</td><td>${E(r.type)}</td><td>${E(r.period)}</td><td class="num">${M(r.amount)}</td></tr>`).join("") || '<tr><td colspan="4" class="hint">ຍັງບໍ່ມີ</td></tr>'}
      </tbody></table></div>`, { wide: true, onMount: (bd, close) => {
        const again = () => { close(); autopostModal(); };
        const q = s => bd.querySelector(s);
        if (!can) return;
        q("#ap-save").onclick = () => { Autopost.setConfig({ start: q("#ap-start").value || cfg.start }); again(); };
        q("#ap-toggle").onclick = () => {
          const turnOn = !cfg.enabled, st = q("#ap-start").value || cfg.start;
          Autopost.setConfig({ enabled: turnOn, start: st });
          if (!turnOn) return again();
          const n = Autopost.buildPlan(UI.today()).filter(t => !t.locked).length;
          if (n > 0) UI.toast("ເປີດແລ້ວ — ມີ " + n + " ລາຍການຄ້າງ ກົດ ▶ ແລ່ນດຽວນີ້ ເມື່ອກວດແລ້ວ", "info");
          again();
        };
        q("#ap-days-save").onclick = () => { const pd = {}; bd.querySelectorAll("[data-pd]").forEach(s => { pd[s.dataset.pd] = Number(s.value) || 0; }); Autopost.setConfig({ post_day: pd }); UI.toast("ບັນທຶກວັນທີລົງບັນຊີແລ້ວ", "ok"); again(); };
        q("#ap-more-save").onclick = () => { Autopost.setConfig({ vat_close: q("#ap-vat").checked, ptax_rate: Math.max(0, Number(q("#ap-ptax").value) || 0), autolock_days: Math.max(0, Number(q("#ap-lock").value) || 0) }); UI.toast("ບັນທຶກແລ້ວ", "ok"); again(); };
        q("#ac-add").onclick = () => {
          const amt = Number(q("#ac-amt").value) || 0, name = q("#ac-name").value.trim();
          if (!name || amt <= 0) return UI.toast("ໃສ່ຊື່ ແລະ ຍອດ", "warn");
          Store.insert("accruals", { name, account: q("#ac-acct").value, amount: amt, active: true, start: Autopost.periodOf(UI.today()) }); again();
        };
        bd.querySelectorAll("[data-acc-del]").forEach(b => b.onclick = () => { Store.update("accruals", b.dataset.accDel, { active: false }); again(); });
        q("#ap-run").onclick = () => { const r = Autopost.run(UI.today()); UI.toast((r.locked ? "🔒 ລັອກງວດຮອດ " + r.locked + " · " : "") + "ບັນທຶກ " + r.posted.length + " · ຂ້າມ " + r.skipped.length + " · ຜິດພາດ " + r.errors.length + (r.errors[0] ? " (" + r.errors[0].error + ")" : ""), r.errors.length ? "warn" : "ok"); again(); };
      } });
  }

  function autopostOnOpen() {
    try {
      if (!Autopost.getConfig().enabled) return;
      const r = Autopost.run(UI.today());
      if (r.posted.length) UI.toast("Auto-Posting: ບັນທຶກໃຫ້ " + r.posted.length + " ລາຍການ", "ok");
      if (r.locked) UI.toast("🔒 ລັອກງວດບັນຊີຮອດ " + r.locked + " ອັດຕະໂນມັດ", "info");
      if (r.errors.length) UI.toast("Auto-Posting ມີ " + r.errors.length + " ລາຍການຜິດພາດ — ເບິ່ງທີ່ ຕັ້ງຄ່າ → Auto-Posting", "warn");
    } catch (e) { console.warn("Autopost:", e); }
  }

  /* ---------- Action centre: "what must I do today?" — first thing on the home screen ---------- */
  function actionCenter() {
    const r = currentRole(), t = UI.today(), cards = [];
    const add = (tone, ic, title, meta, verb, tool) => cards.push(`<div class="ac-card ${tone}"><div class="ac-ic">${ic}</div>
      <div class="ac-body"><div class="ac-title">${E(title)}</div><div class="ac-meta">${meta}</div></div>
      <button class="btn btn-primary" data-tool="${tool}">${E(verb)} →</button></div>`);
    try {
      if (allowed("procure")) {
        const q = Procure.queue(r);
        if (q.length) add("warn", "📋", "ຈັດຊື້ລໍທ່ານ " + q.length + " ລາຍການ", E(q.slice(0, 2).map(c => c.number + " " + c.purpose).join(" · ")), "ເປີດ", "procure");
      }
      if (allowed("requests")) {
        const rq = Flows.queue(r);
        if (rq.length) add("warn", "✍️", "ຄຳຂໍລໍທ່ານ " + rq.length + " ລາຍການ", E(rq.slice(0, 2).map(x => x.number + " " + x.purpose).join(" · ")), "ເປີດ", "requests");
        const od = Flows.overdueAdvances();
        if (od.length) add("danger", "⏰", "ເງິນສຳຮອງເກີນກຳນົດເຄລຍ " + od.length + " ໃບ", E(od.map(x => x.payee).join(", ")) + " · " + M(od.reduce((s, x) => s + Number(x.amount), 0)), "ເຄລຍ", "newclr");
      }
      { const rq = Cat.sees(r) ? Review.pending().length : 0; if (rq) add("warn", "🔎", "Journal ລໍກວດ " + rq + " ໃບ", "ພະນັກງານບັນທຶກແລ້ວ ລໍການເງິນ/ບັນຊີກວດ", "ເປີດ", "review"); }
      { const gq = Gate.queue(r); if (gq.length) add("warn", "✅", "ເອກະສານລໍທ່ານອະນຸມັດ " + gq.length + " ໃບ", E(gq.slice(0, 2).map(x => x.number + " " + Gate.def(x.type).label).join(" · ")), "ເປີດ", "gate"); }
      if (allowed("payroll") || canApprove()) {
        const pp = Store.where("payroll", p => p.status === "pending" && canApprovePayroll(p));
        if (pp.length) add("warn", "💼", "ເງິນເດືອນລໍອະນຸມັດ " + pp.map(p => p.period).join(", "), M(pp.reduce((s, p) => s + Number(p.net_total), 0)) + " ສຸດທິ", "ອະນຸມັດ", "payroll");
      }
      if (canApprove()) {
        const pi = Store.where("invoices", i => i.status === "pending").length, pb = Store.where("bills", b => b.status === "pending").length;
        if (pi) add("warn", "✍️", "Invoice ລໍອະນຸມັດ " + pi + " ໃບ", "ເກີນວົງເງິນ — ຕ້ອງໃຫ້ຜູ້ຈັດການກວດ", "ອະນຸມັດ", "invoices");
        if (pb) add("warn", "✍️", "Bill ລໍອະນຸມັດ " + pb + " ໃບ", "ເກີນວົງເງິນ — ຕ້ອງໃຫ້ຜູ້ຈັດການກວດ", "ອະນຸມັດ", "bills");
      }
      if (allowed("invoices")) {
        const od = Store.where("invoices", i => (i.status === "posted" || i.status === "partial") && i.due_date && i.due_date < t);
        if (od.length) add("danger", "⏰", "ລູກຄ້າຄ້າງເກີນກຳນົດ " + od.length + " ໃບ", M(od.reduce((s, i) => s + Number(i.total) - Number(i.paid || 0), 0)), "ຕິດຕາມ", "invoices");
      }
      if (allowed("bills")) {
        const soon = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
        const due = Store.where("bills", b => (b.status === "posted" || b.status === "partial") && b.due_date && b.due_date <= soon);
        if (due.length) add("", "💸", "ບິນຕ້ອງຈ່າຍພາຍໃນ 7 ວັນ " + due.length + " ໃບ", M(due.reduce((s, b) => s + Number(b.total) - Number(b.paid || 0), 0)), "ຈ່າຍ", "bills");
      }
      if (canApprove()) {
        const cfg = Autopost.getConfig(), ap = Autopost.buildPlan(t).filter(x => !x.locked);
        if (ap.length) add("", "⏱", (cfg.enabled ? "ລາຍການອັດຕະໂນມັດຄ້າງ " : "ລາຍການປະຈຳເດືອນລໍບັນທຶກ ") + ap.length, cfg.enabled ? "ຄ່າເສື່ອມ / ລ່ວງໜ້າ / Recurring" : "ເປີດ Auto-Posting ແລ້ວບໍ່ຕ້ອງກົດເອງອີກ", cfg.enabled ? "ແລ່ນ" : "ຕັ້ງຄ່າ", "autopost");
        const hi = Checks.scan(t).filter(x => x.sev === "high" && x.title.indexOf("ເງິນສຳຮອງ") === -1);
        if (hi.length) add("danger", "🔎", "ພົບຄວາມຜິດປົກກະຕິ " + hi.length + " ລາຍການ", E(hi.slice(0, 2).map(x => x.title).join(" · ")), "ກວດ", "anomaly");
        const rv = Store.where("guard_log", l => l.needs_review).length;
        if (rv) add("", "🛡", "ພະນັກງານຢືນຢັນຂ້າມຄຳເຕືອນ " + rv + " ລາຍການ", "ກວດເຫດຜົນ ແລ້ວກົດ ທົບທວນແລ້ວ", "ທົບທວນ", "guardlog");
      }
      if (allowed("banking")) {
        const ub = Store.where("bank_statements", x => !x.matched).length;
        if (ub) add("", "🏦", "ລາຍການທະນາຄານຄ້າງຈັບຄູ່ " + ub, "ຈັບຄູ່ອັດຕະໂນມັດ ຫຼື ລົງຄ່າທຳນຽມ", "ຈັບຄູ່", "recon");
      }
      if (allowed("procure")) {
        const low = Store.where("items", i => i.type === "stock" && Number(i.reorder_point) > 0 && Acc.stockQty(i.id) <= Number(i.reorder_point));
        if (low.length) add("warn", "📦", "ສິນຄ້າໃກ້ໝົດ " + low.length + " ລາຍການ", E(low.slice(0, 3).map(i => i.name).join(", ")), "ຂໍຊື້", "newpr");
      }
    } catch (e) { console.warn("actionCenter:", e); }
    const qa = [["🧾", "ອອກ Invoice", "invoice"], ["✍️", "ຄຳຂໍ / ເບີກເງິນ", "newreq"], ["📋", "ຂໍຊື້", "newpr"], ["💸", "ບັນທຶກຄ່າໃຊ້ຈ່າຍ", "qexp"]]
      .filter(([, , tool]) => (tool !== "newpr" || allowed("procure")) && (tool !== "invoice" || allowed("invoices")) && (tool !== "qexp" || allowed("bills")));
    return `<div class="section-title">ສິ່ງທີ່ຕ້ອງເຮັດມື້ນີ້ <span class="count ${cards.length ? "" : "zero"}">${cards.length}</span></div>
      ${cards.length ? `<div class="ac-list cols mb-5">${cards.join("")}</div>` : `<div class="ac-empty mb-5">✓ ບໍ່ມີວຽກຄ້າງ — ທຸກຢ່າງທັນເວລາ</div>`}
      <div class="quick-actions mb-6">${qa.map(([ic, t, tool]) => `<button class="qa" data-tool="${tool}"><span class="qa-ic">${ic}</span>${E(t)}</button>`).join("")}</div>`;
  }

  function guardLogModal() {
    const logs = Store.all("guard_log").sort((a, b) => b.ts.localeCompare(a.ts)).slice(0, 100);
    const prec = Store.all("precedents").sort((a, b) => b.ts.localeCompare(a.ts));
    const OUT = { approved: "ຜູ້ອະນຸມັດຢືນຢັນ", staff_override: "ພະນັກງານຢືນຢັນ (ລໍຖ້າທົບທວນ)", auto_precedent: "ຜ່ານຕາມ precedent" };
    UI.modal("🛡 Guard Log & Precedents", `
      <h4 class="font-semibold mb-2">Precedents ທີ່ຈື່ໄວ້ (${prec.length})</h4>
      <div class="overflow-x-auto mb-4"><table class="data"><thead><tr><th>ກົດ</th><th>ເຫດຜົນ</th><th>ໃຊ້ແລ້ວ</th><th>ໂດຍ</th><th></th></tr></thead><tbody>
      ${prec.map(p => `<tr><td>${E(p.rule)}<div class="hint">${E(p.msg)}</div></td><td>${E(p.reason)}</td><td class="num">${p.uses || 0}</td><td>${E(p.approved_by)}</td><td>${canApprove() ? `<button class="text-red-500" data-delp="${p.id}">ລຶບ</button>` : ""}</td></tr>`).join("") || '<tr><td colspan="5" class="hint">ຍັງບໍ່ມີ</td></tr>'}
      </tbody></table></div>
      <h4 class="font-semibold mb-2">ບັນທຶກການກວດ (100 ລ່າສຸດ)</h4>
      <div class="overflow-x-auto"><table class="data"><thead><tr><th>ເວລາ</th><th>ເອກະສານ</th><th>ຜົນ</th><th>ເຫດຜົນ</th></tr></thead><tbody>
      ${logs.map(l => `<tr class="${l.needs_review ? "bg-amber-50" : ""}"><td>${E(l.ts.slice(0, 16).replace("T", " "))}</td><td>${E(l.kind)} ${E(l.doc_ref)}<div class="hint">${E(l.findings)}</div></td><td>${E(OUT[l.outcome] || l.outcome)} (${E(l.role)})${l.needs_review && canApprove() ? `<div><button class="btn btn-ok btn-sm mt-1" data-rev="${l.id}">✓ ທົບທວນແລ້ວ</button></div>` : ""}</td><td>${E(l.reason)}</td></tr>`).join("") || '<tr><td colspan="4" class="hint">ຍັງບໍ່ມີ</td></tr>'}
      </tbody></table></div>`, { wide: true, onMount: (bd, close) => {
        bd.querySelectorAll("[data-delp]").forEach(b => b.onclick = () => { Store.remove("precedents", b.dataset.delp); close(); guardLogModal(); });
        bd.querySelectorAll("[data-rev]").forEach(b => b.onclick = () => { Store.update("guard_log", b.dataset.rev, { needs_review: false, reviewed_by: currentRole(), reviewed_at: new Date().toISOString() }); close(); guardLogModal(); });
      } });
  }
  function needsApproval(totalLak) { const l = getApprovalLimit(); return l > 0 && Number(totalLak) > l && !canApprove(); }

  /* ---------- 🛒 POS ຂາຍໜ້າຮ້ານ ---------- */
  function posCustomer() {
    let c = Store.where("customers", x => x.pos === 1)[0];
    if (!c) c = Store.insert("customers", { name: "ລູກຄ້າໜ້າຮ້ານ (POS)", pos: 1, terms: 0, currency: "LAK", credit_limit: 0, ar_account: "1200", status: "active", created_at: new Date().toISOString() });
    return c;
  }
  function pos() {
    const banks = Store.all("bank_accounts");
    const taxes = Store.all("taxcodes");
    const custs = Store.where("customers", c => c.pos !== 1);
    let cart = [], billDisc = 0, posCust = "";
    view().innerHTML = UI.pageHead("🛒 ຂາຍໜ້າຮ້ານ (POS)", "ກົດສິນຄ້າ → ຮັບເງິນ → ພິມໃບບິນ · ລົງບັນຊີ + ຕັດສະຕັອກອັດຕະໂນມັດ",
      `<button class="btn btn-ghost" id="pos-refund">↩ ຄືນສິນຄ້າ</button><button class="btn btn-ghost" id="pos-z">📊 ສະຫຼຸບຍອດມື້ນີ້</button>`) + `
      <div class="grid lg:grid-cols-3 gap-4">
        <div class="lg:col-span-2">
          <input id="pos-q" class="input mb-3" placeholder="🔍 ຄົ້ນຫາຊື່ ຫຼື SKU/ບາໂຄດ..." autocomplete="off">
          <div id="pos-grid" class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2"></div>
        </div>
        <div class="card p-4 flex flex-col" style="max-height:80vh">
          <div class="flex items-center justify-between mb-2"><h3 class="font-semibold">🧺 ກະຕ່າ</h3><button id="pos-clear" class="text-xs text-slate-400 hover:text-red-500">ລ້າງກະຕ່າ</button></div>
          <select id="pos-cust" class="input mb-2 text-sm"><option value="">👤 ລູກຄ້າຜ່ານໜ້າຮ້ານ (walk-in)</option>${custs.map(c => `<option value="${E(c.id)}">${E(c.name)}</option>`).join("")}</select>
          <div id="pos-cart" class="flex-1 overflow-y-auto mb-2" style="min-height:120px"></div>
          <div class="text-sm space-y-1 border-t border-slate-200 pt-2">
            <div class="flex justify-between"><span>ກ່ອນ VAT</span><b id="pos-sub">0 ₭</b></div>
            <div class="flex justify-between items-center"><span>ສ່ວນຫຼຸດບິນ</span><input id="pos-disc" class="input" type="text" inputmode="numeric" data-num placeholder="0" style="width:110px;height:32px;text-align:right"></div>
            <div class="flex justify-between"><span>VAT</span><b id="pos-vat">0 ₭</b></div>
            <div class="flex justify-between text-lg"><span>ລວມ</span><b id="pos-total" class="text-brand-700">0 ₭</b></div>
          </div>
          <div class="grid grid-cols-2 gap-2 mt-3">
            <div><label class="field">ຮັບເງິນ</label><input id="pos-recv" class="input" type="text" inputmode="numeric" data-num placeholder="0"></div>
            <div><label class="field">ເງິນທອນ</label><div id="pos-change" class="input bg-slate-50 font-bold text-green-700">0 ₭</div></div>
          </div>
          <div class="flex gap-1 mt-1">${[0, 50000, 100000, 200000, 500000].map(a => `<button class="btn btn-ghost btn-sm flex-1" data-quick="${a}" style="padding:4px 2px;font-size:11px">${a === 0 ? "ພໍດີ" : (a / 1000) + "ພ"}</button>`).join("")}</div>
          <div class="mt-2"><label class="field">ເຂົ້າບັນຊີ (ເງິນສົດ/ໂອນ/QR)</label><select id="pos-bank" class="input">${banks.map(b => `<option value="${b.id}">${E(b.name)}</option>`).join("")}</select></div>
          <button id="pos-pay" class="btn btn-primary mt-3 w-full" style="min-height:52px;font-size:17px">💰 ຊຳລະ & ພິມໃບບິນ</button>
        </div>
      </div>`;
    const grid = view().querySelector("#pos-grid"), cartEl = view().querySelector("#pos-cart"), qEl = view().querySelector("#pos-q");
    const recvEl = view().querySelector("#pos-recv"), chgEl = view().querySelector("#pos-change"), discEl = view().querySelector("#pos-disc");
    const allItems = () => Store.where("items", i => i.is_active !== 0);
    const totals = () => { const t = Acc.invoiceTotals(cart.map(c => ({ qty: c.qty, price: c.price, discount: 0, tax_code: c.tax_code }))); const dsc = Math.min(Math.max(billDisc, 0), t.subtotal); const ratio = t.subtotal > 0 ? (t.subtotal - dsc) / t.subtotal : 1; return { subtotal: t.subtotal, discount: dsc, vat: Acc.round(t.vat * ratio), total: Acc.round((t.subtotal - dsc) + t.vat * ratio) }; };
    const inCart = id => { const c = cart.find(x => x.item_id === id); return c ? c.qty : 0; };
    function renderGrid() {
      const q = (qEl.value || "").trim().toLowerCase();
      const list = allItems().filter(i => !q || (i.name || "").toLowerCase().includes(q) || (i.sku || "").toLowerCase().includes(q));
      grid.innerHTML = list.map(i => {
        const st = i.type === "stock" ? Acc.stockQty(i.id) : null;
        const out = st !== null && st - inCart(i.id) <= 0;
        return `<button class="card p-3 text-left ${out ? "" : "hover:border-brand-400"}" style="min-height:80px${out ? ";opacity:.45" : ""}" data-add="${i.id}" ${out ? "disabled" : ""}>
          <div class="font-semibold text-sm leading-snug">${E(i.name)}</div>
          <div class="hint mt-1">${M(i.sell_price)}${st !== null ? ` · ຄົງ ${st - inCart(i.id)}` : ""}</div></button>`;
      }).join("") || '<div class="text-slate-400 p-6 col-span-full text-center">ບໍ່ພົບສິນຄ້າ — ເພີ່ມສິນຄ້າທີ ສິນຄ້າຄົງເຫຼືອ</div>';
      grid.querySelectorAll("[data-add]").forEach(b => b.onclick = () => addToCart(b.dataset.add));
    }
    function addToCart(id) {
      const it = Store.get("items", id); if (!it) return;
      if (it.type === "stock" && Acc.stockQty(id) < inCart(id) + 1) return UI.toast("ສະຕັອກບໍ່ພໍ: " + it.name, "warn");
      const ex = cart.find(c => c.item_id === id);
      if (ex) ex.qty++; else cart.push({ item_id: id, qty: 1, price: Number(it.sell_price) || 0, tax_code: it.tax_code || (taxes[0] && taxes[0].id) });
      renderCart(); renderGrid();
    }
    function renderCart() {
      cartEl.innerHTML = cart.length ? cart.map((c, i) => { const it = Store.get("items", c.item_id) || {}; return `
        <div class="flex items-center gap-2 py-2 border-b border-slate-100 text-sm">
          <div class="flex-1"><div class="font-medium leading-snug">${E(it.name)}</div><div class="hint">${M(c.price)} × ${c.qty} = <b>${M(c.price * c.qty)}</b></div></div>
          <button class="btn btn-ghost btn-sm" style="min-width:36px" data-mn="${i}">−</button>
          <button class="btn btn-ghost btn-sm" style="min-width:36px" data-pl="${i}">+</button>
          <button class="text-red-500 px-1" data-rm="${i}">✕</button>
        </div>`; }).join("") : '<div class="text-slate-400 text-sm text-center py-8">ຍັງບໍ່ມີສິນຄ້າ — ກົດສິນຄ້າເບື້ອງຊ້າຍ</div>';
      const t = totals();
      view().querySelector("#pos-sub").textContent = M(t.subtotal);
      view().querySelector("#pos-vat").textContent = M(t.vat);
      view().querySelector("#pos-total").textContent = M(t.total);
      updChange();
      view().querySelector("#pos-count") && (view().querySelector("#pos-count").textContent = cart.reduce((s, c) => s + c.qty, 0));
      cartEl.querySelectorAll("[data-pl]").forEach(b => b.onclick = () => { const c = cart[+b.dataset.pl]; const it = Store.get("items", c.item_id); if (it.type === "stock" && Acc.stockQty(c.item_id) < c.qty + 1) return UI.toast("ສະຕັອກບໍ່ພໍ", "warn"); c.qty++; renderCart(); renderGrid(); });
      cartEl.querySelectorAll("[data-mn]").forEach(b => b.onclick = () => { const c = cart[+b.dataset.mn]; c.qty--; if (c.qty <= 0) cart.splice(+b.dataset.mn, 1); renderCart(); renderGrid(); });
      cartEl.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => { cart.splice(+b.dataset.rm, 1); renderCart(); renderGrid(); });
    }
    bindMoneyInput(recvEl); bindMoneyInput(discEl);
    function updChange() { const t = totals(); const r = numVal(recvEl.value); const ch = r - t.total; chgEl.textContent = M(ch); chgEl.style.color = ch < 0 ? "#b91c1c" : "#15803d"; }
    recvEl.addEventListener("input", updChange);
    discEl.addEventListener("input", () => { billDisc = numVal(discEl.value); renderCart(); });
    qEl.oninput = renderGrid;
    view().querySelector("#pos-cust").onchange = e => posCust = e.target.value;
    view().querySelector("#pos-clear").onclick = () => { if (!cart.length) return; UI.confirmDialog("ລ້າງກະຕ່າ?", () => { cart = []; billDisc = 0; discEl.value = ""; renderCart(); renderGrid(); }); };
    view().querySelectorAll("[data-quick]").forEach(b => b.onclick = () => { const a = +b.dataset.quick; recvEl.value = fmtNumStr(a === 0 ? Math.round(totals().total) : a); updChange(); });
    view().querySelector("#pos-refund").onclick = () => posRefundModal();
    view().querySelector("#pos-z").onclick = () => posZReport();
    view().querySelector("#pos-pay").onclick = () => {
      if (!cart.length) return UI.toast("ກະຕ່າຫວ່າງ — ເລືອກສິນຄ້າກ່ອນ", "warn");
      if (!banks.length) return UI.toast("ເພີ່ມບັນຊີທະນາຄານ/ເງິນສົດກ່ອນ (ໜ້າ ທະນາຄານ)", "warn");
      const t = totals();
      const recv = numVal(recvEl.value);
      if (recv < t.total) return UI.toast("ເງິນຮັບບໍ່ພໍ (ຕ້ອງ ≥ " + M(t.total) + ")", "warn");
      const cust = posCust ? Store.get("customers", posCust) : posCustomer();
      // ກະຈາຍສ່ວນຫຼຸດບິນລົງແຕ່ລະລາຍການ (ຕາມສັດສ່ວນ) ເພື່ອໃຫ້ COGS/VAT ຖືກ
      const gross = cart.reduce((s, c) => s + c.price * c.qty, 0);
      const inv = Store.insert("invoices", { number: Acc.nextNumber("INV", "invoices", UI.today()), customer_id: cust.id, date: UI.today(), due_date: UI.today(), currency: "LAK", fx_rate: 1, note: "POS" + (t.discount ? " ຫຼຸດ " + M(t.discount) : ""), status: "draft", paid: 0, created_at: new Date().toISOString() });
      cart.forEach(c => { const lineGross = c.price * c.qty; const lineDisc = gross > 0 ? Acc.round(t.discount * lineGross / gross) : 0; Store.insert("invoice_lines", { invoice_id: inv.id, item_id: c.item_id, qty: c.qty, price: c.price, discount: lineDisc, tax_code: c.tax_code }); });
      try { Acc.postInvoice(inv); } catch (e) { Store.remove("invoices", inv.id); Store.where("invoice_lines", l => l.invoice_id === inv.id).forEach(l => Store.remove("invoice_lines", l.id)); return UI.toast(e.message, "err"); }
      Acc.receivePayment({ invoice_id: inv.id, bank_id: view().querySelector("#pos-bank").value, amount: Number(Store.get("invoices", inv.id).total), date: UI.today() });
      Acc.audit("pos_sale", "invoices", inv.id, inv.number + " " + M(t.total));
      posReceiptPrint(inv, t, recv);
      UI.toast("✅ ຂາຍສຳເລັດ " + M(t.total) + " · ທອນ " + M(recv - t.total), "ok");
      cart = []; billDisc = 0; posCust = ""; recvEl.value = ""; discEl.value = ""; view().querySelector("#pos-cust").value = ""; renderCart(); renderGrid(); fableRefreshNotifs();
    };
    renderGrid(); renderCart();
  }
  // ຄືນສິນຄ້າ (refund) — ເລືອກໃບຂາຍ POS ມື້ນີ້ → void (ກັບ stock + ບັນຊີ + ຄືນເງິນ)
  function posRefundModal() {
    const today = UI.today();
    const sales = Store.where("invoices", i => i.note && i.note.indexOf("POS") === 0 && i.date === today && i.status !== "void");
    if (!sales.length) return UI.toast("ບໍ່ມີໃບຂາຍ POS ມື້ນີ້ໃຫ້ຄືນ", "warn");
    UI.modal("↩ ຄືນສິນຄ້າ (ໃບຂາຍ POS ມື້ນີ້)", `<p class="hint mb-2">ເລືອກໃບບິນທີ່ຈະຄືນ — ລະບົບຈະຄືນສະຕັອກ, ກັບລາຍການບັນຊີ ແລະ ຄືນເງິນ</p><table class="data"><thead><tr><th>ເລກບິນ</th><th>ເວລາ</th><th class="num">ຍອດ</th><th></th></tr></thead><tbody>${sales.map(s => `<tr><td>${E(s.number)}</td><td>${E((s.created_at || "").slice(11, 16))}</td><td class="num">${M(s.total)}</td><td><button class="btn btn-danger btn-sm" data-rf="${E(s.id)}">↩ ຄືນ</button></td></tr>`).join("")}</tbody></table>`,
      { wide: true, onMount: (body, close) => {
        body.querySelectorAll("[data-rf]").forEach(b => b.onclick = () => { const inv = Store.get("invoices", b.dataset.rf); UI.confirmDialog("ຄືນໃບ " + inv.number + " ຍອດ " + M(inv.total) + "? ຈະຄືນສະຕັອກ+ຄືນເງິນ", () => { try { Acc.voidInvoice(inv); Acc.audit("pos_refund", "invoices", inv.id, inv.number); close(); UI.toast("↩ ຄືນສິນຄ້າສຳເລັດ — ຄືນເງິນ " + M(inv.total), "ok"); if (location.hash === "#/pos") pos(); fableRefreshNotifs(); } catch (e) { UI.toast(e.message, "err"); } }); });
      }});
  }
  // ສະຫຼຸບຍອດຂາຍ POS ປະຈຳວັນ (Z-report)
  function posZReport(dateStr) {
    const day = dateStr || UI.today();
    const sales = Store.where("invoices", i => i.note && i.note.indexOf("POS") === 0 && i.date === day && i.status !== "void");
    const refunds = Store.where("invoices", i => i.note && i.note.indexOf("POS") === 0 && i.date === day && i.status === "void");
    const gross = sales.reduce((s, i) => s + Number(i.total), 0);
    const refundAmt = refunds.reduce((s, i) => s + Number(i.total), 0);
    // ຕໍ່ບັນຊີ (ຊ່ອງທາງຈ່າຍ)
    const byBank = {};
    sales.forEach(i => { Store.where("payments", p => p.ref_type === "INVOICE" && p.ref_id === i.id).forEach(p => { const bn = (Store.get("bank_accounts", p.bank_account) || {}).name || "?"; byBank[bn] = (byBank[bn] || 0) + Number(p.amount); }); });
    // ຂາຍດີ top items
    const itemQty = {};
    sales.forEach(i => Store.where("invoice_lines", l => l.invoice_id === i.id).forEach(l => { const nm = (Store.get("items", l.item_id) || {}).name || "?"; itemQty[nm] = (itemQty[nm] || 0) + Number(l.qty); }));
    const top = Object.entries(itemQty).sort((a, b) => b[1] - a[1]).slice(0, 5);
    UI.modal("📊 ສະຫຼຸບຍອດຂາຍ POS · " + day, `
      <div class="grid grid-cols-3 gap-3 mb-4">
        ${UI.kpi("ຈຳນວນບິນ", sales.length)}
        ${UI.kpi("ຍອດຂາຍ", M(gross), "", "#15803d")}
        ${UI.kpi("ຄືນສິນຄ້າ", M(refundAmt) + " (" + refunds.length + ")", "", refundAmt ? "#b91c1c" : "#64748b")}
      </div>
      <h3 class="font-semibold mb-2">💰 ຕາມຊ່ອງທາງຮັບເງິນ</h3>
      <table class="data mb-4"><tbody>${Object.entries(byBank).map(([k, v]) => `<tr><td>${E(k)}</td><td class="num">${M(v)}</td></tr>`).join("") || '<tr><td colspan=2 class="text-center text-slate-400 py-2">ບໍ່ມີ</td></tr>'}<tr class="font-bold bg-slate-50"><td>ສຸດທິ (ຫຼັງຄືນ)</td><td class="num">${M(gross - refundAmt)}</td></tr></tbody></table>
      <h3 class="font-semibold mb-2">🔥 ຂາຍດີ Top 5</h3>
      <table class="data"><tbody>${top.map(([k, v]) => `<tr><td>${E(k)}</td><td class="num">${v} ອັນ</td></tr>`).join("") || '<tr><td colspan=2 class="text-center text-slate-400 py-2">ບໍ່ມີ</td></tr>'}</tbody></table>
      <div class="flex justify-end mt-4"><button class="btn btn-primary" id="pz-print">🖨 ພິມສະຫຼຸບ</button></div>`,
      { wide: true, onMount: (body) => { body.querySelector("#pz-print").onclick = () => printHTML("ສະຫຼຸບ POS " + day, `<h2>ສະຫຼຸບຍອດຂາຍ POS</h2><p>ວັນທີ ${day}</p><p>ຈຳນວນບິນ: ${sales.length} · ຍອດຂາຍ: ${M(gross)} · ຄືນ: ${M(refundAmt)} · ສຸດທິ: ${M(gross - refundAmt)}</p><h3>ຕາມຊ່ອງທາງ</h3><table>${Object.entries(byBank).map(([k, v]) => `<tr><td>${k}</td><td class="r">${M(v)}</td></tr>`).join("")}</table>`); } });
  }
  function posReceiptPrint(inv, t, received) {
    const comp = Object.assign({}, Store.get("settings", "company") || {}, activeCompany() || {});
    const lines = Store.where("invoice_lines", l => l.invoice_id === inv.id);
    const rows = lines.map(l => { const it = Store.get("items", l.item_id) || {}; return `<tr><td>${E(it.name)}<br><span style="color:#555">${l.qty} × ${M(l.price)}</span></td><td class="r" style="vertical-align:bottom">${M(l.qty * l.price)}</td></tr>`; }).join("");
    const w2 = window.open("", "_blank", "width=340,height=600");
    if (!w2) return UI.toast("Browser ບລັອກ popup — ອະນຸຍາດ popup ເພື່ອພິມ", "warn");
    w2.document.write(`<html><head><title>${E(inv.number)}</title><style>
      body{font-family:'Noto Sans Lao',sans-serif;width:72mm;margin:0 auto;padding:8px;font-size:12px;color:#000;line-height:1.7}
      table{width:100%;border-collapse:collapse}td{padding:2px 0;border-bottom:1px dashed #ccc;font-size:12px}.r{text-align:right}
      .c{text-align:center}.b{font-weight:bold}hr{border:none;border-top:1px dashed #000;margin:6px 0}
    </style></head><body>
      <div class="c b" style="font-size:15px">${E(comp.name || "")}</div>
      <div class="c" style="font-size:11px">${E(comp.address || "")}${comp.phone ? "<br>ໂທ " + E(comp.phone) : ""}${comp.tin ? "<br>TIN " + E(comp.tin) : ""}</div>
      <hr><div>ໃບບິນ: <b>${E(inv.number)}</b><br>ວັນທີ: ${UI.fmtDate(inv.date)} ${new Date().toTimeString().slice(0, 5)}</div><hr>
      <table>${rows}</table><hr>
      <table><tr><td style="border:none">ກ່ອນ VAT</td><td class="r" style="border:none">${M(t.subtotal)}</td></tr>
      ${t.discount ? `<tr><td style="border:none">ສ່ວນຫຼຸດ</td><td class="r" style="border:none">-${M(t.discount)}</td></tr>` : ""}
      <tr><td style="border:none">VAT</td><td class="r" style="border:none">${M(t.vat)}</td></tr>
      <tr><td style="border:none" class="b">ລວມ</td><td class="r b" style="border:none;font-size:15px">${M(t.total)}</td></tr>
      <tr><td style="border:none">ຮັບເງິນ</td><td class="r" style="border:none">${M(received)}</td></tr>
      <tr><td style="border:none">ເງິນທອນ</td><td class="r" style="border:none">${M(received - t.total)}</td></tr></table>
      <hr><div class="c">ຂອບໃຈທີ່ອຸດໜູນ 🙏<br>${E(comp.name || "")}</div>
    </body></html>`);
    w2.document.close(); setTimeout(() => { try { w2.print(); } catch (e) {} }, 350);
  }

  /* ================= 📁 ໂມດູນຈັດການເອກະສານ (DMS) v1.3 ================= */
  const DOC_MAX_FILE = 2 * 1024 * 1024;      // 2MB/ໄຟລ໌ (demo mode)
  const DOC_STORE_WARN = 4 * 1024 * 1024;    // ເຕືອນເມື່ອລວມເກີນ 4MB
  const DOC_REF_TYPES = [["", "— ບໍ່ລິ້ງ —"], ["invoices", "Invoice"], ["bills", "Bill"], ["purchase_orders", "PO"], ["customers", "ລູກຄ້າ"], ["vendors", "ຜູ້ສະໜອງ"], ["employees", "ພະນັກງານ"], ["journal_entries", "JE"]];
  const docExt = n => (String(n || "").split(".").pop() || "").toLowerCase();
  const DOC_ICONS = { pdf: "📕", doc: "📘", docx: "📘", xls: "📗", xlsx: "📗", csv: "📗", ppt: "📙", pptx: "📙", png: "🖼", jpg: "🖼", jpeg: "🖼", gif: "🖼", webp: "🖼", txt: "📄", zip: "🗜", svg: "🖼" };
  const docIcon = n => DOC_ICONS[docExt(n)] || "📄";
  const docSizeFmt = b => { b = Number(b) || 0; return b >= 1048576 ? (b / 1048576).toFixed(1) + " MB" : b >= 1024 ? (b / 1024).toFixed(1) + " KB" : b + " B"; };
  const DOC_STATUS_LABEL = { draft: "ຮ່າງ", pending: "⏳ ລໍອະນຸມັດ", revision: "✎ ຕ້ອງການແກ້ໄຂ", approved: "✅ ອະນຸມັດແລ້ວ", published: "📢 ເຜີຍແຜ່", rejected: "✕ ຕີກັບ" };
  const DOC_STATUS_COLOR = { draft: "gray", pending: "amber", revision: "amber", approved: "green", published: "blue", rejected: "red" };
  const docBadge = s => `<span class="badge ${DOC_STATUS_COLOR[s] || "gray"}">${E(DOC_STATUS_LABEL[s] || s)}</span>`;
  function docFileGet(id) { try { return localStorage.getItem("laobooks_docfile_" + id); } catch (e) { return null; } }
  function docFileSet(id, dataUrl) { try { localStorage.setItem("laobooks_docfile_" + id, dataUrl); return true; } catch (e) { return false; } }
  function docFileDel(id) { try { localStorage.removeItem("laobooks_docfile_" + id); } catch (e) {} }
  function docStoreUsed() { let t = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf("laobooks_docfile_") === 0) t += (localStorage.getItem(k) || "").length; } } catch (e) {} return t; }
  function docRefName(d) {
    if (!d.ref_type || !d.ref_id) return "";
    const r = Store.get(d.ref_type, d.ref_id); if (!r) return "";
    return r.number || r.name || d.ref_id;
  }
  function docsFor(refType, refId) { return Store.where("documents", x => x.ref_type === refType && x.ref_id === refId); }
  // status machine — ທຸກການປ່ຽນສະຖານະຜ່ານທາງດຽວ + ກວດສິດ + ໂຊ່ອະນຸມັດຫຼາຍຂັ້ນ
  // d.approvers = ["Accountant","Manager"] (ລຳດັບຂັ້ນ) · d.approval_step = ຂັ້ນປັດຈຸບັນ (0-based)
  function docCurrentApprover(d) { const ch = d.approvers && d.approvers.length ? d.approvers : null; if (!ch) return null; return ch[d.approval_step || 0] || null; }
  function docCanApproveThis(d) {
    if (canApprove()) return true; // Admin/Manager ອະນຸມັດໄດ້ທຸກຂັ້ນ
    const cur = docCurrentApprover(d);
    return cur && cur === currentRole();
  }
  function docSetStatus(id, to, note) {
    const d = Store.get("documents", id); if (!d) return false;
    const from = d.status || "draft";
    const ALLOWED = { "draft>pending": 1, "revision>pending": 1, "rejected>pending": 1, "pending>approved": 1, "pending>revision": 1, "pending>rejected": 1, "approved>published": 1 };
    if (!ALLOWED[from + ">" + to]) { UI.toast("ປ່ຽນສະຖານະ " + (DOC_STATUS_LABEL[from] || from) + " → " + (DOC_STATUS_LABEL[to] || to) + " ບໍ່ໄດ້", "warn"); return false; }
    // ສິດອະນຸມັດ/ຕີກັບ/ຂໍແກ້ໄຂ: ຕ້ອງເປັນຜູ້ອະນຸມັດຂັ້ນປັດຈຸບັນ ຫຼື Manager/Admin
    if ((to === "approved" || to === "rejected" || to === "revision" || to === "published") && !docCanApproveThis(d)) {
      const cur = docCurrentApprover(d);
      UI.toast(cur ? "ຂັ້ນນີ້ຕ້ອງ " + cur + " ອະນຸມັດ" : "ສະເພາະ Manager/Admin", "warn"); return false;
    }
    const upd = { status: to, updated_at: new Date().toISOString() };
    if (to === "pending") { upd.revision_note = ""; if (from === "draft" || from === "rejected") upd.approval_step = 0; }
    if (to === "revision") upd.revision_note = note || "ກະລຸນາແກ້ໄຂ ແລ້ວສົ່ງຄືນ";
    if (to === "rejected") upd.revision_note = note || "";
    if (to === "approved") {
      // ໂຊ່ຫຼາຍຂັ້ນ: ຖ້າຍັງມີຂັ້ນຕໍ່ໄປ → ຄ້າງ pending ໄປຂັ້ນຖັດໄປ
      const ch = d.approvers && d.approvers.length ? d.approvers : null;
      const step = d.approval_step || 0;
      if (ch && step < ch.length - 1) {
        upd.status = "pending"; upd.approval_step = step + 1;
        Store.update("documents", id, upd);
        Acc.audit("doc_approve_step", "documents", id, d.name + " ຂັ້ນ " + (step + 1) + "/" + ch.length);
        UI.toast("✅ ຜ່ານຂັ້ນ " + (step + 1) + " — ສົ່ງຕໍ່ໃຫ້ " + ch[step + 1] + " ອະນຸມັດ", "ok");
        fableRefreshNotifs(); return true;
      }
      upd.approved_by = currentRole(); upd.approved_at = new Date().toISOString();
    }
    Store.update("documents", id, upd);
    Acc.audit("doc_" + to, "documents", id, d.name);
    fableRefreshNotifs();
    return true;
  }
  function docCanDelete(d) { return canApprove() || ((d.status === "draft" || d.status === "revision") && d.created_role === currentRole()); }

  /* ---------- ອັບໂຫລດ ---------- */
  function docUploadModal(preset) {
    preset = preset || {};
    const folders = Store.all("doc_folders");
    const refOpts = t => (Store.all(t) || []).slice(0, 400).map(r => `<option value="${E(r.id)}">${E(r.number || r.name || r.id)}</option>`).join("");
    UI.modal("⬆ ອັບໂຫລດເອກະສານ", `
      <input type="file" id="du-file" multiple class="input mb-3">
      <div class="grid grid-cols-2 gap-3">
        <div><label class="field">ໂຟນເດີ</label><select class="input" id="du-folder"><option value="__auto" ${preset.folder_id ? "" : "selected"}>🗂 ອັດຕະໂນມັດ (ຕາມປະເພດ + ເດືອນ)</option><option value="">— ບໍ່ມີໂຟນເດີ —</option>${dcFolderOpts().map(f => `<option value="${E(f.value)}" ${preset.folder_id === f.value ? "selected" : ""}>${E(f.label)}</option>`).join("")}</select></div>
        <div><label class="field">Tags (ຄັ່ນດ້ວຍ ,)</label><input class="input" id="du-tags" placeholder="ສັນຍາ, HR, 2026" value="${E(preset.tags || "")}"></div>
        <div class="col-span-2"><label class="field">ຄຳອະທິບາຍ (ທາງເລືອກ)</label><textarea class="input" id="du-desc" rows="2" placeholder="ສະຫຼຸບເນື້ອໃນ / ວັດຖຸປະສົງ...">${E(preset.description || "")}</textarea></div>
        <div><label class="field">ລິ້ງໃສ່ໂມດູນ</label><select class="input" id="du-reftype">${DOC_REF_TYPES.map(r => `<option value="${r[0]}" ${preset.ref_type === r[0] ? "selected" : ""}>${E(r[1])}</option>`).join("")}</select></div>
        <div><label class="field">ເອກະສານອ້າງອີງ</label><select class="input" id="du-refid"></select></div>
        <div class="col-span-2"><label class="field">ຂະບວນການອະນຸມັດ (Workflow)</label>
          <select class="input" id="du-wf"><option value="">— ກຳນົດເອງ / Manager-Admin —</option>${Store.where("workflows", w => w.active !== 0).map(w => `<option value="${E(w.id)}">${E(w.name)} (${wfSteps(w).length} ຂັ້ນ)</option>`).join("")}</select></div>
        <div class="col-span-2"><label class="field">ຫຼື ກຳນົດໂຊ່ເອງ (ຄັ່ນ , — ວ່າງ = Manager/Admin)</label>
          <input class="input" id="du-chain" placeholder="ຕົວຢ່າງ: Accountant, Manager" value="${E((preset.approvers || []).join(", "))}">
          <p class="hint mt-1">ເລືອກ Workflow ຂ້າງເທິງ ຫຼື ພິມບົດບາດເອງ — ຜ່ານຂັ້ນ 1 ຈຶ່ງໄປຂັ້ນ 2. ຈັດການ Workflow ທີ ເອກະສານ → ຂະບວນການ</p></div>
      </div>
      <p class="hint mt-2">Demo Mode: ສູງສຸດ 2MB/ໄຟລ໌ · ໃຊ້ແລ້ວ ${docSizeFmt(docStoreUsed())} / ~4.5MB${Store.mode === "cloud" ? " · Cloud: ໄຟລ໌ຂຶ້ນ Google Drive" : ""}</p>
      <div class="flex justify-end gap-2 mt-4"><button class="btn btn-ghost" data-cancel>ຍົກເລີກ</button><button class="btn btn-primary" id="du-go">⬆ ອັບໂຫລດ</button></div>`,
      { onMount: (body, close) => {
        const rt = body.querySelector("#du-reftype"), ri = body.querySelector("#du-refid");
        const fillRef = () => { ri.innerHTML = rt.value ? `<option value="">— ເລືອກ —</option>` + refOpts(rt.value) : `<option value="">—</option>`; if (preset.ref_id) ri.value = preset.ref_id; };
        rt.onchange = fillRef; fillRef();
        body.querySelector("[data-cancel]").onclick = close;
        body.querySelector("#du-go").onclick = () => {
          const files = body.querySelector("#du-file").files;
          if (!files || !files.length) return UI.toast("ເລືອກໄຟລ໌ກ່ອນ", "warn");
          let done = 0, failed = 0, pending = files.length;
          Array.from(files).forEach(f => {
            if (f.size > DOC_MAX_FILE && Store.mode !== "cloud") { failed++; pending--; UI.toast(f.name + " ໃຫຍ່ເກີນ 2MB", "warn"); if (!pending) finish(); return; }
            const rd = new FileReader();
            rd.onload = () => {
              const wfSel = body.querySelector("#du-wf").value;
              let chain;
              if (wfSel) { const w = Store.get("workflows", wfSel); chain = wfSteps(w).map(s => s.role); }
              else chain = body.querySelector("#du-chain").value.split(",").map(s => s.trim()).filter(Boolean);
              const doc = Store.insert("documents", {
                name: f.name, size: f.size, mime: f.type || "application/octet-stream",
                folder_id: dcPickFolder(body.querySelector("#du-folder").value, rt.value),
                tags: body.querySelector("#du-tags").value.split(",").map(s => s.trim()).filter(Boolean).join(","),
                description: body.querySelector("#du-desc").value.trim(),
                ref_type: rt.value || "", ref_id: rt.value ? (ri.value || "") : "",
                approvers: chain, approval_step: 0, revision_note: "",
                status: "draft", created_role: currentRole(), drive_url: "", drive_dl: "",
                created_at: new Date().toISOString(), updated_at: new Date().toISOString()
              });
              if (Store.mode === "cloud") {
                const b64 = String(rd.result).split(",")[1] || "";
                Store.cloudCall("uploadFile", { name: f.name, mime: f.type, b64 })
                  .then(d => Store.update("documents", doc.id, { drive_url: d.url, drive_dl: d.download }))
                  .catch(e2 => UI.toast("Drive upload ຜິດພາດ: " + e2.message, "err"));
                done++;
              } else {
                if (docFileSet(doc.id, rd.result)) done++;
                else { Store.remove("documents", doc.id); failed++; UI.toast("ບ່ອນເກັບເຕັມ! ລຶບເອກະສານເກົ່າ ຫຼື ເຊື່ອມ Google Sheet", "err"); }
              }
              Acc.audit("doc_upload", "documents", doc.id, f.name);
              pending--; if (!pending) finish();
            };
            rd.onerror = () => { failed++; pending--; if (!pending) finish(); };
            rd.readAsDataURL(f);
          });
          function finish() {
            close();
            if (done) UI.toast("ອັບໂຫລດສຳເລັດ " + done + " ໄຟລ໌" + (failed ? " · ຜິດພາດ " + failed : ""), failed ? "warn" : "ok");
            if (location.hash === "#/docs") docs(); fableRefreshNotifs();
            if (docStoreUsed() > DOC_STORE_WARN) UI.toast("⚠️ ບ່ອນເກັບໄຟລ໌ໃກ້ເຕັມ (" + docSizeFmt(docStoreUsed()) + ") — ແນະນຳເຊື່ອມ Google Sheet/Drive", "warn");
          }
        };
      }});
  }

  /* ---------- Preview / Download ---------- */
  function docDownload(d) {
    if (d.drive_dl || d.drive_url) { window.open(d.drive_dl || d.drive_url, "_blank"); return; }
    const data = docFileGet(d.id);
    if (!data) return UI.toast("ບໍ່ພົບໄຟລ໌ (ອາດຖືກລຶບຈາກ browser ນີ້)", "err");
    const a = document.createElement("a"); a.href = data; a.download = d.name; a.click();
    Acc.audit("doc_download", "documents", d.id, d.name);
  }
  function docPreview(d) {
    if (d.auto) { location.hash = Filing.where(d.ref_type) || "#/hub"; return; }
    if (d.drive_url && !docFileGet(d.id)) { window.open(d.drive_url, "_blank"); return; }
    const data = docFileGet(d.id);
    if (!data) return UI.toast("ບໍ່ພົບໄຟລ໌", "err");
    const ext = docExt(d.name);
    let inner;
    if (["png", "jpg", "jpeg", "gif", "webp"].indexOf(ext) !== -1) inner = `<img src="${data}" style="max-width:100%;max-height:65vh;display:block;margin:0 auto;border-radius:8px">`;
    else if (ext === "pdf") inner = `<iframe src="${data}" style="width:100%;height:65vh;border:none;border-radius:8px" sandbox="allow-same-origin"></iframe>`;
    else if (ext === "txt" || ext === "csv") { let txt = ""; try { txt = decodeURIComponent(escape(atob(String(data).split(",")[1] || ""))); } catch (e) { txt = "(ອ່ານບໍ່ໄດ້)"; } inner = `<pre style="max-height:60vh;overflow:auto;background:#f8fafc;padding:12px;border-radius:8px;font-size:12px;white-space:pre-wrap">${E(txt.slice(0, 20000))}</pre>`; }
    else inner = `<div class="text-center py-10 text-slate-500">${docIcon(d.name)} ${E(d.name)}<br><span class="hint">ບໍ່ຮອງຮັບ preview ປະເພດນີ້ — ກົດດາວໂຫລດ</span></div>`;
    UI.modal("👁 " + d.name, inner + `<div class="flex justify-end mt-3"><button class="btn btn-primary" id="dp-dl">⬇ ດາວໂຫລດ</button></div>`,
      { wide: true, onMount: (body) => { body.querySelector("#dp-dl").onclick = () => docDownload(d); } });
  }

  /* ---------- ແກ້ໄຂ metadata ---------- */
  function docEditModal(d) {
    const folders = Store.all("doc_folders");
    formModal("✎ ແກ້ໄຂເອກະສານ", [
      { name: "name", label: "ຊື່ໄຟລ໌", col: "col-span-2" },
      { name: "description", label: "ຄຳອະທິບາຍ", type: "textarea", col: "col-span-2" },
      { name: "folder_id", label: "ໂຟນເດີ", type: "select", options: [{ value: "", label: "— ບໍ່ມີ —" }].concat(dcFolderOpts()), col: "col-span-1" },
      { name: "tags", label: "Tags (ຄັ່ນ ,)", col: "col-span-1" },
      { name: "chain", label: "ໂຊ່ອະນຸມັດ (ຄັ່ນ , — ວ່າງ = Manager/Admin)", col: "col-span-2" }
    ], { name: d.name, description: d.description || "", folder_id: d.folder_id || "", tags: d.tags || "", chain: (d.approvers || []).join(", ") }, (v, close) => {
      if (!v.name.trim()) return UI.toast("ໃສ່ຊື່", "warn");
      const chain = String(v.chain || "").split(",").map(s => s.trim()).filter(Boolean);
      Store.update("documents", d.id, { name: v.name.trim(), description: String(v.description || "").trim(), folder_id: v.folder_id, tags: String(v.tags || "").split(",").map(s => s.trim()).filter(Boolean).join(","), approvers: chain, updated_at: new Date().toISOString() });
      Acc.audit("doc_edit", "documents", d.id, v.name); close(); docs();
    });
  }
  // ໃຊ້ໃນ bulk (ບໍ່ toast ຕໍ່ອັນ)
  function docSetStatusSilent(id, to) { const d = Store.get("documents", id); if (!d) return false; const st = d.status || "draft"; if (["draft", "revision", "rejected"].indexOf(st) === -1 || to !== "pending") return false; Store.update("documents", id, { status: "pending", approval_step: 0, revision_note: "", updated_at: new Date().toISOString() }); Acc.audit("doc_pending", "documents", id, d.name); return true; }

  /* ================= 🏷 ໜ້າຈັດການ Tags ================= */
  function tagsPage() {
    const all = Store.all("documents");
    const usage = {};
    all.forEach(d => String(d.tags || "").split(",").map(s => s.trim()).filter(Boolean).forEach(t => usage[t] = (usage[t] || 0) + 1));
    // ລວມ tag ທີ່ບໍ່ໄດ້ໃຊ້ (ເກັບໃນ doc_folders? ບໍ່ — ໃຊ້ settings key)
    let standalone = []; try { standalone = JSON.parse(localStorage.getItem("laobooks_tags") || "[]"); } catch (e) {}
    standalone.forEach(t => { if (!(t in usage)) usage[t] = 0; });
    const names = Object.keys(usage).sort();
    view().innerHTML = UI.pageHead("🏷 ຈັດການ Tags", "ໃຊ້ຈັດໝວດ ແລະ ຄົ້ນຫາເອກະສານ · ມີ " + names.length + " tags",
      `<button class="btn btn-ghost" id="tg-back">← ກັບເອກະສານ</button><button class="btn btn-primary" id="tg-add">+ ສ້າງ Tag</button>`) +
      (names.length ? `<div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">${names.map(t => `
        <div class="card p-4 flex items-center gap-3">
          <span class="text-xl">🏷</span>
          <div class="flex-1 min-w-0"><div class="font-medium truncate">${E(t)}</div><div class="hint">${usage[t]} ເອກະສານ</div></div>
          <button class="btn btn-ghost btn-sm" data-tgview="${E(t)}">ເບິ່ງ</button>
          <button class="btn btn-ghost btn-sm" data-tgren="${E(t)}">✎</button>
          <button class="btn btn-ghost btn-sm text-red-500" data-tgdel="${E(t)}">🗑</button>
        </div>`).join("")}</div>` : `<div class="card p-10 text-center text-slate-400">ຍັງບໍ່ມີ Tag — ກົດ + ສ້າງ Tag</div>`);
    const v = view();
    v.querySelector("#tg-back").onclick = () => location.hash = "#/docs";
    v.querySelector("#tg-add").onclick = () => formModal("+ ສ້າງ Tag", [{ name: "name", label: "ຊື່ Tag", col: "col-span-2" }], {}, (d2, close) => {
      const nm = String(d2.name || "").trim(); if (!nm) return UI.toast("ໃສ່ຊື່", "warn");
      if (nm in usage) return UI.toast("ມີ tag ນີ້ແລ້ວ", "warn");
      let st = []; try { st = JSON.parse(localStorage.getItem("laobooks_tags") || "[]"); } catch (e) {}
      if (st.indexOf(nm) === -1) st.push(nm); try { localStorage.setItem("laobooks_tags", JSON.stringify(st)); } catch (e) {}
      close(); tagsPage();
    });
    v.querySelectorAll("[data-tgview]").forEach(b => b.onclick = () => { docFilter = { folder: "all", status: "", tag: b.dataset.tgview, q: "", ext: "", from: "", to: "" }; location.hash = "#/docs"; });
    v.querySelectorAll("[data-tgren]").forEach(b => b.onclick = () => { const old = b.dataset.tgren; formModal("✎ ປ່ຽນຊື່ Tag", [{ name: "name", label: "ຊື່ໃໝ່", col: "col-span-2" }], { name: old }, (d2, close) => {
      const nn = String(d2.name || "").trim(); if (!nn || nn === old) return close();
      all.forEach(d => { const ts = String(d.tags || "").split(",").map(s => s.trim()).filter(Boolean); const i = ts.indexOf(old); if (i !== -1) { ts[i] = nn; Store.update("documents", d.id, { tags: [...new Set(ts)].join(",") }); } });
      try { let st = JSON.parse(localStorage.getItem("laobooks_tags") || "[]"); st = st.map(x => x === old ? nn : x); localStorage.setItem("laobooks_tags", JSON.stringify([...new Set(st)])); } catch (e) {}
      close(); tagsPage(); UI.toast("ປ່ຽນຊື່ແລ້ວ", "ok");
    }); });
    v.querySelectorAll("[data-tgdel]").forEach(b => b.onclick = () => { const t = b.dataset.tgdel; UI.confirmDialog("ລຶບ tag \"" + t + "\" ອອກຈາກ " + (usage[t] || 0) + " ເອກະສານ?", () => {
      all.forEach(d => { const ts = String(d.tags || "").split(",").map(s => s.trim()).filter(x => x && x !== t); Store.update("documents", d.id, { tags: ts.join(",") }); });
      try { let st = JSON.parse(localStorage.getItem("laobooks_tags") || "[]"); st = st.filter(x => x !== t); localStorage.setItem("laobooks_tags", JSON.stringify(st)); } catch (e) {}
      tagsPage(); UI.toast("ລຶບ tag ແລ້ວ", "ok");
    }); });
  }

  /* ================= 📢 ໂມດູນແຈ້ງການ + ຢືນຢັນຮັບຊາບ ================= */
  function announceAckStatus(a) {
    const acks = Store.where("announcement_acks", x => x.announcement_id === a.id);
    return { acks, count: acks.length, mine: acks.some(x => x.role === currentRole()) };
  }
  function announcePage() {
    const list = Store.all("announcements").sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
    const roles = Object.keys(ROLE_PERMS);
    view().innerHTML = UI.pageHead("📢 ແຈ້ງການ", "ແຈ້ງການພາຍໃນ · ຕ້ອງກົດ 'ຮັບຊາບແລ້ວ' ເພື່ອຢືນຢັນ",
      `<button class="btn btn-ghost" id="an-back">← ກັບເອກະສານ</button>${canApprove() ? `<button class="btn btn-primary" id="an-add">+ ອອກແຈ້ງການ</button>` : ""}`) +
      (list.length ? `<div class="space-y-3">${list.map(a => {
        const st = announceAckStatus(a);
        const need = (a.audience && a.audience.length) ? a.audience : roles;
        const pct = need.length ? Math.round(st.count / need.length * 100) : 0;
        return `<div class="card p-4">
          <div class="flex items-start justify-between gap-3">
            <div class="flex-1 min-w-0"><div class="font-semibold">📢 ${E(a.title)}</div><div class="text-sm text-slate-600 mt-1" style="white-space:pre-wrap">${E(a.body || "")}</div>
            ${a.doc_id ? (() => { const dd = Store.get("documents", a.doc_id); return dd ? `<button class="btn btn-ghost btn-sm mt-2" data-anview="${E(a.doc_id)}">📎 ${E(dd.name)}</button>` : ""; })() : ""}
            <div class="hint mt-2">ໂດຍ ${E(a.created_role || "")} · ${UI.fmtDate(a.created_at)} · ຮັບຊາບ ${st.count}/${need.length} (${pct}%)</div></div>
            <div class="text-right">${st.mine ? '<span class="badge green">✓ ຮັບຊາບແລ້ວ</span>' : `<button class="btn btn-primary btn-sm" data-anack="${E(a.id)}">✋ ຮັບຊາບແລ້ວ</button>`}
            ${canApprove() ? `<div class="mt-2"><button class="btn btn-ghost btn-sm" data-anwho="${E(a.id)}">ໃຜຮັບຊາບ</button><button class="btn btn-ghost btn-sm text-red-500" data-andel="${E(a.id)}">🗑</button></div>` : ""}</div>
          </div>
          <div class="mt-2 h-1.5 bg-slate-100 rounded overflow-hidden"><div style="width:${pct}%;height:100%;background:#0abab5"></div></div>
        </div>`;
      }).join("")}</div>` : `<div class="card p-10 text-center text-slate-400">ຍັງບໍ່ມີແຈ້ງການ${canApprove() ? " — ກົດ + ອອກແຈ້ງການ" : ""}</div>`);
    const v = view();
    v.querySelector("#an-back").onclick = () => location.hash = "#/docs";
    const add = v.querySelector("#an-add"); if (add) add.onclick = () => announceCreateModal();
    v.querySelectorAll("[data-anack]").forEach(b => b.onclick = () => {
      const aid = b.dataset.anack;
      if (Store.where("announcement_acks", x => x.announcement_id === aid && x.role === currentRole()).length) return;
      Store.insert("announcement_acks", { announcement_id: aid, role: currentRole(), user: "Taow", ts: new Date().toISOString() });
      Acc.audit("ack", "announcements", aid, (Store.get("announcements", aid) || {}).title || "");
      UI.toast("✓ ຮັບຊາບແລ້ວ — ຂອບໃຈ", "ok"); announcePage(); fableRefreshNotifs();
    });
    v.querySelectorAll("[data-anview]").forEach(b => b.onclick = () => { const dd = Store.get("documents", b.dataset.anview); if (dd) docPreview(dd); });
    v.querySelectorAll("[data-anwho]").forEach(b => b.onclick = () => { const a = Store.get("announcements", b.dataset.anwho); const st = announceAckStatus(a); const need = (a.audience && a.audience.length) ? a.audience : Object.keys(ROLE_PERMS); UI.modal("ສະຖານະຮັບຊາບ · " + a.title, `<table class="data"><thead><tr><th>ບົດບາດ</th><th>ສະຖານະ</th><th>ເວລາ</th></tr></thead><tbody>${need.map(r => { const ac = st.acks.find(x => x.role === r); return `<tr><td>${E(r)}</td><td>${ac ? '<span class="badge green">✓ ຮັບຊາບ</span>' : '<span class="badge amber">ຍັງ</span>'}</td><td>${ac ? E((ac.ts || "").slice(0, 16).replace("T", " ")) : "-"}</td></tr>`; }).join("")}</tbody></table>`, { wide: true }); });
    v.querySelectorAll("[data-andel]").forEach(b => b.onclick = () => UI.confirmDialog("ລຶບແຈ້ງການນີ້?", () => { Store.where("announcement_acks", x => x.announcement_id === b.dataset.andel).forEach(x => Store.remove("announcement_acks", x.id)); Store.remove("announcements", b.dataset.andel); announcePage(); fableRefreshNotifs(); }));
  }
  function announceCreateModal() {
    const roles = Object.keys(ROLE_PERMS);
    const pubDocs = Store.where("documents", d => d.status === "published" || d.status === "approved");
    UI.modal("📢 ອອກແຈ້ງການໃໝ່", `
      <div class="space-y-3">
        <div><label class="field">ຫົວຂໍ້</label><input class="input" id="an-title"></div>
        <div><label class="field">ເນື້ອໃນ</label><textarea class="input" id="an-body" rows="4"></textarea></div>
        <div><label class="field">ແນບເອກະສານ (ທາງເລືອກ — ສະເພາະທີ່ອະນຸມັດ/ເຜີຍແຜ່)</label><select class="input" id="an-doc"><option value="">— ບໍ່ແນບ —</option>${pubDocs.map(d => `<option value="${E(d.id)}">${E(d.name)}</option>`).join("")}</select></div>
        <div><label class="field">ຕ້ອງໃຫ້ໃຜຮັບຊາບ (ວ່າງ = ທຸກຄົນ)</label><div class="flex flex-wrap gap-2" id="an-aud">${roles.map(r => `<label class="badge gray" style="cursor:pointer"><input type="checkbox" value="${r}" style="margin-right:4px">${E(r)}</label>`).join("")}</div></div>
      </div>
      <div class="flex justify-end gap-2 mt-4"><button class="btn btn-ghost" data-cancel>ຍົກເລີກ</button><button class="btn btn-primary" id="an-go">📢 ອອກແຈ້ງການ</button></div>`,
      { wide: true, onMount: (body, close) => {
        body.querySelector("[data-cancel]").onclick = close;
        body.querySelector("#an-go").onclick = () => {
          const title = body.querySelector("#an-title").value.trim();
          if (!title) return UI.toast("ໃສ່ຫົວຂໍ້", "warn");
          const aud = [...body.querySelectorAll("#an-aud input:checked")].map(c => c.value);
          Store.insert("announcements", { title, body: body.querySelector("#an-body").value.trim(), doc_id: body.querySelector("#an-doc").value || "", audience: aud, created_role: currentRole(), created_at: new Date().toISOString() });
          Acc.audit("announce", "announcements", "", title);
          close(); UI.toast("📢 ອອກແຈ້ງການແລ້ວ", "ok"); announcePage(); fableRefreshNotifs();
        };
      }});
  }
  function myPendingAcks() {
    const role = currentRole();
    return Store.all("announcements").filter(a => {
      const need = (a.audience && a.audience.length) ? a.audience : Object.keys(ROLE_PERMS);
      if (need.indexOf(role) === -1) return false;
      return !Store.where("announcement_acks", x => x.announcement_id === a.id && x.role === role).length;
    });
  }

  /* ---------- ໜ້າໂມດູນ ---------- */
  let docFilter = { folder: "all", view: "", status: "", tag: "", q: "", ext: "", from: "", to: "" };
  let docSel = new Set();
  let docOpen = new Set();   // folders opened in the tree
  /* ---------- Document box UI helpers (logic lives in js/docbox.js) ---------- */
  DocBox.hooks.fileDel = docFileDel;                      // purge from the trash also erases the stored file
  const NBSP2 = "  ";
  function dcCtx() { return { role: currentRole(), canApprove: d => docCanApproveThis(d) }; }
  function dcPickFolder(v, refType) { return v === "__auto" ? DocBox.autoFolder(DocBox.typeLabelOf(refType || ""), new Date().toISOString().slice(0, 10)) : (v || ""); }
  const dcFolderOpts = () => DocBox.flat().map(f => ({ value: f.id, label: NBSP2.repeat(f.depth) + f.name }));

  // smart views row: all · waiting for me · mine · last 7 days · no folder · trash (drop a file on the last two)
  function dcViewsHTML() {
    const vis = Store.all("documents").filter(d => Filing.visible(d) && Filing.alive(d)), ctx = dcCtx(), cur = docFilter.view || "";
    const n = v => vis.filter(d => DocBox.inView(v, d, ctx)).length, tr = DocBox.trashRows().filter(Filing.visible).length;
    const b = (v, label, count, drop) => `<button type="button" class="${cur === v ? "on" : ""}" data-vw="${v}"${drop ? ` data-drop="${drop}"` : ""}>${label} (${count})</button>`;
    return `<div class="seg mb-3" id="dc-views">${b("", "ທັງໝົດ", vis.length)}${b("toapprove", "✍️ ລໍຂ້ອຍອະນຸມັດ", n("toapprove"))}${b("me", "👤 ຂອງຂ້ອຍ", n("me"))}${b("recent", "🕒 7 ວັນຫຼ້າສຸດ", n("recent"))}${b("nofolder", "📭 ບໍ່ມີໂຟນເດີ", n("nofolder"), "none")}${b("trash", "🗑 ຖັງຂີ້ເຫຍື້ອ", tr, "__trash")}</div>`;
  }
  function dcBindViews(v) { v.querySelectorAll("[data-vw]").forEach(b => b.onclick = () => { docFilter.view = b.dataset.vw; docSel.clear(); docs(); }); }

  // folder tree: ▸/▾ open-close, ＋ subfolder, ✎ rename, ✕ delete; every row is a drop target
  function dcTreeHTML(count) {
    const sel = docFilter.folder, chain = new Set();
    for (let f = DocBox.folder(sel), g = 0; f && g < 20; g++) { chain.add(f.id); f = f.parent_id ? DocBox.folder(f.parent_id) : null; }
    const walk = (pid, depth) => DocBox.children(pid).map(f => {
      const kids = DocBox.children(f.id), isOpen = docOpen.has(f.id) || chain.has(f.id);
      return `<div><a class="dct-row${sel === f.id ? " on" : ""}" style="padding-left:${6 + depth * 14}px" data-fd="${E(f.id)}" data-drop="${E(f.id)}">
        <button type="button" class="dct-tg" data-ftg="${E(f.id)}" ${kids.length ? "" : "disabled"} aria-label="ເປີດ / ປິດ">${kids.length ? (isOpen ? "▾" : "▸") : "·"}</button>
        <span class="dct-n" title="${E(DocBox.path(f.id))}">📂 ${E(f.name)}</span><span class="dct-c">${count(f.id)}</span>
        <span class="dct-ac">${depth + 1 < DocBox.MAX_DEPTH ? `<button type="button" data-fadd="${E(f.id)}" title="ເພີ່ມໂຟນເດີຍ່ອຍ">＋</button>` : ""}${canApprove() ? `<button type="button" data-fren="${E(f.id)}" title="ປ່ຽນຊື່">✎</button><button type="button" data-fdel="${E(f.id)}" title="ລຶບໂຟນເດີ">✕</button>` : ""}</span></a>${kids.length && isOpen ? walk(f.id, depth + 1) : ""}</div>`;
    }).join("");
    return walk("", 0);
  }
  function dcFolderForm(pid) {
    const cur = docFilter.folder !== "all" && docFilter.folder !== "none" ? docFilter.folder : "";
    const opts = [{ value: "", label: "— ລະດັບເທິງສຸດ —" }].concat(DocBox.flat().filter(f => f.depth + 1 < DocBox.MAX_DEPTH).map(f => ({ value: f.id, label: NBSP2.repeat(f.depth) + f.name })));
    formModal("+ ໂຟນເດີໃໝ່", [{ name: "name", label: "ຊື່ໂຟນເດີ", col: "col-span-2" }, { name: "parent", label: "ຢູ່ໃນ", type: "select", options: opts, col: "col-span-2" }], { parent: pid === undefined ? cur : pid }, (d, close) => {
      try { DocBox.create(d.name, d.parent); if (d.parent) docOpen.add(d.parent); close(); docs(); } catch (e) { UI.toast(e.message, "warn"); }
    });
  }
  function dcRenameForm(id) {
    const f = DocBox.folder(id); if (!f) return;
    formModal("✎ ປ່ຽນຊື່ໂຟນເດີ", [{ name: "name", label: "ຊື່ໂຟນເດີ", col: "col-span-2" }], { name: f.name }, (d, close) => { try { DocBox.rename(id, d.name); close(); docs(); } catch (e) { UI.toast(e.message, "warn"); } });
  }
  function dcOrganize() {
    const n = DocBox.organizePlan().length;
    if (!n) return UI.toast("ເອກະສານຂອງລະບົບ ຈັດເຂົ້າໂຟນເດີອັດຕະໂນມັດຄົບແລ້ວ", "info");
    UI.confirmDialog("ຈັດ " + n + " ເອກະສານຂອງລະບົບ (ໃບບິນ, ໃບສັ່ງຊື້ ...) ເຂົ້າໂຟນເດີ ປະເພດ / ປີ / ເດືອນ? ໄຟລ໌ທີ່ທ່ານອັບໂຫຼດເອງບໍ່ຖືກແຕະ ແລະ ລາກກັບໄດ້", () => { const m = DocBox.organize(); docs(); UI.toast("ຈັດແລ້ວ " + m + " ເອກະສານ", "ok"); });
  }

  // drag & drop: drag a file card (or all ticked ones) onto a folder, "no folder" or the trash button
  const dcMayMove = d => canApprove() || (!d.auto && d.created_role === currentRole());
  function dcDrop(ids, target) {
    if (!Array.isArray(ids) || !ids.length || target === "all") return;
    if (target === "__trash") {
      let n = 0, no = 0; ids.forEach(id => { const d = Store.get("documents", id); if (!d) return; if (docCanDelete(d)) { DocBox.trash(id, currentRole()); n++; } else no++; });
      docSel.clear(); docs(); UI.toast(n ? "🗑 ຍ້າຍ " + n + " ໄຟລ໌ໄປຖັງຂີ້ເຫຍື້ອ (ກູ້ຄືນໄດ້ " + DocBox.TRASH_DAYS + " ວັນ)" : "ບໍ່ມີສິດລຶບ", n ? "ok" : "warn"); if (no && n) UI.toast(no + " ໄຟລ໌ບໍ່ມີສິດລຶບ", "warn"); return;
    }
    const fid = target === "none" ? "" : target, ok = ids.filter(id => { const d = Store.get("documents", id); return d && dcMayMove(d); });
    let n = 0; try { n = DocBox.move(ok, fid); } catch (e) { return UI.toast(e.message, "warn"); }
    docSel.clear(); docs();
    UI.toast(n ? "📂 ຍ້າຍ " + n + " ໄຟລ໌ → " + (fid ? DocBox.path(fid) : "ບໍ່ມີໂຟນເດີ") : (ok.length ? "ຢູ່ໃນໂຟນເດີນັ້ນແລ້ວ" : "ບໍ່ມີສິດຍ້າຍ"), n ? "ok" : "warn");
    if (ok.length < ids.length && n) UI.toast((ids.length - ok.length) + " ໄຟລ໌ບໍ່ມີສິດຍ້າຍ", "warn");
  }
  function dcBindDnD(v) {
    v.querySelectorAll("[data-dragdoc]").forEach(el => {
      el.ondragstart = e => { const id = el.dataset.dragdoc, ids = docSel.has(id) && docSel.size > 1 ? Array.from(docSel) : [id]; e.dataTransfer.setData("text/plain", JSON.stringify(ids)); e.dataTransfer.effectAllowed = "move"; el.classList.add("dc-dragging"); v.classList.add("dc-dnd"); };
      el.ondragend = () => { el.classList.remove("dc-dragging"); v.classList.remove("dc-dnd"); };
    });
    v.querySelectorAll("[data-drop]").forEach(z => {
      z.ondragover = e => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; z.classList.add("dc-over"); };
      z.ondragleave = () => z.classList.remove("dc-over");
      z.ondrop = e => { e.preventDefault(); z.classList.remove("dc-over"); v.classList.remove("dc-dnd"); let ids = []; try { ids = JSON.parse(e.dataTransfer.getData("text/plain")); } catch (x) { /* not ours */ } dcDrop(ids, z.dataset.drop); };
    });
  }

  // trash page: restore, delete for good by hand, or wait — erased automatically after DocBox.TRASH_DAYS days
  function dcTrashPage() {
    const rows = DocBox.trashRows().filter(Filing.visible).sort((a, b) => String(b.deleted_at).localeCompare(String(a.deleted_at)));
    view().innerHTML = UI.pageHead("🗑 ຖັງຂີ້ເຫຍື້ອ", "ເອກະສານທີ່ລຶບ ຖືກເກັບໄວ້ " + DocBox.TRASH_DAYS + " ວັນ ແລ້ວລຶບຖາວອນເອງ — ຫຼື ກູ້ຄືນ / ລຶບຖາວອນດ້ວຍຕົນເອງໄດ້ທຸກເວລາ",
      canApprove() && rows.length ? `<button class="btn btn-danger" id="tr-empty">ລຶບຖາວອນທັງໝົດ (${rows.length})</button>` : "") + dcViewsHTML() +
      (rows.length ? `<div class="space-y-2">${rows.map(d => {
        const left = DocBox.daysLeft(d), can = docCanDelete(d);
        return `<div class="card p-3"><div class="flex flex-wrap items-center gap-3"><div class="text-2xl">${docIcon(d.name)}</div>
          <div class="flex-1 min-w-0"><div class="font-medium truncate">${E(d.name)}</div>
          <div class="hint flex flex-wrap gap-x-2">${d.deleted_folder && DocBox.folder(d.deleted_folder) ? "<span>📂 " + E(DocBox.path(d.deleted_folder)) + "</span>" : ""}<span>ລຶບໂດຍ ${E(d.deleted_by || "-")} · ${UI.fmtDate(d.deleted_at)}</span><b class="${left <= 5 ? "text-red-600" : ""}">ເຫຼືອ ${left} ວັນ</b></div></div>
          <div class="flex gap-1">${can ? `<button class="btn btn-ok btn-sm" data-trr="${E(d.id)}">♻ ກູ້ຄືນ</button><button class="btn btn-danger btn-sm" data-trp="${E(d.id)}">ລຶບຖາວອນ</button>` : '<span class="hint">ບໍ່ມີສິດ</span>'}</div></div></div>`;
      }).join("")}</div>` : `<div class="card p-10 text-center text-slate-400">ຖັງຂີ້ເຫຍື້ອຫວ່າງ</div>`);
    const v = view();
    dcBindViews(v); dcBindDnD(v);
    v.querySelectorAll("[data-trr]").forEach(b => b.onclick = () => { try { DocBox.restore(b.dataset.trr); UI.toast("♻ ກູ້ຄືນແລ້ວ", "ok"); } catch (e) { UI.toast(e.message, "warn"); } docs(); });
    v.querySelectorAll("[data-trp]").forEach(b => b.onclick = () => { const t = Store.get("doc_trash", b.dataset.trp); UI.confirmDialog("ລຶບ " + (t ? t.name : "") + " ຖາວອນ? ກູ້ຄືນບໍ່ໄດ້", () => { DocBox.purge(b.dataset.trp); UI.toast("ລຶບຖາວອນແລ້ວ", "ok"); docs(); }); });
    const em = v.querySelector("#tr-empty"); if (em) em.onclick = () => UI.confirmDialog("ລຶບຖາວອນ " + rows.length + " ໄຟລ໌ໃນຖັງຂີ້ເຫຍື້ອ? ກູ້ຄືນບໍ່ໄດ້", () => { const n = DocBox.emptyTrash(); UI.toast("ລຶບຖາວອນ " + n + " ໄຟລ໌", "ok"); docs(); });
  }
  function docs() {
    try { DocBox.purgeExpired(); } catch (e) { console.warn("trash purge:", e); }
    if (docFilter.view === "trash") return dcTrashPage();
    const all = Store.all("documents").filter(d => Filing.visible(d) && Filing.alive(d));
    const folders = Store.all("doc_folders");
    const tags = [...new Set(all.flatMap(d => String(d.tags || "").split(",").filter(Boolean)))].sort();
    const cnt = s => all.filter(d => (d.status || "draft") === s).length;
    const inFolder = f => f === "" ? all.filter(d => !d.folder_id).length : all.filter(d => DocBox.descendants(f).has(d.folder_id)).length;   // a folder counts everything below it
    const fset = (docFilter.folder === "all" || docFilter.folder === "none") ? null : DocBox.descendants(docFilter.folder);
    const exts = [...new Set(all.map(d => docExt(d.name)).filter(Boolean))].sort();
    let list = all.filter(d =>
      (docFilter.folder === "all" || (docFilter.folder === "none" ? !(d.folder_id) : fset.has(d.folder_id))) &&
      DocBox.inView(docFilter.view || "", d, dcCtx()) &&
      (!docFilter.status || (d.status || "draft") === docFilter.status) &&
      (!docFilter.tag || String(d.tags || "").split(",").indexOf(docFilter.tag) !== -1) &&
      (!docFilter.ext || docExt(d.name) === docFilter.ext) &&
      (!docFilter.from || (d.created_at || "").slice(0, 10) >= docFilter.from) &&
      (!docFilter.to || (d.created_at || "").slice(0, 10) <= docFilter.to) &&
      (!docFilter.q || (d.name || "").toLowerCase().includes(docFilter.q) || String(d.tags || "").toLowerCase().includes(docFilter.q) || String(d.description || "").toLowerCase().includes(docFilter.q))
    ).sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
    // ຮັກສາ selection ສະເພາະທີ່ຍັງເຫັນ
    docSel.forEach(id => { if (!list.find(d => d.id === id)) docSel.delete(id); });
    const chip = (s, label) => `<button class="btn btn-ghost btn-sm ${docFilter.status === s ? "!bg-brand-100" : ""}" data-st="${s}" style="${docFilter.status === s ? "background:#cff6f3" : ""}">${label}</button>`;
    view().innerHTML = UI.pageHead("📁 ຈັດການເອກະສານ", "ອັບໂຫລດ · ໂຟນເດີ · Tags · ອະນຸມັດ · ເຜີຍແຜ່ · ແຈ້ງການ — ໃຊ້ຮ່ວມກັບທຸກໂມດູນ",
      `<button class="btn btn-ghost" id="dc-tmpl">📄 ແມ່ແບບ</button><button class="btn btn-ghost" id="dc-wf">🔁 ຂະບວນການ</button><button class="btn btn-ghost" id="dc-announce">📢 ແຈ້ງການ</button><button class="btn btn-ghost" id="dc-tags">🏷 Tags</button>${canApprove() ? `<button class="btn btn-ghost" id="dc-organize">🗂 ຈັດເຂົ້າໂຟນເດີ ອັດຕະໂນມັດ</button>` : ""}<button class="btn btn-ghost" id="dc-folder">+ ໂຟນເດີ</button><button class="btn btn-primary" id="dc-up">⬆ ອັບໂຫລດ</button>`) +
      dcViewsHTML() + `<div class="flex flex-wrap gap-2 mb-4">${chip("", "ທັງໝົດ (" + all.length + ")")}${chip("draft", "ຮ່າງ (" + cnt("draft") + ")")}${chip("pending", "⏳ ລໍອະນຸມັດ (" + cnt("pending") + ")")}${chip("approved", "✅ ອະນຸມັດ (" + cnt("approved") + ")")}${chip("published", "📢 ເຜີຍແຜ່ (" + cnt("published") + ")")}${chip("rejected", "✕ ຕີກັບ (" + cnt("rejected") + ")")}</div>
      <div class="grid lg:grid-cols-4 gap-4">
        <div class="card p-4">
          <h3 class="font-semibold mb-2 text-sm">📂 ໂຟນເດີ</h3>
          <div class="space-y-1 text-sm" id="dc-folders">
            <a class="flex justify-between px-2 py-1.5 rounded cursor-pointer ${docFilter.folder === "all" ? "bg-brand-50 text-brand-700 font-medium" : "hover:bg-slate-50"}" data-fd="all"><span>ທັງໝົດ</span><span class="text-slate-400">${all.length}</span></a>
            ${dcTreeHTML(inFolder)}
            <a class="flex justify-between px-2 py-1.5 rounded cursor-pointer ${docFilter.folder === "none" ? "bg-brand-50 text-brand-700 font-medium" : "hover:bg-slate-50"}" data-fd="none" data-drop="none"><span>— ບໍ່ມີໂຟນເດີ</span><span class="text-slate-400">${inFolder("")}</span></a>
          </div>
          ${tags.length ? `<h3 class="font-semibold mb-2 mt-4 text-sm">🏷 Tags</h3><div class="flex flex-wrap gap-1">${tags.map(t => `<button class="badge ${docFilter.tag === t ? "green" : "gray"}" data-tg="${E(t)}">${E(t)}</button>`).join("")}</div>` : ""}
          <p class="hint mt-4">💾 ໄຟລ໌ໃນເຄື່ອງ: ${docSizeFmt(docStoreUsed())}</p>
        </div>
        <div class="lg:col-span-3">
          <input class="input mb-2" id="dc-q" placeholder="🔍 ຄົ້ນຫາຊື່ໄຟລ໌ · tag · ຄຳອະທິບາຍ..." value="${E(docFilter.q)}">
          <div class="flex flex-wrap gap-2 mb-3 items-center text-sm">
            <select class="input" id="dc-ext" style="width:auto"><option value="">ທຸກປະເພດ</option>${exts.map(x => `<option value="${x}" ${docFilter.ext === x ? "selected" : ""}>${docIcon("x." + x)} .${x}</option>`).join("")}</select>
            <label class="text-slate-500">ຈາກ</label><input type="date" class="input" id="dc-from" style="width:auto" value="${E(docFilter.from)}">
            <label class="text-slate-500">ຫາ</label><input type="date" class="input" id="dc-to" style="width:auto" value="${E(docFilter.to)}">
            ${(docFilter.ext || docFilter.from || docFilter.to || docFilter.tag || docFilter.status || docFilter.q) ? `<button class="btn btn-ghost btn-sm" id="dc-clear">✕ ລ້າງຕົວກອງ</button>` : ""}
            <span class="text-slate-400 ml-auto">${list.length} ລາຍການ</span>
          </div>
          <div class="flex items-center gap-2 mb-3 text-sm">
            <label class="flex items-center gap-1 cursor-pointer"><input type="checkbox" id="dc-all" ${list.length && list.every(d => docSel.has(d.id)) ? "checked" : ""} style="width:16px;height:16px"> ເລືອກທັງໝົດ</label>
            ${docSel.size ? `<span class="badge blue">${docSel.size} ເລືອກ</span><button class="btn btn-ghost btn-sm" id="dc-bsub">📨 ຂໍອະນຸມັດ</button>${canApprove() ? `<button class="btn btn-ghost btn-sm" id="dc-bmove">📂 ຍ້າຍ</button><button class="btn btn-danger btn-sm" id="dc-bdel">🗑 ລຶບ</button>` : ""}<button class="btn btn-ghost btn-sm" id="dc-bclr">ຍົກເລີກ</button>` : ""}
          </div>
          <div class="space-y-2" id="dc-list">
          ${list.length ? list.map(d => {
            const st = d.status || "draft";
            const mine = d.created_role === currentRole();
            const chain = d.approvers && d.approvers.length ? d.approvers : null;
            let acts = d.auto ? `<button class="btn btn-ghost btn-sm" data-pv="${E(d.id)}">👁 ເປີດ</button>` : `<button class="btn btn-ghost btn-sm" data-dl="${E(d.id)}">⬇</button><button class="btn btn-ghost btn-sm" data-pv="${E(d.id)}">👁</button>`;
            if (!d.auto && (st === "draft" || st === "rejected" || st === "revision")) acts += `<button class="btn btn-ghost btn-sm" data-sub="${E(d.id)}">📨 ${st === "revision" ? "ສົ່ງຄືນ" : "ຂໍອະນຸມັດ"}</button>`;
            if (st === "pending" && docCanApproveThis(d)) acts += `<button class="btn btn-primary btn-sm" data-ok="${E(d.id)}">✅ ອະນຸມັດ</button><button class="btn btn-ghost btn-sm" data-rev="${E(d.id)}">✎ ຂໍແກ້</button><button class="btn btn-danger btn-sm" data-no="${E(d.id)}">✕</button>`;
            if (!d.auto && st === "approved" && canApprove()) acts += `<button class="btn btn-ghost btn-sm" data-pub="${E(d.id)}">📢 ເຜີຍແຜ່</button>`;
            if (!d.auto) acts += `<button class="btn btn-ghost btn-sm" data-ed="${E(d.id)}">✎</button>`;
            if (docCanDelete(d)) acts += `<button class="btn btn-ghost btn-sm text-red-500" data-del="${E(d.id)}" title="ຍ້າຍໄປຖັງຂີ້ເຫຍື້ອ">🗑</button>`;
            const ref = docRefName(d);
            const chainHtml = chain ? `<span class="badge ${st === "approved" || st === "published" ? "green" : "amber"}">🔁 ຂັ້ນ ${Math.min((d.approval_step || 0) + (st === "approved" || st === "published" ? 0 : 1), chain.length)}/${chain.length}: ${E(chain.map((r, i) => (i < (d.approval_step || 0) || st === "approved" || st === "published") ? "✓" + r : r).join(" → "))}</span>` : "";
            return `<div class="card p-3 dc-card" draggable="true" data-dragdoc="${E(d.id)}">
              <div class="flex flex-wrap items-center gap-3">
                <input type="checkbox" class="dc-sel" data-sel="${E(d.id)}" ${docSel.has(d.id) ? "checked" : ""} style="width:18px;height:18px">
                <div class="text-2xl">${docIcon(d.name)}</div>
                <div class="flex-1 min-w-0">
                  <div class="font-medium truncate">${E(d.name)}</div>
                  ${d.description ? `<div class="hint truncate">${E(d.description)}</div>` : ""}
                  <div class="hint flex flex-wrap gap-x-2 gap-y-1 items-center">${d.folder_id && DocBox.folder(d.folder_id) ? "📂 " + E(DocBox.path(d.folder_id)) : ""}${String(d.tags || "").split(",").filter(Boolean).map(t => `<span class="badge gray">${E(t)}</span>`).join("")}${ref ? `<span class="badge blue">🔗 ${E(ref)}</span>` : ""}${chainHtml}<span>${docSizeFmt(d.size)}</span><span>${UI.fmtDate(d.created_at)}</span><span>${E(d.created_role || "")}</span></div>
                </div>
                <div>${docBadge(st)}</div>
                <div class="flex flex-wrap gap-1">${acts}</div>
              </div>
              ${st === "revision" && d.revision_note ? `<div class="mt-2 text-sm text-amber-700 bg-amber-50 rounded px-3 py-2">✎ ${mine ? "ຜູ້ອະນຸມັດຂໍໃຫ້ແກ້: " : "ໝາຍເຫດແກ້ໄຂ: "}${E(d.revision_note)}</div>` : ""}
              ${st === "rejected" && d.revision_note ? `<div class="mt-2 text-sm text-red-700 bg-red-50 rounded px-3 py-2">✕ ເຫດຜົນຕີກັບ: ${E(d.revision_note)}</div>` : ""}
            </div>`;
          }).join("") : `<div class="card p-10 text-center text-slate-400">ຍັງບໍ່ມີເອກະສານ${docFilter.q || docFilter.status || docFilter.tag || docFilter.folder !== "all" || docFilter.ext || docFilter.from || docFilter.to ? "ຕາມເງື່ອນໄຂນີ້ — ລອງລ້າງຕົວກອງ" : " — ກົດ ⬆ ອັບໂຫລດ ເພື່ອເລີ່ມ"}</div>`}
          </div>
        </div>
      </div>`;
    const v = view();
    v.querySelector("#dc-up").onclick = () => docUploadModal({ folder_id: docFilter.folder !== "all" && docFilter.folder !== "none" ? docFilter.folder : "" });
    dcBindViews(v); dcBindDnD(v);
    const dorg = v.querySelector("#dc-organize"); if (dorg) dorg.onclick = dcOrganize;
    v.querySelector("#dc-tags").onclick = () => location.hash = "#/tags";
    v.querySelector("#dc-announce").onclick = () => location.hash = "#/announce";
    v.querySelector("#dc-wf").onclick = () => location.hash = "#/workflows";
    v.querySelector("#dc-tmpl").onclick = () => location.hash = "#/doctemplates";
    const ext = v.querySelector("#dc-ext"); if (ext) ext.onchange = () => { docFilter.ext = ext.value; docs(); };
    const dfrom = v.querySelector("#dc-from"); if (dfrom) dfrom.onchange = () => { docFilter.from = dfrom.value; docs(); };
    const dto = v.querySelector("#dc-to"); if (dto) dto.onchange = () => { docFilter.to = dto.value; docs(); };
    const dclr = v.querySelector("#dc-clear"); if (dclr) dclr.onclick = () => { docFilter = { folder: docFilter.folder, view: docFilter.view, status: "", tag: "", q: "", ext: "", from: "", to: "" }; docs(); };
    // ---- bulk select ----
    v.querySelectorAll(".dc-sel").forEach(cb => cb.onchange = () => { cb.checked ? docSel.add(cb.dataset.sel) : docSel.delete(cb.dataset.sel); docs(); });
    const selAll = v.querySelector("#dc-all"); if (selAll) selAll.onchange = () => { if (selAll.checked) list.forEach(d => docSel.add(d.id)); else docSel.clear(); docs(); };
    const bclr = v.querySelector("#dc-bclr"); if (bclr) bclr.onclick = () => { docSel.clear(); docs(); };
    const bsub = v.querySelector("#dc-bsub"); if (bsub) bsub.onclick = () => { let n = 0; docSel.forEach(id => { const d = Store.get("documents", id); if (d && (d.status === "draft" || d.status === "revision" || d.status === "rejected") && docSetStatusSilent(id, "pending")) n++; }); docSel.clear(); UI.toast("📨 ສົ່ງຂໍອະນຸມັດ " + n + " ໄຟລ໌", "ok"); docs(); };
    const bdel = v.querySelector("#dc-bdel"); if (bdel) bdel.onclick = () => UI.confirmDialog("ຍ້າຍ " + docSel.size + " ໄຟລ໌ທີ່ເລືອກ ໄປຖັງຂີ້ເຫຍື້ອ? (ກູ້ຄືນໄດ້ " + DocBox.TRASH_DAYS + " ວັນ)", () => { let n = 0; Array.from(docSel).forEach(id => { const d = Store.get("documents", id); if (d && docCanDelete(d)) { DocBox.trash(id, currentRole()); n++; } }); docSel.clear(); docs(); UI.toast("🗑 ຍ້າຍ " + n + " ໄຟລ໌ໄປຖັງຂີ້ເຫຍື້ອ", "ok"); });
    const bmove = v.querySelector("#dc-bmove"); if (bmove) bmove.onclick = () => formModal("ຍ້າຍ " + docSel.size + " ໄຟລ໌ໄປໂຟນເດີ", [{ name: "fid", label: "ໂຟນເດີ", type: "select", options: [{ value: "", label: "— ບໍ່ມີໂຟນເດີ —" }].concat(dcFolderOpts()), col: "col-span-2" }], {}, (d2, close) => { try { const n = DocBox.move(Array.from(docSel), d2.fid || ""); docSel.clear(); close(); docs(); UI.toast("ຍ້າຍ " + n + " ໄຟລ໌", "ok"); } catch (e) { UI.toast(e.message, "warn"); } });
    v.querySelector("#dc-folder").onclick = () => dcFolderForm();
    v.querySelectorAll("[data-fd]").forEach(a => a.onclick = e => { if (e.target.closest("[data-fdel],[data-fren],[data-fadd],[data-ftg]")) return; docFilter.folder = a.dataset.fd; docs(); });
    v.querySelectorAll("[data-ftg]").forEach(b => b.onclick = e => { e.stopPropagation(); const id = b.dataset.ftg; docOpen.has(id) ? docOpen.delete(id) : docOpen.add(id); docs(); });
    v.querySelectorAll("[data-fadd]").forEach(b => b.onclick = e => { e.stopPropagation(); dcFolderForm(b.dataset.fadd); });
    v.querySelectorAll("[data-fren]").forEach(b => b.onclick = e => { e.stopPropagation(); dcRenameForm(b.dataset.fren); });
    v.querySelectorAll("[data-fdel]").forEach(b => b.onclick = e => { e.stopPropagation(); const f = Store.get("doc_folders", b.dataset.fdel); if (!f) return;
      if (DocBox.children(f.id).length) return UI.toast("ໂຟນເດີນີ້ມີໂຟນເດີຍ່ອຍ — ລຶບ ຫຼືຍ້າຍອອກກ່ອນ", "warn");
      if (DocBox.docsIn(f.id, true).length) return UI.toast("ໂຟນເດີຍັງມີເອກະສານ " + DocBox.docsIn(f.id, true).length + " ໄຟລ໌ — ຍ້າຍອອກກ່ອນ", "warn");
      UI.confirmDialog("ລຶບໂຟນເດີ " + DocBox.path(f.id) + "?", () => { DocBox.remove(f.id); if (docFilter.folder === f.id) docFilter.folder = "all"; docs(); }); });
    v.querySelectorAll("[data-st]").forEach(b => b.onclick = () => { docFilter.status = b.dataset.st; docs(); });
    v.querySelectorAll("[data-tg]").forEach(b => b.onclick = () => { docFilter.tag = docFilter.tag === b.dataset.tg ? "" : b.dataset.tg; docs(); });
    const q = v.querySelector("#dc-q"); q.oninput = () => { docFilter.q = q.value.trim().toLowerCase(); clearTimeout(q._t); q._t = setTimeout(docs, 250); };
    const byId = id => Store.get("documents", id);
    v.querySelectorAll("[data-dl]").forEach(b => b.onclick = () => docDownload(byId(b.dataset.dl)));
    v.querySelectorAll("[data-pv]").forEach(b => b.onclick = () => docPreview(byId(b.dataset.pv)));
    v.querySelectorAll("[data-ed]").forEach(b => b.onclick = () => docEditModal(byId(b.dataset.ed)));
    v.querySelectorAll("[data-sub]").forEach(b => b.onclick = () => { if (docSetStatus(b.dataset.sub, "pending")) { UI.toast("📨 ສົ່ງຂໍອະນຸມັດແລ້ວ", "ok"); docs(); } });
    v.querySelectorAll("[data-ok]").forEach(b => b.onclick = () => { if (docSetStatus(b.dataset.ok, "approved")) { docs(); } });
    v.querySelectorAll("[data-rev]").forEach(b => b.onclick = () => { const dd = byId(b.dataset.rev); formModal("✎ ຂໍໃຫ້ແກ້ໄຂ", [{ name: "note", label: "ບອກຜູ້ສົ່ງວ່າຕ້ອງແກ້ຫຍັງ", type: "textarea", col: "col-span-2" }], {}, (v2, close) => { if (docSetStatus(dd.id, "revision", v2.note)) { close(); UI.toast("✎ ສົ່ງກັບໃຫ້ແກ້ໄຂແລ້ວ", "ok"); docs(); } }); });
    v.querySelectorAll("[data-no]").forEach(b => b.onclick = () => { const dd = byId(b.dataset.no); formModal("✕ ຕີກັບເອກະສານ", [{ name: "note", label: "ເຫດຜົນ (ທາງເລືອກ)", type: "textarea", col: "col-span-2" }], {}, (v2, close) => { if (docSetStatus(dd.id, "rejected", v2.note)) { close(); docs(); } }); });
    v.querySelectorAll("[data-pub]").forEach(b => b.onclick = () => { if (docSetStatus(b.dataset.pub, "published")) { UI.toast("📢 ເຜີຍແຜ່ແລ້ວ", "ok"); docs(); } });
    v.querySelectorAll("[data-del]").forEach(b => b.onclick = () => { const d = byId(b.dataset.del); UI.confirmDialog("ຍ້າຍ " + d.name + " ໄປຖັງຂີ້ເຫຍື້ອ? (ກູ້ຄືນໄດ້ " + DocBox.TRASH_DAYS + " ວັນ — ຫຼືລຶບຖາວອນເອງໃນຖັງຂີ້ເຫຍື້ອ)", () => { DocBox.trash(d.id, currentRole()); docs(); UI.toast("🗑 ຍ້າຍໄປຖັງຂີ້ເຫຍື້ອແລ້ວ", "ok"); }); });
  }

  /* attach one photo / PDF to a record (used right after posting): shrinks big photos, stores like the document box (Drive in cloud mode, this browser otherwise) */
  function attachFileToRef(file, refType, refId) {
    const toast = (m, k) => { try { UI.toast(m, k); } catch (e) {} };
    const save = (blob, name, mime) => {
      const rd = new FileReader();
      rd.onerror = () => toast("ອ່ານໄຟລ໌ບໍ່ໄດ້", "err");
      rd.onload = () => {
        const doc = Store.insert("documents", { name, size: blob.size, mime, folder_id: dcPickFolder("__auto", refType), tags: "", description: "", ref_type: refType, ref_id: refId, approvers: [], approval_step: 0, revision_note: "", status: "draft", created_role: currentRole(), drive_url: "", drive_dl: "", created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
        if (Store.mode === "cloud") {
          Store.cloudCall("uploadFile", { name, mime, b64: String(rd.result).split(",")[1] || "" })
            .then(d => { Store.update("documents", doc.id, { drive_url: d.url, drive_dl: d.download }); toast("ແນບຮູບແລ້ວ", "ok"); })
            .catch(e => toast("ອັບໂຫລດຮູບບໍ່ສຳເລັດ: " + e.message, "err"));
        } else if (docFileSet(doc.id, rd.result)) toast("ແນບຮູບແລ້ວ", "ok");
        else { Store.remove("documents", doc.id); toast("ບ່ອນເກັບເຕັມ — ບໍ່ໄດ້ແນບຮູບ", "err"); }
        Acc.audit("doc_upload", "documents", doc.id, name);
      };
      rd.readAsDataURL(blob);
    };
    if (/^image\//.test(file.type) && file.size > 400 * 1024 && typeof createImageBitmap === "function") {
      createImageBitmap(file).then(bm => {
        const k = Math.min(1, 1400 / Math.max(bm.width, bm.height)), cv = document.createElement("canvas"); cv.width = Math.round(bm.width * k); cv.height = Math.round(bm.height * k);
        cv.getContext("2d").drawImage(bm, 0, 0, cv.width, cv.height);
        cv.toBlob(b => b ? save(b, file.name.replace(/\.\w+$/, "") + ".jpg", "image/jpeg") : save(file, file.name, file.type), "image/jpeg", 0.75);
      }).catch(() => save(file, file.name, file.type));
    } else if (file.size > DOC_MAX_FILE && Store.mode !== "cloud") toast(file.name + " ໃຫຍ່ເກີນ 2MB", "warn");
    else save(file, file.name, file.type || "application/octet-stream");
  }
  /* ---------- 📎 ແນບເອກະສານໃສ່ໂມດູນອື່ນ ---------- */
  function attachDocsModal(refType, refId, refLabel) {
    const linked = docsFor(refType, refId);
    UI.modal("📎 ເອກະສານຂອງ " + refLabel, `
      ${linked.length ? `<div class="space-y-2 mb-3">${linked.map(d => `<div class="flex items-center gap-2 text-sm border-b border-slate-100 pb-2"><span class="text-xl">${docIcon(d.name)}</span><span class="flex-1 truncate">${E(d.name)}</span>${docBadge(d.status || "draft")}<button class="btn btn-ghost btn-sm" data-adl="${E(d.id)}">⬇</button><button class="btn btn-ghost btn-sm" data-apv="${E(d.id)}">👁</button><button class="btn btn-ghost btn-sm text-red-500" data-aun="${E(d.id)}" title="ຖອດລິ້ງ">🔗✕</button></div>`).join("")}</div>` : '<p class="text-slate-400 text-sm mb-3">ຍັງບໍ່ມີເອກະສານແນບ</p>'}
      <div class="flex justify-end gap-2"><button class="btn btn-ghost" id="ad-open">ເປີດໂມດູນເອກະສານ</button><button class="btn btn-primary" id="ad-up">⬆ ອັບໂຫລດ & ແນບ</button></div>`,
      { onMount: (body, close) => {
        body.querySelector("#ad-up").onclick = () => { close(); docUploadModal({ ref_type: refType, ref_id: refId }); };
        body.querySelector("#ad-open").onclick = () => { close(); location.hash = "#/docs"; };
        body.querySelectorAll("[data-adl]").forEach(b => b.onclick = () => docDownload(Store.get("documents", b.dataset.adl)));
        body.querySelectorAll("[data-apv]").forEach(b => b.onclick = () => docPreview(Store.get("documents", b.dataset.apv)));
        body.querySelectorAll("[data-aun]").forEach(b => b.onclick = () => { Store.update("documents", b.dataset.aun, { ref_type: "", ref_id: "" }); close(); attachDocsModal(refType, refId, refLabel); });
      }});
  }

  /* ================= 🔧 ADMIN: Workflow Templates ================= */
  function canAdmin() { return currentRole() === "Admin"; }
  function wfSteps(wf) { return (wf && wf.steps) ? wf.steps : []; }
  function workflowsPage() {
    const all = Store.all("workflows");
    const active = all.filter(w => w.active !== 0);
    view().innerHTML = UI.pageHead("🔁 ຂະບວນການອະນຸມັດ (Workflow)", "ແມ່ແບບໂຊ່ອະນຸມັດໃຊ້ຄືນໄດ້ — ນຳໄປໃຊ້ຕອນອັບໂຫລດເອກະສານ",
      `<button class="btn btn-ghost" id="wf-back">← ກັບເອກະສານ</button>${canAdmin() ? `<button class="btn btn-primary" id="wf-add">+ ສ້າງຂະບວນການ</button>` : ""}`) +
      `<div class="flex gap-3 mb-4 text-sm"><span class="badge gray">ທັງໝົດ ${all.length}</span><span class="badge green">ໃຊ້ງານ ${active.length}</span><span class="badge amber">ປິດ ${all.length - active.length}</span></div>` +
      (all.length ? `<div class="space-y-3">${all.map(w => `
        <div class="card p-4">
          <div class="flex items-start justify-between gap-3">
            <div class="flex-1 min-w-0">
              <div class="font-semibold">${E(w.name)} <span class="badge ${w.active !== 0 ? "green" : "amber"}">${w.active !== 0 ? "ໃຊ້ງານ" : "ປິດ"}</span> <span class="badge gray">v${w.version || 1}</span> <span class="badge blue">${wfSteps(w).length} ຂັ້ນ</span></div>
              ${w.desc ? `<div class="hint mt-1">${E(w.desc)}</div>` : ""}
              <div class="flex flex-wrap items-center gap-1 mt-2 text-sm">${wfSteps(w).map((s, i) => `<span class="badge gray">${i + 1}. ${E(s.role)}${s.action ? " · " + E(s.action) : ""}</span>${i < wfSteps(w).length - 1 ? '<span class="text-slate-400">→</span>' : ""}`).join("")}</div>
            </div>
            ${canAdmin() ? `<div class="flex flex-wrap gap-1"><button class="btn btn-ghost btn-sm" data-wfe="${E(w.id)}">✎ ແກ້ໄຂ</button><button class="btn btn-ghost btn-sm" data-wfc="${E(w.id)}">ສຳເນົາ</button><button class="btn btn-ghost btn-sm" data-wft="${E(w.id)}">${w.active !== 0 ? "ປິດ" : "ເປີດ"}</button><button class="btn btn-ghost btn-sm text-red-500" data-wfd="${E(w.id)}">🗑</button></div>` : ""}
          </div>
        </div>`).join("")}</div>` : `<div class="card p-10 text-center text-slate-400">ຍັງບໍ່ມີຂະບວນການ${canAdmin() ? " — ກົດ + ສ້າງຂະບວນການ" : ""}</div>`);
    const v = view();
    v.querySelector("#wf-back").onclick = () => location.hash = "#/docs";
    const add = v.querySelector("#wf-add"); if (add) add.onclick = () => workflowEditModal();
    v.querySelectorAll("[data-wfe]").forEach(b => b.onclick = () => workflowEditModal(Store.get("workflows", b.dataset.wfe)));
    v.querySelectorAll("[data-wfc]").forEach(b => b.onclick = () => { const w = Store.get("workflows", b.dataset.wfc); Store.insert("workflows", { name: w.name + " (ສຳເນົາ)", desc: w.desc, steps: JSON.parse(JSON.stringify(w.steps || [])), active: 1, version: 1, created_at: new Date().toISOString() }); workflowsPage(); UI.toast("ສຳເນົາແລ້ວ", "ok"); });
    v.querySelectorAll("[data-wft]").forEach(b => b.onclick = () => { const w = Store.get("workflows", b.dataset.wft); Store.update("workflows", w.id, { active: w.active !== 0 ? 0 : 1 }); workflowsPage(); });
    v.querySelectorAll("[data-wfd]").forEach(b => b.onclick = () => { const w = Store.get("workflows", b.dataset.wfd); UI.confirmDialog("ລຶບຂະບວນການ " + w.name + "?", () => { Store.remove("workflows", w.id); workflowsPage(); }); });
  }
  function workflowEditModal(wf) {
    const roles = Object.keys(ROLE_PERMS);
    let steps = wf ? JSON.parse(JSON.stringify(wf.steps || [])) : [{ role: roles[0], action: "ກວດ", desc: "" }];
    const render = (body) => {
      body.querySelector("#wf-steps").innerHTML = steps.map((s, i) => `
        <div class="flex flex-wrap items-center gap-2 mb-2 border-b border-slate-100 pb-2">
          <span class="font-semibold text-slate-500" style="width:28px">${i + 1}.</span>
          <select class="input" data-sr="${i}" style="width:auto">${roles.map(r => `<option value="${r}" ${r === s.role ? "selected" : ""}>${E(r)}</option>`).join("")}</select>
          <input class="input" data-sa="${i}" style="width:130px" placeholder="ການກະທຳ" value="${E(s.action || "")}">
          <input class="input flex-1" data-sd="${i}" placeholder="ລາຍລະອຽດ (ທາງເລືອກ)" value="${E(s.desc || "")}" style="min-width:120px">
          <button class="text-red-500" data-srm="${i}">✕</button>
        </div>`).join("");
      body.querySelectorAll("[data-sr]").forEach(el => el.onchange = () => steps[+el.dataset.sr].role = el.value);
      body.querySelectorAll("[data-sa]").forEach(el => el.onchange = () => steps[+el.dataset.sa].action = el.value);
      body.querySelectorAll("[data-sd]").forEach(el => el.onchange = () => steps[+el.dataset.sd].desc = el.value);
      body.querySelectorAll("[data-srm]").forEach(el => el.onclick = () => { if (steps.length <= 1) return UI.toast("ຕ້ອງມີຢ່າງໜ້ອຍ 1 ຂັ້ນ", "warn"); steps.splice(+el.dataset.srm, 1); render(body); });
    };
    UI.modal(wf ? "✎ ແກ້ໄຂຂະບວນການ" : "+ ສ້າງຂະບວນການ", `
      <div class="space-y-3">
        <div><label class="field">ຊື່ຂະບວນການ</label><input class="input" id="wf-name" value="${E(wf ? wf.name : "")}" placeholder="ຕົວຢ່າງ: ຂໍອະນຸມັດຈາກ ຜອ ການເງິນ → ຜອ ໃຫຍ່"></div>
        <div><label class="field">ຄຳອະທິບາຍ</label><input class="input" id="wf-desc" value="${E(wf ? wf.desc || "" : "")}"></div>
        <div><label class="field">ຂັ້ນຕອນອະນຸມັດ (ຕາມລຳດັບ)</label><div id="wf-steps"></div><button class="btn btn-ghost btn-sm mt-1" id="wf-addstep">+ ເພີ່ມຂັ້ນ</button></div>
      </div>
      <div class="flex justify-end gap-2 mt-4"><button class="btn btn-ghost" data-cancel>ຍົກເລີກ</button><button class="btn btn-primary" id="wf-save">ບັນທຶກ</button></div>`,
      { wide: true, onMount: (body, close) => {
        render(body);
        body.querySelector("#wf-addstep").onclick = () => { steps.push({ role: roles[0], action: "ອະນຸມັດ", desc: "" }); render(body); };
        body.querySelector("[data-cancel]").onclick = close;
        body.querySelector("#wf-save").onclick = () => {
          const name = body.querySelector("#wf-name").value.trim(); if (!name) return UI.toast("ໃສ່ຊື່", "warn");
          if (!steps.length) return UI.toast("ຕ້ອງມີຢ່າງໜ້ອຍ 1 ຂັ້ນ", "warn");
          const data = { name, desc: body.querySelector("#wf-desc").value.trim(), steps };
          if (wf) Store.update("workflows", wf.id, Object.assign(data, { version: (wf.version || 1) + 1 }));
          else Store.insert("workflows", Object.assign(data, { active: 1, version: 1, created_at: new Date().toISOString() }));
          close(); workflowsPage(); UI.toast("ບັນທຶກຂະບວນການແລ້ວ", "ok");
        };
      }});
  }

  /* ================= 🔧 ADMIN: ແມ່ແບບເອກະສານ ================= */
  function docTemplatesPage() {
    const all = Store.all("doc_templates");
    const folders = Store.all("doc_folders"), wfs = Store.where("workflows", w => w.active !== 0);
    view().innerHTML = UI.pageHead("📄 ແມ່ແບບເອກະສານ", "ຕັ້ງ ໂຟນເດີ+Tags+ຂະບວນການ ລ່ວງໜ້າ → ເລັ່ງການອັບໂຫລດ",
      `<button class="btn btn-ghost" id="dt-back">← ກັບເອກະສານ</button>${canAdmin() ? `<button class="btn btn-primary" id="dt-add">+ ສ້າງແມ່ແບບ</button>` : ""}`) +
      (all.length ? `<div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">${all.map(t => {
        const wf = t.workflow_id ? Store.get("workflows", t.workflow_id) : null;
        const fd = t.folder_id ? Store.get("doc_folders", t.folder_id) : null;
        return `<div class="card p-4">
          <div class="font-semibold">📄 ${E(t.name)}</div>
          ${t.desc ? `<div class="hint mt-1">${E(t.desc)}</div>` : ""}
          <div class="flex flex-wrap gap-1 mt-2">${fd ? `<span class="badge gray">📂 ${E(fd.name)}</span>` : ""}${String(t.tags || "").split(",").filter(Boolean).map(x => `<span class="badge gray">${E(x)}</span>`).join("")}${wf ? `<span class="badge blue">🔁 ${E(wf.name)}</span>` : ""}</div>
          <div class="hint mt-2">ໃຊ້ແລ້ວ ${t.used || 0} ຄັ້ງ</div>
          <div class="flex flex-wrap gap-1 mt-2"><button class="btn btn-primary btn-sm" data-dtuse="${E(t.id)}">⬆ ໃຊ້ແມ່ແບບນີ້</button>${canAdmin() ? `<button class="btn btn-ghost btn-sm" data-dte="${E(t.id)}">✎</button><button class="btn btn-ghost btn-sm text-red-500" data-dtd="${E(t.id)}">🗑</button>` : ""}</div>
        </div>`;
      }).join("")}</div>` : `<div class="card p-10 text-center text-slate-400">ຍັງບໍ່ມີແມ່ແບບ${canAdmin() ? " — ກົດ + ສ້າງແມ່ແບບ" : ""}</div>`);
    const v = view();
    v.querySelector("#dt-back").onclick = () => location.hash = "#/docs";
    const add = v.querySelector("#dt-add"); if (add) add.onclick = () => docTemplateEditModal();
    v.querySelectorAll("[data-dtuse]").forEach(b => b.onclick = () => { const t = Store.get("doc_templates", b.dataset.dtuse); Store.update("doc_templates", t.id, { used: (t.used || 0) + 1 }); const wf = t.workflow_id ? Store.get("workflows", t.workflow_id) : null; docUploadModal({ folder_id: t.folder_id || "", tags: t.tags || "", description: t.desc || "", approvers: wf ? wfSteps(wf).map(s => s.role) : [] }); });
    v.querySelectorAll("[data-dte]").forEach(b => b.onclick = () => docTemplateEditModal(Store.get("doc_templates", b.dataset.dte)));
    v.querySelectorAll("[data-dtd]").forEach(b => b.onclick = () => { const t = Store.get("doc_templates", b.dataset.dtd); UI.confirmDialog("ລຶບແມ່ແບບ " + t.name + "?", () => { Store.remove("doc_templates", t.id); docTemplatesPage(); }); });
  }
  function docTemplateEditModal(t) {
    const folders = Store.all("doc_folders"), wfs = Store.where("workflows", w => w.active !== 0);
    formModal(t ? "✎ ແກ້ໄຂແມ່ແບບ" : "+ ສ້າງແມ່ແບບ", [
      { name: "name", label: "ຊື່ແມ່ແບບ", col: "col-span-2" },
      { name: "desc", label: "ຄຳອະທິບາຍ", type: "textarea", col: "col-span-2" },
      { name: "folder_id", label: "ໂຟນເດີ (ຕັ້ງລ່ວງໜ້າ)", type: "select", options: [{ value: "", label: "— ບໍ່ມີ —" }].concat(dcFolderOpts()), col: "col-span-1" },
      { name: "tags", label: "Tags (ຄັ່ນ ,)", col: "col-span-1" },
      { name: "workflow_id", label: "ຂະບວນການອະນຸມັດ", type: "select", options: [{ value: "", label: "— Manager/Admin —" }].concat(wfs.map(w => ({ value: w.id, label: w.name }))), col: "col-span-2" }
    ], t ? { name: t.name, desc: t.desc || "", folder_id: t.folder_id || "", tags: t.tags || "", workflow_id: t.workflow_id || "" } : {}, (d, close) => {
      if (!d.name.trim()) return UI.toast("ໃສ່ຊື່", "warn");
      const data = { name: d.name.trim(), desc: String(d.desc || "").trim(), folder_id: d.folder_id, tags: String(d.tags || "").split(",").map(s => s.trim()).filter(Boolean).join(","), workflow_id: d.workflow_id };
      if (t) Store.update("doc_templates", t.id, data); else Store.insert("doc_templates", Object.assign(data, { used: 0, created_at: new Date().toISOString() }));
      close(); docTemplatesPage(); UI.toast("ບັນທຶກແມ່ແບບແລ້ວ", "ok");
    });
  }

  /* ================= 🔧 ADMIN: ຈັດການຜູ້ໃຊ້ ================= */
  let userFilter = { role: "", status: "" };
  function usersPage() {
    if (!canAdmin()) { view().innerHTML = UI.pageHead("ຈັດການຜູ້ໃຊ້", "", "") + `<div class="card p-10 text-center text-slate-400">ສະເພາະ Admin ເທົ່ານັ້ນ</div>`; return; }
    const roles = Object.keys(ROLE_PERMS);
    let rows = Store.all("users");
    if (userFilter.role) rows = rows.filter(u => u.role === userFilter.role);
    if (userFilter.status) rows = rows.filter(u => (u.status || "active") === userFilter.status);
    const total = Store.all("users").length, act = Store.where("users", u => (u.status || "active") === "active").length;
    view().innerHTML = UI.pageHead("👥 ຈັດການຜູ້ໃຊ້", total + " ທັງໝົດ · " + act + " ໃຊ້ງານ",
      `<button class="btn btn-ghost" id="us-perms">🔐 ຕັ້ງສິດແຕ່ລະຟັງຊັນ</button>${Store.mode === "cloud" ? '<button class="btn btn-ghost" id="us-link">🔗 ລິ້ງເຂົ້າລະບົບ (PIN)</button>' : '<button class="btn btn-ghost" id="us-inv">🔗 ລະຫັດເຊີນ</button>'}<button class="btn btn-primary" id="us-add">+ ເພີ່ມຜູ້ໃຊ້</button>`) +
      `<div class="flex flex-wrap gap-2 mb-4 items-center text-sm">
        <select class="input" id="us-frole" style="width:auto"><option value="">ທຸກສິດ</option>${roles.map(r => `<option value="${r}" ${userFilter.role === r ? "selected" : ""}>${E(r)}</option>`).join("")}</select>
        <select class="input" id="us-fstat" style="width:auto"><option value="">ທຸກສະຖານະ</option><option value="active" ${userFilter.status === "active" ? "selected" : ""}>ໃຊ້ງານ</option><option value="inactive" ${userFilter.status === "inactive" ? "selected" : ""}>ປິດ</option></select>
        <span class="text-slate-400 ml-auto">${rows.length} ລາຍການ</span>
      </div>` +
      UI.table([
        { h: "ຊື່", key: "name" },
        { h: "ອີເມລ", render: u => E(u.email || "") },
        { h: "ສິດ", render: u => `<span class="badge ${u.role === "Admin" ? "green" : "gray"}">${E(u.role)}</span>` },
        { h: "ສະຖານະ", render: u => UI.statusBadge((u.status || "active") === "active" ? "active" : "inactive") },
        ...(Store.mode === "cloud" ? [{ h: "PIN", render: u => `<span data-pinst="${E(u.id)}" class="hint">…</span>` }] : []),
        { h: "", render: u => `${Store.mode === "cloud" ? `<button class="btn btn-ghost btn-sm" data-upin="${u.id}" title="ຕັ້ງ PIN">🔑</button>` : ""}<button class="btn btn-ghost btn-sm" data-ue="${u.id}">✎</button><button class="btn btn-ghost btn-sm" data-ut="${u.id}">${(u.status || "active") === "active" ? "ປິດ" : "ເປີດ"}</button><button class="btn btn-ghost btn-sm text-red-500" data-ud="${u.id}">🗑</button>` }
      ], rows);
    const v = view();
    v.querySelector("#us-frole").onchange = e => { userFilter.role = e.target.value; usersPage(); };
    v.querySelector("#us-fstat").onchange = e => { userFilter.status = e.target.value; usersPage(); };
    const inv = v.querySelector("#us-inv"); if (inv) inv.onclick = () => inviteCodeModal();
    const lnk = v.querySelector("#us-link"); if (lnk) lnk.onclick = () => pinLinkModal();
    v.querySelectorAll("[data-upin]").forEach(b => b.onclick = () => pinSetModal(Store.get("users", b.dataset.upin)));
    if (Store.mode === "cloud") Store.cloudCall("pinList", {}).then(ids => { const has = new Set(ids || []); v.querySelectorAll("[data-pinst]").forEach(el => { const on = has.has(el.dataset.pinst); el.textContent = on ? "✔ ມີ PIN" : "— ບໍ່ມີ"; el.className = on ? "text-green-600 text-sm" : "hint"; }); }).catch(e => v.querySelectorAll("[data-pinst]").forEach(el => { el.textContent = "?"; el.title = e.message; }));
    v.querySelector("#us-perms").onclick = () => permsEditorModal();
    v.querySelector("#us-add").onclick = () => userEditModal();
    v.querySelectorAll("[data-ue]").forEach(b => b.onclick = () => userEditModal(Store.get("users", b.dataset.ue)));
    v.querySelectorAll("[data-ut]").forEach(b => b.onclick = () => { const u = Store.get("users", b.dataset.ut); Store.update("users", u.id, { status: (u.status || "active") === "active" ? "inactive" : "active" }); usersPage(); });
    v.querySelectorAll("[data-ud]").forEach(b => b.onclick = () => { const u = Store.get("users", b.dataset.ud); UI.confirmDialog("ຖອນຜູ້ໃຊ້ " + u.name + "?", () => { Store.remove("users", u.id); usersPage(); }); });
  }
  // PIN sign-in: the owner types each person's PIN here (kept only as a hash in Script Properties, never in the Sheet)
  function pinSetModal(u) {
    if (!u) return;
    UI.modal("🔑 PIN ຂອງ " + u.name, `<p class="hint mb-3">ຕົວເລກ 4–8 ຕົວ. ຄົນນີ້ເຂົ້າ ERP ດ້ວຍ ລິ້ງເຂົ້າລະບົບ + ຊື່ + PIN ໄດ້ທຸກເຄື່ອງ, ບົດບາດ: <b>${E(u.role)}</b>.</p>
      <label class="label">PIN ໃໝ່</label><input class="input mb-2" id="pn-a" type="password" inputmode="numeric" autocomplete="new-password">
      <label class="label">ໃສ່ PIN ອີກເທື່ອ</label><input class="input mb-3" id="pn-b" type="password" inputmode="numeric" autocomplete="new-password">
      <div class="flex justify-between gap-2"><button class="btn btn-ghost text-red-500" id="pn-del">ລຶບ PIN</button><span><button class="btn btn-ghost" data-cancel>ຍົກເລີກ</button> <button class="btn btn-primary" id="pn-ok">ບັນທຶກ PIN</button></span></div>`,
      { onMount: (bd, close) => {
        const send = async pin => { try { await Store.syncNow(); await Store.cloudCall("setPin", { uid: u.id, pin }); close(); UI.toast(pin ? "ຕັ້ງ PIN ໃຫ້ " + u.name + " ແລ້ວ" : "ລຶບ PIN ແລ້ວ", "ok"); usersPage(); } catch (e) { UI.toast(e.message, "err"); } };
        bd.querySelector("[data-cancel]").onclick = close;
        bd.querySelector("#pn-ok").onclick = () => { const a = bd.querySelector("#pn-a").value, b = bd.querySelector("#pn-b").value; if (!/^\d{4,8}$/.test(a)) return UI.toast("PIN ຕ້ອງເປັນຕົວເລກ 4–8 ຕົວ", "err"); if (a !== b) return UI.toast("PIN 2 ຊ່ອງບໍ່ກົງກັນ", "err"); send(a); };
        bd.querySelector("#pn-del").onclick = () => UI.confirmDialog("ລຶບ PIN ຂອງ " + u.name + "? ຄົນນີ້ຈະເຂົ້າດ້ວຍລິ້ງບໍ່ໄດ້ ແລະ ຖືກອອກຈາກທຸກເຄື່ອງ.", () => send(""));
      } });
  }
  function pinLinkModal() {
    const m = /\/macros\/s\/([A-Za-z0-9_-]{20,120})\/exec/.exec(Store.cloudInfo().url || "");
    if (!m) return UI.toast("ບໍ່ພົບ URL Apps Script ຂອງບໍລິສັດນີ້", "err");
    const link = location.origin + location.pathname + "?gs=" + m[1];
    UI.modal("🔗 ລິ້ງເຂົ້າລະບົບ " + E((activeCompany() || {}).name || ""), `<p class="hint mb-3">ສົ່ງລິ້ງນີ້ໃຫ້ຄົນທີ່ມີ PIN. ເປີດເທື່ອທຳອິດ → ເລືອກຊື່ + PIN → ເຄື່ອງນັ້ນຈື່ບໍລິສັດໄວ້. ລິ້ງຢ່າງດຽວເຂົ້າບໍ່ໄດ້ ຕ້ອງມີ PIN.</p>
      <div class="flex items-center gap-2"><input class="input font-mono text-xs" id="pl-l" value="${E(link)}" readonly><button class="btn btn-primary" id="pl-c">ສຳເນົາ</button></div>
      <p class="hint mt-3">⚠ ໃຊ້ໄດ້ຫຼັງຈາກອັບເດດ Apps Script ເປັນເວີຊັນທີ່ມີ PIN (gas/Cloud.gs) ແລ້ວເທົ່ານັ້ນ.</p>`,
      { onMount: bd => { bd.querySelector("#pl-c").onclick = () => { const el = bd.querySelector("#pl-l"); el.select(); try { if (navigator.clipboard) navigator.clipboard.writeText(link); else document.execCommand("copy"); } catch (e) { document.execCommand("copy"); } UI.toast("ສຳເນົາລິ້ງແລ້ວ", "ok"); }; } });
  }
  // Admin: tick which functions each role may use in each module
  function permsEditorModal(roleSel) {
    const roles = Object.keys(ROLE_PERMS), mods = Perms.modules();
    const role = roleSel || roles.filter(r => r !== "Admin")[0];
    const locked = role === "Admin";
    const rows = mods.map(([m, label]) => {
      const cur = Perms.get(role, m);
      return `<tr><td>${E(label)}</td>` + Perms.FUNCS.map(([f]) => `<td class="num"><input type="checkbox" data-m="${m}" data-f="${f}" ${cur.indexOf(f) !== -1 ? "checked" : ""} ${locked || (m === "dashboard" && f === "view") ? "disabled" : ""}></td>`).join("") + `</tr>`;
    }).join("");
    UI.modal("🔐 ຕັ້ງສິດແຕ່ລະຟັງຊັນ", `
      <div class="flex flex-wrap items-center gap-2 mb-3">
        <label class="field" style="margin:0">ບົດບາດ</label>
        <select class="input" id="pe-role" style="width:auto">${roles.map(r => `<option value="${r}" ${r === role ? "selected" : ""}>${E(r)}${Perms.isCustom(r) ? " *" : ""}</option>`).join("")}</select>
        <span class="hint">${locked ? "Admin ມີສິດເຕັມສະເໝີ ແກ້ບໍ່ໄດ້" : "* = ຖືກປັບແຕ່ງແລ້ວ. ຕິກ \"ເບິ່ງ\" ອອກ = ເຊື່ອງໂມດູນນັ້ນ"}</span>
      </div>
      <div class="overflow-x-auto"><table class="data"><thead><tr><th>ໂມດູນ</th>${Perms.FUNCS.map(([, l]) => `<th class="num" style="font-size:12px">${E(l)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>
      <div class="flex justify-between gap-2 mt-4">
        <button class="btn btn-ghost" id="pe-reset" ${locked ? "disabled" : ""}>ຄືນຄ່າເລີ່ມຕົ້ນ</button>
        <div class="flex gap-2"><button class="btn btn-ghost" data-cancel>ປິດ</button><button class="btn btn-primary" id="pe-save" ${locked ? "disabled" : ""}>ບັນທຶກ</button></div>
      </div>
      <p class="hint mt-3">ສິດນີ້ຄວບຄຸມໜ້າຈໍ (ເຊື່ອງປຸ່ມ + ປະຕິເສດການກົດ). ບົດບາດຂອງຜູ້ໃຊ້ຍັງເກັບໃນ browser ສະນັ້ນບໍ່ແມ່ນຄວາມປອດໄພເຕັມຮູບແບບ ຈົນກວ່າ backend ຈະກວດສິດ.</p>`,
      { wide: true, onMount: (body, close) => {
        body.querySelector("#pe-role").onchange = e => permsEditorModal(e.target.value);
        body.querySelector("[data-cancel]").onclick = close;
        // turning "view" off clears the rest; ticking any function turns "view" on
        body.querySelectorAll("input[data-m]").forEach(cb => cb.onchange = () => {
          const m = cb.dataset.m, box = f => body.querySelector(`input[data-m="${m}"][data-f="${f}"]`);
          if (cb.dataset.f === "view" && !cb.checked) Perms.ALL.forEach(f => { box(f).checked = false; });
          else if (cb.checked) box("view").checked = true;
        });
        body.querySelector("#pe-reset").onclick = () => UI.confirmDialog("ຄືນສິດຂອງ " + role + " ເປັນຄ່າເລີ່ມຕົ້ນ?", () => { Perms.reset(role); Acc.audit("edit", "role_perms", role, "reset"); permsEditorModal(role); UI.toast("ຄືນຄ່າແລ້ວ", "ok"); });
        body.querySelector("#pe-save").onclick = () => {
          let n = 0;
          mods.forEach(([m]) => {
            const next = Perms.ALL.filter(f => body.querySelector(`input[data-m="${m}"][data-f="${f}"]`).checked);
            if (next.join() !== Perms.get(role, m).join()) { Perms.set(role, m, next); n++; }
          });
          Acc.audit("edit", "role_perms", role, n + " modules");
          buildNav(); permsEditorModal(role); UI.toast("ບັນທຶກສິດ " + role + " ແລ້ວ (" + n + " ໂມດູນ)", "ok");
        };
      } });
  }
  function userEditModal(u) {
    const roles = Object.keys(ROLE_PERMS);
    const deps = Store.all("departments");
    formModal(u ? "✎ ແກ້ໄຂຜູ້ໃຊ້" : "+ ເພີ່ມຜູ້ໃຊ້", [
      { name: "name", label: "ຊື່", col: "col-span-2" },
      { name: "email", label: "ອີເມລ", col: "col-span-2" },
      { name: "role", label: "ສິດ (ບົດບາດ)", type: "select", options: roles.map(r => ({ value: r, label: r })), col: "col-span-1" },
      { name: "status", label: "ສະຖານະ", type: "select", options: [{ value: "active", label: "ໃຊ້ງານ" }, { value: "inactive", label: "ປິດ" }], col: "col-span-1" },
      { name: "dept_id", label: "ພະແນກ", type: "select", options: [{ value: "", label: "— ບໍ່ລະບຸ —" }].concat(deps.map(dp => ({ value: dp.id, label: dp.name }))), col: "col-span-2" }
    ], u ? { name: u.name, email: u.email || "", role: u.role, status: u.status || "active", dept_id: u.dept_id || "" } : { role: "Viewer", status: "active" }, (d, close) => {
      if (!d.name.trim()) return UI.toast("ໃສ່ຊື່", "warn");
      if (u) Store.update("users", u.id, d); else Store.insert("users", Object.assign({ created_at: new Date().toISOString() }, d));
      close(); usersPage(); UI.toast("ບັນທຶກແລ້ວ", "ok");
    });
  }
  function inviteCodeModal() {
    const code = "LAOFE-" + Math.random().toString(36).slice(2, 8).toUpperCase();
    UI.modal("🔗 ລະຫັດເຊີນ", `<p class="hint mb-3">ແບ່ງລະຫັດນີ້ໃຫ້ຜູ້ໃຊ້ໃໝ່ (demo — ບໍ່ມີ login ຈິງ). ໃນ Cloud Mode ຄວນຕັ້ງລະບົບ auth ຈິງໃນ Apps Script.</p><div class="flex items-center gap-2"><input class="input font-mono" id="ic-code" value="${code}" readonly><button class="btn btn-primary" id="ic-copy">ສຳເນົາ</button></div>`,
      { onMount: (body) => { body.querySelector("#ic-copy").onclick = () => { const el = body.querySelector("#ic-code"); el.select(); try { document.execCommand("copy"); } catch (e) {} UI.toast("ສຳເນົາລະຫັດແລ້ວ", "ok"); }; } });
  }

  /* ================= ✅ ວຽກຂອງຂ້ອຍ (My Tasks) ================= */
  /* ================= ເງິນແຮ: who holds how much, for how long ================= */
  // One row per person. Source of truth is the request engine (ADV paid & not yet cleared by a CLR).
  function advances() {
    const today = UI.today(), DAY = 864e5;
    const days = a => Math.max(0, Math.floor((Date.parse(today) - Date.parse(a.paid_at || a.date)) / DAY));
    const open = Flows.openAdvances(), canNew = canDo("create", "advances");
    const by = {};
    open.forEach(a => { (by[a.payee] = by[a.payee] || []).push(a); });
    const people = Object.keys(by).map(name => {
      const list = by[name].sort((x, y) => (x.paid_at || "").localeCompare(y.paid_at || ""));
      const total = Acc.round(list.reduce((s2, a) => s2 + Number(a.amount), 0));
      const late = list.filter(a => a.due_clear && a.due_clear < today);
      return { name, list, total, oldest: days(list[0]), late: late.length, lateAmt: Acc.round(late.reduce((s2, a) => s2 + Number(a.amount), 0)) };
    }).sort((a, b) => b.total - a.total);
    const totalAll = Acc.round(people.reduce((s2, p) => s2 + p.total, 0)), lateAll = Acc.round(people.reduce((s2, p) => s2 + p.lateAmt, 0));
    const pending = Store.all("requests").filter(r => r.type === "ADV" && (r.stage === "approval" || r.stage === "payout")).length;
    view().innerHTML = UI.pageHead("ເງິນແຮ", "ຕິດຕາມຜູ້ຖືເງິນແຮທີ່ຍັງຄ້າງເຄລຍ · ກຳນົດເຄລຍ " + Flows.settings().clear_days + " ວັນ",
        `<button class="btn btn-primary btn-lg" id="adv-new" ${canNew ? "" : "hidden"}>＋ ເບີກເງິນແຮ</button>`) +
      `<div class="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">${UI.kpi("ຍອດຄ້າງເຄລຍ", M(totalAll), people.length + " ຄົນ · " + open.length + " ໃບ", "#0f172a")}
        ${UI.kpi("ເກີນກຳນົດ", M(lateAll), people.filter(p => p.late).length + " ຄົນ", lateAll ? "#b91c1c" : "#15803d")}
        ${UI.kpi("ລໍອະນຸມັດ / ລໍຈ່າຍ", String(pending), "ຄຳຂໍເບີກທີ່ຍັງບໍ່ຈົບ", "#b45309")}
        ${UI.kpi("ຜູ້ຖືສູງສຸດ", people[0] ? E(people[0].name) : "-", people[0] ? M(people[0].total) : "", "#0f172a")}</div>` +
      (people.length ? UI.table([
        { h: "ຜູ້ຖືເງິນແຮ", render: p => `<b>${E(p.name)}</b><div class="hint">${p.list.length} ໃບ</div>` },
        { h: "ຍອດຄ້າງ", cls: "num", render: p => M(p.total) },
        { h: "ເກົ່າສຸດ", cls: "num", render: p => p.oldest + " ວັນ" },
        { h: "ສະຖານະ", render: p => p.late ? `<span class="chip s-bad">ເກີນກຳນົດ ${p.late} ໃບ · ${M(p.lateAmt)}</span>` : `<span class="chip s-done">ຢູ່ໃນກຳນົດ</span>` },
        { h: "", render: p => `<button class="btn btn-primary btn-sm" data-adv="${E(p.name)}">ເບິ່ງ / ເຄລຍ</button> <button class="btn btn-ghost btn-sm" data-advp="${E(p.name)}">ພິມຢັ້ງຢືນຍອດ</button>` }
      ], people) : `<div class="ac-empty">ບໍ່ມີເງິນແຮຄ້າງເຄລຍ</div>`);
    const v = view(), byName = n => people.find(p => p.name === n);
    const go = id => { location.hash = "#/requests?id=" + id; };
    if (v.querySelector("#adv-new")) v.querySelector("#adv-new").onclick = () => FlowsUI.newRequest("ADV");
    v.querySelectorAll("[data-adv]").forEach(b => b.onclick = () => advanceDetail(byName(b.dataset.adv), days, go));
    v.querySelectorAll("[data-advp]").forEach(b => b.onclick = () => advanceConfirmPrint(byName(b.dataset.advp), today));
  }
  function advanceDetail(p, days, go) {
    const today = UI.today();
    UI.modal("ເງິນແຮ · " + p.name, `<p class="hint mb-2">ຍອດຄ້າງ <b>${M(p.total)}</b> · ${p.list.length} ໃບ</p>
      <table class="data"><thead><tr><th>ເລກທີ</th><th>ຈຸດປະສົງ</th><th class="num">ຍອດ</th><th class="num">ຄ້າງ (ວັນ)</th><th>ກຳນົດເຄລຍ</th><th></th></tr></thead><tbody>
      ${p.list.map(a => { const late = a.due_clear && a.due_clear < today; return `<tr><td><a class="text-brand-700" href="#/requests?id=${E(a.id)}" data-go="${E(a.id)}">${E(a.number)}</a></td><td>${E(a.purpose)}</td><td class="num">${M(a.amount)}</td><td class="num">${days(a)}</td>
        <td>${late ? `<span class="chip s-bad">${E(a.due_clear)}</span>` : E(a.due_clear || "")}</td><td><button class="btn btn-primary btn-sm" data-clr="${E(a.id)}">ເຄລຍ</button></td></tr>`; }).join("")}
      </tbody></table>`, { wide: true, onMount: (bd, close) => {
        bd.querySelectorAll("[data-go]").forEach(a => a.onclick = e => { e.preventDefault(); close(); go(a.dataset.go); });
        bd.querySelectorAll("[data-clr]").forEach(b => b.onclick = () => { close(); FlowsUI.newRequest("CLR", b.dataset.clr); });
      } });
  }
  // ໃບຢັ້ງຢືນຍອດ: the holder signs that the balance is right (what the year-end audit asks for)
  function advanceConfirmPrint(p, asOf) {
    proPrint("ໃບຢັ້ງຢືນຍອດເງິນແຮ " + p.name, {
      docTitle: "ໃບຢັ້ງຢືນຍອດເງິນແຮ", party: { title: "ຜູ້ຖືເງິນແຮ", name: p.name }, meta: [["ວັນທີ", asOf]],
      cols: ["ເລກທີ", "ຈຸດປະສົງ", "ວັນທີເບີກ", "ກຳນົດເຄລຍ", "ຍອດ (₭)"],
      rows: p.list.map(a => [E(a.number), E(a.purpose), E(UI.fmtDate(a.paid_at || a.date)), E(a.due_clear || ""), Math.round(a.amount).toLocaleString("en-US")]),
      totals: [["ຍອດຄ້າງລວມ", Math.round(p.total).toLocaleString("en-US") + " ₭", true]],
      note: "ຂ້າພະເຈົ້າຢືນຢັນວ່າຍອດເງິນແຮຄ້າງຂ້າງເທິງຖືກຕ້ອງ ແລະ ຈະເຄລຍພ້ອມໃບບິນຕາມກຳນົດ.", signLabels: ["ຜູ້ຖືເງິນແຮ", "ຜູ້ກວດ / ບັນຊີ"]
    });
  }

  /* ================= ຂໍເບີກ: one entry point for money requests ================= */
  // Pick what you need → fill the form → approvers sign → it posts itself. Engine and approval chain live in Flows.

  function mytasks() {
    const role = currentRole();
    const groups = [];
    const now = new Date();
    // POS days waiting for a person (held / blocked)
    if (allowed("posin")) { const pd = Store.where("pos_days", x => x.status === "held" || x.status === "blocked"); if (pd.length) groups.push({ ic: "🔗", t: "ຍອດຂາຍ POS ລໍກວດ / ຕິດຂັດ", items: pd.slice(0, 8).map(x => ({ label: x.date + " " + x.branch_name + " — " + (x.issues.find(i => i.level !== "info") || { msg: "" }).msg, go: "#/posin" })) }); }
    // ອະນຸມັດເອກະສານ (ຖ້າເປັນຜູ້ອະນຸມັດ)
    const docAppr = Store.where("documents", x => x.status === "pending" && docCanApproveThis(x));
    if (docAppr.length) groups.push({ ic: "📁", t: "ເອກະສານລໍທ່ານອະນຸມັດ", items: docAppr.map(x => ({ label: x.name, go: "#/docs" })) });
    // ອະນຸມັດ Invoice/Bill
    const invAppr = canApprove() ? Store.where("invoices", i => i.status === "pending") : [];
    const billAppr = canApprove() ? Store.where("bills", b => b.status === "pending") : [];
    if (invAppr.length || billAppr.length) groups.push({ ic: "⏳", t: "ໃບແຈ້ງໜີ້/Bill ລໍອະນຸມັດ", items: [...invAppr.map(i => ({ label: "Invoice " + i.number, go: "#/invoices" })), ...billAppr.map(b => ({ label: "Bill " + b.number, go: "#/bills" }))] });
    // ເອກະສານທ່ານຕ້ອງແກ້
    const docRev = Store.where("documents", x => x.status === "revision" && x.created_role === role);
    if (docRev.length) groups.push({ ic: "✎", t: "ເອກະສານທ່ານຕ້ອງແກ້ໄຂ ແລ້ວສົ່ງຄືນ", items: docRev.map(x => ({ label: x.name + (x.revision_note ? " — " + x.revision_note : ""), go: "#/docs" })) });
    // ແຈ້ງການຕ້ອງຮັບຊາບ
    let acks = []; try { acks = myPendingAcks(); } catch (e) {}
    if (acks.length) groups.push({ ic: "📢", t: "ແຈ້ງການທີ່ຕ້ອງກົດຮັບຊາບ", items: acks.map(a => ({ label: a.title, go: "#/announce" })) });
    // ເອກະສານດ້ານການເງິນ (ຖ້າມີສິດ)
    if (allowed("invoices")) {
      const rec = Store.where("invoices", i => i.status === "posted" || i.status === "partial");
      const od = rec.filter(i => i.due_date && new Date(i.due_date) < now);
      if (od.length) groups.push({ ic: "🔴", t: "Invoice ເກີນກຳນົດ — ຕິດຕາມທວງ", items: od.slice(0, 20).map(i => ({ label: i.number + " · " + M(Number(i.total) - (Number(i.paid) || 0)), go: "#/invoices" })) });
      const dr = Store.where("invoices", i => i.status === "draft");
      if (dr.length) groups.push({ ic: "📝", t: "Invoice ຮ່າງ ຍັງບໍ່ Post", items: dr.slice(0, 20).map(i => ({ label: i.number, go: "#/invoices" })) });
    }
    if (allowed("bills")) { const pb = Store.where("bills", b => (b.status === "posted" || b.status === "partial")); if (pb.length) groups.push({ ic: "💸", t: "Bill ຄ້າງຈ່າຍ", items: pb.slice(0, 20).map(b => ({ label: b.number + " · " + M(Number(b.total) - (Number(b.paid) || 0)), go: "#/bills" })) }); }
    // ສິນຄ້າໃກ້ໝົດ (warehouse)
    if (allowed("inventory")) { const low = Store.where("items", i => i.type === "stock" && Number(i.qty) <= Number(i.reorder_point)); if (low.length) groups.push({ ic: "📦", t: "ສິນຄ້າໃກ້ໝົດ — ຄວນສັ່ງຊື້", items: low.slice(0, 20).map(i => ({ label: i.name + " · ຄົງ " + i.qty, go: "#/inventory" })) }); }

    const totalTasks = groups.reduce((s, g) => s + g.items.length, 0);
    view().innerHTML = UI.pageHead("✅ ວຽກຂອງຂ້ອຍ", "ບົດບາດ: " + role + " · ສິ່ງທີ່ຕ້ອງດຳເນີນການ " + totalTasks + " ລາຍການ", "") +
      (groups.length ? groups.map(g => `<div class="card p-4 mb-3"><h3 class="font-semibold mb-2">${g.ic} ${E(g.t)} <span class="badge amber">${g.items.length}</span></h3><div class="space-y-1">${g.items.map(it => `<a class="flex items-center justify-between text-sm px-2 py-1.5 rounded hover:bg-slate-50 cursor-pointer" data-goto="${it.go}"><span>${E(it.label)}</span><span class="text-brand-600">ໄປ →</span></a>`).join("")}</div></div>`).join("")
        : `<div class="card p-12 text-center"><div class="text-5xl mb-3">🎉</div><div class="font-semibold text-lg">ບໍ່ມີວຽກຄ້າງ!</div><div class="hint mt-1">ທຸກຢ່າງຮຽບຮ້ອຍດີແລ້ວ</div></div>`);
    view().querySelectorAll("[data-goto]").forEach(a => a.onclick = () => location.hash = a.dataset.goto);
  }

  /* ================= 🏢 ADMIN: ໂຄງສ້າງອົງກອນ / ພະແນກ ================= */
  function departmentsPage() {
    if (!canAdmin()) { view().innerHTML = UI.pageHead("ໂຄງສ້າງອົງກອນ", "", "") + `<div class="card p-10 text-center text-slate-400">ສະເພາະ Admin ເທົ່ານັ້ນ</div>`; return; }
    const deps = Store.all("departments");
    const users = Store.all("users");
    view().innerHTML = UI.pageHead("🏢 ໂຄງສ້າງອົງກອນ / ພະແນກ", "ຈັດກຸ່ມພະນັກງານຕາມພະແນກ",
      `<button class="btn btn-primary" id="dp-add">+ ພະແນກ</button>`) +
      (deps.length ? `<div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">${deps.map(dp => {
        const members = users.filter(u => u.dept_id === dp.id);
        return `<div class="card p-4"><div class="flex items-start justify-between"><div><div class="font-semibold">🏢 ${E(dp.name)}</div>${dp.head ? `<div class="hint">ຫົວໜ້າ: ${E(dp.head)}</div>` : ""}</div><div class="flex gap-1"><button class="btn btn-ghost btn-sm" data-dpe="${E(dp.id)}">✎</button><button class="btn btn-ghost btn-sm text-red-500" data-dpd="${E(dp.id)}">🗑</button></div></div><div class="hint mt-2">${members.length} ຄົນ</div>${members.length ? `<div class="mt-1 flex flex-wrap gap-1">${members.map(u => `<span class="badge gray">${E(u.name)}</span>`).join("")}</div>` : ""}</div>`;
      }).join("")}</div>` : `<div class="card p-10 text-center text-slate-400">ຍັງບໍ່ມີພະແນກ — ກົດ + ພະແນກ</div>`);
    const v = view();
    v.querySelector("#dp-add").onclick = () => deptEditModal();
    v.querySelectorAll("[data-dpe]").forEach(b => b.onclick = () => deptEditModal(Store.get("departments", b.dataset.dpe)));
    v.querySelectorAll("[data-dpd]").forEach(b => b.onclick = () => { const dp = Store.get("departments", b.dataset.dpd); UI.confirmDialog("ລຶບພະແນກ " + dp.name + "?", () => { Store.remove("departments", dp.id); Store.where("users", u => u.dept_id === dp.id).forEach(u => Store.update("users", u.id, { dept_id: "" })); departmentsPage(); }); });
  }
  function deptEditModal(dp) {
    formModal(dp ? "✎ ແກ້ໄຂພະແນກ" : "+ ພະແນກໃໝ່", [
      { name: "name", label: "ຊື່ພະແນກ", col: "col-span-2" },
      { name: "head", label: "ຫົວໜ້າພະແນກ (ຊື່)", col: "col-span-2" }
    ], dp ? { name: dp.name, head: dp.head || "" } : {}, (d, close) => {
      if (!d.name.trim()) return UI.toast("ໃສ່ຊື່", "warn");
      if (dp) Store.update("departments", dp.id, d); else Store.insert("departments", Object.assign({ created_at: new Date().toISOString() }, d));
      close(); departmentsPage(); UI.toast("ບັນທຶກແລ້ວ", "ok");
    });
  }

  /* ================= 🎓 Guided Tour (ຄັ້ງທຳອິດ) ================= */
  const TOUR_STEPS = [
    { ic: "👋", title: "ຍິນດີຕ້ອນຮັບສູ່ ST ERP", body: "ລະບົບ ERP ບັນຊີ + POS ຂາຍໜ້າຮ້ານ + ຈັດການເອກະສານ (DMS) ຄົບໃນບ່ອນດຽວ. ຂ້ອຍຈະພາເບິ່ງ 6 ຈຸດສຳຄັນ (30 ວິ)." },
    { ic: "✅", title: "ວຽກຂອງຂ້ອຍ", body: "ໜ້າ 'ວຽກຂອງຂ້ອຍ' ລວມທຸກສິ່ງທີ່ທ່ານຕ້ອງເຮັດ — ອະນຸມັດ, ແກ້ໄຂ, ຮັບຊາບແຈ້ງການ, ທວງໜີ້ — ຕາມບົດບາດ. ເປີດເບິ່ງທຸກເຊົ້າ.", nav: "mytasks" },
    { ic: "📁", title: "ຈັດການເອກະສານ", body: "ອັບໂຫລດໄຟລ໌ → ຂໍອະນຸມັດຕາມໂຊ່ (workflow) → ເຜີຍແຜ່. ຈັດໂຟນເດີ, Tags, ແນບໃສ່ Invoice/Bill ໄດ້. ມີແຈ້ງການທີ່ຕ້ອງກົດ 'ຮັບຊາບ'.", nav: "docs" },
    { ic: "🔔", title: "ແຈ້ງເຕືອນ & ຄົ້ນຫາໄວ", body: "ກະດິງ 🔔 ເທິງຂວາ ບອກສິ່ງທີ່ຕ້ອງເຮັດ. ກົດ Ctrl+K ເພື່ອຄົ້ນຫາ/ໄປໜ້າໃດກໍ່ໄດ້ໄວໆ." },
    { ic: "📘", title: "ຕ້ອງການຄວາມຊ່ວຍເຫຼືອ?", body: "ກົດ F1 ຫຼື ປຸ່ມ '📘 ຄູ່ມື' ມຸມຊ້າຍລຸ່ມ ເພື່ອເປີດຄູ່ມື ຫຼື ຊົມທົວຣ໌ນີ້ຄືນ. ເລີ່ມໃຊ້ໄດ້ເລີຍ!" }
  ];
  function fableTour(force) {
    let done; try { done = localStorage.getItem("laobooks_tour_done"); } catch (e) {}
    if (done && !force) return;
    let i = 0;
    const clearHi = () => document.querySelectorAll(".tour-hi").forEach(el => { el.style.boxShadow = ""; el.classList.remove("tour-hi"); });
    const render = () => {
      clearHi();
      const s = TOUR_STEPS[i];
      if (s.nav) { const link = document.querySelector(`#nav a[href="#/${s.nav}"]`); if (link) { link.classList.add("tour-hi"); link.style.boxShadow = "0 0 0 3px #0abab5, 0 0 20px rgba(10,186,181,.6)"; try { if (link.scrollIntoView) link.scrollIntoView({ block: "center" }); } catch (e) {} } }
      let wrap = document.getElementById("fableTour");
      if (!wrap) { wrap = document.createElement("div"); wrap.id = "fableTour"; document.body.appendChild(wrap); }
      wrap.innerHTML = `<div style="position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:70;display:flex;align-items:center;justify-content:center;padding:20px" data-tbg>
        <div style="width:min(440px,92vw);background:#fff;border-radius:16px;box-shadow:0 24px 64px rgba(0,0,0,.35);overflow:hidden">
          <div style="background:linear-gradient(135deg,#0abab5,#0c7c79);color:#fff;padding:20px 22px"><div style="font-size:34px">${s.ic}</div><div style="font-size:19px;font-weight:bold;margin-top:6px">${E(s.title)}</div></div>
          <div style="padding:18px 22px;font-size:14px;color:#334155;line-height:1.7">${E(s.body)}</div>
          <div style="padding:0 22px 18px;display:flex;align-items:center;gap:8px">
            <div style="display:flex;gap:5px;flex:1">${TOUR_STEPS.map((_, k) => `<span style="width:8px;height:8px;border-radius:50%;background:${k === i ? "#0abab5" : "#cbd5e1"}"></span>`).join("")}</div>
            ${i > 0 ? `<button class="btn btn-ghost btn-sm" data-tprev>ກັບ</button>` : ""}
            <button class="btn btn-ghost btn-sm" data-tskip>ຂ້າມ</button>
            <button class="btn btn-primary btn-sm" data-tnext>${i === TOUR_STEPS.length - 1 ? "ເລີ່ມໃຊ້ ✓" : "ຕໍ່ໄປ →"}</button>
          </div>
        </div></div>`;
      const fin = () => { clearHi(); wrap.remove(); try { localStorage.setItem("laobooks_tour_done", "1"); } catch (e) {} };
      wrap.querySelector("[data-tnext]").onclick = () => { if (i === TOUR_STEPS.length - 1) fin(); else { i++; render(); } };
      wrap.querySelector("[data-tskip]").onclick = fin;
      const pv = wrap.querySelector("[data-tprev]"); if (pv) pv.onclick = () => { i--; render(); };
    };
    render();
  }

  /* ---------- Init (ເອີ້ນຈາກ boot) ---------- */
  function fableInit() {
    fableRefreshNotifs();
    if (window.__fableWired) return;
    window.__fableWired = true;
    const nb = document.getElementById("notifBtn"), np = document.getElementById("notifPanel");
    if (nb && np) {
      nb.onclick = () => { if (np.classList.contains("hidden")) { fableRenderNotifPanel(); np.classList.remove("hidden"); } else np.classList.add("hidden"); };
      document.addEventListener("click", e => { if (!np.contains(e.target) && !nb.contains(e.target)) np.classList.add("hidden"); });
    }
    const hb = document.getElementById("helpBtn"); if (hb) hb.onclick = () => fableHelpModal();
    window.addEventListener("hashchange", fableRefreshNotifs);
    document.addEventListener("keydown", e => {
      if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === "k") { e.preventDefault(); fableOpenPalette(); }
      else if (e.key === "F1") { e.preventDefault(); fableHelpModal(); }
      else if (e.key === "Escape") { const p = document.getElementById("fablePalette"); if (p) p.remove(); }
    });
    // ເຕືອນ backup ຄັ້ງດຽວຕໍ່ session
    try {
      const lastBk = Number(localStorage.getItem("laobooks_last_backup")) || 0;
      if (!window.__fableBkWarned && Store.all("journal_entries").length && (Date.now() - lastBk) > 7 * 864e5) {
        window.__fableBkWarned = true;
        setTimeout(() => UI.toast("💾 ແນະນຳ: ບໍ່ໄດ້ສຳຮອງຂໍ້ມູນດົນແລ້ວ — ໄປທີ ຕັ້ງຄ່າ → Backup", "warn"), 1600);
      }
    } catch (e) {}
    // Guided tour ຄັ້ງທຳອິດ
    try { document.addEventListener("click", () => { window.__userActed = true; }, { once: true, capture: true }); setTimeout(() => { if (!window.__userActed) fableTour(); }, 800); } catch (e) {}
  }

  const ROUTES = { hub: () => DocHub.page(), review: () => ReviewUI.page(), gate: () => GateUI.page(), fs: () => FSUI.page(), posin: () => PosinUI.page(), advances, disburse: () => { location.hash = "#/requests"; }, procure: () => ProcureUI.page(), requests: () => FlowsUI.page(), dashboard, mytasks, pos, customers, invoices, vendors, bills, inventory, banking, gl, assets, payroll, budget, reports, settings, docs, tags: tagsPage, announce: announcePage, workflows: workflowsPage, doctemplates: docTemplatesPage, usersadmin: usersPage, departments: departmentsPage };
  function router() {
    const route = (location.hash.replace("#/", "") || "dashboard").split("?")[0];
    setActive(route);
    document.getElementById("sidebar").classList.add("-translate-x-full");
    if (!allowed(route)) {
      view().innerHTML = UI.pageHead("ບໍ່ມີສິດເຂົ້າ", "", "") + `<div class="card p-10 text-center text-slate-500">ບົດບາດ <b>${E(currentRole())}</b> ບໍ່ມີສິດເຂົ້າໂມດູນນີ້<div class="mt-4"><a class="btn btn-primary" href="#/dashboard">ກັບໜ້າຫຼັກ</a></div></div>`;
      return;
    }
    view().dataset.route = route;
    (ROUTES[route] || dashboard)();
    window.scrollTo(0, 0);
  }

  /* ---------------- Cloud (Google Sheet) connection ---------------- */
  function cloudPanelHTML() {
    const ci = Store.cloudInfo();
    if (ci.on) return `<div class="card p-4 mb-3" style="background:#f0fdf4"><b>☁ ເຊື່ອມ Google Sheet ແລ້ວ</b>
      <div class="hint mt-1" style="word-break:break-all">${E(ci.url.replace(/^(https:\/\/script\.google\.com\/macros\/s\/.{8}).*(.{6}\/exec)$/, "$1…$2"))}${ci.from === "config" ? " (ຈາກ config.js)" : ""}</div>
      <div class="text-sm mt-2" id="cl-state">${ci.pending ? "⏳ ລໍສົ່ງ " + ci.pending + " ລາຍການ" : "✔ ສົ່ງຄົບແລ້ວ"}${ci.error ? ' · <span class="text-red-600">' + E(ci.error) + "</span>" : ""}</div>
      <div class="flex flex-wrap gap-2 mt-3"><button class="btn btn-ghost btn-sm" id="cl-sync">⟳ ສົ່ງດຽວນີ້</button>${ci.from === "browser" ? '<button class="btn btn-ghost btn-sm" id="cl-off">ຕັດການເຊື່ອມ (ເຄື່ອງນີ້)</button>' : ""}</div></div>`;
    return `<div class="card p-4 mb-3" style="background:#fffbeb"><b>💾 ຂໍ້ມູນຢູ່ໃນ browser ເຄື່ອງນີ້ເທົ່ານັ້ນ</b>
      <p class="hint mt-1">ເຊື່ອມ Google Sheet ເພື່ອໃຫ້ເປີດໄດ້ທຸກເຄື່ອງ ແລະ ຂໍ້ມູນບໍ່ຫາຍ (ຕັ້ງ Apps Script ຕາມ gas/Cloud.gs).</p>
      <button class="btn btn-primary btn-sm mt-2" id="cl-on">☁ ເຊື່ອມ Google Sheet</button></div>`;
  }
  function cloudPanelBind(root) {
    const q = z => root.querySelector(z);
    if (q("#cl-on")) q("#cl-on").onclick = () => cloudConnectModal();
    if (q("#cl-sync")) q("#cl-sync").onclick = async () => { await Store.syncNow(); const ci = Store.cloudInfo(); UI.toast(ci.pending ? "ຍັງຄ້າງ " + ci.pending + (ci.error ? " · " + ci.error : "") : "ສົ່ງຄົບແລ້ວ", ci.pending ? "warn" : "ok"); router(); };
    if (q("#cl-off")) q("#cl-off").onclick = () => {
      const ci = Store.cloudInfo();
      UI.confirmDialog((ci.pending ? "⚠ ຍັງມີ " + ci.pending + " ລາຍການທີ່ຍັງບໍ່ໄດ້ສົ່ງ ຈະຫາຍ. " : "") + "ຕັດການເຊື່ອມ Google Sheet ໃນເຄື່ອງນີ້? ຂໍ້ມູນໃນ Sheet ບໍ່ຖືກລຶບ — ເຄື່ອງນີ້ຈະກັບໄປໃຊ້ຂໍ້ມູນໃນ browser.", () => { Store.cloudDisconnect(); location.reload(); });
    };
  }
  function cloudConnectModal() {
    const local = Store.collections().reduce((n, c) => n + Store.all(c).length, 0);
    UI.modal("ເຊື່ອມ Google Sheet", `<p class="hint mb-3">ໃຊ້ Apps Script ຂອງບໍລິສັດນີ້ (gas/Cloud.gs → Run setupCloud → Deploy Web app · Anyone). ແຕ່ລະບໍລິສັດໃຊ້ Sheet ຂອງຕົນເອງ.</p>
      <label class="label">URL Web app (ລົງທ້າຍ /exec)</label><input class="input mb-3" id="cl-url" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off">
      <label class="label">ERP_TOKEN</label><input class="input mb-3" id="cl-tok" type="password" placeholder="erp-…" autocomplete="off">
      <label class="flex items-center gap-2 mb-3"><input type="checkbox" id="cl-up" ${Store.mode === "demo" && !Store.slot ? "" : "checked"}> ຍ້າຍຂໍ້ມູນໃນ browser ນີ້ຂຶ້ນ Sheet (${local.toLocaleString()} ແຖວ · ໃຊ້ໄດ້ກັບ Sheet ເປົ່າເທົ່ານັ້ນ)</label>
      <div class="hint mb-3">ລະຫັດເກັບໃນ browser ເຄື່ອງນີ້ເທົ່ານັ້ນ. ເຄື່ອງອື່ນຕ້ອງເຊື່ອມເທື່ອໜຶ່ງ.</div>
      <div class="flex justify-end gap-2"><button class="btn btn-ghost" data-cancel>ຍົກເລີກ</button><button class="btn btn-primary" id="cl-go">ກວດ & ເຊື່ອມ</button></div>`, { onMount: (body, close) => {
        const go = body.querySelector("#cl-go");
        go.onclick = async () => {
          go.disabled = true; go.textContent = "ກຳລັງກວດ…";
          try {
            const r = await Store.cloudConnect(body.querySelector("#cl-url").value, body.querySelector("#cl-tok").value, { upload: body.querySelector("#cl-up").checked });
            close(); UI.toast("ເຊື່ອມແລ້ວ" + (r.remoteRows ? " · Sheet ມີ " + r.remoteRows + " ແຖວ" : ""), "ok"); setTimeout(() => location.reload(), 600);
          } catch (e) { UI.toast(e.message, "err"); go.disabled = false; go.textContent = "ກວດ & ເຊື່ອມ"; }
        };
      } });
  }

  /* ---------------- Boot ---------------- */
  async function boot() {
    applyAdvanced();
    autopostOnOpen();
    try { DocBox.purgeExpired(); } catch (e) { console.warn("trash purge:", e); }   // trash older than 30 days is erased
    try { const k = "laobooks_slot_init__" + Store.slot, pi = Store.slot && localStorage.getItem(k); if (pi) { const d = JSON.parse(pi); Store.update("settings", "company", { name: d.name, tin: d.tin }); localStorage.removeItem(k); } } catch (e) { console.warn("slot init:", e); }
    if (!Store.all("companies").length) { const sc = Store.get("settings", "company") || {}; Store.insert("companies", { name: sc.name || "ບໍລິສັດ", tin: sc.tin || "", logo: "" }); }
    [["1250","ເງິນຄ້ຳປະກັນຮັບ (Retention)","Asset"],["1350","ງານລະຫວ່າງດຳເນີນ (WIP)","Asset"],["2550","ເງິນຄ້ຳປະກັນຈ່າຍ","Liability"],["2600","ອາກອນກຳໄລ ຄ້າງຈ່າຍ","Liability"],["5600","ຄ່າອາກອນກຳໄລ","Expense"]].forEach(function(a){ if (!Acc.acc(a[0])) /* via alias: a template chart may already cover it */ Store.insert("accounts", { id: "acc_" + a[0], code: a[0], name: a[1], type: a[2], is_header: 0, is_active: 1 }); });
    const c = activeCompany();
    if (c) { const cn = document.getElementById("companyName"); cn.textContent = c.name; cn.style.cursor = "pointer"; cn.title = "ປ່ຽນບໍລິສັດ"; cn.onclick = () => (pinUser() ? pinUserModal() : currentRole() === "Admin" && !currentUser() ? companySwitchModal() : Entry.gate(true)); slotRemember(); }
    const badge = document.getElementById("conn-badge");
    badge.innerHTML = Store.mode === "cloud" ? '<span class="text-green-400">● Google Sheet</span>' : '<span class="text-amber-400">● Demo Mode</span>';
    try { fableInit(); } catch (e) { console.warn("fableInit:", e); }
  }

  async function init() {
    document.addEventListener("click", e => document.querySelectorAll("details.more-menu[open]").forEach(d => { if (!d.contains(e.target) || e.target.closest(".more-pop .btn")) d.removeAttribute("open"); }));
    window.AppCtx = { roles: () => Object.keys(ROLE_PERMS), slots: slotList, companyModal: companySwitchModal, refreshAll: () => { renderUserChip(); buildNav(); router(); }, menuFor: () => NAV.reduce((a, g) => a.concat(g.items.filter(([r]) => allowed(r) && !(g.adv && !advancedOn())).map(x => x[2].replace(/\s*\(.*\)$/, ""))), []), allowed, newInvoice, newBill, proPrint, attachDocs: attachDocsModal, docsCount: (t, id) => docsFor(t, id).length, userLabel: () => { const u = currentUser(); return u ? u.name : currentRole(); }, currentUserId: () => (currentUser() || {}).id || "", currentRole, canApprove, guardedPost, poPrint, canDo, printHTML, company: () => Object.assign({}, Store.get("settings", "company") || {}, activeCompany() || {}) };
    installGates(); buildNav(); setupSearch(); renderUserChip();
    const ub = document.getElementById("userBtn"); if (ub) ub.onclick = () => { if (pinUser()) return pinUserModal(); const v = document.getElementById("viewAs"); if (v) { v.focus(); try { v.showPicker(); } catch (e) {} } else userSwitchModal(); };
    document.getElementById("menuBtn").onclick = () => document.getElementById("sidebar").classList.toggle("-translate-x-full");
    document.getElementById("view").addEventListener("click", e => { const b = e.target.closest("[data-tool]"); if (b && TOOLS[b.dataset.tool]) TOOLS[b.dataset.tool](); });
    document.getElementById("nav").addEventListener("click", e => { const b = e.target.closest("[data-tool]"); if (b && TOOLS[b.dataset.tool]) TOOLS[b.dataset.tool](); });
    view().innerHTML = '<div class="text-center text-slate-400 py-20">ກຳລັງໂຫລດ...</div>';
    try { await Store.boot(); } catch (e) {
      const ci = Store.cloudInfo();
      view().innerHTML = '<div class="card p-6"><div class="text-red-600">ເຊື່ອມ Google Sheet ບໍ່ສຳເລັດ: ' + E(e.message) + '</div><p class="hint mt-2">ກວດອິນເຕີເນັດ ແລ້ວລອງໃໝ່. ການປ່ຽນແປງທີ່ຍັງບໍ່ໄດ້ສົ່ງ ຍັງເກັບຢູ່ເຄື່ອງນີ້.</p><div class="flex gap-2 mt-3"><button class="btn btn-primary" onclick="location.reload()">⟳ ລອງໃໝ່</button>' + (ci.from === "browser" ? '<button class="btn btn-ghost" id="cl-off2">ຕັດການເຊື່ອມ (ເຄື່ອງນີ້)</button>' : '') + '</div></div>';
      const off = document.getElementById("cl-off2"); if (off) off.onclick = () => { if (confirm("ຕັດການເຊື່ອມ Google Sheet ໃນເຄື່ອງນີ້? ຂໍ້ມູນໃນ Sheet ບໍ່ຖືກລຶບ.")) { Store.cloudDisconnect(); location.reload(); } };
      return;
    }
    Store.onSync((n, err) => { const b = document.getElementById("conn-badge"); if (b && Store.mode === "cloud") b.innerHTML = '<span class="' + (err ? "text-red-400" : n ? "text-amber-300" : "text-green-400") + '">● Google Sheet' + (n ? " (⏳" + n + ")" : "") + "</span>"; });
    await boot();
    if (window.Entry && !pinUser()) { Entry.mountViewAs(); Entry.gate(); }
    window.addEventListener("hashchange", router);
    window.addEventListener("beforeunload", e => { if (Store.mode === "cloud" && Store.cloudInfo().pending) { e.preventDefault(); e.returnValue = ""; } });
    router();
    // ST POS → ERP: pull the closed days and post the clean ones by themselves
    try { Posin.autoOnOpen(currentRole()).then(r => { if (r && (r.posted || r.held || r.blocked || r.adjusted)) { UI.toast("POS: ລົງບັນຊີ " + r.posted + " ມື້" + (r.held ? " · ລໍກວດ " + r.held : "") + (r.blocked ? " · ຕິດຂັດ " + r.blocked : "") + (r.adjusted ? " · ປັບ " + r.adjusted : ""), r.blocked || r.held ? "warn" : "ok"); if (location.hash.indexOf("#/posin") === 0) PosinUI.page(); } }).catch(e => console.warn("POS:", e.message)); } catch (e) { console.warn("POS:", e.message); }
  }
  window.addEventListener("DOMContentLoaded", init);
})();


