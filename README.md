# rseufert.github.io

Each of the site's toys is a folder of its own, with a README that says how it
works, so a piece can be read and discussed on its own:

| folder | what | notes |
| --- | --- | --- |
| [`julia/`](julia/) | the Julia set strip under the menu, and the page to steer it | [README](julia/README.md) |
| [`chat/`](chat/) | rickbot, the chat in the corner that becomes a dungeon | [README](chat/README.md) |
| [`arena/`](arena/) | an homage to AT-Robots: tanks in a small assembly dialect | [README](arena/README.md) |
| [`backrooms/`](backrooms/) | a wireframe under the site, levels grown from a seed, ghosts of whoever it found | [README](backrooms/README.md) |
| [`intro/`](intro/) | a cracktro: plasma, stars, copper bars, a 3D logo, a scroller, a chiptune from the date | [README](intro/README.md) |
| [`city/`](city/) | the site as a wireframe city laid out from the date; every part of it a door | [README](city/README.md) |
| [`golf/`](golf/) | nine holes in phosphor, a course of the day, and a trackball swing | [README](golf/README.md) |
| [`temple/`](temple/) | a nave of sixteen gnostic signs round the Monad, explained, and a library of public-domain esoteric texts | [README](temple/README.md) |
| [`paper/`](paper/) | the Daily Seed: the site's newspaper, set each midnight from the date | [README](paper/README.md) |
| [`probe/`](probe/) | a mind in a satellite: a wireframe void, a course charted from the date, and a union plaque | [README](probe/README.md) |
| [`dashboard/`](dashboard/) | public data feeds, drawn with D3 | [README](dashboard/README.md) |
| `/sahul/` (not in this repo) | a game about deep time in ancient Australia, served from its own repo's Pages; this site only links to it, from the play row and a featured section at the top of the home page | [rseufert/sahul](https://github.com/rseufert/sahul) |

`css/main.css` is the site's bones; a toy's stylesheet sits in its folder and
the page names it in its front matter (`css:`), which the layout links after
the bones. `js/` holds only what the site shares: the films, the hero photo's
dream, the home page's one dashboard tile. The code is MIT; the posts and
pictures are not (see the licence note at the end).

The counter is GoatCounter, when `goatcounter:` in `_config.yml` names a
site code, and nothing when it is empty: `_includes/counter.html`, which the
layout puts at the end of the body, loads the script with the pathname only, never
the query string or the hash, and not at all for a browser that sends Do Not
Track or Global Privacy Control. It sets no cookie and uses no storage, which
keeps the footer honest; rickbot looks for the script before it answers about
trackers. The dashboard is at `CODE.goatcounter.com`, and can be made public
there.

The games tell it more than the page: that a thing happened, by name and
nothing else, each counted every time and with no referrer. The include
gives them two functions for it. `siteTally(name, title)` sends an event,
and `siteTotals([names])` reads the counts back from the counter's public
counts at `CODE.goatcounter.com/counter/NAME.json`, which are on only while
"Allow adding visitor counts on your website" is ticked in GoatCounter's
site settings (that makes the count of any page public to anyone who asks).

| toy | events | where the totals show |
|---|---|---|
| probe | `probe-launch`, `probe-scan`, `probe-ly10` | under its board |
| golf | `golf-round`, `golf-ace` | under the clubhouse board |
| backrooms | `backrooms-found`, `backrooms-level` | on the found screen |
| arena | `arena-battle`, `arena-gauntlet` | under the status line |
| dungeon | `dungeon-escape`, `dungeon-death` | after the guest book |

The footer's "you are visitor no." is the site's total from the same place
(`TOTAL`), six figures in boxes. GoatCounter keeps its answers for up to
four hours, so none of these moves at once. A browser that asks not to be
tracked has no counter on its page: it is not counted, not asked, and its
footer has no number.

## The log

The games keep their boards with nobody signing in to anything. The log is
one Google Sheet that only its owner can open, with a page for each game,
behind a script of its own, `tools/sheet.gs`, whose first lines say how to
set it up. Its address is `sheet:` in `_config.yml`; the layout puts it on
the body as `data-sheet`, and `js/log.js` gives each game a form for it: a
name of up to twelve characters, a button, and the answer.

| page of the sheet | from | what is posted with the name | compiled by | into |
|---|---|---|---|---|
| `voyages` | the probe | one line: how far and how many scans | `tools/voyages.py` | `voyages.json` |
| `cards` | golf | the card's line | `tools/cards.py` | `cards.json` |
| `ghosts`, `descents` | the backrooms | the last thirty seconds; how deep and how fast | `tools/ghosts.py` | `ghosts.json` |
| `guestbook` | rickbot's dungeon | moves, deaths, a time and a message | `tools/guestbook.py` | `guestbook.json` |
| `tanks` | the arena | a tank's program | `tools/tanks.py` | `tanks.json` |

The script is the door, not the judge. It checks that a post has the shape
of what it says it is, takes only a short plain name, takes nothing that a
sheet would read as a formula, limits how fast and how many, and writes a
row. `.github/workflows/logs.yml` runs the tools three times an hour, since
nothing tells GitHub when a row is added and GitHub keeps a schedule
loosely, so that a board is made up within the hour: each asks the script for its page
(`tools/sheet.py`), checks every row again, a card against its course and a
tank by refighting it, and the boards go to the `sky-data` branch, where
the pages read them. A tool whose page did not come writes nothing and its
board stays as it was. To take anything down, delete its row in the sheet.

Anybody can post, and the source is public, so a made-up score under a
made-up name is a few lines of anybody's code. The limits keep it small and
the sheet's owner has the delete key; that is the whole defence. The guest
book's name and message and a tank's program are anybody's words: links are
dropped from the first two, and the pages show all of it as text.

Nothing goes to the sheet until a button is pressed, or SIGN is typed in
the dungeon, and then the name and what is in the table above, with no
cookie and no referrer. Google sees the request as it sees any. With
`sheet:` empty no page offers to post and the tools read nothing. After
changing `tools/sheet.gs` the sheet's owner pastes it over the old one and
deploys a new version; the address stays the same.

```bash
node tools/sheet_test.js       # the script, against a pretend sheet
python3 tools/boards_test.py   # the sheet reader, the ghosts, the guest book and the tanks
python3 tools/cards_test.py    # the cards
python3 tools/voyages_test.py  # the voyages
```

`/records/` is the hall of records: every one of those boards, and every
count the counter holds, on one page (`records/README.md`). The footer
links to it.


After it comes `_includes/anchor.html`, for one browser. Chrome on an iPhone,
sent straight to a part of a page (`/#projects`), keeps the top of the page
under its toolbar afterwards, and the menu cannot be scrolled back to. So in
that browser only, a hash that names an element is taken off the address
before the browser acts on it, the page loads at its top, and the script
scrolls to the element and puts the hash back. Safari and everything else
are left to do it themselves.

The home page is an index: one film, the purchase that crosses all three
mocks, then each project as a tile, the dashboard as one of its numbers, the
Willamette right now (`js/home-dashboard.js`, plain SVG, so the home page
loads no D3 and asks one other host), six of the Flipper apps, and the
toys as one grid of tiles (two across on a phone). The menu marks the page
you are on, and on a phone the toys fold behind [play].
The rest is a page each: `mock-sap/`, `mock-edi/`, `mock-bank/` and
`mock-einvoice/` carry a mock's
features and all its films, `examples/index.html` the worked examples in full, and
`flipper/index.html` the apps in full.

The [SAP-to-EDI post](https://rickseufert.com/blog/2026/09/24/testing-an-sap-to-edi-integration)
links to the two worked examples under `examples/`, so this repo carries a copy
of each. The authoritative copy lives in the repo of the mock the example is
*not* testing — `po_bridge` in [mock-edi](https://github.com/rseufert/mock-edi),
`invoice_check` in [mock-sap](https://github.com/rseufert/mock-sap) — because
that is where CI runs it against the other mock. To check the copies here
against those, or to refresh them:

```bash
python3 tools/check_examples.py
python3 tools/check_examples.py --update
```

Those pages show films recorded by
[mock-films](https://github.com/rseufert/mock-films), and the acme-treasury
page films drawn by [acme-treasury](https://github.com/rseufert/acme-treasury)
itself: looping GIFs, each in a
`<figure class="film">`. The page shows each film's final frame, a PNG named
after the GIF, and plays the GIF on demand (`js/films.js`): on a click with a
mouse, and on a touch screen when the film is most of the way into view, one
at a time, unless the visitor asked for less motion or to save data. A film is
shown at exactly 800 px wherever the window has room, since its pixel type is
only sharp at 800; a project leads with one film and puts the rest after its
features list. A blog post may show the film it is about, and the home page
shows the film of the mocks together; the tools keep every copy in step.

Each source keeps `docs/films/index.json` in mock-films' layout, and that
index is the source of truth for which of its films exist, each one's current
cut, and its alt text and caption, which are used as written. A film's caption
ends with the line naming its source ("drawn by mock-films from a real run"),
and that is how a film on the page is matched to its index: each source is
held only to its own. The sources are listed in `SOURCES` in
`tools/sync_films.py`. With clones beside this repo:

```bash
python3 tools/sync_films.py            # what differs from each index
python3 tools/sync_films.py --apply    # add, re-cut, re-text, withdraw; write the stills
python3 tools/sync_films.py --source acme-treasury --clone acme-treasury=DIR
```

A source with no clone is skipped, and its films are left as they are. Two
sources may not use the same film name, since every GIF and still is in
`blog/`.

A film's still is its last frame unless the index gives a `poster_ms`; the
page carries it as `data-poster-ms` on the film's link, and the still is the
frame showing at that moment. A new mock-films film goes on the page of its
first mock, and the home page is left as it is; a film of several mocks goes
in the home page's section on the mocks together (`id="together"`) instead. A
new acme-treasury film goes on the acme-treasury page, whichever mocks it
shows. A re-text, a new still or a withdrawal is made on every page that shows
the film. A film on a page that its index does not list is reported and left
alone. mock-films is private, so CI does not run the sync for its films.
acme-treasury is public, so every Monday `acme-treasury-films.yml` runs the
report for it: while the site is behind, it keeps one issue open with each
week's report, and closes it once the site matches. Either way the sync itself
is run by hand. On every push and pull request, CI runs the still check:

```bash
python3 tools/film_stills.py           # write any still that is missing or stale
python3 tools/film_stills.py --check   # what CI runs
```

`dashboard/index.html` draws public data feeds with D3 (`dashboard/dashboard.js`):
Portland's weather, air, rivers, bikes and earthquakes; the Cascade
volcanoes' alert levels and earthquakes, and Mount Hood's freezing level,
snow and avalanche danger; asteroids, fireballs, space weather and NASA's
natural events; and the Treasury's debt, cash and borrowing costs. Each figure is fetched by the visitor's browser from
its source's own API when the page loads, and fails on its own if that source
is down. D3, the TopoJSON reader and the Natural Earth coastlines
(`data/land-110m.json`) are kept in the repo, so the page loads no code from
anywhere else. NASA JPL's API does not answer a browser on another site, so
its close approaches and fireballs are saved by `sky-data.yml` every night.
`master` is protected, so the workflow commits them to the `sky-data` branch
instead, and the page reads `sky.json` from there through
raw.githubusercontent.com. `data/sky.json` on `master` is the copy it falls
back to; refresh it by hand when you like:

```bash
python3 tools/sky_data.py           # write data/sky.json
python3 tools/sky_data.py --check   # fetch and validate, write nothing
```

The strip under the menu on every page is a Julia set, drawn by the
visitor's graphics card (`julia/julia-set.js`, WebGL) and zooming for ever into
one of its fixed points while the parameter walks back and forth along an
arc round the Mandelbrot set. The arc is charted in Julia: `tools/julia_set.jl`
traces an equipotential just outside the set from its cusp to just short of
its needle, follows a fixed point along it, scores how much of each view is
near the set, and writes `julia/julia-set.json`, which is all the page needs. Each visit starts somewhere along the walk at random, in
one of a few palettes, and keeps both for the visit, so the strip is at the
same place on every page but different next time; it holds still for a
visitor who asked for less motion, and is a link to `julia/`, the same set
writ large and steerable (`julia/julia.js`): a drag moves c, scrolling
zooms, letting go puts c and the view in the address, a click pins the set,
and left alone it wanders the same walk. Change a constant at the top of the script and rerun it:

```bash
julia tools/julia_set.jl            # writes julia/julia-set.json; no packages
```

The [chat] tab in the corner of every page is rickbot (`chat/chat.js`), a
virtual assistant that answers a question or two about the site and then
confesses: reality has been hacked by extradimensional machine elves, who
came through the strip, and the window becomes a text adventure in the old
style through a dungeon made of the site. Escaping reboots reality, puts
the elves' palette on the strip, dreams the home page's photo through a
Julia set (`js/hero.js`), and ends on a high score table and the guest
book. The table is local; the guest book is shared: SIGN asks for a message
and sends it with the name and the run to the site's log (see The log),
and `tools/guestbook.py` compiles the sheet's page into `guestbook.json` on
the `sky-data` branch, where the chat reads it; `data/guestbook.json` on
`master` is the fallback. The rest runs in the page;an entry out. The rest runs in the page; the conversation is kept in
localStorage, and RESET starts over.

`arena/` is an homage to AT-Robots: write a tank in a small assembly
dialect, pick opponents from eleven presets, and watch them fight.
`arena/arena-engine.js` is the assembler and the simulation, with no page in
it, so it runs in the browser (`arena/arena.js` draws it), in node and in
rickbot's dungeon, where FIGHT in the arena room borrows a preset;
`arena/arena-robots.js` holds the presets, Rick's Rogues (the tanks written to beat them) and the starter. The dialect, the
ports and the rules are at the foot of the page and the top of the engine.
A visitor's tank is kept in named slots in the browser, as a file, or in a
share link, and can be sent in: the gauntlet (`arena/arena-gauntlet.js`)
duels it against every preset, and if it wins 30 of 44 it goes into the
site's log under a name; `tools/tanks.py` refights it each hour
and lists it in `tanks.json` on the `sky-data` branch for the page to show.

```bash
node arena/arena_test.js      # every preset assembles and every pairing ends; who beats whom
```

`js/unmute.js` is what an iPhone needs before Web Audio is heard (a
moment of silence through an audio element, so the ringer switch does not
mute the page, and a resume on return); the backrooms, the city, the intro,
the arena and golf load it.

`backrooms/` is a wireframe under the site: levels grown from a seed, a hum
at 60 Hz, and something that only moves while you are not looking. Whoever
it finds leaves a ghost, their last thirty seconds, which walks the same
seed and level again for them and for whoever comes next. A ghost lives in
the browser until it is left under a name, which sends it to the site's log;
`tools/ghosts.py` compiles the sheet's page into
`ghosts.json` on the `sky-data` branch, with `data/ghosts.json` on `master`
as the fallback. Delete the row to lay one to rest.

The clubhouse board is the same again: a finished round of golf offers to
post its card under a name, `tools/cards.py` compiles the sheet's page
into `cards.json` on `sky-data` (each name's best on each course, the
par worked out from the seed with the game's own shuffle, and the clubhouse's
records, the best of each kind among every card), and the game reads it from
there.

The probe's board too: a voyage a year out or more offers to log itself
under a name, how far and how many scans, and `tools/voyages.py` compiles
the sheet's page into `voyages.json` on `sky-data` (each name's longest,
longest first, and the voyage that logged the most), where the probe reads it.

`intro/` is a cracktro, the screen that played before a cracked game loaded:
a plasma, a starfield, copper bars, the logo extruded and turning, a sine
scroller greeting every part of the site, and a four-channel chiptune on
WebAudio composed from a seed that is the date, so there is a new tune at
midnight. One script on a 480-pixel canvas scaled up without smoothing.

`city/` is the overworld: the site as a wireframe city, drawn the way the
backrooms are drawn but out of doors, with every part of the site a
building to enter. The arena is a stadium whose scoreboard runs a live
match in the arena's own engine, the Julia set is the river, the dashboard
a weather station on a hill, the blog a row of mailboxes (one a post, from
`site.posts`), the backrooms a manhole, the mocks the towers, and rickbot
the helpdesk. Street signs are in the elves' script until you stand still.
The layout is shuffled from the date. The sky is the real one over Portland
at the real time (`city/sky.js`: ~170 stars in 25 constellations, the Sun
and the Moon, placed from the sidereal time), with a time-lapse to watch
the Dipper go round Polaris, and twelve people with optional errands that
send you to the rest of the site and check, when you come back, that you
went (`chat/chat.js` keeps footprints of the pages visited, in the browser
only).

`golf/` is nine holes drawn the way the backrooms are, out of doors: a
course grown from the date, so everyone plays the same nine today, with
fairways that bend, sand, water, wind, and greens on a finer grid with a
tilt to read. The swing is the bar cabinet's trackball done with a mouse or
a thumb (pull back, push through, and the straighter the push the
straighter the ball), or three presses of space; a ball in the air can
still be leaned on. Best rounds are kept per course, in the browser.

`temple/` is a block of the city and a page of its own: sixteen gnostic signs
(Abraxas, the ouroboros, ΙΑΩ, Chnoubis, the Ophite diagram, the Pleroma, Horos,
the vesica, the Tetraktys, the hexagram, the Tree, the Mandaean drabsha, Dee's
Monad, the pearl and the serpent, the Ogdoad, the tria prima) drawn as line art
in a turning ring round the Monad, each explained from its sources when chosen,
and behind them a library: a hundred-odd texts, gnostic, hermetic,
kabbalistic, magical and mystical, then the conspiracies, the radicals and
the machine, in public-domain translations or given away. Nearly all of them
are kept in `temple/texts/`, the Project Gutenberg files whole and, for the
rest, the OCR text of a public-domain scan at the Internet Archive
(`tools/shelf.py` fetches both and points the shelf at them), and read in
`temple/read/`, which sets a text as pages and remembers your place; five
link out. The shelf notes
are the site's.

`paper/` is the Daily Seed, the site's newspaper, set each midnight from the
date (the same seed as the city and the tune): a lead story and briefs from
the city's lore, the arena's result from a match played in the arena's engine
at the day's seed, the river from the dashboard's gauge, the sky from
`city/sky.js` with the planets added from their orbital elements, a horoscope
cast from them, letters and classifieds from the city's people, the
backrooms' ghosts as obituaries, a paragraph off the temple's shelf, and a
substitution cipher with a new key every day. The newsstand is on the city's
plaza.

## Licence

The [MIT licence](LICENSE) applies to the code in this repository: the scripts,
stylesheets, page templates, tools and workflows, including the toys (the
Julia strip and page, rickbot, the arena, the backrooms, the intro, the city, the temple, the paper, the dashboard).

It does not apply to the content. The blog posts, the resume, the photographs
and other images, the films and the music references are copyright Rick
Seufert, all rights reserved, unless a file says otherwise. Third-party
material belongs to its owners: D3 and topojson-client carry their own
licences (dashboard/), the Natural Earth coastlines are public domain, and
the photograph of Josh Allen on the home page is not mine to license.
