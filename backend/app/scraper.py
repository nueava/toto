"""Singapore Pools Toto scraper — the REAL data pipeline.

Replaces the synthetic seed with actual per-draw history. Singapore Pools serves
each draw as an HTML fragment keyed by an sppl draw id; the index lists the draw
dates. This module is intentionally conservative (polite delay, clear parsing) and
must be validated against the live site before trusting output — SP changes markup.

Usage:
    python -m app.scraper --max 50        # fetch latest N draws
    python -m app.scraper --all           # full history (slow, be polite)
"""
import argparse
import json
import re
import time
from pathlib import Path

try:
    import httpx
    from bs4 import BeautifulSoup
except ImportError:  # keep import-safe even if deps not installed yet
    httpx = None
    BeautifulSoup = None

INDEX_URL = ("https://www.singaporepools.com.sg/DataFileArchive/Lottery/Output/"
             "toto_result_draw_list_en.html")
DRAW_URL = ("https://www.singaporepools.com.sg/en/product/sr/Pages/"
            "toto_results.aspx?sppl=DrawNumber%3d{draw_no}")
OUT = Path(__file__).parent.parent / "data" / "draws.json"


def fetch_index(client):
    """Return list of {draw_no} from the index. Markup varies — adjust selectors."""
    r = client.get(INDEX_URL, timeout=20)
    r.raise_for_status()
    # The index exposes draw numbers as <option value="DrawNumber=XXXX">.
    return sorted(set(int(m) for m in re.findall(r"DrawNumber[=%3d]+(\d{3,5})", r.text)))


def parse_draw(html, draw_no):
    soup = BeautifulSoup(html, "html.parser")
    # Winning numbers render as elements with class 'tds-winning-number' (verify live).
    nums = [int(t.get_text(strip=True))
            for t in soup.select(".tds-winning-number")
            if t.get_text(strip=True).isdigit()]
    add = [int(t.get_text(strip=True))
           for t in soup.select(".tds-additional-number")
           if t.get_text(strip=True).isdigit()]
    date_el = soup.select_one(".drawDate, .tds-draw-date")
    if len(nums) < 6:
        return None
    return {
        "draw_no": draw_no,
        "date": date_el.get_text(strip=True) if date_el else None,
        "main": sorted(nums[:6]),
        "additional": add[0] if add else (nums[6] if len(nums) > 6 else None),
    }


def scrape(max_draws=None, delay=1.0):
    if httpx is None:
        raise RuntimeError("pip install httpx beautifulsoup4 to run the scraper")
    with httpx.Client(headers={"User-Agent": "nueava-toto/0.1"}) as client:
        draw_nos = fetch_index(client)
        if max_draws:
            draw_nos = draw_nos[-max_draws:]
        draws = []
        for dn in draw_nos:
            try:
                r = client.get(DRAW_URL.format(draw_no=dn), timeout=20)
                d = parse_draw(r.text, dn)
                if d:
                    draws.append(d)
            except Exception as e:  # noqa: BLE001 - log and continue
                print(f"  ! draw {dn}: {e}")
            time.sleep(delay)
        return draws


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--max", type=int, default=None)
    ap.add_argument("--all", action="store_true")
    args = ap.parse_args()
    draws = scrape(max_draws=None if args.all else (args.max or 50))
    if not draws:
        print("No draws parsed — SP markup likely changed. Inspect selectors.")
        return
    OUT.write_text(json.dumps(
        {"synthetic": False, "count": len(draws), "draws": draws}, indent=2))
    print(f"Wrote {len(draws)} REAL draws to {OUT}")


if __name__ == "__main__":
    main()
