#!/usr/bin/env node
// Try tools/probe-sheet.gs, the script behind the probe's Google Sheet, under
// node with a pretend sheet, cache and lock.
//
//     node tools/probe_sheet_test.js
//
// Checks that its check word is the probe's own, that a good voyage goes down
// as a row of plain strings, that a doctored one, a bad name, a second copy,
// too many in a minute and a full sheet are each turned away with the right
// word, and that a GET gives the rows back. Touches nothing and asks the
// network nothing.
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var ROOT = path.resolve(__dirname, "..");
var failed = [];
function check(name, ok) { console.log((ok ? "pass  " : "FAIL  ") + name); if (!ok) failed.push(name); }

// A sheet that is a list of rows, and the few calls the script makes on it.
function world() {
    var rows = null, cache = {}, w = { formats: [], locked: false };
    var sheet = {
        appendRow: function (r) { rows.push(r.slice()); },
        getRange: function (a, b, c, d) {
            if (typeof a === "string") return { setNumberFormat: function (f) { w.formats.push([a, f]); } };
            return { getDisplayValues: function () { return rows.slice(a - 1, a - 1 + c).map(function (r) { return r.slice(b - 1, b - 1 + d).map(String); }); } };
        },
        setFrozenRows: function () {},
        getLastRow: function () { return rows.length; }
    };
    w.rows = function () { return rows; };
    w.fill = function (n) { while (rows.length - 1 < n) rows.push(["t", "x", "1", "1", "0", "filler" + rows.length]); };
    w.clock = function () { cache = {}; };
    w.globals = {
        SpreadsheetApp: { getActiveSpreadsheet: function () { return { getSheetByName: function () { return rows ? sheet : null; }, insertSheet: function () { rows = []; return sheet; } }; } },
        CacheService: { getScriptCache: function () { return { get: function (k) { return k in cache ? cache[k] : null; }, put: function (k, v) { cache[k] = v; } }; } },
        LockService: { getScriptLock: function () { return { tryLock: function () { w.locked = true; return true; }, releaseLock: function () { w.locked = false; } }; } },
        ContentService: { MimeType: { JSON: "json" }, createTextOutput: function (t) { return { text: t, setMimeType: function () { return this; } }; } }
    };
    vm.createContext(w.globals);
    vm.runInContext(fs.readFileSync(path.join(ROOT, "tools", "probe-sheet.gs"), "utf8"), w.globals);
    w.post = function (body) { return JSON.parse(w.globals.doPost({ postData: { contents: typeof body === "string" ? body : JSON.stringify(body) } }).text); };
    w.get = function () { return JSON.parse(w.globals.doGet().text); };
    return w;
}

// The probe's own check word, cut out of probe.js.
var js = fs.readFileSync(path.join(ROOT, "probe", "probe.js"), "utf8");
var fn = js.slice(js.indexOf("    function checkWord(str) {"), js.indexOf("    function voyageLine()"));
var probeWord = new Function(fn + "\nreturn checkWord;")();
function signed(core) { return core + ":" + probeWord(core); }

var w = world(), G = w.globals;
check("the check word is the probe's", ["pv1:20261208:77530:31", "pv1:7:400:1", "x"].every(function (x) { return G.checkWord(x) === probeWord(x); }));

var GOOD = signed("pv1:20261208:77530:31");
var first = w.post({ name: "  RIK ", line: GOOD });
check("a good voyage is taken", first.ok === true && first.why === "ok");
check("the tab was made with a header, as plain text", w.rows()[0].join() === "when,name,void,days,scans,line" && w.formats.length === 1 && w.formats[0][1] === "@");
var row = w.rows()[1];
check("the row is the name trimmed, the numbers and the line, all strings", row.length === 6 && row.slice(1).join("|") === "RIK|20261208|77530|31|" + GOOD
    && row.every(function (c) { return typeof c === "string"; }) && /^\d{4}-\d\d-\d\dT/.test(row[0]));
check("the lock was let go", w.locked === false);
check("the same voyage under the same name is not written twice, and says ok", w.post({ name: "rik", line: GOOD }).ok === true && w.rows().length === 2);
check("the same voyage under another name is another row", w.post({ name: "ZAK", line: GOOD }).ok === true && w.rows().length === 3);

[
    ["days changed by hand", { name: "RIK", line: GOOD.replace(":77530:", ":97530:") }, "voyage"],
    ["no check word", { name: "RIK", line: "pv1:20261208:77530:31" }, "voyage"],
    ["under a year out", { name: "RIK", line: signed("pv1:7:300:0") }, "voyage"],
    ["more scans than the course had within reach", { name: "RIK", line: signed("pv1:20261208:77530:73") }, "voyage"],
    ["a line with more on the end", { name: "RIK", line: GOOD + " and more" }, "voyage"],
    ["no line at all", { name: "RIK" }, "voyage"],
    ["a body that is not JSON", "hello", "voyage"],
    ["no name", { name: "", line: GOOD }, "name"],
    ["a name that would be a formula", { name: "=1+1", line: GOOD }, "name"],
    ["a name starting with a dash", { name: "-x", line: GOOD }, "name"],
    ["a name with markup in it", { name: "<b>x</b>", line: GOOD }, "name"],
    ["a name of thirteen letters", { name: "abcdefghijklm", line: GOOD }, "name"],
    ["a name that is not a string", { name: { a: 1 }, line: GOOD }, "name"]
].forEach(function (c) {
    var before = w.rows().length, got = w.post(c[1]);
    check(c[0] + " is turned away: " + c[2], got.ok === false && got.why === c[2] && w.rows().length === before);
});
check("a name of twelve, with a space, a dot and a dash, is taken", w.post({ name: "a b.c-d_e 12", line: GOOD }).ok === true);

var got = w.get();
check("a GET gives the rows back: when, name and line", got.voyages.length === 3 && got.voyages[0].name === "RIK" && got.voyages[0].line === GOOD && Object.keys(got.voyages[0]).sort().join() === "line,name,when");

// Too many in a minute, and then a full sheet.
var busy = world(), n = 0, word = "ok";
while (word === "ok" && n < 100) { word = busy.post({ name: "N" + n, line: GOOD }).why; n++; }
check("the twenty-first in a minute is told it is busy", word === "busy" && n === busy.globals.PER_MINUTE + 1 && busy.rows().length === busy.globals.PER_MINUTE + 1);
busy.clock();
check("and the next minute is taken again", busy.post({ name: "LATER", line: GOOD }).ok === true);
var full = world();
full.post({ name: "A", line: GOOD }); full.fill(full.globals.MOST);
check("a full sheet takes no more", full.post({ name: "B", line: GOOD }).why === "full" && full.rows().length === full.globals.MOST + 1);
var empty = world();
check("a GET on a sheet nobody has posted to makes the tab and gives nothing", empty.get().voyages.length === 0 && empty.rows().length === 1);

console.log(failed.length ? failed.length + " failed" : "all passed");
process.exit(failed.length ? 1 : 0);
