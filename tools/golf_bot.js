// The bot behind the numbers in golf/README.md: it plays whole rounds of
// golf with the game's own aim, club and tick, struck straight, and gives
// the score to par. Paste it into the console on /golf/ and run:
//
//     golfSuite()                      // eight courses, three ways each
//     golfRound(101, "calm", 0)        // one round: seed, "calm" or "seeded", power error
//
// "calm" is no wind at all; "seeded" is each hole's own wind from the course
// seed (never Portland's live wind). The error is a normal spread on the
// power the tick asks for: 0.08 is 8%. It plays on the page's own game, so
// it leaves the round you were playing behind; reload to get it back.
"use strict";

window.golfRound = function (seed, wind, err) {
    location.hash = "#seed=" + seed;
    window.dispatchEvent(new HashChangeEvent("hashchange"));    // now, not after this script
    Golf.start(); Golf.tick(100);
    if (Golf.seed !== seed) throw new Error("the course is " + Golf.seed + ", not " + seed);
    var r = seed * 48271 % 2147483647 || 1;
    function rnd() { r = r * 48271 % 2147483647; return r / 2147483647; }
    function gauss() { return Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd()); }
    var total = 0, par = 0, holes = [];
    for (var h = 0; h < 9; h++) {
        Golf.holeTo(h); Golf.calm(); Golf.rain(false);
        if (wind === "calm") Golf.hole.wind = { mph: 0, dir: 0 };
        Golf.put(Golf.ball.x, Golf.ball.z);                     // aim and club chosen again in this wind
        for (var n = 0; Golf.mode !== "holed" && n < 12; n++) {
            var need = Math.min(1, Golf.need());
            Golf.strike(Math.max(0.05, Math.min(1.1, need * (1 + err * gauss()))), 0);
            if (Golf.settle() === "penalty") Golf.settle();
            if (Golf.mode === "rest") Golf.tick(50);
        }
        holes.push(Golf.strokes); total += Golf.strokes; par += Golf.hole.par;
    }
    return { seed: seed, toPar: total - par, holes: holes.join("") };
};

window.golfSuite = function () {
    var out = {};
    [["calm", "calm", 0], ["8% error", "calm", 0.08], ["seeded wind", "seeded", 0]].forEach(function (w) {
        var rs = [];
        for (var s = 101; s <= 108; s++) rs.push(golfRound(s, w[1], w[2]));
        out[w[0]] = { mean: +(rs.reduce(function (a, x) { return a + x.toPar; }, 0) / rs.length).toFixed(1),
                      rounds: rs.map(function (x) { return x.toPar; }).join(" ") };
    });
    return out;
};
