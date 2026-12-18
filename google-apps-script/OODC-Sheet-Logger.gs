/**
 * OODC Sheet Logger — paste into the "OODC Spreadsheet" (Extensions > Apps Script).
 *
 * The Out of Debt Calculator (oodc.net.au) POSTs one row here on every
 * "Upload Record to CRM". Cells are matched to columns BY HEADING, so new
 * calculator fields simply appear as new columns at the end.
 *
 * Setup (once):
 *  1. Project Settings > Script properties > Add: SECRET = <a long random string>
 *     (the same value goes in Netlify as SHEETS_WEBHOOK_SECRET).
 *  2. Deploy > New deployment > Web app: Execute as "Me", Who has access "Anyone".
 *  3. Copy the web app URL (ends in /exec) into Netlify as SHEETS_WEBHOOK_URL.
 * After editing this script, use Deploy > Manage deployments > Edit > New version
 * (keeps the same URL).
 */
var TAB = 'OODC Uploads';

function doPost(e) {
  var out = function (o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); };
  var body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return out({ ok: false, error: 'Bad JSON' }); }
  var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
  if (!secret || body.secret !== secret) return out({ ok: false, error: 'Not authorised' });
  var cells = body.row;
  if (!cells || !cells.length) return out({ ok: false, error: 'Empty row' });

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName(TAB) || setUpTab_(ss);
    var lastCol = sh.getLastColumn();
    var headers = lastCol ? sh.getRange(1, 1, 1, lastCol).getValues()[0] : [];
    var index = {};
    headers.forEach(function (h, i) { if (h !== '') index[h] = i; });

    var added = [];
    cells.forEach(function (c) {
      if (!(c[0] in index)) { index[c[0]] = headers.length; headers.push(c[0]); added.push(c[0]); }
    });
    if (added.length) {
      if (sh.getMaxColumns() < headers.length) sh.insertColumnsAfter(sh.getMaxColumns(), headers.length - sh.getMaxColumns());
      sh.getRange(1, headers.length - added.length + 1, 1, added.length).setValues([added])
        .setFontWeight('bold').setBackground('#0b2545').setFontColor('#ffffff').setWrap(true).setVerticalAlignment('top');
    }

    var values = headers.map(function () { return ''; });
    cells.forEach(function (c) { values[index[c[0]]] = c[1]; });
    var rowNum = sh.getLastRow() + 1;
    sh.getRange(rowNum, 1, 1, values.length).setValues([values]);
    return out({ ok: true, row: rowNum });
  } finally {
    lock.releaseLock();
  }
}

function setUpTab_(ss) {
  var sh = ss.insertSheet(TAB, 0);
  sh.setFrozenRows(1);
  sh.setFrozenColumns(3);
  sh.setRowHeight(1, 48);
  return sh;
}

/** Run once from the editor to check the setup (adds a TEST row you can delete). */
function testLog() {
  var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
  var res = doPost({ postData: { contents: JSON.stringify({ secret: secret, row: [['Uploaded (Sydney time)', new Date().toLocaleString()], ['Client email', 'TEST ROW - delete me']] }) } });
  Logger.log(res.getContent());
}
