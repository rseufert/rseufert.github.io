"""What the board tools share: where the site's log is, and how to read a page of it.

The site's log is a Google Sheet that only its owner can open, behind a
script of its own (tools/sheet.gs), with a page for each game. The games post
to the script; the tools (voyages.py, cards.py, ghosts.py, guestbook.py,
tanks.py) ask it for a page's rows and check every one again before anything
goes on a board. The script's address is `sheet:` in _config.yml.

Nothing in a row is evaluated. No token goes with the request, and no more
than sixteen megabytes are read.
"""
import json
import re
import urllib.parse
import urllib.request
from pathlib import Path

CONFIG = Path(__file__).resolve().parent.parent / "_config.yml"
SHEET = re.compile(r"https://script\.google\.com/macros/s/[A-Za-z0-9_-]{20,200}/exec")     # an Apps Script web app and nothing else
NAME = re.compile(r"[A-Za-z0-9][A-Za-z0-9 ._-]{0,11}")                                      # a name on a board, as tools/sheet.gs has it
AGENT = "rickseufert.com boards"
ROWS = 5000                                  # the most rows read from a page; the script keeps no more


def sheet_url(config=CONFIG):
    """The script's address, from sheet in _config.yml; None if that is empty or is not an Apps Script web app."""
    try:
        found = re.search(r"""^sheet:[ \t]*["']?([^"'\s#]*)""", Path(config).read_text(), re.M)
    except OSError:
        return None
    return found.group(1) if found and SHEET.fullmatch(found.group(1)) else None


def fetch(url):
    req = urllib.request.Request(url, headers={"Accept": "application/json", "User-Agent": AGENT})
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.loads(r.read(16 << 20).decode("utf-8"))


def rows(tab, get=fetch, url=None):
    """A page's rows as the script gives them, a list of {column: text}, unchecked and oldest first.

    An empty list if no sheet is named; None if one is named and did not answer with rows, in which
    case the caller leaves its board as it was.
    """
    url = url or sheet_url()
    if not url:
        print("no sheet is named in _config.yml: nothing to read")
        return []
    try:
        reply = get(url + "?tab=" + urllib.parse.quote(tab))
    except (OSError, ValueError) as e:
        print(f"the sheet did not answer: {e.__class__.__name__}")
        return None
    got = reply.get("rows") if isinstance(reply, dict) and reply.get("tab") == tab else None
    if not isinstance(got, list):
        print(f"the sheet did not give the {tab} page")
        return None
    return [r for r in got[:ROWS] if isinstance(r, dict) and all(isinstance(v, str) for v in r.values())]


def name(row):
    """The name a row was posted under, if it is one a board will show: one to twelve plain characters."""
    n = row.get("name")
    return n if isinstance(n, str) and NAME.fullmatch(n) else None


def when(row):
    """When a row was written, as the script wrote it, or nothing if that is not a time."""
    w = row.get("when") or ""
    return w if re.fullmatch(r"\d{4}-\d\d-\d\dT[0-9:.]+Z?", w) else ""


def day(row):
    """The day a row was written, YYYY-MM-DD, or nothing."""
    return when(row)[:10]


def write(out, book, what):
    """Write a board, with no time of writing in it, so the file changes only when the board does."""
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(book, indent=1, ensure_ascii=False) + "\n")
    print(f"{what}; wrote {out}")
