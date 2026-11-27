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
   ທຸກຄຳຂໍຕ້ອງມີ token. ຂໍ້ມູນແຕ່ລະແຖວເກັບເປັນ JSON (ບໍ່ເສຍຮູບແບບ ວັນທີ/array).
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
function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: "bad json" }); }
  if (!same_(req.token, props_().getProperty("ERP_TOKEN"))) return out_({ ok: false, error: "token" });
  var p = req.payload || {}, lock = LockService.getScriptLock();
  try {
    switch (req.action) {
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
