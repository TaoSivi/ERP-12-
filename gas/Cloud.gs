/* ============================================================
   ST ERP – Cloud database (Google Apps Script + Google Sheet)
   ------------------------------------------------------------
   ໜຶ່ງບໍລິສັດ = ໜຶ່ງ Apps Script ນີ້ + ໜຶ່ງ Google Sheet. ຂໍ້ມູນບໍ່ປົນກັບບໍລິສັດອື່ນ.
   ຕິດຕັ້ງ (ເທື່ອດຽວ):
     1) script.google.com → New project → ວາງໄຟລ໌ນີ້ → Save
     2) ເລືອກ function setupCloud → Run → ອະນຸຍາດສິດ
        → ສ້າງ Google Sheet "ST ERP DB" + ລະຫັດ ERP_TOKEN (ເບິ່ງໃນ Execution log)
     3) Deploy → New deployment → Web app → Execute as: Me · Who has access: Anyone → Deploy
     4) ໃນ ERP: ຕັ້ງຄ່າ → ການເກັບຂໍ້ມູນ → ເຊື່ອມ Google Sheet → ວາງ URL (/exec) + ERP_TOKEN
     5) (ທາງເລືອກ) ເຂົ້າດ້ວຍ PIN: ຕັ້ງ PIN ໃຫ້ຜູ້ໃຊ້ ທີ່ ຜູ້ໃຊ້ & ສິດ → ແບ່ງ "ລິ້ງເຂົ້າລະບົບ" (?gs=…) — ເຄື່ອງອື່ນບໍ່ຕ້ອງໃຊ້ ERP_TOKEN
        ອັບເດດໂຄ້ດນີ້: Deploy → Manage deployments → ✏ → Version: New version → Deploy (URL ເກົ່າໃຊ້ຕໍ່)
   ທຸກຄຳຂໍຕ້ອງມີ token (ERP_TOKEN ຫຼື session ຈາກ PIN) ຍົກເວັ້ນ loginInfo / login. ຂໍ້ມູນແຕ່ລະແຖວເກັບເປັນ JSON (ບໍ່ເສຍຮູບແບບ ວັນທີ/array).
   ແຕ່ລະຕາຕະລາງ = tab ຊື່ຄືກັນ, ຖັນ: id | json | updated_at
   Requests: POST text/plain JSON {action, token, payload}
     ping · loadAll · batch {ops:[{op:"put"|"del", sheet, id, row}]} · uploadFile {name,mime,b64}
   ============================================================ */
var HEAD = ["id", "json", "updated_at"];
var MAX_CELL = 49000;

function props_() { return PropertiesService.getScriptProperties(); }

/* Run once from the editor */
function setupCloud() {
  var ss = ss_();
  var t = props_().getProperty("ERP_TOKEN");
  if (!t) { t = "erp-" + Utilities.getUuid().replace(/-/g, "").slice(0, 20); props_().setProperty("ERP_TOKEN", t); }
  Logger.log("Google Sheet: " + ss.getUrl());
  Logger.log("ERP_TOKEN = " + t);
  return "OK";
}
/* Make a new token (the old one stops working at once) */
function newToken() { props_().deleteProperty("ERP_TOKEN"); return setupCloud(); }

function ss_() {
  var ss = null;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
  if (!ss) { var id = props_().getProperty("SS_ID"); if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) {} } }
  if (!ss) { ss = SpreadsheetApp.create("ST ERP DB"); props_().setProperty("SS_ID", ss.getId()); }
  return ss;
}
function same_(a, b) {
  a = String(a || ""); b = String(b || ""); if (!b || a.length !== b.length) return false;
  var d = 0; for (var i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0;
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function name_(s) { s = String(s || ""); if (!/^[a-z][a-z0-9_]{0,60}$/.test(s)) throw new Error("bad sheet: " + s); return s; }

function doGet() { return out_({ ok: true, service: "st-erp-cloud" }); }

/* ---------- PIN sign-in (link + name + PIN, no ERP_TOKEN on the device) ----------
   PIN hashes and sessions live in Script Properties (never in the Sheet, which loadAll sends to every device).
     PIN_SALT · PIN_<uid> = sha256(salt + uid + pin) · S_<session> = {u, exp} · F_<uid> = {n, until}
   ERP_TOKEN still works (the device that set up the company). A session acts as its user; role Viewer cannot write. */
var SESSION_DAYS = 30, MAX_FAIL = 5, LOCK_MIN = 15, READONLY = { Viewer: 1, Auditor: 1 };
function hex_(bytes) { return bytes.map(function (b) { return ("0" + (b & 255).toString(16)).slice(-2); }).join(""); }
function pinHash_(uid, pin) {
  var salt = props_().getProperty("PIN_SALT");
  if (!salt) { salt = Utilities.getUuid().replace(/-/g, ""); props_().setProperty("PIN_SALT", salt); }
  return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + "|" + uid + "|" + pin));
}
function rand_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ""); }
function userRow_(uid) {
  var sh = tab_("users", false); if (!sh || sh.getLastRow() < 2) return null;
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues();
  for (var i = 0; i < v.length; i++) if (String(v[i][0]) === String(uid)) { try { return JSON.parse(v[i][1]); } catch (e) { return null; } }
  return null;
}
function activeUser_(uid) { var u = userRow_(uid); return u && (u.status || "active") === "active" ? u : null; }
function companyName_() {
  var sh = tab_("settings", false); if (!sh || sh.getLastRow() < 2) return "";
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues();
  for (var i = 0; i < v.length; i++) if (String(v[i][0]) === "company") { try { return JSON.parse(v[i][1]).name || ""; } catch (e) { return ""; } }
  return "";
}
function pub_(u) { return { id: u.id, name: u.name || u.id, role: u.role || "Viewer" }; }
function sessionUser_(tk) {
  tk = String(tk || ""); if (!/^[a-f0-9]{64}$/.test(tk)) return null;
  var s = null; try { s = JSON.parse(props_().getProperty("S_" + tk) || "null"); } catch (e) {}
  if (!s || s.exp < Date.now()) { if (s) props_().deleteProperty("S_" + tk); return null; }
  if (!props_().getProperty("PIN_" + s.u)) return null;            /* PIN removed → signed out everywhere */
  return activeUser_(s.u);
}
function loginInfo_() {
  var sh = tab_("users", false), list = [];
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(function (r) {
    var u = null; try { u = JSON.parse(r[1]); } catch (e) {}
    if (u && u.id && (u.status || "active") === "active" && props_().getProperty("PIN_" + u.id)) list.push({ id: u.id, name: u.name || u.id });
  });
  return { company: companyName_(), users: list };
}
function login_(uid, pin) {
  uid = String(uid || ""); pin = String(pin || "");
  var fk = "F_" + uid, f = null; try { f = JSON.parse(props_().getProperty(fk) || "null"); } catch (e) {}
  if (f && f.until > Date.now()) return { ok: false, error: "locked", msg: "ໃສ່ PIN ຜິດຫຼາຍເທື່ອ — ລໍ " + Math.ceil((f.until - Date.now()) / 60000) + " ນາທີ" };
  var h = props_().getProperty("PIN_" + uid), u = activeUser_(uid);
  if (!h || !u || !same_(pinHash_(uid, pin), h)) {
    var n = (f && !f.until ? f.n : 0) + 1;   /* a finished lock starts the count again */
    props_().setProperty(fk, JSON.stringify({ n: n >= MAX_FAIL ? 0 : n, until: n >= MAX_FAIL ? Date.now() + LOCK_MIN * 60000 : 0 }));
    return { ok: false, error: "pin" };
  }
  props_().deleteProperty(fk);
  var all = props_().getProperties ? props_().getProperties() : {};   /* drop expired sessions */
  Object.keys(all).forEach(function (k) { if (k.indexOf("S_") === 0) { try { if (JSON.parse(all[k]).exp < Date.now()) props_().deleteProperty(k); } catch (e) { props_().deleteProperty(k); } } });
  var tk = rand_(); props_().setProperty("S_" + tk, JSON.stringify({ u: uid, exp: Date.now() + SESSION_DAYS * 864e5 }));
  return { ok: true, data: { tk: tk, user: pub_(u), company: companyName_() } };
}
function setPin_(uid, pin) {
  uid = String(uid || ""); pin = String(pin || "");
  if (!activeUser_(uid)) throw new Error("ບໍ່ພົບຜູ້ໃຊ້ນີ້ (ບັນທຶກຜູ້ໃຊ້ກ່ອນ)");
  if (!pin) { props_().deleteProperty("PIN_" + uid); return { removed: true }; }
  if (!/^\d{4,8}$/.test(pin)) throw new Error("PIN ຕ້ອງເປັນຕົວເລກ 4–8 ຕົວ");
  props_().setProperty("PIN_" + uid, pinHash_(uid, pin)); props_().deleteProperty("F_" + uid);
  return { set: true };
}
function pinList_() {
  var all = props_().getProperties ? props_().getProperties() : {};
  return Object.keys(all).filter(function (k) { return k.indexOf("PIN_") === 0 && k !== "PIN_SALT"; }).map(function (k) { return k.slice(4); });
}

function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: "bad json" }); }
  /* open to anyone with the link: who can sign in, and the sign-in itself */
  if (req.action === "loginInfo") return out_({ ok: true, data: loginInfo_() });
  if (req.action === "login") { var lk = LockService.getScriptLock(); try { lk.waitLock(30000); return out_(login_((req.payload || {}).uid, (req.payload || {}).pin)); } finally { try { lk.releaseLock(); } catch (x) {} } }
  var admin = same_(req.token, props_().getProperty("ERP_TOKEN")), me = admin ? null : sessionUser_(req.token);
  if (!admin && !me) return out_({ ok: false, error: String(req.token || "").length === 64 ? "auth" : "token" });
  var writes = { batch: 1, append: 1, update: 1, remove: 1, uploadFile: 1, setPin: 1 };
  if (me && READONLY[me.role] && writes[req.action]) return out_({ ok: false, error: "ບົດບາດ " + me.role + " ເບິ່ງໄດ້ຢ່າງດຽວ" });
  var p = req.payload || {}, lock = LockService.getScriptLock();
  try {
    switch (req.action) {
      case "whoami": return out_({ ok: true, data: me ? { user: pub_(me), company: companyName_() } : { admin: true, company: companyName_() } });
      case "logout": if (me) props_().deleteProperty("S_" + req.token); return out_({ ok: true, data: {} });
      case "pinList": if (me && me.role !== "Admin") return out_({ ok: false, error: "ສະເພາະ Admin" }); return out_({ ok: true, data: pinList_() });
      case "setPin": if (me && me.role !== "Admin") return out_({ ok: false, error: "ສະເພາະ Admin" }); lock.waitLock(30000); return out_({ ok: true, data: setPin_(p.uid, p.pin) });
      case "ping": return out_({ ok: true, data: { time: new Date().toISOString(), sheet: ss_().getName() } });
      case "loadAll": return out_({ ok: true, data: loadAll_() });
      case "batch": lock.waitLock(30000); return out_({ ok: true, data: batch_(p.ops || []) });
      /* older single-row calls */
      case "append": case "update": lock.waitLock(30000); return out_({ ok: true, data: batch_([{ op: "put", sheet: p.sheet, id: p.id || (p.row && p.row.id), row: p.row }]) });
      case "remove": lock.waitLock(30000); return out_({ ok: true, data: batch_([{ op: "del", sheet: p.sheet, id: p.id }]) });
      case "uploadFile": return out_({ ok: true, data: uploadFile_(p.name, p.mime, p.b64) });
      default: return out_({ ok: false, error: "action: " + req.action });
    }
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message || err) });
  } finally { try { lock.releaseLock(); } catch (e) {} }
}

function tab_(name, create) {
  var ss = ss_(), sh = ss.getSheetByName(name);
  if (!sh && create) { sh = ss.insertSheet(name); sh.getRange(1, 1, 1, 3).setValues([HEAD]); sh.setFrozenRows(1); }
  return sh;
}

function loadAll_() {
  var out = {};
  ss_().getSheets().forEach(function (sh) {
    var n = sh.getName(); if (!/^[a-z][a-z0-9_]*$/.test(n) || sh.getLastRow() < 2) return;
    var v = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues(), rows = [];
    v.forEach(function (r) { if (!r[0] || !r[1]) return; try { rows.push(JSON.parse(r[1])); } catch (e) {} });
    out[n] = rows;
  });
  return out;
}

/* apply ops in order; one read of the id column per sheet, writes grouped */
function batch_(ops) {
  if (!Array.isArray(ops) || ops.length > 500) throw new Error("ops: 0-500");
  var cache = {}, order = [], now = new Date().toISOString(), n = 0;
  function idx(name) {
    if (cache[name]) return cache[name];
    var sh = tab_(name, true), last = sh.getLastRow(), map = {};
    if (last > 1) sh.getRange(2, 1, last - 1, 1).getValues().forEach(function (r, i) { if (r[0] !== "") map[String(r[0])] = i + 2; });
    order.push(name);
    return (cache[name] = { sh: sh, map: map, add: [], addAt: {} }); /* add = new rows, written together at the end */
  }
  ops.forEach(function (o) {
    var name = name_(o.sheet), id = String(o.id || (o.row && o.row.id) || ""); if (!id) return;
    var t = idx(name);
    if (o.op === "del") {
      if (id in t.addAt) { t.add[t.addAt[id]] = null; delete t.addAt[id]; n++; return; }
      var r = t.map[id]; if (!r) return;
      t.sh.deleteRow(r); delete t.map[id];
      Object.keys(t.map).forEach(function (k) { if (t.map[k] > r) t.map[k]--; });
      n++; return;
    }
    var js = JSON.stringify(o.row || {}); if (js.length > MAX_CELL) throw new Error(name + " " + id + ": ແຖວໃຫຍ່ເກີນ " + MAX_CELL + " ຕົວອັກສອນ");
    var at = t.map[id];
    if (at) t.sh.getRange(at, 1, 1, 3).setValues([[id, js, now]]);
    else if (id in t.addAt) t.add[t.addAt[id]] = [id, js, now];
    else { t.addAt[id] = t.add.length; t.add.push([id, js, now]); }
    n++;
  });
  order.forEach(function (name) {
    var t = cache[name], rows = t.add.filter(function (r) { return r; }); if (!rows.length) return;
    t.sh.getRange(t.sh.getLastRow() + 1, 1, rows.length, 3).setValues(rows);
  });
  return { applied: n };
}

/* documents → Google Drive folder "ST ERP Docs" (link-only view) */
function uploadFile_(name, mime, b64) {
  if (!name || !b64) throw new Error("ຂໍ້ມູນໄຟລ໌ບໍ່ຄົບ");
  var it = DriveApp.getFoldersByName("ST ERP Docs"), folder = it.hasNext() ? it.next() : DriveApp.createFolder("ST ERP Docs");
  var file = folder.createFile(Utilities.newBlob(Utilities.base64Decode(b64), mime || "application/octet-stream", name));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { url: file.getUrl(), download: "https://drive.google.com/uc?export=download&id=" + file.getId(), id: file.getId() };
}
