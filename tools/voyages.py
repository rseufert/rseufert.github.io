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

Nothing in a comment is evaluated. What goes back into the issue is built
from numbers that passed the checks, GitHub's own logins and GitHub's own
links, and nothing else a comment said. GITHUB_TOKEN, if set, is used for
the API.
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


def compile_board(said, say=print):
    """The board from the comments: each traveller's longest, longest first, and the voyage that logged the most."""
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
    voyages = sorted(longest.values(), key=lambda v: -v["days"])[:MOST]              # stable: of two the same length, the older first
    most = None
    for v in every:
        if v["scans"] and (most is None or v["scans"] > most["scans"]):
            most = v
    return {
        "about": f"The probe's board: the voyages logged as comments on {LOG}, each traveller's longest, longest first, and the voyage that logged the most, read by tools/voyages.py. An honour system.",
        "log": LOG,                          # no time of writing in it, so the file changes only when the board does
        "voyages": voyages,
        "most": most,
    }


def standings(board):
    """The board as the issue shows it. Logins are written without an at sign, so that rewriting it tells nobody anything."""
    lines = ["## The longest voyages", ""]
    if not board["voyages"]:
        return "\n".join(lines + ["Nobody has posted a voyage yet."])
    lines += ["| | traveller | out | mission time | scans | sky |", "|---:|---|---:|---|---:|---|"]
    for n, v in enumerate(board["voyages"][:SHOWN], 1):
        lines.append(f"| {n} | [{v['by']}]({v['url']}) | {v['ly']:.2f} ly | {met(v['days'])} | {v['scans']} | void {v['seed']} |")
    m = board["most"]
    if m:
        lines += ["", f"The most logged on one voyage: {m['scans']}, by [{m['by']}]({m['url']}), {m['ly']:.2f} ly out."]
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
    board = compile_board(said)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(board, indent=1, ensure_ascii=False) + "\n")
    print(f"{len(board['voyages'])} voyages from {len(said)} comments; wrote {args.out}")
    if args.issue:
        write_issue(board)


if __name__ == "__main__":
    main()
