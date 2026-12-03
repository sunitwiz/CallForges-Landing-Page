"""Tell IndexNow search engines (Bing, Yandex, Seznam, Naver) which callforges.com pages changed.

python3 _help/indexnow.py <before-sha> <after-sha>   pages whose own text changed between two commits, once live
python3 _help/indexnow.py --all                       every page in sitemap.xml plus llms.txt and llms-full.txt
--dry-run before either form prints the URLs and sends nothing.

A changed HTML page is sent only when its own text changed: its title, its description or the text inside its <main>,
tags stripped and whitespace collapsed, leaving out what the build adds there (breadcrumbs and contents, "More from
the blog" and "Related articles", the trial box). A menu, footer, head or template change alone sends nothing,
because every URL sent counts toward the site's crawl quota. Added and deleted pages are always sent.
"""

import json
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
from functools import lru_cache
from pathlib import Path

HOST = "callforges.com"
SITE = f"https://{HOST}"
KEY = "213dd4b49a3b908b1abc29b31e1773cd"
ENDPOINT = "https://api.indexnow.org/indexnow"
LIVE_WAIT_SECONDS = 900
LIVE_POLL_SECONDS = 20
NOT_PAGES = {"404.html"}
SECTIONS = {"help", "blog"}
LLM_FILES = {"llms.txt", "llms-full.txt"}
ZERO_SHA = "0" * 40
MAIN = re.compile(r"(?is)<main\b.*?</main>")
CODE = re.compile(r"(?is)<(script|style)\b.*?</\1>")
BUILT = re.compile(r'(?is)<nav\b.*?</nav>|<section class="related".*?</section>|<div class="stillhelp">.*?</div>')
TITLE = re.compile(r"(?is)<title>(.*?)</title>")
DESC = re.compile(r'(?is)<meta name="description" content="([^"]*)"')


@lru_cache(maxsize=None)
def sitemap_locs():
    try:
        return frozenset(re.findall(r"<loc>([^<]+)</loc>", Path("sitemap.xml").read_text(encoding="utf-8")))
    except OSError:
        return frozenset()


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
        if f"{SITE}/{p.name}" in sitemap_locs():
            return f"{SITE}/{p.name}"
        return f"{SITE}/{p.stem}"
    if p.parts[0] in SECTIONS:
        return f"{SITE}/{p.with_suffix('').as_posix()}"
    return None


def git(*args):
    return subprocess.run(["git", *args], check=True, capture_output=True, text=True).stdout


def file_at(rev, path):
    out = subprocess.run(["git", "show", f"{rev}:{path}"], capture_output=True, text=True)
    return out.stdout if out.returncode == 0 else None


def own_text(source):
    if source is None:
        return None
    main = MAIN.search(source)
    parts = [m.group(1) for m in (TITLE.search(source), DESC.search(source)) if m]
    parts.append(re.sub(r"<[^>]+>", " ", BUILT.sub(" ", CODE.sub(" ", main.group(0) if main else source))))
    return re.sub(r"\s+", " ", " ".join(parts)).strip()


def changed_pages(before, after):
    if before == ZERO_SHA or subprocess.run(["git", "cat-file", "-e", f"{before}^{{commit}}"]).returncode != 0:
        before = f"{after}~1"
    pages, same = [], 0
    for line in git("diff", "--name-status", "--no-renames", before, after).splitlines():
        status, path = line.split("\t", 1)
        url = page_url(path)
        if not url:
            continue
        if status == "M" and path.endswith(".html") and own_text(file_at(before, path)) == own_text(file_at(after, path)):
            same += 1
            continue
        pages.append((url, path, status == "D"))
    if same:
        print(f"{same} changed pages kept their own text (menu, footer or template only): not sent")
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
    dry = args[:1] == ["--dry-run"]
    args = args[1:] if dry else args
    if args == ["--all"]:
        urls = every_page()
    elif len(args) == 2:
        pages = changed_pages(*args)
        if not pages:
            print("no public page changed")
            return
        if not dry:
            wait_until_live(*pages[0])
        urls = [url for url, _, _ in pages]
    else:
        sys.exit(__doc__)
    for url in urls:
        print(url)
    if dry:
        print(f"dry run: {len(urls)} URLs, nothing sent")
        return
    send(urls)


if __name__ == "__main__":
    main(sys.argv[1:])
