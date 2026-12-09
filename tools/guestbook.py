#!/usr/bin/env python3
"""Compile the guest book from the site's log into guestbook.json.

Whoever escapes rickbot's dungeon (chat/chat.js) is offered the guest book,
web 0.9 style. Signing sends the name given on the way out, the run's
numbers and a message to the site's log, a Google Sheet behind a script
(tools/sheet.gs, tools/sheet.py). This script reads the sheet's guestbook
page, keeps the fields it knows, cleans and trims them again, and writes
them newest first; a workflow runs it each hour and commits the result to
the sky-data branch, where the page reads it (.github/workflows/logs.yml).
Deleting a row takes its entry out.

    python3 tools/guestbook.py               # write data/guestbook.json
    python3 tools/guestbook.py --out FILE    # write FILE instead

A name here is the one typed in the dungeon, up to forty characters, and a
message is up to 280; both are anybody's words. Links are dropped, runs of
space are closed up, and the page shows them as text and nothing else.
Nothing in a row is evaluated.
"""
import argparse
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import sheet  # noqa: E402

# The house always goes first.
HOUSE = {
    "name": "RICK",
    "score": 69420000,
    "moves": None,
    "deaths": None,
    "time": None,
    "message": "the house always wins. sign below.",
    "when": "2016-08-30",
}
OUT = Path(__file__).resolve().parent.parent / "data" / "guestbook.json"
FIELDS = {"name": 40, "time": 12, "message": 280}
MOST = 500


def clean(text, limit):
    text = re.sub(r"[\x00-\x1f\x7f\u2028\u2029]+", " ", text or "")
    text = re.sub(r"https?://\S+", "", text, flags=re.I)     # no links in a guest book
    return re.sub(r"\s+", " ", text).strip()[:limit]


def number(text):
    return int(text) if re.fullmatch(r"\d{1,6}", text or "") else None


def entry(row):
    """A signature from a row: a name, the run's numbers, and a message if there is one. None without a name or the numbers."""
    name, moves, deaths = clean(row.get("name"), FIELDS["name"]), number(row.get("moves")), number(row.get("deaths"))
    time = row.get("time") or ""
    if not name or moves is None or deaths is None or not re.fullmatch(r"\d{1,4}:\d\d", time):
        return None
    return {"name": name, "moves": moves, "deaths": deaths, "time": time, "message": clean(row.get("message"), FIELDS["message"]) or None, "when": sheet.day(row)}


def compile_book(rows, say=print):
    """The book from the sheet's rows: the house, then who signed, newest first."""
    entries = []
    for n, r in sorted(enumerate(rows, 2), key=lambda nr: sheet.when(nr[1]), reverse=True):     # row 1 of the page is its header
        e = entry(r)
        if e:
            entries.append(e)
        else:
            say(f"row {n}: not a signature; skipped")
    return {
        "about": "Who has escaped rickbot's dungeon and signed: the house, then the signatures in the site's log, newest first. Written by tools/guestbook.py.",
        "entries": [HOUSE] + entries[:MOST],
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", type=Path, default=OUT)
    args = ap.parse_args()
    rows = sheet.rows("guestbook")
    if rows is None:
        print("the book is left as it was")
        return
    book = compile_book(rows)
    sheet.write(args.out, book, f"{len(book['entries']) - 1} signed, plus the house")


if __name__ == "__main__":
    main()
