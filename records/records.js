// The hall of records: every board the games keep and every count the site's counter holds, on one
// page. It writes nothing and sends nothing of its own. The boards are the JSON files the tools
// make up from the site's log (tools/*.py, on the sky-data branch); the counts are the counter's
// public ones, asked through siteTotals (_includes/counter.html). Every name and message here is
// anybody's words, so all of it goes in as text and none of it as markup.
(function () {
    "use strict";
    var RAW = "https://raw.githubusercontent.com/rseufert/rseufert.github.io/sky-data/";
    var MOST = 10;

    function $(id) { return document.getElementById(id); }
    function el(tag, text, cls) {
        var e = document.createElement(tag);
        if (text != null) e.textContent = String(text);
        if (cls) e.className = cls;
        return e;
    }
    function num(n) { return Number(n).toLocaleString("en-US"); }
    function plural(n, one, many) { return num(n) + " " + (n === 1 ? one : many); }
    function whole(v) { return typeof v === "number" && isFinite(v) && Math.floor(v) === v; }
    function text(v, most) { return typeof v === "string" ? v.slice(0, most || 40) : ""; }
    function list(v) { return Array.isArray(v) ? v.filter(function (x) { return x && typeof x === "object"; }) : []; }

    // A board: the live copy, and for the three that have one, the copy on master if that does not come.
    function board(name, spare) {
        function json(r) { if (!r.ok) throw new Error(r.status); return r.json(); }
        return fetch(RAW + name + ".json", { cache: "no-cache" }).then(json).catch(function (e) {
            if (!spare) throw e;
            return fetch("/data/" + name + ".json").then(json);
        });
    }

    // A slot is filled once: with a table, or with a line saying why there is none.
    function say(slot, words, cls) {
        slot.textContent = "";
        slot.appendChild(el("p", words, cls || "none"));
    }
    // head: the column names; rows: arrays of cells, a cell a string or { t: text, c: class }.
    function table(slot, caption, head, rows) {
        var t = el("table"), thead = el("thead"), tbody = el("tbody"), tr = el("tr");
        if (caption) t.appendChild(el("caption", caption));
        head.forEach(function (h) { var th = el("th", h); th.scope = "col"; tr.appendChild(th); });
        thead.appendChild(tr);
        rows.forEach(function (row) {
            var r = el("tr");
            row.forEach(function (cell) {
                var plain = cell == null || typeof cell !== "object";
                r.appendChild(el("td", plain ? (cell == null ? "" : cell) : cell.t, plain ? "" : cell.c));
            });
            tbody.appendChild(r);
        });
        t.appendChild(thead);
        t.appendChild(tbody);
        slot.textContent = "";
        var wrap = el("div", null, "scroll");
        wrap.appendChild(t);
        slot.appendChild(wrap);
    }
    function gone(slot) { say(slot, "the board did not come. the hall is short a wall just now.", "none"); }

    // The ticker: the best of each board as it arrives, going by the way a page's news did in 1997.
    var news = [];
    function tick(line) {
        var bar = $("rec-ticker"), span = $("rec-ticker-text");
        if (!bar || !span || !line) return;
        news.push(line);
        span.textContent = news.join("  ✦  ");
        bar.style.setProperty("--rec-go", Math.max(18, Math.round(span.textContent.length / 5)) + "s");
        bar.hidden = false;
    }

    // ---- everybody ---------------------------------------------------------
    var TALLY = [
        ["probe-launch", "probes launched", 1],
        ["probe-scan", "things scanned from a probe", 1],
        ["probe-ly10", "light-years flown", 10],
        ["golf-round", "rounds of golf played", 1],
        ["golf-ace", "holes in one", 1],
        ["backrooms-level", "levels gone down in the backrooms", 1],
        ["backrooms-found", "times it found somebody", 1],
        ["arena-battle", "battles fought in the arena", 1],
        ["arena-gauntlet", "gauntlets run", 1],
        ["dungeon-escape", "escapes from rickbot's dungeon", 1],
        ["dungeon-death", "deaths in it", 1]
    ];
    function everybody() {
        var slot = $("rec-tally");
        if (!slot) return;
        if (!window.siteTotals) {
            say(slot, "no counts here: either the counter is off, or this browser asks not to be tracked, in which case it is not counted and not asked for the counts either.");
            return;
        }
        window.siteTotals(["TOTAL"].concat(TALLY.map(function (t) { return t[0]; }))).then(function (n) {
            if (!n) { say(slot, "the counter did not answer."); return; }
            var rows = TALLY.map(function (t) { return [t[1], { t: num(n[t[0]] * t[2]), c: "n" }]; });
            table(slot, null, ["what", "how many"], rows);
            var total = n.TOTAL, odo = $("rec-visitor-n"), line = $("rec-visitor");
            if (total && odo && line) {
                var digits = String(total), i;
                while (digits.length < 6) digits = "0" + digits;
                for (i = 0; i < digits.length; i++) odo.appendChild(el("b", digits.charAt(i)));
                odo.setAttribute("aria-label", String(total));
                line.hidden = false;
            }
        });
    }

    // ---- the probe ---------------------------------------------------------
    function mission(days) {
        var y = Math.floor(days / 365.25), d = Math.floor(days - y * 365.25);
        return "y" + y + " d" + (d < 10 ? "00" : d < 100 ? "0" : "") + d;
    }
    function voyages() {
        var slot = $("rec-voyages");
        if (!slot) return;
        board("voyages").then(function (b) {
            var all = list(b && b.voyages).filter(function (v) { return whole(v.days) && whole(v.scans) && whole(v.seed) && text(v.by); });
            if (!all.length) { say(slot, "nobody has logged a voyage. a year out is all it takes."); return; }
            var most = b.most && whole(b.most.scans) ? b.most : null;
            var rows = all.slice(0, MOST).map(function (v, i) {
                var top = most && most.by === v.by && most.days === v.days && most.scans === v.scans;
                return [{ t: i + 1, c: "n" }, { t: text(v.by, 12), c: "who" }, { t: (v.days / 36525 * 10).toFixed(2) + " ly", c: "n" }, mission(v.days),
                    { t: plural(v.scans, "scan", "scans") + (top ? ", the most" : ""), c: "n" }, "void " + v.seed, text(v.when, 10)];
            });
            table(slot, null, ["", "who", "how far", "mission time", "scanned", "sky", "logged"], rows);
            tick("longest voyage: " + text(all[0].by, 12) + ", " + (all[0].days / 36525 * 10).toFixed(2) + " light-years");
        }).catch(function () { gone(slot); });
    }

    // ---- golf --------------------------------------------------------------
    function toPar(n) { return n === 0 ? "E" : (n > 0 ? "+" : "") + n; }
    var KINDS = [
        ["round", "best round", function (v) { return v + " (" + toPar(v - 36) + ")"; }],
        ["birdies", "most birdies", function (v) { return String(v); }],
        ["drive", "longest drive", function (v) { return v + " yds"; }],
        ["putt", "longest putt", function (v) { return v + " ft"; }],
        ["holeOut", "longest hole out", function (v) { return v + " yds"; }],
        ["pin", "nearest the pin", function (v) { return v >= 12 ? Math.floor(v / 12) + " ft " + (v % 12) + " in" : v + " in"; }],
        ["fairways", "fairways hit", function (v) { return v + " of 7"; }],
        ["greens", "greens hit", function (v) { return v + " of 9"; }],
        ["putts", "fewest putts", function (v) { return String(v); }]
    ];
    var FLAGS = { sq: "sasquatch seen", hood: "Mt Hood erupted", ace: "a hole in one" };
    function notes(flags) {
        var out = [];
        (Array.isArray(flags) ? flags : []).forEach(function (f) {
            var m = /^(sq|hood|ace)([1-9])$/.exec(String(f));
            if (m) out.push(FLAGS[m[1]] + " on " + m[2]);
        });
        return out.join("; ");
    }
    function golf() {
        var house = $("rec-clubhouse"), cards = $("rec-cards");
        if (!house || !cards) return;
        board("cards").then(function (b) {
            var rec = b && b.records && typeof b.records === "object" ? b.records : {};
            var rows = [];
            KINDS.forEach(function (k) {
                var r = rec[k[0]];
                if (!r || !whole(r.v) || !text(r.by)) return;
                rows.push([k[1], { t: k[2](r.v), c: "n" }, { t: text(r.by, 12), c: "who" }, text(r.course, 30), text(r.when, 10)]);
            });
            var all = list(b && b.cards).filter(function (c) { return whole(c.total) && whole(c.toPar) && text(c.by) && text(c.course); });
            if (!rows.length && !all.length) { say(house, "nobody has posted a card. the clubhouse has the house's records and nobody else's."); return; }
            if (rows.length) table(house, "the records", ["", "record", "who", "course", "when"], rows);
            else house.textContent = "";
            all.sort(function (x, y) { return x.toPar - y.toPar || String(x.when).localeCompare(String(y.when)); });
            if (all.length) {
                table(cards, "the best rounds", ["", "who", "round", "to par", "course", "what happened", "when"], all.slice(0, MOST).map(function (c, i) {
                    return [{ t: i + 1, c: "n" }, { t: text(c.by, 12), c: "who" }, { t: c.total, c: "n" }, { t: toPar(c.toPar), c: "n " + (c.toPar < 0 ? "under" : c.toPar > 0 ? "over" : "") },
                        text(c.course, 30), { t: notes(c.flags), c: "said" }, text(c.when, 10)];
                }));
                tick("best round: " + text(all[0].by, 12) + ", " + all[0].total + " (" + toPar(all[0].toPar) + ") at " + text(all[0].course, 30));
            }
        }).catch(function () { gone(house); });
    }

    // ---- the backrooms -----------------------------------------------------
    function clock(t) { var s = Math.max(0, Math.floor(t)), m = Math.floor(s / 60); return m + ":" + (s % 60 < 10 ? "0" : "") + s % 60; }
    function backrooms() {
        var slot = $("rec-descents"), aside = $("rec-ghosts");
        if (!slot) return;
        board("ghosts", true).then(function (b) {
            var all = list(b && b.descents).filter(function (d) { return whole(d.level) && d.level >= 1 && whole(d.seconds) && whole(d.seed) && text(d.by); });
            all.sort(function (x, y) { return y.level - x.level || x.seconds - y.seconds; });
            if (!all.length) say(slot, "nobody has posted a descent. there is no bottom, so there is no hurry.");
            else {
                table(slot, null, ["", "who", "got to", "in", "found on the way", "seed", "when"], all.slice(0, MOST).map(function (d, i) {
                    return [{ t: i + 1, c: "n" }, { t: text(d.by, 12), c: "who" }, "level " + d.level, { t: clock(d.seconds), c: "n" },
                        whole(d.found) ? plural(d.found, "time", "times") : "", d.seed, text(d.when, 10)];
                }));
                tick("deepest descent: " + text(all[0].by, 12) + ", level " + all[0].level + " in " + clock(all[0].seconds));
            }
            var ghosts = list(b && b.ghosts), floors = {}, n = 0;
            ghosts.forEach(function (g) { if (whole(g.seed) && whole(g.level)) { floors[g.seed + ":" + g.level] = 1; n++; } });
            if (aside) {
                aside.textContent = n ? plural(n, "ghost is", "ghosts are") + " walking, on " + plural(Object.keys(floors).length, "floor", "floors") + ". each is somebody's last thirty seconds."
                    : "no ghosts are walking. nobody has been found and left one.";
                aside.hidden = false;
            }
        }).catch(function () { gone(slot); });
    }

    // ---- the dungeon -------------------------------------------------------
    function guestbook() {
        var slot = $("rec-guestbook");
        if (!slot) return;
        board("guestbook", true).then(function (b) {
            var all = list(b && b.entries).filter(function (e) { return text(e.name); });
            if (!all.length) { say(slot, "the guest book is empty."); return; }
            table(slot, null, ["who", "moves", "deaths", "time", "said", "when"], all.slice(0, 20).map(function (e) {
                return [{ t: text(e.name, 40), c: "who" }, { t: whole(e.moves) ? num(e.moves) : "—", c: "n" }, { t: whole(e.deaths) ? num(e.deaths) : "—", c: "n" },
                    { t: text(e.time, 8) || "—", c: "n" }, { t: text(e.message, 280), c: "said" }, text(e.when, 10)];
            }));
            if (all.length > 1) tick("last out of the dungeon: " + text(all[1].name, 40));
        }).catch(function () { gone(slot); });
    }

    // ---- the arena ---------------------------------------------------------
    function tanks() {
        var slot = $("rec-tanks");
        if (!slot) return;
        board("tanks", true).then(function (b) {
            var all = list(b && b.tanks).filter(function (t) { return text(t.name) && whole(t.wins) && whole(t.of); });
            if (!all.length) { say(slot, "nobody has sent a tank in. the bar is 30 of 44, and the presets are not kind."); return; }
            table(slot, null, ["", "tank", "record", "sent in by", "when"], all.slice(0, 20).map(function (t, i) {
                return [{ t: i + 1, c: "n" }, { t: text(t.name, 12), c: "who" }, { t: t.wins + " of " + t.of, c: "n" }, text(t.by, 12), text(t.when, 10)];
            }));
            tick("best tank sent in: " + text(all[0].name, 12) + ", " + all[0].wins + " of " + all[0].of);
        }).catch(function () { gone(slot); });
    }

    function open() {
        if (!window.fetch || !window.Promise) return;
        everybody(); voyages(); golf(); backrooms(); guestbook(); tanks();
    }
    // The counter's include comes after this script in the page, so wait for the page before asking it.
    if (document.readyState === "complete") open();
    else window.addEventListener("load", open);
})();
