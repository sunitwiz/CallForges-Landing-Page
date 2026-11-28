"""Tell IndexNow search engines (Bing, Yandex, Seznam, Naver) which callforges.com pages changed.

python3 _help/indexnow.py <before-sha> <after-sha>   pages changed between two commits, once they are live
python3 _help/indexnow.py --all                       every page in sitemap.xml plus llms.txt and llms-full.txt
"""

import json
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

HOST = "callforges.com"
SITE = f"https://{HOST}"
KEY = "213dd4b49a3b908b1abc29b31e1773cd"
ENDPOINT = "https://api.indexnow.org/indexnow"
LIVE_WAIT_SECONDS = 900
LIVE_POLL_SECONDS = 20
NOT_PAGES = {"404.html"}
SECTION_INDEXES = {"help.html", "blog.html"}
SECTIONS = {"help", "blog"}
LLM_FILES = {"llms.txt", "llms-full.txt"}
ZERO_SHA = "0" * 40


def page_url(path):
    p = Path(path)
    if len(p.parts) == 1 and p.name in LLM_FILES:
        return f"{SITE}/{p.name}"
    if p.suffix != ".html":
        return None
    if len(p.parts) == 1:
        if p.name in NOT_PAGES:
            return None
        if p.name == "index.html":
            return f"{SITE}/"
        if p.name in SECTION_INDEXES:
            return f"{SITE}/{p.stem}"
        return f"{SITE}/{p.name}"
    if p.parts[0] in SECTIONS:
        return f"{SITE}/{p.with_suffix('').as_posix()}"
    return None


def git(*args):
    return subprocess.run(["git", *args], check=True, capture_output=True, text=True).stdout


def changed_pages(before, after):
    if before == ZERO_SHA or subprocess.run(["git", "cat-file", "-e", f"{before}^{{commit}}"]).returncode != 0:
        before = f"{after}~1"
    pages = []
    for line in git("diff", "--name-status", "--no-renames", before, after).splitlines():
        status, path = line.split("\t", 1)
        url = page_url(path)
        if url:
            pages.append((url, path, status == "D"))
    return pages


def live_matches(url, path, deleted):
    try:
        with urllib.request.urlopen(url, timeout=30) as resp:
            return not deleted and resp.read() == Path(path).read_bytes()
    except urllib.error.HTTPError as err:
        return deleted and err.code == 404
    except urllib.error.URLError:
        return False


def wait_until_live(url, path, deleted):
    deadline = time.monotonic() + LIVE_WAIT_SECONDS
    while time.monotonic() < deadline:
        if live_matches(url, path, deleted):
            print(f"live: {url}")
            return
        time.sleep(LIVE_POLL_SECONDS)
    print(f"warning: {url} still not the pushed version after {LIVE_WAIT_SECONDS}s, sending anyway")


def every_page():
    sitemap = Path("sitemap.xml").read_text(encoding="utf-8")
    return re.findall(r"<loc>([^<]+)</loc>", sitemap) + [f"{SITE}/{name}" for name in sorted(LLM_FILES)]


def send(urls):
    body = json.dumps({
        "host": HOST,
        "key": KEY,
        "keyLocation": f"{SITE}/{KEY}.txt",
        "urlList": urls,
    }).encode("utf-8")
    req = urllib.request.Request(ENDPOINT, data=body, headers={"Content-Type": "application/json; charset=utf-8"})
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            print(f"IndexNow answered {resp.status} for {len(urls)} URLs")
    except urllib.error.HTTPError as err:
        sys.exit(f"IndexNow refused the {len(urls)} URLs: {err.code} {err.read().decode('utf-8', 'replace')}")


def main(args):
    if args == ["--all"]:
        urls = every_page()
    elif len(args) == 2:
        pages = changed_pages(*args)
        if not pages:
            print("no public page changed")
            return
        wait_until_live(*pages[0])
        urls = [url for url, _, _ in pages]
    else:
        sys.exit(__doc__)
    for url in urls:
        print(url)
    send(urls)


if __name__ == "__main__":
    main(sys.argv[1:])
