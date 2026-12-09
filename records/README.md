# The Hall of Records

`/records/`: every board the games keep and every count the site's counter
holds, on one page. It writes nothing and sends nothing of its own.

| file | what |
|---|---|
| `index.html` | the page: a section for each board, each with an empty slot |
| `records.js` | fills the slots |
| `records.css` | the tables, the ticker and the counter |

The boards are the JSON files the tools make up from the site's log (see
The log in the root README): `voyages.json`, `cards.json`, `ghosts.json`,
`guestbook.json` and `tanks.json` on the `sky-data` branch, read from
raw.githubusercontent.com, with the copy in `data/` on master as the
fallback for the three that have one. Each slot is filled once, with a
table or with a line saying there is nothing yet, or that the board did
not come.

The counts are the counter's public ones, asked through `siteTotals` in
`_includes/counter.html`: the site's total, and the eleven things the games
tell the counter by name. A browser that asks not to be tracked is not
counted and is not asked for the counts either, and the section says so.
`probe-ly10` is one for every ten light-years, so it is shown times ten.

Every name and message on the page is anybody's words. All of it goes in
with `textContent`, none of it as markup, and each field is checked for its
type and cut to a length before it is shown.

The ticker carries the best of each board as it arrives. It is hidden from
screen readers, since the tables say the same, and it stands still for
anyone who asks for less motion.
