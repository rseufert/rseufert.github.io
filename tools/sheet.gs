// The site's log: one Google Sheet that only its owner can open, a page of it
// for each game, and this script bound to it, which takes what a game posts
// and writes it down as a row. Nobody signs in to anything.
//
//   page        from                what a row is
//   voyages     the probe           a name and  pv1:SEED:DAYS:SCANS:CHECK
//   cards       golf                a name and  gc2:SEED:TOTAL:HOLES:FLAGS:STATS:INITIALS:CHECK
//   ghosts      the backrooms       a name and  bk2:SEED:LEVEL:HZ:DATA
//   descents    the backrooms       a name and  bd1:SEED:LEVEL:SECONDS:FOUND
//   guestbook   rickbot's dungeon   a name, moves, deaths, a time and a message
//   tanks       the arena           a name and a tank's program
//
// A page (js/log.js) posts { kind, name, ... } and this checks it has the
// shape of what it says it is, checks the name is a short plain one, and
// appends the row. It is the door, not the judge: the tools that make the
// boards (tools/voyages.py, cards.py, ghosts.py, guestbook.py, tanks.py) ask
// for a page's rows with ?tab=NAME each hour and check every one again, a
// card against its course, a tank by refighting it. The sheet is the record;
// to take anything down, delete its row.
//
// Nobody signs in, so anybody can post: an honour system with a lock on the
// door, a limit on how fast and a limit on how many. Nothing posted can be a
// formula: every column is plain text, and nothing is taken that starts
// with = + - or @. The script runs as the sheet's owner and can touch this
// one sheet and nothing else of theirs.
//
// TO SET IT UP (the owner of the sheet does this, once):
//   1. Make a new Google Sheet. Call it what you like.
//   2. In it: Extensions, Apps Script. Delete what is there, paste this file, save.
//   3. Deploy, New deployment. Type: Web app. Execute as: Me. Who has access: Anyone.
//      Deploy, and allow it when asked (it is your own script, so Google calls it
//      unverified: Advanced, then go on to it).
//   4. Copy the Web app URL, the one ending in /exec, into _config.yml as sheet.
// AFTER CHANGING THIS FILE: paste it over the old one, save, then Deploy, Manage
// deployments, the pencil, Version: New version, Deploy. The URL stays the same.
// The pages are made as they are first written to.
//
// tools/sheet_test.js runs this file under node with a pretend sheet.

/**
 * Google reads this line: the script may open the sheet it is bound to and no other file.
 * @OnlyCurrentDoc
 */

var PER_MINUTE = 30;            // rows taken in any one minute, from everybody, on every page together
var NAME = /^[A-Za-z0-9][A-Za-z0-9 ._-]{0,11}$/;                     // starts with a letter or a figure, so a cell can never be a formula

// ---- the probe: as probe/probe.js and tools/voyages.py have it
var YEAR = 365.25, FIRST = 380, GAP = 3 * 365.25, REACH = 800;
var VOYAGE = /^(pv1:(\d{1,8}):(\d{1,9}):(\d{1,6})):([0-9a-z]{1,7})$/;
// ---- golf: as golf/golf.js and tools/cards.py have it
var CARD = /^(gc2:(\d{1,8}):(\d{1,2}):((?:\d{1,2},){8}\d{1,2}):(-|(?:(?:sq|hood|ace)\d(?:,(?:sq|hood|ace)\d)*)):(-|[dponfgu]\d{1,4}(?:,[dponfgu]\d{1,4})*):(-|[A-Z0-9]{1,3})):([0-9a-z]{1,7})$/;
// ---- the backrooms: as backrooms/backrooms.js and tools/ghosts.py have it
var GHOST = /^bk2:(\d{1,7}):(\d{1,2}):(\d{1,2}):([A-Za-z0-9_-]{18,1800})$/;
var DESCENT = /^bd1:(\d{1,7}):(\d{1,2}):(\d{1,6}):(\d{1,4})$/;
var MAX_LEVEL = 60, SECONDS_A_LEVEL = 5;
// ---- the arena: as arena/arena-gauntlet.js has it
var MAX_SOURCE = 16000, TANK = /^[ \t]*#name[ \t]+([A-Za-z0-9][A-Za-z0-9_-]{0,11})/m;      // the arena reads the first twelve characters, in capitals

// FNV-1a over a line and a phrase, in base 36: checkWord in probe/probe.js and in golf/golf.js, each with its own phrase.
function checkWord(str, phrase) {
  var h = 0x811c9dc5, s = str + (phrase || '|one mind, one dish, one plaque');
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}

// One line of free text for a cell: no control characters, spaces run together, no links, nothing a sheet would read as a formula.
function plain(text, limit) {
  return String(text == null ? '' : text).replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').replace(/https?:\/\/\S+/gi, '')
    .replace(/\s+/g, ' ').replace(/^[\s=+\-@]+/, '').trim().slice(0, limit);
}
function whole(n, most) { return typeof n === 'number' && isFinite(n) && n >= 0 && n <= most && Math.floor(n) === n; }

// Each kind of thing a game posts: the page it goes on, its columns after "when" and "name", how many rows the
// page holds, and row(said), which gives those columns as strings or null if it is not what it says it is.
var KINDS = {
  voyage: { tab: 'voyages', head: ['void', 'days', 'scans', 'line'], most: 5000, row: function (said) {
    var v = VOYAGE.exec(String(said.line || ''));
    if (!v || checkWord(v[1]) !== v[5]) return null;
    var days = +v[3], scans = +v[4];
    if (days < YEAR || scans > 1 + Math.floor((days + 1 + REACH - FIRST) / GAP)) return null;
    return [v[2], v[3], v[4], v[0]];
  } },
  card: { tab: 'cards', head: ['course', 'total', 'line'], most: 5000, row: function (said) {
    var c = CARD.exec(String(said.line || ''));
    if (!c || checkWord(c[1], '|the trackball worn smooth') !== c[8]) return null;
    var sum = 0, holes = c[4].split(',');
    for (var i = 0; i < holes.length; i++) { if (+holes[i] < 1 || +holes[i] > 10) return null; sum += +holes[i]; }
    return sum === +c[3] ? [c[2], c[3], c[0]] : null;
  } },
  ghost: { tab: 'ghosts', head: ['seed', 'level', 'path'], most: 2000, row: function (said) {
    var g = GHOST.exec(String(said.line || ''));
    return g && g[4].length % 6 === 0 && +g[2] <= MAX_LEVEL ? [g[1], g[2], g[0]] : null;
  } },
  descent: { tab: 'descents', head: ['seed', 'level', 'seconds', 'found', 'line'], most: 5000, row: function (said) {
    var d = DESCENT.exec(String(said.line || ''));
    if (!d || +d[2] < 1 || +d[2] > MAX_LEVEL || +d[3] < SECONDS_A_LEVEL * +d[2]) return null;
    return [d[1], d[2], d[3], d[4], d[0]];
  } },
  // The guest book's name is the one given on the way out of the dungeon, which may be longer and stranger than a
  // board's: it is cleaned, not refused. The row's own name column holds it.
  guestbook: { tab: 'guestbook', head: ['moves', 'deaths', 'time', 'message'], most: 2000, name: function (said) { return plain(said.name, 40); }, row: function (said) {
    if (!whole(said.moves, 999999) || !whole(said.deaths, 999999) || !/^\d{1,4}:\d\d$/.test(String(said.time || ''))) return null;
    return [String(said.moves), String(said.deaths), String(said.time), plain(said.message, 280)];
  } },
  tank: { tab: 'tanks', head: ['tank', 'source'], most: 200, row: function (said) {
    var source = typeof said.source === 'string' ? said.source.replace(/\r\n?/g, '\n') : '', t = TANK.exec(source);
    if (!t || source.length > MAX_SOURCE || /^[=+\-@]/.test(source) || /[\u0000-\u0008\u000b-\u001f\u007f]/.test(source)) return null;
    return [t[1].toUpperCase(), source];
  } }
};

function page(kind) {
  var book = SpreadsheetApp.getActiveSpreadsheet(), sheet = book.getSheetByName(kind.tab);
  if (!sheet) {
    sheet = book.insertSheet(kind.tab);
    sheet.appendRow(['when', 'name'].concat(kind.head));
    sheet.getRange(1, 1, sheet.getMaxRows(), kind.head.length + 2).setNumberFormat('@');     // plain text, so a name like 1e5 or TRUE stays what was typed
    sheet.setFrozenRows(1);
  }
  return sheet;
}

// What the page gets back is one of these words and nothing else: ok, name, entry, busy, full.
function take(said) {
  var kind = KINDS[typeof said.kind === 'string' && KINDS.hasOwnProperty(said.kind) ? said.kind : said.kind == null ? 'voyage' : ''];   // a post with no kind is a voyage, as the probe first sent them
  if (!kind) return 'entry';
  var name = kind.name ? kind.name(said) : String(said.name == null ? '' : said.name).replace(/\s+/g, ' ').trim();
  if (kind.name ? !name : !NAME.test(name)) return 'name';
  var cells = kind.row(said);
  if (!cells) return 'entry';
  var cache = CacheService.getScriptCache(), minute = 'minute:' + Math.floor(Date.now() / 60000), n = +cache.get(minute) || 0;
  if (n >= PER_MINUTE) return 'busy';
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return 'busy';
  try {
    var sheet = page(kind), last = sheet.getLastRow(), same = [name.toLowerCase()].concat(cells).join('\u0001');
    if (last - 1 >= kind.most) return 'full';
    if (last > 1) {
      var rows = sheet.getRange(2, 2, last - 1, cells.length + 1).getDisplayValues();        // name and what follows it
      for (var i = 0; i < rows.length; i++) {
        rows[i][0] = rows[i][0].toLowerCase();
        if (rows[i].join('\u0001') === same) return 'ok';                                    // already down: once is enough
      }
    }
    sheet.appendRow([new Date().toISOString(), name].concat(cells));
    cache.put(minute, String(n + 1), 120);
    return 'ok';
  } finally {
    lock.releaseLock();
  }
}

function answer(what) {
  return ContentService.createTextOutput(JSON.stringify(what)).setMimeType(ContentService.MimeType.JSON);
}

// Something a game posts, as JSON in a plain-text body (which is what lets a page on another site post it).
function doPost(e) {
  var said = null, word;
  try { said = JSON.parse(e.postData.contents); } catch (err) { /* not JSON: said stays null */ }
  try { word = said && typeof said === 'object' ? take(said) : 'entry'; } catch (err) { word = 'busy'; }
  return answer({ ok: word === 'ok', why: word });
}

// A page's rows as they stand, for the tools to read and check for themselves: ?tab=cards gives { tab, rows },
// each row an object by its column heads. With no tab it is the probe's voyages, in the shape they first had.
function doGet(e) {
  var tab = e && e.parameter && e.parameter.tab, kind = null, k;
  for (k in KINDS) if (KINDS.hasOwnProperty(k) && KINDS[k].tab === (tab || 'voyages')) kind = KINDS[k];
  if (!kind) return answer({ tab: String(tab).slice(0, 40), rows: null });
  var sheet = page(kind), last = sheet.getLastRow(), head = ['when', 'name'].concat(kind.head), out = [];
  if (last > 1) {
    var rows = sheet.getRange(2, 1, last - 1, head.length).getDisplayValues();
    for (var i = 0; i < rows.length; i++) {
      var row = {};
      for (var j = 0; j < head.length; j++) row[head[j]] = rows[i][j];
      out.push(row);
    }
  }
  if (!tab) return answer({ voyages: out.map(function (r) { return { when: r.when, name: r.name, line: r.line }; }) });
  return answer({ tab: kind.tab, rows: out });
}
