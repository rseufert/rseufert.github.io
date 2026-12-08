#!/usr/bin/env python3
"""Compile the probe's board from the voyages posted as issues into voyages.json.

Once a voyage (probe/probe.js) is a year out the page offers to post it,
which opens a prefilled issue on this repo titled
"voyage: N.NN ly out, S scans (void SEED)" with one line in a fenced code
block. This script reads the open issues with that title, checks each line
is a voyage and nothing else, keeps each traveller's longest, and writes
them longest first, with the voyage that logged the most. A workflow runs it
when an issue changes and commits the result to the sky-data branch, where
the page reads it (.github/workflows/voyages.yml). Closing an issue takes
its voyage off the board.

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

An issue's body can be edited after it is posted, by its author or by anyone
with write access to the repo. With a token, each issue's last editor is read
(GraphQL), and a voyage whose issue was last edited by someone other than its
author is left out. Without a token the check is skipped and the output says
so.

Nothing in an issue is evaluated; a line that is not that shape is left out.
GITHUB_TOKEN, if set, is used for the API.
"""
import argparse
import datetime
import json
import os
import re
import urllib.request
from pathlib import Path

REPO = "rseufert/rseufert.github.io"
OUT = Path(__file__).resolve().parent.parent / "data" / "voyages.json"
PREFIX = "voyage:"
VOYAGE = re.compile(r"^(pv1:(\d{1,8}):(\d{1,9}):(\d{1,6})):([0-9a-z]{1,7})$")
MOST = 200
YEAR = 365.25
FIRST, GAP, REACH = 380, 3 * YEAR, 800      # as probe/probe.js has them: make(), and SCAN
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


def voyage(body):
    """The first fenced code block, if it is one voyage line and nothing else."""
    m = re.search(r"```[^\n]*\n(.*?)\n```", body or "", re.S)
    if not m:
        return None
    line = m.group(1).strip()
    v = VOYAGE.match(line)
    if not v or check_word(v.group(1)) != v.group(5):
        return None
    seed, days, scans = int(v.group(2)), int(v.group(3)), int(v.group(4))
    if days < YEAR or scans > within_reach(days):
        return None
    return {"seed": seed, "days": days, "scans": scans, "ly": round(days / 3652.5, 2), "line": line}


def editors():
    """Who wrote and who last edited each open issue, by number; None without a token (GraphQL wants one)."""
    token = os.environ.get("GITHUB_TOKEN")
    if not token:
        return None
    owner, name = REPO.split("/")
    query = ("query($owner:String!,$name:String!,$after:String){repository(owner:$owner,name:$name){"
             "issues(states:OPEN,first:100,after:$after){pageInfo{hasNextPage endCursor}"
             "nodes{number lastEditedAt author{login} editor{login}}}}}")
    out, after = {}, None
    while True:
        req = urllib.request.Request(
            "https://api.github.com/graphql",
            data=json.dumps({"query": query, "variables": {"owner": owner, "name": name, "after": after}}).encode(),
            headers={"Authorization": "Bearer " + token, "Content-Type": "application/json", "User-Agent": "rickseufert.com probe"})
        with urllib.request.urlopen(req, timeout=60) as r:
            reply = json.load(r)
        if reply.get("errors"):
            raise SystemExit(f"could not read who edited the issues: {reply['errors']}")
        page = reply["data"]["repository"]["issues"]
        for n in page["nodes"]:
            out[n["number"]] = {"author": (n.get("author") or {}).get("login"), "editor": (n.get("editor") or {}).get("login")}
        if not page["pageInfo"]["hasNextPage"]:
            return out
        after = page["pageInfo"]["endCursor"]


def issues():
    out, page = [], 1
    while True:
        req = urllib.request.Request(
            f"https://api.github.com/repos/{REPO}/issues?state=open&per_page=100&page={page}",
            headers={"Accept": "application/vnd.github+json", "User-Agent": "rickseufert.com probe"})
        if os.environ.get("GITHUB_TOKEN"):
            req.add_header("Authorization", "Bearer " + os.environ["GITHUB_TOKEN"])
        with urllib.request.urlopen(req, timeout=60) as r:
            batch = json.load(r)
        out += [i for i in batch if "pull_request" not in i]
        if len(batch) < 100:
            return out
        page += 1


def compile_board(posted, edits=None, say=print):
    """The board from the issues titled 'voyage:': each traveller's longest, longest first, and the most scans."""
    longest, every = {}, []
    for issue in sorted(posted, key=lambda i: (i["created_at"], i["number"])):       # oldest first, so a tie stands
        e = (edits or {}).get(issue["number"])
        if e and e["editor"] and e["editor"] != e["author"]:
            say(f"#{issue['number']}: last edited by {e['editor']}, not by {e['author']} who posted it; skipped")
            continue
        v = voyage(issue.get("body"))
        if not v:
            say(f"#{issue['number']}: not a voyage; skipped")
            continue
        by = issue["user"]["login"]
        v.update(by=by, when=issue["created_at"][:10], url=issue["html_url"])
        every.append(v)
        if by in longest and longest[by]["days"] >= v["days"]:
            say(f"#{issue['number']}: {by} has a longer voyage; skipped")
            continue
        longest[by] = v
        say(f"#{issue['number']}: {by} {v['ly']} ly, {v['scans']} scans, void {v['seed']}")
    voyages = sorted(longest.values(), key=lambda v: -v["days"])[:MOST]              # stable: of two the same length, the older first
    most = None
    for v in every:
        if v["scans"] and (most is None or v["scans"] > most["scans"]):
            most = v
    return {
        "about": f"The probe's board: the open issues on {REPO} titled 'voyage:', each traveller's longest voyage, longest first, and the voyage that logged the most, read by tools/voyages.py. An honour system.",
        "updated": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "voyages": voyages,
        "most": most,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", type=Path, default=OUT)
    args = ap.parse_args()
    posted = [i for i in issues() if i["title"].lower().startswith(PREFIX)]
    edits = editors()
    if edits is None:
        print("no GITHUB_TOKEN: who last edited each issue was not checked")
    board = compile_board(posted, edits)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(board, indent=1, ensure_ascii=False) + "\n")
    print(f"{len(board['voyages'])} voyages of {len(posted)} posted; wrote {args.out}")


if __name__ == "__main__":
    main()
