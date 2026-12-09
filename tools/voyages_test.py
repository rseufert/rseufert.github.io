#!/usr/bin/env python3
"""Try tools/voyages.py on good voyages and doctored ones.

    python3 tools/voyages_test.py

Checks that the check word comes out the same as the probe's (checkWord in
probe/probe.js, run with node if there is one), that a voyage is read out of
a comment whatever else the comment says, that one changed by hand or
claiming more scans than its course had within reach is thrown out, that the
board keeps each traveller's longest, longest first, with the most scans
going to the oldest voyage that has them, that a hidden comment and one
edited by someone else are left out, that the board goes into the issue's
body between its markers and nowhere else, and that rows from the sheet are
checked again, kept one to a name and shown without a link. Touches nothing
but a file in a temporary folder and asks the network nothing.
"""
import importlib.util
import json
import shutil
import subprocess
import sys
import tempfile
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
    ("a voyage, the line and nothing else", signed(GOOD), True),
    ("in a sentence", "here is mine: " + signed(GOOD) + " what a trip", True),
    ("in backticks", "`" + signed(GOOD) + "`", True),
    ("in a code block", "```\n" + signed(GOOD) + "\n```", True),
    ("a year out with nothing logged", signed("pv1:7:366:0"), True),
    ("the first thing, scanned from 800 days off at launch plus a year", signed("pv1:7:366:1"), True),
    ("days changed by hand", signed(GOOD).replace(":77530:", ":97530:"), False),
    ("scans changed by hand", signed(GOOD).replace(":31:", ":41:"), False),
    ("no check word", GOOD, False),
    ("a check word with more on the end", signed(GOOD) + "x", False),
    ("under a year out", signed("pv1:7:300:0"), False),
    ("two scans a year out, signed", signed("pv1:7:366:2"), False),
    ("more scans than the course had within reach, signed", signed("pv1:20261208:77530:73"), False),
    ("as many as it had within reach", signed("pv1:20261208:77530:72"), True),
    ("a seed of nine figures", signed("pv1:123456789:77530:31"), False),
    ("nothing of the shape", "nice probe", False),
]:
    check(name, (voyages.voyage(text) is not None) == want)
check("of two in one comment, the first is read", voyages.voyage(signed("pv1:7:2000:1") + "\n" + signed(GOOD))["days"] == 2000)
check("mission time as the probe writes it", voyages.met(77530) == "y212 d097" and voyages.met(366) == "y1 d000")


def said(n, by, when, core, **more):
    c = {"by": by, "body": "mine: " + signed(core), "when": when, "url": f"{voyages.LOG}#issuecomment-{n}", "editor": None, "hidden": False}
    c.update(more)
    return c


log = [
    said(1, "rick", "2026-12-08T10:00:00Z", "pv1:20261208:40000:20"),
    said(2, "zack", "2026-12-08T11:00:00Z", "pv1:20261208:90000:12"),
    said(3, "rick", "2026-12-09T09:00:00Z", "pv1:20261209:60000:20"),
    said(4, "dash", "2026-12-09T10:00:00Z", "pv1:20261209:60000:3"),
    said(5, "zack", "2026-12-10T10:00:00Z", "pv1:20261210:1000:1"),
    {"by": "x", "body": "nothing in it", "when": "2026-12-10T11:00:00Z", "url": "u", "editor": None, "hidden": False},
    {"by": None, "body": signed("pv1:7:999999:5"), "when": "2026-12-10T12:00:00Z", "url": "u", "editor": None, "hidden": False},
]
quiet = lambda s: None
board = voyages.compile_board(log, say=quiet)
order = [(v["by"], v["days"]) for v in board["voyages"]]
check("each traveller's longest, longest first, the older of two the same first", order == [("zack", 90000), ("rick", 60000), ("dash", 60000)])
check("the most scans goes to the oldest voyage that has them", board["most"]["by"] == "rick" and board["most"]["days"] == 40000)
check("light-years from days, at a tenth of light", board["voyages"][0]["ly"] == 24.64)
check("a voyage links to its comment", board["voyages"][0]["url"] == voyages.LOG + "#issuecomment-2")
left = list(log)
left[1] = said(2, "zack", "2026-12-08T11:00:00Z", "pv1:20261208:90000:12", editor="someone")
left[2] = said(3, "rick", "2026-12-09T09:00:00Z", "pv1:20261209:60000:20", editor="rick")
left[3] = said(4, "dash", "2026-12-09T10:00:00Z", "pv1:20261209:60000:3", hidden=True)
check("a comment last edited by someone else and a hidden one are left out, and one edited by its author is kept",
      [(v["by"], v["days"]) for v in voyages.compile_board(left, say=quiet)["voyages"]] == [("rick", 60000), ("zack", 1000)])
empty = voyages.compile_board([], say=quiet)
check("an empty board has no voyages and no most", empty["voyages"] == [] and empty["most"] is None)

# The board, as the issue shows it.
text = voyages.standings(board)
check("the issue's board has a row for each, longest first",
      "| 1 | [zack](" in text and "| 2 | [rick](" in text and "| 3 | [dash](" in text and "24.64 ly | y246 d148 | 12 | void 20261208 |" in text)
check("and says who logged the most", "The most logged on one voyage: 20, by [rick](" in text)
check("and has no at sign in it, so rewriting it tells nobody", "@" not in text)
check("an empty one says nobody has posted", "Nobody has posted a voyage yet." in voyages.standings(empty))
body = "before\n\n" + voyages.START + "\nold\n" + voyages.END + "\n\nafter @someone"
new = voyages.with_board(body, text)
check("the board goes between the markers and the rest is left alone",
      new.startswith("before\n\n" + voyages.START + "\n## The longest voyages") and new.endswith(voyages.END + "\n\nafter @someone") and "old" not in new)
check("writing the same board twice changes nothing", voyages.with_board(new, text) == new)
check("an issue without the markers is left alone", voyages.with_board("no markers here", text) is None
      and voyages.with_board(voyages.END + " backwards " + voyages.START, text) is None)

# The sheet: rows from travellers with no account.
quiet = lambda *a: None
GOOD = signed("pv1:20261208:77530:31")
rows = [
    {"when": "2026-12-08T10:00:00.000Z", "name": "RIK", "line": signed("pv1:7:50000:10")},
    {"when": "2026-12-09T10:00:00.000Z", "name": "rik", "line": GOOD},                         # the same name, further out
    {"when": "2026-12-09T11:00:00.000Z", "name": "RIK", "line": signed("pv1:7:400:1")},         # and nearer in
    {"when": "2026-12-09T12:00:00.000Z", "name": "=1+1", "line": GOOD},
    {"when": "2026-12-09T12:00:00.000Z", "name": "<b>x</b>", "line": GOOD},
    {"when": "2026-12-09T12:00:00.000Z", "name": "abcdefghijklm", "line": GOOD},
    {"when": "2026-12-09T12:00:00.000Z", "name": 7, "line": GOOD},
    {"when": "2026-12-09T12:00:00.000Z", "name": "PAD", "line": "see " + GOOD},
    {"when": "2026-12-09T12:00:00.000Z", "name": "BAD", "line": GOOD.replace(":77530:", ":97530:")},
    {"when": "2026-12-09T12:00:00.000Z", "name": "NIL", "line": None},
    "not a row",
    {"when": "soon", "name": "a_b", "line": signed("pv1:7:40000:9")},
]
said = [{"by": "rick", "body": signed("pv1:20261101:60000:12"), "when": "2026-12-01T00:00:00Z", "url": voyages.LOG + "#issuecomment-1", "editor": None, "hidden": False},
        {"by": "RIK", "body": signed("pv1:20261101:500:1"), "when": "2026-12-02T00:00:00Z", "url": voyages.LOG + "#issuecomment-2", "editor": None, "hidden": False}]
both = voyages.compile_board(said, rows, say=quiet)
check("rows are checked again: a bad name, a padded line, a doctored one and a thing that is no row are left out, and each name keeps its longest",
      [(v["by"], v["days"], v.get("src"), "url" in v) for v in both["voyages"]]
      == [("rik", 77530, "sheet", False), ("rick", 60000, None, True), ("a_b", 40000, "sheet", False), ("RIK", 500, None, True)])
check("a name is not taken for the login spelled the same", sum(1 for v in both["voyages"] if v["by"].lower() == "rik") == 2)
check("a row's day is kept, and a when that is no date is dropped", both["voyages"][0]["when"] == "2026-12-09" and both["voyages"][2]["when"] == "")
check("the most logged can be a row", both["most"]["by"] == "rik" and both["most"]["scans"] == 31 and both["most"].get("src") == "sheet")
text = voyages.standings(both)
check("the issue shows a name plain, an underscore kept from meaning anything, and says what a name with no link is",
      "| 1 | rik | 21.23 ly |" in text and "| 3 | a\\_b |" in text and "by rik, 21.23 ly out." in text and "with no account" in text and "@" not in text)
check("and says nothing of names when there are none", "with no account" not in voyages.standings(voyages.compile_board(said, say=quiet)))
check("comments alone compile as they did", voyages.compile_board(said, say=quiet)["voyages"] == voyages.compile_board(said, [], say=quiet)["voyages"])

URL = "https://script.google.com/macros/s/" + "A" * 56 + "/exec"
with tempfile.TemporaryDirectory() as tmp:
    cfg = Path(tmp) / "_config.yml"

    def named(line):
        cfg.write_text("url: https://example.com\n" + line + "\nexclude: []\n")
        return voyages.sheet_url(cfg)

    check("the sheet's address is read from the config, quoted or bare", named(f'probe_sheet: "{URL}"') == URL and named(f"probe_sheet: {URL}  # the log") == URL)
    check("an empty one, one that is not an Apps Script web app, and no config at all are no sheet",
          named('probe_sheet: ""') is None and named("probe_sheet:") is None and named('probe_sheet: "https://example.com/exec"') is None
          and named(f'probe_sheet: "{URL}/../x"') is None and named("goatcounter: x") is None and voyages.sheet_url(Path(tmp) / "none.yml") is None)


def down(url):
    raise OSError("down")


check("a sheet that answers with rows gives them, and no more than it may", voyages.sheet_rows(URL, lambda u: {"voyages": rows}) == rows
      and len(voyages.sheet_rows(URL, lambda u: {"voyages": [{}] * (voyages.ROWS + 5)})) == voyages.ROWS)
check("a sheet that is down, or answers with something else, gives None",
      voyages.sheet_rows(URL, down) is None and voyages.sheet_rows(URL, lambda u: ["x"]) is None and voyages.sheet_rows(URL, lambda u: {"voyages": "x"}) is None)
again = voyages.compile_board(said, voyages.kept_rows(lambda u: both), say=quiet)
check("the published file's sheet voyages come back as rows, and compile to the same board", again["voyages"] == both["voyages"])
check("and a published file that is away or broken keeps nothing", voyages.kept_rows(down) == [] and voyages.kept_rows(lambda u: {"voyages": None}) == [])

print("all passed" if not failed else f"{len(failed)} failed")
sys.exit(1 if failed else 0)
