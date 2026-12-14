# Temple

A nave of gnostic signs and a library of public-domain esoteric texts. The
temple is a block of the [city](../city/) and this is the inside of it.

| file | what |
| --- | --- |
| `temple.js` | the nave: the signs drawn as line art, the turning ring, the choosing, the drone |
| `index.html` | the page: the signs with their explanations as a `<dl>`, and the library as five shelves of links |
| `temple.css` | the stylesheet; the layout links it after the site's bones |
| `temple.png`, `share.jpg` | the home tile and the share image, captured from the canvas |
| `texts/` | the library's Project Gutenberg texts, kept here whole (header, text, licence), one `.txt` a book, `index.json`, the manifest, and `index.html`, the list of the files as a page |
| `read/index.html`, `read.js` | the reading room: a text set as pages, with the place remembered |
| `elements/index.html`, `elements.js`, `elements.json`, `elements/elements.png` | the elements: the periodic table (the home tile is `elements.png`, taken from the table canvas), coloured by family, block, state at a temperature, year of discovery, the planets or Newlands' octaves, emptied back to any year; each atom drawn as Bohr's rings and as a probability cloud sampled from hydrogen-like orbitals with Slater's screened charges, with the radial density and the Bohr radii under it |
| `table/index.html`, `table.js`, `table.json` | the Great Table of the Watchtowers, rebuilt cell by cell from Dee's book of the angels' names, walkable, with each cell naming whose it is |
| `enochian/index.html`, `enochian.js` | the angelic alphabet: Dee's twenty-one letters redrawn from his hand, a keyboard for them, right to left |
| `talisman/index.html`, `talisman.js` | the talisman press: Agrippa's seven planetary squares with the sigils of their intelligences and spirits traced, and a name traced by his Latin numeration |
| `sigil/index.html`, `sigil.js` | the sigil press: a wish reduced and bound into one sign after Spare, charged by holding, burned when charged, nothing kept |
| `monas/index.html`, `monas.js` | Dee's Monas Hieroglyphica: the figure constructed from its measure, and the twenty-four theorems in plain words with their figures |
| `tarot/index.html`, `tarot.js` | the cards: the seventy-eight drawn as line art from Waite's descriptions, with Book T's letters, planets, signs and decans on them; Waite's one, three and the cross, with his meanings |
| `zodiac/index.html`, `zodiac.js` | the wheel: the zodiac as a chart with the planets placed by `js/zodiac.js`, the Moon's phase, the ascendant over Portland, and each decan numbered with its card |
| `daimon/index.html`, `daimon.js` | the daimon: a birth chart for a moment and a place, the five hylegiacal places scored for every planet's dignity (Ibn Ezra's 5/4/3/2/1 over house, exaltation, triplicity, Egyptian term and face), the lord of the geniture, the Lots of Fortune and Spirit, the syzygy before the birth, and the genius's name by Agrippa's rule (III.26), drawn as a sigil on a ring of the twenty-two letters; the figure kept in the address |
| `lenormand/index.html`, `lenormand.js` | the Lenormand: the thirty-six cards of the Game of Hope as emblems with their insets; three, nine and the Grand Tableau, read by neighbours and houses |
| `changes/index.html`, `changes.js` | the changes: the I Ching cast by the stalks' odds or coins, drawn with its moving lines, read from the Chinese text with plain glosses of the Judgments, and a sovereign hexagram's note played and sent to the neck |
| `pipes.js` | the twelve sovereign hexagrams on the twelve pitch pipes, shared by the neck and the changes, with the foundation on C or by the season on A |
| `animals/index.html`, `animals.js` | the animals: the Chinese zodiac as a wheel, the year and the hour by `js/east.js`, the four pillars of a moment or a birth |
| `ouroboros/poem.js`, `ouroboros/index.html`, `ouroboros.js` | the ouroboros: a poem that is a quine, four quatrains in a comment inside a function that returns its own text (`Function.prototype.toString`, exact since ES2019) wrapped in the call that runs it; the page shows `poem.js` (`include_relative`, so there is one copy), runs it, types out the answer and compares it, letter for letter |
| `neck/index.html`, `neck.js` | the neck: a fretboard with every note on it in any tuning, a scale and a chord lit over it with the chord's shapes found and strummed, your own tunings, scales and chords kept in the browser, and Case's tone scale putting a sign, a trump and a colour on each note, so the sky (`Zodiac.sky()`) is a chord and the hour (`Hours.now()`) a key; the twelve sovereign hexagrams on the notes by `pipes.js`, as a reading, a label and a switch between C and the season; a capo, a chord named from the frets put down, a microphone tuner (Yin, nothing kept), and the whole setting in the address (`#key=E&scale=minor&chord=m7&on=A&tuning=D2-A2-D3-G3-B3-E4&capo=2`, `&note=E` to explain one note), which is how the cards, the wheel (`Zodiac.tone()`, `Zodiac.toneLink()`) and rickbot send a note there; and a tab player, a plain-text tab opened or pasted (`parseTab`: runs of dash lines are lines of music, the letters the tuning, a header's capo or tuning name, chord names over the lines, the key by Krumhansl–Schmuckler), played by its columns with the neck lit and a cursor in the tab, kept under a name in the browser (`temple-neck`, `mine.tabs`); MusicXML (`.musicxml`, or `.mxl` opened with the browser's `DecompressionStream`) read into a text tab at eight columns a quarter, a tab staff's own frets kept or the notes laid on the strings near the hand (`fretNotes`); the CAGED shapes of the lit chord or the key's triad, each in its colour (`computeCaged`); drills for notes, intervals, chord tones and scale degrees on a bare board; and your instrument: 12 to 30 frets, the inlays (usual, none, a ukulele's, your own list), true or evened fret spacing, and a scale length for the wires' distances from the nut |

## The cards

`tarot/` draws the seventy-eight cards on a canvas, each from a few
strokes in a card space two units wide and 3.4 tall (`pen`, with a small
vocabulary: figure, crown, wings, flame, hills, cloud, wave, zig, star,
rays): the trumps as emblems after Waite's descriptions of Smith's
pictures (`TRUMP`, twenty-two functions), the pips laid out as the old
packs lay them (`PIPS`) with the suit's emblem (`wand`, `cup`, `sword`,
`pentacle`), the court as figures (`court`: a Page standing, a Knight
mounted, a Queen and a King enthroned). Nothing is traced from the deck.
The deck list comes from `Zodiac.deck()` and each card is decorated with
Book T's attribution: the trumps' letters and planets, signs or elements
(`TRUMP_OF`); each two to ten's decan (`Z.decan` of the sign with the
suit's element and the rank's quality, so the title and ruler come from
the one table); each Knight, Queen and King's thirty degrees (the last
decan of one sign and the first two of the next, Waite's Knight being the
order's Knight and his King its Prince). `about(card)` prints that and
whether the Sun, the Moon or a planet stands there at the moment
(`Zodiac.sky()`), and for a planet's trump whether it is the hour's
(`Hours.now()`). The spreads are Waite's: one card, three, and his Celtic
cross, whose significator is the card the Sun stands in and whose ten
places are described in his words (`SPREADS.cross[].say`). Shuffles use
`crypto.getRandomValues`; a third of the cards fall reversed when the
button is lit. `WAITE` is his divinatory meanings, upright and reversed,
extracted from the shelf's copy of the Pictorial Key by the session's
cleaning script. The gallery under the spread is seventy-eight small
canvases; `#card-<slug>` on the address shows one card large, which is how
the wheel's links arrive. Nothing is stored.

## The daimon

`daimon/` erects a chart with `Zodiac.sky()` for the moment, zone and
place given (Portland and now by default; `#when=…&zone=…&lat=…&lon=…`
keeps a figure in the address and nothing is stored) and reads the
guardian of the nativity off it the way the old books do. Sect is the
Sun above the horizon. The five hylegiacal places are the Sun, the Moon,
the ascendant, the Lot of Fortune (asc + Moon − Sun by day, the reverse by
night; Spirit is the other) and the syzygy before the birth, found by
stepping the ephemeris back six hours at a time until the elongation
crosses and bisecting; a full Moon's place is the luminary that was above
the horizon at the birth, after Ptolemy. `dignities(lon, day)` gives every
planet's claim on a degree: house 5, exaltation 4, the Dorothean
triplicity ruler of the sect 3, the Egyptian term 2 (Ptolemy's table,
`TERMS`), the face 1 (`Zodiac.decan`). The totals over the five places make
the almuten of the figure, the lord of the geniture; ties fall to the
Chaldean order and are said so. Firmicus's other candidate, the ruler of
the sign the Moon enters next, is named too.

The name follows Agrippa III.26: the twenty-two Hebrew letters cast round
the zodiac one a degree from 0° Aries, so letter = floor(longitude) mod
22; the letters at the five places in their order (Sun first by day, Moon
by night) with El appended are the good genius, the almutens of the
places ranked by dignity with the letters cast from the ascendant are the
Hebrews' variant, and the opposite points with the letters counted back
from 29° Pisces are the contrary spirit. `spell()` puts an "a" between
consonants that have no vowel of their own, which is a convenience and not
a rule. The wheel draws the five places on the ring of letters and joins
them in order, a ring at the start and a bar at the end, which is the name
as a sigil, with the lord's glyph and the name in the middle; the Lot of
Spirit is marked with its own sign. `window.Daimon` exposes `figure`,
`dignities`, `term`, `syzygy` and `spell` for the console.

## The wheel

`zodiac/` draws the chart: the ascendant on the left, longitudes going
against the clock (`angle(lon) = π − (lon − asc)`), the sign band with
the glyphs coloured by element, degree ticks, the decan band with each
decan's card number, the horizon and meridian when the wheel stands as
the sky does (a button turns it to Aries first), the planets on an inner
ring nudged inward when within eight degrees of one another, the Moon in
the middle lit by its elongation, and a stamp of the moment. The reading
under it lists every body with its decan and card (linked into the deck),
the planet's own trump, rulership or exaltation, and the hour's trump; a
tap on a planet or a sign writes its line in the cell. A
`datetime-local` input sets another moment (the horizon stays
Portland's); "now" ticks every thirty seconds. The table of the signs is
generated, with this year's decan dates from `Zodiac.decanDates`.

`js/zodiac.js` is the shared table and the ephemeris, no dependencies:
`SIGNS` (element, quality, ruler, exaltation, Book T's trump and letter),
`PLANETS` (glyph, trump, letter), the decan rulers from Mars at the first
of Aries in the Chaldean order descending, Book T's titles of the small
cards, `decan(lon)` (sign, ruler, card, title, court), and `sky(date, lat,
lon)`: Paul Schlyter's low-precision method, mean elements and Kepler's
equation for the Sun, the Moon, Mercury to Neptune, with the Moon's,
Jupiter's, Saturn's and Uranus's main perturbations, the mean node,
retrograde by comparing with a day later, the Moon's phase from the
elongation, and the ascendant and midheaven from the sidereal time. It
was checked against the J2000 positions and the sky of October 2026 (the
full Moon in Taurus, Venus and Mercury retrograde) to the degree; it is a
wheel, not a navigator's almanac.

## The Lenormand

`lenormand/` draws the thirty-six cards (`CARDS`: name, the playing card
the old packs inset, a few words, a line; `EMBLEM`: one small drawing
each in a unit box) and lays them three in a line, nine in a square or all
thirty-six in the Grand Tableau, four rows of nine. The reading is the
pack's grammar rather than a fortune: for three, the middle card as the
noun and its neighbours as adjectives; for nine, the rows, columns and
corners about the middle; for the tableau, where the Man or the Woman fell
(a button chooses), the eight cards touching, the first and last cards and
the corners, the cards that fell in their own houses (the n-th card of the
pack in the n-th place), the distance of the cards that matter most, and
every card named by the house it landed in. A tap on a laid card prints
its line. The gallery is the pack in order; `#card-fox` shows one.

## The changes

`changes/` casts the I Ching. `KW` is the sixty-four hexagrams in King
Wen's order as six bits from the bottom (checked, in the session, against
the line labels of the Chinese text, which name every line nine or six);
`TEXT` is the Chinese from the Gutenberg Yijing (`texts/yijing.txt`),
parsed by a script in the session: name, Judgment, Image, six lines and the
seventh text of the first two; `NAMES` gives pinyin, Legge's spelling and
a plain gloss of the name, and `JUDGE` a plain gloss of each Judgment,
this site's own and kept close to the Chinese and to Legge. Casting is by
the stalks' odds (`yarrow`: 1, 5, 7, 3 in sixteen for 6, 7, 8, 9), by
three coins (`coins`), or six typed numbers. The canvas draws the hexagram
with its moving lines marked (a ring on an old nine, a cross on an old
six, in the other ink) and the hexagram it becomes beside it, with the
trigrams named; the reading gives the Judgment and the Image in Chinese,
the gloss, each moving line's Chinese with the old rule for which to
weigh (`principal`), the second hexagram's Judgment, and the nuclear,
opposite and inverse hexagrams, linked; `#hex-23` shows one unmoving.
When the hexagram cast, or the one it becomes, is one of the twelve
sovereign hexagrams, the reading names its month and pitch pipe, plays its
note (`hear`, a sine bell) and links it on the neck (`pipes`), with the
foundation's switch under it (`pipesNote`).
Legge's 1882 translation is on the shelf as OCR (`SCANS["yiking"]`).

## The pipes

`pipes.js` is shared by the neck and the changes: `TWELVE` is the twelve
sovereign hexagrams from the solstice's month on (Return, 24, to Earth,
2), each with its month and its pitch pipe, the lü, a semitone apart from
黃鐘 Huángzhōng. `MODES` puts the foundation on C (`c`, the default) or on
A (`season`: the winter solstice opens Capricorn, which Case's tone scale
makes A). `Pipes.onNote(pc)` and `Pipes.noteOf(hex)` go either way;
`Pipes.toggle()` switches and tells both pages (`onChange`), and the choice
is kept in `localStorage` (`temple-pipes`), across tabs as well.

## The animals

`animals/` draws the twelve branches round a wheel, the rat at the top and
the hours round with the clock, each with its animal (`ANIMAL`: twelve
small drawings) and double-hour, the hand of the current double-hour, and
the year's name in the middle; a tap on a branch gives its element,
direction, trine, opposite and years. `js/east.js` does the calendar:
stems, branches and the cycle of sixty (`pillar(i)`); new moons and the
Sun's stations by bisection on the ephemeris; the lunar months by the
almanac's rule (the month holding the December solstice is the eleventh;
thirteen months between solstices means a leap month, the first without a
principal term), so `newYear(y)` agrees with the almanac for every year
checked from 1930 to 2034, the leap years 2015, 2033 and 2034 included;
`yearOf` (the popular year, from the New Year), `solarYearOf` (the
almanac's year pillar, from the start of spring at 315°), `monthOf` (by
the Sun's station, stem by the year's), `dayOf` (counted from 2000 Jan 1,
戊午, the rat's hour belonging to the next day) and `hourOf`; `pillars()`
gives all four and `lunar()` the month and day of the moon. The page
prints the pillars of now and of any birth entered, and the cycle of sixty
as years.

## The angelic alphabet

`enochian/` draws the twenty-one letters of 1583 as stroke skeletons
(`LETTERS`, in Dee's order with their names and Latin values, sketched from
the alphabet page of Sloane 3188 as the Esoteric Archives reproduce it, not
from any printed font). Type and the canvas writes the text in them, right
to left as Dee's tables are written (a button turns it round), k written
with Veh, y and j with Gon, v and w with Van, as Dee did; the table of the
letters is a row of small canvases that name themselves and type
themselves. "Save as an image" is the canvas as a PNG; nothing is stored.
The nineteen Keys are a hand-made text on the shelf, `texts/keys.txt`:
Casaubon's English of 1659 and the Equinox's spelled-out angelic of 1912,
taken from the Internet Archive's copy of Liber Chanokh with the ritual
matter and the modern notes cut, and registered through `HAND` in
`tools/shelf.py`. The Great Table is `table/`, below.

## The elements

`elements/` draws the hundred and eighteen in the eighteen columns with the
f block set below, from `elements.json`: number, symbol, name, weight
(IUPAC's standard atomic weights to five figures, a bracket for the mass
number of the longest-lived isotope), family, melting and boiling points
in kelvin (a tilde in the source for an estimate, `sub` for the two that
sublime), the year and the discoverer, the name's origin, and the Chinese
name with its radical. The file was transcribed by hand from the standard
references and says so; a wrong figure goes to the sysadmin.

The configuration of each element is built by the Madelung rule (fill in
order of n + l, then of n) and corrected from a table of the twenty known
exceptions (Cr, Cu, Nb, Mo, Ru, Rh, Pd, Ag, La, Ce, Gd, Pt, Au, Ac, Th, Pa,
U, Np, Cm, Lr) as NIST gives the ground states; past 103 they are
predictions. `config(n)` returns the subshell counts, `confText(n)` the
noble-gas notation, `shells(n)` the counts by n for Bohr's rings.

How the orbitals are sampled. Each electron gets hydrogen's orbital for its
n and l with the nuclear charge screened by Slater's rules (`zeff`): the
groups (1s)(2s2p)(3s3p)(3d)(4s4p)(4d)(4f)(5s5p)…, 0.35 for each other
electron in the same group (0.30 in 1s), and for an s or p electron 0.85
for each in shell n−1 and 1.00 below; for a d or f electron 1.00 for every
electron in the groups to its left. The real n is kept, not Slater's n*,
so the node count is right. The radial part, ρ^l e^(−ρ/2) L(n−l−1, 2l+1)(ρ)
with ρ = 2Zr/n and L the generalised Laguerre polynomial by its
recurrence, is squared and multiplied by r² on a grid of 700 points out to
(2.6n² + 6)/Z Bohr radii, normalised, and its running total inverted to
draw a distance (`radialTable`, `sampleR`). The direction is drawn
uniformly on the sphere and kept with probability Y²/max(Y²), Y the real
spherical harmonic for the chosen m (the max found by sampling at load),
which is rejection sampling; the dots are thick where the orbital is and
absent at its nodes. The whole atom overlays every occupied subshell with
uniform directions, exact for a full subshell by Unsöld's theorem and an
average for a part-filled one, the number of dots in proportion to the
electrons. The view turns on a yaw and a pitch, z up, orthographic. The
radial plot is the same P(r), summed over subshells for the whole atom,
with each shell's Bohr radius n²/Z (the charge of its fullest subshell)
dashed on the same axis. A zoom (a logarithmic slider from 1× to 40×,
the wheel on the cloud until the zoom reaches either end, where the wheel
scrolls the page again, and "the core", which frames everything inside the
outer shell)
scales the cloud and the plot's axis together; the plot is drawn from the
formula, not the sampling grid, so it stays smooth at any zoom, and the
zoom goes in the address as `zoom=`.

The tie-ins: the seven metals carry their planets' signs and link to the
square in the talisman press (`#planet=` in its address) and to the Monas
(theorems XII and XIII, II for the Sun and Moon); `Hours.now()` lights the
hour's metal; "by planet" colours the seven by the element of the sign
`Zodiac.sky()` puts their planet in and stars the nine elements named for
something in the sky; Newlands' octaves of 1865 put his first five octaves
on do to si and link each to the neck; a few strong visible lines from
NIST's Atomic Spectra Database are dropped by whole octaves into hearing,
played as sine tones and sent to the neck as a chord (`spectrum(sym)`).
The year slider empties the table to what was known, with Mendeleev's
eka-aluminium, eka-boron and eka-silicon marked from 1869 until they were
found. The daimon names the lord's metal, the ouroboros links carbon
(Kekulé's snake), the animals link the radicals, and rickbot answers
"what is element 79" with a link to the cell. The colophon, the four
elements' panel and the three eka cells link to Boyle, Lavoisier and
Mendeleev on the shelf. Everything is kept in the
address: `#el=Au&view=cloud&orbital=5d&m=2&color=family`, with `t=` for
the temperature, `year=` and `family=` when they are set.
`window.Elements` is there for poking.

## The Great Table

`table/` draws the four Watchtowers of 1584/1587 round the black cross and
lets you walk them with the arrow keys or tap a cell; `table.json` holds
the grids, rebuilt by a script in the session from Dee's *Tabula bonorum
angelorum invocationes* (Sloane 3191, as the Esoteric Archives transcribe
it): the three Names of God along the middle row, read off the two
horizontal Seniors; the four vertical Seniors up and down the two centre
columns; in each of the four angles the six-letter Calvary name down the
third column, the five-letter name across the second row, the kerubic
letters on the first row either side of the upright, and the sixteen
servients on rows three to six. Every cell is filled exactly once with no
two names disagreeing, and the eight cells round each centre spell the
King, which is the check; the alternate spellings Dee gives with the
cross's letter inserted agree too, bar his own V/U and one West reading he
marked doubtful (OBGOTA/AABCO, TOCA), taken as first written. Quarters
are Dee's; the element beside each is the later orders' attribution (they
swapped his South and North). `whose(t, r, c)` names every name a cell
belongs to; "in Dee's letters" draws the cells with the alphabet's strokes
(`window.EnochianLetters`, exported by `enochian.js`).

## The talisman press

`talisman/` draws Agrippa's seven kameas (`KAMEA`, as he printed them in
*De occulta philosophia* II.22, checked for their sums by a test) and traces
on them, the old way, the names of each planet's intelligence (solid) and
spirit (dashed): the Hebrew letter values of each name (`NAMES`; the
intelligence sums to a row, the spirit to the whole square) are read as
cells and joined in order, a ring at the start and a bar at the end, a number
too big for the square read with its last figure dropped until it fits. A
name typed in is traced the same way in amber by Agrippa's Latin numeration
(`LATIN`, II.20). The Moon's intelligence of intelligences, five words long,
is not traced. The planet shown first is the planetary hour's (`js/hours.js`),
and "save as an image" is the canvas as a PNG. Nothing is stored or sent.
`window.Talisman` exposes the squares, the names and the drawing.

## The sigil press

`sigil/` is Spare's method by machine. `reduce` strikes the vowels and the
repeats (a wish of nothing but vowels keeps them); `compose` draws each
remaining letter from a stroke skeleton (`GLYPH`, 26 letters as polylines
in a box from -1 to 1), turns it to one of the eight directions, scales,
sometimes flips and offsets it by a PRNG seeded from a hash of the wish, so
a wish always gives the same sigil, and binds the set with a ring (four
letters or more) or a bar. Holding the canvas (pointer capture, or the
space bar) fills a charge in four seconds, drawn as a ring; at full charge
the strokes go white and scatter as ash, then the press clears the wish,
the letters and the canvas. Nothing touches localStorage or the network;
the only state is in the closure. Sound is a sine and a triangle a fifth
up, rising two octaves with the charge, and a burst of noise at the burn,
behind a button that is off by default. `window.Sigil` exposes `reduce`,
`compose`, `make` and the state.

## The Monas

`monas/` is the one book on the shelves that is drawn rather than kept.
Dee's Latin of 1564 is public domain; the English translations in print
(Hamilton-Jones 1947, Josten 1964, Burns and Turner 2021) are not, so the
page quotes none of them. It gives, in the site's own words, a short account
of each of the twenty-four theorems, with the marginal figures of the 1564
printing redrawn in the temple's line (`FIG` in `monas.js`, one function a
theorem), and on the big canvas the construction of Theorem XXIII drawn in
Dee's order from the one measure AB: the cross of one, three, two and two
measures, the Sun's circle of radius two on I, the Moon's half-circle on K,
the Ram's two half-circles on M and N, the ornaments last, then the letters.
The orientation (the crescent cupping the top of the Sun's circle with the
horns up; the Ram as two arches joined under the foot of the cross) is
checked against the Wellcome copy's scans on Wikimedia Commons. A tap draws
it again; `window.Monas` exposes the points and the drawing.

## The nave

Sixteen signs in a ring round a seventeenth, the Monad, on a canvas, turning
at 0.035 radians a second (not at all under `prefers-reduced-motion`).
Point at one, tap it, or walk round with the arrow keys, and it is drawn
large in the middle with its name under it, and its explanation appears in
the panel beneath the canvas with a link to the book on the shelf it comes
from. The names in the list under the canvas are buttons for the same thing,
and the sign chosen is in the address (`#abraxas`), so a sign can be linked.
On a phone, a tap on the canvas away from the ring goes to the next sign.

`DRAW` holds one function a sign, each drawing in a box of half-size `s`
about the origin with the primitives `circle`, `dot`, `line`, `arc` and
`glyph`; nothing is traced from a gem or a manuscript, each is drawn from
its description. The signs and their text are read from the page's own
`<dl id="temple-signs">` (the `dt` id after `sign-` is the drawing's key,
`data-shelf` the library entry), so the text is in one place and the page
says the same thing without scripts. The floor under the ring is Origen's
Ophite diagram, faint: the outer ring of the Leviathan, seven circles for
the archons, and the two in the middle.

The signs: the Monad, the ouroboros (with *hen to pan* inside it), Abraxas,
ΙΑΩ ringed by the seven vowels, Chnoubis with his seven rays and the SSS
sign, the Ophite diagram, the Pleroma (thirty dots in fifteen pairs, the
thirtieth leaning out), Horos (the cross-limit, with Sophia's passion fallen
outside), the vesica piscis, the Tetraktys, the hexagram, the Tree of the
ten sephiroth and twenty-two paths, the Mandaean drabsha, Dee's Hieroglyphic
Monad, the pearl in the serpent's coils, the Ogdoad (seven arcs and a
starred eighth), and the tria prima.

Sound is a drone behind a toggle kept in `localStorage` under
`temple-sound`: four oscillators on a root, a fifth, an octave and a twelfth
through a lowpass, each with its own slow tremolo, and a short sine ping in
a mode when a sign is chosen. The root follows the planetary hour
(`js/hours.js`): one note a planet up the scale in the Chaldean order,
Saturn on the root, the Moon a semitone under the octave, retuned over two
seconds when the hour turns; the bar names the hour and when it ends. On a
touch screen the root is an octave up and the filter open, for a phone's speaker; `js/unmute.js` does what an
iPhone needs. F is the whole screen, with the pinned-stage fallback where
there is no Fullscreen API.

## The menu

Every room of the temple carries the same line at the top, from
`_includes/temple-nav.html`: the nave, the library, the reading room, and
the presses (sigil, talisman, alphabet, the Great Table, the Monas), the
stars (the wheel, the cards, the Lenormand) and the east (the changes, the
animals), the current one marked with `aria-current`. Pages include it with
`{% include temple-nav.html active="sigil" %}`.

## Tracing

T (or the trace button) turns the nave from taps to a drawn line. Draw a
pentagram, one line, five points, back to the start, and the page reads it
with a $1-style matcher (`norm`: resample to 64 points, scale to a unit box,
centre; no rotation step, since here the rotation is the point) against the
ten ideal strokes (`pent(s, d)`: five starting points, two directions). Which
point it began at and which way it went is the whole difference in the old
pentagram ritual: toward an element's point invokes it, away banishes it;
top is spirit, then clockwise water, fire, earth, air. The quarter is the
stroke's centroid relative to the centre: right east, bottom south, left
west, top north. The banishing pentagram of the quarter's element (east air,
south fire, west water, north earth) keeps the quarter, drawn small at that
edge; the banishing pentagram of air is also the invoking pentagram of
water and the page says so. All four kept and the ring stands still and
the drone drops a fifth (`audio.drop`) for a minute. Nothing is stored.

## The library

Eight shelves, a hundred-odd books, as plain HTML: the gnostics; the
hermetica and the Platonists; the kabbalah, the grimoires and the
alchemists; the mystics; the east, Egypt and the theosophists; and then the
conspiracies, the hollow earth and the damned; the radicals and the
dystopias; and the machine, from Lovelace's notes to the Jargon File. Each is a link to a complete
copy elsewhere, Project Gutenberg where it has one, otherwise the Gnostic
Society Library, the Esoteric Archives, New Advent, the Internet Archive or
the Internet Sacred Text Archive, with the edition in the faint ink and one
line of shelf note, and a mark before the title for what the entry is
(`tools/shelf.py` writes it from the manifest: ● kept here whole, ◐ a
scan's OCR, ◆ made here, ○ a link out), with ☆ on the dozen "where to
start" picks listed above the shelves, which the manifest carries as
`pick` for the reading room and rickbot. Every text is in the public domain in the United States
(the translations are the Victorian and Edwardian ones: Mead, Mathers,
Legge, Budge, Taylor, Müller, the Ante-Nicene Fathers); the Nag Hammadi
codices are not on the shelf because their English translations are not,
and the page says so. Nothing is hosted here. Every link was checked when
the shelf was built.

The Gutenberg books are also kept here: `tools/shelf.py` reads the shelf,
fetches each Gutenberg link's plain-text file whole into `texts/<slug>.txt`
(a later volume as `<slug>-2.txt`), writes `texts/index.json` (title,
edition, Gutenberg number, shelf), and rewrites the shelf so the book's own
link opens the reading room at `/temple/read/#slug` with the Gutenberg page
kept beside it in the meta. For the books that are not on Gutenberg, `SCANS` in the tool names a
public-domain scan at the Internet Archive (the edition the shelf names,
one item a volume), and the tool fetches the item's OCR text, cleans it a
little (hyphens at line ends joined, double spaces closed, page numbers and
running heads dropped) and marks it in the manifest as OCR, uncorrected,
which the reading room says. `FREE` names the texts that are not public domain but
free to copy by their authors' word (the Jargon File, the GNU Manifesto,
Barlow, two RFCs, the Mentor, Nechayev's transcription), fetched as text
with the HTML stripped and marked so in the manifest and the reading room.
A file put at `texts/<slug>.txt` by hand (from
the book's own link, or from the address `HAND` gives for it, when the
text came from elsewhere) is kept as it is and recorded with its source.
Run it again and it fetches only what is missing; `--refetch` takes
everything again. Fifty-five texts, about 30 MB; Dee's Monad, which is
mostly figures, stays a link.

## The reading room

`read.js` takes the text between the Gutenberg START and END markers and
sets it as pages: a blank line is a paragraph, a wrapped paragraph is
joined, a paragraph of short, indented or numbered lines (verse, a
contents list, the Tablet's verses) keeps its lines, a rule of underscores
is dropped, and a heading is a short line in capitals on its own, a
chapter line with its argument, a line numbered with a roman numeral, or
a short line before a rule, which is how the Ethereal Library marks them. The
manifest gives the title, the edition and the source; the other volumes of
the same book are linked at the top. How far you were in each text is kept
in `localStorage` under `temple-read` and the room goes back there. J and K
are a screen down and up, T the top. R, or the button, has the browser's
own voice read aloud from the paragraph at the top of the screen, the
flattest English voice it has, each paragraph marked and kept in view as it
is read; R again stops it. Without scripts the files themselves are listed at
`/temple/texts/`, a page `tools/shelf.py` writes from the shelf and the manifest
(`listing()`), so a book added to the shelf is added there too; its links are
`nofollow` and it is left out of the sitemap, the files being copies.

## Poking

`window.Temple` exposes `state()`, `select(i)`, and `step(ms)` for
hand-stepped frames.
