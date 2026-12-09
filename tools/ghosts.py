#!/usr/bin/env python3
"""Compile the ghosts left in the backrooms from the site's log into ghosts.json.

Whoever the backrooms (backrooms/backrooms.js) find leaves a ghost: their
last thirty seconds, ten positions a second, packed into one line. The page
keeps it in the browser and offers to leave it under a name, which sends the
name and the line to the site's log, a Google Sheet behind a script
(tools/sheet.gs, tools/sheet.py). This script reads the sheet's ghosts page,
checks each line is a ghost and nothing else, and writes them newest first,
a few hundred at most and twenty a floor; a workflow runs it each hour and
commits the result to the sky-data branch, where the page reads it
(.github/workflows/logs.yml). Deleting a row lays its ghost to rest.

    python3 tools/ghosts.py               # write data/ghosts.json
    python3 tools/ghosts.py --out FILE    # write FILE instead

A ghost is  bk2:SEED:LEVEL:HZ:DATA  where DATA is six URL-safe base64
characters a sample: x and z in 64ths of a cell, then the yaw in 4096ths of
a turn. bk2 is the generation of the levels: they were regrown in November
2026, and a bk1 ghost, walked on the old ones, would walk through the new
walls, so bk1 lines are left out. Nothing in a row is evaluated; a line that
is not that shape is left out, and so is a row whose name is not one a board
will show.

Descents go in the same file, from the sheet's descents page. A descent is
bd1:SEED:LEVEL:SECONDS:FOUND, how deep a run from the top of level 0 got,
how long it took, and how many times it was found on the way: the level 1
to 60 (the game stops at 60) and at least five seconds a level, which no
level can be crossed in. Each name's deepest (then quickest) on each seed is
kept, the best hundred in all.
"""
import argparse
import re
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import sheet  # noqa: E402

OUT = Path(__file__).resolve().parent.parent / "data" / "ghosts.json"
GHOST = re.compile(r"^bk2:(\d{1,7}):(\d{1,2}):(\d{1,2}):([A-Za-z0-9_-]{18,1800})$")
DESCENT = re.compile(r"^bd1:(\d{1,7}):(\d{1,2}):(\d{1,6}):(\d{1,4})$")
DESCENTS = 100
MAX_LEVEL = 60          # the game goes no deeper
SECONDS_A_LEVEL = 5     # level 0's way down alone is sixteen steps at a run
MOST = 400          # in all
A_FLOOR = 20        # on one seed and level


def ghost(text):
    """A ghost from its line, if it is one ghost line and nothing else."""
    line = (text or "").strip()
    g = GHOST.match(line)
    if not g or len(g.group(4)) % 6:
        return None
    return {"seed": int(g.group(1)), "level": int(g.group(2)), "path": line}


def descent(text):
    """A descent from its line, if it is one descent line and nothing else."""
    d = DESCENT.match((text or "").strip())
    if not d:
        return None
    level, seconds = int(d.group(2)), int(d.group(3))
    if not 1 <= level <= MAX_LEVEL or seconds < SECONDS_A_LEVEL * level:
        return None
    return {"seed": int(d.group(1)), "level": int(d.group(2)), "seconds": int(d.group(3)), "found": int(d.group(4))}


def best_descents(rows, say=print):
    """Each name's deepest, then quickest, descent on each seed."""
    best = {}
    for n, r in enumerate(rows, 2):                    # row 1 of the page is its header
        by = sheet.name(r)
        d = descent(r.get("line")) if by else None
        if not d:
            say(f"descents row {n}: not a descent under a name; skipped")
            continue
        d.update(by=by, when=sheet.day(r))
        key = (by.lower(), d["seed"])
        old = best.get(key)
        if not old or (d["level"], -d["seconds"]) > (old["level"], -old["seconds"]):
            best[key] = d
    out = sorted(best.values(), key=lambda d: (-d["level"], d["seconds"]))
    return out[:DESCENTS]


def compile_book(left, descended, say=print):
    """The book from the sheet's two pages: the ghosts newest first, twenty a floor, and the best descents."""
    ghosts, floors = [], Counter()
    for n, r in sorted(enumerate(left, 2), key=lambda nr: sheet.when(nr[1]), reverse=True):
        by = sheet.name(r)
        g = ghost(r.get("path")) if by else None
        if not g:
            say(f"ghosts row {n}: not a ghost under a name; skipped")
            continue
        floor = (g["seed"], g["level"])
        if floors[floor] >= A_FLOOR:
            say(f"ghosts row {n}: floor {floor} is full; skipped")
            continue
        floors[floor] += 1
        g.update(by=by, when=sheet.day(r))
        ghosts.append(g)
        say(f"ghosts row {n}: seed {g['seed']} level {g['level']}, {len(g['path'].split(':')[4]) // 6} samples")
    return {
        "about": "Ghosts left in the backrooms: the ones posted to the site's log, each a last thirty seconds on a seed and level, newest first, and the deepest descents, read by tools/ghosts.py.",
        "ghosts": ghosts[:MOST],
        "descents": best_descents(descended, say),
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", type=Path, default=OUT)
    args = ap.parse_args()
    left, descended = sheet.rows("ghosts"), sheet.rows("descents")
    if left is None or descended is None:
        print("the book is left as it was")
        return
    book = compile_book(left, descended)
    sheet.write(args.out, book, f"{len(book['ghosts'])} ghosts of {len(left)} left, {len(book['descents'])} descents")


if __name__ == "__main__":
    main()
