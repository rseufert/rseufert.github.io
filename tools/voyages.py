#!/usr/bin/env python3
"""Compile the probe's board from the voyages posted to the site's log into voyages.json.

Once a voyage on the probe (probe/probe.js) is a year out the page offers to
log it under a name, which sends the name and one line to the site's log, a
Google Sheet behind a script (tools/sheet.gs, tools/sheet.py). This script
reads the sheet's voyages page, checks each line is a voyage the course
allows, keeps each name's longest, and writes them longest first, with the
voyage that logged the most. A workflow runs it each hour and commits the
result to the sky-data branch, where the page reads it
(.github/workflows/logs.yml). Deleting a row takes its voyage off the board.

    python3 tools/voyages.py               # write data/voyages.json
    python3 tools/voyages.py --out FILE    # write FILE instead

A voyage is  pv1:SEED:DAYS:SCANS:CHECK  where SEED is the sky (the date,
YYYYMMDD, or any number up to eight figures asked for with #void=N), DAYS is
whole mission days since launch, which at the probe's tenth of light is also
how far out it is, SCANS is how many things it logged, and CHECK is a check
word over everything before it (FNV-1a with a phrase on the end, in base 36,
as probe/probe.js makes it), so a number changed by hand no longer adds up.
It is not a secret, since the probe's source is public: an honour system
with a lock on the door.

A voyage has to be one the course allows. It is a year out at least. The
first thing on any course is 380 days out or more and each one after is
three years or more past the last, and a thing can be scanned from 800 days
off, so a voyage of DAYS days has had at most 1 + (DAYS + 421) / 1095.75
things within reach; one that claims more is thrown out.

Nothing in a row is evaluated. A cell that is not a voyage's line and
nothing else is left out, and so is a row whose name is not one a board
will show.
"""
import argparse
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import sheet  # noqa: E402

OUT = Path(__file__).resolve().parent.parent / "data" / "voyages.json"
VOYAGE = re.compile(r"(pv1:(\d{1,8}):(\d{1,9}):(\d{1,6})):([0-9a-z]{1,7})")
MOST = 200                                   # voyages kept in the file
YEAR = 365.25
FIRST, GAP, REACH = 380, 3 * YEAR, 800       # as probe/probe.js has them
M = 0xFFFFFFFF


def check_word(text):
    """FNV-1a over the line and a phrase, in base 36: the same as checkWord in probe/probe.js."""
    h = 0x811C9DC5
    for ch in (text + "|one mind, one dish, one plaque").encode("ascii", "replace"):
        h = ((h ^ ch) * 0x01000193) & M
    digits, out = "0123456789abcdefghijklmnopqrstuvwxyz", ""
    while True:
        out = digits[h % 36] + out
        h //= 36
        if not h:
            return out


def within_reach(days):
    """The most things a voyage of this many whole days can have had near enough to scan."""
    return 1 + int((days + 1 + REACH - FIRST) / GAP)


def voyage(text):
    """A voyage from its line, if it is one the course allows and nothing else is with it."""
    v = VOYAGE.fullmatch((text or "").strip())
    if not v or check_word(v.group(1)) != v.group(5):
        return None
    seed, days, scans = int(v.group(2)), int(v.group(3)), int(v.group(4))
    if days < YEAR or scans > within_reach(days):
        return None
    return {"seed": seed, "days": days, "scans": scans, "ly": round(days / 3652.5, 2), "line": v.group(0)}


def compile_board(rows, say=print):
    """The board from the sheet's rows: each name's longest, longest first, and the voyage that logged the most."""
    longest, every = {}, []
    for n, r in enumerate(rows, 2):                                                   # row 1 of the page is its header; oldest first, so a tie stands
        by = sheet.name(r)
        if not by:
            say(f"row {n}: not a name; skipped")
            continue
        v = voyage(r.get("line"))
        if not v:
            say(f"row {n}, by {by}: not a voyage; skipped")
            continue
        v.update(by=by, when=sheet.day(r))
        every.append(v)
        key = by.lower()
        if key in longest and longest[key]["days"] >= v["days"]:
            continue
        longest[key] = v
        say(f"row {n}: {by} {v['ly']} ly, {v['scans']} scans, void {v['seed']}")
    voyages = sorted(longest.values(), key=lambda v: -v["days"])[:MOST]              # stable: of two the same length, the older first
    most = None
    for v in every:
        if v["scans"] and (most is None or v["scans"] > most["scans"]):
            most = v
    return {
        "about": "The probe's board: the voyages posted to the site's log, each name's longest, longest first, and the voyage that logged the most, read by tools/voyages.py. An honour system.",
        "voyages": voyages,
        "most": most,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", type=Path, default=OUT)
    args = ap.parse_args()
    rows = sheet.rows("voyages")
    if rows is None:
        print("the board is left as it was")
        return
    board = compile_board(rows)
    sheet.write(args.out, board, f"{len(board['voyages'])} voyages from {len(rows)} rows")


if __name__ == "__main__":
    main()
