#!/usr/bin/env python3
"""Compile the tanks sent in to the arena from the site's log into tanks.json.

A visitor whose tank gets through the gauntlet (arena/arena-gauntlet.js) is
offered to send it in under a name, which sends the name and the program to
the site's log, a Google Sheet behind a script (tools/sheet.gs,
tools/sheet.py). This script reads the sheet's tanks page, refights each
program through the gauntlet in node, and lists the ones that pass, best
record first; a workflow runs it each hour and commits the result to the
sky-data branch, where the arena page reads it (.github/workflows/logs.yml).
Deleting a row takes a tank out.

    python3 tools/tanks.py               # write data/tanks.json
    python3 tools/tanks.py --out FILE    # write FILE instead

Refighting every tank every hour would be a lot of fighting for nothing, so
the file carries a mark: a digest of the rows and of the arena's own
scripts. When the mark the published file carries is the one this run would
make, nothing has changed and nothing is refought.

The programs run only inside the arena's interpreter, which is bounded;
nothing in a row is evaluated as anything else.
"""
import argparse
import hashlib
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import sheet  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
GAUNTLET = ROOT / "arena" / "arena-gauntlet.js"
ENGINE = ["arena-gauntlet.js", "arena-engine.js", "arena-robots.js"]      # what a result depends on, besides the program
OUT = ROOT / "data" / "tanks.json"
PUBLISHED = "https://raw.githubusercontent.com/rseufert/rseufert.github.io/sky-data/tanks.json"
MOST = 30
MAX_SOURCE = 16000


def mark(rows):
    """A digest of what the list is made from: the rows that could be tanks, and the arena's scripts."""
    h = hashlib.sha256()
    for f in ENGINE:
        h.update((ROOT / "arena" / f).read_bytes())
    for r in rows:
        h.update(json.dumps([r.get("when"), r.get("name"), r.get("source")]).encode())
    return h.hexdigest()[:16]


def gauntlet(source):
    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False) as f:
        f.write(source)
        path = f.name
    try:
        done = subprocess.run(["node", str(GAUNTLET), path], capture_output=True, text=True, timeout=300)
    finally:
        os.unlink(path)
    if done.returncode != 0:
        print("  the gauntlet failed to run:", done.stderr.strip()[:200], file=sys.stderr)
        return None
    return json.loads(done.stdout)


def compile_list(rows, fight=gauntlet, say=print):
    """The list from the sheet's rows: each program refought, one tank a name, best record first."""
    tanks = {}
    for n, r in enumerate(rows, 2):                    # row 1 of the page is its header; oldest first
        by, source = sheet.name(r), (r.get("source") or "").replace("\r\n", "\n")
        if not by or not source or len(source) > MAX_SOURCE:
            say(f"row {n}: no program under a name; skipped")
            continue
        result = fight(source)
        if not result:
            continue
        if not result["ok"]:
            why = result["errors"] or result["faults"] or [f"won {result['wins']} of {result['of']}"]
            say(f"row {n} {result.get('name') or '?'}: not listed ({why[0]})")
            continue
        entry = {"name": result["name"], "wins": result["wins"], "of": result["of"], "beaten": result["beaten"],
                 "by": by, "when": sheet.day(r), "source": source}
        # One tank a name: the better record keeps it, the earlier on a tie.
        old = tanks.get(entry["name"])
        if not old or entry["wins"] > old["wins"]:
            tanks[entry["name"]] = entry
        say(f"row {n} {entry['name']}: {entry['wins']} of {entry['of']}")
    listed = sorted(tanks.values(), key=lambda t: -t["wins"])[:MOST]      # stable: of two the same, the earlier row first
    return {
        "about": "Tanks sent in to the arena that got through the gauntlet: the ones posted to the site's log, each refought by tools/tanks.py, best record first.",
        "mark": mark(rows),
        "tanks": listed,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", type=Path, default=OUT)
    ap.add_argument("--again", action="store_true", help="refight even if nothing has changed")
    args = ap.parse_args()
    rows = sheet.rows("tanks")
    if rows is None:
        print("the list is left as it was")
        return
    if not args.again:
        try:
            if sheet.fetch(PUBLISHED).get("mark") == mark(rows):
                print("nothing has changed since the list was made; nothing refought")
                return
        except (OSError, ValueError, AttributeError):
            pass                                       # no list yet, or it is away: make one
    book = compile_list(rows)
    sheet.write(args.out, book, f"{len(book['tanks'])} listed of {len(rows)} sent")


if __name__ == "__main__":
    main()
