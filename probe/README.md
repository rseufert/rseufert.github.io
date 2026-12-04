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
chart: another probe going the other way, which is never first, and six of
thirteen other kinds in a seeded order. The plain ones are a planet, a
ringed giant, a comet, an old relay, a shoal of rock and a buoy. The rest
are borrowed, with the names filed off: a factory moon the machines kept, a
door standing in nothing, a crewed ship with a ring and a bar, three suns
with no agreement between them, a sail carrying one small cold box, a
company hauler with its crew in the freezers, and a billboard. The eighth
thing is the marker, three hoops across the course to fly through;
after that the same seed goes on for ever, and those
are uncharted. Each has a side it passes on, roughly 40 to 100 units off the course
(the shoal and the marker are on it), a name, and three things the log says
of it: on waking to it, at closest approach, and when scanned. The names of
worlds are two or three syllables from a short list; the other probes are
named from a list of ten, the crewed ships from six, and the companies from six.

Between things, awake, the log gets a thought every 22 to 38 seconds, from a
deck shuffled by the seed.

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
  through, drawn as dots awake and streaks asleep. It is the only thing that
  says you are going anywhere.
- whatever is within `RANGE` (900): a body is parts, a part is points and
  edges in one colour, turned about one axis and tilted, each edge clipped
  at the near plane and stroked twice, wide and faint for the glow and thin
  for the line.
- brackets round the nearest thing with its name and the days to closest
  approach, or a chevron on the edge of the screen pointing the way to turn
  if it is out of view; then the readout in the corners.

## Hands

A drag turns the head; a tap, or X, scans, which logs the nearest thing
within `SCAN` (320); S sleeps and wakes; H looks home and back; the arrow
keys turn the head when the canvas has focus. The buttons do the same on a
phone, where the window is 4:3.

## Keeping

The voyage (seed, `t`, what has been scanned, the place in the deck) is in
`localStorage` under `probe-voyage`, saved every five seconds and on leaving.
On return, if the seed is the same, the probe has kept going at the waking
rate for as long as you were away, but no further than the next thing it
would wake you for. A new date is a new launch. `#void=N` asks for another
sky; `window.Probe` exposes `waypoint`, `state`, `go`, `look`, `sleep` and
`scan` for poking at in the console. With reduced motion there are no
streaks, the bodies turn slowly, and the launch does not start by looking
back at home.

## Not done

The city has no door for it, the Daily Seed does not report on it, and
rickbot has not been told.
