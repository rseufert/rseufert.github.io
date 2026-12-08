#!/usr/bin/env python3
"""Try tools/voyages.py on good voyages and doctored ones.

    python3 tools/voyages_test.py

Checks that the check word comes out the same as the probe's (checkWord in
probe/probe.js, run with node if there is one), that a voyage is read, that
one changed by hand or claiming more scans than its course had within reach
is thrown out, and that the board keeps each traveller's longest, longest
first, with the most scans going to the oldest voyage that has them. Touches
nothing and asks the network nothing.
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


def check(name, ok):
    print(("pass  " if ok else "FAIL  ") + name)
    if not ok:
        failed.append(name)


def signed(core):
    return core + ":" + voyages.check_word(core)


def body(line):
    return "void: somewhere\n\n```\n" + line + "\n```\n\nFrom the probe."


# The check word, against the probe's own.
lines = ["pv1:20261208:77530:31", "pv1:7:400:1", "x"]
if shutil.which("node"):
    js = (ROOT / "probe" / "probe.js").read_text()
    fn = js[js.index("    function checkWord(str) {"):js.index("    function voyageLine()")]
    out = subprocess.run(["node", "-e", fn + "\nprocess.stdout.write(JSON.stringify(" + json.dumps(lines) + ".map(checkWord)))"],
                         capture_output=True, text=True, check=True)
    check("the check word is the probe's", json.loads(out.stdout) == [voyages.check_word(x) for x in lines])
else:
    print("skip  the check word against the probe's: no node here")

GOOD = "pv1:20261208:77530:31"
for name, text, want in [
    ("a voyage", signed(GOOD), True),
    ("a year out with nothing logged", signed("pv1:7:366:0"), True),
    ("the first thing, scanned from 800 days off at launch plus a year", signed("pv1:7:366:1"), True),
    ("days changed by hand", signed(GOOD).replace(":77530:", ":97530:"), False),
    ("scans changed by hand", signed(GOOD).replace(":31:", ":41:"), False),
    ("no check word", GOOD, False),
    ("under a year out", signed("pv1:7:300:0"), False),
    ("two scans a year out, signed", signed("pv1:7:366:2"), False),
    ("more scans than the course had within reach, signed", signed("pv1:20261208:77530:73"), False),
    ("as many as it had within reach", signed("pv1:20261208:77530:72"), True),
    ("a seed of nine figures", signed("pv1:123456789:77530:31"), False),
    ("two lines in the block", signed(GOOD) + "\n" + signed(GOOD), False),
]:
    check(name, (voyages.voyage(body(text)) is not None) == want)


def issue(n, by, when, core):
    return {"number": n, "title": "voyage: x", "body": body(signed(core)), "created_at": when, "user": {"login": by},
            "html_url": f"https://github.com/{voyages.REPO}/issues/{n}"}


posted = [
    issue(1, "rick", "2026-12-08T10:00:00Z", "pv1:20261208:40000:20"),
    issue(2, "zack", "2026-12-08T11:00:00Z", "pv1:20261208:90000:12"),
    issue(3, "rick", "2026-12-09T09:00:00Z", "pv1:20261209:60000:20"),
    issue(4, "dash", "2026-12-09T10:00:00Z", "pv1:20261209:60000:3"),
    issue(5, "zack", "2026-12-10T10:00:00Z", "pv1:20261210:1000:1"),
    {"number": 6, "title": "voyage: x", "body": "nothing in it", "created_at": "2026-12-10T11:00:00Z", "user": {"login": "x"}, "html_url": "u"},
]
board = voyages.compile_board(posted, say=lambda s: None)
order = [(v["by"], v["days"]) for v in board["voyages"]]
check("each traveller's longest, longest first, the older of two the same first", order == [("zack", 90000), ("rick", 60000), ("dash", 60000)])
check("the most scans goes to the oldest voyage that has them", board["most"]["by"] == "rick" and board["most"]["days"] == 40000)
check("light-years from days, at a tenth of light", board["voyages"][0]["ly"] == 24.64)
edited = voyages.compile_board(posted, {2: {"author": "zack", "editor": "someone"}, 3: {"author": "rick", "editor": "rick"}}, say=lambda s: None)
check("a voyage last edited by someone else is left out, and one edited by its author is kept",
      [(v["by"], v["days"]) for v in edited["voyages"]] == [("rick", 60000), ("dash", 60000), ("zack", 1000)])
check("an empty board has no voyages and no most", voyages.compile_board([], say=lambda s: None)["voyages"] == [] and voyages.compile_board([], say=lambda s: None)["most"] is None)

print("all passed" if not failed else f"{len(failed)} failed")
sys.exit(1 if failed else 0)
