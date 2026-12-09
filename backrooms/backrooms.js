// The backrooms of rickseufert.com (backrooms/index.html).
//
// You noclipped out of the site. Under it there is only wireframe: rooms
// that go on, a drop ceiling, a hum at 60 Hz, and something that walks
// when you are not looking. Every level is grown from a seed, so a level
// is the same each time you fall into it, and the next one is bigger,
// lower and redder. There is no bottom. Whoever it finds leaves a ghost:
// their last thirty seconds, walking the same halls for whoever comes next.
// F is static: four seconds in which it is only noise and you can walk
// through it, then most of a minute before it works again. ` is root: a
// session above the floor, every recording on it walking at once, and a
// seat behind any one pair of eyes.
//
// Drawn as vectors on a plain canvas: each wall, floor and ceiling tile
// is a quad filled black and stroked in phosphor, painted back to front,
// which is how a wireframe keeps its secrets. No WebGL, no libraries.
(function () {
    "use strict";
    var canvas = document.getElementById("backrooms-stage");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var stage = canvas.parentNode;
    var veil = document.getElementById("backrooms-veil");
    var veilText = document.getElementById("backrooms-veil-text");
    var go = document.getElementById("backrooms-go");
    var soundButton = document.getElementById("backrooms-sound");
    var fullButton = document.getElementById("backrooms-full");
    var unfillButton = document.getElementById("backrooms-unfill");
    var resetButton = document.getElementById("backrooms-reset");
    var ghostLink = document.getElementById("backrooms-ghost");
    var descentLink = document.getElementById("backrooms-descent");
    var depthOut = document.getElementById("backrooms-depth");
    var staticButton = document.getElementById("backrooms-static");
    var chalkButton = document.getElementById("backrooms-chalk");
    var pauseButton = document.getElementById("backrooms-pause");
    var settings = document.getElementById("backrooms-settings");
    var lookRange = document.getElementById("backrooms-look"), walkRange = document.getElementById("backrooms-walk");
    var invertBox = document.getElementById("backrooms-invert"), leftyBox = document.getElementById("backrooms-lefty");
    var rootButton = document.getElementById("backrooms-root");

    var KEY = "backrooms";
    var MONO = 'Menlo, Consolas, "DejaVu Sans Mono", monospace';
    var REDUCED = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var TOUCH = window.matchMedia && matchMedia("(hover: none) and (pointer: coarse)").matches;
    var ELF = false;
    try { ELF = !!localStorage.getItem("elf"); } catch (e) { /* no storage */ }

    var NEAR = 0.06;      // the near plane, in cells
    var EYE = 0.42;       // eye height; ceilings start at 0.8
    var FOV = 78 * Math.PI / 180;
    var RADIUS = 0.2;     // how wide you are
    var WALK = 2.0, RUN = 3.3, WINDED = 1.6;
    // Breath: a run lasts eight seconds from full, comes back in eight walking
    // (five standing), and once it is gone there is no running until it is
    // half back. A run is heard: for a while after, what is near enough to
    // hear comes faster (nearly as fast as a run, never faster) and does not
    // lose interest.
    var BREATH = 8, RECOVER = 8, HEARD = 2.5, HEAR = 16, UP = 3;

    // ---- the record --------------------------------------------------------
    // Seeds come from a dozen, so that visitors share floors and meet each
    // other's ghosts; #seed= in the address takes any number.
    var FLOORS = 12;
    function freshSeed() { return 1 + Math.floor(Math.random() * FLOORS); }
    var saved = load();
    function load() {
        var s = null;
        try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
        if (!s || typeof s.seed !== "number") s = { seed: freshSeed(), level: 0, best: 0, deaths: 0, sound: 1 };
        if (!s.times || typeof s.times !== "object") s.times = {};           // best seconds a level, by "seed:level"
        if (s.descent && typeof s.descent.t !== "number") s.descent = null;   // the descent under way: seed, seconds, found, deepest
        var m = /seed=(\d+)/.exec(location.hash), l = /level=(\d+)/.exec(location.hash);
        if (m) s.seed = +m[1];
        if (l) s.level = Math.min(+l[1], 60);
        return s;
    }
    // Controls, shared with the city through localStorage "controls": how far the view
    // turns per mouse or thumb movement (look), how far the left thumb travels to
    // walk flat out (walk), both as multiples of the stock feel; invert look;
    // left-handed, which swaps the thumbs.
    var controls = (function () {
        var c = null;
        try { c = JSON.parse(localStorage.getItem("controls")); } catch (e) { c = null; }
        c = c || {};
        return { look: typeof c.look === "number" ? c.look : typeof saved.look === "number" ? saved.look : 1, walk: typeof c.walk === "number" ? c.walk : typeof saved.walk === "number" ? saved.walk : 1, invert: !!c.invert, lefty: !!c.lefty };
    })();
    function saveControls() { try { localStorage.setItem("controls", JSON.stringify(controls)); } catch (e) { /* a visit's worth */ } }
    function save() {
        try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) { /* a visit's worth */ }
        if (depthOut) {
            var n = ghostCount();
            depthOut.textContent = "seed " + saved.seed + " · level " + saved.level + " · deepest " + saved.best + " · found " + saved.deaths + " time" + (saved.deaths === 1 ? "" : "s") + (n ? " · " + n + " ghost" + (n === 1 ? "" : "s") + " on this seed" : "");
        }
    }

    // ---- random ------------------------------------------------------------
    function mulberry32(a) {
        return function () {
            a |= 0; a = a + 0x6D2B79F5 | 0;
            var t = Math.imul(a ^ a >>> 15, 1 | a);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }
    function mix(seed, level) {
        var h = (seed ^ 0x9E3779B9) >>> 0;
        h = Math.imul(h ^ Math.imul(level + 1, 0x85EBCA6B), 0xC2B2AE35);
        h ^= h >>> 13;
        return h >>> 0;
    }

    // ---- the levels --------------------------------------------------------
    var NOTES = [
        "the elves were here", "no cookies. no exits.", "RICK WAS HERE 69,420,000", "DO NOT REBOOT",
        "you are 6'13\" from the way down", "the dashboard is still refreshing", "this is level 0 of 0",
        "sap is a kind of blood", "the flipper found your thoughts", "404: you", "mocks all the way down",
        "the hum is a chord", "it only moves when you don't", "check the tab title", "someone is reading the guest book",
        "c = -0.7269 + 0.1889i", "the ceiling is a floor for something", "turn around", "plain html", "reality# _",
        "best viewed at 800x600", "the heron is still watching", "don't run. run.", "it is not a dolphin",
        "the menu has one door too many", "there is no bottom. that is the joke", "josh allen can see you",
        "the elves are cold", "kulture kudasai", "you have been here before"
    ];
    // Notes kept for further down, so there is something new to read below level 3.
    var LOWER = [
        "it can hear you run", "breathe. walk. breathe.", "count the pillars. they don't", "the chalk remembers where you were",
        "it looked away first. once.", "you can get past it if you don't blink", "the carpet is wet here. it is always wet here",
        "level 4 was a lie. this is the lie now", "someone drew a circle here and stayed inside", "the hum is a semitone lower than yesterday",
        "the exit sign is a sign", "it is faster in a straight line", "corners are where it slows down", "do not let it see you turn",
        "you are not the first. you are not the last. you are the one here", "the static is free. it isn't."
    ];
    var DEEPEST = [
        "nobody comes this far", "the elves don't come down here", "there is no level after this one. there is",
        "the ceiling is the floor of level %", "the lights are older down here", "the corridors are longer because you are slower",
        "it knows your name. it doesn't know which one", "down is the only direction left", "this wall was painted over a door",
        "your ghost is somewhere above you, walking", "the hum has stopped pretending to be electrical", "keep the chalk for the last one"
    ];
    // Notes written from your own record, a few a level.
    function personalNotes(level) {
        var out = [], best = saved.times[saved.seed + ":" + level], g = ghostCount();
        if (saved.deaths) out.push("found " + saved.deaths + " time" + (saved.deaths === 1 ? "" : "s") + ". it keeps count too");
        if (best != null) out.push("your best on this level is " + clockText(best) + ". beat it");
        if (g) out.push(g + " ghost" + (g === 1 ? "" : "s") + " on this seed. one of them might be you");
        if (saved.best > level) out.push("you have been to level " + saved.best + ". it is still down there");
        return out;
    }
    function notePool(level) {
        var pool = level < 4 ? NOTES.slice() : level < 9 ? LOWER.concat(NOTES.slice(0, 10)) : DEEPEST.map(function (t) { return t.replace("%", level - 1); }).concat(LOWER);
        return personalNotes(level).concat(pool);
    }
    // One note is always on a wall of level 0, in Poe's signs from The Gold-Bug
    // (5 is a, 8 is e, ? is t, the key is in the story, the story is in the
    // temple): TELL THE HELP ROBOT IALDABAOTH, run together as Poe ran his.
    var CIPHER = "?800?48480.(\u20212\u2021?650-525\u2021?4";
    var ARRIVALS = [
        "level 0. you noclipped out of rickseufert.com. the hum is 60 hz. find the way down.",
        "level 1. the ceiling is lower. so is the hum.",
        "level 2. the elves have been here. they left notes.",
        "level 3. the walls remember you now.",
        "level 4. it is faster than you are. you can still run.",
        "level 5. no cookies. no exits. only the way down."
    ];
    var DEEPER = [
        "level %. deeper.", "level %. the dashboard is still refreshing, somewhere above you.",
        "level %. you have been here before.", "level %. the tab is still waving.",
        "level %. there is no bottom. that is the joke.", "level %. the hum has found a chord.",
        "level %. it knows the way down too."
    ];
    var PALETTE = ["#ffb000", "#b6ff3a", "#00e5ff", "#ff3d9a", "#ff5a2e", "#c288ff", "#ffffff"];

    // From level 7, every fourth level is a kind of its own: the lights out but
    // for the way down, one long corridor, or a way down that will not stay put.
    var KINDS = ["dark", "corridor", "moving"];
    function kindOf(level) { return level >= 7 && level % 4 === 3 ? KINDS[Math.floor((level - 7) / 4) % KINDS.length] : ""; }
    var SPECIAL = {
        dark: "level %. the lights are out. all but one.",
        corridor: "level %. one corridor. it goes on. so does it.",
        moving: "level %. the way down will not stay where it is."
    };
    function generate(seed, level) {
        var rand = mulberry32(mix(seed, level)), kind = kindOf(level);
        // The grid grows the whole way down (to 64), and the rooms stop once
        // about a third of it is open, so deeper stays a maze rather than a hall.
        var n = kind === "corridor" ? 27 : Math.min(22 + level * 2, 64);
        var grid = new Uint8Array(n * n);     // 1 solid, 0 open
        var height = new Float32Array(n * n);
        var i, j, x, z;
        for (i = 0; i < n * n; i++) { grid[i] = 1; height[i] = 0.8; }
        function at(x, z) { return (x < 0 || z < 0 || x >= n || z >= n) ? 1 : grid[z * n + x]; }
        var opened = 0;
        function open(x, z, h) { if (x > 0 && z > 0 && x < n - 1 && z < n - 1) { if (grid[z * n + x]) opened++; grid[z * n + x] = 0; height[z * n + x] = h; } }
        if (kind === "corridor") return finish(seed, level, kind, rand, n, grid, height, maze(rand, n, grid, height, open, at));

        // Rooms, overlapping on purpose: the backrooms are not architecture.
        var rooms = [], tries = 6 + level * 2, big = level < 3 ? 5 : 8;
        for (i = 0; i < tries; i++) {
            if (rooms.length >= 2 && opened > n * n * (0.3 - Math.min(0.08, Math.max(0, level - 10) * 0.008))) break;
            var w = 2 + Math.floor(rand() * big), d = 2 + Math.floor(rand() * big);
            var rx = 1 + Math.floor(rand() * (n - w - 2)), rz = 1 + Math.floor(rand() * (n - d - 2));
            var h = level < 3 ? 0.8 : 0.6 + rand() * 0.5;
            if (level >= 8 && rand() < 0.15) h = 1.6;      // a hall, for the echo
            for (z = rz; z < rz + d; z++) for (x = rx; x < rx + w; x++) open(x, z, h);
            rooms.push({ x: rx + Math.floor(w / 2), z: rz + Math.floor(d / 2) });
        }
        // Corridors between them, L-shaped, and a few extra so it loops.
        function corridor(a, b) {
            var wide = rand() < 0.3 ? 2 : 1, h = 0.7;
            var x0 = a.x, z0 = a.z, x1 = b.x, z1 = b.z, k;
            if (rand() < 0.5) {
                for (x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (k = 0; k < wide; k++) if (at(x, z0 + k)) open(x, z0 + k, h);
                for (z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) for (k = 0; k < wide; k++) if (at(x1 + k, z)) open(x1 + k, z, h);
            } else {
                for (z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) for (k = 0; k < wide; k++) if (at(x0 + k, z)) open(x0 + k, z, h);
                for (x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (k = 0; k < wide; k++) if (at(x, z1 + k)) open(x, z1 + k, h);
            }
        }
        for (i = 1; i < rooms.length; i++) corridor(rooms[i - 1], rooms[i]);
        for (i = 0; i < Math.min(1 + level, 6); i++) corridor(rooms[Math.floor(rand() * rooms.length)], rooms[Math.floor(rand() * rooms.length)]);
        // Pillars, on a grid, where there is room: the columns of the place.
        for (z = 2; z < n - 2; z++) for (x = 2; x < n - 2; x++) {
            if (x % 3 !== 1 || z % 3 !== 1 || rand() > 0.6) continue;
            var clear = true;
            for (j = -1; j <= 1 && clear; j++) for (i = -1; i <= 1; i++) if (at(x + i, z + j)) { clear = false; break; }
            if (clear) grid[z * n + x] = 1;
        }
        // Nooks: a few cells opened off the sides, for standing in.
        for (i = 0; i < n * n * 0.03; i++) {
            x = 1 + Math.floor(rand() * (n - 2)); z = 1 + Math.floor(rand() * (n - 2));
            if (at(x, z) && !(at(x - 1, z) && at(x + 1, z) && at(x, z - 1) && at(x, z + 1))) open(x, z, 0.65);
        }
        return finish(seed, level, kind, rand, n, grid, height, rooms[0]);
    }
    // One long corridor: a maze of one-wide halls on the odd cells, cut by a
    // walk that backs up when it is stuck, with a very few loops.
    function maze(rand, n, grid, height, open, at) {
        var stack = [[1, 1]], x, z, k;
        open(1, 1, 0.7);
        while (stack.length) {
            var c = stack[stack.length - 1], ways = [];
            [[2, 0], [-2, 0], [0, 2], [0, -2]].forEach(function (s) { var nx = c[0] + s[0], nz = c[1] + s[1]; if (nx > 0 && nz > 0 && nx < n - 1 && nz < n - 1 && at(nx, nz)) ways.push(s); });
            if (!ways.length) { stack.pop(); continue; }
            var w = ways[Math.floor(rand() * ways.length)];
            open(c[0] + w[0] / 2, c[1] + w[1] / 2, 0.7); open(c[0] + w[0], c[1] + w[1], 0.7);
            stack.push([c[0] + w[0], c[1] + w[1]]);
        }
        for (k = 0; k < n * 0.4; k++) {
            x = 2 + Math.floor(rand() * (n - 4)); z = 2 + Math.floor(rand() * (n - 4));
            if (at(x, z) && ((!at(x - 1, z) && !at(x + 1, z) && at(x, z - 1) && at(x, z + 1)) || (!at(x, z - 1) && !at(x, z + 1) && at(x - 1, z) && at(x + 1, z)))) open(x, z, 0.7);
        }
        return { x: 1, z: 1 };
    }
    function finish(seed, level, kind, rand, n, grid, height, start) {
        var i, x, z;
        function at(x, z) { return (x < 0 || z < 0 || x >= n || z >= n) ? 1 : grid[z * n + x]; }
        // Keep only what the start can reach; the rest was never there.
        grid[start.z * n + start.x] = 0;                 // a pillar may have grown there
        var dist = field(grid, n, start.x, start.z);
        var far = [], reach = [];
        for (i = 0; i < n * n; i++) {
            if (!grid[i] && dist[i] < 0) grid[i] = 1;
            if (dist[i] >= 0) reach.push(i);
        }
        var maxd = 0;
        reach.forEach(function (c) { if (dist[c] > maxd) maxd = dist[c]; });
        // Far from the start; on level 0, at least sixteen steps, past the fog, so the figure and a note come first.
        var least = Math.min(maxd, Math.max(maxd * 0.85, level === 0 ? 16 : 0));
        reach.forEach(function (c) { if (dist[c] >= least) far.push(c); });
        var ex = far[Math.floor(rand() * far.length)];
        var exit = { x: ex % n, z: Math.floor(ex / n) };
        // Notes on the walls, where someone stood.
        var notes = [], used = {}, want = Math.min(4 + level, 12), pool = notePool(level);
        for (i = 0; i < 400 && notes.length < want; i++) {
            var c = reach[Math.floor(rand() * reach.length)];
            x = c % n; z = Math.floor(c / n);
            if (dist[c] < 4 || used[c] || c === ex) continue;
            var faces = [];
            if (at(x, z - 1)) faces.push(0); if (at(x + 1, z)) faces.push(1); if (at(x, z + 1)) faces.push(2); if (at(x - 1, z)) faces.push(3);
            if (!faces.length) continue;
            used[c] = 1;
            notes.push({ x: x, z: z, face: faces[Math.floor(rand() * faces.length)], text: pool.splice(Math.floor(rand() * pool.length), 1)[0], seen: false });
        }
        if (level === 0 && notes.length) notes[notes.length - 1].text = CIPHER;      // the wall with the signs, every seed
        return { n: n, grid: grid, height: height, start: start, exit: exit, dist: dist, reach: reach, notes: notes, level: level, rand: rand, kind: kind, open: reach.length };
    }
    // Breadth-first distances over open cells, -1 where you cannot get.
    function field(grid, n, sx, sz) {
        var d = new Int32Array(n * n), q = [sz * n + sx], i;
        for (i = 0; i < d.length; i++) d[i] = -1;
        d[q[0]] = 0;
        for (i = 0; i < q.length; i++) {
            var c = q[i], x = c % n, z = (c - x) / n, v = d[c] + 1;
            if (x > 0 && !grid[c - 1] && d[c - 1] < 0) { d[c - 1] = v; q.push(c - 1); }
            if (x < n - 1 && !grid[c + 1] && d[c + 1] < 0) { d[c + 1] = v; q.push(c + 1); }
            if (z > 0 && !grid[c - n] && d[c - n] < 0) { d[c - n] = v; q.push(c - n); }
            if (z < n - 1 && !grid[c + n] && d[c + n] < 0) { d[c + n] = v; q.push(c + n); }
        }
        return d;
    }

    // ---- the state ---------------------------------------------------------
    var L = null;                 // the level
    var cam = { x: 0, z: 0, y: EYE, yaw: 0, pitch: 0, fx: 0, fz: 1, rx: 1, rz: 0 };
    var mode = "title";           // title, play, pause, found, drop, root
    var things = [];              // what walks here
    var keys = {};
    var msg = { text: "", at: 0, until: 0 };
    var clock = 0, levelClock = 0, modeClock = 0, flicker = 1, blackout = 0, lastFrame = 0, slow = 0;
    var playerField = null, fieldAt = -1;
    var sawExit = false, sawThing = false, stepClock = 0, near = 0, hue = 0;
    var breath = 1, winded = false, heard = 0, foundHere = 0;
    var W = 0, H = 0, DPR = 1, f = 0;

    function fogRadius() { return L.kind === "dark" ? 2.4 : Math.max(4.5, 11 - L.level * 0.6); }
    function color() {
        if (ELF) return "hsl(" + hue.toFixed(0) + ", 100%, 65%)";
        if (L.level < PALETTE.length) return PALETTE[L.level];
        return "hsl(" + ((L.level * 53 + 20) % 360) + ", 95%, 62%)";              // below the palette, a colour a level
    }
    // How many steps a cell is from the way down, for the draft, the hum and the note that says so.
    var exitField = null;
    function toExit(x, z) {
        if (!exitField) exitField = field(L.grid, L.n, L.exit.x, L.exit.z);
        return exitField[Math.floor(z) * L.n + Math.floor(x)];
    }
    function cellAt(x, z) {
        x = Math.floor(x); z = Math.floor(z);
        return (x < 0 || z < 0 || x >= L.n || z >= L.n) ? 1 : L.grid[z * L.n + x];
    }
    function heightAt(x, z) { return L.height[Math.floor(z) * L.n + Math.floor(x)]; }

    // Into a level: fresh (falsy again), back to its start after being found
    // (again true: the chalk, static and the level's clock carry on, so being
    // found costs time), or back up to it (again "up": fresh, but said so).
    function enter(level, again) {
        var fresh = again !== true;
        L = generate(saved.seed, level);
        cam.x = L.start.x + 0.5; cam.z = L.start.z + 0.5; cam.pitch = 0;
        cam.yaw = L.rand() * Math.PI * 2;
        things = [];
        var count = figureCount(level);
        for (var i = 0; i < count; i++) spawn(10 + i * 3, 18 + i * 3);
        sawExit = false; sawThing = false; sawGhost = false; fieldAt = -1; exitField = null;
        breath = 1; winded = false; heard = 0; circles = [];
        if (fresh) { chalk = CHALK; fuzz = 0; fuzzCool = 0; foundHere = 0; levelClock = 0; marks = []; moved = 0; }
        rec = []; recClock = 0;
        // A descent starts at the top of level 0 and is timed to wherever it gets: down by
        // the way down, up by being found, or back to where it was after a reload. Arriving
        // anywhere else (an address that jumps, #level=30) ends it.
        var D = saved.descent;
        if (level === 0 && !again) saved.descent = D = { seed: saved.seed, t: 0, found: 0, deepest: 0, at: 0 };
        else if (D) {
            var at = D.at == null ? D.deepest : D.at;
            if (D.seed !== saved.seed || (!again && level !== at && level !== at + 1)) saved.descent = D = null;
            else D.at = level;
        }
        if (!saved.descent && descentLink) descentLink.hidden = true;
        saved.level = level;
        if (level > saved.best) saved.best = level;
        save();
        haunt();
        var text = level < ARRIVALS.length ? ARRIVALS[level] : DEEPER[(level * 7 + saved.seed) % DEEPER.length].replace("%", level);
        if (L.kind && SPECIAL[L.kind]) text = SPECIAL[L.kind].replace("%", level);
        say(again === "up" ? "back up to level " + level + ". it is not where you left it." : again ? "the start again. it is somewhere else now. so is the way down, probably not." : text, 7);
        if (audio) audio.level(level);
    }
    function figureCount(level) { return kindOf(level) === "corridor" ? 3 : Math.min(1 + Math.floor(level / 2), level < 12 ? 5 : 5 + Math.floor((level - 12) / 6), 8); }
    function spawn(lo, hi, behind) {
        // Somewhere between lo and hi steps from the player, out of sight; behind,
        // further from the way down than you are, for one that has given up on you.
        var px = Math.floor(cam.x), pz = Math.floor(cam.z);
        var d = field(L.grid, L.n, px, pz), pick = [], i, mine = behind ? toExit(cam.x, cam.z) : 0;
        for (i = 0; i < d.length; i++) if (d[i] >= lo && d[i] <= hi && (!behind || toExit(i % L.n + 0.5, Math.floor(i / L.n) + 0.5) > mine)) pick.push(i);
        if (!pick.length && behind) for (i = 0; i < d.length; i++) if (d[i] >= lo && d[i] <= hi) pick.push(i);
        if (!pick.length) for (i = 0; i < d.length; i++) if (d[i] >= 6) pick.push(i);
        if (!pick.length) return false;
        var c, x, z, best = null;
        for (i = 0; i < 60; i++) {
            c = pick[Math.floor(Math.random() * pick.length)]; x = c % L.n + 0.5; z = Math.floor(c / L.n) + 0.5;
            if (visible(x, z)) continue;
            var far = Math.hypot(x - cam.x, z - cam.z) >= Math.min(7, fogRadius() * 0.7);
            if (far) { best = [x, z]; break; }
            if (!best) best = [x, z];
        }
        if (!best) return false;
        var sprinters = things.filter(function (t) { return t.sprint; }).length, want = L.level >= 4 ? 1 + Math.floor((L.level - 4) / 10) : 0;
        things.push({ x: best[0], z: best[1], tx: best[0], tz: best[1], seen: false, unseenFor: 0, wobble: Math.random() * 7, sprint: sprinters < want, wait: 0, stare: 0, flee: 0 });
        return true;
    }

    // ---- lines of sight ----------------------------------------------------
    function visible(x, z, reach) {
        var dx = x - cam.x, dz = z - cam.z, d = Math.hypot(dx, dz);
        if (d > (reach || fogRadius() + 1)) return false;
        var ang = Math.atan2(dx, dz) - cam.yaw;
        ang = Math.atan2(Math.sin(ang), Math.cos(ang));
        if (Math.abs(ang) > FOV / 2 + 0.08) return false;
        var steps = Math.ceil(d / 0.08);
        for (var i = 1; i < steps; i++) {
            var t = i / steps;
            if (cellAt(cam.x + dx * t, cam.z + dz * t)) return false;
        }
        return true;
    }

    // ---- the ones that walk ------------------------------------------------
    // Static: F. For four seconds every one of them is noise, standing where
    // it stood, and you can walk through it; then it is most of a minute
    // before the trick works again. It does not know what happened either.
    var FUZZ = 4, COOL = 45, fuzz = 0, fuzzCool = 0;
    var SPRINT = 3.8;    // from level 4, some of them: faster than a run in a straight line, and slow round a corner
    // Chalk: C. A circle on the floor round where you stand, which it will not
    // cross, for CHALK_TIME seconds; CHALK pieces a level. The grimoires' rule,
    // as a cooldown: draw it before it reaches you, and stay inside.
    // Drawn right in front of one, it backs off and goes elsewhere. A circle
    // that has worn off leaves a faint ring on the floor for the rest of the
    // level, which is a trail in the fog if you want one.
    var CHALK = 3, CHALK_TIME = 20, CHALK_R = 1.3, chalk = CHALK, circles = [], marks = [];
    // Stared at this long (watched, near enough that watching holds it), it looks away first, and goes.
    var STARE = 10;
    function useChalk() {
        if (mode !== "play") return;
        if (chalk <= 0) { say("no chalk left on this level.", 3); return; }
        circles.push({ x: cam.x, z: cam.z, r: CHALK_R, left: CHALK_TIME });
        chalk--;
        var shy = things.filter(function (t) { return Math.hypot(t.x - cam.x, t.z - cam.z) < CHALK_R + 1.2; });
        shy.forEach(function (t) { t.flee = 2; t.stare = 0; });
        say(shy.length ? "a circle, in chalk, at its feet. it backs away from it." : "a circle, in chalk. it will not cross it. twenty seconds; stay inside.", 4);
        if (audio) audio.chalk();
    }
    function inCircle(x, z) { for (var i = 0; i < circles.length; i++) if (Math.hypot(x - circles[i].x, z - circles[i].z) < circles[i].r) return true; return false; }
    function useStatic() {
        if (mode !== "play") return;
        if (fuzz > 0) return;
        if (fuzzCool > 0) { say("static is still coming back. " + Math.ceil(fuzzCool) + " seconds.", 3); return; }
        fuzz = FUZZ; fuzzCool = COOL;
        say("it is noise now. go through it. four seconds.", 4);
        if (audio) audio.fuzz();
    }
    function stalk(dt) {
        var px = Math.floor(cam.x), pz = Math.floor(cam.z), key = pz * L.n + px;
        if (key !== fieldAt) { playerField = field(L.grid, L.n, px, pz); fieldAt = key; }
        var freeze = Math.max(3, 9 - L.level * 0.6);
        var speed = Math.min(1.4 + L.level * 0.22, 3.0);
        var fuzzed = fuzz > 0;
        var c0 = Math.floor(cam.z) * L.n + Math.floor(cam.x);
        near = 99;
        things.slice().forEach(function (t) {
            var dx = cam.x - t.x, dz = cam.z - t.z, d = Math.hypot(dx, dz);
            if (d < near && !fuzzed) near = d;
            var seen = visible(t.x, t.z);
            if (seen) {
                if (!t.seen) { say(sawThing ? "closer." : "something is standing at the end of the hall. it was not there before.", 5); sawThing = true; }
                t.unseenFor = 0;
            } else t.unseenFor += dt;
            t.seen = seen;
            if (fuzzed) return;                        // noise does not walk, and does not find
            var c = Math.floor(t.z) * L.n + Math.floor(t.x);
            // Going: it walks away from you, up the field, finds no one, and is somewhere else after.
            if (t.flee > 0) {
                t.flee -= dt;
                if (t.flee <= 0) { if (spawn(10, 18, true)) things.splice(things.indexOf(t), 1); return; }
                if (Math.hypot(t.tx - t.x, t.tz - t.z) < 0.05) {
                    var fx = Math.floor(t.x), fz = Math.floor(t.z), far = playerField[c], gx = fx, gz = fz;
                    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (s) {
                        var v = fx + s[0] >= 0 && fz + s[1] >= 0 && fx + s[0] < L.n && fz + s[1] < L.n ? playerField[(fz + s[1]) * L.n + fx + s[0]] : -1;
                        if (v > far) { far = v; gx = fx + s[0]; gz = fz + s[1]; }
                    });
                    t.tx = gx + 0.5; t.tz = gz + 0.5;
                }
                var ex = t.tx - t.x, ez = t.tz - t.z, em = Math.hypot(ex, ez);
                if (em > 0) { var es = Math.min(em, speed * dt); t.x += ex / em * es; t.z += ez / em * es; }
                return;
            }
            // Watched, it does not move, and it is only a body: it can be edged past in a corridor, touching the wall.
            var frozen = seen && d < freeze;
            if (d < (frozen ? 0.22 : 0.45) && mode === "play") { found(); return; }
            if (frozen) {
                t.stare += dt;
                if (t.stare > STARE) { t.flee = 2; t.stare = 0; t.tx = t.x; t.tz = t.z; say("it looked away first. it is going.", 4); }
                return;
            }
            t.stare = Math.max(0, t.stare - dt * 0.5);
            var hears = heard > 0 && playerField[c] >= 0 && playerField[c] <= HEAR;
            if (hears) t.unseenFor = 0;
            // Far off, or forgotten: it is somewhere nearer, now.
            if (playerField[c] > 24 || (t.unseenFor > 25 && playerField[c] > 12)) {
                if (spawn(7, 12)) things.splice(things.indexOf(t), 1);
                return;
            }
            // Walk the distance field down toward the player.
            if (Math.hypot(t.tx - t.x, t.tz - t.z) < 0.05) {
                var x = Math.floor(t.x), z = Math.floor(t.z), best = playerField[c], bx = x, bz = z;
                [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (s) {
                    var nx = x + s[0], nz = z + s[1];
                    if (nx < 0 || nz < 0 || nx >= L.n || nz >= L.n) return;
                    var v = playerField[nz * L.n + nx];
                    if (v >= 0 && (v < best || (v === best && Math.random() < 0.3))) { best = v; bx = nx; bz = nz; }
                });
                // A sprinter is faster than a run down a straight hall and has to stop to turn a corner.
                var turned = t.dx != null && (bx - x !== t.dx || bz - z !== t.dz);
                if (t.sprint && turned) t.wait = 0.45;
                t.dx = bx - x; t.dz = bz - z;
                t.tx = bx + 0.5; t.tz = bz + 0.5;
            }
            if (t.wait > 0) { t.wait -= dt; return; }
            var mx = t.tx - t.x, mz = t.tz - t.z, m = Math.hypot(mx, mz);
            // One that heard you run comes faster, nearly as fast as a run, never faster; a sprinter is already faster.
            var pace = t.sprint ? SPRINT : hears ? Math.max(speed, Math.min(speed * 1.3, RUN - 0.25)) : speed;
            if (m > 0) {
                var step = Math.min(m, pace * dt), nx = t.x + mx / m * step, nz = t.z + mz / m * step;
                if (inCircle(nx, nz) && !inCircle(t.x, t.z)) { t.tx = t.x; t.tz = t.z; return; }   // it stands at the chalk
                t.x = nx; t.z = nz;
            }
        });
    }
    // Root: `. A session above the floor: every recording of it walking at
    // once, seen from above, and a seat behind any one pair of eyes. Without
    // the token from the dungeon under /dev it lasts twenty seconds.
    // Without the token it can be opened once a minute, and the map shows the
    // way down only once you have seen it yourself.
    var root = { view: 0, left: 0, cam: null, ROOT: 20, cool: 0, COOL: 60 };
    function su() {
        if (mode === "root") { exitRoot("root session closed."); return; }
        if (mode !== "play") return;
        if (!ELF && root.cool > 0) { say("root@backrooms:~# session refused. " + Math.ceil(root.cool) + " seconds. the token is in the dungeon, under /dev.", 4); return; }
        mode = "root"; modeClock = 0;
        root.view = 0; root.left = ELF ? Infinity : root.ROOT;
        root.cam = { x: cam.x, z: cam.z, yaw: cam.yaw, pitch: cam.pitch };
        if (document.exitPointerLock && locked) document.exitPointerLock();
        keys = {}; stick.x = stick.y = 0;
        say("root@backrooms:~# " + (ELF ? "token accepted. " : "no token: twenty seconds. ") + "every recording on this floor, at once. tab climbs into one. ` leaves.", 9);
        if (audio) audio.tick();
    }
    function exitRoot(text) {
        mode = "play"; modeClock = 0;
        if (!ELF) root.cool = root.COOL;
        cam.x = root.cam.x; cam.z = root.cam.z; cam.yaw = root.cam.yaw; cam.pitch = root.cam.pitch;
        say(text, 5);
        lock();
    }
    function rootTab() {
        if (mode !== "root") return;
        root.view = (root.view + 1) % (ghosts.length + 1);
        if (root.view) say("watching " + (ghosts[root.view - 1].mine ? "you, earlier" : ghosts[root.view - 1].by || "someone") + ". their last thirty seconds, from where they stood.", 5);
        else say("the floor, from above.", 3);
    }
    function rootMap() {
        var n = L.n, S = Math.min(W, H) * 0.86 / n, ox = (W - n * S) / 2, oy = (H - n * S) / 2 + 8, col = color();
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
        ctx.lineWidth = 1;
        for (var z = 0; z < n; z++) for (var x = 0; x < n; x++) {
            if (L.grid[z * n + x]) continue;
            ctx.strokeStyle = col; ctx.globalAlpha = 0.28;
            ctx.strokeRect(ox + x * S + 0.5, oy + z * S + 0.5, S - 1, S - 1);
        }
        var pulse = 0.5 + 0.5 * Math.sin(clock * 4);
        if (ELF || sawExit) {
            ctx.globalAlpha = 0.4 + 0.6 * pulse; ctx.strokeStyle = col; ctx.lineWidth = 2;
            ctx.strokeRect(ox + L.exit.x * S + 1, oy + L.exit.z * S + 1, S - 2, S - 2);
            ctx.font = Math.max(8, S * 0.5) + "px " + MONO; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = col;
            ctx.fillText("↓", ox + (L.exit.x + 0.5) * S, oy + (L.exit.z + 0.5) * S);
        }
        ctx.lineWidth = 1.5;
        things.forEach(function (t) {
            var px = ox + t.x * S, pz = oy + t.z * S;
            ctx.strokeStyle = "#ff2a2a"; ctx.globalAlpha = 0.9; ctx.beginPath();
            ctx.moveTo(px - 4, pz - 4); ctx.lineTo(px + 4, pz + 4); ctx.moveTo(px + 4, pz - 4); ctx.lineTo(px - 4, pz + 4); ctx.stroke();
        });
        ctx.font = "10px " + MONO;
        ghosts.forEach(function (g, i) {
            if (g.t < 0) return;
            var px = ox + g.x * S, pz = oy + g.z * S, c = g.mine ? "#8fe7ff" : "#ffffff";
            ctx.strokeStyle = c; ctx.globalAlpha = 0.35; ctx.beginPath();                    // the trail so far
            var k = Math.min(g.pts.length - 1, Math.max(0, Math.floor(g.t * g.hz)));
            for (var j = Math.max(0, k - 60); j <= k; j++) { var q = g.pts[j]; if (j === Math.max(0, k - 60)) ctx.moveTo(ox + q[0] * S, oy + q[1] * S); else ctx.lineTo(ox + q[0] * S, oy + q[1] * S); }
            ctx.stroke();
            ctx.globalAlpha = g.done ? 0.5 : 1; ctx.fillStyle = c;
            if (g.done) { ctx.beginPath(); ctx.moveTo(px - 3, pz - 3); ctx.lineTo(px + 3, pz + 3); ctx.moveTo(px + 3, pz - 3); ctx.lineTo(px - 3, pz + 3); ctx.stroke(); }
            else { ctx.beginPath(); ctx.arc(px, pz, 3, 0, Math.PI * 2); ctx.fill(); }
            ctx.textAlign = "left"; ctx.fillText((i + 1) + " " + (g.mine ? "you" : g.by || "someone"), px + 6, pz);
        });
        var me = ox + root.cam.x * S, mz = oy + root.cam.z * S, yaw = root.cam.yaw;
        ctx.strokeStyle = "#8fe7ff"; ctx.globalAlpha = 1; ctx.lineWidth = 1.5; ctx.beginPath();
        ctx.moveTo(me + Math.sin(yaw) * 7, mz + Math.cos(yaw) * 7); ctx.lineTo(me + Math.sin(yaw + 2.5) * 5, mz + Math.cos(yaw + 2.5) * 5); ctx.lineTo(me + Math.sin(yaw - 2.5) * 5, mz + Math.cos(yaw - 2.5) * 5); ctx.closePath(); ctx.stroke();
        ctx.font = "12px " + MONO; ctx.fillStyle = col; ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.globalAlpha = 0.9;
        var walking = ghosts.filter(function (g) { return g.t >= 0 && !g.done; }).length;
        ctx.fillText("root@backrooms:~# floor " + L.level + " of seed " + saved.seed + " · " + ghosts.length + " recording" + (ghosts.length === 1 ? "" : "s") + ", " + walking + " walking · " + things.length + " thing" + (things.length === 1 ? "" : "s") + (root.left < Infinity ? " · " + Math.ceil(root.left) + "s" : ""), 14, 12);
        ctx.textBaseline = "bottom";
        ctx.fillText(ghosts.length ? "tab: watch one of them. `: back down." : "no recordings on this floor yet. the next one found here will be the first. `: back down.", 14, H - 14);
        ctx.globalAlpha = 1;
    }
    // What everybody has met down here, counted without knowing who: the site's counter
    // (_includes/counter.html) is told of a finding and of a level gone down, by name and nothing
    // else, and the found screen says how many. A browser that asks not to be tracked has no counter.
    function tally(name, title) { if (window.siteTally) window.siteTally(name, title); }
    var everybody = null;
    window.addEventListener("load", function () {
        if (window.siteTotals) window.siteTotals(["backrooms-found", "backrooms-level"]).then(function (n) { everybody = n; });
    });
    function found() {
        mode = "found"; modeClock = 0;
        keepGhost();
        foundHere++;
        if (saved.descent) saved.descent.found++;
        saved.deaths++; save();
        tally("backrooms-found", "backrooms: found");
        if (audio) audio.found();
        say("", 0);
    }

    // ---- ghosts ------------------------------------------------------------
    // Whoever it finds leaves a ghost: their last thirty seconds, ten
    // positions a second, kept in this browser for this seed and level, and
    // sent in if they choose, as an issue titled "ghost:" that a workflow
    // compiles into ghosts.json on the sky-data branch (tools/ghosts.py). On
    // the same seed and level the ghosts walk that half minute again, and
    // again, and are found where they were found. They cannot see you. It
    // cannot see them.
    var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    var HZ = 10, KEEP = 30 * HZ, GKEY = "backrooms-ghosts", MOST = 8;
    // The generation of the levels a ghost was walked on. The levels were
    // regrown in November 2026 (a grid of 22 + 2·level, rooms stopped at a
    // third open), so a bk1 ghost walks through what are walls now: only bk2
    // is replayed, counted or offered, and tools/ghosts.py reads only bk2.
    var GEN = "bk2";
    function current(g) { return g && typeof g.path === "string" && g.path.indexOf(GEN + ":") === 0; }
    var rec = [], recClock = 0, ghosts = [], book = null, lastGhost = null, sawGhost = false;
    function enc(v) { v = Math.max(0, Math.min(4095, Math.round(v))); return B64.charAt(v >> 6) + B64.charAt(v & 63); }
    function dec(s, i) { return B64.indexOf(s.charAt(i)) * 64 + B64.indexOf(s.charAt(i + 1)); }
    // A ghost is one line: bk2:seed:level:hz: then six characters a sample,
    // x and z in 64ths of a cell and the yaw in 4096ths of a turn.
    function pack(samples, seed, level) {
        var s = GEN + ":" + seed + ":" + level + ":" + HZ + ":";
        for (var i = 0; i < samples.length; i += 3) {
            var yaw = samples[i + 2] % (Math.PI * 2);
            if (yaw < 0) yaw += Math.PI * 2;
            s += enc(samples[i] * 64) + enc(samples[i + 1] * 64) + enc(yaw / (Math.PI * 2) * 4095);
        }
        return s;
    }
    function unpack(path) {
        var m = /^bk2:(\d{1,7}):(\d{1,2}):(\d{1,2}):([A-Za-z0-9_-]{18,1800})$/.exec(path || "");
        if (!m || m[4].length % 6) return null;
        var pts = [], d = m[4];
        for (var i = 0; i < d.length; i += 6) pts.push([dec(d, i) / 64, dec(d, i + 2) / 64, dec(d, i + 4) / 4095 * Math.PI * 2]);
        return { seed: +m[1], level: +m[2], hz: +m[3] || HZ, pts: pts };
    }
    function record(dt) {
        recClock += dt;
        if (recClock < 1 / HZ) return;
        recClock -= 1 / HZ;
        rec.push(cam.x, cam.z, cam.yaw);
        if (rec.length > KEEP * 3) rec.splice(0, rec.length - KEEP * 3);
    }
    function localGhosts() {
        var g = [];
        try { g = JSON.parse(localStorage.getItem(GKEY)) || []; } catch (e) { g = []; }
        return Array.isArray(g) ? g : [];
    }
    function allGhosts() { return localGhosts().concat(book && book.ghosts || []).filter(current); }
    function ghostCount() {
        var seen = {}, n = 0;
        allGhosts().forEach(function (g) { if (g && g.seed === saved.seed && !seen[g.path]) { seen[g.path] = 1; n++; } });
        return n;
    }
    function keepGhost() {
        if (rec.length < 3 * HZ * 3) return;                   // under three seconds is not a ghost
        var ghost = { seed: saved.seed, level: L.level, when: new Date().toISOString().slice(0, 10), path: pack(rec, saved.seed, L.level), mine: true };
        var g = localGhosts();
        g.unshift(ghost);
        try { localStorage.setItem(GKEY, JSON.stringify(g.slice(0, 40))); } catch (e) { /* a visit's worth */ }
        offer(ghost);
    }
    function offer(ghost) {
        lastGhost = ghost;
        if (!ghostLink) return;
        var body = "seed: " + ghost.seed + "\nlevel: " + ghost.level + "\nfound: " + ghost.when + "\n\n```\n" + ghost.path + "\n```\n\nLeft from rickseufert.com/backrooms/#seed=" + ghost.seed + "&level=" + ghost.level + ": the last thirty seconds before it found me. Keep the code block as it is; a workflow reads open issues titled \"ghost:\" into the backrooms, where whoever walks this seed and level will meet it. Closing the issue lays it to rest.";
        ghostLink.href = "https://github.com/rseufert/rseufert.github.io/issues/new?title=" + encodeURIComponent("ghost: level " + ghost.level + " of seed " + ghost.seed) + "&body=" + encodeURIComponent(body);
        ghostLink.textContent = "leave your ghost (level " + ghost.level + ")";
        ghostLink.hidden = false;
    }
    // A descent, posted the way the golf card is: an issue titled "descent:"
    // with one line, bd1:SEED:LEVEL:SECONDS:FOUND, which the ghosts' workflow
    // reads into ghosts.json beside them (tools/ghosts.py); the best on this
    // seed are shown on the way in. An honour system, like the clubhouse.
    function offerDescent(D) {
        if (!descentLink || !D || D.deepest < 1) return;
        var secs = Math.round(D.t), line = "bd1:" + D.seed + ":" + D.deepest + ":" + secs + ":" + D.found;
        var body = "seed: " + D.seed + "\ndeepest: level " + D.deepest + "\ntime: " + clockText(secs) + "\nfound: " + D.found + "\n\n```\n" + line + "\n```\n\nFrom rickseufert.com/backrooms/#seed=" + D.seed + ", timed from the top of level 0. Keep the code block as it is; a workflow reads open issues titled \"descent:\" into the backrooms, where the deepest on each seed are shown on the way in. An honour system. Closing the issue takes it down.";
        descentLink.href = "https://github.com/rseufert/rseufert.github.io/issues/new?title=" + encodeURIComponent("descent: level " + D.deepest + " in " + clockText(secs) + " (seed " + D.seed + ")") + "&body=" + encodeURIComponent(body);
        descentLink.textContent = "post your descent (level " + D.deepest + ", " + clockText(secs) + ")";
        descentLink.hidden = false;
    }
    // The deepest descents posted on a seed, deepest first, then quickest.
    function descents(seed) {
        var list = (book && book.descents || []).filter(function (d) { return d && d.seed === seed && d.level >= 1 && d.level <= 60 && d.seconds >= 5 * d.level; });
        list.sort(function (a, b) { return b.level - a.level || a.seconds - b.seconds; });
        return list.slice(0, 3).map(function (d) { return (d.by || "someone") + " to level " + d.level + " in " + clockText(d.seconds); });
    }
    function haunt() {
        // The ghosts of this seed and level: yours first, then the ones sent in.
        ghosts = [];
        var seen = {};
        allGhosts().forEach(function (g) {
            if (!g || ghosts.length >= MOST || g.seed !== saved.seed || g.level !== L.level || seen[g.path]) return;
            var u = unpack(g.path);
            if (!u || u.seed !== g.seed || u.level !== g.level) return;
            seen[g.path] = 1;                                    // yours, once it is sent in, is one ghost
            ghosts.push({ pts: u.pts, hz: u.hz, t: -2 - ghosts.length * 1.5, rest: 0, by: g.by || null, mine: !!g.mine, seen: false, walked: 0, x: u.pts[0][0], z: u.pts[0][1], yaw: u.pts[0][2], done: false, lift: 0.22 + 0.07 * (ghosts.length % 4) });
        });
    }
    function walk(dt) {
        ghosts.forEach(function (g) {
            if (g.done) {
                g.rest += dt;
                if (g.rest > 20) { g.done = false; g.t = -1; g.rest = 0; g.x = g.pts[0][0]; g.z = g.pts[0][1]; }
                return;
            }
            g.t += dt;
            if (g.t < 0) return;
            var k = g.t * g.hz, n = g.pts.length - 1;
            if (k >= n) {
                g.done = true; g.x = g.pts[n][0]; g.z = g.pts[n][1];
                if (audio && g.seen && visible(g.x, g.z)) audio.tick();
                return;
            }
            var i = Math.floor(k), fr = k - i, a = g.pts[i], b = g.pts[i + 1];
            var x = a[0] + (b[0] - a[0]) * fr, z = a[1] + (b[1] - a[1]) * fr;
            g.walked += Math.hypot(x - g.x, z - g.z); g.x = x; g.z = z;
            var dy = Math.atan2(Math.sin(b[2] - a[2]), Math.cos(b[2] - a[2]));
            g.yaw = a[2] + dy * fr;
            if (!g.seen && visible(g.x, g.z) && Math.hypot(g.x - cam.x, g.z - cam.z) < fogRadius() * 0.8) {
                g.seen = true;
                if (!sawGhost) { sawGhost = true; say(g.mine ? "that is you. that was you. it is still walking." : "someone was here before you. they are still here, a little.", 6); }
                if (audio) audio.tick();
            }
        });
    }

    // ---- moving ------------------------------------------------------------
    var stick = { x: 0, y: 0 };       // the touch joystick, -1..1
    function move(dt) {
        var fwd = 0, side = 0, turn = 0;
        if (keys.KeyW || keys.ArrowUp) fwd += 1;
        if (keys.KeyS || keys.ArrowDown) fwd -= 1;
        if (keys.KeyA) side -= 1;
        if (keys.KeyD) side += 1;
        if (keys.ArrowLeft) turn -= 1;
        if (keys.ArrowRight) turn += 1;
        if (keys.KeyQ) side -= 1;
        if (keys.KeyE) side += 1;
        fwd += -stick.y; side += stick.x;
        var want = keys.ShiftLeft || keys.ShiftRight || Math.hypot(stick.x, stick.y) > 0.9;
        cam.yaw += turn * 2.2 * dt;
        var m = Math.hypot(fwd, side);
        if (m > 1) { fwd /= m; side /= m; }
        var run = want && !winded && m > 0.1;
        if (run) {
            breath -= dt / BREATH; heard = HEARD;
            if (breath <= 0) { breath = 0; winded = true; say("out of breath. walk.", 3); }
        } else {
            breath = Math.min(1, breath + dt / (m > 0.1 ? RECOVER : RECOVER * 0.6));
            if (winded && breath >= 0.5) winded = false;
        }
        if (heard > 0) heard -= dt;
        var v = (run ? RUN : winded ? WINDED : WALK) * dt;
        var dx = (cam.fx * fwd + cam.rx * side) * v, dz = (cam.fz * fwd + cam.rz * side) * v;
        if (!blocked(cam.x + dx, cam.z)) cam.x += dx;
        if (!blocked(cam.x, cam.z + dz)) cam.z += dz;
        if (m > 0.1) {
            stepClock += dt * (run ? 1.7 : 1);
            if (stepClock > 0.5) { stepClock = 0; if (audio) audio.step(run); }
        }
        cam.y = EYE + (m > 0.1 ? Math.sin(clock * (run ? 14 : 9)) * 0.012 : 0);
        if (Math.floor(cam.x) === L.exit.x && Math.floor(cam.z) === L.exit.z) drop();
    }
    function blocked(x, z) {
        return cellAt(x - RADIUS, z - RADIUS) || cellAt(x + RADIUS, z - RADIUS) || cellAt(x - RADIUS, z + RADIUS) || cellAt(x + RADIUS, z + RADIUS);
    }
    function drop() {
        mode = "drop"; modeClock = 0;
        // The level's time, and the descent's.
        var k = saved.seed + ":" + L.level, best = saved.times[k];
        dropNote = best == null || levelClock < best ? (best == null ? "" : "your best here, by " + clockText(best - levelClock) + ".") : "your best here is " + clockText(best) + ".";
        if (best == null || levelClock < best) saved.times[k] = Math.round(levelClock * 10) / 10;
        var ks = Object.keys(saved.times); if (ks.length > 300) delete saved.times[ks[0]];
        var D = saved.descent;
        if (D && D.seed === saved.seed) { D.deepest = Math.max(D.deepest, L.level + 1); offerDescent(D); }
        tally("backrooms-level", "backrooms: a level down");
        save();
        if (audio) audio.drop();
    }
    function clockText(t) { var s = Math.max(0, Math.floor(t)), m = Math.floor(s / 60); return m + ":" + (s % 60 < 10 ? "0" : "") + s % 60; }

    // ---- drawing -----------------------------------------------------------
    function resize() {
        DPR = Math.min(devicePixelRatio || 1, 2);
        W = stage.clientWidth; H = stage.clientHeight;
        canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
        f = Math.max((W / 2) / Math.tan(FOV / 2), (H / 2) / Math.tan(35 * Math.PI / 180));   // portrait: narrower, not taller
    }
    function toCam(x, y, z, out) {
        var dx = x - cam.x, dz = z - cam.z;
        out.x = dx * cam.rx + dz * cam.rz; out.y = y - cam.y; out.z = dx * cam.fx + dz * cam.fz;
        return out;
    }
    function clipNear(pts) {
        var out = [];
        for (var i = 0; i < pts.length; i++) {
            var a = pts[i], b = pts[(i + 1) % pts.length], ain = a.z >= NEAR, bin = b.z >= NEAR;
            if (ain) out.push(a);
            if (ain !== bin) {
                var t = (NEAR - a.z) / (b.z - a.z);
                out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: NEAR });
            }
        }
        return out;
    }
    function fade(d) {
        var a = 1 - d / fogRadius();
        if (a <= 0) return 0;
        if (a > 1) a = 1;
        return a * a * (3 - 2 * a);
    }
    var quads = [];
    function quad(kind, d, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz) {
        quads.push({ kind: kind, d: d, p: [[ax, ay, az], [bx, by, bz], [cx, cy, cz], [dx, dy, dz]] });
    }
    function gather() {
        quads.length = 0;
        var R = Math.ceil(fogRadius()), px = Math.floor(cam.x), pz = Math.floor(cam.z), n = L.n;
        var tmp = { x: 0, y: 0, z: 0 };
        for (var z = Math.max(0, pz - R); z <= Math.min(n - 1, pz + R); z++) {
            for (var x = Math.max(0, px - R); x <= Math.min(n - 1, px + R); x++) {
                var c = z * n + x;
                if (L.grid[c] || (x === L.exit.x && z === L.exit.z && L.kind === "dark")) continue;
                var cx = x + 0.5, cz = z + 0.5;
                toCam(cx, 0, cz, tmp);
                if (tmp.z < -1.2) continue;                       // behind you
                var h = L.height[c];
                var dd = Math.hypot(cx - cam.x, cz - cam.z);
                if (dd > fogRadius() + 0.7) continue;
                var isExit = (x === L.exit.x && z === L.exit.z);
                quad(isExit ? "exit" : "floor", Math.hypot(dd, cam.y), x, 0, z, x + 1, 0, z, x + 1, 0, z + 1, x, 0, z + 1);
                quad("ceil", Math.hypot(dd, h - cam.y), x, h, z, x + 1, h, z, x + 1, h, z + 1, x, h, z + 1);
                // Walls face the open cell; a step between ceilings gets a lintel.
                wall(x, z, h, x, z - 1, x, 0, z, x + 1, 0, z, x + 1, h, z, x, h, z);         // north
                wall(x, z, h, x + 1, z, x + 1, 0, z, x + 1, 0, z + 1, x + 1, h, z + 1, x + 1, h, z); // east
                wall(x, z, h, x, z + 1, x + 1, 0, z + 1, x, 0, z + 1, x, h, z + 1, x + 1, h, z + 1); // south
                wall(x, z, h, x - 1, z, x, 0, z + 1, x, 0, z, x, h, z, x, h, z + 1);         // west
            }
        }
        if (L.kind === "dark" && visible(L.exit.x + 0.5, L.exit.z + 0.5, 30)) {
            var ex = L.exit.x, ez = L.exit.z;
            quad("exit", Math.hypot(ex + 0.5 - cam.x, ez + 0.5 - cam.z, cam.y), ex, 0, ez, ex + 1, 0, ez, ex + 1, 0, ez + 1, ex, 0, ez + 1);
        }
        quads.sort(function (a, b) { return b.d - a.d; });
    }
    function wall(x, z, h, nx, nz, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz) {
        var solid = cellAt(nx + 0.5, nz + 0.5);
        var lo = 0;
        if (!solid) {
            var hn = heightAt(nx + 0.5, nz + 0.5);
            if (hn >= h - 0.01) return;
            lo = hn;                                             // only the lintel
        }
        var mx = (ax + bx) / 2, mz = (az + bz) / 2, my = (lo + h) / 2;
        var d = Math.hypot(mx - cam.x, mz - cam.z, my - cam.y);
        quad(solid ? "wall" : "lintel", d, ax, lo, az, bx, lo, bz, cx, cy, cz, dx, dy, dz);
    }
    function render() {
        var col = color();
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        ctx.fillStyle = "#000";
        ctx.fillRect(0, 0, W, H);
        if (mode === "title") return;
        var horizon = H / 2 + cam.pitch * f;
        var glow = !slow;
        var tmp = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];
        var bright = flicker * (blackout > 0 ? 0.08 : 1);
        ctx.lineJoin = "round";
        for (var i = 0; i < quads.length; i++) {
            var q = quads[i], a = fade(q.d) * bright;
            if (q.kind === "exit" && L.kind === "dark") a = Math.max(a, 0.85 * flicker);    // the one light left on
            if (a <= 0.01) continue;
            for (var k = 0; k < 4; k++) toCam(q.p[k][0], q.p[k][1], q.p[k][2], tmp[k]);
            if (tmp[0].z < NEAR && tmp[1].z < NEAR && tmp[2].z < NEAR && tmp[3].z < NEAR) continue;
            var pts = clipNear(tmp);
            if (pts.length < 3) continue;
            ctx.beginPath();
            var left = Infinity, right = -Infinity;
            for (k = 0; k < pts.length; k++) {
                var sx = W / 2 + f * pts[k].x / pts[k].z, sy = horizon - f * pts[k].y / pts[k].z;
                if (sx < left) left = sx; if (sx > right) right = sx;
                if (k) ctx.lineTo(sx, sy); else ctx.moveTo(sx, sy);
            }
            if (right < 0 || left > W) continue;
            ctx.closePath();
            ctx.fillStyle = "#000";
            ctx.fill();
            ctx.strokeStyle = col;
            if (q.kind === "exit") {
                var pulse = 0.5 + 0.5 * Math.sin(clock * 4);
                ctx.globalAlpha = a; ctx.lineWidth = 2; ctx.stroke();
                exitBox(q, horizon, a * (0.4 + 0.6 * pulse), col);
                continue;
            }
            if (q.kind === "ceil" || q.kind === "floor") a *= 0.55;
            if (glow) { ctx.globalAlpha = a * 0.22; ctx.lineWidth = 3.2; ctx.stroke(); }
            ctx.globalAlpha = a; ctx.lineWidth = 0.7 + 0.9 * a; ctx.stroke();
        }
        ctx.globalAlpha = 1;
        notes(horizon, col, bright);
        chalkMarks(horizon, bright);
        draft(horizon, col, bright);
        figures(horizon, bright, glow);
        apparitions(horizon, bright);
        hud(col);
        if (near < 3 && !REDUCED && mode === "play") glitch((3 - near) / 3);
        if (fuzz > 0 && !REDUCED) glitch(0.35);
        if (mode === "found") foundScreen();
        if (mode === "drop") dropScreen();
        ctx.globalAlpha = 1;
    }
    // The way down: a hatched pit with a column of light above it.
    function exitBox(q, horizon, a, col) {
        var x = q.p[0][0], z = q.p[0][2], h = heightAt(x + 0.5, z + 0.5), k;
        ctx.globalAlpha = a; ctx.lineWidth = 1;
        for (k = 1; k <= 3; k++) {
            var in_ = k * 0.12;
            poly([[x + in_, 0, z + in_], [x + 1 - in_, 0, z + in_], [x + 1 - in_, 0, z + 1 - in_], [x + in_, 0, z + 1 - in_]], horizon, true);
        }
        ctx.globalAlpha = a * 0.35;
        [[x, z], [x + 1, z], [x + 1, z + 1], [x, z + 1]].forEach(function (c) { segment(c[0], 0, c[1], c[0], h, c[1], horizon); });
        ctx.globalAlpha = a;
        label("NOCLIP", x + 0.5, h * 0.55, z + 0.5, horizon, col, 0.09);
    }
    function poly(p, horizon, close) {
        var pts = [], i;
        for (i = 0; i < p.length; i++) pts.push(toCam(p[i][0], p[i][1], p[i][2], { x: 0, y: 0, z: 0 }));
        pts = clipNear(pts);
        if (pts.length < 2) return;
        ctx.beginPath();
        for (i = 0; i < pts.length; i++) {
            var sx = W / 2 + f * pts[i].x / pts[i].z, sy = horizon - f * pts[i].y / pts[i].z;
            if (i) ctx.lineTo(sx, sy); else ctx.moveTo(sx, sy);
        }
        if (close) ctx.closePath();
        ctx.stroke();
    }
    function segment(ax, ay, az, bx, by, bz, horizon) {
        var a = toCam(ax, ay, az, { x: 0, y: 0, z: 0 }), b = toCam(bx, by, bz, { x: 0, y: 0, z: 0 });
        if (a.z < NEAR && b.z < NEAR) return;
        if (a.z < NEAR || b.z < NEAR) {
            var t = (NEAR - a.z) / (b.z - a.z), m = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: NEAR };
            if (a.z < NEAR) a = m; else b = m;
        }
        ctx.beginPath();
        ctx.moveTo(W / 2 + f * a.x / a.z, horizon - f * a.y / a.z);
        ctx.lineTo(W / 2 + f * b.x / b.z, horizon - f * b.y / b.z);
        ctx.stroke();
    }
    function label(text, x, y, z, horizon, col, size) {
        var p = toCam(x, y, z, { x: 0, y: 0, z: 0 });
        if (p.z < NEAR) return;
        var px = f * size / p.z;
        if (px < 5) return;
        ctx.font = Math.min(px, 48) + "px " + MONO;
        ctx.fillStyle = col;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(text, W / 2 + f * p.x / p.z, horizon - f * p.y / p.z);
    }
    // Notes on the walls, read when you are near enough.
    function notes(horizon, col, bright) {
        var dirs = [[0.5, 0.03], [0.97, 0.5], [0.5, 0.97], [0.03, 0.5]];
        L.notes.forEach(function (nt) {
            var x = nt.x + dirs[nt.face][0], z = nt.z + dirs[nt.face][1];
            var d = Math.hypot(x - cam.x, z - cam.z);
            if (d > fogRadius() * 0.7 || !visible(x, z)) return;
            var a = fade(d) * bright;
            if (d < 2.2 && !nt.seen) { nt.seen = true; if (audio) audio.tick(); }
            ctx.globalAlpha = a;
            var said = /from the way down/.test(nt.text) ? "this wall is " + toExit(nt.x + 0.5, nt.z + 0.5) + " steps from the way down" : nt.text;
            label(said, x, 0.5, z, horizon, d < 2.2 ? "#fff" : col, 0.06);
        });
        ctx.globalAlpha = 1;
    }
    // A draft along the floor, toward the way down: a few motes near your
    // feet, each drifting from its cell to the neighbour one step nearer.
    var motes = [];
    function drift(dt) {
        while (motes.length < 12) {
            var a = Math.random() * Math.PI * 2, r = 0.6 + Math.random() * 2.6, x = cam.x + Math.sin(a) * r, z = cam.z + Math.cos(a) * r;
            if (cellAt(x, z)) { motes.push({ dead: true }); continue; }
            motes.push({ x: x, z: z, life: 1.5 + Math.random() * 1.5, age: 0 });
        }
        motes = motes.filter(function (m) { return !m.dead; });
        motes.forEach(function (m) {
            m.age += dt;
            var here = toExit(m.x, m.z), cx = Math.floor(m.x), cz = Math.floor(m.z), bx = cx, bz = cz, best = here;
            [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (s) { var v = cellAt(cx + s[0] + 0.5, cz + s[1] + 0.5) ? -1 : toExit(cx + s[0] + 0.5, cz + s[1] + 0.5); if (v >= 0 && v < best) { best = v; bx = cx + s[0]; bz = cz + s[1]; } });
            var tx = bx + 0.5 - m.x, tz = bz + 0.5 - m.z, l = Math.hypot(tx, tz) || 1;
            m.px = m.x; m.pz = m.z;
            m.x += tx / l * 0.7 * dt; m.z += tz / l * 0.7 * dt;
        });
        motes = motes.filter(function (m) { return m.age < m.life && Math.hypot(m.x - cam.x, m.z - cam.z) < 4; });
    }
    function draft(horizon, col, bright) {
        ctx.strokeStyle = col; ctx.lineWidth = 1;
        motes.forEach(function (m) {
            if (m.px == null) return;
            var k = Math.sin(Math.PI * m.age / m.life);
            ctx.globalAlpha = 0.35 * k * bright;
            var dx = m.x - m.px, dz = m.z - m.pz, l = Math.hypot(dx, dz) || 1;
            segment(m.x - dx / l * 0.12, 0.015, m.z - dz / l * 0.12, m.x, 0.015, m.z, horizon);
        });
        ctx.globalAlpha = 1;
    }
    // Where the chalk was: a faint ring, for the rest of the level.
    function chalkMarks(horizon, bright) {
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1;
        marks.forEach(function (c) {
            var d = Math.hypot(c.x - cam.x, c.z - cam.z);
            if (d > fogRadius() + c.r) return;
            var ring = [];
            for (var k = 0; k < 24; k++) { var a = k / 24 * Math.PI * 2; ring.push([c.x + Math.cos(a) * c.r, 0.02, c.z + Math.sin(a) * c.r]); }
            ctx.globalAlpha = 0.22 * Math.max(0.3, fade(d)) * bright;
            poly(ring, horizon, true);
        });
        ctx.globalAlpha = 1;
    }
    // The figures: tall, thin, stooped under the ceiling, drawn as a few
    // lines facing you, with static where a face would be.
    function figures(horizon, bright, glow) {   // glow: render's, off when frames are slow
        // the chalk, on the floor, fading as it wears off
        circles.forEach(function (c) {
            var ring = [], n = 36;
            for (var k = 0; k < n; k++) { var a = k / n * Math.PI * 2; ring.push([c.x + Math.cos(a) * c.r, 0.02, c.z + Math.sin(a) * c.r]); }
            ctx.save(); ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.globalAlpha = Math.min(1, c.left / 4) * 0.9; ctx.shadowColor = "#ffffff"; ctx.shadowBlur = glow ? 6 : 0;
            poly(ring, horizon, true);
            ctx.restore();
        });
        things.forEach(function (t) {
            var d = Math.hypot(t.x - cam.x, t.z - cam.z);
            if (d > fogRadius() || !visible(t.x, t.z)) return;
            var a = Math.min(1, fade(d) * 1.6) * bright;
            if (!REDUCED && d > 3 && Math.random() < 0.12) return;           // it flickers, far off
            var h = Math.min(heightAt(t.x, t.z) - 0.04, 0.95), rx = cam.rx, rz = cam.rz;
            if (fuzz > 0) {                                                      // only noise, where it stood
                ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1;
                for (var k = 0; k < 34; k++) {
                    var u = (Math.random() - 0.5) * 0.34, v = Math.random() * h, w = 0.04 + Math.random() * 0.2;
                    ctx.globalAlpha = a * (0.4 + Math.random() * 0.6);
                    segment(t.x + rx * u, v, t.z + rz * u, t.x + rx * (u + w), v, t.z + rz * (u + w), horizon);
                }
                return;
            }
            var j = REDUCED ? 0 : 0.004 * (1 + 3 / (d + 0.5));
            function P(u, v) { return [t.x + rx * u + (Math.random() - 0.5) * j, v, t.z + rz * u + (Math.random() - 0.5) * j]; }
            var wob = Math.sin(clock * 1.3 + t.wobble) * 0.02;
            var lines = [
                [P(0, 0.12), P(0, h * 0.78)],                                   // spine
                [P(0, h * 0.78), P(0.06 + wob, h * 0.92)], [P(0.06 + wob, h * 0.92), P(0.1 + wob, h * 0.84)], [P(0.1 + wob, h * 0.84), P(0.03, h * 0.8)], // the head, stooped
                [P(0, h * 0.7), P(0.11, h * 0.25)], [P(0, h * 0.7), P(-0.11, h * 0.25)],  // arms, long
                [P(0, 0.12), P(0.05, 0)], [P(0, 0.12), P(-0.05, 0)]            // legs
            ];
            ctx.strokeStyle = d < 2 ? "#ff2a2a" : "#ffffff";
            ctx.lineWidth = 1.2;
            ctx.globalAlpha = a * 0.3; ctx.lineWidth = 3.5;
            lines.forEach(function (s) { segment(s[0][0], s[0][1], s[0][2], s[1][0], s[1][1], s[1][2], horizon); });
            ctx.globalAlpha = a; ctx.lineWidth = 1.2;
            lines.forEach(function (s) { segment(s[0][0], s[0][1], s[0][2], s[1][0], s[1][1], s[1][2], horizon); });
            if (!REDUCED) for (var k = 0; k < 5; k++) {                         // static where the face is
                var u = (Math.random() - 0.5) * 0.08, v = h * 0.84 + (Math.random() - 0.5) * 0.08;
                segment(t.x + rx * u + 0.05, v, t.z + rz * u + 0.05, t.x + rx * (u + 0.03) + 0.05, v, t.z + rz * (u + 0.03) + 0.05, horizon);
            }
        });
        ctx.globalAlpha = 1;
    }
    // The ghosts: a person in a few lines, see-through, pale blue, walking
    // its last half minute with the legs it had; where it ends, a cross on
    // the floor and who it was.
    function apparitions(horizon, bright) {
        if (mode === "root" && root.view && root.cam) {                        // you, where you were standing
            var d0 = Math.hypot(root.cam.x - cam.x, root.cam.z - cam.z);
            if (d0 < fogRadius() && visible(root.cam.x, root.cam.z)) {
                ctx.strokeStyle = "#8fe7ff"; ctx.globalAlpha = fade(d0) * bright; ctx.lineWidth = 1.2;
                segment(root.cam.x, 0, root.cam.z, root.cam.x, 0.5, root.cam.z, horizon);
                segment(root.cam.x - 0.12, 0.5, root.cam.z, root.cam.x + 0.12, 0.5, root.cam.z, horizon);
                label("YOU", root.cam.x, 0.7, root.cam.z, horizon, "#8fe7ff", 0.05);
            }
        }
        ghosts.forEach(function (g, gi) {
            if (g.t < 0) return;
            if (mode === "root" && root.view === gi + 1) return;
            var d = Math.hypot(g.x - cam.x, g.z - cam.z);
            if (d > fogRadius() || !visible(g.x, g.z)) return;
            var a = fade(d) * bright * 0.75;
            ctx.strokeStyle = "#8fe7ff";
            if (g.done) {
                ctx.lineWidth = 1.5; ctx.globalAlpha = a * (0.7 + 0.3 * Math.sin(clock * 2 + g.walked));
                segment(g.x - 0.22, 0.004, g.z - 0.22, g.x + 0.22, 0.004, g.z + 0.22, horizon);
                segment(g.x - 0.22, 0.004, g.z + 0.22, g.x + 0.22, 0.004, g.z - 0.22, horizon);
                ctx.globalAlpha = a * 0.9;
                label(g.mine ? "you were found here" : "found here" + (g.by ? " · " + g.by : ""), g.x, g.lift, g.z, horizon, "#8fe7ff", 0.045);
                return;
            }
            if (!REDUCED) a *= 0.7 + 0.3 * Math.random();        // it is not quite there
            var rx = cam.rx, rz = cam.rz, h = 0.62, swing = Math.sin(g.walked * 7) * 0.07;
            function P(u, v) { return [g.x + rx * u, v, g.z + rz * u]; }
            var lines = [
                [P(0, 0.16), P(0, h * 0.8)],                                                                   // body
                [P(-0.045, h * 0.8), P(0.045, h * 0.8)], [P(0.045, h * 0.8), P(0.045, h)], [P(0.045, h), P(-0.045, h)], [P(-0.045, h), P(-0.045, h * 0.8)], // head
                [P(0, h * 0.72), P(0.09, h * 0.45 + swing)], [P(0, h * 0.72), P(-0.09, h * 0.45 - swing)],   // arms
                [P(0, 0.16), P(0.06 + swing, 0)], [P(0, 0.16), P(-0.06 - swing, 0)]                            // legs
            ];
            ctx.globalAlpha = a * 0.25; ctx.lineWidth = 3;
            lines.forEach(function (s) { segment(s[0][0], s[0][1], s[0][2], s[1][0], s[1][1], s[1][2], horizon); });
            ctx.globalAlpha = a; ctx.lineWidth = 1;
            lines.forEach(function (s) { segment(s[0][0], s[0][1], s[0][2], s[1][0], s[1][1], s[1][2], horizon); });
        });
        ctx.globalAlpha = 1;
    }
    function hud(col) {
        ctx.font = "12px " + MONO; ctx.fillStyle = col; ctx.textBaseline = "top";
        ctx.globalAlpha = 0.85;
        ctx.textAlign = "left";
        ctx.fillText("LEVEL " + L.level, 14, 12);
        if (mode === "play") {
            ctx.globalAlpha = chalk ? 0.85 : 0.4; ctx.fillText("chalk \u00b7 " + chalk + (TOUCH || !chalk ? "" : " \u00b7 C"), 14, 28); ctx.globalAlpha = 0.85;
            if (breath < 1) {                                                  // breath, while it is not full
                ctx.globalAlpha = 0.7; ctx.strokeStyle = winded ? "#ff2a2a" : col; ctx.lineWidth = 1;
                ctx.strokeRect(14.5, 46.5, 60, 4); ctx.fillStyle = winded ? "#ff2a2a" : col; ctx.fillRect(15, 47, 59 * breath, 3);
                ctx.fillStyle = col; ctx.globalAlpha = 0.85;
            }
        }
        ctx.textAlign = "right";
        var s = Math.floor(levelClock), m = Math.floor(s / 60);
        ctx.fillText((m < 10 ? "0" : "") + m + ":" + (s % 60 < 10 ? "0" : "") + s % 60, W - 14, 12);
        var best = saved.times[saved.seed + ":" + L.level], D = saved.descent;
        ctx.globalAlpha = 0.55;
        if (best != null) ctx.fillText("best " + clockText(best), W - 14, 28);
        if (D && D.seed === saved.seed) ctx.fillText("descent " + clockText(D.t), W - 14, best != null ? 44 : 28);
        ctx.globalAlpha = 0.85;
        if (mode === "play") {
            ctx.textBaseline = "bottom"; ctx.globalAlpha = fuzz > 0 ? 0.5 + 0.5 * Math.random() : 0.85;
            ctx.fillStyle = fuzz > 0 ? "#fff" : fuzzCool > 0 ? "#8d8d98" : col;
            ctx.fillText(fuzz > 0 ? "STATIC " + fuzz.toFixed(1) : fuzzCool > 0 ? "static · " + Math.ceil(fuzzCool) + "s" : "static · " + (TOUCH ? "ready" : "F"), W - 14, H - 14);
            ctx.globalAlpha = 0.85; ctx.fillStyle = col;
        }
        if (mode === "root" && root.view) {
            var g = ghosts[root.view - 1], at = Math.max(0, Math.min(g.pts.length / g.hz, g.t));
            ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillStyle = "#8fe7ff";
            ctx.fillText("root@backrooms:~# watching " + (g.mine ? "you, earlier" : g.by || "someone") + " · " + at.toFixed(0) + "/" + (g.pts.length / g.hz).toFixed(0) + "s" + (g.done ? " · found here" : g.t < 0 ? " · starting" : "") + (root.left < Infinity ? " · " + Math.ceil(root.left) + "s left" : ""), 14, 30);
        }
        if (msg.text && clock < msg.until) {
            var shown = Math.min(msg.text.length, Math.floor((clock - msg.at) * 32));
            ctx.textAlign = "left"; ctx.textBaseline = "bottom";
            ctx.font = (W < 500 ? 12 : 14) + "px " + MONO;
            wrap(msg.text.slice(0, shown) + (shown < msg.text.length ? "_" : ""), 14, H - 14, W - 28);
        }
        ctx.globalAlpha = 1;
    }
    function wrap(text, x, bottom, width) {
        var words = text.split(" "), lines = [], cur = "";
        words.forEach(function (w) {
            var t = cur ? cur + " " + w : w;
            if (ctx.measureText(t).width > width && cur) { lines.push(cur); cur = w; } else cur = t;
        });
        lines.push(cur);
        lines.reverse().forEach(function (l, i) { ctx.fillText(l, x, bottom - i * 18); });
    }
    function glitch(k) {
        if (!canvas.width || !canvas.height) return;                       // not laid out yet
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        var w = canvas.width, h = canvas.height, slices = Math.ceil(k * 6);
        for (var i = 0; i < slices; i++) {
            var y = Math.floor(Math.random() * h), sh = 4 + Math.floor(Math.random() * 30 * k), dx = Math.round((Math.random() - 0.5) * 40 * k * DPR);
            ctx.drawImage(canvas, 0, y, w, sh, dx, y, w, sh);
        }
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    function foundScreen() {
        var t = modeClock;
        if (!REDUCED) glitch(Math.min(1, t * 2));
        ctx.globalAlpha = Math.min(1, t * 3) * (0.6 + 0.4 * Math.random());
        ctx.fillStyle = "#ff2a2a"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = "bold " + Math.min(72, W / 7) + "px " + MONO;
        ctx.fillText("FOUND", W / 2, H / 2);
        ctx.font = "13px " + MONO; ctx.fillStyle = "#fff";
        ctx.fillText(foundHere >= UP && L.level > 0 ? "three times on this level. it takes you back up one." : "it puts you back at the start. it does not put you back the same.", W / 2, H / 2 + 50);
        if (lastGhost && lastGhost.level === L.level && t > 0.8) ctx.fillText("your last thirty seconds stay here, walking.", W / 2, H / 2 + 72);
        if (everybody && everybody["backrooms-found"] && t > 1.4) {
            var f = everybody["backrooms-found"], d = everybody["backrooms-level"];
            ctx.fillStyle = "rgba(255,255,255,0.6)";
            ctx.fillText("it has found " + f.toLocaleString("en-US") + (f === 1 ? " person" : " people") + " so far" + (d ? ", " + d.toLocaleString("en-US") + (d === 1 ? " level" : " levels") + " down between them." : "."), W / 2, H / 2 + 94);
        }
        ctx.globalAlpha = 1;
    }
    function dropScreen() {
        var t = modeClock;
        ctx.fillStyle = "#000"; ctx.globalAlpha = Math.min(1, t * 1.2); ctx.fillRect(0, 0, W, H);
        if (t > 0.9) {
            ctx.globalAlpha = Math.min(1, (t - 0.9) * 2);
            ctx.fillStyle = color(); ctx.textAlign = "center"; ctx.textBaseline = "middle";
            ctx.font = Math.min(40, W / 10) + "px " + MONO;
            ctx.fillText("LEVEL " + (L.level + 1), W / 2, H / 2);
            ctx.font = "13px " + MONO; ctx.fillStyle = "#fff";
            ctx.fillText("level " + L.level + " in " + clockText(levelClock) + (dropNote ? ". " + dropNote : "."), W / 2, H / 2 + 40);
            var D = saved.descent;
            if (D && D.seed === saved.seed) ctx.fillText("the descent: level " + (L.level + 1) + " in " + clockText(D.t) + ", found " + D.found + " time" + (D.found === 1 ? "" : "s") + ".", W / 2, H / 2 + 60);
        }
        ctx.globalAlpha = 1;
    }
    var dropNote = "", moved = 0;
    function say(text, seconds) { msg.text = text; msg.at = clock; msg.until = clock + seconds + text.length / 32; }

    // ---- the loop ----------------------------------------------------------
    function frame(now) {
        requestAnimationFrame(frame);
        var dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000 || 0));
        var t0 = performance.now();
        lastFrame = now;
        advance(dt);
        draw();
        var took = performance.now() - t0;
        slow = took > 18 ? Math.min(slow + 1, 30) : Math.max(slow - 1, 0);   // drop the glow when the frame is slow
    }
    // A frame's worth of the game, without drawing it: the loop's, and Backrooms.tick's.
    function advance(dt) {
        clock += dt; modeClock += dt;
        if ((mode === "play" || mode === "found" || mode === "drop") && saved.descent && L && saved.descent.seed === saved.seed) {
            saved.descent.t += dt;
            if (Math.floor(saved.descent.t / 5) !== Math.floor((saved.descent.t - dt) / 5)) save();
        }
        if (ELF) hue = (hue + dt * 12) % 360;
        if (mode === "play") {
            levelClock += dt;
            cam.fx = Math.sin(cam.yaw); cam.fz = Math.cos(cam.yaw); cam.rx = Math.cos(cam.yaw); cam.rz = -Math.sin(cam.yaw);
            move(dt);
            stalk(dt);
            record(dt);
            walk(dt);
            if (fuzz > 0) fuzz -= dt;
            if (circles.length) {
                circles.forEach(function (c) { c.left -= dt; if (c.left <= 0) marks.push({ x: c.x, z: c.z, r: c.r }); });
                circles = circles.filter(function (c) { return c.left > 0; });
                if (marks.length > 24) marks.splice(0, marks.length - 24);
            }
            if (fuzzCool > 0) fuzzCool -= dt;
            // The lights are old.
            if (!REDUCED) {
                if (blackout > 0) blackout -= dt;
                else if (Math.random() < dt * (0.25 + L.level * 0.05)) flicker = 0.35 + Math.random() * 0.4;
                else flicker += (1 - flicker) * Math.min(1, dt * 18);
                if (L.level >= 3 && Math.random() < dt * 0.02) blackout = 0.15 + Math.random() * 0.3;
            }
            if (audio) audio.near(near, L.level);
            if (!sawExit && visible(L.exit.x + 0.5, L.exit.z + 0.5, L.kind === "dark" ? 30 : 0)) { sawExit = true; say("there. the way down.", 4); }
            // The way down that will not stay put: every forty seconds, somewhere far from you and out of sight.
            if (L.kind === "moving") {
                L.moveClock = (L.moveClock || 0) + dt;
                if (L.moveClock > 40 && playerField) {
                    L.moveClock = 0;
                    var cand = L.reach.filter(function (c) { return playerField[c] >= 18 && !visible(c % L.n + 0.5, Math.floor(c / L.n) + 0.5); });
                    if (cand.length) { var ce = cand[Math.floor(Math.random() * cand.length)]; L.exit = { x: ce % L.n, z: Math.floor(ce / L.n) }; exitField = null; sawExit = false; moved++; say("the way down moved.", 4); }
                }
            }
            if (root.cool > 0) root.cool -= dt;
            if (audio) audio.way(toExit(cam.x, cam.z));
            drift(dt);
        } else if (mode === "found" && modeClock > 2.4) {
            // Back to the start, and it has moved; the third time on one level, back up a level.
            if (foundHere >= UP && L.level > 0) enter(L.level - 1, "up");
            else enter(L.level, true);
            mode = "play";
        } else if (mode === "drop" && modeClock > 2.2) {
            enter(L.level + 1);
            mode = "play";
        } else if (mode === "root") {
            walk(dt);
            root.left -= dt;
            if (root.left <= 0) exitRoot("root session expired. the token is in the dungeon, under /dev.");
            else if (root.view) {
                var g = ghosts[root.view - 1];
                if (!g) root.view = 0; else { cam.x = g.x; cam.z = g.z; cam.yaw = g.yaw; cam.pitch = 0; cam.y = EYE; }
            }
        }
        cam.fx = Math.sin(cam.yaw); cam.fz = Math.cos(cam.yaw); cam.rx = Math.cos(cam.yaw); cam.rz = -Math.sin(cam.yaw);
    }
    function draw() {
        if (mode === "root" && !root.view) rootMap();
        else if (mode !== "title") { gather(); render(); }
        if (staticButton) staticButton.hidden = !(TOUCH && mode === "play");
        if (chalkButton) chalkButton.hidden = !(TOUCH && mode === "play");
        // A pause button where there is no esc to press, or no lock to let go of.
        if (pauseButton) pauseButton.hidden = !(mode === "play" && (TOUCH || !lockable));
    }

    // ---- input -------------------------------------------------------------
    addEventListener("keydown", function (e) {
        if (mode === "title" || mode === "pause") return;
        if (e.code === "Escape") { if (mode === "play" && !locked) pause("paused. click to go on."); return; }
        if (e.code === "KeyF" && mode === "play") { useStatic(); e.preventDefault(); return; }
        if (e.code === "KeyC" && mode === "play") { useChalk(); e.preventDefault(); return; }
        if (e.code === "Backquote") { su(); e.preventDefault(); return; }
        if (e.code === "Tab" && mode === "root") { rootTab(); e.preventDefault(); return; }
        if (mode === "root") return;
        keys[e.code] = true;
        if (/^(Arrow|Key[WASDQE]|Shift)/.test(e.code)) e.preventDefault();
    });
    addEventListener("keyup", function (e) { keys[e.code] = false; });
    addEventListener("blur", function () { keys = {}; });

    var locked = false, lockable = !!canvas.requestPointerLock;
    function lock() {
        if (TOUCH || locked || !lockable) return;
        try {
            var p = canvas.requestPointerLock();
            if (p && p.catch) p.catch(function () { lockable = false; });
        } catch (e) { lockable = false; }
    }
    canvas.addEventListener("click", function () { if (mode === "play") lock(); });
    document.addEventListener("pointerlockchange", function () {
        locked = document.pointerLockElement === canvas;
        if (!locked && mode === "play" && modeClock > 0.5) pause("paused. click to go on.");
    });
    addEventListener("mousemove", function (e) {
        if (!locked || mode !== "play") return;
        cam.yaw += e.movementX * 0.0022 * controls.look;
        cam.pitch = Math.max(-0.5, Math.min(0.5, cam.pitch - e.movementY * 0.0022 * controls.look * (controls.invert ? -1 : 1)));
    });
    // Touch: the left thumb walks, the right thumb looks.
    var touches = {};
    canvas.addEventListener("pointerdown", function (e) {
        if (mode !== "play" || locked) return;
        if (e.pointerType !== "touch" && e.button !== 0) return;
        var r = canvas.getBoundingClientRect();
        var leftHalf = e.clientX - r.left < r.width / 2;
        touches[e.pointerId] = { x: e.clientX, y: e.clientY, side: e.pointerType === "touch" && leftHalf !== controls.lefty ? "walk" : "look" };
        canvas.setPointerCapture(e.pointerId);
        e.preventDefault();
    });
    canvas.addEventListener("pointermove", function (e) {
        var t = touches[e.pointerId];
        if (!t) return;
        if (t.side === "walk") {
            var reach = 50 / controls.walk;          // pixels of thumb travel to full tilt
            stick.x = Math.max(-1, Math.min(1, (e.clientX - t.x) / reach));
            stick.y = Math.max(-1, Math.min(1, (e.clientY - t.y) / reach));
        } else {
            cam.yaw += (e.clientX - t.x) * 0.006 * controls.look;
            cam.pitch = Math.max(-0.5, Math.min(0.5, cam.pitch - (e.clientY - t.y) * 0.004 * controls.look * (controls.invert ? -1 : 1)));
            t.x = e.clientX; t.y = e.clientY;
        }
        e.preventDefault();
    });
    function endTouch(e) {
        var t = touches[e.pointerId];
        if (!t) return;
        if (t.side === "walk") stick.x = stick.y = 0;
        delete touches[e.pointerId];
    }
    canvas.addEventListener("pointerup", endTouch);
    canvas.addEventListener("pointercancel", endTouch);
    document.addEventListener("visibilitychange", function () { if (document.hidden && mode === "play") pause("paused. the hum goes on without you."); });

    // ---- the veil: title, pause --------------------------------------------
    function pause(text) {
        mode = "pause"; keys = {}; stick.x = stick.y = 0; touches = {};
        veilText.textContent = text;
        go.textContent = "go on";
        if (settings) settings.hidden = false;
        veil.hidden = false;
        if (audio) audio.quiet(true);
    }
    function begin() {
        if (!audio && saved.sound) audio = makeAudio();
        if (audio) { audio.quiet(false); audio.level(L ? L.level : saved.level); }
        if (mode === "title") enter(saved.level);
        mode = "play"; modeClock = 0;
        veil.hidden = true;
        lock();
    }
    go.addEventListener("click", begin);
    if (staticButton) staticButton.addEventListener("click", useStatic);
    if (chalkButton) chalkButton.addEventListener("click", useChalk);
    if (pauseButton) pauseButton.addEventListener("click", function () { if (mode === "play") pause(TOUCH ? "paused. tap to go on." : "paused. click to go on."); });
    if (rootButton) rootButton.addEventListener("click", function () { if (mode === "play" || mode === "root") su(); else say("", 0); });
    // Start over asks once: a second press within four seconds means it.
    var sure = 0;
    resetButton.addEventListener("click", function () {
        if (clock - sure > 4 || !sure) { sure = clock || 0.001; resetButton.textContent = "start over? press again"; setTimeout(function () { if (resetButton.textContent !== "start over") resetButton.textContent = "start over"; sure = 0; }, 4000); return; }
        sure = 0; resetButton.textContent = "start over";
        saved.seed = freshSeed(); saved.level = 0; saved.descent = null; save();
        if (descentLink) descentLink.hidden = true;
        if (document.exitPointerLock) document.exitPointerLock();
        mode = "title"; things = [];
        title();
    });
    // Fullscreen, or the nearest thing: iPhones have no Fullscreen API for
    // anything but video (Safari and Chrome alike), so there the stage is
    // pinned over the page instead, with a button to let it go.
    function filled() { return stage.classList.contains("filled"); }
    function fill(on) {
        stage.classList.toggle("filled", on);
        document.body.classList.toggle("filled", on);
        if (unfillButton) unfillButton.hidden = !on;
        fullButton.setAttribute("aria-pressed", on ? "true" : "false");
        setTimeout(resize, 50);
    }
    function fullscreen() {
        if (document.fullscreenElement) { document.exitFullscreen(); return; }
        if (filled()) { fill(false); return; }
        if (stage.requestFullscreen) {
            var p = stage.requestFullscreen();
            if (p && p.catch) p.catch(function () { fill(true); });
            return;
        }
        fill(true);
    }
    fullButton.addEventListener("click", fullscreen);
    if (unfillButton) unfillButton.addEventListener("click", function () { fill(false); });
    addEventListener("keydown", function (e) { if (e.code === "Escape" && filled()) fill(false); });
    soundButton.addEventListener("click", function () {
        saved.sound = saved.sound ? 0 : 1; save();
        soundButton.setAttribute("aria-pressed", saved.sound ? "true" : "false");
        if (!saved.sound && audio) { audio.quiet(true); }
        if (saved.sound && !audio) audio = makeAudio();
        if (saved.sound && audio && mode === "play") { audio.quiet(false); audio.level(L.level); }
    });
    soundButton.setAttribute("aria-pressed", saved.sound ? "true" : "false");
    // Settings, on the pause veil.
    function knob(range, key) {
        if (!range) return;
        var out = range.parentNode.querySelector("output");
        function show() { out.textContent = Math.round(controls[key] * 100) + "%"; }
        range.value = Math.round(controls[key] * 100); show();
        range.addEventListener("input", function () { controls[key] = range.value / 100; show(); saveControls(); });
    }
    function toggle(box, key) {
        if (!box) return;
        box.checked = !!controls[key];
        box.addEventListener("change", function () { controls[key] = box.checked; saveControls(); stage.classList.toggle("lefty", controls.lefty); });
    }
    knob(lookRange, "look"); knob(walkRange, "walk");
    toggle(invertBox, "invert"); toggle(leftyBox, "lefty");
    stage.classList.toggle("lefty", controls.lefty);
    if (!TOUCH) { if (walkRange) walkRange.parentNode.hidden = true; if (leftyBox) leftyBox.parentNode.hidden = true; }
    function title() {
        var how = TOUCH ? "left thumb walks, right thumb looks. the static button makes it noise for four seconds, once a minute. the top left corner pauses, and the settings are there." : "wasd or arrows walk, the mouse looks, shift runs, esc pauses and has the settings. F is static: four seconds when it is only noise, once a minute. ` is root.";
        var D = saved.descent && saved.descent.seed === saved.seed ? saved.descent : null, top = descents(saved.seed);
        veilText.textContent = (saved.level ? "you fell to level " + saved.level + " last time. it is still there. " : "you noclipped out of rickseufert.com. ") + how + " find the way down. do not let it reach you." +
            (D && D.t > 0 ? " your descent is " + clockText(D.t) + " in." : "") + (top.length ? " deepest on this seed: " + top.join(" · ") + "." : "");
        go.textContent = saved.level ? "go back down" : "noclip";
        if (settings) settings.hidden = true;
        veil.hidden = false;
        if (audio) audio.quiet(true);
    }

    // ---- sound: the hum, the steps, the thing ------------------------------
    var audio = null;
    function makeAudio() {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        var ac = new AC(), master = ac.createGain();
        master.gain.value = 0; master.connect(ac.destination);
        if (window.Unmute) Unmute(ac);
        // A phone's speaker carries nothing much under 300 Hz, so on a touch
        // screen the hum is let through brighter, with a harmonic, and the
        // steps are higher, and everything is louder.
        var PHONE = TOUCH, LOUD = PHONE ? 0.9 : 0.6;
        function osc(type, freq, gain, dest) {
            var o = ac.createOscillator(), g = ac.createGain();
            o.type = type; o.frequency.value = freq; g.gain.value = gain;
            o.connect(g); g.connect(dest || master); o.start();
            return { o: o, g: g };
        }
        var lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = PHONE ? 700 : 220; lp.connect(master);
        var hum1 = osc("sawtooth", 60, PHONE ? 0.07 : 0.05, lp), hum2 = osc("sine", 120, PHONE ? 0.04 : 0.02), hum3 = osc("sine", 60.7, 0.025), hum4 = osc("sine", 180, PHONE ? 0.03 : 0);
        var lfo = osc("sine", 0.11, 60, null); lfo.g.disconnect(); lfo.g.connect(lp.frequency);
        var thing = osc("sine", 38, 0), whine = osc("sine", 1870, 0), wlfo = osc("sine", 6, 9, null);
        wlfo.g.disconnect(); wlfo.g.connect(whine.o.frequency);
        var noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), data = noise.getChannelData(0);
        for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        function burst(len, gain, freq, type) {
            var s = ac.createBufferSource(), g = ac.createGain(), fl = ac.createBiquadFilter();
            s.buffer = noise; fl.type = type || "lowpass"; fl.frequency.value = freq;
            g.gain.setValueAtTime(gain, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + len);
            s.connect(fl); fl.connect(g); g.connect(master); s.start(); s.stop(ac.currentTime + len);
        }
        var quietNow = true, base = 60;
        return {
            quiet: function (q) {
                quietNow = q;
                if (ac.state === "suspended") ac.resume();
                master.gain.cancelScheduledValues(ac.currentTime);
                master.gain.setValueAtTime(master.gain.value, ac.currentTime);
                master.gain.linearRampToValueAtTime(q ? 0 : LOUD, ac.currentTime + 0.4);
            },
            level: function (level) {
                base = 60 * Math.pow(2, -level / 12);          // a semitone lower each level
                var t = ac.currentTime + 1.5;
                hum1.o.frequency.exponentialRampToValueAtTime(base, t);
                hum2.o.frequency.exponentialRampToValueAtTime(base * 2, t);
                hum3.o.frequency.exponentialRampToValueAtTime(base * 1.012, t);
                hum4.o.frequency.exponentialRampToValueAtTime(base * 3, t);
            },
            way: function (steps) {
                var k = steps >= 0 ? Math.max(0, 1 - steps / 30) : 0;
                hum3.o.frequency.setTargetAtTime(base * (1.012 + 0.03 * k * k), ac.currentTime, 0.5);
            },
            near: function (d, level) {
                var k = Math.max(0, 1 - d / 8); k *= k;
                thing.g.gain.setTargetAtTime(k * 0.35, ac.currentTime, 0.1);
                whine.g.gain.setTargetAtTime(k * 0.012, ac.currentTime, 0.1);
            },
            step: function (run) { burst(0.09, run ? 0.25 : 0.16, PHONE ? 1200 : 320); },
            fuzz: function () { burst(0.7, 0.45, 1500, "highpass"); burst(FUZZ, 0.08, 3000, "highpass"); },
            chalk: function () { burst(0.35, 0.25, 2600, "bandpass"); },
            tick: function () { burst(0.04, 0.12, 4000, "bandpass"); },
            found: function () {
                burst(1.2, 0.7, 1200);
                var o = osc("sawtooth", 420, 0.3);
                o.o.frequency.exponentialRampToValueAtTime(28, ac.currentTime + 1.4);
                o.g.gain.setValueAtTime(0.3, ac.currentTime); o.g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 1.6);
                o.o.stop(ac.currentTime + 1.7);
            },
            drop: function () {
                var o = osc("sine", 180, 0.25);
                o.o.frequency.exponentialRampToValueAtTime(30, ac.currentTime + 1.6);
                o.g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 2);
                o.o.stop(ac.currentTime + 2.1);
                burst(1.8, 0.2, 500);
            }
        };
    }

    // ---- go ----------------------------------------------------------------
    // The ghosts sent in, from the sky-data branch, with the copy on master
    // as the fallback; the page is whole without them.
    fetch("https://raw.githubusercontent.com/rseufert/rseufert.github.io/sky-data/ghosts.json", { cache: "no-cache" })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .catch(function () { return fetch("/data/ghosts.json").then(function (r) { return r.json(); }); })
        .then(function (b) {
            if (!b || !Array.isArray(b.ghosts)) return;
            book = b;
            if (L && mode !== "title") haunt();
            save();
        })
        .catch(function () { /* unhaunted */ });
    var mine = localGhosts().filter(current);
    if (mine.length) offer(mine[0]);
    // #seed= and #level= are read again when the address changes, as golf's are.
    addEventListener("hashchange", function () {
        var m = /seed=(\d+)/.exec(location.hash), l = /level=(\d+)/.exec(location.hash);
        if (!m && !l) return;
        if (m) saved.seed = +m[1];
        if (l) saved.level = Math.min(+l[1], 60);
        save();
        if (mode === "title") title();
        else enter(saved.level);
    });
    if (saved.descent && saved.descent.seed === saved.seed) offerDescent(saved.descent);
    resize();
    addEventListener("resize", resize);
    document.addEventListener("fullscreenchange", function () { setTimeout(resize, 50); });
    save();
    title();
    requestAnimationFrame(frame);
    window.Backrooms = { generate: generate, field: field, pack: pack, unpack: unpack, state: function () { return { mode: mode, cam: cam, level: L, things: things, ghosts: ghosts, msg: msg, clock: clock, saved: saved, fuzz: fuzz, fuzzCool: fuzzCool, root: root, breath: breath, winded: winded, heard: heard, chalk: chalk, circles: circles, marks: marks, foundHere: foundHere, levelClock: levelClock }; }, useStatic: useStatic, useChalk: useChalk, su: su, rootTab: rootTab, render: function () { gather(); render(); },
        // The game run on by hand, a thirtieth of a second at a time at most, drawn once at the end; and a level begun at once.
        tick: function (ms) {
            var left = (ms == null ? 1000 / 30 : ms) / 1000;
            while (left > 1e-9) { var dt = Math.min(1 / 30, left); left -= dt; advance(dt); }
            draw();
            return mode;
        },
        enter: function (level, seed) { if (seed != null) saved.seed = seed; enter(level == null ? saved.level : level); mode = "play"; modeClock = 0; veil.hidden = true; return L.n; },
        press: function (code, down) { keys[code] = down !== false; }, visible: function (x, z) { return visible(x, z); }, toExit: function (x, z) { return toExit(x, z); }, kindOf: kindOf };
})();
