/* temple/elements.js: the elements.
   The periodic table, all hundred and eighteen in the eighteen columns with
   the lanthanides and actinides set below, coloured by family, by block, by
   state at a temperature, by year of discovery, by the planets or by
   Newlands' octaves; a temperature to melt it and a year to empty it back
   to what was known, Mendeleev's gaps marked at 1869. Pick an element and
   the stage below draws its atom two ways: Bohr's, the nucleus with the
   electrons on rings by shell, and the cloud, each dot one place an
   electron may be found, sampled from a hydrogen-like orbital whose charge
   is screened by Slater's rules, with the radial density under it and the
   Bohr radii marked on the same axis. The configurations follow the
   Madelung order, with the known exceptions written in by hand. The data is
   elements.json; the setting lives in the address and nothing is stored.
   One script, no library. */
(function () {
    "use strict";
    var tableCanvas = document.getElementById("el-table");
    if (!tableCanvas) return;
    var tctx = tableCanvas.getContext("2d"), tableStage = tableCanvas.parentNode;
    var atomCanvas = document.getElementById("el-atom"), actx = atomCanvas && atomCanvas.getContext("2d"), atomStage = atomCanvas && atomCanvas.parentNode;
    var radCanvas = document.getElementById("el-radial"), rctx = radCanvas && radCanvas.getContext("2d");
    function $(id) { return document.getElementById(id); }
    var colorsOut = $("el-colors"), legendOut = $("el-legend"), cellOut = $("el-cell"), hourOut = $("el-hour"), skyOut = $("el-sky");
    var tempIn = $("el-temp"), tempOut = $("el-temp-out"), yearIn = $("el-year"), yearOut = $("el-year-out");
    var zoomRow = $("el-zoom-row"), zoomIn = $("el-zoom"), zoomOut = $("el-zoom-out");
    var viewsOut = $("el-views"), orbitalsOut = $("el-orbitals"), mOut = $("el-m"), atomCap = $("el-atom-cap"), fourOut = $("el-four");
    var MONO = 'Menlo, Consolas, "DejaVu Sans Mono", monospace', SERIF = 'Georgia, "Times New Roman", serif';
    var INK = "#7cf5c8", MID = "#5ad2a4", DIM = "#2a5a4a", FAINT = "#163a2e", AMBER = "#ffb000", PAPER = "#020705", DPR = Math.min(2, window.devicePixelRatio || 1);
    var REDUCED = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ---- the families and the other ways to colour it --------------------------------
    var FAMILY = [
        ["alkali metal", "#ff7a6b"], ["alkaline earth metal", "#ffb35c"], ["transition metal", "#e6d36a"], ["post-transition metal", "#a6d96a"],
        ["metalloid", "#5ad2a4"], ["reactive nonmetal", "#7cf5f0"], ["halogen", "#9ad0ff"], ["noble gas", "#b49cff"], ["lanthanide", "#ff9ad5"], ["actinide", "#ff6f9a"]
    ];
    var FAM_INK = {}; FAMILY.forEach(function (f) { FAM_INK[f[0]] = f[1]; });
    var BLOCK_INK = { s: "#ff7a6b", p: "#9ad0ff", d: "#e6d36a", f: "#ff9ad5" };
    var STATE_INK = { solid: "#7cf5c8", liquid: "#9ad0ff", gas: "#ffb000", unknown: "#2a5a4a" };
    var ERAS = [[0, "antiquity", "#ffb000"], [1700, "before 1800", "#ffd27a"], [1800, "1800 to 1849", "#e6d36a"], [1850, "1850 to 1899", "#a6d96a"], [1900, "1900 to 1949", "#7cf5c8"], [1950, "since 1950", "#9ad0ff"]];
    var ELEMENT_INK = { Fire: "#ffb000", Earth: "#7cf5c8", Air: "#9ad0ff", Water: "#7f8cff" };
    var NOTE_INK = ["#ff7a6b", "#ffb35c", "#e6d36a", "#a6d96a", "#7cf5f0", "#9ad0ff", "#b49cff"];
    var COLORS = [["family", "by family"], ["block", "by block"], ["state", "by state"], ["year", "by year found"], ["planet", "by planet"], ["octaves", "Newlands' octaves"]];

    // ---- the seven metals, the signs, the sky ---------------------------------------
    var METAL = { Au: "Sun", Ag: "Moon", Hg: "Mercury", Cu: "Venus", Fe: "Mars", Sn: "Jupiter", Pb: "Saturn" };
    var PLANET_METAL = {}; Object.keys(METAL).forEach(function (s) { PLANET_METAL[METAL[s]] = s; });
    var GLYPH = { Sun: "☉", Moon: "☽", Mercury: "☿", Venus: "♀", Mars: "♂", Jupiter: "♃", Saturn: "♄" };
    var MONAS_AT = { Au: "t2", Ag: "t2", Pb: "t12", Sn: "t12", Fe: "t13", Cu: "t13", Hg: "t12" };
    // the alchemists' own signs beside the planets': sulphur, antimony and arsenic, drawn rather than typed
    var OLD_SIGN = { S: "sulphur", Sb: "antimony", As: "arsenic" };
    var SKY_NAMED = { He: "the Sun", Se: "the Moon", Te: "the Earth", Hg: "Mercury", U: "Uranus", Np: "Neptune", Pu: "Pluto", Ce: "the asteroid Ceres", Pd: "the asteroid Pallas" };
    // Mendeleev's three predictions of 1871 that came true within fifteen years, where they landed
    var EKA = { Ga: ["eka-aluminium", 68, 1875, "eka-Al"], Sc: ["eka-boron", 44, 1879, "eka-B"], Ge: ["eka-silicon", 72, 1886, "eka-Si"] };
    // Newlands' law of octaves (1865), his order and his pairs: every eighth like the first, as in a scale
    var OCTAVES = [["H", "Li", "Be", "B", "C", "N", "O"], ["F", "Na", "Mg", "Al", "Si", "P", "S"], ["Cl", "K", "Ca", "Cr", "Ti", "Mn", "Fe"],
        ["Co Ni", "Cu", "Zn", "Y", "In", "As", "Se"], ["Br", "Rb", "Sr", "Ce La", "Zr", "Mo", "Ru Rh"]];
    var SOLFA = ["do", "re", "mi", "fa", "sol", "la", "si"], NOTE = ["C", "D", "E", "F", "G", "A", "B"];
    var NEWLANDS = {};
    OCTAVES.forEach(function (row, o) { row.forEach(function (cell, k) { cell.split(" ").forEach(function (s) { NEWLANDS[s] = { octave: o + 1, step: k }; }); }); });
    // emission lines in nanometres, the strong visible ones (NIST's Atomic Spectra Database), to be heard octaves down
    var LINES = {
        H: [656.28, 486.13, 434.05, 410.17], He: [667.82, 587.56, 501.57, 447.15], Li: [670.78, 610.36], Na: [589.00, 589.59],
        K: [769.90, 766.49], Ne: [703.24, 640.22, 585.25], Hg: [579.07, 576.96, 546.07, 435.83], Cd: [643.85, 508.58, 479.99, 467.81],
        Sr: [460.73], Ba: [553.55]
    };
    // the configurations that break the Madelung order, as NIST gives the ground states
    var EXCEPT = {
        24: "[Ar] 3d5 4s1", 29: "[Ar] 3d10 4s1", 41: "[Kr] 4d4 5s1", 42: "[Kr] 4d5 5s1", 44: "[Kr] 4d7 5s1", 45: "[Kr] 4d8 5s1", 46: "[Kr] 4d10", 47: "[Kr] 4d10 5s1",
        57: "[Xe] 5d1 6s2", 58: "[Xe] 4f1 5d1 6s2", 64: "[Xe] 4f7 5d1 6s2", 78: "[Xe] 4f14 5d9 6s1", 79: "[Xe] 4f14 5d10 6s1",
        89: "[Rn] 6d1 7s2", 90: "[Rn] 6d2 7s2", 91: "[Rn] 5f2 6d1 7s2", 92: "[Rn] 5f3 6d1 7s2", 93: "[Rn] 5f4 6d1 7s2", 96: "[Rn] 5f7 6d1 7s2", 103: "[Rn] 5f14 7s2 7p1"
    };
    var CORES = { He: 2, Ne: 10, Ar: 18, Kr: 36, Xe: 54, Rn: 86 };
    var MADELUNG = ["1s", "2s", "2p", "3s", "3p", "4s", "3d", "4p", "5s", "4d", "5p", "6s", "4f", "5d", "6p", "7s", "5f", "6d", "7p"];
    var L_OF = { s: 0, p: 1, d: 2, f: 3 }, L_NAME = "spdf";
    var SUB_INK = ["#7cf5c8", "#9ad0ff", "#ffb000", "#ff9ad5", "#e6d36a", "#b49cff", "#ff7a6b", "#a6d96a", "#7cf5f0", "#ffb35c", "#ff6f9a", "#7f8cff", "#5ad2a4", "#ffd27a", "#9ad0ff", "#ff7a6b", "#e6d36a", "#b49cff", "#7cf5f0"];

    // ---- what an element is ----------------------------------------------------------
    var DATA = null, EL = [], BY = Object.create(null);
    function place(n) {
        // the period and the group, and where the cell is drawn: the f rows sit below the seven
        var ends = [2, 10, 18, 36, 54, 86, 118], p = 0; while (n > ends[p]) p++;
        var start = p ? ends[p - 1] + 1 : 1, k = n - start, g = null, row = p, col;
        if (p === 0) g = n === 1 ? 1 : 18;
        else if (p <= 2) g = k < 2 ? k + 1 : k + 11;
        else if (p <= 4) g = k + 1;
        else {
            if (k < 2) g = k + 1;
            else if (k < 17) { row = p === 5 ? 8 : 9; col = k; return { period: p + 1, group: null, row: row, col: col, f: true }; }
            else g = k - 13;
        }
        return { period: p + 1, group: g, row: row, col: g - 1, f: false };
    }
    function blockOf(e) { if (e.where.f) return "f"; if (e.n === 2) return "s"; var g = e.where.group; return g <= 2 ? "s" : g <= 12 ? "d" : "p"; }
    function parseConf(s) { var m = {}; s.replace(/(\d)([spdf])(\d+)/g, function (_, n, l, c) { m[n + l] = (m[n + l] || 0) + (+c); }); return m; }
    function config(n) {
        var c = {};
        if (EXCEPT[n]) {
            var core = /\[(\w+)\]/.exec(EXCEPT[n]); if (core) c = config(CORES[core[1]]);
            var v = parseConf(EXCEPT[n].replace(/\[\w+\]/, "")); Object.keys(v).forEach(function (k) { c[k] = v[k]; });
            return c;
        }
        var left = n;
        for (var i = 0; i < MADELUNG.length && left > 0; i++) { var sub = MADELUNG[i], cap = 2 * (2 * L_OF[sub[1]] + 1), k = Math.min(cap, left); c[sub] = k; left -= k; }
        return c;
    }
    function subsOf(c) { return Object.keys(c).filter(function (k) { return c[k] > 0; }).sort(function (a, b) { return a[0] - b[0] || L_OF[a[1]] - L_OF[b[1]]; }); }
    function confText(n) {
        var c = config(n), core = null, coreN = 0;
        Object.keys(CORES).forEach(function (g) { if (CORES[g] < n && CORES[g] > coreN) { core = g; coreN = CORES[g]; } });
        var cc = core ? config(coreN) : {}, out = [];
        subsOf(c).forEach(function (k) { if ((cc[k] || 0) !== c[k]) out.push(k + "<sup>" + c[k] + "</sup>"); });
        return (core ? "[" + core + "] " : "") + out.join(" ");
    }
    function shells(n) { var c = config(n), s = []; Object.keys(c).forEach(function (k) { var i = +k[0] - 1; s[i] = (s[i] || 0) + c[k]; }); for (var i = 0; i < s.length; i++) s[i] = s[i] || 0; return s; }
    function mass(e) { return parseFloat(String(e.w).replace(/[\[\]]/g, "")); }
    function neutrons(e) { return Math.round(mass(e)) - e.n; }
    function stateAt(e, T) {
        if (e.sub) return T < e.sublimes ? "solid" : "gas";
        if (e.bp == null && e.mp == null) return "unknown";
        if (e.mp != null && T < e.mp) return "solid";
        if (e.bp == null) return "unknown";
        return T < e.bp ? "liquid" : "gas";
    }
    function known(e, y) { return e.year <= y; }
    function eraOf(e) {
        if (!e.year) return ERAS[0];
        if (e.year < 1800) return ERAS[1];
        var r = ERAS[2]; for (var i = 2; i < ERAS.length; i++) if (e.year >= ERAS[i][0]) r = ERAS[i];
        return r;
    }

    // ---- Slater's rules and the hydrogen-like orbitals --------------------------------
    var GROUPS = ["1s", "2sp", "3sp", "3d", "4sp", "4d", "4f", "5sp", "5d", "5f", "6sp", "6d", "7sp"];
    function groupOf(sub) { var n = sub[0], l = sub[1]; return l === "s" || l === "p" ? n + "sp" : sub; }
    function zeff(Z, c, sub) {
        var g = groupOf(sub), gi = GROUPS.indexOf(g), n = +sub[0], sp = /sp$/.test(g) || g === "1s", S = 0;
        Object.keys(c).forEach(function (k) {
            var cnt = c[k]; if (!cnt) return;
            var kg = groupOf(k), ki = GROUPS.indexOf(kg), kn = +k[0];
            if (kg === g) { S += (k === sub ? cnt - 1 : cnt) * (g === "1s" ? 0.30 : 0.35); return; }
            if (ki > gi) return;
            if (sp) { if (kn === n - 1) S += cnt * 0.85; else if (kn < n - 1) S += cnt; }
            else S += cnt;
        });
        return Math.max(1, Z - S);
    }
    function laguerre(k, a, x) { if (k === 0) return 1; var L0 = 1, L1 = 1 + a - x; for (var i = 1; i < k; i++) { var L2 = ((2 * i + 1 + a - x) * L1 - (i + a) * L0) / (i + 1); L0 = L1; L1 = L2; } return L1; }
    function radial(n, l, Z, r) { var rho = 2 * Z * r / n; return Math.pow(rho, l) * Math.exp(-rho / 2) * laguerre(n - l - 1, 2 * l + 1, rho); }
    // P(r) = r^2 R^2 on a grid, normalised to one; with its cumulative, for sampling by inversion
    function radialTable(n, l, Z) {
        var rmax = (n * n * 2.6 + 6) / Z, N = 700, dr = rmax / N, P = new Float64Array(N + 1), C = new Float64Array(N + 1), sum = 0;
        for (var i = 0; i <= N; i++) { var r = i * dr, R = radial(n, l, Z, r); P[i] = r * r * R * R; }
        for (i = 0; i <= N; i++) { sum += P[i] * dr; C[i] = sum; }
        for (i = 0; i <= N; i++) { P[i] /= sum; C[i] /= sum; }
        return { P: P, C: C, dr: dr, rmax: rmax, N: N, norm: sum, n: n, l: l, Z: Z };
    }
    // the normalised density at any distance, for the plot, so a zoomed axis is drawn from the formula and not the grid
    function densityAt(T, r) { var R = radial(T.n, T.l, T.Z, r); return r * r * R * R / T.norm; }
    function sampleR(T, u) { var lo = 0, hi = T.N; while (lo < hi) { var mid = (lo + hi) >> 1; if (T.C[mid] < u) lo = mid + 1; else hi = mid; } return lo * T.dr + Math.random() * T.dr; }
    // the real spherical harmonics, unnormalised, of a unit vector; the names the chemists give them
    var ANG = [
        [[function () { return 1; }, "s"]],
        [[function (x, y, z) { return x; }, "px"], [function (x, y, z) { return y; }, "py"], [function (x, y, z) { return z; }, "pz"]],
        [[function (x, y, z) { return x * y; }, "dxy"], [function (x, y, z) { return y * z; }, "dyz"], [function (x, y, z) { return (3 * z * z - 1) / 2; }, "dz²"], [function (x, y, z) { return x * z; }, "dxz"], [function (x, y, z) { return (x * x - y * y) / 2; }, "dx²−y²"]],
        [[function (x, y, z) { return y * (3 * x * x - y * y); }, "fy(3x²−y²)"], [function (x, y, z) { return x * y * z; }, "fxyz"], [function (x, y, z) { return y * (5 * z * z - 1); }, "fyz²"], [function (x, y, z) { return z * (5 * z * z - 3); }, "fz³"],
         [function (x, y, z) { return x * (5 * z * z - 1); }, "fxz²"], [function (x, y, z) { return z * (x * x - y * y); }, "fz(x²−y²)"], [function (x, y, z) { return x * (x * x - 3 * y * y); }, "fx(x²−3y²)"]]
    ];
    function dir() { var z = 2 * Math.random() - 1, t = 2 * Math.PI * Math.random(), s = Math.sqrt(1 - z * z); return [s * Math.cos(t), s * Math.sin(t), z]; }
    var ANG_MAX = ANG.map(function (row) { return row.map(function (a) { var m = 0; for (var i = 0; i < 4000; i++) { var d = dir(), v = a[0](d[0], d[1], d[2]); if (v * v > m) m = v * v; } return m * 1.08; }); });
    function sampleDir(l, m) {
        if (l === 0 || m == null) return dir();
        var f = ANG[l][m][0], mx = ANG_MAX[l][m];
        for (var i = 0; i < 400; i++) { var d = dir(), v = f(d[0], d[1], d[2]); if (Math.random() * mx < v * v) return d; }
        return dir();
    }

    // ---- the state of the room, kept in the address ----------------------------------
    var S = { el: 26, color: "family", view: "shells", orbital: "all", m: 0, T: 298, year: 2016, fam: null, zoom: 1 };
    var ZOOM_MAX = 40;   // the slider is logarithmic, 1× to 40×
    function clampZoom(z) { return Math.max(1, Math.min(ZOOM_MAX, isFinite(z) ? z : 1)); }
    var YEAR_MIN = 1600, YEAR_MAX = 2016;
    function fromHash() {
        var q = Object.create(null);
        location.hash.slice(1).split("&").forEach(function (kv) { var i = kv.indexOf("="); if (i > 0) { try { q[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); } catch (err) { /* a malformed escape is ignored */ } } });
        if (!Object.keys(q).length) return false;
        // a link is the whole setting: what it leaves out goes back to the default
        S.year = YEAR_MAX; S.T = 298; S.fam = null; S.zoom = 1;
        if (q.el) { var n = BY[q.el] || BY[String(q.el).toLowerCase()] || (+q.el >= 1 && +q.el <= 118 ? Math.round(+q.el) : 0); if (n) S.el = n; }
        if (q.color && COLORS.some(function (c) { return c[0] === q.color; })) S.color = q.color;
        if (q.view === "cloud" || q.view === "shells") S.view = q.view;
        if (q.orbital) S.orbital = q.orbital === "all" ? "all" : /^[1-7][spdf]$/.test(q.orbital) ? q.orbital : "all";
        if (q.m != null && /^\d$/.test(q.m)) S.m = +q.m;
        if (q.t && isFinite(+q.t)) S.T = Math.max(0, Math.min(6000, +q.t));
        if (q.year && isFinite(+q.year)) S.year = Math.max(YEAR_MIN, Math.min(YEAR_MAX, +q.year));
        if (q.zoom && isFinite(+q.zoom)) S.zoom = clampZoom(+q.zoom);
        if (q.family) { var f = FAMILY.filter(function (x) { return x[0].replace(/ /g, "-") === q.family; })[0]; S.fam = f ? f[0] : null; }
        return true;
    }
    function toHash() {
        var p = ["el=" + EL[S.el - 1].sym, "view=" + (S.view === "cloud" ? "cloud" : "shells")];
        if (S.view === "cloud") { p.push("orbital=" + S.orbital); if (S.orbital !== "all" && S.orbital[1] !== "s") p.push("m=" + S.m); }
        p.push("color=" + S.color);
        if (S.color === "state" || S.T !== 298) p.push("t=" + S.T);
        if (S.year !== YEAR_MAX) p.push("year=" + S.year);
        if (S.fam) p.push("family=" + S.fam.replace(/ /g, "-"));
        if (S.view === "cloud" && S.zoom > 1.005) p.push("zoom=" + Math.round(S.zoom * 10) / 10);
        return p.join("&");
    }
    var hashTimer = 0;
    function keep() { clearTimeout(hashTimer); hashTimer = setTimeout(function () { try { history.replaceState(null, "", location.pathname + location.search + "#" + toHash()); } catch (e) { /* a file:// page */ } }, 150); }

    // ---- the table ---------------------------------------------------------------------
    var TW = 0, TH = 0;
    function tLayout() {
        var cell = TW / 18.4, x0 = cell * 0.2, y0 = cell * 0.42;
        return { cell: cell, x0: x0, y0: y0 };
    }
    function cellXY(e, L) { var r = e.where.row, y = L.y0 + (r >= 8 ? r - 0.6 : r) * L.cell; return { x: L.x0 + e.where.col * L.cell, y: y }; }
    function resizeTable() {
        var r = tableStage.getBoundingClientRect(); TW = Math.round(r.width); TH = Math.round(TW / 18.4 * 9.9);
        tableStage.style.height = TH + "px";
        tableCanvas.width = Math.round(TW * DPR); tableCanvas.height = Math.round(TH * DPR); drawTable();
    }
    var skyNow = null, hourNow = null, lit = null;
    function inkOf(e) {
        switch (S.color) {
            case "block": return BLOCK_INK[blockOf(e)];
            case "state": return STATE_INK[stateAt(e, S.T)];
            case "year": return eraOf(e)[2];
            case "planet": if (METAL[e.sym] && skyNow) { var b = bodyOf(METAL[e.sym]); return b ? ELEMENT_INK[b.sign.sign.element] : MID; } return null;
            case "octaves": var nl = NEWLANDS[e.sym]; return nl ? NOTE_INK[nl.step] : null;
            default: return FAM_INK[e.fam];
        }
    }
    function bodyOf(planet) { if (!skyNow) return null; for (var i = 0; i < skyNow.bodies.length; i++) if (skyNow.bodies[i].name === planet) return skyNow.bodies[i]; return null; }
    function drawSign(ctx, kind, x, y, s, col) {
        // sulphur, a triangle on a cross; antimony, a circle with a cross above; arsenic, two circles on a bar
        ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, s * 0.12); ctx.lineCap = "round"; ctx.beginPath();
        if (kind === "sulphur") { ctx.moveTo(x, y - s * 0.55); ctx.lineTo(x - s * 0.35, y + s * 0.05); ctx.lineTo(x + s * 0.35, y + s * 0.05); ctx.closePath(); ctx.moveTo(x, y + s * 0.05); ctx.lineTo(x, y + s * 0.6); ctx.moveTo(x - s * 0.22, y + s * 0.35); ctx.lineTo(x + s * 0.22, y + s * 0.35); }
        else if (kind === "antimony") { ctx.arc(x, y + s * 0.2, s * 0.3, 0, Math.PI * 2); ctx.moveTo(x, y - s * 0.1); ctx.lineTo(x, y - s * 0.6); ctx.moveTo(x - s * 0.2, y - s * 0.38); ctx.lineTo(x + s * 0.2, y - s * 0.38); }
        else if (kind === "salt") { ctx.arc(x, y, s * 0.42, 0, Math.PI * 2); ctx.moveTo(x - s * 0.42, y); ctx.lineTo(x + s * 0.42, y); }
        else { ctx.moveTo(x - s * 0.45, y); ctx.lineTo(x + s * 0.45, y); ctx.moveTo(x - s * 0.22 + s * 0.16, y - s * 0.3); ctx.arc(x - s * 0.22, y - s * 0.3, s * 0.16, 0, Math.PI * 2); ctx.moveTo(x + s * 0.22 + s * 0.16, y + s * 0.3); ctx.arc(x + s * 0.22, y + s * 0.3, s * 0.16, 0, Math.PI * 2); }
        ctx.stroke(); ctx.restore();
    }
    function hexA(col, a) { var n = parseInt(col.slice(1), 16); return "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")"; }
    function drawTable() {
        if (!DATA) return;
        var ctx = tctx, L = tLayout(), c = L.cell;
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = PAPER; ctx.fillRect(0, 0, TW, TH);
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        // the group numbers along the top
        ctx.fillStyle = DIM; ctx.font = Math.max(7, c * 0.2) + "px " + MONO;
        for (var g = 1; g <= 18; g++) ctx.fillText(String(g), L.x0 + (g - 0.5) * c, L.y0 - c * 0.2);
        // where the f rows come from
        var mark = function (row, label) { var x = L.x0 + 2 * c, y = L.y0 + row * c; ctx.strokeStyle = FAINT; ctx.setLineDash([2, 3]); ctx.strokeRect(x + 1.5, y + 1.5, c - 3, c - 3); ctx.setLineDash([]); ctx.fillStyle = DIM; ctx.font = Math.max(7, c * 0.2) + "px " + MONO; ctx.fillText(label, x + c / 2, y + c / 2); };
        mark(5, "57–71"); mark(6, "89–103");
        EL.forEach(function (e) {
            var p = cellXY(e, L), on = e.n === S.el, has = known(e, S.year), ink = inkOf(e);
            var faded = (S.fam && e.fam !== S.fam) || (lit && lit.indexOf(e.sym) < 0) || (!ink && (S.color === "planet" || S.color === "octaves"));
            var col = ink || MID, a = faded ? 0.22 : 1;
            ctx.globalAlpha = a;
            if (has) {
                ctx.fillStyle = hexA(col, on ? 0.32 : 0.13); ctx.fillRect(p.x + 1, p.y + 1, c - 2, c - 2);
                ctx.strokeStyle = hexA(col, 0.65); ctx.lineWidth = 1; ctx.strokeRect(p.x + 1.5, p.y + 1.5, c - 3, c - 3);
            } else {
                ctx.strokeStyle = FAINT; ctx.setLineDash([2, 3]); ctx.lineWidth = 1; ctx.strokeRect(p.x + 1.5, p.y + 1.5, c - 3, c - 3); ctx.setLineDash([]);
            }
            if (on) { ctx.save(); ctx.globalAlpha = 1; ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.shadowColor = AMBER; ctx.shadowBlur = 8; ctx.strokeRect(p.x + 1, p.y + 1, c - 2, c - 2); ctx.restore(); ctx.globalAlpha = a; }
            if (hourNow && PLANET_METAL[hourNow.planet] === e.sym) { ctx.save(); ctx.globalAlpha = 1; ctx.strokeStyle = AMBER; ctx.setLineDash([3, 3]); ctx.lineWidth = 1.5; ctx.strokeRect(p.x + 4, p.y + 4, c - 8, c - 8); ctx.restore(); ctx.globalAlpha = a; }
            if (has) {
                var tc = on ? AMBER : col;
                ctx.fillStyle = tc; ctx.font = Math.max(6, c * 0.18) + "px " + MONO; ctx.textAlign = "left"; ctx.fillText(String(e.n), p.x + c * 0.09, p.y + c * 0.17);
                ctx.textAlign = "center"; ctx.font = "bold " + Math.max(8, c * 0.36) + "px " + MONO; ctx.fillText(e.sym, p.x + c / 2, p.y + c * 0.48);
                if (c >= 52) { ctx.font = Math.max(6, c * 0.13) + "px " + MONO; ctx.fillStyle = hexA(col, 0.85); ctx.fillText(e.name.length > 11 ? e.name.slice(0, 10) + "." : e.name, p.x + c / 2, p.y + c * 0.72); }
                if (c >= 44) { ctx.font = Math.max(6, c * 0.13) + "px " + MONO; ctx.fillStyle = hexA(col, 0.65); ctx.fillText(e.w, p.x + c / 2, p.y + c * (c >= 52 ? 0.87 : 0.8)); }
                if (S.color === "octaves" && NEWLANDS[e.sym]) { ctx.font = Math.max(6, c * 0.15) + "px " + MONO; ctx.fillStyle = tc; ctx.textAlign = "right"; ctx.fillText(SOLFA[NEWLANDS[e.sym].step], p.x + c * 0.92, p.y + c * 0.17); ctx.textAlign = "center"; }
                else if (METAL[e.sym]) { ctx.font = Math.max(8, c * 0.24) + "px " + SERIF; ctx.fillStyle = tc; ctx.fillText(GLYPH[METAL[e.sym]], p.x + c * 0.8, p.y + c * 0.18); }
                else if (OLD_SIGN[e.sym]) drawSign(ctx, OLD_SIGN[e.sym], p.x + c * 0.8, p.y + c * 0.19, c * 0.17, tc);
                if (S.color === "planet" && SKY_NAMED[e.sym]) { ctx.fillStyle = AMBER; ctx.font = Math.max(7, c * 0.2) + "px " + SERIF; ctx.fillText("✶", p.x + c * 0.14, p.y + c * 0.84); }
            } else if (EKA[e.sym] && S.year >= 1869) {
                ctx.fillStyle = AMBER; ctx.font = Math.max(6, c * 0.2) + "px " + MONO; ctx.fillText("?", p.x + c / 2, p.y + c * 0.35);
                ctx.font = Math.max(6, c * 0.13) + "px " + MONO; ctx.fillText(EKA[e.sym][3], p.x + c / 2, p.y + c * 0.6); ctx.fillText("≈" + EKA[e.sym][1], p.x + c / 2, p.y + c * 0.78);
            }
            ctx.globalAlpha = 1;
        });
    }
    function cellAt(x, y) {
        var L = tLayout();
        for (var i = 0; i < EL.length; i++) { var p = cellXY(EL[i], L); if (x >= p.x && x < p.x + L.cell && y >= p.y && y < p.y + L.cell) return EL[i]; }
        return null;
    }

    // ---- the readout -------------------------------------------------------------------
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
    function K(t) { return Math.round(t * 100) / 100 + " K (" + Math.round((t - 273.15) * 10) / 10 + " °C)"; }
    function the(p) { return p === "Sun" || p === "Moon" ? "the " + p : p; }
    function article(w) { return /^[aeiou]/i.test(w) ? "an " + w : "a " + w; }
    function tell() {
        if (!cellOut || !DATA) return;
        var e = EL[S.el - 1], w = e.where, out = [], st = stateAt(e, S.T);
        out.push("<b>" + e.n + " · " + esc(e.sym) + " · " + esc(e.name) + "</b>, " + article(e.fam) + " (" + blockOf(e) + "-block), period " + w.period + (w.group ? ", group " + w.group : ", below the table") + ". Atomic weight " + esc(e.w) + (/\[/.test(e.w) ? ", the mass number of its longest-lived isotope" : "") + ".");
        out.push(" Electrons " + confText(e.n) + (e.n >= 104 ? ", predicted, not measured" : EXCEPT[e.n] ? ", one of the exceptions to the filling order" : "") + "; by shell " + shells(e.n).join(", ") + ".");
        var pts = [];
        if (e.sub) pts.push("it passes from solid straight to gas at " + K(e.sublimes));
        else { if (e.mp != null) pts.push("melts at " + K(e.mp)); else if (e.n === 2) pts.push("will not freeze at one atmosphere"); if (e.bp != null) pts.push("boils at " + K(e.bp)); }
        out.push(" " + (pts.length ? cap(pts.join(" and ")) + (e.est ? ", estimated" : "") + "; " : "Too short-lived to melt or boil in anyone's sight; ") + "at " + Math.round(S.T) + " K it is " + (st === "unknown" ? "of no known state" : st) + ".");
        out.push(" " + (e.year ? "Found " + (e.year < 1700 ? "by about " : "in ") + e.year + " by " + esc(e.by) : "Known in antiquity") + "; the name is from " + esc(e.from) + ".");
        out.push(" In Chinese " + e.zh + ", " + radical(e) + ".");
        var ties = [];
        if (METAL[e.sym]) {
            var P = METAL[e.sym], b = bodyOf(P);
            ties.push("The metal of " + the(P) + ", " + GLYPH[P] + ": <a href=\"/temple/talisman/#planet=" + P + "\">its square in the talisman press</a>" + (b ? "; " + the(P) + " stands in " + b.sign.sign.name + " now, on <a href=\"/temple/zodiac/\">the wheel</a>" : "") + "; Dee draws its sign out of the Monad in <a href=\"/temple/monas/#" + MONAS_AT[e.sym] + "\">theorem " + MONAS_AT[e.sym].slice(1) + "</a>.");
        }
        if (OLD_SIGN[e.sym]) ties.push("The alchemists wrote " + OLD_SIGN[e.sym] + " with its own sign, drawn in the cell's corner" + (e.sym === "S" ? "; it is the first of Paracelsus's three principles, sulphur, mercury and salt, the soul, the spirit and the body" : "") + ".");
        if (e.sym === "Hg") ties.push("Mercury is also the second of Paracelsus's three principles, the spirit; salt, the third, is not an element but sodium and chlorine.");
        if (SKY_NAMED[e.sym]) ties.push("Named for " + SKY_NAMED[e.sym] + ".");
        if (e.sym === "C") ties.push("August Kekulé said in 1890 that he had found the shape of benzene, six carbons in a ring, by dozing before the fire and seeing a snake seize its own tail: <a href=\"/temple/ouroboros/\">the ouroboros</a>.");
        if (EKA[e.sym]) ties.push("Mendeleev left its place empty in 1869 and in 1871 described it as " + EKA[e.sym][0] + ", with a weight of about " + EKA[e.sym][1] + "; it was found in " + EKA[e.sym][2] + " and fitted. Drag the year back to see the gap. His own account is in <a href=\"/temple/#lib-mendeleev\">The Principles of Chemistry</a>, on the shelf.");
        if (NEWLANDS[e.sym]) { var nl = NEWLANDS[e.sym]; ties.push("In Newlands' octaves of 1865 it is " + SOLFA[nl.step] + " of the " + ["first", "second", "third", "fourth", "fifth"][nl.octave - 1] + " octave: <a href=\"/temple/neck/#key=C&amp;scale=major&amp;note=" + NOTE[nl.step] + "\">" + NOTE[nl.step] + " on the neck</a>."); }
        if (LINES[e.sym]) ties.push("Its light, " + LINES[e.sym].map(function (l) { return l.toFixed(2) + " nm"; }).join(", ") + ", dropped " + spectrum(e.sym).octaves + " octaves until it can be heard: " + spectrum(e.sym).names.join(" ") + ". <button type=\"button\" id=\"el-hear\">hear it</button> <a href=\"" + spectrum(e.sym).link + "\">the chord on the neck</a>.");
        cellOut.innerHTML = out.join("") + (ties.length ? "<br>" + ties.join(" ") : "");
        var hear = $("el-hear"); if (hear) hear.addEventListener("click", function () { play(e.sym); });
    }
    function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
    function radical(e) {
        var r = e.rad;
        if (r === "金") return "the character that means metal itself: gold is the metal; <a href=\"/temple/animals/\">metal is one of the five phases</a>";
        if (r === "钅") return "with the radical 钅, metal: a metal at room temperature, and <a href=\"/temple/animals/\">metal is one of the five phases</a>";
        if (r === "石") return "with the radical 石, stone: a solid that is not a metal";
        if (r === "气") return "with the radical 气, air: a gas";
        if (r === "氵") return "with the radical 氵, water: one of the two liquids";
        return "with water, 水, under it: the other liquid, quicksilver";
    }

    // ---- spectra, an octave at a time ---------------------------------------------------
    var NOTES12 = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"], DEG = ["1", "♭2", "2", "♭3", "3", "4", "♯4", "5", "♭6", "6", "♭7", "7"];
    var KEYS12 = ["C", "Cs", "D", "Eb", "E", "F", "Fs", "G", "Ab", "A", "Bb", "B"];
    function spectrum(sym) {
        var nm = LINES[sym], f = nm.map(function (l) { return 299792458 / (l * 1e-9); }), lo = Math.min.apply(null, f), oct = 0;
        while (lo / Math.pow(2, oct) >= 440) oct++;
        var hz = f.map(function (x) { return x / Math.pow(2, oct); });
        var pcs = hz.map(function (x) { return ((Math.round(12 * Math.log(x / 440) / Math.LN2) + 9) % 12 + 12) % 12; });
        var root = pcs[0], degs = [], seen = {};
        pcs.forEach(function (pc) { var d = (pc - root + 12) % 12; if (!seen[d]) { seen[d] = 1; degs.push(d); } });
        degs.sort(function (a, b) { return a - b; });
        var link = "/temple/neck/#key=" + KEYS12[root] + "&scale=chromatic&chordf=" + degs.map(function (d) { return DEG[d].replace("♭", "b").replace("♯", "s"); }).join(".") + "&on=" + KEYS12[root];
        return { hz: hz, octaves: oct, names: pcs.map(function (pc) { return NOTES12[pc]; }), link: link };
    }
    var audio = null;
    function play(sym) {
        try {
            if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
            var sp = spectrum(sym), t = audio.currentTime;
            sp.hz.forEach(function (f, i) {
                var o = audio.createOscillator(), g = audio.createGain(); o.type = "sine"; o.frequency.value = f;
                g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12 / sp.hz.length + 0.04, t + 0.05 + i * 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
                o.connect(g); g.connect(audio.destination); o.start(t + i * 0.12); o.stop(t + 2.7);
            });
        } catch (err) { /* no sound here */ }
    }

    // ---- the atom: Bohr's rings ----------------------------------------------------------
    var AW = 0, spin = 0, last = 0, cloud = null, yaw = 0.6, pitch = 0.35, drag = null;
    function resizeAtom() {
        if (!atomStage) return;
        var r = atomStage.getBoundingClientRect(); AW = Math.round(r.width); atomCanvas.width = Math.round(AW * DPR); atomCanvas.height = Math.round(AW * DPR);
        if (radCanvas) { var rr = radCanvas.parentNode.getBoundingClientRect(); radCanvas.width = Math.round(rr.width * DPR); radCanvas.height = Math.round(rr.height * DPR); }
        drawAtom(); drawRadial();
    }
    function nucleus(ctx, cx, cy, Z, N, R) {
        var total = Z + N, show = Math.min(total, 300), s = Math.max(1.2, R / Math.sqrt(show) * 0.9);
        for (var i = 0; i < show; i++) {
            var rr = R * Math.sqrt((i + 0.5) / show), a = i * 2.39996323, x = cx + rr * Math.cos(a), y = cy + rr * Math.sin(a);
            var proton = Math.floor(i * Z / total) !== Math.floor((i + 1) * Z / total) || (Z === total);
            ctx.fillStyle = proton ? AMBER : MID; ctx.globalAlpha = proton ? 0.95 : 0.7;
            ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
    }
    function drawShells(ctx) {
        var e = EL[S.el - 1], sh = shells(e.n), n = sh.length, cx = AW / 2, cy = AW / 2;
        var Rn = AW * 0.06 + Math.min(AW * 0.03, Math.sqrt(e.n) * AW * 0.004), Rmax = AW * 0.46, step = (Rmax - Rn * 1.6) / n;
        nucleus(ctx, cx, cy, e.n, neutrons(e), Rn);
        for (var i = 0; i < n; i++) {
            var r = Rn * 1.6 + step * (i + 1), outer = i === n - 1, cnt = sh[i];
            ctx.strokeStyle = outer ? AMBER : DIM; ctx.globalAlpha = outer ? 0.75 : 1; ctx.lineWidth = outer ? 1.5 : 1;
            ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
            var turn = (REDUCED ? 0 : spin) / ((i + 1) * (i + 1)) * (i % 2 ? -1 : 1);
            var dot = Math.max(1.6, Math.min(4, AW * 0.008));
            for (var k = 0; k < cnt; k++) {
                var a = turn + k * Math.PI * 2 / cnt - Math.PI / 2;
                ctx.fillStyle = outer ? AMBER : INK; ctx.beginPath(); ctx.arc(cx + r * Math.cos(a), cy + r * Math.sin(a), dot, 0, Math.PI * 2); ctx.fill();
            }
            ctx.fillStyle = outer ? AMBER : DIM; ctx.font = Math.max(9, AW * 0.024) + "px " + MONO; ctx.textAlign = "left"; ctx.textBaseline = "middle";
            ctx.fillText(String(cnt), cx + r * Math.cos(-0.7) + 4, cy + r * Math.sin(-0.7) - 6);
        }
        ctx.fillStyle = INK; ctx.font = Math.max(10, AW * 0.028) + "px " + MONO; ctx.textAlign = "left"; ctx.textBaseline = "bottom";
        ctx.fillText(e.sym + " · " + e.n + " protons, " + neutrons(e) + " neutrons", AW * 0.03, AW * 0.97);
    }

    // ---- the atom: the cloud ---------------------------------------------------------------
    function chosenSubs() {
        var e = EL[S.el - 1], c = config(e.n), subs = subsOf(c);
        if (S.orbital !== "all" && subs.indexOf(S.orbital) < 0) S.orbital = "all";
        return { e: e, c: c, subs: subs };
    }
    function buildCloud() {
        var ch = chosenSubs(), e = ch.e, c = ch.c, pts = [], tabs = {}, total = REDUCED ? 3000 : 4200;
        var list = S.orbital === "all" ? ch.subs : [S.orbital];
        var weights = list.map(function (sub) { return S.orbital === "all" ? c[sub] : 1; }), wsum = weights.reduce(function (a, b) { return a + b; }, 0);
        list.forEach(function (sub, i) {
            var n = +sub[0], l = L_OF[sub[1]], Z = zeff(e.n, c, sub), T = radialTable(n, l, Z), k = Math.max(60, Math.round(total * weights[i] / wsum));
            tabs[sub] = { T: T, Z: Z, n: n, l: l };
            var m = S.orbital === "all" ? null : Math.min(S.m, 2 * l);
            for (var j = 0; j < k; j++) {
                var r = sampleR(T, Math.random()), d = sampleDir(l, m);
                pts.push([d[0] * r, d[1] * r, d[2] * r, ch.subs.indexOf(sub)]);
            }
        });
        var rs = pts.map(function (p) { return Math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2]); }).sort(function (a, b) { return a - b; });
        cloud = { pts: pts, tabs: tabs, subs: ch.subs, list: list, reach: rs[Math.floor(rs.length * 0.985)] || 1, e: e, c: c };
    }
    function drawCloud(ctx) {
        if (!cloud) buildCloud();
        var cx = AW / 2, cy = AW / 2, sc = AW * 0.44 / cloud.reach * S.zoom, cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
        var dot = Math.max(1, AW * 0.0028);
        ctx.globalCompositeOperation = "lighter";
        for (var i = 0; i < cloud.pts.length; i++) {
            var p = cloud.pts[i], x = p[0] * cyw + p[1] * syw, y0 = -p[0] * syw + p[1] * cyw, z = p[2];
            var y = z * cp + y0 * sp, depth = y0 * cp - z * sp;
            ctx.fillStyle = S.orbital === "all" ? SUB_INK[p[3] % SUB_INK.length] : INK; ctx.globalAlpha = 0.55 + 0.25 * Math.max(-1, Math.min(1, depth * sc / AW * 2));
            ctx.fillRect(cx + x * sc - dot / 2, cy - y * sc - dot / 2, dot, dot);
        }
        ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
        ctx.fillStyle = AMBER; ctx.beginPath(); ctx.arc(cx, cy, Math.max(2, AW * 0.006), 0, Math.PI * 2); ctx.fill();
        // the scale: one Bohr radius
        var a0 = sc; if (a0 > 8 && a0 < AW * 0.4) { ctx.strokeStyle = DIM; ctx.beginPath(); ctx.moveTo(AW * 0.04, AW * 0.95); ctx.lineTo(AW * 0.04 + a0, AW * 0.95); ctx.stroke(); ctx.fillStyle = DIM; ctx.font = Math.max(9, AW * 0.022) + "px " + MONO; ctx.textAlign = "left"; ctx.textBaseline = "bottom"; ctx.fillText("a₀, the Bohr radius", AW * 0.04, AW * 0.94); }
        var e = cloud.e, label = S.orbital === "all" ? "every filled orbital" : S.orbital + (S.orbital[1] === "s" ? "" : ", " + ANG[L_OF[S.orbital[1]]][Math.min(S.m, 2 * L_OF[S.orbital[1]])][1]);
        ctx.fillStyle = INK; ctx.font = Math.max(10, AW * 0.028) + "px " + MONO; ctx.textAlign = "left"; ctx.textBaseline = "top";
        ctx.fillText(e.sym + " · " + label, AW * 0.03, AW * 0.03);
        if (S.orbital === "all") cloud.subs.forEach(function (s, i) { ctx.fillStyle = SUB_INK[i % SUB_INK.length]; ctx.font = Math.max(9, AW * 0.022) + "px " + MONO; ctx.textAlign = "right"; ctx.fillText(s + " " + cloud.c[s], AW * 0.97, AW * 0.03 + i * Math.max(11, AW * 0.028)); });
    }
    function drawAtom() {
        if (!actx || !DATA || !AW) return;
        actx.setTransform(DPR, 0, 0, DPR, 0, 0); actx.fillStyle = PAPER; actx.fillRect(0, 0, AW, AW);
        if (S.view === "cloud") drawCloud(actx); else drawShells(actx);
    }
    // the radial density under the cloud, with the Bohr radii of the same charges marked on its axis
    function drawRadial() {
        if (!rctx || !DATA) return;
        // the panel is hidden in the shells view and has no size there; size the canvas whenever it is shown
        var box = radCanvas.parentNode.getBoundingClientRect();
        if (!box.width) return;
        if (radCanvas.width !== Math.round(box.width * DPR) || radCanvas.height !== Math.round(box.height * DPR)) { radCanvas.width = Math.round(box.width * DPR); radCanvas.height = Math.round(box.height * DPR); }
        var Wd = radCanvas.width / DPR, Ht = radCanvas.height / DPR, ctx = rctx;
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = PAPER; ctx.fillRect(0, 0, Wd, Ht);
        if (!cloud) buildCloud();
        var list = cloud.list, rmax = cloud.reach * 1.15 / S.zoom, pad = 28, x0 = pad, x1 = Wd - 10, y0 = Ht - 22, y1 = 10, N = 260, sums = new Float64Array(N + 1), per = [];
        list.forEach(function (sub) {
            var t = cloud.tabs[sub], w = S.orbital === "all" ? cloud.c[sub] : 1, arr = new Float64Array(N + 1);
            for (var i = 0; i <= N; i++) { var r = i / N * rmax; arr[i] = (r <= t.T.rmax ? densityAt(t.T, r) : 0) * w; sums[i] += arr[i]; }
            per.push([sub, arr]);
        });
        var top = 0; for (var i = 0; i <= N; i++) top = Math.max(top, sums[i]);
        ctx.strokeStyle = DIM; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x0, y0); ctx.lineTo(x1, y0); ctx.stroke();
        ctx.fillStyle = DIM; ctx.font = "10px " + MONO; ctx.textAlign = "center"; ctx.textBaseline = "top";
        var raw = rmax / 5, mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), stepA = raw / mag > 5 ? 10 * mag : raw / mag > 2 ? 5 * mag : raw / mag > 1 ? 2 * mag : mag;
        for (var k = 0, a = 0; a <= rmax * 0.97; a = ++k * stepA) { var x = x0 + a / rmax * (x1 - x0); ctx.fillText(String(Math.round(a * 1000) / 1000), x, y0 + 4); ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 + 3); ctx.stroke(); }
        ctx.textAlign = "right"; ctx.fillText("a₀", x1, y0 + 4);
        // the Bohr radius of each shell, n²/Z with the screened charge
        var marks = {};
        list.forEach(function (sub) { var t = cloud.tabs[sub]; if (!marks[t.n] || cloud.c[sub] > marks[t.n].k) marks[t.n] = { r: t.n * t.n / t.Z, k: cloud.c[sub] }; });
        var lastX = -99;
        Object.keys(marks).forEach(function (n) {
            var x = x0 + marks[n].r / rmax * (x1 - x0); if (x > x1) return;
            ctx.strokeStyle = AMBER; ctx.globalAlpha = 0.7; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(x, y1 + 13); ctx.lineTo(x, y0); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
            if (x - lastX > 26) { ctx.fillStyle = AMBER; ctx.textAlign = "center"; ctx.textBaseline = "top"; ctx.fillText("n=" + n, x, y1); lastX = x; }
        });
        function curve(arr, col, wdt) { ctx.strokeStyle = col; ctx.lineWidth = wdt; ctx.beginPath(); for (var i = 0; i <= N; i++) { var x = x0 + i / N * (x1 - x0), y = y0 - arr[i] / top * (y0 - y1 - 14); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); }
        if (S.orbital === "all") per.forEach(function (p) { curve(p[1], hexA(SUB_INK[cloud.subs.indexOf(p[0]) % SUB_INK.length], 0.55), 1); });
        curve(sums, INK, 1.6);
        if (Wd >= 560) { ctx.fillStyle = DIM; ctx.textAlign = "right"; ctx.textBaseline = "top"; ctx.fillText("how likely at each distance", x1, y1); }
    }
    function caption() {
        if (!atomCap || !DATA) return;
        var e = EL[S.el - 1], c = config(e.n), s;
        if (S.view !== "cloud") {
            s = "Bohr's picture, 1913: " + e.n + " protons and about " + neutrons(e) + " neutrons (the weight rounded, less the protons) in the nucleus, and the electrons on rings by shell, " + shells(e.n).join(", ") + ". The outer ring is lit: it is the one chemistry happens on. The rings are a picture, not a place; the cloud is what the electrons are thought to do.";
        } else {
            var subs = S.orbital === "all" ? subsOf(c) : [S.orbital];
            var z = subs.map(function (k) { return k + " " + (Math.round(zeff(e.n, c, k) * 100) / 100); }).join(", ");
            s = (e.n === 1 ? "Hydrogen's orbitals are exact: the cloud is sampled from the solution of Schrödinger's equation itself, with the nucleus's whole charge. " : "Every atom but hydrogen is drawn with hydrogen's orbitals and a smaller nuclear charge, screened by the electrons inside by Slater's rules of 1930, which is the textbook approximation, not the truth: the charge each sees, " + z + ". ")
                + "Each dot is one place the electron might be found, drawn at random from the density" + (S.orbital === "all" ? "; every filled subshell is overlaid in its own ink, each spread evenly round as a filled one is" : ", the real orbital the chemists draw, with its lobes and the nodes where it is never found") + ". Drag to turn it, and zoom with the slider or the wheel to see the inner shells; the plot zooms with it. Under it, the chance at each distance from the nucleus, and the Bohr radius of each shell for the same charge, dashed: where they meet the two pictures agree.";
        }
        atomCap.textContent = s;
    }
    function setButtons() {
        if (colorsOut) colorsOut.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.color === S.color)); });
        if (viewsOut) viewsOut.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.view === S.view)); });
        if (orbitalsOut) {
            var ch = chosenSubs();
            orbitalsOut.hidden = S.view !== "cloud";
            if (radCanvas) radCanvas.parentNode.hidden = S.view !== "cloud";
            orbitalsOut.innerHTML = "<button type=\"button\" data-orbital=\"all\" aria-pressed=\"" + (S.orbital === "all") + "\">the whole atom</button> " + ch.subs.map(function (k) { return "<button type=\"button\" data-orbital=\"" + k + "\" aria-pressed=\"" + (S.orbital === k) + "\">" + k + "</button>"; }).join(" ");
        }
        if (mOut) {
            var l = S.orbital === "all" ? 0 : L_OF[S.orbital[1]];
            mOut.hidden = S.view !== "cloud" || l === 0;
            mOut.innerHTML = l ? ANG[l].map(function (a, i) { return "<button type=\"button\" data-m=\"" + i + "\" aria-pressed=\"" + (Math.min(S.m, 2 * l) === i) + "\">" + a[1] + "</button>"; }).join(" ") : "";
        }
        if (zoomRow) {
            zoomRow.hidden = S.view !== "cloud";
            if (zoomIn) zoomIn.value = String(Math.round(Math.log(S.zoom) / Math.log(ZOOM_MAX) * 100));
            if (zoomOut && S.view === "cloud" && !cloud) buildCloud();
            if (zoomOut && cloud) { var span = cloud.reach / S.zoom; zoomOut.textContent = (Math.round(S.zoom * 10) / 10) + "×, out to " + (span >= 10 ? Math.round(span) : span >= 1 ? Math.round(span * 10) / 10 : Math.round(span * 100) / 100) + " a₀"; }
        }
        if (legendOut) legend();
        var tempRow = $("el-temp-row"); if (tempRow) tempRow.classList.toggle("on", S.color === "state");
        if (tempIn) tempIn.value = String(S.T); if (tempOut) tempOut.textContent = Math.round(S.T) + " K, " + Math.round(S.T - 273.15) + " °C" + (Math.round(S.T) === 298 ? ", a room" : "");
        if (yearIn) yearIn.value = String(S.year); if (yearOut) yearOut.textContent = S.year === YEAR_MAX ? "now, " + EL.length + " known" : S.year + ", " + EL.filter(function (e) { return known(e, S.year); }).length + " known" + (S.year >= 1869 && S.year < 1886 ? "; Mendeleev's gaps marked" : "");
    }
    function legend() {
        var items;
        if (S.color === "family") items = FAMILY.map(function (f) { return "<button type=\"button\" data-family=\"" + f[0] + "\" aria-pressed=\"" + (S.fam === f[0]) + "\"><i style=\"background:" + f[1] + "\"></i>" + f[0] + "</button>"; });
        else if (S.color === "block") items = Object.keys(BLOCK_INK).map(function (b) { return "<span><i style=\"background:" + BLOCK_INK[b] + "\"></i>" + b + "-block</span>"; });
        else if (S.color === "state") items = Object.keys(STATE_INK).map(function (b) { return "<span><i style=\"background:" + STATE_INK[b] + "\"></i>" + b + "</span>"; });
        else if (S.color === "year") items = ERAS.map(function (x) { return "<span><i style=\"background:" + x[2] + "\"></i>" + x[1] + "</span>"; });
        else if (S.color === "planet") items = Object.keys(ELEMENT_INK).map(function (x) { return "<span><i style=\"background:" + ELEMENT_INK[x] + "\"></i>its planet in a " + x.toLowerCase() + " sign</span>"; }).concat(["<span>✶ named for a body in the sky</span>"]);
        else items = SOLFA.map(function (x, i) { return "<span><i style=\"background:" + NOTE_INK[i] + "\"></i>" + x + ", " + NOTE[i] + "</span>"; });
        legendOut.innerHTML = items.join(" ") + (S.fam ? " <button type=\"button\" data-family=\"\">all</button>" : "");
        if (skyOut) skyOut.innerHTML = S.color === "planet" ? skyLine() : "";
    }
    function skyLine() {
        if (!skyNow) return "The sky is not in.";
        return "Where the seven stand now: " + ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"].map(function (p) { var b = bodyOf(p); return b ? GLYPH[p] + " " + the(p) + " in " + b.sign.sign.name + (b.retrograde ? ", retrograde" : "") + ", so " + EL[BY[PLANET_METAL[p]] - 1].name.toLowerCase() + " in " + b.sign.sign.element.toLowerCase() : ""; }).filter(Boolean).join("; ") + ". The <a href=\"/temple/zodiac/\">wheel</a> draws it.";
    }
    function hourLine() {
        if (!hourOut) return;
        hourNow = window.Hours && window.Hours.now ? window.Hours.now() : null;
        if (!hourNow) { hourOut.textContent = ""; return; }
        var s = PLANET_METAL[hourNow.planet], e = EL[BY[s] - 1];
        hourOut.innerHTML = "It is the hour of " + the(hourNow.planet) + " " + hourNow.sign + ", until " + window.Hours.hm(hourNow.end) + ", and its metal, <a href=\"#el=" + s + "\" data-el=\"" + s + "\">" + e.name.toLowerCase() + "</a>, is lit on the table with a dashed line.";
    }

    // ---- hands ----------------------------------------------------------------------------------
    function go(n, quiet) { S.el = n; cloud = null; if (S.orbital !== "all") { var c = config(n); if (!c[S.orbital]) S.orbital = "all"; } refresh(quiet); }
    function refresh(quiet) { setButtons(); drawTable(); tell(); caption(); drawAtom(); drawRadial(); if (!quiet) keep(); }
    tableCanvas.addEventListener("click", function (ev) { var r = tableCanvas.getBoundingClientRect(), e = cellAt(ev.clientX - r.left, ev.clientY - r.top); if (e) go(e.n); });
    function neighbour(e, dr, dc) {
        var row = e.where.row + dr, col = e.where.col + dc;
        while (row >= 0 && row <= 9 && col >= 0 && col <= 17) {
            for (var i = 0; i < EL.length; i++) { var x = EL[i].where; if (x.row === row && x.col === col) return EL[i]; }
            row += dr; col += dc;
        }
        return null;
    }
    document.addEventListener("keydown", function (ev) {
        if (ev.target && /^(input|textarea|select)$/i.test(ev.target.tagName)) return;
        var e = EL[S.el - 1], k = ev.key, to = null;
        if (k === "ArrowLeft") to = neighbour(e, 0, -1) || EL[Math.max(0, e.n - 2)];
        else if (k === "ArrowRight") to = neighbour(e, 0, 1) || EL[Math.min(117, e.n)];
        else if (k === "ArrowUp") to = neighbour(e, -1, 0);
        else if (k === "ArrowDown") to = neighbour(e, 1, 0);
        else return;
        ev.preventDefault(); if (to) go(to.n);
    });
    if (colorsOut) {
        colorsOut.innerHTML = COLORS.map(function (c) { return "<button type=\"button\" data-color=\"" + c[0] + "\">" + c[1] + "</button>"; }).join(" ");
        colorsOut.addEventListener("click", function (ev) { var b = ev.target.closest("button"); if (!b) return; S.color = b.dataset.color; if (S.color !== "family") S.fam = null; lit = null; refresh(); });
    }
    if (legendOut) legendOut.addEventListener("click", function (ev) { var b = ev.target.closest("button[data-family]"); if (!b) return; S.fam = b.dataset.family && S.fam !== b.dataset.family ? b.dataset.family : null; refresh(); });
    if (tempIn) tempIn.addEventListener("input", function () { S.T = +tempIn.value; if (S.color !== "state") S.color = "state"; refresh(); });
    if (yearIn) yearIn.addEventListener("input", function () { S.year = +yearIn.value; refresh(); });
    if (viewsOut) viewsOut.addEventListener("click", function (ev) { var b = ev.target.closest("button"); if (!b) return; S.view = b.dataset.view; cloud = null; refresh(); });
    if (orbitalsOut) orbitalsOut.addEventListener("click", function (ev) { var b = ev.target.closest("button"); if (!b) return; S.orbital = b.dataset.orbital; S.m = S.orbital[1] === "p" ? 2 : S.orbital[1] === "d" ? 2 : S.orbital[1] === "f" ? 3 : 0; cloud = null; refresh(); });
    function setZoom(z) { S.zoom = clampZoom(z); setButtons(); drawAtom(); drawRadial(); keep(); }
    if (zoomIn) zoomIn.addEventListener("input", function () { setZoom(Math.pow(ZOOM_MAX, +zoomIn.value / 100)); });
    if (zoomRow) zoomRow.addEventListener("click", function (ev) { var b = ev.target.closest("button[data-zoom]"); if (b) setZoom(b.dataset.zoom === "core" ? coreZoom() : +b.dataset.zoom); });
    // "the core": everything inside the outer shell, framed with room round it; for a single orbital, its own Bohr radius
    function coreZoom() {
        if (!cloud) buildCloud();
        var tabs = cloud.list.map(function (k) { return cloud.tabs[k]; }), top = Math.max.apply(null, tabs.map(function (t) { return t.n; })), r = 0;
        tabs.forEach(function (t) { if ((tabs.length === 1 || t.n === top - 1) && t.n * t.n / t.Z > r) r = t.n * t.n / t.Z; });
        return r ? clampZoom(cloud.reach / (r * 2.2)) : 1;
    }
    if (mOut) mOut.addEventListener("click", function (ev) { var b = ev.target.closest("button"); if (!b) return; S.m = +b.dataset.m; cloud = null; refresh(); });
    if (fourOut) fourOut.addEventListener("click", function (ev) {
        var b = ev.target.closest("button[data-els]"); if (!b) return;
        var on = b.getAttribute("aria-pressed") === "true";
        fourOut.querySelectorAll("button[data-els]").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
        lit = on ? null : b.dataset.els.split(" "); if (!on) b.setAttribute("aria-pressed", "true");
        S.fam = null; refresh(true); tableStage.scrollIntoView({ block: "nearest", behavior: REDUCED ? "auto" : "smooth" });
    });
    document.addEventListener("click", function (ev) { var a = ev.target.closest && ev.target.closest("a[data-el]"); if (!a) return; ev.preventDefault(); go(BY[a.dataset.el]); });
    if (atomCanvas) {
        atomCanvas.addEventListener("pointerdown", function (ev) { if (S.view !== "cloud") return; drag = { x: ev.clientX, y: ev.clientY, yaw: yaw, pitch: pitch }; atomCanvas.setPointerCapture(ev.pointerId); });
        atomCanvas.addEventListener("pointermove", function (ev) { if (!drag) return; yaw = drag.yaw + (ev.clientX - drag.x) * 0.01; pitch = Math.max(-1.5, Math.min(1.5, drag.pitch + (ev.clientY - drag.y) * 0.01)); drawAtom(); });
        atomCanvas.addEventListener("pointerup", function () { drag = null; });
        // the wheel zooms the cloud, but at either end of the zoom it is the page's again, so the page is never stuck under the pointer
        atomCanvas.addEventListener("wheel", function (ev) { if (S.view !== "cloud") return; var z = clampZoom(S.zoom * Math.exp(-ev.deltaY * 0.0015)); if (z === S.zoom) return; ev.preventDefault(); setZoom(z); }, { passive: false });
        atomCanvas.addEventListener("pointercancel", function () { drag = null; });
    }
    window.addEventListener("hashchange", function () { if (fromHash()) { cloud = null; refresh(true); } });
    addEventListener("resize", function () { resizeTable(); resizeAtom(); });
    function frame(t) {
        var dt = last ? Math.min(100, t - last) : 16; last = t;
        if (!REDUCED && !document.hidden) {
            spin += dt * 0.0006;
            if (S.view === "cloud" && !drag) yaw += dt * 0.00012;
            drawAtom();
        }
        requestAnimationFrame(frame);
    }

    fetch("/temple/elements.json").then(function (r) { return r.json(); }).then(function (d) {
        DATA = d; EL = d.elements;
        EL.forEach(function (e) { e.where = place(e.n); BY[e.sym] = e.n; BY[e.sym.toLowerCase()] = e.n; BY[e.name.toLowerCase()] = e.n; });
        BY.quicksilver = 80; BY.sulphur = 16; BY.aluminum = 13; BY.cesium = 55;
        if (window.Zodiac) { try { skyNow = window.Zodiac.sky(new Date()); } catch (err) { skyNow = null; } }
        hourLine(); setInterval(function () { hourLine(); drawTable(); }, 60000);
        fromHash();
        resizeTable(); resizeAtom(); refresh(true);
        if (!REDUCED) requestAnimationFrame(frame);
        window.Elements = {
            data: d, config: config, confText: confText, shells: shells, zeff: zeff, stateAt: stateAt, place: place, spectrum: spectrum, radialTable: radialTable,
            go: function (x) { var n = typeof x === "number" ? x : BY[String(x).toLowerCase()]; if (n) go(n); }, state: function () { return JSON.parse(JSON.stringify(S)); }, hash: toHash
        };
    }).catch(function (err) { if (cellOut) cellOut.textContent = "the table did not load."; if (window.console) console.error(err); });
})();
