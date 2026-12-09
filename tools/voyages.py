#!/usr/bin/env python3
"""Compile the probe's board from the voyages logged in one issue into voyages.json.

The probe (probe/probe.js) keeps one log for everybody: issue #211 on this
repo. Once a voyage is a year out the page offers to log it, which copies
one line and opens the issue, and the traveller pastes the line as a
comment. This script reads the comments, checks each for a line that is a
voyage, keeps each traveller's longest, and writes them longest first, with
the voyage that logged the most. A workflow runs it when a comment on the
issue changes and commits the result to the sky-data branch, where the page
reads it (.github/workflows/voyages.yml). With --issue it also rewrites the
board in the issue itself, the part of its body between two markers, so the
issue reads as the log it is. Deleting a comment takes its voyage off the
board, and so does hiding one.

    python3 tools/voyages.py               # write data/voyages.json
    python3 tools/voyages.py --out FILE    # write FILE instead
    python3 tools/voyages.py --issue       # and rewrite the board in the issue (wants GITHUB_TOKEN)

A voyage is  pv1:SEED:DAYS:SCANS:CHECK  where SEED is the sky (the date,
YYYYMMDD, or any number up to eight figures asked for with #void=N), DAYS is
whole mission days since launch, which at the probe's tenth of light is also
how far out it is, SCANS is how many things it logged, and CHECK is a check
word over everything before it (FNV-1a with a phrase on the end, in base 36,
as probe/probe.js makes it), so a number changed by hand no longer adds up.
It is not a secret, since the probe's source is public: an honour system
with a lock on the door. A comment may say anything else besides; the first
thing in it of that shape is read and the rest is left alone.

A voyage has to be one the course allows. It is a year out at least. The
first thing on any course is 380 days out or more and each one after is
three years or more past the last, and a thing can be scanned from 800 days
off, so a voyage of DAYS days has had at most 1 + (DAYS + 421) / 1095.75
things within reach; one that claims more is thrown out.

A comment can be edited after it is posted, by its author or by anyone with
write access to the repo. With a token the comments are read through GraphQL,
which says who last edited each and whether it has been hidden: a voyage
whose comment was last edited by someone other than its author is left out,
and so is a hidden one. Without a token they are read plainly, those two
checks are skipped, and the output says so.

There is a second way in, for travellers with no GitHub account: a Google
Sheet that only its owner can open, behind a script of its own
(tools/probe-sheet.gs), to which the page posts a name and the same line.
When _config.yml's probe_sheet names that script's address this asks it for
its rows and checks every one again here: the name is one to twelve plain
characters, the cell is a voyage's line and nothing else, and the voyage is
one the course allows. Each name's longest goes on the board beside the
logins, without a link, since there is nothing to link to. If the sheet does
not answer, the voyages it gave last time are kept from the published file.
To take one down, delete its row in the sheet.

Nothing in a comment or a row is evaluated. What goes back into the issue
is built from numbers that passed the checks, GitHub's own logins and links,
names that passed the check, and nothing else anybody said. GITHUB_TOKEN,
if set, is used for GitHub's API and sent nowhere else.
"""
import argparse
import json
import os
import re
import urllib.request
from pathlib import Path

REPO = "rseufert/rseufert.github.io"
ISSUE = 211                                  # the probe's log: the one issue the voyages are comments on
LOG = f"https://github.com/{REPO}/issues/{ISSUE}"
OUT = Path(__file__).resolve().parent.parent / "data" / "voyages.json"
VOYAGE = re.compile(r"(?<![0-9a-z:])(pv1:(\d{1,8}):(\d{1,9}):(\d{1,6})):([0-9a-z]{1,7})(?![0-9a-z:])")
START, END = "<!-- board:start -->", "<!-- board:end -->"
MOST = 200                                   # voyages kept in the file
SHOWN = 25                                   # and in the issue
YEAR = 365.25
FIRST, GAP, REACH = 380, 3 * YEAR, 800      # as probe/probe.js has them: make(), and SCAN
AGENT = "rickseufert.com probe"
CONFIG = Path(__file__).resolve().parent.parent / "_config.yml"
PUBLISHED = f"https://raw.githubusercontent.com/{REPO}/sky-data/voyages.json"
SHEET = re.compile(r"https://script\.google\.com/macros/s/[A-Za-z0-9_-]{20,200}/exec")     # an Apps Script web app and nothing else
NAME = re.compile(r"[A-Za-z0-9][A-Za-z0-9 ._-]{0,11}")                                      # as tools/probe-sheet.gs has it
ROWS = 5000                                  # rows read from the sheet, which keeps no more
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


def met(days):
    """Mission time the way the probe writes it: years and days."""
    y = int(days // YEAR)
    return f"y{y} d{int(days - y * YEAR):03d}"


def voyage(text):
    """The first thing in a comment shaped like a voyage, if it is one the course allows."""
    v = VOYAGE.search(text or "")
    if not v or check_word(v.group(1)) != v.group(5):
        return None
    seed, days, scans = int(v.group(2)), int(v.group(3)), int(v.group(4))
    if days < YEAR or scans > within_reach(days):
        return None
    return {"seed": seed, "days": days, "scans": scans, "ly": round(days / 3652.5, 2), "line": v.group(0)}


def api(url, data=None, method=None):
    req = urllib.request.Request(url, data=json.dumps(data).encode() if data is not None else None, method=method,
                                 headers={"Accept": "application/vnd.github+json", "Content-Type": "application/json", "User-Agent": AGENT})
    if os.environ.get("GITHUB_TOKEN"):
        req.add_header("Authorization", "Bearer " + os.environ["GITHUB_TOKEN"])
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def comments():
    """Every comment on the log, oldest first, as {by, body, when, url, editor, hidden}; and whether who edited them is known."""
    out = []
    if os.environ.get("GITHUB_TOKEN"):
        owner, name = REPO.split("/")
        query = ("query($owner:String!,$name:String!,$number:Int!,$after:String){repository(owner:$owner,name:$name){"
                 "issue(number:$number){comments(first:100,after:$after){pageInfo{hasNextPage endCursor}"
                 "nodes{url body createdAt isMinimized author{login} editor{login}}}}}}")
        after = None
        while True:
            reply = api("https://api.github.com/graphql", {"query": query, "variables": {"owner": owner, "name": name, "number": ISSUE, "after": after}})
            if reply.get("errors"):
                raise SystemExit(f"could not read the log: {reply['errors']}")
            page = reply["data"]["repository"]["issue"]["comments"]
            for n in page["nodes"]:
                out.append({"by": (n.get("author") or {}).get("login"), "body": n.get("body") or "", "when": n["createdAt"], "url": n["url"],
                            "editor": (n.get("editor") or {}).get("login"), "hidden": bool(n.get("isMinimized"))})
            if not page["pageInfo"]["hasNextPage"]:
                return out, True
            after = page["pageInfo"]["endCursor"]
    page = 1
    while True:
        batch = api(f"https://api.github.com/repos/{REPO}/issues/{ISSUE}/comments?per_page=100&page={page}")
        for c in batch:
            out.append({"by": (c.get("user") or {}).get("login"), "body": c.get("body") or "", "when": c["created_at"], "url": c["html_url"],
                        "editor": None, "hidden": False})
        if len(batch) < 100:
            return out, False
        page += 1


def sheet_url(config=CONFIG):
    """The sheet's script, from probe_sheet in _config.yml; None if that is empty or is not an Apps Script web app."""
    try:
        found = re.search(r"""^probe_sheet:[ \t]*["']?([^"'\s#]*)""", Path(config).read_text(), re.M)
    except OSError:
        return None
    return found.group(1) if found and SHEET.fullmatch(found.group(1)) else None


def fetch(url):
    """JSON from somewhere that is not GitHub's API: no token goes with it, and no more than four megabytes are read."""
    req = urllib.request.Request(url, headers={"Accept": "application/json", "User-Agent": AGENT})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read(4 << 20).decode("utf-8"))


def sheet_rows(url, get=fetch):
    """The sheet's rows as it gives them, [{when, name, line}], unchecked; None if it did not answer with a list."""
    try:
        reply = get(url)
    except (OSError, ValueError) as e:
        print(f"the sheet did not answer: {e.__class__.__name__}")
        return None
    rows = reply.get("voyages") if isinstance(reply, dict) else None
    return rows[:ROWS] if isinstance(rows, list) else None


def kept_rows(get=fetch):
    """The sheet's voyages as the published file has them, turned back into rows, for an hour when the sheet is away."""
    try:
        was = get(PUBLISHED)
        return [{"when": v.get("when"), "name": v.get("by"), "line": v.get("line")} for v in was["voyages"] if isinstance(v, dict) and v.get("src") == "sheet"]
    except (OSError, ValueError, KeyError, TypeError, AttributeError):
        return []


def compile_board(said, rows=(), say=print):
    """The board from the comments and the sheet's rows: each traveller's longest, longest first, and the voyage that logged the most."""
    longest, every = {}, []
    for n, c in enumerate(sorted(said, key=lambda c: c["when"]), 1):                 # oldest first, so a tie stands
        by = c.get("by")
        if not by:
            continue                                                                  # an account since deleted
        if c.get("hidden"):
            say(f"comment {n}, by {by}: hidden; skipped")
            continue
        if c.get("editor") and c["editor"] != by:
            say(f"comment {n}, by {by}: last edited by {c['editor']}; skipped")
            continue
        v = voyage(c.get("body"))
        if not v:
            say(f"comment {n}, by {by}: no voyage in it")
            continue
        v.update(by=by, when=c["when"][:10], url=c["url"])
        every.append(v)
        if by in longest and longest[by]["days"] >= v["days"]:
            say(f"comment {n}: {by} has a longer voyage; skipped")
            continue
        longest[by] = v
        say(f"comment {n}: {by} {v['ly']} ly, {v['scans']} scans, void {v['seed']}")
    for n, r in enumerate(rows, 2):                                                   # row 1 of the sheet is its header
        name, line, when = (r.get("name"), r.get("line"), r.get("when")) if isinstance(r, dict) else (None, None, None)
        if not isinstance(name, str) or not NAME.fullmatch(name):
            say(f"row {n}: not a name; skipped")
            continue
        v = voyage(line) if isinstance(line, str) and VOYAGE.fullmatch(line) else None
        if not v:
            say(f"row {n}, by {name}: not a voyage; skipped")
            continue
        v.update(by=name, when=when[:10] if isinstance(when, str) and re.fullmatch(r"\d{4}-\d\d-\d\d.*", when) else "", src="sheet")
        every.append(v)
        key = "sheet:" + name.lower()                                                 # a login has no colon in it, so a name is never taken for one
        if key in longest and longest[key]["days"] >= v["days"]:
            continue
        longest[key] = v
        say(f"row {n}: {name} {v['ly']} ly, {v['scans']} scans, void {v['seed']}")
    voyages = sorted(longest.values(), key=lambda v: -v["days"])[:MOST]              # stable: of two the same length, the older first
    most = None
    for v in every:
        if v["scans"] and (most is None or v["scans"] > most["scans"]):
            most = v
    return {
        "about": f"The probe's board: the voyages logged as comments on {LOG}, and those logged under a name with no account (src: sheet, and no url), each traveller's longest, longest first, and the voyage that logged the most, read by tools/voyages.py. An honour system.",
        "log": LOG,                          # no time of writing in it, so the file changes only when the board does
        "voyages": voyages,
        "most": most,
    }


def who(v):
    """A traveller as the issue shows one: a login linked to its comment, or a name from the sheet, plain."""
    return f"[{v['by']}]({v['url']})" if v.get("url") else v["by"].replace("_", "\\_")


def standings(board):
    """The board as the issue shows it. Logins are written without an at sign, so that rewriting it tells nobody anything."""
    lines = ["## The longest voyages", ""]
    if not board["voyages"]:
        return "\n".join(lines + ["Nobody has posted a voyage yet."])
    lines += ["| | traveller | out | mission time | scans | sky |", "|---:|---|---:|---|---:|---|"]
    for n, v in enumerate(board["voyages"][:SHOWN], 1):
        lines.append(f"| {n} | {who(v)} | {v['ly']:.2f} ly | {met(v['days'])} | {v['scans']} | void {v['seed']} |")
    m = board["most"]
    if m:
        lines += ["", f"The most logged on one voyage: {m['scans']}, by {who(m)}, {m['ly']:.2f} ly out."]
    if any(not v.get("url") for v in board["voyages"][:SHOWN]):
        lines += ["", "A name with no link was logged from the probe's page, with no account."]
    more = len(board["voyages"]) - SHOWN
    if more > 0:
        lines += ["", f"And {more} more, in the file the probe reads."]
    return "\n".join(lines)


def with_board(body, text):
    """The issue's body with the part between the markers replaced; None if the markers are not both there, in order."""
    a, b = (body or "").find(START), (body or "").find(END)
    if a < 0 or b < a:
        return None
    return body[:a + len(START)] + "\n" + text + "\n" + body[b:]


def write_issue(board):
    if not os.environ.get("GITHUB_TOKEN"):
        print("no GITHUB_TOKEN: the issue was not rewritten")
        return
    url = f"https://api.github.com/repos/{REPO}/issues/{ISSUE}"
    body = api(url).get("body") or ""
    new = with_board(body, standings(board))
    if new is None:
        print(f"the markers {START} and {END} are not in the issue; it was left alone")
    elif new == body:
        print("the issue already says so")
    else:
        api(url, {"body": new}, "PATCH")
        print("rewrote the board in the issue")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", type=Path, default=OUT)
    ap.add_argument("--issue", action="store_true", help="rewrite the board in the issue too")
    args = ap.parse_args()
    said, checked = comments()
    if not checked:
        print("no GITHUB_TOKEN: who last edited each comment, and whether it is hidden, was not checked")
    rows, sheet = [], sheet_url()
    if sheet:
        rows = sheet_rows(sheet)
        if rows is None:
            rows = kept_rows()
            print(f"kept the {len(rows)} voyages the sheet gave last time")
    else:
        print("no sheet is named in _config.yml: comments only")
    board = compile_board(said, rows)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(board, indent=1, ensure_ascii=False) + "\n")
    print(f"{len(board['voyages'])} voyages from {len(said)} comments and {len(rows)} rows; wrote {args.out}")
    if args.issue:
        write_issue(board)


if __name__ == "__main__":
    main()
