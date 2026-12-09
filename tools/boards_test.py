#!/usr/bin/env python3
"""Try the tools that read the site's log: sheet.py, ghosts.py, guestbook.py and tanks.py.

    python3 tools/boards_test.py

Checks that the sheet's address is read from the config and nothing else is
taken for one, that a page's rows are read and a sheet that is away says so,
that ghosts and descents are checked and kept as the backrooms want them,
that a signature is cleaned of links and control characters, and that tanks
are listed one a name, best record first, with a mark that changes when a
row does. The gauntlet is stood in for; cards_test.py and voyages_test.py
cover the other two boards. Touches nothing but a file in a temporary folder
and asks the network nothing.
"""
import importlib.util
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load(name):
    spec = importlib.util.spec_from_file_location(name, ROOT / "tools" / (name + ".py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


sheet, ghosts, guestbook, tanks = load("sheet"), load("ghosts"), load("guestbook"), load("tanks")
failed = []
quiet = lambda *a: None


def check(name, ok):
    print(("pass  " if ok else "FAIL  ") + name)
    if not ok:
        failed.append(name)


# ---- the sheet
URL = "https://script.google.com/macros/s/" + "A" * 56 + "/exec"
with tempfile.TemporaryDirectory() as tmp:
    cfg = Path(tmp) / "_config.yml"

    def named(line):
        cfg.write_text("url: https://example.com\n" + line + "\nexclude: []\n")
        return sheet.sheet_url(cfg)

    check("the sheet's address is read from the config, quoted or bare", named(f'sheet: "{URL}"') == URL and named(f"sheet: {URL}  # the log") == URL)
    check("an empty one, one that is not an Apps Script web app, a key that only ends in sheet, and no config at all are no sheet",
          named('sheet: ""') is None and named("sheet:") is None and named('sheet: "https://example.com/exec"') is None
          and named(f'sheet: "{URL}/../x"') is None and named(f'probe_sheet: "{URL}"') is None and sheet.sheet_url(Path(tmp) / "none.yml") is None)

asked = []


def gives(reply):
    def get(url):
        asked.append(url)
        if isinstance(reply, Exception):
            raise reply
        return reply
    return get


good = [{"when": "2026-12-09T10:00:00.000Z", "name": "RIK", "line": "x"}]
check("a page's rows are asked for by name and given back", sheet.rows("cards", gives({"tab": "cards", "rows": good}), URL) == good and asked[-1] == URL + "?tab=cards")
check("a thing that is not a row of text is dropped", sheet.rows("cards", gives({"tab": "cards", "rows": good + ["x", {"name": 7}, None]}), URL) == good)
check("no more rows than a page may hold", len(sheet.rows("cards", gives({"tab": "cards", "rows": [{}] * (sheet.ROWS + 5)}), URL)) == sheet.ROWS)
check("a sheet that is down, answers for another page, or answers with something else gives None",
      sheet.rows("cards", gives(OSError("down")), URL) is None and sheet.rows("cards", gives({"tab": "tanks", "rows": good}), URL) is None
      and sheet.rows("cards", gives({"voyages": []}), URL) is None and sheet.rows("cards", gives(["x"]), URL) is None and sheet.rows("cards", gives({"tab": "cards", "rows": None}), URL) is None)
check("a name a board will show, and ones it will not", sheet.name({"name": "a b.c-d_e 12"}) == "a b.c-d_e 12"
      and all(sheet.name({"name": n}) is None for n in ["", "=1+1", "-x", "<b>x</b>", "abcdefghijklm", " x", None]))
check("a row's time and day, or nothing", sheet.day(good[0]) == "2026-12-09" and sheet.when({"when": "soon"}) == "" and sheet.day({}) == "")

# ---- the backrooms
PATH = "bk2:1:2:10:" + "EgCgdI" * 40
left = [
    {"when": "2026-12-01T10:00:00.000Z", "name": "OLD", "path": PATH},
    {"when": "2026-12-03T10:00:00.000Z", "name": "NEW", "path": PATH.replace("bk2:1:2", "bk2:1:3")},
    {"when": "2026-12-02T10:00:00.000Z", "name": "=x", "path": PATH},
    {"when": "2026-12-02T10:00:00.000Z", "name": "ONE", "path": PATH.replace("bk2", "bk1")},
    {"when": "2026-12-02T10:00:00.000Z", "name": "HALF", "path": PATH + "EgC"},
    {"when": "2026-12-02T10:00:00.000Z", "name": "TWO", "path": PATH + "\n" + PATH},
]
left += [{"when": f"2026-12-04T10:{m:02d}:00.000Z", "name": "MANY", "path": "bk2:9:1:10:" + "EgCgdI" * 3} for m in range(25)]
down = [
    {"when": "2026-12-01T10:00:00.000Z", "name": "RIK", "line": "bd1:1:7:420:3"},
    {"when": "2026-12-02T10:00:00.000Z", "name": "rik", "line": "bd1:1:9:900:5"},        # the same name, deeper
    {"when": "2026-12-03T10:00:00.000Z", "name": "RIK", "line": "bd1:1:9:800:5"},        # as deep, quicker
    {"when": "2026-12-03T10:00:00.000Z", "name": "RIK", "line": "bd1:2:3:100:0"},        # another seed
    {"when": "2026-12-03T10:00:00.000Z", "name": "ZAK", "line": "bd1:1:12:2000:9"},
    {"when": "2026-12-03T10:00:00.000Z", "name": "DEEP", "line": "bd1:1:61:9000:0"},
    {"when": "2026-12-03T10:00:00.000Z", "name": "FAST", "line": "bd1:1:7:20:0"},
    {"when": "2026-12-03T10:00:00.000Z", "name": "<i>", "line": "bd1:1:7:420:3"},
]
book = ghosts.compile_book(left, down, say=quiet)
check("ghosts newest first, twenty a floor; a bad name, an old level's, a half sample and two in a cell left out",
      [g["by"] for g in book["ghosts"]] == ["MANY"] * 20 + ["NEW", "OLD"] and book["ghosts"][-1] == {"seed": 1, "level": 2, "path": PATH, "by": "OLD", "when": "2026-12-01"})
check("each name's deepest then quickest on each seed, deepest first; too deep, too quick and a bad name left out",
      [(d["by"], d["seed"], d["level"], d["seconds"]) for d in book["descents"]] == [("ZAK", 1, 12, 2000), ("RIK", 1, 9, 800), ("RIK", 2, 3, 100)])
check("the book has no time of writing and no addresses", "updated" not in book and all("url" not in g for g in book["ghosts"] + book["descents"]))

# ---- the guest book
signed = [
    {"when": "2026-12-01T10:00:00.000Z", "name": "Rick the Grey", "moves": "142", "deaths": "3", "time": "12:07", "message": "got out.  see https://example.com/x \x07 bye"},
    {"when": "2026-12-02T10:00:00.000Z", "name": "quiet", "moves": "9", "deaths": "0", "time": "0:59", "message": ""},
    {"when": "2026-12-02T11:00:00.000Z", "name": "", "moves": "9", "deaths": "0", "time": "0:59", "message": "nameless"},
    {"when": "2026-12-02T11:00:00.000Z", "name": "liar", "moves": "=1+1", "deaths": "0", "time": "0:59", "message": ""},
    {"when": "2026-12-02T11:00:00.000Z", "name": "late", "moves": "9", "deaths": "0", "time": "soon", "message": ""},
    {"when": "2026-12-02T12:00:00.000Z", "name": "x" * 60, "moves": "1", "deaths": "1", "time": "1:00", "message": "y" * 400},
]
gb = guestbook.compile_book(signed, say=quiet)
check("the house goes first, then who signed, newest first; no name, bad numbers and a bad time left out",
      [e["name"] for e in gb["entries"]] == ["RICK", "x" * 40, "quiet", "Rick the Grey"])
check("a message loses its links and control characters, and an empty one is none",
      gb["entries"][3]["message"] == "got out. see bye" and gb["entries"][2]["message"] is None and gb["entries"][3]["moves"] == 142 and gb["entries"][3]["when"] == "2026-12-01")
check("a name and a message are cut to their lengths", len(gb["entries"][1]["name"]) == 40 and len(gb["entries"][1]["message"]) == 280)
check("an empty book is the house alone, with no time of writing", [e["name"] for e in guestbook.compile_book([], say=quiet)["entries"]] == ["RICK"] and "updated" not in gb)

# ---- the arena, with the gauntlet stood in for
RESULTS = {"#name A\nfire": ("A", 33, True), "#name A\nfire twice": ("A", 40, True), "#name A\nfire thrice": ("A", 40, True), "#name B\nsit": ("B", 12, False), "#name C\nrun": ("C", 31, True)}
fought = []


def fight(source):
    fought.append(source)
    if source not in RESULTS:
        return None
    name, wins, ok = RESULTS[source]
    return {"name": name, "wins": wins, "of": 44, "ok": ok, "beaten": {}, "errors": [], "faults": []}


sent = [
    {"when": "2026-12-01T10:00:00.000Z", "name": "RIK", "tank": "A", "source": "#name A\nfire"},
    {"when": "2026-12-02T10:00:00.000Z", "name": "ZAK", "tank": "A", "source": "#name A\r\nfire twice"},      # the same tank's name, a better record
    {"when": "2026-12-03T10:00:00.000Z", "name": "TIE", "tank": "A", "source": "#name A\nfire thrice"},        # as good, later
    {"when": "2026-12-03T10:00:00.000Z", "name": "LOW", "tank": "B", "source": "#name B\nsit"},
    {"when": "2026-12-03T10:00:00.000Z", "name": "MID", "tank": "C", "source": "#name C\nrun"},
    {"when": "2026-12-03T10:00:00.000Z", "name": "=x", "tank": "C", "source": "#name C\nrun"},
    {"when": "2026-12-03T10:00:00.000Z", "name": "BIG", "tank": "D", "source": "#name D\n" + "; x\n" * 4000},
    {"when": "2026-12-03T10:00:00.000Z", "name": "NIL", "tank": "E", "source": ""},
    {"when": "2026-12-03T10:00:00.000Z", "name": "ODD", "tank": "F", "source": "#name F\nbroken"},
]
listed = tanks.compile_list(sent, fight=fight, say=quiet)
check("one tank a name, the better record keeping it and the earlier on a tie, best first; one under the bar left out",
      [(t["name"], t["wins"], t["by"]) for t in listed["tanks"]] == [("A", 40, "ZAK"), ("C", 31, "MID")])
check("a bad name, a program too long and an empty one are never fought", len(fought) == 6 and all(len(s) <= tanks.MAX_SOURCE for s in fought))
check("a listed tank carries its program and its day, and no address", listed["tanks"][0]["source"] == "#name A\nfire twice" and listed["tanks"][0]["when"] == "2026-12-02" and "url" not in listed["tanks"][0])
check("the mark is the same for the same rows and changes when a row does",
      tanks.mark(sent) == listed["mark"] and tanks.mark(sent[:-1]) != listed["mark"] and tanks.mark(sent[:1] + [dict(sent[1], source="x")] + sent[2:]) != listed["mark"])

print("all passed" if not failed else f"{len(failed)} failed")
sys.exit(1 if failed else 0)
