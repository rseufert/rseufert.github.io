#!/usr/bin/env node
// Try tools/sheet.gs, the script behind the site's Google Sheet, under node
// with a pretend sheet, cache and lock.
//
//     node tools/sheet_test.js
//
// Checks that its check words are the probe's and golf's own, that a good
// post of each kind goes down on its own page as a row of plain strings, that
// a doctored one, a bad name, a formula, a second copy, too many in a minute
// and a full page are each turned away with the right word, and that a GET
// gives a page's rows back. Touches nothing and asks the network nothing.
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var ROOT = path.resolve(__dirname, "..");
var failed = [];
function check(name, ok) { console.log((ok ? "pass  " : "FAIL  ") + name); if (!ok) failed.push(name); }

// A book of pages, each a list of rows, and the few calls the script makes on them.
function world() {
    var tabs = {}, cache = {}, w = { formats: [], locked: false };
    function sheet(name) {
        var rows = tabs[name];
        return {
            appendRow: function (r) { rows.push(r.slice()); },
            getMaxRows: function () { return 1000; },
            getRange: function (a, b, c, d) {
                return {
                    setNumberFormat: function (f) { w.formats.push([name, a, b, c, d, f]); },
                    getDisplayValues: function () { return rows.slice(a - 1, a - 1 + c).map(function (r) { return r.slice(b - 1, b - 1 + d).map(String); }); }
                };
            },
            setFrozenRows: function () {},
            getLastRow: function () { return rows.length; }
        };
    }
    w.rows = function (name) { return tabs[name]; };
    w.tabs = function () { return Object.keys(tabs); };
    w.fill = function (name, n) { while (tabs[name].length - 1 < n) tabs[name].push(["t", "x", "filler" + tabs[name].length]); };
    w.clock = function () { cache = {}; };
    w.globals = {
        SpreadsheetApp: { getActiveSpreadsheet: function () { return { getSheetByName: function (n) { return tabs[n] ? sheet(n) : null; }, insertSheet: function (n) { tabs[n] = []; return sheet(n); } }; } },
        CacheService: { getScriptCache: function () { return { get: function (k) { return k in cache ? cache[k] : null; }, put: function (k, v) { cache[k] = v; } }; } },
        LockService: { getScriptLock: function () { return { tryLock: function () { w.locked = true; return true; }, releaseLock: function () { w.locked = false; } }; } },
        ContentService: { MimeType: { JSON: "json" }, createTextOutput: function (t) { return { text: t, setMimeType: function () { return this; } }; } }
    };
    vm.createContext(w.globals);
    vm.runInContext(fs.readFileSync(path.join(ROOT, "tools", "sheet.gs"), "utf8"), w.globals);
    w.post = function (body) { return JSON.parse(w.globals.doPost({ postData: { contents: typeof body === "string" ? body : JSON.stringify(body) } }).text); };
    w.get = function (tab) { return JSON.parse(w.globals.doGet(tab ? { parameter: { tab: tab } } : {}).text); };
    return w;
}

// The games' own check words, cut out of their scripts.
function cut(file, from, to) {
    var js = fs.readFileSync(path.join(ROOT, file), "utf8");
    return new Function(js.slice(js.indexOf(from), js.indexOf(to, js.indexOf(from))) + "\nreturn checkWord;")();
}
var probeWord = cut("probe/probe.js", "    function checkWord(str) {", "    function voyageLine()");
var golfWord = cut("golf/golf.js", "    function checkWord(str) {", "    function cardLine(");
function voyage(core) { return core + ":" + probeWord(core); }
function card(core) { return core + ":" + golfWord(core); }

var w = world(), G = w.globals;
check("the check words are the probe's and golf's", ["pv1:20261208:77530:31", "x"].every(function (x) { return G.checkWord(x) === probeWord(x); })
    && ["gc2:20261208:36:4,4,4,4,4,4,4,4,4:-:-:RIK", "x"].every(function (x) { return G.checkWord(x, "|the trackball worn smooth") === golfWord(x); }));

var VOYAGE = voyage("pv1:20261208:77530:31");
var CARD = card("gc2:20261208:38:4,4,4,5,4,4,5,4,4:sq4:d251,p18,f5,g6,u30:RIK");
var GHOST = "bk2:1:2:10:" + "EgCgdI".repeat(40);
var DESCENT = "bd1:1:7:420:3";
var TANK = "; a tank\n#name LEFTY\nloop:\n  turn 5\n  fire\n  jmp loop\n";

// ---- the probe, and the things every kind shares
var first = w.post({ kind: "voyage", name: "  RIK ", line: VOYAGE });
check("a good voyage is taken", first.ok === true && first.why === "ok");
check("its page was made with a header, as plain text", w.rows("voyages")[0].join() === "when,name,void,days,scans,line" && w.formats.length === 1 && w.formats[0][5] === "@" && w.formats[0][4] === 6);
var row = w.rows("voyages")[1];
check("the row is the name trimmed, the numbers and the line, all strings", row.length === 6 && row.slice(1).join("|") === "RIK|20261208|77530|31|" + VOYAGE
    && row.every(function (c) { return typeof c === "string"; }) && /^\d{4}-\d\d-\d\dT/.test(row[0]));
check("the lock was let go", w.locked === false);
check("a post with no kind is a voyage, as the probe first sent them", w.post({ name: "OLD", line: VOYAGE }).ok === true && w.rows("voyages").length === 3);
check("the same thing under the same name is not written twice, and says ok", w.post({ kind: "voyage", name: "rik", line: VOYAGE }).ok === true && w.rows("voyages").length === 3);
check("the same thing under another name is another row", w.post({ kind: "voyage", name: "ZAK", line: VOYAGE }).ok === true && w.rows("voyages").length === 4);

// ---- one good one of each of the rest
check("a card is taken, on its own page", w.post({ kind: "card", name: "RIK", line: CARD }).ok === true
    && w.rows("cards")[0].join() === "when,name,course,total,line" && w.rows("cards")[1].slice(1).join("|") === "RIK|20261208|38|" + CARD);
check("a ghost is taken", w.post({ kind: "ghost", name: "RIK", line: GHOST }).ok === true && w.rows("ghosts")[1].slice(1).join("|") === "RIK|1|2|" + GHOST);
check("a descent is taken", w.post({ kind: "descent", name: "RIK", line: DESCENT }).ok === true && w.rows("descents")[1].slice(1).join("|") === "RIK|1|7|420|3|" + DESCENT);
check("a signature is taken, its name and message cleaned of links, runs of space and anything a sheet would run",
    w.post({ kind: "guestbook", name: "  =Rick   the  Grey ", moves: 142, deaths: 3, time: "12:07", message: "  +got out.\n see https://example.com/x   bye " }).ok === true
    && w.rows("guestbook")[1].slice(1).join("|") === "Rick the Grey|142|3|12:07|got out. see bye");
check("a signature needs no message", w.post({ kind: "guestbook", name: "quiet", moves: 9, deaths: 0, time: "0:59" }).ok === true && w.rows("guestbook")[2][5] === "");
check("a tank is taken: the sender, the tank's own name and the program as written", w.post({ kind: "tank", name: "RIK", source: TANK.replace(/\n/g, "\r\n") }).ok === true
    && w.rows("tanks")[1].slice(1).join("|") === "RIK|LEFTY|" + TANK);
check("six pages, one a kind", w.tabs().sort().join() === "cards,descents,ghosts,guestbook,tanks,voyages");
check("every cell on every page is a string", w.tabs().every(function (t) { return w.rows(t).every(function (r) { return r.every(function (c) { return typeof c === "string"; }); }); }));

// ---- turned away
[
    ["a kind nobody has heard of", { kind: "poem", name: "RIK", line: VOYAGE }, "entry"],
    ["a kind that is one of Object's own", { kind: "constructor", name: "RIK", line: VOYAGE }, "entry"],
    ["a voyage's days changed by hand", { kind: "voyage", name: "RIK", line: VOYAGE.replace(":77530:", ":97530:") }, "entry"],
    ["a voyage under a year out", { kind: "voyage", name: "RIK", line: voyage("pv1:7:300:0") }, "entry"],
    ["a voyage with more scans than the course had within reach", { kind: "voyage", name: "RIK", line: voyage("pv1:20261208:77530:73") }, "entry"],
    ["a voyage with more on the end", { kind: "voyage", name: "RIK", line: VOYAGE + " and more" }, "entry"],
    ["no line at all", { kind: "voyage", name: "RIK" }, "entry"],
    ["a body that is not JSON", "hello", "entry"],
    ["a body that is JSON but no object", "7", "entry"],
    ["a voyage sent as a card", { kind: "card", name: "RIK", line: VOYAGE }, "entry"],
    ["a card whose total was changed by hand", { kind: "card", name: "RIK", line: CARD.replace(":38:", ":30:") }, "entry"],
    ["a card whose holes do not add up, though the check word is right", { kind: "card", name: "RIK", line: card("gc2:20261208:30:4,4,4,5,4,4,5,4,4:-:-:RIK") }, "entry"],
    ["a card of the first generation, which has no check word", { kind: "card", name: "RIK", line: "gc1:20261208:38:4,4,4,5,4,4,5,4,4:-" }, "entry"],
    ["a ghost from the old levels", { kind: "ghost", name: "RIK", line: GHOST.replace("bk2", "bk1") }, "entry"],
    ["a ghost with half a sample on the end", { kind: "ghost", name: "RIK", line: GHOST + "EgC" }, "entry"],
    ["a ghost with something else in it", { kind: "ghost", name: "RIK", line: GHOST + "<b>!!" }, "entry"],
    ["a descent deeper than the game goes", { kind: "descent", name: "RIK", line: "bd1:1:61:9000:0" }, "entry"],
    ["a descent quicker than a level can be crossed", { kind: "descent", name: "RIK", line: "bd1:1:7:20:0" }, "entry"],
    ["a signature with no moves", { kind: "guestbook", name: "x", deaths: 0, time: "1:00" }, "entry"],
    ["a signature whose moves are a string", { kind: "guestbook", name: "x", moves: "=1+1", deaths: 0, time: "1:00" }, "entry"],
    ["a signature whose time is not a time", { kind: "guestbook", name: "x", moves: 1, deaths: 0, time: "=NOW()" }, "entry"],
    ["a signature whose name cleans away to nothing", { kind: "guestbook", name: " =+-@ ", moves: 1, deaths: 0, time: "1:00" }, "name"],
    ["a tank with no #name", { kind: "tank", name: "RIK", source: "loop:\n fire\n jmp loop\n" }, "entry"],
    ["a tank that starts as a formula would", { kind: "tank", name: "RIK", source: "=1+1\n#name X\n" }, "entry"],
    ["a tank longer than the arena takes", { kind: "tank", name: "RIK", source: "#name BIG\n" + "; x\n".repeat(4000) }, "entry"],
    ["a tank with a control character in it", { kind: "tank", name: "RIK", source: "#name X\n\u0007fire\n" }, "entry"],
    ["a tank that is not text", { kind: "tank", name: "RIK", source: { a: 1 } }, "entry"],
    ["no name", { kind: "voyage", name: "", line: VOYAGE }, "name"],
    ["a name that would be a formula", { kind: "card", name: "=1+1", line: CARD }, "name"],
    ["a name starting with a dash", { kind: "ghost", name: "-x", line: GHOST }, "name"],
    ["a name with markup in it", { kind: "descent", name: "<b>x</b>", line: DESCENT }, "name"],
    ["a name of thirteen letters", { kind: "tank", name: "abcdefghijklm", source: TANK }, "name"],
    ["a name that is not a string", { kind: "voyage", name: { a: 1 }, line: VOYAGE }, "name"]
].forEach(function (c) {
    var before = w.tabs().map(function (t) { return w.rows(t).length; }).join(), got = w.post(c[1]);
    check(c[0] + " is turned away: " + c[2], got.ok === false && got.why === c[2] && w.tabs().map(function (t) { return w.rows(t).length; }).join() === before);
});
check("a name of twelve, with a space, a dot and a dash, is taken", w.post({ kind: "voyage", name: "a b.c-d_e 12", line: VOYAGE }).ok === true);

// ---- read back
var got = w.get("cards");
check("a GET with a page's name gives its rows, each by its column heads", got.tab === "cards" && got.rows.length === 1 && got.rows[0].name === "RIK" && got.rows[0].line === CARD
    && Object.keys(got.rows[0]).join() === "when,name,course,total,line");
check("the tanks come back with their programs whole", w.get("tanks").rows[0].source === TANK && w.get("tanks").rows[0].tank === "LEFTY");
var old = w.get();
check("a GET with no page is the voyages, in the shape they first had", old.voyages.length === 4 && old.voyages[0].name === "RIK" && old.voyages[0].line === VOYAGE && Object.keys(old.voyages[0]).sort().join() === "line,name,when");
check("a GET for a page there is not gives no rows and makes nothing", w.get("passwords").rows === null && w.tabs().length === 6);

// ---- too many in a minute, and then a full page
var busy = world(), n = 0, word = "ok";
while (word === "ok" && n < 100) { word = busy.post({ kind: n % 2 ? "voyage" : "descent", name: "N" + n, line: n % 2 ? VOYAGE : DESCENT }).why; n++; }
check("one past the limit in a minute is told it is busy, whatever the page", word === "busy" && n === busy.globals.PER_MINUTE + 1 && busy.rows("voyages").length + busy.rows("descents").length === busy.globals.PER_MINUTE + 2);
busy.clock();
check("and the next minute is taken again", busy.post({ kind: "voyage", name: "LATER", line: VOYAGE }).ok === true);
var full = world();
full.post({ kind: "tank", name: "A", source: TANK }); full.fill("tanks", full.globals.KINDS.tank.most);
check("a full page takes no more", full.post({ kind: "tank", name: "B", source: TANK }).why === "full" && full.rows("tanks").length === full.globals.KINDS.tank.most + 1);
check("and the other pages still do", full.post({ kind: "voyage", name: "B", line: VOYAGE }).ok === true);
var empty = world();
check("a GET on a page nobody has posted to makes it and gives nothing", empty.get("ghosts").rows.length === 0 && empty.rows("ghosts").length === 1);

console.log(failed.length ? failed.length + " failed" : "all passed");
process.exit(failed.length ? 1 : 0);
