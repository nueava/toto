"""Singapore Pools Toto scraper — the REAL data pipeline.

Replaces the synthetic seed with actual per-draw history. Validated against the
live site 2026-07: the index lists each draw as
    <option queryString='sppl=<base64 DrawNumber=NNNN>' value='NNNN'>Day, DD Mon YYYY</option>
and each draw's results page exposes the numbers as
    <th class='drawDate'>Mon, 20 Jul 2026</th>
    <td class='win1'>1</td> ... <td class='win6'>43</td>
    <td class='additional'>44</td>

SP can change markup at any time — if parsing yields nothing, re-inspect the page.

Usage:
    python -m app.scraper                 # scrape all draws in the index
    python -m app.scraper --max 50        # latest N draws
"""
import argparse
import json
import re
import time
from datetime import datetime
from pathlib import Path

import httpx

INDEX_URL = ("https://www.singaporepools.com.sg/DataFileArchive/Lottery/Output/"
             "toto_result_draw_list_en.html")
DRAW_URL = "https://www.singaporepools.com.sg/en/product/sr/Pages/toto_results.aspx?sppl={sppl}"
OUT = Path(__file__).parent.parent / "data" / "draws.json"
UA = {"User-Agent": "Mozilla/5.0 (nueava-toto data pipeline)"}

OPTION_RE = re.compile(r"queryString='sppl=([^']+)'\s+value='(\d+)'[^>]*>([^<]+)</option>")
DATE_RE = re.compile(r"class='drawDate'>([^<]+)<")
WIN_RE = [re.compile(rf"class='win{i}'>\s*(\d{{1,2}})") for i in range(1, 7)]
ADD_RE = re.compile(r"class='additional'>\s*(\d{1,2})")


def fetch_index(client):
    r = client.get(INDEX_URL, timeout=30)
    r.raise_for_status()
    out = []
    for sppl, no, date_txt in OPTION_RE.findall(r.text):
        out.append({"sppl": sppl, "draw_no": int(no), "date_txt": date_txt.strip()})
    return out


def parse_draw(html):
    mains = []
    for rx in WIN_RE:
        m = rx.search(html)
        if not m:
            return None
        mains.append(int(m.group(1)))
    add = ADD_RE.search(html)
    if len(mains) != 6 or not add:
        return None
    return sorted(mains), int(add.group(1))


def to_iso(date_txt):
    # "Mon, 20 Jul 2026" -> ("2026-07-20", "Mon"/"Thu"/...)
    d = datetime.strptime(date_txt, "%a, %d %b %Y")
    return d.strftime("%Y-%m-%d"), d.strftime("%a")


def scrape(max_draws=None, delay=0.3):
    with httpx.Client(headers=UA, follow_redirects=True) as client:
        index = fetch_index(client)
        index.sort(key=lambda x: x["draw_no"])           # oldest first
        if max_draws:
            index = index[-max_draws:]
        draws, failed = [], 0
        for i, it in enumerate(index):
            try:
                r = client.get(DRAW_URL.format(sppl=it["sppl"]), timeout=30)
                parsed = parse_draw(r.text)
                if not parsed:
                    failed += 1
                    continue
                main, additional = parsed
                iso, day = to_iso(it["date_txt"])
                draws.append({"draw_no": it["draw_no"], "date": iso, "day": day,
                              "main": main, "additional": additional})
            except Exception as e:  # noqa: BLE001
                failed += 1
                print(f"  ! draw {it['draw_no']}: {e}")
            if (i + 1) % 25 == 0:
                print(f"  ...{i + 1}/{len(index)}")
            time.sleep(delay)
        return draws, failed


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--max", type=int, default=None)
    ap.add_argument("--delay", type=float, default=0.3)
    args = ap.parse_args()
    draws, failed = scrape(max_draws=args.max, delay=args.delay)
    if not draws:
        print("No draws parsed — SP markup likely changed. Re-inspect the results page.")
        return
    OUT.write_text(json.dumps(
        {"synthetic": False, "source": "singaporepools.com.sg",
         "scraped_at": datetime.now().strftime("%Y-%m-%d"),
         "count": len(draws), "draws": draws}, indent=2))
    print(f"Wrote {len(draws)} REAL draws to {OUT} ({failed} failed)")


if __name__ == "__main__":
    main()
