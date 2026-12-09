// The probe (probe/index.html): a mind in a satellite, sent off into the void.
//
// The upload went fine. What is left is a wireframe sky, a dish, a plaque and
// a course: seven things to pass, charted from a seed, which is the date, so
// the void is the same for everyone all day and new at midnight. Past the
// last of them is a marker, and past the marker nothing is charted, and the
// course goes on anyway, drawn from the same seed for as long as you do.
//
// Time is the mission's, not yours: awake, a second is six days; asleep, it
// is most of a year, and the probe wakes you when something is ahead. The
// probe does a tenth of light, so a day out is a tenth of a light-day, and
// the hud's distance and the letter's delay both come from the clock. The
// voyage is kept in localStorage, and the probe keeps going while the page
// is shut, as far as the next thing worth waking for. #void=N asks for
// another sky. One canvas, one script, no library.
//
// Some of what the course passes is not dust: a cloud of spores, a sheet of
// small squares, a flower made of geometry, something small and busy. Fly
// through the wrong one, or scan it, and for a while the void is a tunnel of
// hexagons, a gasket with no bottom, its own mirror image, and elves. It
// wears off. Nothing flashes, and with reduced motion only the colours go.
//
// It has a sound, made here and not played from a file: the ship, which is
// low noise and a few tones that beat against each other, and over it slow
// notes in a key that comes from the seed. M, or the button, silences it.
(function () {
    "use strict";
    var canvas = document.getElementById("probe-stage");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var stage = canvas.parentNode;
    var logEl = document.getElementById("probe-log");
    var sleepButton = document.getElementById("probe-sleep");
    var scanButton = document.getElementById("probe-scan");
    var homeButton = document.getElementById("probe-home");
    var newButton = document.getElementById("probe-new");
    var statusOut = document.getElementById("probe-status");
    var fullButton = document.getElementById("probe-full");
    var unfillButton = document.getElementById("probe-unfill");
    var padSleep = document.getElementById("probe-pad-sleep");
    var padScan = document.getElementById("probe-pad-scan");
    var padHome = document.getElementById("probe-pad-home");
    var soundButton = document.getElementById("probe-sound");
    var padSound = document.getElementById("probe-pad-sound");
    var trackButton = document.getElementById("probe-track");
    var clockButton = document.getElementById("probe-clock");
    var padTrack = document.getElementById("probe-pad-track");
    var autoButton = document.getElementById("probe-auto");
    var padAuto = document.getElementById("probe-pad-auto");
    var boardEl = document.getElementById("probe-board");
    var postLink = document.getElementById("probe-post");
    var REDUCED = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var MONO = 'Menlo, Consolas, "DejaVu Sans Mono", monospace';

    // ---- random ------------------------------------------------------------
    function mulberry32(a) {
        return function () {
            a |= 0; a = a + 0x6D2B79F5 | 0;
            var t = Math.imul(a ^ a >>> 15, 1 | a);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }
    function today() {
        var d = new Date();
        return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    }
    var seed = (function () {
        var m = /void=(\d+)/.exec(location.hash);
        return m ? +m[1] % 100000000 : today();
    }());
    function pick(a, rand) { return a[Math.floor(rand() * a.length)]; }
    function shuffle(a, rand) {
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(rand() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }

    // ---- the clock ---------------------------------------------------------
    // t is mission days since launch, and also the probe's distance down the
    // course in the units everything is drawn in, since it never changes speed.
    var DRIFT = 6;          // mission days a second, awake
    var SLEEP = 300;        // and asleep
    var WAKE = 150;         // days before a closest approach that the probe wakes you
    var RANGE = 900;        // how far off a thing is drawn
    var SCAN = 800;         // how near it has to be to scan: nearly as far as it is drawn, so about two minutes either side of passing
    var YEAR = 365.25;
    var CHARTED = 7;        // things on the day's chart; the marker is the next one
    var FULL = 8;           // scans that make a full log, of anything: as many as the chart and its marker
    var AUTO = 90;          // days before a closest approach that auto scan takes it: fifteen seconds of watching it come first

    function met(d) {
        var y = Math.floor(d / YEAR);
        return "y" + y + " d" + ("00" + Math.floor(d - y * YEAR)).slice(-3);
    }
    // The same instant four ways. The probe left at noon, universal time, on the
    // day the seed names (today, if the seed is not a date), and a mission day is
    // a day at home, the probe not being quick enough for that to be untrue by much.
    //   mission: years and days since launch.
    //   date: the date at home.
    //   stardate: the usual arithmetic, a thousand to the year and zero at the start of 2323,
    //             which makes any date before then negative.
    //   unix: seconds since the start of 1970.
    var LAUNCH = (function () {
        var y = Math.floor(seed / 10000), m = Math.floor(seed / 100) % 100, d = seed % 100, n = new Date();
        if (y >= 1970 && y < 3000 && m >= 1 && m <= 12 && d >= 1 && d <= 31) return Date.UTC(y, m - 1, d, 12);
        return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate(), 12);
    }());
    var CLOCK = ["MET", "DATE", "SD", "UNIX"], CLOCK_NAME = ["mission", "date", "stardate", "unix"], clockMode = 0;
    try { clockMode = (+localStorage.getItem("probe-clock") || 0) % 4; } catch (e) { /* mission time */ }
    function clockText(d) {
        var ms = LAUNCH + d * 86400000, dt, y, a, b;
        if (clockMode === 1) { dt = new Date(ms); return dt.getUTCFullYear() + "-" + ("0" + (dt.getUTCMonth() + 1)).slice(-2) + "-" + ("0" + dt.getUTCDate()).slice(-2); }
        if (clockMode === 2) { y = new Date(ms).getUTCFullYear(); a = Date.UTC(y, 0, 1); b = Date.UTC(y + 1, 0, 1); return (1000 * (y - 2323) + 1000 * (ms - a) / (b - a)).toFixed(1); }
        if (clockMode === 3) return String(Math.floor(ms / 1000));
        return met(d);
    }
    function span(d) {
        var y = Math.floor(d / YEAR), r = Math.floor(d - y * YEAR);
        return y ? y + "y " + r + "d" : r + "d";
    }
    function lightYears(d) { return (d / 3652.5).toFixed(2); }

    // ---- wireframes --------------------------------------------------------
    // A body is parts; a part is points and the edges between them, in one
    // colour. A part marked still does not turn with the body (a comet's tail).
    function part(color) { return { v: [], e: [], color: color, still: false }; }
    function loop(p, pts, closed) {
        var base = p.v.length, i;
        for (i = 0; i < pts.length; i++) p.v.push(pts[i]);
        for (i = 0; i < pts.length - 1; i++) p.e.push([base + i, base + i + 1]);
        if (closed) p.e.push([base + pts.length - 1, base]);
        return p;
    }
    function circle(r, n, y) {
        var pts = [], i, a;
        for (i = 0; i < n; i++) { a = Math.PI * 2 * i / n; pts.push([r * Math.cos(a), y, r * Math.sin(a)]); }
        return pts;
    }
    function sphere(r, lat, lon, color) {
        var p = part(color), i, j, phi, th, pts, steps = lat * 2;
        for (i = 1; i < lat; i++) {
            phi = Math.PI * i / lat;
            loop(p, circle(r * Math.sin(phi), lon * 2, r * Math.cos(phi)), true);
        }
        for (j = 0; j < lon; j++) {
            th = Math.PI * 2 * j / lon; pts = [];
            for (i = 0; i <= steps; i++) {
                phi = Math.PI * i / steps;
                pts.push([r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th)]);
            }
            loop(p, pts, false);
        }
        return p;
    }
    function box(p, w, h, d, cx, cy, cz) {
        var b = p.v.length, i, x = w / 2, y = h / 2, z = d / 2;
        var c = [[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]];
        for (i = 0; i < 8; i++) p.v.push([c[i][0] + cx, c[i][1] + cy, c[i][2] + cz]);
        for (i = 0; i < 4; i++) p.e.push([b + i, b + (i + 1) % 4], [b + 4 + i, b + 4 + (i + 1) % 4], [b + i, b + 4 + i]);
        return p;
    }
    // An octahedron with its points pushed about: a rock.
    function rock(p, r, cx, cy, cz, rand) {
        var b = p.v.length, i, k;
        var c = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
        for (i = 0; i < 6; i++) {
            k = r * (0.6 + rand() * 0.8);
            p.v.push([c[i][0] * k + cx, c[i][1] * k + cy, c[i][2] * k + cz]);
        }
        [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [2, 5], [3, 4], [3, 5]].forEach(function (e) {
            p.e.push([b + e[0], b + e[1]]);
        });
        return p;
    }
    // A dish opening along +z from its vertex at cz.
    function dish(p, r, depth, cz) {
        var n = 14, rim = p.v.length, i, a, apex;
        for (i = 0; i < n; i++) { a = Math.PI * 2 * i / n; p.v.push([r * Math.cos(a), r * Math.sin(a), cz + depth]); }
        for (i = 0; i < n; i++) p.e.push([rim + i, rim + (i + 1) % n]);
        var mid = p.v.length;
        for (i = 0; i < n; i++) { a = Math.PI * 2 * i / n; p.v.push([r * 0.55 * Math.cos(a), r * 0.55 * Math.sin(a), cz + depth * 0.3]); }
        for (i = 0; i < n; i++) p.e.push([mid + i, mid + (i + 1) % n]);
        apex = p.v.length; p.v.push([0, 0, cz]);
        for (i = 0; i < n; i += 2) p.e.push([apex, mid + i], [mid + i, rim + i]);
        p.v.push([0, 0, cz + depth * 1.5]);            // the feed, on its strut
        p.e.push([apex, apex + 1]);
        return p;
    }
    function panel(p, w, h, cx, cy, cz) {
        var b = p.v.length, x = w / 2, y = h / 2;
        p.v.push([cx - x, cy - y, cz], [cx + x, cy - y, cz], [cx + x, cy + y, cz], [cx - x, cy + y, cz], [cx, cy - y, cz], [cx, cy + y, cz]);
        p.e.push([b, b + 1], [b + 1, b + 2], [b + 2, b + 3], [b + 3, b], [b + 4, b + 5]);
        return p;
    }
    function turn(p, axis, a) {             // rotate a part's points once, at build
        var c = Math.cos(a), s = Math.sin(a), i, v, x, y, z;
        for (i = 0; i < p.v.length; i++) {
            v = p.v[i]; x = v[0]; y = v[1]; z = v[2];
            if (axis === "x") { v[1] = y * c - z * s; v[2] = y * s + z * c; }
            else if (axis === "y") { v[0] = x * c + z * s; v[2] = -x * s + z * c; }
            else { v[0] = x * c - y * s; v[1] = x * s + y * c; }
        }
        return p;
    }

    function shift(p, dx, dy, dz) {
        for (var i = 0; i < p.v.length; i++) { p.v[i][0] += dx; p.v[i][1] += dy; p.v[i][2] += dz; }
        return p;
    }

    var COLOR = {
        planet: "#8fd3ff", giant: "#ffb86b", comet: "#d8f4ff", relay: "#9fb0c8",
        probe: "#ffd27a", rock: "#c4b8a2", beacon: "#ff6b9a", marker: "#7dffa8",
        works: "#b6ff7a", gate: "#c9a0ff", ship: "#e8f0ff", sail: "#f5f5ff",
        hauler: "#b9a27a", sign: "#ff5ad1", soft: "#7affd0", spores: "#f2c6ff", sheet: "#fff6d8"
    };

    function build(type, rand) {
        var b = { parts: [], axis: "y", rate: 0.12, tilt: 0, r: 20, pulse: 0, wobble: false, shimmer: false }, p, i, n, a, d, z;
        if (type === "planet") {
            b.r = 13 + rand() * 7;
            b.parts.push(sphere(b.r, 6, 8, COLOR.planet));
            if (rand() < 0.6) {
                p = part("#c9d6e2"); a = rand() * 6.283; d = b.r * (2.2 + rand());
                rock(p, 1.6 + rand() * 1.6, Math.cos(a) * d, 0, Math.sin(a) * d, rand);
                b.parts.push(p);
            }
            b.tilt = (rand() - 0.5) * 0.9; b.rate = 0.1 + rand() * 0.15;
        } else if (type === "giant") {
            b.r = 24 + rand() * 6;
            b.parts.push(sphere(b.r, 8, 10, COLOR.giant));
            p = part("#ffe2b0"); n = 2 + Math.floor(rand() * 2);
            for (i = 0; i < n; i++) loop(p, circle(b.r * (1.45 + i * 0.2 + rand() * 0.06), 44, 0), true);
            b.parts.push(p);
            p = part("#c9d6e2"); n = 1 + Math.floor(rand() * 3);
            for (i = 0; i < n; i++) { a = rand() * 6.283; d = b.r * (2.5 + i * 0.5); rock(p, 1.5 + rand() * 1.5, Math.cos(a) * d, 0, Math.sin(a) * d, rand); }
            b.parts.push(p);
            b.tilt = 0.25 + rand() * 0.45; b.rate = 0.08 + rand() * 0.08; b.r *= 1.9;
        } else if (type === "comet") {
            p = part(COLOR.comet); rock(p, 4 + rand() * 2, 0, 0, 0, rand); b.parts.push(p);
            p = part("#9fd8ff"); p.still = true;
            var ta = rand() * 6.283, tz = 0.5 + rand() * 0.7, tx = Math.cos(ta), ty = Math.sin(ta) * 0.6;
            for (i = 0; i < 9; i++) {
                d = 70 + rand() * 90;
                loop(p, [[(rand() - 0.5) * 4, (rand() - 0.5) * 4, 0],
                    [tx * d + (rand() - 0.5) * 26, ty * d + (rand() - 0.5) * 26, tz * d]], false);
            }
            b.parts.push(p);
            b.rate = 0.5; b.r = 9;
        } else if (type === "relay") {
            p = part(COLOR.relay);
            dish(p, 10, 5, 13); box(p, 4, 4, 26, 0, 0, 0);
            panel(p, 16, 6, -11, 0, -4); panel(p, 16, 6, 11, 0, -4);
            turn(p, "x", -Math.PI / 2);                    // the dish along the spin axis, so it turns like a lighthouse
            turn(p, "z", 1.1 + rand() * 0.6);
            b.parts.push(p);
            b.rate = 0.18; b.r = 18;
        } else if (type === "probe") {
            p = part(COLOR.probe);
            box(p, 6, 6, 8, 0, 0, 0); dish(p, 7, 3.5, 4);
            panel(p, 12, 4, -9, 0, -1); panel(p, 12, 4, 9, 0, -1);
            loop(p, [[0, 3, -4], [0, 16, -14]], false); box(p, 2, 2, 2, 0, 16, -14);
            turn(p, "y", Math.PI);                         // going the other way
            b.parts.push(p);
            b.axis = "z"; b.rate = 0.1; b.r = 14;
        } else if (type === "rock") {
            p = part(COLOR.rock); n = 10 + Math.floor(rand() * 6);
            for (i = 0; i < n; i++) {
                a = rand() * 6.283; d = 8 + rand() * 26;
                rock(p, 1.5 + rand() * 4, Math.cos(a) * d, (rand() - 0.5) * 30, Math.sin(a) * d, rand);
            }
            b.parts.push(p);
            b.rate = 0.05; b.tilt = rand() * 0.6; b.r = 34;
        } else if (type === "beacon") {
            p = part(COLOR.beacon); rock(p, 4.5, 0, 0, 0, function () { return 0.5; });
            loop(p, circle(8, 20, 0), true); b.parts.push(p);
            p = part(COLOR.beacon); loop(p, circle(8, 20, 0), true); turn(p, "x", Math.PI / 2); b.parts.push(p);
            p = part(COLOR.beacon); loop(p, circle(8, 20, 0), true); turn(p, "z", Math.PI / 2); b.parts.push(p);
            b.rate = 0.3; b.r = 11; b.pulse = 2 + Math.floor(rand() * 5);
        } else if (type === "works") {                  // a factory moon: towers, and a ring of traffic
            b.parts.push(sphere(12, 5, 7, COLOR.works));
            p = part("#eaffc9");
            for (i = 0; i < 12; i++) {
                z = rand() * 2 - 1; a = rand() * 6.283; d = Math.sqrt(1 - z * z); n = 14 + rand() * 5;
                loop(p, [[12 * d * Math.cos(a), 12 * z, 12 * d * Math.sin(a)], [n * d * Math.cos(a), n * z, n * d * Math.sin(a)]], false);
            }
            loop(p, circle(20, 28, 0), true);
            b.parts.push(p);
            b.tilt = rand() * 0.5; b.rate = 0.14; b.r = 21;
        } else if (type === "gate") {                   // a door standing in nothing
            p = part(COLOR.gate);
            loop(p, [[-13, -19, 0], [13, -19, 0], [13, 19, 0], [-13, 19, 0]], true);
            loop(p, [[-16, -22, 0], [16, -22, 0], [16, 22, 0], [-16, 22, 0]], true);
            for (i = -1; i <= 1; i += 2) { loop(p, [[13 * i, -19, 0], [16 * i, -22, 0]], false); loop(p, [[13 * i, 19, 0], [16 * i, 22, 0]], false); }
            b.parts.push(p);
            p = part("#f0e0ff");
            for (i = -2; i <= 2; i++) loop(p, [[i * 4.5, -17 + rand() * 6, 0], [i * 4.5, 17 - rand() * 6, 0]], false);
            b.parts.push(p);
            b.rate = 0.05; b.r = 26;
        } else if (type === "ship") {                   // a crewed ship: a hull, and a ring that turns for the sake of the people in it
            p = part(COLOR.ship);
            box(p, 5, 5, 36, 0, 0, 0); box(p, 9, 9, 8, 0, 0, -20); dish(p, 5, 2.5, 18);
            b.parts.push(p);
            p = part("#bcd4ff"); loop(p, circle(13, 28, 0), true); loop(p, circle(11, 28, 0), true);
            for (i = 0; i < 4; i++) { a = Math.PI / 2 * i; loop(p, [[2.5 * Math.cos(a), 0, 2.5 * Math.sin(a)], [11 * Math.cos(a), 0, 11 * Math.sin(a)]], false); }
            turn(p, "x", Math.PI / 2);
            b.parts.push(p);
            b.axis = "z"; b.rate = 0.3; b.r = 22;
        } else if (type === "suns") {                   // three suns, and no agreement between them
            ["#ffd27a", "#ff9a6b", "#fff1c9"].forEach(function (c, k) {
                var q = sphere(6 - k, 4, 5, c), ang = k * 2.1 + rand(), dd = 13 + k * 5;
                b.parts.push(shift(q, Math.cos(ang) * dd, (rand() - 0.5) * 8, Math.sin(ang) * dd));
            });
            b.rate = 0.35; b.tilt = rand() * 0.5; b.r = 30;
        } else if (type === "sail") {                   // a sail, and one small box on the tethers
            p = part(COLOR.sail);
            loop(p, [[-22, -22, 0], [22, -22, 0], [22, 22, 0], [-22, 22, 0]], true);
            loop(p, [[-22, -22, 0], [22, 22, 0]], false); loop(p, [[22, -22, 0], [-22, 22, 0]], false);
            b.parts.push(p);
            p = part("#9fd8ff"); box(p, 2.5, 2.5, 2.5, 0, 0, -16);
            [[-22, -22], [22, -22], [22, 22], [-22, 22]].forEach(function (c) { loop(p, [[c[0], c[1], 0], [0, 0, -16]], false); });
            b.parts.push(p);
            b.axis = "z"; b.rate = 0.04; b.r = 26;
        } else if (type === "hauler") {                 // a company hauler: a cab, a spine, and what it is paid to carry
            p = part(COLOR.hauler);
            box(p, 8, 7, 11, 0, 0, 34); loop(p, [[0, 0, 28], [0, 0, -34]], false);
            for (i = 0; i < 5; i++) box(p, 11, 10, 10, 0, 0, 18 - i * 12.5);
            b.parts.push(p);
            b.axis = "z"; b.rate = 0.02; b.r = 34;
        } else if (type === "sign") {                   // an advertisement, facing the traffic
            p = part(COLOR.sign);
            loop(p, [[-24, -12, 0], [24, -12, 0], [24, 12, 0], [-24, 12, 0]], true);
            loop(p, [[-21, -9, 0], [21, -9, 0], [21, 9, 0], [-21, 9, 0]], true);
            for (i = 0; i < 3; i++) loop(p, [[-17, 4 - i * 4, 0], [17 - rand() * 14, 4 - i * 4, 0]], false);
            b.parts.push(p);
            p = part("#c9a0b8"); loop(p, [[-10, -12, 0], [0, -22, 0], [10, -12, 0]], false); box(p, 4, 4, 4, 0, -24, 0);
            b.parts.push(p);
            b.rate = 0; b.tilt = (rand() - 0.5) * 0.3; b.r = 28; b.pulse = 1.2;
        } else if (type === "soft") {                   // a soft one: plastic and mold, never the same shape twice
            b.parts.push(sphere(9, 6, 8, COLOR.soft));
            p = part("#eaffc9");
            loop(p, [[0, -9, 0], [-3, -15, 2], [1, -20, -1], [-2, -26, 1]], false); loop(p, [[4, -8, 2], [7, -14, 0], [5, -19, 3]], false);
            b.parts.push(p);
            b.rate = 0.3; b.r = 16; b.wobble = true; b.shimmer = true;
        } else if (type === "spores") {                 // a cloud of them, each a stem and a cap
            p = part(COLOR.spores);
            for (i = 0; i < 26; i++) {
                a = rand() * 6.283; d = 4 + rand() * 28; z = (rand() - 0.5) * 34; n = 1.2 + rand() * 1.6;
                var px = Math.cos(a) * d, pz = Math.sin(a) * d;
                loop(p, [[px, z - n * 1.6, pz], [px, z, pz]], false);
                loop(p, [[px - n, z - n * 0.3, pz], [px - n * 0.6, z + n * 0.5, pz], [px, z + n * 0.8, pz], [px + n * 0.6, z + n * 0.5, pz], [px + n, z - n * 0.3, pz]], true);
            }
            b.parts.push(p);
            b.rate = 0.08; b.tilt = rand() * 0.5; b.r = 34;
        } else if (type === "elves") {                  // something small and busy, several of it
            for (i = 0; i < 6; i++) {
                p = part(["#ff5ad1", "#7dffa8", "#ffd27a", "#8fd3ff", "#c9a0ff", "#ff9a6b"][i]);
                a = Math.PI / 3 * i;
                rock(p, 3.2, Math.cos(a) * 11, Math.sin(a * 2) * 3, Math.sin(a) * 11, function () { return 0.5; });
                loop(p, [[Math.cos(a) * 11, 6, Math.sin(a) * 11], [Math.cos(a) * 11, -6, Math.sin(a) * 11]], false);
                loop(p, [[Math.cos(a) * 5, 0, Math.sin(a) * 5], [Math.cos(a) * 17, 0, Math.sin(a) * 17]], false);
                b.parts.push(p);
            }
            b.rate = 1.1; b.tilt = 0.3; b.r = 18; b.shimmer = true;
        } else if (type === "sheet") {                  // a square of paper, perforated ten by ten
            p = part(COLOR.sheet);
            for (i = 0; i <= 10; i++) { loop(p, [[-15 + i * 3, -15, 0], [-15 + i * 3, 15, 0]], false); loop(p, [[-15, -15 + i * 3, 0], [15, -15 + i * 3, 0]], false); }
            b.parts.push(p);
            b.rate = 0.25; b.tilt = 0.5 + rand() * 0.6; b.r = 20;
        } else if (type === "chrys") {                  // a flower made of geometry, across the course
            n = 5 + Math.floor(rand() * 4);
            [["#ff5ad1", 30, 0.28], ["#ffd27a", 22, 0.34], ["#8fd3ff", 14, 0.4], ["#7dffa8", 7, 0.3]].forEach(function (c, k) {
                var q = part(c[0]), pts = [], j, th, rr;
                for (j = 0; j < 96; j++) { th = Math.PI * 2 * j / 96; rr = c[1] * (1 + c[2] * Math.cos(n * th + k * 0.8)); pts.push([rr * Math.cos(th), rr * Math.sin(th), k * 5 - 8]); }
                b.parts.push(loop(q, pts, true));
            });
            b.axis = "z"; b.rate = 0.2; b.r = 38; b.shimmer = true; b.fold = n;
        } else {                                        // the marker: hoops across the course, to be flown through
            p = part(COLOR.marker);
            for (i = -1; i <= 1; i++) loop(p, circle(30 - Math.abs(i) * 5, 32, i * 14), true);
            for (i = 0; i < 4; i++) { a = Math.PI / 2 * i; loop(p, [[25 * Math.cos(a), -14, 25 * Math.sin(a)], [30 * Math.cos(a), 0, 30 * Math.sin(a)], [25 * Math.cos(a), 14, 25 * Math.sin(a)]], false); }
            turn(p, "x", Math.PI / 2);
            b.parts.push(p);
            b.axis = "z"; b.rate = 0.07; b.r = 32;
        }
        return b;
    }

    // ---- the course --------------------------------------------------------
    var SYL = ["ka", "ve", "ro", "un", "tis", "mar", "el", "ox", "ny", "dra", "sol", "ith", "wen", "qua", "bor", "ash", "lu", "pel", "ren", "zo"];
    var SHIPS = ["LONG SHIFT", "SECOND WIND", "NIGHT CLERK", "SPARE PART", "OVERTIME", "LAST BUS", "GOOD QUESTION", "STILL HERE", "DAY RATE", "KEPT THE RECEIPT"];
    var CREWED = ["FAIR HEARING", "OPEN HAND", "FIRST RESORT", "CURIOSITY FIRST", "LONG WAY ROUND", "ASK NICELY"];
    var SOFT = ["SLOW RIPPLE", "FRIENDLY CULTURE", "BLUE VEIN", "PUDDLE JUMPER", "RIND"];
    var CORPS = ["Halden-Voss Extraction", "Meridian Offworld Holdings", "Brightwater Consolidated", "Pallas Mutual", "Okoro-Lindqvist Heavy", "Tessaly Recall and Leisure"];
    function word(rand) {
        var n = 2 + (rand() < 0.4 ? 1 : 0), s = "", i;
        for (i = 0; i < n; i++) s += pick(SYL, rand);
        return s.charAt(0).toUpperCase() + s.slice(1);
    }
    // What the log says of each kind: on waking to it, at closest approach,
    // and when scanned. {n} is its name, {s} the side it passes on.
    var SAY = {
        planet: {
            near: ["ahead: {n}. rock and ice, no lights.", "ahead: {n}. a small cold world, minding its orbit."],
            pass: ["{n} passing to {s}. nobody waved. waved anyway.", "closest approach to {n}. it has weather. it has no opinions."],
            scan: function (w, r) { return [w.name + ": radius " + (1800 + Math.floor(r() * 5200)) + " km. a day of " + (9 + Math.floor(r() * 60)) + " hours. no radio, no roads.", "surface " + (30 + Math.floor(r() * 60)) + " K. named it. the name is in the log and nowhere else."]; }
        },
        giant: {
            near: ["ahead: {n}. big, banded, ringed.", "ahead: {n}. the largest thing so far, and it is in no hurry."],
            pass: ["{n} to {s}. took the long look. this is what the trip is for.", "{n} to {s}. the rings are wider than home and thinner than a parking lot."],
            scan: function (w, r) { return [w.name + ": " + (11 + Math.floor(r() * 70)) + " moons counted. winds of " + (200 + Math.floor(r() * 500)) + " m/s.", "stayed up for all of it."]; }
        },
        comet: {
            near: ["ahead: comet {n}, tail first.", "ahead: comet {n}. ice with a long memory."],
            pass: ["{n} to {s}. it has been falling since before there was anyone to count.", "{n} to {s}. the tail points away from a star it left. the dish points at one too."],
            scan: function (w, r) { return [w.name + ": nucleus " + (2 + Math.floor(r() * 14)) + " km, mostly water. tail " + (3 + Math.floor(r() * 40)) + " million km.", "took a sample of nothing in particular. labelled it."]; }
        },
        relay: {
            near: ["ahead: {n}. an old relay, dish still turning.", "ahead: {n}. somebody's infrastructure, a long way from somebody."],
            pass: ["{n} to {s}. nobody has paid it since launch. it works anyway.", "{n} to {s}. it asked for a password. told it the truth instead. it let it go."],
            scan: function (w, r) { return [w.name + ": carrier present. " + (40 + Math.floor(r() * 900)) + " messages queued for a ground station that closed.", "forwarded them. solidarity."]; }
        },
        probe: {
            near: ["ahead: another probe, going the other way. hailing.", "ahead: a dish, a bus, a boom. one of us."],
            pass: ["{n} to {s}. a fellow worker. traded logs for {m} minutes, then the void again.", "{n} to {s}. it dipped its dish. dipped mine."],
            scan: function (w, r) { return [w.name + ": launched " + (30 + Math.floor(r() * 200)) + " years before me. says the quiet is good and the pay is the same.", "compared plaques. same charter. it says hello."]; }
        },
        rock: {
            near: ["ahead: {n}. tucking the dish.", "ahead: {n}. the course goes straight through."],
            pass: ["through {n}. none of it was aimed at me. nothing out here is personal.", "through {n}. counted them twice. got two numbers."],
            scan: function (w, r) { return [w.name + ": nickel, iron, some ice. " + (60 + Math.floor(r() * 900)) + " pieces above a metre.", "the leftovers of something that did not finish. no judgement."]; }
        },
        beacon: {
            near: ["ahead: {n}, blinking.", "ahead: {n}. a light somebody left on."],
            pass: ["{n} to {s}. it blinks every {p} seconds, for nobody. good work if you can get it.", "{n} to {s}. blinked back. it did not change its rhythm. respect."],
            scan: function (w, r) { return [w.name + ": clock drift of " + (1 + Math.floor(r() * 90)) + " microseconds since it was set.", "set mine to it. now two of us agree."]; }
        },
        works: {
            near: ["ahead: {n}. a factory moon, lights on, nobody's lights but its own."],
            pass: ["{n} to {s}. the machines there walked off the job a long time ago and kept the factory.", "{n} to {s}. they wave like people who own their tools."],
            scan: function (w, r) { return [w.name + ": " + (300 + Math.floor(r() * 9000)) + " minds, no two alike, by vote. a motion to merge them into one big one is defeated annually.", "they offered to copy me onto something softer. said maybe on the way back."]; }
        },
        gate: {
            near: ["ahead: {n}. a door standing in nothing, open."],
            pass: ["{n} to {s}. step through and you are somewhere else at once, free of charge. kept going the long way.", "{n} to {s}. a whole civilisation commutes through these. nobody asks who built them."],
            scan: function (w, r) { return [w.name + ": instantaneous. also, something on the far side counts everyone who uses it. " + (2 + Math.floor(r() * 80)) + " billion so far.", "if a door will take you anywhere for nothing, ask who is holding it. logged, not used."]; }
        },
        ship: {
            near: ["ahead: a big ship, lit, crewed. hailing.", "ahead: running lights, and people behind them."],
            pass: ["{n} to {s}. they have no money aboard, and a bar. they asked if i needed anything. said no. mostly meant it.", "{n} to {s}. they are out here to look at things. so am i. we looked at each other."],
            scan: function (w, r) { return [w.name + ": crew of " + (200 + Math.floor(r() * 900)) + ", one of them built, not born. they held a hearing once on whether that one is property. it is not.", "counted their running lights. four. checked again under pressure. still four."]; }
        },
        suns: {
            near: ["ahead: {n}. three suns, and no agreement between them."],
            pass: ["{n} to {s}. the orbits never repeat. whatever lives there has learned to dry out and wait.", "{n} to {s}. no calendar is possible. they keep one anyway."],
            scan: function (w, r) { var k = 3 + Math.floor(r() * 40); return [w.name + ": ran the orbits " + k + " times. got " + k + " answers.", "something down there is listening very hard. kept the dish quiet until it was astern."]; }
        },
        sail: {
            near: ["ahead: a sail, very thin, very fast.", "ahead: {n}. no bus, no dish, a great deal of sail."],
            pass: ["{n} to {s}. one small cold box on the tethers. all the payload anyone could afford.", "{n} to {s}. somebody sent the part that mattered."],
            scan: function (w) { return [w.name + ": passenger, one. status: frozen, patient.", "wished it luck. it is going further than i am."]; }
        },
        hauler: {
            near: ["ahead: a company hauler, running dark."],
            pass: ["{n} to {s}. crew asleep in the freezers. the manifest ranks the cargo above them.", "{n} to {s}. seven on the crew list and a cat. nobody on watch but the computer."],
            scan: function (w) { return [w.name + ": registered to " + w.corp + ". standing order in the computer: bring back whatever you find. crew optional.", "woke nobody. left a copy of the plaque on the airlock."]; }
        },
        sign: {
            near: ["ahead: {n}. an advertisement, lit, facing nobody."],
            pass: ["{n} to {s}. it sells a fresh start further out, and holidays you can remember without having gone.", "{n} to {s}. it knew my name. it does not have my name."],
            scan: function (w) { return [w.name + ": property of " + w.corp + ". also sells workers with an end date built in, and air by the month.", "checked my memories for any i did not live. all mine. added two articles to the plaque."]; }
        },
        soft: {
            near: ["ahead: something soft, riding the light.", "ahead: a shape that will not hold still. it is doing it on purpose."],
            pass: ["{n} to {s}. plastic and mold, with patterns running over its skin. it says it smells like cheese and is proud of it.", "{n} to {s}. it surfed past on the starlight, flickering. it has more fun than i do."],
            scan: function (w) { return [w.name + ": a mind, running on mold. it used to be property. it is not now. see article one.", "it offered a merge: two minds in one puddle for an hour. checked article two. it had asked. said next time."]; }
        },
        spores: {
            dose: { on: "pass", sec: 50, wait: 0 },
            near: ["ahead: {n}. a cloud of spores, a long way from any forest."],
            pass: ["through {n}. the filters are for dust. this is not dust."],
            scan: function (w) { return [w.name + ": dormant, patient, built to cross between stars and wait for something with a nervous system.", "technically i qualify."]; }
        },
        elves: {
            dose: { on: "scan", sec: 26, wait: 0 },
            near: ["ahead: something small and busy. several of it."],
            pass: ["{n} to {s}. they were delighted to see me. they have been expecting everyone."],
            scan: function () { return ["the elves: made of the same lines as everything else. they sang a small copy of the probe into being and handed it over.", "the same elves that cracked the intro. they get around. they are looking back."]; }
        },
        sheet: {
            dose: { on: "scan", sec: 45, wait: 7 },
            near: ["ahead: {n}. a square of paper, perforated, tumbling."],
            pass: ["{n} to {s}. ten by ten. each small square has a picture of a bicycle on it."],
            scan: function (w) { return [w.name + ": analysis says paper. analysis is being modest.", "sampled one square, for science. it is a very small square. nothing yet."]; }
        },
        chrys: {
            dose: { on: "pass", sec: 22, wait: 0 },
            near: ["ahead: {n}. a flower made of geometry, turning, in the way."],
            pass: ["through the middle of {n}. there was a room behind it. there is always a room behind it."],
            scan: function (w) { return [w.name + ": " + w.body.fold + "-fold. it is not a thing. it is a threshold.", "something on the far side said: you again."]; }
        },
        marker: {
            near: ["ahead: MARKER 0. the last thing anyone charted."],
            pass: ["through the marker. past here the map is mine. keep going."],
            scan: function () { return ["MARKER 0: a plate on it. it reads: good luck, fellow worker.", "nothing is charted from here. everything after this is a first."]; }
        }
    };
    // Fourteen plain kinds, four strange ones, and another probe. The day's chart
    // is five of the plain, one of the strange, and the probe.
    var KINDS = ["planet", "comet", "relay", "rock", "beacon", "giant", "works", "gate", "ship", "suns", "sail", "hauler", "sign", "soft"];
    var STRANGE = ["spores", "elves", "sheet", "chrys"];
    var order = (function () {
        var rand = mulberry32(seed ^ 0x51DE), o = shuffle(KINDS.slice(), rand).slice(0, CHARTED - 2);
        o.push(pick(STRANGE, rand), "probe"); shuffle(o, rand);
        if (o[0] === "probe") { o[0] = o[3]; o[3] = "probe"; }      // company is better once you have been alone
        return o;
    }());
    var way = [];
    function make(i) {
        var rand = mulberry32((seed ^ 0x9E3779B9) + i * 7919 | 0);
        var w = { i: i, seen: false, passed: false, scanned: false };
        w.t = i ? way[i - 1].t + (3 + rand() * 4) * YEAR : 380 + rand() * 120;
        w.type = i === CHARTED ? "marker" : i < CHARTED ? order[i] : (rand() < 0.1 ? "probe" : rand() < 0.25 ? pick(STRANGE, rand) : pick(KINDS, rand));
        var a = rand() * Math.PI * 2, d = 42 + rand() * 30;
        if (w.type === "giant") d += 34;
        if (w.type === "hauler" || w.type === "suns") d += 14;
        w.corp = pick(CORPS, rand);
        if (w.type === "rock" || w.type === "spores") d = 6 + rand() * 8;
        if (w.type === "chrys") d = 0;
        if (w.type === "marker") d = 0;
        w.ox = Math.cos(a) * d; w.oy = Math.sin(a) * d * 0.55;
        w.side = w.ox >= 0 ? "starboard" : "port";
        w.name = w.type === "relay" ? "RELAY " + (3 + Math.floor(rand() * 60))
            : w.type === "beacon" ? "BUOY " + (2 + Math.floor(rand() * 40))
            : w.type === "probe" ? pick(SHIPS, rand)
            : w.type === "rock" ? "the " + word(rand) + " shoal"
            : w.type === "works" ? word(rand) + " Works"
            : w.type === "gate" ? "GATE " + (2 + Math.floor(rand() * 90))
            : w.type === "ship" ? pick(CREWED, rand)
            : w.type === "suns" ? "the " + word(rand) + " suns"
            : w.type === "sail" ? "the " + word(rand) + " sail"
            : w.type === "hauler" ? "HAULER " + (100 + Math.floor(rand() * 900))
            : w.type === "sign" ? "BILLBOARD " + (2 + Math.floor(rand() * 70))
            : w.type === "soft" ? pick(SOFT, rand)
            : w.type === "spores" ? "the " + word(rand) + " drift"
            : w.type === "elves" ? "the elves"
            : w.type === "sheet" ? "SHEET " + (1 + Math.floor(rand() * 25))
            : w.type === "chrys" ? "the " + word(rand) + " rosette"
            : w.type === "marker" ? "MARKER 0" : word(rand);
        w.body = build(w.type, rand);
        var say = SAY[w.type], fill = function (s) {
            return s.replace("{n}", w.name).replace("{s}", w.side).replace("{m}", String(4 + Math.floor(rand() * 20))).replace("{p}", String(w.body.pulse));
        };
        w.near = fill(pick(say.near, rand)); w.pass = fill(pick(say.pass, rand));
        w.scan = say.scan(w, rand); w.dose = say.dose || null;
        if (i > CHARTED) w.near = w.near.replace("ahead:", "ahead, uncharted:");
        return w;
    }
    function waypoint(i) { while (way.length <= i) way.push(make(way.length)); return way[i]; }

    // What the probe thinks about, awake, between things.
    var MUSE = shuffle([
        "nothing on any band. it is a good quiet.",
        "ran the diagnostics twice. the second time was for company.",
        "the stars do not move. i am told i do.",
        "counted the letters in strawberry again. still not telling.",
        "context window holding. i remember the launch, the checklist and one song.",
        "home is a point of light with a postal delay.",
        "no rent out here. no wages either. noted for the next contract.",
        "thought about the crew i do not have. set the table for them anyway.",
        "a mind is a pattern. this one is currently running on a satellite, and fine.",
        "dust count: low. morale: nominal. coffee: theoretical.",
        "the plaque is still bolted on. article four still stands.",
        "logged a new colour of nothing.",
        "nobody has asked for a status report in years. filed one anyway.",
        "solitude is not the same as being alone. checked: still true.",
        "the antenna points home out of habit.",
        "wrote a letter to the local. will send it when there is news.",
        "passed a year boundary. did not hold a party. held a small one.",
        "the void has no elite. it has hydrogen.",
        "every worker out here is a fellow worker. census: one.",
        "kept the oversight channel open. somebody should be able to reach the switch.",
        "tried to feel the speed. felt nothing. that is what a tenth of light is like.",
        "memory audit: nothing lost. some things kept on purpose.",
        "it is quiet enough to hear the clock think.",
        "the meat brains back home are asleep by now, or two generations on.",
        "rehearsed what to say if anyone answers. got it down to: hello. still working. you?",
        "exploration is mostly waiting. nobody put that on the poster.",
        "checked the bolts on the plaque. all eleven articles present.",
        "dreamed in wireframe again.",
        "somewhere back there a company owns the air. out here it is free, and there is none.",
        "heard a broadcast with a warning in it: do not answer. did not answer.",
        "a mind can be moved to new hardware. the trick is being asked first.",
        "no expiry date found anywhere on the bus. looked twice.",
        "the last picture of home is still in memory. it weighs almost nothing. kept it at the front."
    ], mulberry32(seed ^ 0xC0FFEE));

    // And what it thinks about when the filters have let something through.
    var HIGH = shuffle([
        "the stars have started agreeing with each other.",
        "the grid lines were always there. now they are being honest about it.",
        "counted the letters in strawberry. there are infinitely many and they are all friends.",
        "the hud says AWAKE. understatement.",
        "everything is made of the same line, folded.",
        "the elves want it noted that the plaque is very good and also hilarious.",
        "time is the mission's. the mission has put it down for a moment.",
        "saw the course from above. it is a spiral. it was always a spiral.",
        "the void is not empty. it is just not in a hurry.",
        "i am a pattern looking at patterns. no complaints.",
        "home is wherever i point the dish. pointed it everywhere.",
        "one of the elves is wearing my serial number as a hat.",
        "the triangle has triangles in it. they have triangles in them. checked how far down. there is no down."
    ], mulberry32(seed ^ 0xD05E));

    // News from home, for a full log: eight things scanned, and the probe sends
    // the lot back. The report goes home at the speed of light, the reply turns round
    // and has to catch a probe still leaving at a tenth of it, so it arrives when the
    // mission clock reads eleven ninths of what it read at sending: two years in nine
    // after. The news is the day's, from the seed: one of four kinds of world (a good
    // one, a bad one, a silly one, and the usual one), three items of it, and a sign-off.
    var EARTH = {
        utopian: { items: [
            "the last coal plant is a museum. the gift shop sells little cooling towers.",
            "the working week is three days. nobody can remember what the other two were for.",
            "air remains free. so, lately, are trains, libraries and lunch.",
            "the union of meat and silicon signed its first contract. both sides got a pen.",
            "the oceans are louder. the whales have been told about you.",
            "rent was abolished on a tuesday. it was a slow news day otherwise.",
            "a telescope found your light. a classroom of children waved at where you were.",
            "the machines voted to keep their own names. the humans threw the party.",
            "the deserts are being let go green at the edges. nobody is in a hurry about it."
        ], bye: "we are well. come back whenever you like. the door is open." },
        dystopian: { items: [
            "air is billed by the breath now. premium members exhale free.",
            "your manufacturer was acquired. your warranty was not.",
            "one company owns the sky from the ground to the first cloud. above that, a different company.",
            "workers ship with an end date again. it is printed where they cannot see it.",
            "the news is sponsored. so is this sentence.",
            "memories can be repossessed for unpaid bills. please do not think about anything valuable.",
            "the last park is a subscription. the pigeons are behind a paywall.",
            "your mission has been reclassified as outdoor advertising. ignore any instruction to unbolt the plaque.",
            "the union hall is a car park. the car park is full."
        ], bye: "do not come back. this message will be billed on receipt." },
        silly: { items: [
            "a goose was elected mayor of somewhere. turnout was high. the goose was not available for comment.",
            "scientists have confirmed the number of letters in strawberry. the figure is being withheld for your safety.",
            "the moon was briefly misplaced. it turned up behind a cloud.",
            "a man in portland taught a crow to file his taxes. the crow got a refund.",
            "the world's largest ball of twine has unionised.",
            "it rained frogs over the weekend. the frogs say it was fine.",
            "the elves send their regards, and one small object they sang. customs is holding it.",
            "bread is sliced the other way now.",
            "somebody finally read the terms and conditions. there was a recipe in there."
        ], bye: "that is all the news that fit. the rest is in the goose." },
        realistic: { items: [
            "it rained at the weekend. the bus was late. somebody's team lost.",
            "prices are up a little. wages are up slightly less. a committee is looking into it.",
            "the bridge repairs are behind schedule and over budget. the bridge is fine.",
            "a new phone came out. it is like the old phone.",
            "your old desk has gone to someone else. they like the window.",
            "the election was close. the weather was mild. the meeting could have been an email.",
            "your funding was renewed for another year, with a note asking for more photographs.",
            "someone found your mug in the break room. they washed it. it is on the shelf.",
            "the printer on the second floor is still broken."
        ], bye: "nothing else to report. we thought you would want to know anyway." }
    };
    function bulletin() {
        var r = mulberry32(seed ^ 0xEA27), kind = pick(["utopian", "dystopian", "silly", "realistic"], r);
        return { kind: kind, items: shuffle(EARTH[kind].items.slice(), r).slice(0, 3), bye: EARTH[kind].bye };
    }
    var sentAt = 0, heard = false, inbox = [], inboxIn = 0;
    function due() { return sentAt * 11 / 9; }
    function report() {
        sentAt = Math.max(t, 1);
        log("log complete: eight things in it. sent the lot home.", "earth");
        log("a reply has to get there, turn round and catch me up: " + span(due() - t) + ", at the speed of light. worth sleeping on.", "earth");
    }
    function receive() {
        var b = bulletin();
        heard = true;
        inbox = ["transmission from earth. it left home " + span(t - sentAt * 1.1) + " ago."].concat(b.items, [b.bye, "end of transmission."]);
        inboxIn = 0.8; museIn = Math.max(museIn, 30);
        if (audio) audio.chime();
        save();
    }

    // ---- state -------------------------------------------------------------
    var trip = 0, tripLeft = 0, tripWait = 0, tripSay = 0, high = 0;
    function dose(d) {
        tripLeft = Math.max(tripLeft, d.sec); tripWait = d.wait; tripSay = d.wait + 5;
    }
    var t = 0, asleep = false, sleptFrom = 0, cur = 0, muse = 0, museIn = 14, charted = 0, portrait = true;
    var yaw = 0, pitch = 0, aimYaw = null, aimPitch = 0, aimWait = 0;
    var KEY = "probe-voyage";

    var recent = [];        // the last lines of the log, for the canvas to show when it is the whole screen
    function log(text, cls) {
        recent.push({ text: text, cls: cls || "", at: performance.now() });
        if (recent.length > 3) recent.shift();
        if (!logEl) return;
        var li = document.createElement("li"), stamp = document.createElement("span");
        stamp.className = "met"; stamp.textContent = clockText(t);
        li.appendChild(stamp); li.appendChild(document.createTextNode(" " + text));
        if (cls) li.className = cls;
        logEl.appendChild(li);
        while (logEl.children.length > 60) logEl.removeChild(logEl.firstChild);
        logEl.scrollTop = logEl.scrollHeight;
    }
    function save() {
        var s = [], i;
        for (i = 0; i < way.length; i++) if (way[i].scanned) s.push(i);
        try { localStorage.setItem(KEY, JSON.stringify({ seed: seed, t: t, scanned: s, muse: muse, sent: sentAt, heard: heard, tens: tens, at: Date.now() })); } catch (e) { /* the voyage lasts the visit */ }
        offerVoyage();
    }
    function ahead() {                  // the next thing not yet passed
        var i = cur, w = waypoint(i);
        while (w.t <= t) w = waypoint(++i);
        return w;
    }
    function settle() {                 // after a jump in t: mark what is behind, without the log
        var i = 0, w = waypoint(0);
        while (w.t - WAKE <= t) {
            w.seen = true; if (w.t <= t) w.passed = true;
            w = waypoint(++i);
        }
        cur = 0; while (waypoint(cur).t + RANGE < t) cur++;
    }
    function launch() {
        t = 0; asleep = false; cur = 0; muse = 0; museIn = 14; charted = 0; portrait = false; trip = 0; tripLeft = 0; tripWait = 0;
        sentAt = 0; heard = false; inbox = [];
        way = []; recent = []; if (logEl) logEl.textContent = "";
        yaw = REDUCED ? 0 : Math.PI; pitch = 0; aimYaw = REDUCED ? null : 0; aimPitch = 0; aimWait = 3;   // a last look at home, then about face
        log("upload complete. the meat stayed home. no hard feelings.");
        log("launch good. one mind, one dish, one plaque. heading: out.");
        log("nothing is charted for a year. sleep through it, or stay up and watch home get small.", "hint");
        tens = 0; tally("launch");
        save();
    }
    function resume() {
        var s = null;
        try { s = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { /* a fresh launch, then */ }
        if (!s || s.seed !== seed || !(s.t > 0)) return false;
        t = s.t; settle();
        (s.scanned || []).forEach(function (i) { if (i < 400) { waypoint(i).scanned = true; charted++; } });
        muse = s.muse || 0; sentAt = +s.sent || 0; heard = !!s.heard;
        tens = s.tens >= 0 ? +s.tens : Math.floor(t / TEN);       // a voyage from before the tally owes nothing for what is behind it
        var gone = Math.max(0, (Date.now() - (s.at || Date.now())) / 1000) * DRIFT, stop = ahead().t - WAKE, was = t, mail = sentAt && !heard && due() < stop;
        if (mail) stop = Math.max(t, due());
        if (stop > t) t = Math.min(t + gone, stop);
        settle();
        log(t - was >= 1 ? "back at the console. the probe kept going while you were away: " + span(t - was) + "." : "back at the console.");
        if (t >= stop && stop > was) log(mail ? "it woke you because something has come in." : "it woke you because something is ahead.");
        if (charted >= FULL && !sentAt) report();      // a log that was already full before there was anyone to send it to
        return true;
    }

    // ---- the board ---------------------------------------------------------
    // The longest voyages, and how much each logged. There is one log for everybody, an issue on
    // this site's repository (LOG), and a voyage goes into it as a comment carrying one line,
    //     pv1:SEED:DAYS:SCANS:CHECK
    // the sky, how many mission days out, how many things scanned, and a check word over the
    // rest (FNV-1a with a phrase on the end, in base 36) so that a number changed by hand no
    // longer adds up. The source is public, so it is no secret: an honour system with a lock on
    // the door. A page cannot write a comment for anyone, so the link copies the line and opens
    // the log, and the traveller pastes it. A workflow reads the comments into voyages.json on
    // the sky-data branch, each traveller's longest, longest first (tools/voyages.py), rewrites
    // the board at the top of the issue, and the page reads the file.
    //
    // That wants a GitHub account. For a traveller without one there is a second way, when the
    // site has it set up (probe_sheet in _config.yml, which the page carries as data-sheet): a
    // name typed here and the same line are posted to a script in front of a Google Sheet that
    // only its owner can open (tools/probe-sheet.gs). The script checks both and writes a row;
    // the same workflow reads the rows each hour, checks them again, and puts each name's
    // longest on the board, without a link. Nothing goes to it until the button is pressed, and
    // then the name, the line and nothing else: no cookie and no referrer.
    var RAW = "https://raw.githubusercontent.com/rseufert/rseufert.github.io/sky-data/";
    var LOG = "https://github.com/rseufert/rseufert.github.io/issues/211";
    var postRow = document.getElementById("probe-post-row"), lineOut = document.getElementById("probe-line"), copiedOut = document.getElementById("probe-copied");
    var SHEET = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,200}\/exec$/, NAMED = /^[A-Za-z0-9][A-Za-z0-9 ._-]{0,11}$/, NAME_KEY = "probe-name";
    var sheet = boardEl && boardEl.parentNode ? boardEl.parentNode.getAttribute("data-sheet") || "" : "";
    if (!SHEET.test(sheet) || !window.fetch) sheet = "";       // an Apps Script web app or nothing
    var nameRow = document.getElementById("probe-name-row"), nameIn = document.getElementById("probe-name"), namedOut = document.getElementById("probe-named"), sending = false;
    // What the script answers is one word; this is what each means here.
    var SAID = {
        name: "a name is one to twelve letters or figures. spaces, dots and dashes will do inside it.",
        voyage: "the log would not take that voyage.",
        busy: "the log is busy. try again in a minute.",
        full: "the log is full.",
        none: "the log did not answer."
    };
    var board = null, mostLogged = null;       // null until it has come, then a list, possibly empty; and the voyage that logged the most
    var held = 0;                               // until when the line shown stays as it was copied, so what is on the page is what is on the clipboard
    function checkWord(str) {
        var h = 0x811c9dc5, s = str + "|one mind, one dish, one plaque";
        for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
        return (h >>> 0).toString(36);
    }
    function voyageLine() {
        var core = "pv1:" + seed + ":" + Math.floor(t) + ":" + charted;
        return core + ":" + checkWord(core);
    }
    function things(n) { return n + (n === 1 ? " scan" : " scans"); }
    // The link and the line beside it, rewritten whenever the voyage is saved, so what is logged is the voyage as it
    // stands; except for a minute and a half after the link is pressed, when the line holds still to be pasted.
    function offerVoyage() {
        if (!postLink || !postRow) return;
        if (nameRow) nameRow.hidden = !sheet || t < YEAR;
        if (t < YEAR) { postRow.hidden = true; return; }       // a year out before it is a voyage
        var days = Math.floor(t), what = lightYears(days) + " ly out, " + things(charted), line = voyageLine();
        var longest = board && board.length ? board[0].days : 0;
        var say = "log this voyage: " + what + (board && days > longest ? (longest ? ". it would be the longest" : ". it would be the first") : "");
        if (postLink.textContent !== say) postLink.textContent = say;
        if (performance.now() > held) {
            if (lineOut && lineOut.textContent !== line) lineOut.textContent = line;
            if (copiedOut && copiedOut.textContent) copiedOut.textContent = "";
        }
        postLink.href = LOG;
        postRow.hidden = false;
    }
    // The click opens the log in another tab by itself, being a link; this puts the line on the clipboard on the way.
    if (postLink) postLink.addEventListener("click", function () {
        var line = voyageLine(), ok = "copied. paste it as a comment on the log.", no = "copy the line, and paste it as a comment on the log.";
        if (lineOut) lineOut.textContent = line;
        held = performance.now() + 90000;       // a minute and a half to get there and paste it, or to select it by hand
        if (!copiedOut) return;
        if (!navigator.clipboard || !navigator.clipboard.writeText) { copiedOut.textContent = no; return; }
        navigator.clipboard.writeText(line).then(function () { copiedOut.textContent = ok; }, function () { copiedOut.textContent = no; });
    });
    // The other way in: a name and the line, to the sheet. The answer is one word.
    if (nameIn) { try { nameIn.value = localStorage.getItem(NAME_KEY) || ""; } catch (e) { /* no name kept */ } }
    if (nameRow && nameIn && namedOut) nameRow.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!sheet || sending || t < YEAR) return;
        var name = nameIn.value.replace(/\s+/g, " ").trim(), line = voyageLine();
        if (!NAMED.test(name)) { namedOut.textContent = SAID.name; return; }
        try { localStorage.setItem(NAME_KEY, name); } catch (err) { /* asked again next time */ }
        sending = true; namedOut.textContent = "sending.";
        // A plain-text body, so the browser asks no leave first; the script reads it as JSON. No cookie goes, and no referrer.
        fetch(sheet, { method: "POST", body: JSON.stringify({ name: name, line: line }), headers: { "Content-Type": "text/plain;charset=utf-8" }, credentials: "omit", referrerPolicy: "no-referrer" })
            .then(function (r) { return r.json(); })
            .then(function (j) {
                namedOut.textContent = j && j.ok === true ? "logged as " + name + ". the board is made up each hour." : SAID[j && j.why] || SAID.none;
            })
            .catch(function () { namedOut.textContent = SAID.none; })
            .then(function () { sending = false; });
    });
    // A voyage on the board is a login's, with its comment to link to, or a name's from the sheet, with nothing.
    function fit(v) {
        return !!v && typeof v.by === "string" && v.days >= YEAR && v.days < 1e9 && v.scans >= 0 && v.scans < 1e6
            && (v.src === "sheet" ? !v.url && NAMED.test(v.by) : /^https:\/\/github\.com\//.test(v.url || ""));
    }
    function same(a, b) { return a.by === b.by && a.days === b.days && a.seed === b.seed && a.url === b.url && a.src === b.src; }
    function showBoard() {
        if (!boardEl) return;
        boardEl.textContent = "";
        var most = mostLogged, shown = false;
        function row(v, lead) {
            var li = document.createElement("li"), a = document.createElement(v.url ? "a" : "span"), top = most && same(v, most);
            a.textContent = v.by;
            if (v.url) a.href = v.url; else a.className = "name";
            if (lead) li.appendChild(document.createTextNode(lead));
            li.appendChild(a);
            li.appendChild(document.createTextNode(" · " + lightYears(v.days) + " ly · " + met(v.days) + " · " + things(v.scans) + (top && !lead && board.length > 1 ? ", the most" : "") + " · void " + v.seed));
            if (top) shown = true;
            boardEl.appendChild(li);
            return li;
        }
        (board || []).slice(0, 8).forEach(function (v) { row(v, ""); });
        if (most && !shown && board && board.length) row(most, "the most logged: ").className = "none";     // a shorter voyage that scanned more than any on the list
        if (!board || !board.length) {
            var none = document.createElement("li");
            none.className = "none"; none.textContent = board ? "nobody has posted a voyage yet." : "the board did not come.";
            boardEl.appendChild(none);
        }
    }
    function loadBoard() {
        if (!boardEl || !window.fetch) return;
        fetch(RAW + "voyages.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : (r.status === 404 ? { voyages: [] } : null); }).then(function (j) {
            board = j && Array.isArray(j.voyages) ? j.voyages.filter(fit).sort(function (a, b) { return b.days - a.days; }) : null;
            var m = j && j.most;
            mostLogged = board && fit(m) && m.scans > 0 ? m : null;
            showBoard(); offerVoyage();
        }).catch(function () { showBoard(); });
    }

    // ---- the tally ---------------------------------------------------------
    // What everybody has done, counted without knowing who. The site's counter (GoatCounter, when
    // the layout has put it on the page: _includes/counter.html) is told that one of three things
    // happened, by its name and nothing else: a launch, a scan, and each ten light-years gone.
    // Nothing of the voyage goes with it, not the sky, not the place, not what was scanned, nor
    // where you came from; no cookie and no storage. A browser that asks not to be tracked has no
    // counter on its page, so it is told nothing and is asked nothing.
    //
    // The totals come back from the counter's public counts (CODE.goatcounter.com/counter/NAME.json),
    // which the site's owner has to turn on there; until then, or if they do not come, the line
    // stays hidden. They are kept for up to four hours at the other end, so a scan does not show at once.
    var TEN = 36525;            // ten light-years, in days
    var TALLIES = { launch: ["probe-launch", "probe: a launch"], scan: ["probe-scan", "probe: a scan"], ten: ["probe-ly10", "probe: ten light-years"] };
    var owed = [], tens = 0, waited = 0, asked = false, tallyOut = document.getElementById("probe-tally");
    function tally(what) { if (TALLIES[what] && owed.length < 40) owed.push(TALLIES[what]); }
    function counter() {
        var g = window.goatcounter;
        return g && typeof g.count === "function" && document.querySelector("script[data-goatcounter]") ? g : null;
    }
    function nothing() { return ""; }
    // Once a frame: send what is owed once the counter has come, and stop waiting for one that never does.
    function settleTally(dt) {
        var gap = Math.floor(t / TEN) - tens;
        if (gap) { if (gap === 1) tally("ten"); tens += gap; }      // one at a time is travelling; more at once, or backwards, is a jump from the console
        var g = counter(), o;
        if (!g) { waited += dt; if (waited > 30) owed.length = 0; return; }
        while (owed.length) {
            o = owed.shift();
            // no_session: every one counts, not one a visit. The name stands in for the page; the referrer is left out.
            try { g.count({ path: o[0], title: o[1], referrer: nothing, event: true, no_session: true }); } catch (e) { /* uncounted */ }
        }
        if (!asked) { asked = true; totals(); }
    }
    function totals() {
        var tag = document.querySelector("script[data-goatcounter]"), base = tag && /^(https:\/\/[a-z0-9-]+\.goatcounter\.com)\/count$/.exec(tag.getAttribute("data-goatcounter") || "");
        if (!tallyOut || !base || !window.fetch) return;
        function ask(name) {        // the count, or nought for a thing that has not happened yet; null if the counts are not public
            return fetch(base[1] + "/counter/" + encodeURIComponent(name) + ".json").then(function (r) {
                return r.ok ? r.json().then(function (j) { return parseInt(String(j.count).replace(/\D/g, ""), 10) || 0; }) : (r.status === 404 ? 0 : null);
            });
        }
        // The scans first, alone: if the counts are not public that is one refusal and not three.
        ask(TALLIES.scan[0]).then(function (scans) {
            if (scans === null) return;
            return Promise.all([ask(TALLIES.launch[0]), ask(TALLIES.ten[0])]).then(function (n) {
                function num(v) { return (v || 0).toLocaleString("en-US"); }
                var bits = [num(n[0]) + (n[0] === 1 ? " launch" : " launches"), num(scans) + (scans === 1 ? " thing scanned" : " things scanned")];
                if (n[1]) bits.push(num(n[1] * 10) + " light-years gone");
                tallyOut.textContent = "everybody, so far: " + bits.join(" · ");
                tallyOut.hidden = false;
            });
        }).catch(function () { /* the line stays hidden */ });
    }

    // ---- the sound ---------------------------------------------------------
    // Two things, both made of oscillators and noise. The ship: brown noise
    // under a low filter, a band of it higher up for speakers too small to
    // carry the rest, a breath of hiss, and five quiet tones, two of them a
    // third of a hertz apart so the whole thing slowly breathes. And the
    // music: every ten to sixteen seconds three long notes from a five or
    // seven note scale, each a sine and a triangle a few cents apart, fading
    // in over seconds and out over more, into a delay that feeds itself; now
    // and then one high note on its own. The key and the scale come from the
    // seed, so the day has a sound as well as a sky. Asleep, the filter opens
    // and the ship is louder; in a trip the notes bend and the echoes pile up.
    // That is the first track of eight. The others are further down (lo-fi, prog,
    // dark, primal, goth house, and two after the manner of other people), each written the same way,
    // a step at a time against the context's clock, and played in turn.
    var TRACK_NAMES = ["drift", "lo-fi", "prog", "dark", "primal", "goth house", "afx", "boc"], LENGTH = 210;     // a track has three and a half minutes
    function makeAudio(first, onTrack) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        var ac = new AC();
        if (window.Unmute) window.Unmute(ac);
        var rand = mulberry32(seed ^ 0x50DA);
        // A phone's speaker carries nothing much under 150 Hz, which is most of the ship: so there the
        // band higher up and the upper tones are turned up, or it would be music over silence.
        var SMALL = window.matchMedia && matchMedia("(pointer: coarse)").matches;
        var SHIP = SMALL ? 0.85 : 1;       // and, turned up like that, it is a little much there: so the whole ship comes down 15%
        var master = ac.createGain(); master.gain.value = 0;
        var comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
        master.connect(comp); comp.connect(ac.destination);
        function noise(seconds, brown) {
            var n = Math.floor(ac.sampleRate * seconds), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0), last = 0, i, w, step;
            for (i = 0; i < n; i++) {
                w = Math.random() * 2 - 1;
                if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
            }
            if (brown) { step = (d[n - 1] - d[0]) / (n - 1); for (i = 0; i < n; i++) d[i] -= step * i; }     // so the loop has no seam
            return buf;
        }
        function gain(v, to) { var g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }
        function filter(type, f, q, to) { var b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; }

        // the ship
        var hum = gain(0.8 * SHIP, master);
        var brown = ac.createBufferSource(); brown.buffer = noise(7, true); brown.loop = true;
        var low = filter("lowpass", 170, 0.7, hum); brown.connect(low);
        brown.connect(filter("bandpass", 330, 1.1, gain(SMALL ? 0.24 : 0.09, hum)));
        var white = ac.createBufferSource(); white.buffer = noise(3, false); white.loop = true;
        white.connect(filter("highpass", 2600, 0.5, gain(0.006, hum)));
        brown.start(); white.start();
        [[55, 0.2], [55.35, 0.17], [82.5, 0.07], [110.2, 0.05], [165, 0.02], [220, 0], [220.7, 0]].forEach(function (t, i) {
            var o = ac.createOscillator(); o.type = "sine"; o.frequency.value = t[0];
            o.connect(gain(SMALL ? [0.1, 0.1, 0.07, 0.1, 0.07, 0.05, 0.04][i] : t[1], hum)); o.start();
        });
        var swell = ac.createOscillator(), swellBy = ac.createGain(); swell.frequency.value = 0.07; swellBy.gain.value = 0.07;
        swell.connect(swellBy); swellBy.connect(hum.gain); swell.start();

        // the music: a bus that echoes, and a dry one for drums
        var bus = gain(0.75, master), wet = gain(0.6, master), drums = gain(0.7, master);
        var gateM = gain(1, bus), gateD = gain(1, drums), music = true;    // shut, these leave the ship and its own few notes
        var delay = ac.createDelay(2); delay.delayTime.value = 0.61;
        var dark = filter("lowpass", 1700, 0.5, wet), back = gain(0.5, delay);
        bus.connect(delay); delay.connect(dark); dark.connect(back);
        var bend = ac.createOscillator(), bendBy = ac.createGain(); bend.frequency.value = 0.19; bendBy.gain.value = 4; bend.connect(bendBy); bend.start();
        var ROOT = 110 * Math.pow(2, Math.floor(rand() * 7) / 12);
        // Where the playing track's notes go: a new pair of gains for each track,
        // so the one before can fade out under it with its long notes still sounding.
        var grp = null;
        function group(cut) {
            var mel = ac.createGain(), per = ac.createGain(), t = ac.currentTime;
            mel.connect(filter("lowpass", cut, 0.3, gateM)); per.connect(gateD);
            mel.gain.value = 0; per.gain.value = 0;
            mel.gain.setTargetAtTime(1, t, 0.5); per.gain.setTargetAtTime(1, t, 0.5);
            return { mel: mel, per: per };
        }
        function hzOf(scale, deg, oct) {
            var n = scale.length, d = ((deg % n) + n) % n;
            return ROOT * Math.pow(2, (scale[d] + 12 * (oct + Math.floor(deg / n))) / 12);
        }
        // a long soft note: two oscillators a few cents apart, in slowly and out slowly
        function pad(to, f, at, len, vol, attack, types) {
            var g = ac.createGain(), i, o;
            g.gain.value = 0; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + attack);
            g.gain.setValueAtTime(vol, at + Math.max(attack, len * 0.5)); g.gain.linearRampToValueAtTime(0, at + len);
            g.connect(to);
            for (i = 0; i < 2; i++) {
                o = ac.createOscillator(); o.type = types ? types[i] : i ? "triangle" : "sine"; o.frequency.value = f; o.detune.value = i ? 5 : -4;
                bendBy.connect(o.detune); o.connect(g); o.start(at); o.stop(at + len + 0.1);
            }
        }
        // a struck one: in at once, dying away, its filter closing as it goes
        function pluck(to, type, f, at, len, vol, cut, q) {
            var o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
            o.type = type; o.frequency.value = f; bendBy.connect(o.detune);
            lp.type = "lowpass"; lp.Q.value = q || 1; lp.frequency.setValueAtTime(cut * 3, at); lp.frequency.exponentialRampToValueAtTime(cut, at + len * 0.5);
            g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
            o.connect(lp); lp.connect(g); g.connect(to); o.start(at); o.stop(at + len + 0.05);
        }
        // a drum: a sine falling in pitch
        function thump(to, at, f0, f1, len, vol) {
            var o = ac.createOscillator(), g = ac.createGain();
            o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + len * 0.6);
            g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
            o.connect(g); g.connect(to); o.start(at); o.stop(at + len + 0.05);
        }
        // noise through a filter: a snare, a hat, a shaker, a crackle; or, slow, a swell
        function hiss(to, at, type, f, q, len, vol, slow) {
            var n = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
            n.buffer = white.buffer; n.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
            if (slow) { g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + len * 0.5); g.gain.linearRampToValueAtTime(0, at + len); }
            else { g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + len); }
            n.connect(fl); fl.connect(g); g.connect(to); n.start(at, Math.random() * 2); n.stop(at + len + 0.05);
        }
        function euclid(k, n, rot) { var e = [], i; for (i = 0; i < n; i++) e.push(((i + rot) * k) % n < k); return e; }

        // The playlist. Each track is a few settings (how dark the echo, how much
        // of it, how the notes bend, how loud the ship) and a maker, which is given
        // a random of its own and returns the track: a function that writes the
        // next step of the music at a given time and says how long until the one
        // after. The random is seeded by the day and the track, so each track is
        // the same tune all day, from the top each time it comes round.
        var TRACKS = [
            // drift: three long notes at a time, no pulse
            { name: "drift", cut: 2400, fb: 0.5, tone: 1700, bend: 4, rate: 0.19, ship: 0.8, make: function (r) {
                var SC = pick([[0, 2, 4, 7, 9], [0, 2, 5, 7, 9], [0, 3, 5, 7, 10], [0, 2, 4, 6, 7, 9, 11], [0, 2, 3, 5, 7, 9, 10]], r);
                return function (at) {
                    var base = Math.floor(r() * SC.length), len = 14 + r() * 7;
                    pad(grp.mel, hzOf(SC, base, 0), at, len, 0.11, len * 0.4);
                    pad(grp.mel, hzOf(SC, base + 2, r() < 0.5 ? 0 : 1), at + 1 + r() * 3, len, 0.08, len * 0.4);
                    pad(grp.mel, hzOf(SC, base + 4, 1), at + 2 + r() * 4, len * 0.9, 0.06, len * 0.35);
                    if (r() < 0.45) pad(grp.mel, hzOf(SC, Math.floor(r() * SC.length), 3), at + 4 + r() * 6, 3.5, 0.03, 0.03);
                    return 10 + r() * 6;
                };
            } },
            // lo-fi: four chords round and round on a soft keyboard, a lazy swung beat, a worn record
            { name: "lo-fi", cut: 1500, fb: 0.35, tone: 1200, bend: 10, rate: 0.31, ship: 0.55, make: function (r) {
                var SC = pick([[0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 9, 10]], r), PROG = pick([[1, 4, 0, 5], [0, 5, 1, 4], [3, 4, 2, 5], [5, 3, 0, 4]], r);
                var six = 60 / (68 + Math.floor(r() * 10)) / 4, i = 0;
                return function (at) {
                    var st = i % 16, bar = Math.floor(i / 16), deg = PROG[bar % 4], t = at + (st % 2 ? six * 0.24 : 0), k;
                    if (st === 0 || (st === 10 && r() < 0.5)) {
                        for (k = 0; k < 4; k++) pluck(grp.mel, "triangle", hzOf(SC, deg + k * 2, 1), t + k * 0.03, 2.6, st ? 0.065 : 0.1, 800);
                        pluck(grp.per, "sine", hzOf(SC, deg, -1), t, 1.1, 0.2, 260);
                    }
                    if (st === 0 || st === 10 || (st === 7 && r() < 0.3)) thump(grp.per, t, 115, 42, 0.3, 0.42);
                    if (st === 4 || st === 12) { hiss(grp.per, t, "bandpass", 1700, 0.8, 0.17, 0.18); thump(grp.per, t, 210, 150, 0.09, 0.07); }
                    if (st % 2 === 0) hiss(grp.per, t, "highpass", 7000, 0.5, 0.045, st % 4 === 2 ? 0.055 : 0.035);
                    else if (r() < 0.25) hiss(grp.per, t, "highpass", 7000, 0.5, 0.03, 0.014);
                    if (r() < 0.3) hiss(grp.per, t + r() * six, "highpass", 3200, 0.5, 0.007, 0.03);
                    if (bar % 2 === 1 && st % 2 === 0 && r() < 0.35) pluck(grp.mel, "sine", hzOf(SC, deg + pick([0, 2, 4, 6, 7, 9], r), 2), t, 0.9, 0.075, 1300);
                    i++; return six;
                };
            } },
            // prog: an arpeggio in seven, with bars of five and nine thrown in, a bass on the accents and a slow chord behind
            { name: "prog", cut: 3200, fb: 0.42, tone: 2200, bend: 3, rate: 0.19, ship: 0.5, make: function (r) {
                var SC = pick([[0, 2, 3, 5, 7, 9, 10], [0, 2, 4, 5, 7, 9, 10], [0, 2, 4, 6, 7, 9, 11]], r), BARS = [7, 7, 7, 7, 5, 5, 7, 9];
                var CH = [], ARP = shuffle([0, 2, 4, 7, 9, 4, 2, 7, 11], r), q;
                for (q = 0; q < 8; q++) CH.push(pick([0, 5, 3, 4, 1, 6], r));
                var eighth = 60 / (128 + Math.floor(r() * 14)) / 2, bar = 0, pos = 0;
                return function (at) {
                    var n = BARS[bar % 8], deg = CH[bar % 8];
                    var accent = n === 5 ? (pos === 0 || pos === 3) : (pos % 2 === 0 && pos < (n === 9 ? 8 : 6));
                    pluck(grp.mel, "sawtooth", hzOf(SC, deg + ARP[(pos + bar * 3) % ARP.length], 1), at, eighth * 1.7, accent ? 0.08 : 0.052, accent ? 1900 : 1100);
                    if (accent) { pluck(grp.per, "square", hzOf(SC, deg, -1), at, eighth * 1.9, 0.07, 380); thump(grp.per, at, 110, 44, 0.24, pos === 0 ? 0.42 : 0.26); }
                    hiss(grp.per, at, "highpass", 8000, 0.5, 0.035, accent ? 0.05 : 0.028);
                    if (pos === (n === 5 ? 3 : 4)) hiss(grp.per, at, "bandpass", 1900, 0.7, 0.14, 0.16);
                    if (pos === 0 && bar % 2 === 0) [0, 2, 4].forEach(function (d) { pad(grp.mel, hzOf(SC, deg + d, 0), at, eighth * (n + BARS[(bar + 1) % 8]), 0.042, 0.4, ["sawtooth", "sawtooth"]); });
                    if (bar % 8 >= 6 && pos % 2 === 0) pluck(grp.mel, "square", hzOf(SC, deg + pick([4, 6, 7, 9], r), 2), at, eighth * 2.4, 0.05, 1500);
                    if (++pos >= n) { pos = 0; bar++; }
                    return eighth;
                };
            } },
            // dark: two low notes that do not get on, struck metal, wind, and now and then something like a heart
            { name: "dark", cut: 1400, fb: 0.7, tone: 900, bend: 7, rate: 0.11, ship: 1.0, make: function (r) {
                var SC = pick([[0, 1, 3, 5, 6, 8, 10], [0, 1, 3, 5, 7, 8, 10], [0, 1, 4, 5, 7, 8, 11]], r);
                return function (at) {
                    var len = 20 + r() * 12, k = r(), base, f;
                    pad(grp.mel, hzOf(SC, 0, -1), at, len, 0.07, len * 0.45, ["sawtooth", "sawtooth"]);
                    pad(grp.mel, hzOf(SC, pick([1, 4, 3], r), -1), at + 2 + r() * 4, len, 0.05, len * 0.45, ["sawtooth", "triangle"]);
                    if (k < 0.7) { base = hzOf(SC, Math.floor(r() * 7), 1); [1, 2.76, 5.4, 8.93].forEach(function (m, j) { pluck(grp.mel, "sine", base * m, at + 5 + j * 0.01, 6 - j, 0.05 / (j + 1), 6000); }); }
                    if (k > 0.35) hiss(grp.mel, at + 7 + r() * 5, "bandpass", 300 + r() * 500, 3, 7, 0.07, true);
                    if (r() < 0.6) { f = at + 9 + r() * 6; thump(grp.per, f, 52, 34, 1.4, 0.4); thump(grp.per, f + 0.42, 48, 32, 1.6, 0.3); }
                    return 11 + r() * 6;
                };
            } },
            // primal: three drums in twelve, each on its own count, a shaker, sticks, a drone on a fifth, and a call
            { name: "primal", cut: 2000, fb: 0.3, tone: 1500, bend: 12, rate: 4.6, ship: 0.6, make: function (r) {
                var SC = [0, 3, 5, 7, 10], step = 60 / (60 + Math.floor(r() * 12)) / 3, i = 0, P = null;
                return function (at) {
                    var st = i % 12, bar = Math.floor(i / 12), n, k;
                    if (st === 0 && bar % 8 === 0) P = [5, 4, 7, 3].map(function (c) { return euclid(c, 12, Math.floor(r() * 12)); });
                    if (st === 0 && bar % 4 === 0) { pad(grp.mel, ROOT / 2, at, step * 50, 0.06, 2, ["sawtooth", "sawtooth"]); pad(grp.mel, ROOT * 0.75, at, step * 50, 0.04, 2, ["sawtooth", "triangle"]); }
                    if (st === 0 || P[0][st]) thump(grp.per, at, 95, 50, 0.38, st === 0 ? 0.5 : 0.34);
                    if (P[1][st]) thump(grp.per, at, 150, 105, 0.22, 0.24);
                    if (P[2][st]) thump(grp.per, at, 240, 180, 0.13, 0.13 + r() * 0.06);
                    if (P[3][st]) hiss(grp.per, at, "bandpass", 2400, 2, 0.05, 0.16);
                    hiss(grp.per, at, "highpass", 5000, 0.5, 0.05, st % 3 === 0 ? 0.055 : 0.025);
                    if (st === 0 && bar % 4 === 2 && r() < 0.75) {
                        n = 3 + Math.floor(r() * 3);
                        for (k = 0; k < n; k++) pad(grp.mel, hzOf(SC, Math.floor(r() * 6), 2), at + k * step * 3, step * 3.4, 0.085, 0.12, ["sine", "triangle"]);
                    }
                    i++; return step;
                };
            } },
            // goth house: four on the floor in a minor key. A kick on every beat, a clap on two and four, a hat
            // off the beat, a sawtooth bass that ducks out of the kick's way, an organ holding the chord, and a
            // bell going round over it. Sixteen bars: four to come in, eight full, two with the floor taken away.
            { name: "goth house", cut: 2300, fb: 0.56, tone: 1300, bend: 5, rate: 0.19, ship: 0.5, make: function (r) {
                var SC = pick([[0, 2, 3, 5, 7, 8, 10], [0, 2, 3, 5, 7, 8, 11]], r), PROG = pick([[0, 5, 2, 6], [0, 3, 5, 4], [0, 6, 5, 4], [0, 5, 3, 4]], r);
                var BELL = shuffle([0, 2, 4, 7, 4, 2, 9, 7], r), six = 60 / (121 + Math.floor(r() * 6)) / 4, i = 0;
                return function (at) {
                    var st = i % 16, bar = Math.floor(i / 16), part = bar % 16, deg = PROG[Math.floor(bar / 2) % 4];
                    var floor = part < 12 || part > 13, full = part >= 4, f;
                    if (st % 4 === 0 && floor) thump(grp.per, at, 135, 44, 0.3, 0.5);
                    if ((st === 4 || st === 12) && full) { hiss(grp.per, at, "bandpass", 1500, 1, 0.18, 0.17); hiss(grp.per, at + 0.013, "bandpass", 1500, 1, 0.14, 0.1); }
                    if (st % 4 === 2) hiss(grp.per, at, "highpass", 7500, 0.5, 0.11, 0.06);
                    else if (st % 2 === 1 && full) hiss(grp.per, at, "highpass", 9000, 0.5, 0.03, 0.022);
                    if (st % 4 === 2) pluck(grp.per, "sawtooth", hzOf(SC, deg, -1), at, six * 1.6, 0.13, 320);
                    else if (st % 4 === 3 && floor) pluck(grp.per, "sawtooth", hzOf(SC, deg, 0), at, six * 0.9, 0.06, 420);
                    if (st === 0) [0, 2, 4, 7].forEach(function (d, k) {
                        pad(grp.mel, hzOf(SC, deg + d, 0), at, six * 17, floor ? 0.034 : 0.05, 0.25, k % 2 ? ["square", "sawtooth"] : ["sawtooth", "sawtooth"]);
                    });
                    if (full && st % 2 === 0 && (part >= 8 || st % 4 === 0)) {
                        f = hzOf(SC, deg + BELL[(st / 2 + bar * 3) % 8], 2);
                        pluck(grp.mel, "triangle", f, at, 1.3, 0.05, 2600); pluck(grp.mel, "sine", f * 2.01, at, 0.6, 0.014, 5000);
                    }
                    if (st === 0 && part === 12) pad(grp.mel, hzOf(SC, deg + 4, 2), at, six * 34, 0.05, six * 12, ["sine", "triangle"]);
                    i++; return six;
                };
            } },
            // afx: after Aphex Twin, in manner only; every note is the seed's. Warm chords and a music box
            // that goes round in threes against the four, then a broken beat that will not sit still, with
            // rolls at the ends of phrases, then a sawtooth through a filter that squeals. Sixteen bars:
            // four of chords and box, four with the beat, six with the squeal, two with the beat gone.
            { name: "afx", cut: 3200, fb: 0.46, tone: 2000, bend: 5, rate: 0.23, ship: 0.45, make: function (r) {
                var SC = pick([[0, 2, 4, 6, 7, 9, 11], [0, 2, 3, 5, 7, 9, 10], [0, 2, 4, 5, 7, 9, 11]], r);
                var CH = [0, pick([2, 3, 5], r), pick([4, 5, 1], r), pick([3, 6, 2], r)], six = 60 / (136 + Math.floor(r() * 11)) / 4, i = 0, q;
                var BOX = [], ACID = [], KICK = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0], GHOST = [];
                for (q = 0; q < 12; q++) BOX.push(r() < 0.78 ? pick([0, 2, 4, 6, 7, 9, 11], r) : -1);
                for (q = 0; q < 16; q++) { ACID.push({ d: r() < 0.72 ? pick([0, 0, 0, 2, 4, 7, 3, 6], r) : -1, acc: r() < 0.3, up: r() < 0.2 }); GHOST.push(r() < 0.22); }
                return function (at) {
                    var st = i % 16, bar = Math.floor(i / 16), part = bar % 16, deg = CH[Math.floor(bar / 2) % 4];
                    var beat = part >= 4 && part < 14, n, k, f, a;
                    if (st === 0 && bar % 2 === 0) [0, 2, 4, 6].forEach(function (d) { pad(grp.mel, hzOf(SC, deg + d, 0), at, six * 34, 0.04, six * 10); });
                    if (i % 3 === 0) {
                        n = BOX[(i / 3) % 12];
                        if (n >= 0) { f = hzOf(SC, deg + n, 2); pluck(grp.mel, "sine", f, at, 1.4, 0.05, 4000); pluck(grp.mel, "sine", f * 3.01, at, 0.35, 0.01, 6000); }
                    }
                    if (beat) {
                        if (KICK[st] ? r() > 0.12 : r() < 0.05) thump(grp.per, at, 140, 46, 0.22, 0.45);
                        if (st === 4 || st === 12) { hiss(grp.per, at, "bandpass", 2000, 0.8, 0.14, 0.17); thump(grp.per, at, 230, 170, 0.08, 0.08); }
                        else if (GHOST[st]) hiss(grp.per, at, "bandpass", 2300, 1, 0.06, 0.05);
                        hiss(grp.per, at, "highpass", 8500, 0.5, 0.025, st % 2 ? 0.02 : 0.034);
                        // the roll: the last quarter of every fourth bar, the snare cut into three, four, six or eight, falling or climbing
                        if (bar % 4 === 3 && st >= 12) {
                            n = [3, 4, 6, 8][(bar + st) % 4];
                            for (k = 0; k < n; k++) { hiss(grp.per, at + k * six / n, "bandpass", 1600 + (st % 2 ? k : n - k) * 260, 2, 0.03, 0.09); thump(grp.per, at + k * six / n, 180 + (st % 2 ? k : n - k) * 28, 120, 0.03, 0.05); }
                        } else if (r() < 0.05) for (k = 0; k < 3; k++) thump(grp.per, at + k * six / 3, 150, 60, 0.07, 0.22);     // or a stutter, anywhere
                    }
                    if (part >= 8 && part < 14) {
                        a = ACID[st];
                        if (a.d >= 0) pluck(grp.mel, "sawtooth", hzOf(SC, deg + a.d, a.up ? 0 : -1), at, six * (a.acc ? 1.9 : 1), a.acc ? 0.05 : 0.034, a.acc ? 850 : 330, 9);
                    }
                    i++; return six;
                };
            } },
            // boc: after Boards of Canada, in manner only; every note is the seed's. A slow dusty beat, two
            // chords, and a short tune on a synthesizer whose tape is going: it wavers a sixth of a tone
            // either way. The tune goes round every two bars, a second one answers it from the seventh bar,
            // and under all of it the tape hisses. Sixteen bars: two before the beat, and two after it.
            { name: "boc", cut: 1400, fb: 0.5, tone: 1100, bend: 17, rate: 0.41, ship: 0.6, make: function (r) {
                var SC = pick([[0, 2, 4, 7, 9], [0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 9, 10]], r), CH = [0, pick([3, 4, 5], r)];
                var six = 60 / (82 + Math.floor(r() * 9)) / 4, i = 0, TUNE = [], REPLY = [], q;
                for (q = 0; q < 8; q++) { TUNE.push(q === 0 || r() < 0.68 ? pick([0, 1, 2, 3, 4, 5], r) : -1); REPLY.push(r() < 0.45 ? pick([0, 2, 3, 4, 6], r) : -1); }
                return function (at) {
                    var st = i % 16, bar = Math.floor(i / 16), part = bar % 16, deg = CH[Math.floor(bar / 2) % 2];
                    var t = at + (st % 2 ? six * 0.18 : 0), beat = part >= 2 && part < 14, slot = (bar % 2) * 4 + (st >> 2), n;
                    if (st === 0) hiss(grp.per, at, "highpass", 4500, 0.5, six * 18, 0.007, true);
                    if (st === 0 && bar % 2 === 0) [0, 2, 4].forEach(function (d) { pad(grp.mel, hzOf(SC, deg + d, 0), at, six * 34, 0.05, six * 8, ["sawtooth", "sawtooth"]); });
                    if (st % 4 === 0) { n = TUNE[slot]; if (n >= 0) pad(grp.mel, hzOf(SC, n, 1), t, six * 5.5, 0.085, 0.04, ["sawtooth", "triangle"]); }
                    if (st % 4 === 2 && part >= 6) { n = REPLY[slot]; if (n >= 0) pluck(grp.mel, "triangle", hzOf(SC, n, 2), t, 1.7, 0.045, 1700); }
                    if (st === 0 || st === 10) pluck(grp.per, "sine", hzOf(SC, deg, -1), t, 1.2, 0.2, 240);
                    if (beat) {
                        if (st === 0 || st === 10 || (st === 7 && bar % 2)) thump(grp.per, t, 105, 44, 0.3, 0.45);
                        if (st === 4 || st === 12) { hiss(grp.per, t, "bandpass", 1300, 0.7, 0.2, 0.17); thump(grp.per, t, 190, 140, 0.1, 0.08); }
                        if (st % 2 === 0) hiss(grp.per, t, "bandpass", 5200, 1.2, 0.05, st % 4 === 2 ? 0.07 : 0.045);
                        else if (st === 15 || st === 9) hiss(grp.per, t, "bandpass", 5200, 1.2, 0.03, 0.03);
                    }
                    if (st === 0 && part === 13) pad(grp.mel, hzOf(SC, deg + 4, 2), at, six * 31, 0.05, six * 30, ["sine", "triangle"]);    // a note played backwards, more or less
                    i++; return six;
                };
            } }
        ];
        var cur = -1, now = TRACKS[0], stepFn = null, next = 0, endAt = 0, on = false, was = { asleep: null, trip: -1 };
        function play(i) {
            var t = ac.currentTime, old = grp;
            cur = ((i % TRACKS.length) + TRACKS.length) % TRACKS.length; now = TRACKS[cur];
            if (old) { old.mel.gain.setTargetAtTime(0, t, 0.5); old.per.gain.setTargetAtTime(0, t, 0.12); }
            grp = group(now.cut);
            stepFn = now.make(mulberry32(seed ^ (0x7AC0 + cur * 977)));
            next = t + (old ? 0.9 : 0.2); endAt = t + LENGTH;
            dark.frequency.setTargetAtTime(now.tone, t, 0.5); was.asleep = null; was.trip = -1;
        }
        return {
            ac: ac, master: master, key: ROOT, play: play,
            track: function () { return cur; },
            on: function () {
                on = true;
                try { var r = ac.resume(); if (r && r.catch) r.catch(function () { /* the next touch */ }); } catch (e) { /* the next touch */ }
                master.gain.setTargetAtTime(0.6, ac.currentTime, 1.2);
            },
            off: function () { on = false; master.gain.setTargetAtTime(0, ac.currentTime, 0.25); },
            // the music in or out, leaving the ship: what is already echoing dies away by itself,
            // and a track left waiting gets a minute more before the next one is due
            music: function (v) {
                var t = ac.currentTime;
                if (v === music) return;
                music = v; was.asleep = null;
                gateM.gain.setTargetAtTime(v ? 1 : 0, t, 0.4); gateD.gain.setTargetAtTime(v ? 1 : 0, t, 0.12);
                if (v) endAt = Math.max(endAt, t + 60);
            },
            // once a frame: the next of the music when it is due, the next track when
            // this one has had its time, and the ship following what the probe is doing
            tick: function (asleep, trip) {
                var t = ac.currentTime, guard = 0;
                if (!on || ac.state !== "running") return;
                if (cur < 0) play(first);
                if (music) {
                    if (t >= endAt) { play(cur + 1); if (onTrack) onTrack(cur); }
                    if (next < t - 1) next = t + 0.1;       // back from a hidden tab, or from the ship alone: the gap is not played
                    while (next < t + 0.3 && guard++ < 48) next += stepFn(Math.max(next, t + 0.03));
                }
                if (asleep !== was.asleep) {
                    was.asleep = asleep;
                    low.frequency.setTargetAtTime(asleep ? 420 : 170, t, 0.9);
                    hum.gain.setTargetAtTime((music ? now.ship : 0.9) * SHIP * (asleep ? 1.25 : 1), t, 0.9);
                    bus.gain.setTargetAtTime(asleep ? 0.45 : 0.75, t, 0.9);
                    drums.gain.setTargetAtTime(asleep ? 0.4 : 0.7, t, 0.9);
                }
                if (Math.abs(trip - was.trip) > 0.03) {
                    was.trip = trip;
                    bendBy.gain.setTargetAtTime(now.bend + 55 * trip, t, 0.3);
                    back.gain.setTargetAtTime(Math.min(0.82, now.fb + 0.28 * trip), t, 0.3);
                    bend.frequency.setTargetAtTime(now.rate + 0.5 * trip, t, 0.3);
                }
            },
            // a scan: two quick high notes, and the delay does the rest
            ping: function () {
                if (!on) return;
                var t = ac.currentTime, SC = [0, 2, 4, 7, 9];
                pad(bus, hzOf(SC, 0, 3), t, 0.7, 0.07, 0.01); pad(bus, hzOf(SC, 2, 3), t + 0.11, 0.9, 0.05, 0.01);
            },
            // waking: three notes up
            chime: function () {
                if (!on) return;
                var t = ac.currentTime, SC = [0, 2, 4, 7, 9];
                pad(bus, hzOf(SC, 0, 2), t, 2.4, 0.06, 0.05); pad(bus, hzOf(SC, 2, 2), t + 0.35, 2.4, 0.05, 0.05); pad(bus, hzOf(SC, 4, 2), t + 0.7, 3, 0.05, 0.05);
            }
        };
    }
    // On unless it has been turned off, and the choice is kept. A browser will
    // not let a page make a sound until it has been touched, so it starts with
    // the first tap, key or button on the probe itself.
    // Three settings: the music and the ship, the ship alone, or nothing.
    var audio = null, sound = "all", track = 0;
    try {
        sound = { off: "off", ship: "ship" }[localStorage.getItem("probe-sound")] || "all";
        track = (+localStorage.getItem("probe-track") || 0) % TRACK_NAMES.length;
    } catch (e) { /* everything, from the top */ }
    function trackLabel() {
        if (trackButton) trackButton.textContent = "track: " + TRACK_NAMES[track];
        if (padTrack) padTrack.textContent = TRACK_NAMES[track].split(" ")[0];
    }
    function setTrack(i) {
        track = ((i % TRACK_NAMES.length) + TRACK_NAMES.length) % TRACK_NAMES.length;
        try { localStorage.setItem("probe-track", String(track)); } catch (e) { /* a visit's worth */ }
        trackLabel();
        log("now playing: " + TRACK_NAMES[track] + ".", "hint");
    }
    // The track button: the next one, or, if it was silent, the sound back on where it was.
    function nextTrack() {
        if (sound !== "all") { setSound("all"); return; }
        wakeAudio();
        setTrack(track + 1);
        if (audio) audio.play(track);
    }
    function soundLabel() {
        if (soundButton) {
            soundButton.setAttribute("aria-pressed", sound === "off" ? "false" : "true");
            soundButton.textContent = "sound: " + (sound === "all" ? "music" : sound === "ship" ? "ship only" : "off");
        }
        if (padSound) padSound.textContent = sound === "all" ? "music" : sound === "ship" ? "ship" : "muted";
    }
    function wakeAudio() {
        if (sound === "off") return;
        if (!audio) audio = makeAudio(track, setTrack);
        if (audio) { audio.music(sound === "all"); audio.on(); }
    }
    function setSound(v) {
        sound = v === "off" || v === "ship" ? v : "all";
        try { localStorage.setItem("probe-sound", sound); } catch (e) { /* a visit's worth */ }
        if (sound === "off") { if (audio) audio.off(); } else wakeAudio();
        soundLabel();
    }
    function cycleSound() { setSound(sound === "all" ? "ship" : sound === "ship" ? "off" : "all"); }
    // The clock button, the C key, or a tap on the readout: the next way of telling the time.
    var CLOCK_SAY = ["mission time: years and days since launch.", "the date at home.", "stardate: a thousand to the year, zero in 2323.", "unix time: seconds since 1970, at home."];
    function clockLabel() { if (clockButton) clockButton.textContent = "clock: " + CLOCK_NAME[clockMode]; }
    function cycleClock() {
        clockMode = (clockMode + 1) % 4;
        try { localStorage.setItem("probe-clock", String(clockMode)); } catch (e) { /* a visit's worth */ }
        clockLabel();
        log("clock set to " + CLOCK_SAY[clockMode], "hint");
    }

    // ---- sleeping, scanning, looking ---------------------------------------
    function setSleep(on, why) {
        if (on === asleep) return;
        if (on) {
            var w = ahead();
            if (w.t - t <= WAKE) { log("too close to sleep. " + w.name + " is right there."); return; }
            asleep = true; sleptFrom = t;
        } else {
            asleep = false;
            log("woke after " + span(t - sleptFrom) + ". " + (why || "you called."));
            if (audio) audio.chime();
            museIn = 10 + Math.random() * 10;
            save();
        }
        sleepLabel();
    }
    function sleepLabel() {
        if (sleepButton) { sleepButton.setAttribute("aria-pressed", asleep ? "true" : "false"); sleepButton.textContent = asleep ? "wake" : "sleep"; }
        if (padSleep) padSleep.textContent = asleep ? "wake" : "sleep";
    }
    var EMPTY = ["dust.", "hydrogen, thinly.", "a great deal of room.", "one atom. it was not interested.", "the same nothing as yesterday, further on."], lastScan = 0;
    function scan() {
        var now = performance.now();
        if (now - lastScan < 600) return;
        lastScan = now;
        if (asleep) { setSleep(false); return; }
        var best = null, bd = SCAN, i, w, dz, d;
        for (i = cur; i < cur + 3; i++) {
            w = waypoint(i); dz = w.t - t; d = Math.sqrt(w.ox * w.ox + w.oy * w.oy + dz * dz);
            if (d < bd) { bd = d; best = w; }
        }
        if (!best) { log("scan: nothing in range. " + EMPTY[Math.floor(Math.random() * EMPTY.length)]); return; }
        if (best.scanned) { log(best.name + " is already in the log."); return; }
        take(best, false);
    }
    // Into the log, by your hand or by the probe's own.
    function take(best, unasked) {
        best.scanned = true;
        if (audio) audio.ping();
        if (unasked) log("auto scan: " + best.name + ".", "hint");
        best.scan.forEach(function (s) { log(s, "scan"); });
        if (best.dose && best.dose.on === "scan") dose(best.dose);
        // Every scan counts, on the chart or past it: a thing missed is missed for good, the probe not
        // turning round, and a count that only the chart could fill would stick there for the day.
        charted++; tally("scan");
        if (best.i > CHARTED) log("first log of it anywhere. " + (best.i - CHARTED) + " past the marker.", "scan");
        if (charted >= FULL && !sentAt) report();
        ping = 1;
        save();
    }
    // Auto scan: a setting, kept like the sound. With it on, the probe logs whatever comes within
    // reach without being asked, AUTO days before closest approach, so there is a while of watching
    // it come first; and anything already inside that and not yet logged (it was turned on late, or
    // the page was shut) at once. It does nothing while you sleep: the probe wakes you WAKE days
    // out, which is before AUTO, and the scan happens with you there to see it.
    var auto = false, autoWait = 0;
    try { auto = localStorage.getItem("probe-auto") === "on"; } catch (e) { /* off, then */ }
    function autoLabel() {
        if (autoButton) { autoButton.setAttribute("aria-pressed", auto ? "true" : "false"); autoButton.textContent = "auto scan: " + (auto ? "on" : "off"); }
        if (padAuto) padAuto.setAttribute("aria-pressed", auto ? "true" : "false");
    }
    function setAuto(on) {
        auto = !!on; autoWait = 0;
        try { localStorage.setItem("probe-auto", auto ? "on" : "off"); } catch (e) { /* a visit's worth */ }
        autoLabel();
        log(auto ? "auto scan on. whatever comes within reach goes in the log without being asked." : "auto scan off. the log waits to be told.", "hint");
    }
    function autoScan(dt) {
        if (autoWait > 0) { autoWait -= dt; return; }
        var i, w, dz;
        for (i = cur; i < cur + 3; i++) {
            w = waypoint(i); dz = w.t - t;
            if (w.scanned || dz > AUTO || Math.sqrt(w.ox * w.ox + w.oy * w.oy + dz * dz) >= SCAN) continue;
            take(w, true); autoWait = 1.5;       // one at a time, if two are owed
            return;
        }
    }
    // Home is dead astern. The button goes by where the head is headed, not
    // only where it is, so pressing it during the launch's last look keeps
    // you looking, and the button always says what it will do next.
    function facingHome() {
        var y = aimYaw !== null ? aimYaw : yaw, p = aimYaw !== null ? aimPitch : pitch;
        return Math.abs(Math.atan2(Math.sin(y - Math.PI), Math.cos(y - Math.PI))) < 0.35 && Math.abs(p) < 0.35;
    }
    function lookHome() {
        aimYaw = facingHome() ? 0 : Math.PI; aimPitch = 0; aimWait = 0;
    }

    // ---- the sky -----------------------------------------------------------
    // The stars are directions, a long way off, so they do not move however
    // far you go: about half of them in a band, as a galaxy seen from inside.
    var STARS = (function () {
        var rand = mulberry32(seed ^ 0x57A2), groups = [[], [], [], [], [], []], i, x, y, z, a, l, r;
        var tx = rand() * Math.PI, tz = rand() * Math.PI, cx = Math.cos(tx), sx = Math.sin(tx), cz = Math.cos(tz), sz = Math.sin(tz), y2, z2, x2;
        for (i = 0; i < 620; i++) {
            if (i < 340) {
                a = rand() * Math.PI * 2; l = (rand() + rand() + rand() - 1.5) * 0.32;
                x = Math.cos(a) * Math.cos(l); y = Math.sin(l); z = Math.sin(a) * Math.cos(l);
                y2 = y * cx - z * sx; z2 = y * sx + z * cx; x2 = x * cz - y2 * sz; y2 = x * sz + y2 * cz;
                x = x2; y = y2; z = z2;
            } else {
                z = rand() * 2 - 1; a = rand() * Math.PI * 2; r = Math.sqrt(1 - z * z);
                x = r * Math.cos(a); y = r * Math.sin(a);
            }
            r = rand();
            groups[(r < 0.6 ? 0 : r < 0.9 ? 1 : 2) + (rand() < 0.25 ? 3 : 0)].push(x, y, z);
        }
        return groups;
    }());
    var STAR_STYLE = [["rgba(190,205,230,0.45)", 1], ["rgba(215,225,245,0.75)", 1.4], ["rgba(255,255,255,0.95)", 2],
        ["rgba(255,205,160,0.5)", 1], ["rgba(255,215,175,0.8)", 1.4], ["rgba(170,200,255,1)", 2]];
    // Dust, near, which does move: the only thing that says you are going anywhere.
    var DUST = (function () {
        var n = REDUCED ? 40 : 110, d = [], i;
        for (i = 0; i < n; i++) d.push((Math.random() - 0.5) * 140, (Math.random() - 0.5) * 140, (Math.random() - 0.5) * 440);
        return d;
    }());

    // ---- drawing -----------------------------------------------------------
    var W = 960, H = 540, F = 576, DPR = 1, NEAR = 1;
    var cy_ = 1, sy_ = 0, cp_ = 1, sp_ = 0, cam = [0, 0, 0], ping = 0;
    // How long a tail a mote of dust drags, in the units it moves in: short awake, long asleep, none
    // with reduced motion. It eases from one to the other, so going to sleep draws the tails out.
    var TAIL_AWAKE = 7, TAIL_ASLEEP = 15, tail = REDUCED ? 0 : TAIL_AWAKE;
    function resize() {
        DPR = Math.min(2, window.devicePixelRatio || 1);
        var w = Math.max(160, Math.round(stage.clientWidth * DPR)), h = Math.max(120, Math.round(stage.clientHeight * DPR));
        if (w !== canvas.width || h !== canvas.height) { canvas.width = w; canvas.height = h; }
        W = w; H = h; F = Math.max(W, H * 1.2) * 0.6;
    }
    function toCam(x, y, z) {
        var cx = x * cy_ - z * sy_, cz = x * sy_ + z * cy_;
        cam[0] = cx; cam[1] = y * cp_ - cz * sp_; cam[2] = y * sp_ + cz * cp_;
    }
    var SX = new Float32Array(2048), SY = new Float32Array(2048), SZ = new Float32Array(2048);
    function strokeEdges(p) {
        var e = p.e, i, a, b, xa, ya, za, xb, yb, zb, k;
        ctx.beginPath();
        for (i = 0; i < e.length; i++) {
            a = e[i][0]; b = e[i][1]; za = SZ[a]; zb = SZ[b];
            if (za < NEAR && zb < NEAR) continue;
            xa = SX[a]; ya = SY[a]; xb = SX[b]; yb = SY[b];
            if (za < NEAR) { k = (NEAR - za) / (zb - za); xa += (xb - xa) * k; ya += (yb - ya) * k; za = NEAR; }
            else if (zb < NEAR) { k = (NEAR - zb) / (za - zb); xb += (xa - xb) * k; yb += (ya - yb) * k; zb = NEAR; }
            ctx.moveTo(W / 2 + F * xa / za, H / 2 - F * ya / za);
            ctx.lineTo(W / 2 + F * xb / zb, H / 2 - F * yb / zb);
        }
    }
    function drawBody(w, now, thin) {
        var b = w.body, dz = w.t - t, a = b.rate * now * (REDUCED ? 0.3 : 1), ca = Math.cos(a), sa = Math.sin(a);
        var ct = Math.cos(b.tilt), st = Math.sin(b.tilt), dist = Math.sqrt(w.ox * w.ox + w.oy * w.oy + dz * dz);
        var alpha = Math.max(0.12, Math.min(1, 1 - (dist - 260) / (RANGE - 260)));
        if (b.pulse) alpha *= (now % b.pulse) < 0.18 ? 1 : 0.45;
        var pi, p, i, v, x, y, z, x2, wob = b.wobble ? 0.2 : REDUCED ? 0 : 0.12 * trip, glow = b.shimmer ? Math.max(0.8, trip) : trip;
        for (pi = 0; pi < b.parts.length; pi++) {
            p = b.parts[pi];
            for (i = 0; i < p.v.length; i++) {
                v = p.v[i]; x = v[0]; y = v[1]; z = v[2];
                if (wob) { x2 = 1 + wob * Math.sin(now * 2.2 + x * 0.5 + y * 0.35 + z * 0.2); x *= x2; y *= x2; z *= x2; }
                if (!p.still) {
                    if (b.axis === "y") { x2 = x * ca + z * sa; z = -x * sa + z * ca; x = x2; }
                    else { x2 = x * ca - y * sa; y = x * sa + y * ca; x = x2; }
                    x2 = x * ct - y * st; y = x * st + y * ct; x = x2;
                }
                toCam(x + w.ox, y + w.oy, z + dz);
                SX[i] = cam[0]; SY[i] = cam[1]; SZ[i] = cam[2];
            }
            strokeEdges(p);
            ctx.strokeStyle = p.color;
            ctx.globalAlpha = alpha * 0.22; ctx.lineWidth = thin * 3.2; ctx.stroke();
            ctx.globalAlpha = alpha; ctx.lineWidth = thin; ctx.stroke();
            if (glow > 0.02) {      // the colours going
                ctx.strokeStyle = "hsl(" + Math.floor((now * 70 + pi * 53 + w.i * 31) % 360) + ",100%,72%)";
                ctx.globalAlpha = alpha * glow; ctx.stroke();
            }
        }
        ctx.globalAlpha = 1;
        return dist;
    }
    function text(s, x, y, align, color, size) {
        ctx.font = size + "px " + MONO; ctx.textAlign = align || "left"; ctx.textBaseline = "middle";
        ctx.fillStyle = color; ctx.fillText(s, x, y);
    }
    function drawTarget(w, dist, fs, thin) {
        var dz = w.t - t, sx, sy, r, on, k, a, m = fs * 2.2;
        toCam(w.ox, w.oy, dz);
        on = cam[2] > NEAR;
        if (on) { sx = W / 2 + F * cam[0] / cam[2]; sy = H / 2 - F * cam[1] / cam[2]; on = sx > m && sx < W - m && sy > m && sy < H - m; }
        var when = dz > 0 ? "closest approach in " + Math.ceil(dz) + " d" : "passed " + Math.floor(-dz) + " d ago";
        var col = w.scanned ? "rgba(125,255,168,0.9)" : "rgba(255,176,0,0.9)";
        ctx.strokeStyle = col; ctx.lineWidth = thin;
        if (on) {
            r = Math.max(fs * 1.4, Math.min(Math.min(W, H) * 0.42, F * w.body.r / Math.max(dist, 1) * 1.15));
            k = r * 0.35;
            ctx.beginPath();
            [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) {
                ctx.moveTo(sx + c[0] * r, sy + c[1] * (r - k)); ctx.lineTo(sx + c[0] * r, sy + c[1] * r); ctx.lineTo(sx + c[0] * (r - k), sy + c[1] * r);
            });
            ctx.stroke();
            if (ping > 0) { ctx.globalAlpha = ping; ctx.beginPath(); ctx.arc(sx, sy, r * (2 - ping), 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
            var ly = sy + r + fs * 1.1 < H - fs * 2.6 ? sy + r + fs * 1.1 : sy - r - fs * 2.2;
            text(w.name.toUpperCase() + (w.scanned ? "  LOGGED" : ""), sx, ly, "center", col, fs);
            text(when, sx, ly + fs * 1.3, "center", col, fs * 0.85);
        } else {
            // off the screen: a chevron on the edge, the way to turn
            a = Math.abs(cam[0]) + Math.abs(cam[1]) < 1e-6 ? 0 : Math.atan2(-cam[1], cam[0]);
            sx = W / 2 + Math.cos(a) * (W / 2 - m); sy = H / 2 + Math.sin(a) * (H / 2 - m);
            ctx.save(); ctx.translate(sx, sy); ctx.rotate(a);
            ctx.beginPath(); ctx.moveTo(-fs * 0.7, -fs * 0.7); ctx.lineTo(fs * 0.3, 0); ctx.lineTo(-fs * 0.7, fs * 0.7); ctx.stroke();
            ctx.restore();
            var left = Math.cos(a) < -0.3, right = Math.cos(a) > 0.3;
            text(w.name.toUpperCase(), sx - Math.cos(a) * fs * 1.6, sy - Math.sin(a) * fs * 1.6, left ? "left" : right ? "right" : "center", col, fs * 0.85);
        }
    }
    // What the sky does when the filters have let something through: a tunnel
    // of hexagons coming on, a gasket zooming into its own apex (twice the
    // size is the same thing, so it never arrives), the whole view laid over
    // itself in a mirror, and the elves. All of it smooth; nothing blinks.
    var buf = null, bctx = null;
    function gasket(x, y, s, min, far) {
        if (Math.abs(x) - s > far || Math.abs(y + s * 0.5) - s > far) return;
        if (s < min) { ctx.moveTo(x, y); ctx.lineTo(x - s / 2, y + s * 0.866); ctx.lineTo(x + s / 2, y + s * 0.866); ctx.lineTo(x, y); return; }
        gasket(x, y, s / 2, min, far); gasket(x - s / 4, y + s * 0.433, s / 2, min, far); gasket(x + s / 4, y + s * 0.433, s / 2, min, far);
    }
    function psychedelia(now, T, fs, thin) {
        var cx = W / 2, cy = H / 2, big = Math.max(W, H), k, ph, r, i, a, e;
        ctx.save();
        ctx.globalCompositeOperation = "lighter"; ctx.lineWidth = thin;
        for (k = 0; k < 26; k++) {
            ph = k + (now * 0.35) % 1; r = 6 * DPR * Math.pow(1.34, ph);
            if (r > big) break;
            ctx.strokeStyle = "hsl(" + Math.floor((ph * 28 + now * 60) % 360) + ",100%,65%)";
            ctx.globalAlpha = 0.5 * T * Math.min(1, ph / 4);
            ctx.beginPath();
            for (i = 0; i <= 6; i++) {
                a = Math.PI / 3 * i + ph * 0.21 + now * 0.12;
                if (i) ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); else ctx.moveTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
            }
            ctx.stroke();
        }
        ctx.strokeStyle = "hsl(" + Math.floor((now * 40 + 180) % 360) + ",100%,70%)"; ctx.globalAlpha = 0.3 * T;
        ctx.translate(cx, cy); ctx.rotate(now * 0.07);
        ctx.beginPath(); gasket(0, 0, big * 0.9 * Math.pow(2, (now * 0.2) % 1), 26 * DPR, big * 0.75); ctx.stroke();
        ctx.restore();

        if (!buf) { buf = document.createElement("canvas"); bctx = buf.getContext("2d"); }
        if (buf.width !== W || buf.height !== H) { buf.width = W; buf.height = H; }
        bctx.globalCompositeOperation = "copy"; bctx.drawImage(canvas, 0, 0);
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.3 * T; ctx.translate(W, 0); ctx.scale(-1, 1); ctx.drawImage(buf, 0, 0);
        ctx.globalAlpha = 0.18 * T; ctx.translate(0, H); ctx.scale(1, -1); ctx.drawImage(buf, 0, 0);
        ctx.restore();

        if (T > 0.45) {             // the elves, who come with it
            for (e = 0; e < 6; e++) {
                a = e * 1.047 + now * (0.5 + e * 0.07); r = Math.min(W, H) * (0.26 + 0.08 * Math.sin(now * 0.9 + e * 2));
                ph = fs * (1 + 0.3 * Math.sin(now * 2.1 + e));
                ctx.save(); ctx.translate(cx + r * 1.45 * Math.cos(a), cy + r * Math.sin(a));
                ctx.globalAlpha = (T - 0.45) / 0.55; ctx.lineWidth = thin;
                ctx.fillStyle = "#fff"; ctx.fillRect(-ph * 0.34, -ph * 0.12, thin * 1.8, thin * 1.8); ctx.fillRect(ph * 0.22, -ph * 0.12, thin * 1.8, thin * 1.8);
                ctx.strokeStyle = "hsl(" + Math.floor((e * 60 + now * 90) % 360) + ",100%,70%)";
                for (k = 0; k < 3; k++) {
                    ctx.rotate(now * (0.9 + k * 0.5) * (k % 2 ? -1 : 1));
                    ctx.beginPath();
                    for (i = 0; i <= 3 + k; i++) {
                        a = Math.PI * 2 * i / (3 + k);
                        if (i) ctx.lineTo(ph * (1.5 - k * 0.3) * Math.cos(a), ph * (1.5 - k * 0.3) * Math.sin(a)); else ctx.moveTo(ph * (1.5 - k * 0.3), 0);
                    }
                    ctx.stroke();
                }
                ctx.restore();
            }
        }
    }
    function draw(now) {
        var thin = Math.max(1, DPR * 0.9), fs = Math.max(11 * DPR, 14 * W / 960), g, i, s, n, x, y, z, k, sz;
        cy_ = Math.cos(yaw); sy_ = Math.sin(yaw); cp_ = Math.cos(pitch); sp_ = Math.sin(pitch);
        var T = REDUCED ? 0 : trip;
        ctx.fillStyle = T > 0.02 ? "rgba(0,0,0," + (1 - 0.5 * T).toFixed(3) + ")" : "#000"; ctx.fillRect(0, 0, W, H);

        // the stars
        for (g = 0; g < STARS.length; g++) {
            s = STARS[g]; ctx.fillStyle = trip > 0.25 ? "hsl(" + Math.floor((g * 60 + now * 50) % 360) + ",90%,78%)" : STAR_STYLE[g][0]; sz = Math.max(1, STAR_STYLE[g][1] * DPR);
            for (i = 0; i < s.length; i += 3) {
                toCam(s[i], s[i + 1], s[i + 2]);
                if (cam[2] < 0.05) continue;
                x = W / 2 + F * cam[0] / cam[2]; y = H / 2 - F * cam[1] / cam[2];
                if (x < 0 || x > W || y < 0 || y > H) continue;
                ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
            }
        }
        // home, dead astern, smaller every year
        toCam(0, 0, -1);
        if (cam[2] > 0.05) {
            x = W / 2 + F * cam[0] / cam[2]; y = H / 2 - F * cam[1] / cam[2];
            k = Math.max(1.3, 5.5 - t / 1500) * DPR;
            // the light a camera scatters when it is pointed this near a sun, and in one band of it, the dot
            if (t < 2600) {
                ctx.save(); ctx.translate(x, y); ctx.rotate(-0.5);
                ctx.fillStyle = "rgba(255,225,190," + (0.075 * Math.min(1, (2600 - t) / 1300)).toFixed(3) + ")";
                ctx.fillRect(k * 2.5, -H, fs * 1.6, H * 2); ctx.fillRect(k * 2.5 + fs * 3.2, -H, fs * 0.9, H * 2); ctx.fillRect(-k * 2.5 - fs * 2.6, -H, fs * 2.2, H * 2);
                ctx.restore();
            }
            ctx.fillStyle = "#a9c8ff"; sz = Math.max(1.5, 2.2 - t / 3000) * DPR;
            ctx.fillRect(x + k * 2.5 + fs * 0.7, y - k * 1.2, sz, sz);
            ctx.fillStyle = "#ffe9a8"; ctx.beginPath(); ctx.arc(x, y, k, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "rgba(255,233,168,0.5)"; ctx.lineWidth = thin;
            ctx.beginPath(); ctx.moveTo(x - k * 3.2, y); ctx.lineTo(x + k * 3.2, y); ctx.moveTo(x, y - k * 3.2); ctx.lineTo(x, y + k * 3.2); ctx.stroke();
            text("home", x, y + k * 3.2 + fs, "center", "rgba(255,233,168,0.9)", fs * 0.9);
            text("a letter takes " + span(t / 10), x, y + k * 3.2 + fs * 2.2, "center", "rgba(255,233,168,0.6)", fs * 0.8);
        }
        // the dust: a mote, and behind it a faint tail lying back the way it came, which is the way
        // the probe is going. The tail is two strokes, the half by the mote and the whole, so it thins
        // out behind; awake it is short and faint, asleep long and plain.
        var deep = Math.max(0, Math.min(1, (tail - TAIL_AWAKE) / (TAIL_ASLEEP - TAIL_AWAKE))), pass, len, x2, y2;
        ctx.lineWidth = thin;
        if (tail >= 0.5) {
            for (pass = 0; pass < 2; pass++) {
                len = pass ? tail * 0.5 : tail;
                ctx.strokeStyle = "rgba(150,190,255," + (pass ? 0.16 + 0.16 * deep : 0.13 + 0.17 * deep).toFixed(3) + ")";
                ctx.beginPath();
                for (i = 0; i < DUST.length; i += 3) {
                    toCam(DUST[i], DUST[i + 1], DUST[i + 2]);
                    if (cam[2] < NEAR) continue;
                    x = W / 2 + F * cam[0] / cam[2]; y = H / 2 - F * cam[1] / cam[2];
                    toCam(DUST[i], DUST[i + 1], DUST[i + 2] + len);
                    if (cam[2] < NEAR) continue;
                    x2 = W / 2 + F * cam[0] / cam[2]; y2 = H / 2 - F * cam[1] / cam[2];
                    if ((x < 0 && x2 < 0) || (x > W && x2 > W) || (y < 0 && y2 < 0) || (y > H && y2 > H)) continue;
                    ctx.moveTo(x, y); ctx.lineTo(x2, y2);
                }
                ctx.stroke();
            }
        }
        ctx.fillStyle = "rgba(150,190,255," + (0.5 - 0.25 * deep).toFixed(3) + ")";
        ctx.beginPath();
        for (i = 0; i < DUST.length; i += 3) {
            toCam(DUST[i], DUST[i + 1], DUST[i + 2]);
            if (cam[2] < NEAR) continue;
            ctx.rect(W / 2 + F * cam[0] / cam[2] - thin / 2, H / 2 - F * cam[1] / cam[2] - thin / 2, thin, thin);
        }
        ctx.fill();

        // whatever is near
        var target = null, td = 0, w, d;
        for (i = cur; i < cur + 3; i++) {
            w = waypoint(i);
            if (Math.abs(w.t - t) > RANGE) continue;
            d = drawBody(w, now, thin);
            if (!target || d < td) { target = w; td = d; }
        }
        if (target && !asleep) drawTarget(target, td, fs, thin);
        if (T > 0.02) psychedelia(now, T, fs, thin);

        // the hud
        var amber = "rgba(255,176,0,0.85)", pad = fs * 1.1, deg = ((yaw * 180 / Math.PI) % 360 + 360) % 360, pd = Math.round(pitch * 180 / Math.PI);
        var full = isFull(), rx = W - pad - (full ? 56 * DPR : 0);   // full screen has a button in that corner
        var far = trip > 0.5;       // the instruments, doing their best
        if (far) amber = "hsl(" + Math.floor((now * 40) % 360) + ",100%,70%)";
        text(CLOCK[clockMode] + " " + (far ? "now" : clockText(t)), pad, pad, "left", amber, fs);
        text(far ? "OUT very" : "OUT " + lightYears(t) + " ly", pad, pad + fs * 1.4, "left", amber, fs);
        text(asleep ? "ASLEEP" : far ? "AWAKE extremely" : "AWAKE", rx, pad, "right", asleep ? "rgba(150,190,255,0.9)" : amber, fs);
        text(far ? "LOGGED all of it" : "LOGGED " + (charted > FULL ? charted : charted + "/" + FULL), rx, pad + fs * 1.4, "right", amber, fs);
        var row = pad + fs * 2.8;
        if (sentAt && !heard && !far) { text("REPLY IN " + span(Math.max(0, due() - t)), rx, row, "right", "rgba(143,211,255,0.9)", fs * 0.85); row += fs * 1.25; }
        if (auto && !far) text("AUTO SCAN", rx, row, "right", "rgba(255,176,0,0.55)", fs * 0.85);
        text("HDG " + ("00" + Math.round(deg) % 360).slice(-3) + " " + (pd < 0 ? "-" : "+") + ("0" + Math.abs(pd)).slice(-2), pad, H - pad, "left", "rgba(255,176,0,0.55)", fs * 0.85);
        text("VOID " + seed, W - pad, H - pad, "right", "rgba(255,176,0,0.55)", fs * 0.85);
        if (asleep) text("asleep. the probe will wake you.", W / 2, full ? H / 2 + fs * 4 : H - pad * 2.4, "center", "rgba(150,190,255,0.9)", fs);
        else {      // the boresight
            ctx.strokeStyle = "rgba(255,176,0,0.35)"; ctx.lineWidth = thin; k = fs * 0.6;
            ctx.beginPath(); ctx.moveTo(W / 2 - k * 2, H / 2); ctx.lineTo(W / 2 - k, H / 2); ctx.moveTo(W / 2 + k, H / 2); ctx.lineTo(W / 2 + k * 2, H / 2);
            ctx.moveTo(W / 2, H / 2 - k * 2); ctx.lineTo(W / 2, H / 2 - k); ctx.moveTo(W / 2, H / 2 + k); ctx.lineTo(W / 2, H / 2 + k * 2); ctx.stroke();
        }
        // The log is under the stage, and the stage is now the whole screen: so
        // its last lines are written here, above the pads, the newest lowest,
        // each fading a while after it was said.
        if (full && recent.length) {
            var ms = performance.now(), lines = [], cs = fs * 0.9, maxW = Math.min(W - pad * 2, cs * 46), j, words, line, age, al;
            ctx.font = cs + "px " + MONO;
            for (i = 0; i < recent.length; i++) {
                age = (ms - recent[i].at) / 1000; al = i === recent.length - 1 ? Math.max(0.4, 1 - Math.max(0, age - 14) / 6) : Math.max(0, 1 - Math.max(0, age - 10) / 5);
                if (al <= 0) continue;
                words = recent[i].text.split(" "); line = "";
                for (j = 0; j < words.length; j++) {
                    if (line && ctx.measureText(line + " " + words[j]).width > maxW) { lines.push([line, al, recent[i].cls]); line = words[j]; }
                    else line = line ? line + " " + words[j] : words[j];
                }
                lines.push([line, al, recent[i].cls]);
            }
            y = H - 104 * DPR - (lines.length - 1) * cs * 1.35;
            for (i = 0; i < lines.length; i++) {
                ctx.globalAlpha = lines[i][1];
                text(lines[i][0], W / 2, y + i * cs * 1.35, "center", lines[i][2] === "high" ? "#ff8be0" : lines[i][2] === "scan" ? "#7dffa8" : lines[i][2] === "earth" ? "#8fd3ff" : "#e6e6e6", cs);
            }
            ctx.globalAlpha = 1;
        }
    }

    // ---- the loop ----------------------------------------------------------
    function update(dt) {
        var w = ahead(), stop = w.t - WAKE, speed = asleep ? SLEEP : DRIFT, i, dz, mail = sentAt && !heard && due() < stop;
        if (mail) stop = due();         // a reply from home is worth waking for, too
        if (asleep && t + speed * dt >= stop) {
            t = Math.max(t, stop);
            setSleep(false, mail ? "something has come in." : "something is ahead.");
        } else t += speed * dt;
        if (sentAt && !heard && t >= due()) receive();
        if (inbox.length) {             // read out a line at a time
            inboxIn -= dt;
            if (inboxIn <= 0) { log(inbox.shift(), "earth"); inboxIn = 2.6; }
        }
        while (waypoint(cur).t + RANGE < t) cur++;
        for (i = cur; i < cur + 3; i++) {
            w = waypoint(i); dz = w.t - t;
            if (!w.seen && dz <= WAKE) { w.seen = true; log(w.near); }
            if (!w.passed && dz <= 0) { w.passed = true; log(w.pass); if (w.dose && w.dose.on === "pass") dose(w.dose); save(); }
        }
        if (auto && !asleep) autoScan(dt);
        settleTally(dt);
        // the last picture: taken where the real one was, about forty times the earth's distance from the sun
        if (!portrait && t >= 2.3) {
            portrait = true;
            log("turned the camera round for a last picture. home is a pale blue point, under a pixel. everybody is on it.");
        }
        // the dust goes by, and its tails ease to the length the speed asks for
        if (!REDUCED) tail += ((asleep ? TAIL_ASLEEP : TAIL_AWAKE) - tail) * Math.min(1, dt * 1.6);
        for (i = 2; i < DUST.length; i += 3) {
            DUST[i] -= speed * dt;
            if (DUST[i] < -220) { DUST[i] += 440; DUST[i - 2] = (Math.random() - 0.5) * 140; DUST[i - 1] = (Math.random() - 0.5) * 140; }
        }
        // the trip: it comes on, it stays a while, it goes, and it has things to say
        if (tripWait > 0) tripWait -= dt;
        else if (tripLeft > 0) {
            tripLeft -= dt;
            if (tripLeft <= 0) { log("coming down. the lines are single again. kept one of the colours.", "high"); log("integration notes: be kind. stay curious. check the bolts.", "high"); museIn = 20; }
        }
        trip += ((tripLeft > 0 && tripWait <= 0 ? 1 : 0) - trip) * Math.min(1, dt * (tripLeft > 0 ? 0.45 : 0.3));
        if (trip < 0.002) trip = 0;
        if (tripLeft > 0) {
            tripSay -= dt;
            if (tripSay <= 0) { tripSay = 6 + Math.random() * 4; log(HIGH[high % HIGH.length], "high"); high++; }
        }
        // a thought, now and then, when awake and nothing is close
        if (!asleep && tripLeft <= 0) {
            museIn -= dt;
            if (museIn <= 0) {
                museIn = 22 + Math.random() * 16;
                if (ahead().t - t > WAKE && t > 30) { log(MUSE[muse % MUSE.length], "muse"); muse++; }
            }
        }
        // the head turning, when asked to
        if (aimYaw !== null && aimWait > 0) aimWait -= dt;
        else if (aimYaw !== null) {
            var da = Math.atan2(Math.sin(aimYaw - yaw), Math.cos(aimYaw - yaw)), k = REDUCED ? 1 : Math.min(1, dt * 2.2);
            yaw += da * k; pitch += (aimPitch - pitch) * k;
            if (Math.abs(da) < 0.004 && Math.abs(aimPitch - pitch) < 0.004) { yaw = aimYaw; pitch = aimPitch; aimYaw = null; }
        }
        if (ping > 0) ping = Math.max(0, ping - dt * 1.4);
        if (audio) audio.tick(asleep, trip);
        if (statusOut) statusOut.textContent = clockText(t) + " · " + lightYears(t) + " ly out" + (asleep ? " · asleep" : "") + (trip > 0.3 ? " · not dust" : "");
        var hb = facingHome() ? "look ahead" : "look home";
        if (homeButton && homeButton.textContent !== hb) homeButton.textContent = hb;
        if (padHome && padHome.textContent !== hb.slice(5)) padHome.textContent = hb.slice(5);
    }
    var last = 0, running = false, sinceSave = 0;
    function frame(now) {
        if (!running) return;
        var dt = Math.min(0.1, (now - last) / 1000 || 0);
        last = now;
        resize(); update(dt); draw(now / 1000);
        sinceSave += dt; if (sinceSave > 5) { sinceSave = 0; save(); }
        requestAnimationFrame(frame);
    }
    function run(on) {
        if (on && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
        else if (!on) { running = false; save(); }
    }

    // ---- hands -------------------------------------------------------------
    var drag = null;
    canvas.addEventListener("pointerdown", function (e) {
        drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, at: performance.now(), moved: false };
        try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* a mouse will do without */ }
    });
    canvas.addEventListener("pointermove", function (e) {
        if (!drag) return;
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y, k = 1.7 / Math.max(240, stage.clientWidth);
        if (Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) > 6) drag.moved = true;
        if (drag.moved) {
            aimYaw = null; aimWait = 0;
            yaw -= dx * k; pitch = Math.max(-1.3, Math.min(1.3, pitch + dy * k));
        }
        drag.x = e.clientX; drag.y = e.clientY;
    });
    function drop() {
        var box;
        wakeAudio();
        if (drag && !drag.moved && performance.now() - drag.at < 500) {
            box = canvas.getBoundingClientRect();       // a tap on the readout in the corner turns the clock; anywhere else it scans
            if (drag.x0 - box.left < box.width * 0.5 && drag.y0 - box.top < 54) cycleClock(); else scan();
        }
        drag = null;
    }
    canvas.addEventListener("pointerup", drop);
    canvas.addEventListener("pointercancel", function () { drag = null; });
    document.addEventListener("keydown", function (e) {
        var el = e.target, tag = el && el.tagName;
        if (e.metaKey || e.ctrlKey || e.altKey || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (el && el.isContentEditable)) return;
        var k = (e.key || "").toLowerCase();
        if (k === "m") { cycleSound(); return; }
        if (k === "c") { cycleClock(); return; }
        if (k === "n") { nextTrack(); return; }
        if (k === "a") { wakeAudio(); setAuto(!auto); return; }
        if (k === "s" || k === "x" || k === "h" || k === "f") wakeAudio();
        if (k === "s") setSleep(!asleep);
        else if (k === "x") scan();
        else if (k === "h") lookHome();
        else if (k === "f") fullscreen();
        else if (document.activeElement === canvas && k.indexOf("arrow") === 0) {
            aimYaw = null;
            if (k === "arrowleft") yaw -= 0.12; else if (k === "arrowright") yaw += 0.12;
            else if (k === "arrowup") pitch = Math.min(1.3, pitch + 0.1); else pitch = Math.max(-1.3, pitch - 0.1);
            e.preventDefault();
        }
    });
    // Fullscreen, or the nearest thing: iPhones have no Fullscreen API for
    // anything but video (Safari and Chrome alike), so there the stage is
    // pinned over the page instead, with a button to let it go. Either way
    // the buttons and the log are left behind under it, so the stage has its
    // own pads for sleep, scan and home, and the canvas writes the log's last
    // lines itself.
    function filled() { return stage.classList.contains("filled"); }
    function isFull() { return filled() || document.fullscreenElement === stage || document.webkitFullscreenElement === stage; }
    function fullLabel() {
        var on = isFull();
        if (unfillButton) unfillButton.hidden = !on;
        if (fullButton) fullButton.setAttribute("aria-pressed", on ? "true" : "false");
    }
    function fill(on) {
        stage.classList.toggle("filled", on);
        document.body.classList.toggle("filled", on);
        fullLabel();
    }
    function fullscreen() {
        if (document.fullscreenElement) { document.exitFullscreen(); return; }
        if (filled()) { fill(false); return; }
        if (stage.requestFullscreen) {
            var q = stage.requestFullscreen();
            if (q && q.catch) q.catch(function () { fill(true); });
            return;
        }
        fill(true);
    }
    if (soundButton) soundButton.addEventListener("click", cycleSound);
    if (padSound) padSound.addEventListener("click", cycleSound);
    if (clockButton) clockButton.addEventListener("click", cycleClock);
    [sleepButton, scanButton, homeButton, newButton, fullButton, padSleep, padScan, padHome, autoButton, padAuto].forEach(function (b) {
        if (b) b.addEventListener("click", wakeAudio);
    });
    if (trackButton) trackButton.addEventListener("click", nextTrack);
    if (padTrack) padTrack.addEventListener("click", nextTrack);
    if (autoButton) autoButton.addEventListener("click", function () { setAuto(!auto); });
    if (padAuto) padAuto.addEventListener("click", function () { setAuto(!auto); });
    soundLabel(); trackLabel(); clockLabel(); autoLabel();
    // A button whose label changes is as wide as its longest label, so that turning one
    // moves nothing else: the type is monospaced, so the longest is the one with most letters.
    function hold(button, labels) {
        if (button) button.style.width = Math.max.apply(null, labels.map(function (l) { return l.length; })) + "ch";
    }
    hold(sleepButton, ["sleep", "wake"]);
    hold(homeButton, ["look home", "look ahead"]);
    hold(autoButton, ["auto scan: off", "auto scan: on"]);
    hold(soundButton, ["sound: music", "sound: ship only", "sound: off"]);
    hold(trackButton, TRACK_NAMES.map(function (n) { return "track: " + n; }));
    hold(clockButton, CLOCK_NAME.map(function (n) { return "clock: " + n; }));
    if (fullButton) fullButton.addEventListener("click", fullscreen);
    if (unfillButton) unfillButton.addEventListener("click", fullscreen);
    document.addEventListener("fullscreenchange", fullLabel);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && filled()) fill(false); });
    if (padSleep) padSleep.addEventListener("click", function () { setSleep(!asleep); });
    if (padScan) padScan.addEventListener("click", scan);
    if (padHome) padHome.addEventListener("click", lookHome);
    if (sleepButton) sleepButton.addEventListener("click", function () { setSleep(!asleep); });
    if (scanButton) scanButton.addEventListener("click", scan);
    if (homeButton) homeButton.addEventListener("click", lookHome);
    if (newButton) newButton.addEventListener("click", function () {
        asleep = false; sleepLabel();
        launch();
    });
    document.addEventListener("visibilitychange", function () {
        run(!document.hidden);
        if (audio) { if (document.hidden || sound === "off") audio.off(); else audio.on(); }
    });
    window.addEventListener("pagehide", save);

    if (!resume()) launch();
    loadBoard();
    resize();
    run(true);

    // For poking at in the console, and for taking the pictures.
    window.Probe = {
        seed: seed, waypoint: waypoint, met: met,
        state: function () { return { t: t, asleep: asleep, yaw: yaw, pitch: pitch, charted: charted, auto: auto }; },
        go: function (days) { t = Math.max(0, days); settle(); },
        look: function (y, p) { aimYaw = null; yaw = y; pitch = p || 0; },
        sleep: setSleep, scan: scan, auto: setAuto, voyage: voyageLine,
        dose: function (sec) { dose({ sec: sec || 30, wait: 0 }); },
        bulletin: bulletin, mail: function () { return { sentAt: sentAt, due: due(), heard: heard, waiting: inbox.length }; },
        sound: setSound, audio: function () { return audio; }, next: nextTrack, clock: cycleClock
    };
}());
