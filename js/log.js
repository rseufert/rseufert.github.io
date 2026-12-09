// The site's log (js/log.js): how a game posts a result with nobody signing in to anything.
//
// The log is a Google Sheet that only its owner can open, with a page for each game, behind a
// script of its own (tools/sheet.gs). Its address is `sheet:` in _config.yml, which the layout
// puts on the body as data-sheet; with none, a form made here stays hidden and nothing is sent.
// A game asks for a form, a name box and a button, and says what goes with the name:
//
//     var f = SiteLog.form({ kind: "card", button: "post your card", data: function () { return { line: cardLine() }; } });
//
// Pressing the button posts { kind, name, ...data } to the script, which checks it, writes a row
// and answers with one word. The boards are made from the rows each hour by the tools in tools/,
// which check everything again. Nothing goes until the button is pressed, and then what is above
// and nothing else: no cookie and no referrer. The name is kept in this browser for next time.
(function () {
    "use strict";
    var SHEET = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,200}\/exec$/;       // an Apps Script web app or nothing
    var NAMED = /^[A-Za-z0-9][A-Za-z0-9 ._-]{0,11}$/, KEY = "log-name";
    // What the script answers is one word; this is what each means on a page.
    var SAID = {
        name: "a name is one to twelve letters or figures. spaces, dots and dashes will do inside it.",
        entry: "the log would not take that.",
        busy: "the log is busy. try again in a minute.",
        full: "that page of the log is full.",
        none: "the log did not answer."
    };
    function address() {
        var u = document.body ? document.body.getAttribute("data-sheet") || "" : "";
        return SHEET.test(u) && window.fetch ? u : "";
    }
    function clean(v) { v = String(v == null ? "" : v).replace(/\s+/g, " ").trim(); return NAMED.test(v) ? v : ""; }
    function remembered() {
        try { return clean(localStorage.getItem(KEY) || localStorage.getItem("probe-name")); } catch (e) { return ""; }
    }
    function remember(name) {
        try { localStorage.setItem(KEY, name); } catch (e) { /* asked again next time */ }
        var boxes = document.querySelectorAll("form.log-post input"), i;
        for (i = 0; i < boxes.length; i++) if (boxes[i].value !== name) boxes[i].value = name;
    }
    // Post one thing. Resolves to a word: ok, or a key of SAID. Never rejects.
    function post(kind, said) {
        var u = address(), body = { kind: kind }, k;
        if (!u) return Promise.resolve("none");
        for (k in said) if (Object.prototype.hasOwnProperty.call(said, k)) body[k] = said[k];
        // A plain-text body, so the browser asks no leave first; the script reads it as JSON.
        return fetch(u, { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "text/plain;charset=utf-8" }, credentials: "omit", referrerPolicy: "no-referrer" })
            .then(function (r) { return r.json(); })
            .then(function (j) { return j && j.ok === true ? "ok" : (j && j.why === "voyage" ? "entry" : (j && SAID.hasOwnProperty(j.why) ? j.why : "none")); })
            .catch(function () { return "none"; });
    }
    // A name box, a button and a line for the answer. opts: kind; button, its words; label, the words before the box;
    // data(), what to post with the name, or null for nothing to post just now; done(name), the words for a post that was taken.
    function form(opts) {
        var f = document.createElement("form"), label = document.createElement("label"), box = document.createElement("input"),
            button = document.createElement("button"), out = document.createElement("output"), sending = false;
        f.className = "log-post"; f.noValidate = true;
        label.appendChild(document.createTextNode((opts.label || "under a name") + " "));
        box.type = "text"; box.name = "name"; box.maxLength = 12; box.size = 12; box.autocomplete = "off"; box.spellcheck = false;
        box.setAttribute("autocapitalize", "off"); box.setAttribute("aria-label", "a name for the board, up to twelve letters or figures");
        box.value = remembered();
        label.appendChild(box);
        button.type = "submit"; button.textContent = opts.button || "log it";
        f.appendChild(label); f.appendChild(document.createTextNode(" ")); f.appendChild(button); f.appendChild(document.createTextNode(" ")); f.appendChild(out);
        f.hidden = !address();
        // Keys typed in the box are the name's and nobody else's: the games listen for letters on the document.
        ["keydown", "keyup", "keypress"].forEach(function (type) { box.addEventListener(type, function (e) { e.stopPropagation(); }); });
        f.addEventListener("submit", function (e) {
            e.preventDefault();
            if (sending || !address()) return;
            var name = clean(box.value), said = name ? opts.data() : null;
            if (!name) { out.textContent = SAID.name; return; }
            if (!said) return;
            said.name = name;
            remember(name);
            sending = true; button.disabled = true; out.textContent = "sending.";
            post(opts.kind, said).then(function (word) {
                sending = false; button.disabled = false;
                out.textContent = word === "ok" ? (opts.done ? opts.done(name) : "logged as " + name + ". the board is made up each hour.") : SAID[word];
            });
        });
        f.words = function (text) { if (button.textContent !== text) button.textContent = text; };
        f.note = function (text) { if (out.textContent !== text) out.textContent = text; };
        return f;
    }
    window.SiteLog = { on: function () { return !!address(); }, post: post, form: form, say: function (word) { return SAID[word] || SAID.none; }, name: function (v) { return clean(v); } };
})();
