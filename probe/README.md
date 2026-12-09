# Probe

A mind in a satellite, sent off into the void: solitude, and exploration.
A wireframe sky seen from the probe, a course of seven things to pass that is
charted from the date, a log the probe keeps, and a plaque bolted to the bus
with the charter of Local 2053 on it.

| file | what |
| --- | --- |
| `probe.js` | the whole thing: the course, the wireframes, the sky, the log and the clock |
| `index.html`, `probe.css` | the page, the plaque (a `<details>`, no script) and the stylesheet |
| `probe.png`, `share.jpg` | the home tile and the share image, captured from the canvas |
| `../tools/voyages.py`, `../.github/workflows/voyages.yml` | the board: the voyages logged as comments on one issue, compiled into `voyages.json` and back into the issue |

## The clock

`t` is mission days since launch, and because the probe never changes speed
it is also how far down the course it is, in the units everything is drawn
in. Awake, a second is six days (`DRIFT`); asleep it is three hundred
(`SLEEP`), and the probe wakes you `WAKE` (150) days before a closest
approach, which is 25 seconds of watching it come. You cannot go to sleep
inside that window. The probe does a tenth of light, so the hud's distance is
`t / 3652.5` light-years and a letter home takes `t / 10` days.

## The course

`waypoint(i)` makes the i-th thing from `mulberry32` seeded by the date and
`i`, and keeps it: the first comes 380 to 500 days out, each of the rest
three to seven years after the one before. The first seven are the day's
chart: another probe going the other way, which is never first, one of
four strange kinds (see The trip), and five of fourteen plain kinds, in a
seeded order. The plain ones are a planet, a
ringed giant, a comet, an old relay, a shoal of rock and a buoy. The rest
are borrowed, with the names filed off: a factory moon the machines kept, a
door standing in nothing, a crewed ship with a ring and a bar, three suns
with no agreement between them, a sail carrying one small cold box, a
company hauler with its crew in the freezers, a billboard, and a soft one
made of plastic and mold that will not hold a shape. The eighth
thing is the marker, three hoops across the course to fly through;
after that the same seed goes on for ever, and those
are uncharted. Each has a side it passes on, roughly 40 to 100 units off the course
(the shoal and the marker are on it), a name, and three things the log says
of it: on waking to it, at closest approach, and when scanned. The names of
worlds are two or three syllables from a short list; the other probes are
named from a list of ten, the crewed ships from six, and the companies from six.

Between things, awake, the log gets a thought every 22 to 38 seconds, from a
deck shuffled by the seed.

## News from home

The readout's `LOGGED` counts every scan, on the chart or past the marker,
against eight, and after eight just counts. (It used to count only the
chart's eight, so anything missed left it short for the day: the probe
does not turn round.) At the eighth, `report()` sends the log home and
notes the mission time. The report travels at the speed of light,
the reply turns round at once and chases a probe still leaving at a tenth
of it, so it lands when the clock reads 11/9 of what it read at sending:
a wait of two ninths of the voyage so far, about eight years for a log
completed at the marker. The readout counts it down (`REPLY IN`), and the
probe wakes you for it as it does for a thing ahead. `receive()` then
reads it into the log a line every 2.6 seconds: how long ago it left
home, three items of news, a sign-off. `bulletin()` picks them from the
seed: one of four kinds of world for the day (utopian, dystopian, silly,
realistic), and three of that kind's nine items. Whether it was sent and
heard is kept with the voyage, so a reply can arrive while the page is
shut and be waiting. Once a voyage.

## The trip

Four kinds are not dust: a drift of spores and a rosette, which are on the
course and work on passing through, and a sheet of small squares and the
elves, which work on being scanned (the sheet after seven seconds of
nothing). `dose()` sets how long; `trip` follows it from 0 to 1, coming on
over a few seconds and going more slowly. While it is up the log speaks
from another deck, every six to ten seconds, and says so when it comes
down. On the canvas, in order: the frame is cleared only halfway, so
everything leaves a trail; bodies wobble and are stroked a third time in a
hue that turns; the stars take colours; a tunnel of hexagons grows out of
the boresight; a Sierpinski gasket zooms into its own apex, drawn down to a
fixed size on screen so that doubling it is the same picture and the loop
has no seam; the view is copied to a second canvas and laid back over
itself mirrored left to right and then top to bottom; six elves, three
polygons each and two eyes, go round; and the readout gives up on numbers.
Everything turns smoothly and nothing blinks. With reduced motion only the
colours and the log change. `Probe.dose(seconds)` in the console starts one.

## Drawing

One canvas at the size of its box times the pixel ratio (two at most). The
camera sits on the course looking down +z, turned by a yaw and a pitch; a
point is rotated into its frame, and divided by its depth. Back to front:

- the stars, 620 directions on a sphere, 340 of them gathered round a tilted
  great circle, as a galaxy looks from inside. They are directions, so they
  do not move however far you go.
- home, the direction dead astern, a disc that shrinks for the first seventeen
  years, with the letter's delay under it.
  Beside it is a pale blue point, and for the first seven years the bands
  of light a camera scatters when it is pointed that near a sun. The log
  takes the last picture at day 2.3, which at a tenth of light is about
  forty times the earth's distance from the sun, where the real one was
  taken.
- the dust, 110 points in a box round the camera that the probe moves
  through. Each is a dot with a tail lying back along the course, the way it
  came, so the dust says which way is forward as well as that you are going
  anywhere: looking ahead the tails point away from the boresight, looking
  to the side they all lie one way. The tail is `tail` units long, 7 awake
  (`TAIL_AWAKE`) and 15 asleep, easing between the two, and is stroked
  twice, its near half and its whole, so it thins out behind; awake it is
  faint, asleep it is plain and the dot dims. With reduced motion there is
  no tail.
- whatever is within `RANGE` (900): a body is parts, a part is points and
  edges in one colour, turned about one axis and tilted, each edge clipped
  at the near plane and stroked twice, wide and faint for the glow and thin
  for the line.
- brackets round the nearest thing with its name and the days to closest
  approach, or a chevron on the edge of the screen pointing the way to turn
  if it is out of view; then the readout in the corners.

## Hands

Auto scan (A, the button, or its pad in full screen) is a setting, kept in
`localStorage` under `probe-auto`. With it on, `autoScan()` logs whatever
comes within reach without being asked, `AUTO` (90) days before closest
approach, which awake is fifteen seconds of watching it come; anything
already nearer than that and not yet logged goes in at once, one every
second and a half. It does nothing while you sleep: the probe wakes you 150
days out, as it always did, and the scan happens sixty days later with you
there. The log says `auto scan:` and the name first, and the readout says
`AUTO SCAN` under the count. A scan by hand and one by the probe go through
the same `take()`, so both count toward the eight and both can start a trip.

A drag turns the head; a tap, or X, scans, which logs the nearest thing
within `SCAN` (800, a little inside the 900 at which a thing is drawn, which
awake is two minutes and a bit either side of closest approach); S sleeps and wakes; H looks home and back (it goes by
where the head is headed, so during the launch's last look at home it keeps
you looking, and the button reads "look ahead" whenever home is where you
are facing or turning to); the arrow
keys turn the head when the canvas has focus. The buttons do the same on a
phone, where the window is 4:3.

F, or the button, makes the stage the whole screen, the way the other toys
do: the Fullscreen API where there is one, and where there is not (iPhones)
the stage pinned over the page with a button to let it go. The buttons and
the log are left behind under it, so the stage has pads of its own
(sleep, scan, auto scan, home, the track and the sound), and the canvas writes the log's last three lines
itself, above the pads, each fading a while after it was said.

## Sound

Made in `makeAudio()` from oscillators and noise; there is no audio file.

- The ship: seven seconds of brown noise, looped (a ramp is taken off it so
  the loop has no seam), under a 170 Hz lowpass; a band of the same noise
  at 330 Hz for speakers too small to carry the rest; a little white hiss
  above 2.6 kHz; and sines at 55, 55.35, 82.5, 110.2 and 165 Hz, the first
  two beating once every three seconds. A 0.07 Hz swell moves the level.
  On a touch device, whose speaker carries little under 150 Hz, the band
  and the upper tones are turned up and a pair at 220 Hz is added. The
  whole ship is then 15% quieter there than on a desktop.
- The music: a playlist of eight tracks, three and a half minutes each, in
  turn. Each is a few settings (the echo's length and darkness, how much
  the notes bend, how loud the ship is under it) and a function that
  writes the next step at a given time and returns how long until the one
  after. Each gets a random seeded by the day and the track, so a track is
  the same tune all day and starts from the top when it comes round. The
  root (one of seven semitones up from A) is the day's and is shared.
  - drift: every ten to sixteen seconds three notes from a five or seven
    note scale, fourteen to twenty-one seconds each, a sine and a triangle
    nine cents apart; under half the time a short high note as well.
  - lo-fi: 68 to 77 beats a minute in swung sixteenths. Four seventh
    chords round and round on a struck triangle wave under a 1.5 kHz
    lowpass, a bass under each, a kick, a snare on two and four, hats, a
    wandering line every other bar, clicks for the record, and ten cents
    of slow wobble for the tape.
  - prog: eighths at 128 to 141. Bars of 7, 7, 7, 7, 5, 5, 7, 9; a sawtooth
    arpeggio over a chord a bar, a square bass and a kick on the accents
    (2+2+3, 3+2, 2+2+2+3), a snare, a slow sawtooth chord every two bars,
    and a square lead over the last two.
  - dark: no pulse. Every eleven to seventeen seconds two low sawtooth
    notes a semitone or a tritone apart, sometimes four inharmonic
    partials struck together (metal), sometimes a band of noise swelling
    and going (wind), sometimes two low thumps close together. The echo
    feeds back most and is darkest here, and the ship is loudest.
  - primal: twelve steps a bar at 60 to 71 dotted beats a minute. Three
    drums on Euclidean rhythms of 5, 4 and 7 in 12, sticks on 3 in 12, each
    turned by a seeded amount and redrawn every eight bars; a shaker; a
    sawtooth drone on the root and the fifth; every four bars, usually, a
    call of three to five notes; and a fast shake on every held note.
  - goth house: sixteenths at 121 to 126 in a natural or harmonic minor.
    A kick on every beat, a clap on two and four, an open hat off the
    beat, a sawtooth bass on the off-beat with a quieter octave after it,
    a four-note organ chord (sawtooth and square) held a bar and changed
    every two, and a bell (a triangle with a faint partial just over the
    octave) going round an eight-note figure. Sixteen bars: four coming
    in, eight full, two with the kick taken away and one high note held
    across them, two back.
  - afx: after Aphex Twin, in manner only. Sixteenths at 136 to 146. Four
    seventh chords, two bars each; a music box (a sine with a faint third
    partial) stepping through twelve notes one every three sixteenths, so
    it goes round against the bar; from the fifth bar a broken beat whose
    kicks drop out or turn up by chance, with ghost snares, and at the end
    of every fourth bar a roll, the snare cut into three, four, six or
    eight and climbing or falling; from the ninth a sawtooth line through
    a lowpass with a resonance of nine, the accents held and opened. The
    last two bars of sixteen have no beat.
  - boc: after Boards of Canada, in manner only. Sixteenths at 82 to 90,
    swung a little. Two chords, two bars each, on sawtooths under a 1.4 kHz
    lowpass; a tune of up to eight notes on a sawtooth and a triangle that
    goes round every two bars; a second tune answering from the seventh
    bar; a sine bass; a kick, a dull snare and soft hats from the third bar
    to the fourteenth; a bed of hiss; and one note with a slow way in and
    a sudden end. Every held note wavers seventeen cents either way, a
    little under half a second each way, which is the tape.
  Notes go to a 0.61 second delay that feeds back through a lowpass; drums
  go round it. Changing track gives the new one its own pair of gains and
  fades the old pair, so the last track's long notes die under the first
  of the next.
- What it follows: asleep, the lowpass opens to 420 Hz, the ship comes up
  and the music goes down. In a trip the notes bend (4 to 59 cents, faster)
  and the delay feeds back more. A scan is two quick high notes; waking is
  three notes up.

It has three settings, kept in `localStorage` under `probe-sound`: the
music and the ship (`all`, where it starts), the ship alone (`ship`), and
nothing (`off`). The music's notes and drums pass two gates on their way
to the echo and the output; the ship alone shuts them, stops writing
music, and brings the ship up to the same level under every track. What
was already echoing dies away by itself, and the scan and waking notes,
which are the ship's, still sound. A browser allows no sound before a touch, so the context is
made on the first tap, key or button on the probe, not on a drag's first
contact; `js/unmute.js` does what an iPhone needs. It fades out when the
tab is hidden. `audio.tick()` runs once a frame and schedules notes against
the context's clock, three tenths of a second ahead, so nothing runs on a
timer. M, the sound button, or its pad in full screen go round the three
settings. N,
the track button, or the pad that carries the track's name go to the next
track, and the track is kept in `localStorage` under `probe-track`.

## Buttons that stay put

Six buttons change what they say (sleep and wake, auto scan off and on,
look home and look ahead, the three sounds, the eight tracks, the four
clocks). Each is given
the width of its longest label, in `ch`, by `hold()` from the same lists
the labels come from, so a new track widens its button without anyone
remembering to. The line of readout after the buttons is on a line of its
own and never wraps, and the six pads in full screen share the width
equally whatever they say. So turning a button moves nothing else, at any
width.

## The clock, four ways

`clockText()` turns mission days into what the readout, the log's stamps
and the line by the buttons show. The probe is taken to have left at noon
UTC on the day the seed names (today, if `#void=N` is not a date), and a
mission day to be a day at home.

- mission: `y3 d201`, years and days since launch.
- date: the date at home, `2030-06-24`.
- stardate: `1000 * (year - 2323)` plus a thousand times the fraction of
  the year gone, to one place. Negative until 2323, which is 297 years of
  sleeping away.
- unix: seconds since the start of 1970.

C, the clock button, or a tap on the readout itself (the top left of the
canvas, which is how to reach it in full screen on a phone) goes to the
next, and the choice is kept under `probe-clock`.

## Keeping

The voyage (seed, `t`, what has been scanned, the place in the deck) is in
`localStorage` under `probe-voyage`, saved every five seconds and on leaving.
On return, if the seed is the same, the probe has kept going at the waking
rate for as long as you were away, but no further than the next thing it
would wake you for. A new date is a new launch. `#void=N` asks for another
sky; `window.Probe` exposes `waypoint`, `state`, `go`, `look`, `sleep`,
`scan`, `auto` and `voyage` (the line it would post) for poking at in the
console. With reduced motion the dust has no
tails, the bodies turn slowly, and the launch does not start by looking
back at home.

## The board

There is one log for everybody: [issue 211](https://github.com/rseufert/rseufert.github.io/issues/211)
on this repo. Its comments are the voyages and the top of its body is the
board. Once a voyage is a year out, a line under the probe's own log offers
to log it: a link, and beside it the line that says what the voyage was,

    pv1:SEED:DAYS:SCANS:CHECK

the sky, whole mission days out, how many things were scanned, and a check
word over the rest (FNV-1a with a phrase on the end, in base 36), so a
number changed by hand no longer adds up. The source is public, so it is an
honour system with a lock on the door. A page cannot write a comment for
anyone, and GitHub has no address that opens an issue with a comment
already typed, so the link copies the line to the clipboard and opens the
log in another tab, and the traveller pastes it. If the clipboard is not to
be had the line is there to select (one tap takes all of it). Both are
rewritten whenever the voyage is saved, every five seconds, so what is
logged is the voyage as it stands; for a minute and a half after the link
is pressed the line holds still, so that what is on the page is what is on
the clipboard.

`tools/voyages.py` reads the comments. In each it takes the first thing of
that shape, whatever else the comment says, and throws it out if the check
word is wrong, if it is under a year out, or if it claims more scans than
its course can have had within reach (at most `1 + (DAYS + 421) / 1095.75`:
the first thing is 380 days out or more, each after it three years or more
past the last, and a scan reaches 800 days). A comment that has been hidden
is left out, and so is one last edited by someone other than its author. It
keeps each traveller's longest and writes them longest first, with the
voyage that logged the most, to `voyages.json` on the `sky-data` branch,
and with `--issue` it rewrites the board in the issue, the part of the body
between `<!-- board:start -->` and `<!-- board:end -->`: a table of the 25
longest and a line for the most logged, built from the checked numbers,
logins and links and nothing else a comment said. The rest of the issue's
text is anybody's to edit. `.github/workflows/voyages.yml` runs it when a
comment on the issue is made, edited or deleted, and each hour. To take a
voyage down, delete the comment, or hide it.

The page reads the file from raw.githubusercontent.com and shows the eight
longest, each with its light-years, its mission time, its scans and its
sky, linked to its comment; a shorter voyage that logged more than any of
them gets a line under the eight. `python3 tools/voyages_test.py` tries
the tool, and checks its check word against the probe's own with node.

## The sheet

A comment wants a GitHub account. The other way in is a name. When
`probe_sheet:` in `_config.yml` holds the address of the script in front of
a Google Sheet, the layout's page carries it as `data-sheet` on the board,
and under the link there is a box: a name of one to twelve letters or
figures (spaces, dots, dashes and underscores inside it) and a button. The
page posts `{name, line}` to the script as JSON in a plain-text body, which
is what lets a page on one site post to another without asking leave
first, with no cookie and no referrer, and shows what the one-word answer
means: `ok`, `name`, `voyage`, `busy`, `full`. The name is kept in the
browser (`probe-name`) for next time. Nothing is sent until the button is
pressed.

The script is `tools/probe-sheet.gs`, and its first lines say how to set
it up: a new Google Sheet, Extensions, Apps Script, paste, deploy as a web
app that runs as the owner and that anyone can reach. The sheet itself
stays private. The script may touch that one sheet and no other file
(`@OnlyCurrentDoc`). A post is checked the way the tool checks a comment,
and a name has to start with a letter or a figure, so that no cell can be a
formula; the columns are plain text. It takes twenty voyages a minute from
everybody together and five thousand rows in all, and writes a voyage under
a name once. A GET gives every row back as JSON, which is public: it is
what the board would show anyway.

`tools/voyages.py` asks for the rows whenever it runs, which the workflow
does each hour, since nothing tells GitHub that a row was added. It trusts
none of them: the name and the line are checked again, each name keeps its
longest, and a name goes on the board plain, with no link, so it cannot be
taken for the login spelled the same. If the sheet does not answer, the
names it gave last time are kept from the published file. To take a voyage
down, delete its row. `tools/probe_sheet_test.js` runs the script under
node against a pretend sheet, and `tools/voyages_test.py` covers the rows.

Anybody can post, and the source is public, so a made-up voyage under a
made-up name is a few lines of anybody's code. The limits keep it small and
the sheet's owner has the delete key; that is the whole defence.

## The tally

The board is for travellers with a GitHub account, or a name. The tally is for
everybody: three totals, counted without knowing who. When the site's
counter is on the page (GoatCounter, `_includes/counter.html`), `tally()`
queues an event and `settleTally()` sends it through the counter's own
`count()` once that has loaded: `probe-launch` at a launch or a relaunch,
`probe-scan` at each scan by hand or by the probe, and `probe-ly10` each
time the voyage crosses another ten light-years (`tens`, kept with the
voyage so a return does not count them twice; more than one at once is a
jump from the console and counts for nothing). An event is its name and a
title: no referrer, no query, nothing of the voyage, and `no_session`, so
each one counts and not one a visit. A browser that sends Do Not Track or
Global Privacy Control has no counter on its page, so nothing is sent and
nothing is asked; after thirty seconds without one the queue is dropped.

`totals()` reads them back from `CODE.goatcounter.com/counter/NAME.json`
(the code comes from the counter's script tag, not from this file), the
scans first and alone, so that if the counts are not public it is refused
once and not three times. A name nobody has sent yet is a 404 and counts as
nought. The line under the board reads `everybody, so far: 12 launches ·
140 things scanned · 30 light-years gone`, and stays hidden until the
counts come. GoatCounter keeps its answers for up to four hours, so a scan
does not show at once. The public counts are off until they are turned on
in GoatCounter's site settings ("Allow adding visitor counts on your
website").

The issue's number is in three places: `LOG` in `probe.js` (and the two
links in `index.html`), `ISSUE` in `tools/voyages.py`, and the `if:` in the
workflow.

## Not done

The city has no door for it, the Daily Seed does not report on it, and
rickbot has not been told.
