---
layout: post
title: "Making Golf"
date: 2026-12-11
description: "How the site's golf game was made: a course from the date, a ball that obeys the physics, advice that comes from running the shot, and a bug under the trees."
image: /golf/share.jpg
---

![A golf hole drawn as a glowing wireframe on black: a green grid of fairway rolling up to a raised yellow green with a red flag on it, blue lines of water to the left, triangle trees on the right, and a dark sky above.](/golf/share.jpg)

[Golf](/golf/) is the cabinet in the corner of the bar, the one with the trackball worn smooth: nine holes drawn in phosphor, a new course every day, and a swing that is a pull back and a push through. It went up on 26 October, and I have been adding to it since. Claude wrote the code, about 2,500 lines in one file, and I played it and made the calls. This post is how it works, the one idea that holds it together, and a bug we fixed today.

## A course from the date

Everyone who opens the game today plays the same nine holes, and tomorrow everyone plays a different nine. There is no server and no list of courses. The date is the seed: today it is 20261211, and every hill, bunker, pond and tree grows from that number.

Each hole is a bent line from the tee to the green, and every point on the ground is classified by how far it is from that line: fairway close in, then rough, then sixteen yards of trees, then out of bounds. The ground is two layers of noise, cut flat for the tee and tilted for the green. About two holes in three get a shape of their own on top: a creek to carry, a tee raised above the ground in front, a fairway split by a strip of rough, or a pin tucked behind a bunker. Each hole is also turned on the compass, so the wind that helps you on one hole is in your face on the next.

The drawing is the [backrooms](/backrooms/) engine taken outdoors. Every patch of ground is a flat shape in the world, filled black and outlined in colour, painted from far to near so the near hills hide the far ones.

## The ball obeys the physics

Each club has a carry, the distance its full shot flies on flat ground in still air: 245 yards for the driver, down to 78 for the sand wedge. The game works out, once, the launch speed that gives that carry. After that the ball is on its own: gravity, a little drag, lift from the backspin, the wind the whole time it is up, and a hook or slice that fades out. It bounces off the slope it lands on, checks on the green if it has spin, and rolls downhill until the grass stops it.

The trees are part of it. A ball that flies into a canopy loses most of its speed and drops, and one that hits a trunk comes back at you.

The wind is real, too. When the page loads it asks the weather service for the latest observation at Portland's airport and lays it over every hole. If it is raining at the airport, it rains on the course, and the greens hold and run slower.

## The advice comes from running the shot

This is the idea that holds the game together. Everything the game tells you about a shot, it finds out by playing it first.

Before you swing, the game takes a copy of the ball and hits it, unseen, at the power you have set, with the same code the real shot uses, through the same wind, slopes and trees. Where that copy stops is the ring on the ground, and its path is the aim line. The light tick on the power meter is the power that stops the copy at the pin. That is the shot to play, so the tick has already allowed for the roll, the wind, the hill and the slope of the green.

Because the advice and the shot run the same code, they agree: a full shot stops within half a yard of the ring. It took a pull request in November to get there, and a second Claude session reviewed that one and sent back four notes, all fixed.

## The bug under the trees

Reviewing those fixes, it flagged one more thing, which stayed open until today. To find the tick, the game halved its way to the answer: try half power, and if it falls short try three quarters, and so on. That works as long as more power always means further. Under a tree it does not. Past some power the ball clips the branches and drops, so a harder shot can land shorter than a soft one, and the halving could settle on that edge and leave the tick yards from the pin.

Here is the bug, cut down to a few lines. A full swing goes 200 yards, but past 0.7 power the ball hits the branches and keeps only 60% of its distance:

```js
function distance(power) {
  const flight = 200 * power;                    // a full swing goes 200 yards
  return power > 0.7 ? flight * 0.6 : flight;    // past 0.7, the branches knock it down
}

function halve(target) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    if (distance(mid) < target) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}
```

Ask it for 130 yards. Half power goes 100, short, so it tries three quarters. That clips the tree and goes 90, still short, so it keeps going up, and ends at full power, which goes 120. The answer was 0.65, which goes 130 under the branches, but halving never looked there.

The fix is to try powers in steps and keep the closest:

```js
function scan(target) {
  let best = 0;
  for (let p = 0; p <= 1; p += 0.05) {
    if (Math.abs(distance(p) - target) < Math.abs(distance(best) - target)) best = p;
  }
  return best;
}
```

`scan(130)` gives 0.65, and 130 yards. The game's version tries halving first, because it is quick and right nearly every time, and only falls back to stepping when the answer misses the pin or the shot finds the trees. It also narrows in between steps, and prefers a shot that stays clear of the branches and inside a full swing.

I measured it before and after at 230 spots across today's course, behind trees and out in the open. At 92 of them some power can put the ball within a yard and a half of the pin. The old tick missed at nine of those, one by 55 yards. The new one hits all 92.

## A bot plays it

To check that the advice is good advice, a bot plays whole rounds with it: the game's own aim, club and tick, swung dead straight. In still air it goes round about nine and a half under par. With a little error in its power it is about three under, and in each hole's own wind about two under. Before today's fix the still-air figure was 8.3 under, so the bug cost the bot about a stroke a round. The bot is in the repository now, `tools/golf_bot.js`, and pastes into the browser console on the game's page.

A person is not that bot. You have to read the green, and a swing is a flick of the mouse or thumb, not a number, so the tick is a target you aim for and miss by a bit, like a real swing.

## The rest is for fun

The cabinet keeps a record board: the longest drive, the longest putt, the nearest the pin on a par 3, the best round. Post your card when you finish and your name goes on the clubhouse board with today's other rounds, with nobody signing in to anything.

On one hole in five, a while after you get there, something tall walks out of the trees, pauses and goes back. Once in a while Mt Hood, on the horizon, erupts. There is a muzak button for the clubhouse speaker. None of it is any help with your score.

[Play today's course](/golf/), or put `#seed=` and any number at the end of the address to play another one.
