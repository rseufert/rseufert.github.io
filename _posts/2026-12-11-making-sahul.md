---
layout: post
title: "Making Sahul"
date: 2026-12-11
description: "How Sahul, a game about deep time in ancient Australia, was made in three days: the rule for sources, a sea drawn from heights, and code a kid can follow."
image: /sahul/share.png
---

![A camp at dusk on a lake shore, drawn in blocky pixels: a fire with dark figures round it, three spears stood in the ground, a rock covered in red hand stencils, and a low sun in a pink sky.](/sahul/tile.png)

[Sahul](/sahul/) is a game about deep time in ancient Australia. About 48,000 years ago the sea stood far lower than it does now, and Australia, New Guinea and Tasmania were one land, which is now called Sahul. People were already living on it. You guide one band of them, season by season, for as long as two thousand generations, while the climate changes underneath.

It was made in three days, 9 to 11 December, in about fifty commits. Claude wrote every line of the game's own code and drew every picture in code. I set the rules and made the calls. This post is how it went, what the game will and won't do, and, at the end, a few of its ideas cut down to code small enough for a kid learning to program.

## It started as the wrong game

My first message was this, typos and all:

> I think I would like to make a game about deep time ancient australia. maybe too much to live on the site. 40k year ago aborigine. dream time. civ ish top down and explorable first person like daggerfall

Before writing any code, Claude pushed back on three things. A Civilization-style game of cities, conquest and progress fits this badly: what is remarkable about the people of Sahul is that they stayed, and knew their country well enough to live in it through an ice age. "Aboriginal people" is the word in use now, and "Aborigine" reads as dated. And the Dreaming is not a mythology. It is living law and belief, its stories belong to particular nations, and some of them are restricted, so a game should not make them up or retell them without their owners.

I agreed, and gave the one rule the whole game runs on: draw on established public sources and archaeological evidence. The first slice landed the same day: a map, one band, four seasons, water, and a walk on foot at Lake Mungo.

## Every fact has a source

The game's `SOURCES.md` is about 4,600 lines. Every fact the game states names the page or paper it came from. Anything resting on Wikipedia, a press release or an encyclopedia is marked **Secondary**. Anything the game made up, such as a rule, a number or a colour, is labelled as the game's own, in the note on screen and in the sources.

On the second day Claude went back through every section and replaced Wikipedia with the papers behind it wherever it could find them. That pass turned up about seventy places where a primary source disagreed with what the game said. Each one is marked **Differs**, and the game was changed to follow the primary. Kosciuszko's ice was at its greatest before about 59,000 years ago, not at 20,000. A phrase for burning country came out, because no page that could be read carried it. The start date moved twice, from 42,000 to 45,000 years ago at my request and then to 48,000 because the papers called for it, and each move reworded dozens of notes. When it moved to 48,000, Claude told me Genyornis, the giant flightless bird, would be alive and well at the new start. The papers put it near its end even then, and the game's note says so.

## The map is measured, and the sea does the rest

![The whole of Sahul from above: New Guinea and Australia joined across a broad plain where Torres Strait and the Gulf of Carpentaria are now, Tasmania joined in the south, and the dry centre with its pale salt pans.](/blog/sahul_map.jpg)

*The whole of Sahul at the start of the game. Nobody drew this coast.*

Nobody drew the coastline. The map is real heights, built from open terrain tiles, and the game puts the sea 65 metres below today's. Australia, New Guinea and Tasmania come out as one land on their own. The 65 metres is the game's reading between published figures of about 60 to 90 metres for the period, and the game says so. After that the sea follows a line through dated figures: down to 134 metres below today's around 21,000 years ago, then back up as the ice melts, until the plains to Tasmania and New Guinea go under.

The hard part is that "lower than the sea" is not the same as "sea". Kati Thanda–Lake Eyre is about 15 metres below sea level today, and it is not under the ocean, because the ocean can't get to it. So the game floods in from the edge of the map once, and records for every square the height the sea would have to reach to get there. After that, any year's coast is a single comparison per square. The same numbers tell the game when the sea will cover a place, or cut it off as an island, so a camp on the plain can say roughly when the water will come.

## No tech tree

A band doesn't level up. What it gathers is knowledge of country: where water lasts and in which seasons, what there is to eat and when, where the other bands are and whether they are kin. The antagonist is the climate. The big animals thin out, the inland lakes dry towards the coldest years, and then the sea rises and takes the shelf.

Knowledge lives in people. Everyone in the band has an age, and each person carries the country they have walked since they were about ten. When the last person who walked a stretch of country dies, it is kept in song: the band still knows there is water there, and in which seasons, but not where. On the map it turns from a sharp shape into a soft blur, until the band walks it again. The blur was my idea, and it is the game's own device, not a claim about how songs work. The sources say the words of a song can tell where the waterholes are, and the game's notes say that too.

It took three tries to get there. Claude's first version, never released, let the old pass their country on by the fire. In a sixty-season test nothing was ever lost, which made the whole idea pointless, so that came out. What shipped first was harsher: country was forgotten outright when its last walker died. I asked for a middle ground, and that became the song.

A season is one turn, but you can also leave the band for a generation of twenty-five years, or for a thousand, and watch the world change. Claude proposed following one life, and I loved it: "the crusader kings life angle but less brutal", as I put it then. So the game follows one person of the band from childhood to old age, then a child you choose. They have no name, no words and no thoughts; the game won't invent those for real people. Hardship passes them over.

## What the game won't do

Some of the most important design work was deciding what to leave out.

- **No invented stories.** The Dreaming page explains the word, says it is not a time long ago, and reports where sources differ on whether to call it a religion. It marks 21 places on the map. At each it gives only what has already been said in public, says whose words they are, whether the people's own, a park's or a researcher's, and names the source.
- **No Ancestral Beings, no human figures from rock art, and no designs made up "in an Aboriginal style".** I pushed on this. I want to respect the culture, but not fear appropriation so much that it ends up left out. So the game draws likenesses, in code, of a few ancient paintings and engravings that their custodians or a park already show to the public. Each comes with its place, its people, its age and its source, and is labelled as a likeness, not a copy.
- **No song.** The sounds are wind, water, fire, birds and insects, all made in code, and, on the opening screen, a low drone of plain tones, which is no instrument and no one's song.
- **People are plain figures in the flat colours of paint**: charcoal, red ochre, yellow ochre and white clay. They were dark silhouettes at first, and I worried that could read badly.
- **Nobody is put in a place they can't be shown to have been.** I asked for each place to say "future land of" a nation. Claude changed it to "Today, the Country of", because no one can say who lived where 48,000 years ago.

Claude's working rule for all of this: physics and geometry can be worked out, people can't. The night sky is turned back to each year from the drift of the Earth's axis and of the stars, and the year the sea reaches a place is computed from the heights. Names, languages, beliefs and kinship for the game's years are never worked out.

The last thing built was two doors on the opening screen. **Lead a band** keeps the hardship, because the hardship is the point. **Explore the country** is a reference view: the whole map known, any year and any season, every note in the field book open, and nothing saved.

## Code a kid can follow

Most of Sahul's ideas get simple once you squint. Here are a few of them cut down to plain JavaScript you can paste into a browser's console (press F12, choose Console) or run with Node. Each is **simplified from the real code**, which is [on GitHub](https://github.com/rseufert/sahul) if you want to see the grown-up version.

### Land or sea?

Every square on the map has a height in metres. Below zero means lower than today's sea. If the sea was 65 metres lower, is a place land or sea?

```js
// How high each place is, in metres. Below zero means lower than today's sea.
const heights = [120, 40, -20, -90, -150];

// 48,000 years ago the sea stood about 65 metres lower than it does now.
const seaLevel = -65;

for (const height of heights) {
  if (height < seaLevel) {
    console.log(height + " m: sea");
  } else {
    console.log(height + " m: land");
  }
}
```

The square at −20 metres is under the sea today, but it was dry land then. That's the whole trick behind the map. **Try it:** set `seaLevel` to `-134`, the lowest the sea went, and see what else comes out of the water.

### A whole map in one list

The game's map is 1,320 squares wide and 1,128 tall, about 1.5 million squares. It keeps them all in one long list, row after row. To find square (x, y), you count past `y` whole rows and then `x` more:

```js
// A tiny map, 4 squares wide and 3 tall, stored as ONE long list.
const W = 4;
const heights = [
  10, 20, 30, 40,    // row 0
  50, 60, 70, 80,    // row 1
  90, 99, 88, 77     // row 2
];

// Square (x, y) lives at position y * W + x in the list.
function heightAt(x, y) {
  return heights[y * W + x];
}

console.log(heightAt(0, 0));   // 10: top left
console.log(heightAt(2, 1));   // 70: row 1, three along
```

`y * W + x` turns up all over the real code, in `js/land.js`.

### Level two: the sea has to get there

Here's the catch from earlier. A dry lake 15 metres below sea level is "lower than the sea", but it isn't sea, because hills are in the way. The answer is a **flood fill**: start the sea at the edges of the map, and let it spread one square at a time to any neighbour that is lower than the water.

```js
// A map 7 squares wide and 5 tall. The middle is a dry lake below sea level,
// with hills all round it.
const W = 7, H = 5;
const heights = [
  -90, -90, -90, -90, -90, -90, -90,
  -90,  20,  30,  25,  30,  20, -90,
  -90,  20, -10, -15, -10,  20, -90,
  -90,  20,  30,  25,  30,  20, -90,
  -90, -90, -90, -90, -90, -90, -90
];
const seaLevel = 0;   // today's sea

// Start with every square on the edge of the map that is under the sea,
// then let the sea spread to any neighbour that is lower than it.
const isSea = new Array(W * H).fill(false);
const toVisit = [];
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const onEdge = x === 0 || y === 0 || x === W - 1 || y === H - 1;
    const i = y * W + x;
    if (onEdge && heights[i] < seaLevel) { isSea[i] = true; toVisit.push(i); }
  }
}
while (toVisit.length > 0) {
  const i = toVisit.pop();
  const x = i % W, y = Math.floor(i / W);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
    const n = ny * W + nx;
    if (!isSea[n] && heights[n] < seaLevel) { isSea[n] = true; toVisit.push(n); }
  }
}

// Draw both answers side by side: ~ is sea, # is land.
console.log("simple    flood");
for (let y = 0; y < H; y++) {
  let simple = "", flood = "";
  for (let x = 0; x < W; x++) {
    simple += heights[y * W + x] < seaLevel ? "~" : "#";
    flood += isSea[y * W + x] ? "~" : "#";
  }
  console.log(simple + "   " + flood);
}
```

It prints:

```
simple    flood
~~~~~~~   ~~~~~~~
~#####~   ~#####~
~#~~~#~   ~#####~
~#####~   ~#####~
~~~~~~~   ~~~~~~~
```

On the left, the simple `height < seaLevel` test floods the lake. On the right, the flood fill knows the sea can't reach it. **Try it:** change one of the `25`s in the bottom row of hills to `-5`, which opens a gap, and run it again. The real version, `tides()` in `js/land.js`, goes further: rather than flooding at one sea level, it works out for every square the lowest sea that would reach it, so the coast for any year comes free.

### The seasons go round

A turn is a season. After spring comes summer again. The `%` sign (remainder) makes the count wrap back to zero:

```js
const SEASONS = ["summer", "autumn", "winter", "spring"];

let season = 0;   // start in summer
for (let turn = 1; turn <= 6; turn++) {
  console.log("Turn " + turn + ": " + SEASONS[season]);
  season = (season + 1) % 4;   // after spring (3) comes summer (0) again
}
```

The real line, in `js/band.js`, is `(state.season + 1) % 4`. The game starts in summer, which in the south is December to February.

### Is there water at the camp?

A camp doesn't only use its own square; it can walk to water nearby. So the game looks at the camp's square and the squares around it, and says yes as soon as any one has water in this season. Here each square has four true-or-false answers, one per season:

```js
// For each square: is there water in [summer, autumn, winter, spring]?
const W = 3;
const water = [
  [false, false, false, false], [false, false, true, true],  [false, false, false, false],
  [false, false, false, false], [false, false, false, false], [false, false, false, false],
  [true,  true,  true,  true],  [false, false, false, false], [false, false, false, false]
];

// A camp draws on its own square and the squares next to it.
function hasWater(x, y, season) {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= W) continue;   // off the map
      if (water[ny * W + nx][season]) return true;
    }
  }
  return false;
}

console.log(hasWater(2, 0, 0));   // summer at the top right: false
console.log(hasWater(2, 0, 2));   // winter there: true, the creek beside it runs
console.log(hasWater(1, 1, 0));   // summer in the middle: true, a waterhole lasts
```

The real `hasWater()` in `js/band.js` does the same, except that it looks two squares out each way, about nine kilometres, and each square packs its four seasons into one number, one bit per season, which saves a lot of memory across 1.5 million squares.

### Connect the dots through time

Nobody measured the sea every year for 48,000 years. The sources give a handful of dated figures, and the game draws straight lines between them:

```js
// The sea level at a few dated times: [years ago, metres against today].
const SEA = [[48000, -65], [21000, -134], [8200, -20], [0, 0]];

// Between two dated points, draw a straight line and read off the value.
function seaAt(year) {
  for (let n = 1; n < SEA.length; n++) {
    const [y0, v0] = SEA[n - 1], [y1, v1] = SEA[n];
    if (year <= y0 && year >= y1) {
      const share = (y0 - year) / (y0 - y1);   // how far along the line, 0 to 1
      return Math.round(v0 + (v1 - v0) * share);
    }
  }
}

console.log(seaAt(48000));   // -65
console.log(seaAt(21000));   // -134: the lowest
console.log(seaAt(14600));   // somewhere on the way back up
```

The real table in `js/time.js` has thirteen points instead of four, with the sources for its dated figures in a comment. **Try it:** add a point, like `[30000, -82]`, between the first two (the list has to stay in order, oldest first), and see how the answers change.

### When does the sea reach my square?

Put the last two ideas together. Start at the lowest sea and step forward through time until the water is higher than the ground:

```js
// (paste seaAt and SEA from above first)

// Walk forward from the lowest sea, 100 years at a time, until the sea is
// higher than the ground.
function seaComes(groundHeight) {
  for (let year = 21000; year >= 0; year -= 100) {
    if (seaAt(year) > groundHeight) return year;
  }
}

console.log(seaComes(-100));   // a plain 100 metres under today's sea
console.log(seaComes(-30));
```

With this four-point table it says about 17,100 and 9,200 years ago. The game's own answers differ a little, because its table has more points. It's how a camp on the old plain can tell you when the sea will come for it: `seaComes()` in `js/time.js`.

## What it isn't, yet

- No First Nations person or cultural adviser was consulted. The game is made from published sources only, and its last card on the Dreaming says so. A cultural review comes before it goes anywhere bigger than this site.
- Many facts still rest on Wikipedia. They are marked Secondary, and there are more papers to read.
- The rules are inventions: how fast country wears out, how many people a place can feed, the long dry, the blur of country kept in song. They're labelled as the game's own. The heights are measured. The rain, the rivers and where the animals turn up are a rough model, not a reconstruction of the past.
- Claude can't hear, so the sound was checked by measurement only. It has been played on one phone, and not at all in desktop Safari or Firefox. If something breaks, [open an issue](https://github.com/rseufert/sahul/issues).

[Play Sahul](/sahul/), and read [where every fact comes from](https://github.com/rseufert/sahul/blob/main/SOURCES.md).
