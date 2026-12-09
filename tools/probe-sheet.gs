// The probe's log, for travellers with no GitHub account: a Google Sheet that
// only its owner can open, and this script bound to it, which takes a voyage
// from the probe's page and writes it down as a row.
//
// The page (probe/probe.js) posts a name and one line,
//     pv1:SEED:DAYS:SCANS:CHECK
// and this checks the line the way tools/voyages.py does (the shape, the check
// word, a year out at least, no more scans than the course had within reach),
// checks the name is a short plain one, and appends the row. Asked with a GET
// it gives every row back as JSON, which tools/voyages.py reads once an hour
// and checks all over again before anything reaches the board. The sheet is
// the record; to take a voyage down, delete its row.
//
// Nobody signs in, so anybody can post: it is an honour system with a lock on
// the door, a limit on how fast, and a limit on how many. The script runs as
// the sheet's owner and can touch this one sheet and nothing else of theirs.
//
// TO SET IT UP (the owner of the sheet does this, once):
//   1. Make a new Google Sheet. Call it what you like; "probe log" will do.
//   2. In it: Extensions, Apps Script. Delete what is there, paste this file, save.
//   3. Deploy, New deployment. Type: Web app. Execute as: Me. Who has access: Anyone.
//      Deploy, and allow it when asked (it is your own script, so Google calls it
//      unverified: Advanced, then go on to it).
//   4. Copy the Web app URL, the one ending in /exec, into _config.yml as probe_sheet.
// After changing this file: Deploy, Manage deployments, edit, Version: New version.
// The URL stays the same.
//
// tools/probe_sheet_test.js runs this file under node with a pretend sheet.

/**
 * Google reads this line: the script may open the sheet it is bound to and no other file.
 * @OnlyCurrentDoc
 */

var TAB = 'voyages';            // the tab the rows go in; made if it is not there
var MOST = 5000;                // rows kept; past this it stops taking them
var PER_MINUTE = 20;            // voyages taken in any one minute, from everybody
var YEAR = 365.25, FIRST = 380, GAP = 3 * 365.25, REACH = 800;      // as probe/probe.js has them
var VOYAGE = /^(pv1:(\d{1,8}):(\d{1,9}):(\d{1,6})):([0-9a-z]{1,7})$/;
var NAME = /^[A-Za-z0-9][A-Za-z0-9 ._-]{0,11}$/;                     // starts with a letter or a figure, so a cell can never be a formula

// FNV-1a over the line and a phrase, in base 36: the same as checkWord in probe/probe.js.
function checkWord(str) {
  var h = 0x811c9dc5, s = str + '|one mind, one dish, one plaque';
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}

// A voyage from its line, or null if it is not one the course allows.
function voyage(line) {
  var v = VOYAGE.exec(String(line || ''));
  if (!v || checkWord(v[1]) !== v[5]) return null;
  var days = +v[3], scans = +v[4];
  if (days < YEAR || scans > 1 + Math.floor((days + 1 + REACH - FIRST) / GAP)) return null;
  return { seed: +v[2], days: days, scans: scans, line: v[0] };
}

function tab() {
  var book = SpreadsheetApp.getActiveSpreadsheet(), sheet = book.getSheetByName(TAB);
  if (!sheet) {
    sheet = book.insertSheet(TAB);
    sheet.appendRow(['when', 'name', 'void', 'days', 'scans', 'line']);
    sheet.getRange('A:F').setNumberFormat('@');       // plain text, so a name like 1e5 or TRUE stays what was typed
    sheet.setFrozenRows(1);
  }
  return sheet;
}

// What the page gets back is one of these words and nothing else.
function take(said) {
  var name = String((said && said.name) || '').replace(/\s+/g, ' ').trim();
  if (!NAME.test(name)) return 'name';
  var v = voyage(said && said.line);
  if (!v) return 'voyage';
  var cache = CacheService.getScriptCache(), minute = 'minute:' + Math.floor(Date.now() / 60000), n = +cache.get(minute) || 0;
  if (n >= PER_MINUTE) return 'busy';
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return 'busy';
  try {
    var sheet = tab(), last = sheet.getLastRow();
    if (last - 1 >= MOST) return 'full';
    if (last > 1) {
      var rows = sheet.getRange(2, 2, last - 1, 5).getDisplayValues();        // name .. line
      for (var i = 0; i < rows.length; i++) {
        if (rows[i][4] === v.line && rows[i][0].toLowerCase() === name.toLowerCase()) return 'ok';     // already down: once is enough
      }
    }
    sheet.appendRow([new Date().toISOString(), name, String(v.seed), String(v.days), String(v.scans), v.line]);
    cache.put(minute, String(n + 1), 120);
    return 'ok';
  } finally {
    lock.releaseLock();
  }
}

function answer(what) {
  return ContentService.createTextOutput(JSON.stringify(what)).setMimeType(ContentService.MimeType.JSON);
}

// A voyage, posted from the page as JSON in a plain-text body (which is what lets a page on another site post it).
function doPost(e) {
  var said = null, word;
  try { said = JSON.parse(e.postData.contents); } catch (err) { /* not JSON: said stays null */ }
  try { word = said ? take(said) : 'voyage'; } catch (err) { word = 'busy'; }
  return answer({ ok: word === 'ok', why: word });
}

// Every row, as it stands, for tools/voyages.py to read and check for itself.
function doGet() {
  var sheet = tab(), last = sheet.getLastRow(), out = [];
  if (last > 1) {
    var rows = sheet.getRange(2, 1, last - 1, 6).getDisplayValues();
    for (var i = 0; i < rows.length; i++) out.push({ when: rows[i][0], name: rows[i][1], line: rows[i][5] });
  }
  return answer({ voyages: out });
}
