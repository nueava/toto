"""Generate a synthetic per-draw seed dataset for Singapore Toto (6/49 + additional).

IMPORTANT: This is SYNTHETIC placeholder data. Draws are sampled weighted by the
real historical marginal frequencies (FREQ, Oct 2014-Apr 2026) so aggregate stats
match reality, but individual combinations are NOT real draws. Co-occurrence
derived from this reflects randomness-given-marginals (which is the honest truth
about Toto co-occurrence anyway). Replace with backend/scraper.py output for
production.
"""
import json
import random
from datetime import date, timedelta
from pathlib import Path

# Real historical marginal frequencies from Singapore Pools (Oct 2014 - Apr 2026)
FREQ = {
    1: 157, 2: 150, 3: 143, 4: 147, 5: 153, 6: 144, 7: 138, 8: 153, 9: 148, 10: 152,
    11: 138, 12: 157, 13: 140, 14: 136, 15: 174, 16: 136, 17: 141, 18: 135, 19: 140, 20: 142,
    21: 138, 22: 158, 23: 142, 24: 149, 25: 132, 26: 138, 27: 140, 28: 159, 29: 131, 30: 150,
    31: 148, 32: 153, 33: 124, 34: 146, 35: 154, 36: 148, 37: 150, 38: 141, 39: 137, 40: 167,
    41: 133, 42: 126, 43: 143, 44: 152, 45: 119, 46: 158, 47: 136, 48: 150, 49: 158,
}

TOTAL = sum(FREQ.values())          # 7104
N_DRAWS = TOTAL // 6                 # ~1184
NUMBERS = list(FREQ.keys())
WEIGHTS = [FREQ[n] for n in NUMBERS]


def draw_dates(n):
    """Generate n Mon/Thu draw dates working backwards from a recent Monday."""
    dates = []
    d = date(2026, 4, 27)  # a Monday
    while len(dates) < n:
        if d.weekday() in (0, 3):  # Mon, Thu
            dates.append(d.isoformat())
        d -= timedelta(days=1)
    return list(reversed(dates))


def sample_draw(rng):
    """Sample 6 main + 1 additional, weighted by marginal frequency, no replacement."""
    pool = list(NUMBERS)
    weights = list(WEIGHTS)
    picks = []
    for _ in range(7):
        i = rng.choices(range(len(pool)), weights=weights, k=1)[0]
        picks.append(pool.pop(i))
        weights.pop(i)
    main = sorted(picks[:6])
    additional = picks[6]
    return main, additional


def main():
    rng = random.Random(42)  # deterministic seed
    dates = draw_dates(N_DRAWS)
    draws = []
    for i, dt in enumerate(dates):
        main, additional = sample_draw(rng)
        draws.append({
            "draw_no": 3000 + i,
            "date": dt,
            "day": "Mon" if date.fromisoformat(dt).weekday() == 0 else "Thu",
            "main": main,
            "additional": additional,
        })

    out_dir = Path(__file__).parent / "data"
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "draws.json").write_text(json.dumps({
        "synthetic": True,
        "note": "Synthetic seed weighted by real marginal frequencies. Replace with scraper.py output.",
        "count": len(draws),
        "draws": draws,
    }, indent=2))
    (out_dir / "freq_seed.json").write_text(json.dumps(FREQ, indent=2))
    print(f"Wrote {len(draws)} synthetic draws to {out_dir/'draws.json'}")


if __name__ == "__main__":
    main()
