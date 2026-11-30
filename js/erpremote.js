/* LaoBooks sign-in with name + PIN. Two kinds of company link:
   1) ?erp=https://<server>/t/<ລະຫັດບໍລິສັດ>/erp (ST Platform server, Launcher) — session in sessionStorage of the tab
   2) ?gs=<Apps Script deployment id> (this company's Google Sheet, gas/Cloud.gs) — the link is remembered on the device
      (localStorage) so the next visit needs only the PIN; the session lasts 30 days on the server, "ອອກຈາກລະບົບ" ends it.
   In both, the signed-in user decides the role (no free role switch) and the device never holds ERP_TOKEN.
   No link → the old mode (demo / Google Sheet with ERP_TOKEN) is unchanged. */
(function () {
  const OK = /^https:\/\/[^\/?#]+(\/api)?\/t\/[a-z0-9][a-z0-9_-]{1,31}\/erp$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/api)?\/t\/[a-z0-9][a-z0-9_-]{1,31}\/erp$/i;
  const GS_ID = /^[A-Za-z0-9_-]{20,120}$/;
  const mk = st => ({ get: k => { try { return st().getItem(k) || ""; } catch (e) { return ""; } }, set: (k, v) => { try { st().setItem(k, v); } catch (e) { /* private mode */ } }, del: k => { try { st().removeItem(k); } catch (e) { /* ignore */ } } });
  const ss = mk(() => sessionStorage), ls = mk(() => localStorage);
  let url = "", mode = "";
  const q = re => { try { const m = re.exec((window.location && window.location.search) || ""); return m ? decodeURIComponent(m[1]) : ""; } catch (e) { return ""; } };
  // 1) company server
  const e1 = q(/[?&]erp=([^&#]+)/);
  if (e1 && OK.test(e1)) { url = e1; mode = "server"; if (ss.get("erp_url") !== e1) ss.del("erp_tk"); ss.set("erp_url", e1); }
  // 2) Google Sheet company
  const g1 = q(/[?&]gs=([^&#]+)/);
  if (!url && g1 && GS_ID.test(g1)) { if (ls.get("erp_gs") !== g1) { ls.del("erp_gs_tk"); ls.del("erp_gs_user"); } ls.set("erp_gs", g1); }
  if (!url && !e1) { const g = ls.get("erp_gs"); if (g && GS_ID.test(g)) { url = "https://script.google.com/macros/s/" + g + "/exec"; mode = "gs"; } }
  if (!url) { const u = ss.get("erp_url"); if (u && OK.test(u)) { url = u; mode = "server"; } }
  const st = mode === "gs" ? ls : ss, TK = mode === "gs" ? "erp_gs_tk" : "erp_tk";
  const api = () => (/\/api\/t\//.test(url) ? url.replace(/\/erp$/, "") : url.replace(/\/erp$/, "/api")) + "/";
  function jsonp(qs, cb) {
    const n = "_erp" + Date.now() + Math.floor(Math.random() * 1e4), sc = document.createElement("script"); let done = false;
    const fin = r => { if (done) return; done = true; clearTimeout(t); delete window[n]; sc.remove(); cb(r); };
    const t = setTimeout(() => fin(null), 15000); window[n] = fin; sc.onerror = () => fin(null);
    sc.src = api() + "?" + qs + "&callback=" + n; document.head.appendChild(sc);
  }
  // Google Sheet: POST text/plain (no CORS pre-flight), same as the store
  async function gsCall(action, payload, token) {
    try {
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action, payload: payload || {}, token: token || "" }) });
      return JSON.parse(await res.text());
    } catch (e) { return null; }
  }
  const esc = x => String(x == null ? "" : x).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function gate() {
    return new Promise(resolve => {
      const box = document.createElement("div");
      box.id = "er-gate";
      box.style.cssText = "position:fixed;inset:0;z-index:99999;background:#f4f6fb;display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,'Noto Sans Lao',sans-serif";
      box.innerHTML = '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:22px;width:100%;max-width:380px"><div style="font-size:20px;font-weight:700;margin-bottom:4px">ST ERP</div><div id="er-shop" style="color:#64748b;margin-bottom:14px">ກຳລັງໂຫຼດ…</div>' +
        '<label style="font-weight:600">ຜູ້ໃຊ້</label><select id="er-u" style="width:100%;padding:12px;border-radius:10px;border:1px solid #e2e8f0;margin:6px 0 12px;font-size:16px"></select>' +
        '<label style="font-weight:600">PIN</label><input id="er-p" type="password" inputmode="numeric" autocomplete="off" style="width:100%;padding:12px;border-radius:10px;border:1px solid #e2e8f0;margin-top:6px;font-size:18px">' +
        '<button id="er-go" style="margin-top:14px;width:100%;padding:13px;border:0;border-radius:10px;background:#0A7E7A;color:#fff;font-weight:700;font-size:16px;cursor:pointer">ເຂົ້າລະບົບ</button><div id="er-e" role="alert" style="color:#b91c1c;margin-top:10px;min-height:1.3em"></div></div>';
      document.body.appendChild(box);
      const $ = i => box.querySelector("#" + i);
      const fill = (shop, users) => {
        $("er-shop").textContent = shop || "";
        $("er-u").innerHTML = (users || []).map(u => '<option value="' + esc(u.id) + '">' + esc(u.name || u.id) + "</option>").join("");
        if (!(users || []).length) $("er-e").textContent = "ຍັງບໍ່ມີຜູ້ໃຊ້ທີ່ມີ PIN — ໃຫ້ເຈົ້າຂອງຕັ້ງ PIN ທີ່ ຜູ້ໃຊ້ & ສິດ ກ່ອນ";
      };
      if (mode === "gs") gsCall("loginInfo").then(r => { if (!r || !r.ok) { $("er-shop").textContent = "ເຊື່ອມຕໍ່ບໍ່ໄດ້ — ກວດອິນເຕີເນັດ"; return; } fill(r.data.company, r.data.users); });
      else jsonp("login=info", r => { if (!r || !r.ok) { $("er-shop").textContent = "ເຊື່ອມຕໍ່ server ບໍ່ໄດ້"; return; } fill(r.shop, r.users); });
      const done = (tk, user) => { st.set(TK, tk); if (user) ls.set("erp_gs_user", JSON.stringify(user)); box.remove(); resolve(); };
      const go = () => {
        const uid = $("er-u").value, pin = $("er-p").value; if (!uid || !pin) return;
        $("er-e").textContent = ""; $("er-go").disabled = true; $("er-p").value = "";
        if (mode === "gs") gsCall("login", { uid, pin }).then(r => {
          $("er-go").disabled = false;
          if (r && r.ok && r.data && r.data.tk) done(r.data.tk, r.data.user);
          else $("er-e").textContent = !r ? "ເຊື່ອມຕໍ່ບໍ່ໄດ້" : r.error === "locked" ? (r.msg || "ລັອກຊົ່ວຄາວ") : "PIN ບໍ່ຖືກ";
        });
        else jsonp("login=pin&uid=" + encodeURIComponent(uid) + "&pin=" + encodeURIComponent(pin), r => {
          $("er-go").disabled = false;
          if (r && r.ok && r.tk) done(r.tk);
          else $("er-e").textContent = !r ? "ເຊື່ອມຕໍ່ບໍ່ໄດ້" : r.err === "locked" ? (r.msg || "ລັອກຊົ່ວຄາວ") : "PIN ບໍ່ຖືກ";
        });
      };
      $("er-go").onclick = go; $("er-p").onkeydown = e => { if (e.key === "Enter") go(); };
    });
  }
  // the signed-in person (Google Sheet mode): their role is the role, no switching
  function user() { if (mode !== "gs" || !st.get(TK)) return null; try { const u = JSON.parse(ls.get("erp_gs_user") || "null"); return u && u.id ? u : null; } catch (e) { return null; } }
  async function ready() {
    if (!url) return;
    if (!st.get(TK)) return gate();
    if (mode === "gs") { // refresh name/role (the owner may have changed them); a dead session → sign in again
      const r = await gsCall("whoami", {}, st.get(TK));
      if (r && r.ok && r.data && r.data.user) ls.set("erp_gs_user", JSON.stringify(r.data.user));
      else if (r && !r.ok) { st.del(TK); ls.del("erp_gs_user"); return gate(); }
    }
  }
  window.ERPRemote = {
    url, mode, validUrl: u => OK.test(String(u || "")), validGs: id => GS_ID.test(String(id || "")),
    token: () => st.get(TK),
    user,
    ready,
    // the server said our session is no good (expired / PIN changed) → ask again
    expired: () => { st.del(TK); if (mode === "gs") ls.del("erp_gs_user"); try { location.reload(); } catch (e) { /* tests */ } },
    logout: async () => { if (mode === "gs") { await gsCall("logout", {}, st.get(TK)); ls.del("erp_gs_user"); } st.del(TK); try { location.reload(); } catch (e) { /* tests */ } },
    // forget this company on this device (Google Sheet link)
    forget: () => { ls.del("erp_gs"); ls.del("erp_gs_tk"); ls.del("erp_gs_user"); try { location.href = location.pathname; } catch (e) { /* tests */ } }
  };
})();
