#!/usr/bin/env python3
"""Check that GitHub Pages serves every page of this repo in full.

On 2026-12-13 a Pages publish reported success but served 115 files empty: the sitemap, llms.txt, product pages,
posts and help articles. Google crawled the blank pages. This script fetches every file the site serves and compares
its size with the repo's copy. It exits 1 when any file is missing, empty or a different size.

Usage: python3 _help/tools/check_live.py [base-url]
"""
import subprocess
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'https://sunitwiz.github.io/CallForges-Landing-Page').rstrip('/')
SERVED = ('.html', '.xml', '.txt', '.css', '.js', '.json', '.webmanifest', '.svg')
SKIP_DIRS = ('blog-instructions/', 'node_modules/')


def served_files():
    names = subprocess.run(['git', 'ls-files'], capture_output=True, text=True, check=True).stdout.split('\n')
    return [n for n in names if n.endswith(SERVED) and not n.startswith(('_', '.')) and not n.startswith(SKIP_DIRS)
            and '/_' not in n and '/.' not in n]


def served_size(name, stamp):
    try:
        with urllib.request.urlopen(f'{BASE}/{name}?check={stamp}', timeout=30) as resp:
            return len(resp.read())
    except Exception as err:
        return f'error {err}'


def mismatches(names, stamp):
    with ThreadPoolExecutor(16) as pool:
        sizes = list(pool.map(lambda n: served_size(n, stamp), names))
    out = []
    for name, size in zip(names, sizes):
        with open(name, 'rb') as f:
            local = len(f.read())
        if size != local:
            out.append((name, size, local))
    return out


def main():
    names = served_files()
    bad = mismatches(names, int(time.time()))
    if bad:
        time.sleep(90)
        bad = mismatches([b[0] for b in bad], int(time.time()))
    for name, size, local in bad:
        print(f'{name}: served {size}, repo has {local} bytes')
    print(f'{len(names)} files checked, {len(bad)} wrong')
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
