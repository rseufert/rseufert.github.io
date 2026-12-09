#!/usr/bin/env python3
"""Try tools/voyages.py on good voyages and doctored ones.

    python3 tools/voyages_test.py

Checks that the check word comes out the same as the probe's (checkWord in
probe/probe.js, run with node if there is one), that a voyage changed by
hand, said with anything else in the cell, or claiming more scans than its
course had within reach is thrown out, and that the board keeps each name's
longest, longest first, with the most scans going to the oldest voyage that
has them. Touches nothing and asks the network nothing.
"""
import importlib.util
import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("voyages", ROOT / "tools" / "voyages.py")
voyages = importlib.util.module_from_spec(spec)
spec.loader.exec_module(voyages)

failed = []
quiet = lambda *a: None


def check(name, ok):
    print(("pass  " if ok else "FAIL  ") + name)
    if not ok:
        failed.append(name)


def signed(core):
    return core + ":" + voyages.check_word(core)


lines = ["pv1:20261208:77530:31", "pv1:7:400:1", "x"]
if shutil.which("node"):
    js = (ROOT / "probe" / "probe.js").read_text()
    fn = js[js.index("    function checkWord(str) {"):js.index("    function voyageLine()")]
    out = subprocess.run(["node", "-e", fn + "\nprocess.stdout.write(JSON.stringify(" + json.dumps(lines) + ".map(checkWord)))"],
                         capture_output=True, text=True, check=True)
    check("the check word is the probe's", json.loads(out.stdout) == [voyages.check_word(x) for x in lines])
else:
    print("skip  the check word against the probe's: no node here")

GOOD = signed("pv1:20261208:77530:31")
for name, text, want in [
    ("a voyage", GOOD, True),
    ("one with space about it, as a cell may give it", "  " + GOOD + "\n", True),
    ("a year out exactly, with nothing scanned", signed("pv1:7:366:0"), True),
    ("as many scans as the course had within reach", signed("pv1:20261208:77530:72"), True),
    ("one more than that", signed("pv1:20261208:77530:73"), False),
    ("days changed by hand", GOOD.replace(":77530:", ":97530:"), False),
    ("no check word", "pv1:20261208:77530:31", False),
    ("under a year out", signed("pv1:7:300:0"), False),
    ("something said before it", "see " + GOOD, False),
    ("something said after it", GOOD + " honest", False),
    ("two in a cell", GOOD + "\n" + GOOD, False),
    ("nothing", None, False),
]:
    check(name, (voyages.voyage(text) is not None) == want)
check("the reach of a voyage, as the probe has it", voyages.within_reach(77530) == 72 and voyages.within_reach(366) == 1)
check("light-years from days, at a tenth of light", voyages.voyage(GOOD)["ly"] == 21.23)

rows = [
    {"when": "2026-12-08T10:00:00.000Z", "name": "RIK", "line": signed("pv1:7:50000:10")},
    {"when": "2026-12-09T10:00:00.000Z", "name": "rik", "line": GOOD},                         # the same name, further out
    {"when": "2026-12-09T11:00:00.000Z", "name": "RIK", "line": signed("pv1:7:400:1")},         # and nearer in
    {"when": "2026-12-09T12:00:00.000Z", "name": "ZAK", "line": signed("pv1:9:60000:31")},      # as many scans as rik, later
    {"when": "2026-12-09T12:00:00.000Z", "name": "=1+1", "line": GOOD},
    {"when": "2026-12-09T12:00:00.000Z", "name": "<b>x</b>", "line": GOOD},
    {"when": "2026-12-09T12:00:00.000Z", "name": "abcdefghijklm", "line": GOOD},
    {"when": "2026-12-09T12:00:00.000Z", "name": "PAD", "line": "see " + GOOD},
    {"when": "2026-12-09T12:00:00.000Z", "name": "BAD", "line": GOOD.replace(":77530:", ":97530:")},
    {"when": "2026-12-09T12:00:00.000Z", "name": "NIL"},
    {"when": "soon", "name": "a_b", "line": signed("pv1:7:40000:9")},
    {"when": "2026-12-10T12:00:00.000Z", "name": "TIE", "line": signed("pv1:11:60000:2")},      # as far as ZAK, later
]
board = voyages.compile_board(rows, say=quiet)
check("each name's longest, longest first, the older of two the same first; a bad name, a padded line and a doctored one left out",
      [(v["by"], v["days"]) for v in board["voyages"]] == [("rik", 77530), ("ZAK", 60000), ("TIE", 60000), ("a_b", 40000)])
check("a voyage has its day and no address, and a when that is no time gives no day",
      board["voyages"][0]["when"] == "2026-12-09" and board["voyages"][3]["when"] == "" and all("url" not in v for v in board["voyages"]))
check("the most scans goes to the oldest voyage that has them", board["most"]["by"] == "rik" and board["most"]["scans"] == 31)
empty = voyages.compile_board([], say=quiet)
check("an empty board has no voyages and no most, and no time of writing", empty["voyages"] == [] and empty["most"] is None and "updated" not in empty)

print("all passed" if not failed else f"{len(failed)} failed")
sys.exit(1 if failed else 0)
