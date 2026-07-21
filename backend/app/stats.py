"""Statistical engine over the draw history. Honest by construction:
frequency/co-occurrence are exposed with z-scores and lift so the UI can show
'this is noise' rather than 'this is a signal'.
"""
import json
import math
from collections import defaultdict
from functools import lru_cache
from pathlib import Path

DATA = Path(__file__).parent.parent / "data" / "draws.json"

MAIN_PER_DRAW = 6
POOL = 49
# P(two specific numbers co-occur in a 6-from-49 draw) = C(47,4)/C(49,6) = 30/2352
P_PAIR = 30 / 2352


@lru_cache(maxsize=1)
def _load():
    raw = json.loads(DATA.read_text())
    draws = raw["draws"]
    n = len(draws)

    freq = defaultdict(int)
    pair = defaultdict(int)                 # (a,b) with a<b -> count
    appear = defaultdict(list)              # number -> [ {date, day, draw_no} ]
    by_day = {"Mon": defaultdict(int), "Thu": defaultdict(int)}
    day_draw_count = {"Mon": 0, "Thu": 0}

    for d in draws:
        main = d["main"]
        by_day[d["day"]]  # touch
        day_draw_count[d["day"]] += 1
        for x in main:
            freq[x] += 1
            appear[x].append({"date": d["date"], "day": d["day"], "draw_no": d["draw_no"]})
            by_day[d["day"]][x] += 1
        for i in range(len(main)):
            for j in range(i + 1, len(main)):
                a, b = sorted((main[i], main[j]))
                pair[(a, b)] += 1

    return {
        "meta": {"synthetic": raw.get("synthetic", False), "count": n},
        "draws": draws,
        "freq": dict(freq),
        "pair": dict(pair),
        "appear": dict(appear),
        "by_day": {k: dict(v) for k, v in by_day.items()},
        "day_draw_count": day_draw_count,
        "n": n,
    }


def meta():
    s = _load()
    return {**s["meta"], "expected_freq": round(s["n"] * MAIN_PER_DRAW / POOL, 1)}


def latest_draw():
    """Most recent draw (draws are appended in chronological order)."""
    draws = _load()["draws"]
    return draws[-1] if draws else None


def match_combo(picks, draws):
    """Match a set of picks against a list of draws.
    Returns best match count, a 0..6 histogram, and how many draws were checked.
    """
    picks = set(picks)
    hist = [0] * 7
    best = 0
    for d in draws:
        m = len(picks & set(d["main"]))
        hist[m] += 1
        best = max(best, m)
    return {"best_match": best, "match_histogram": hist, "draws_checked": len(draws)}


def _z(obs, exp, var):
    return (obs - exp) / math.sqrt(var) if var > 0 else 0.0


def number_detail(n):
    """Everything Section 1 needs when a user picks a number."""
    s = _load()
    N = s["n"]
    freq = s["freq"].get(n, 0)
    exp = N * MAIN_PER_DRAW / POOL
    z = _z(freq, exp, exp)
    lift = (freq / exp - 1) * 100 if exp else 0

    # Co-occurrence partners: numbers most often drawn WITH n (real history).
    exp_pair = N * P_PAIR
    partners = []
    for m in range(1, POOL + 1):
        if m == n:
            continue
        key = (min(n, m), max(n, m))
        obs = s["pair"].get(key, 0)
        pz = _z(obs, exp_pair, N * P_PAIR * (1 - P_PAIR))
        partners.append({
            "n": m, "obs": obs,
            "lift": round((obs / exp_pair - 1) * 100, 1) if exp_pair else 0,
            "z": round(pz, 2),
        })
    partners.sort(key=lambda p: p["obs"], reverse=True)

    # Recent appearances for the hover sparkline / history.
    history = s["appear"].get(n, [])[-12:][::-1]

    return {
        "n": n,
        "freq": freq,
        "expected": round(exp, 1),
        "z": round(z, 2),
        "lift": round(lift, 1),
        "verdict": "hot" if z > 1.96 else "cold" if z < -1.96 else "average",
        "co_occurrence": partners[:8],
        "expected_pair": round(exp_pair, 1),
        "history": history,
        "popularity": popularity(n),
        "lens_tags": lens_tags(n),
    }


# ── Popularity / prize-sharing (the one real edge) ───────────────────────────
LUCKY = {8, 88, 18, 28, 38, 48}   # 8 = prosperity, very over-picked in SG/CN
UNLUCKY = {4, 14, 24, 34, 44}     # 4 = death, under-picked


def popularity(n):
    """0..100 estimate of how heavily HUMANS pick this number (not draw odds).
    High popularity => more prize-sharing if you win => lower expected payout.
    """
    score = 30
    if 1 <= n <= 31:
        score += 35          # birthday-eligible: everyone uses birthdays
    if 1 <= n <= 12:
        score += 10          # also month-eligible: doubly over-picked
    if n in LUCKY:
        score += 25
    if n in UNLUCKY:
        score -= 25
    if n == 7:
        score += 12          # western lucky
    return max(0, min(100, score))


def combo_popularity(nums):
    """Average popularity of a 6-number pick -> prize-sharing meter (0..100)."""
    if not nums:
        return 0
    return round(sum(popularity(n) for n in nums) / len(nums), 1)


# ── Lens tags (feng shui / horoscope metadata per number) ────────────────────
# Wu Xing (五行) by last digit — He Tu numerology scheme.
WU_XING = {1: "Water", 6: "Water", 2: "Fire", 7: "Fire",
           3: "Wood", 8: "Wood", 4: "Metal", 9: "Metal",
           5: "Earth", 0: "Earth"}


def lens_tags(n):
    return {
        "wu_xing": WU_XING[n % 10],
        "birthday_eligible": 1 <= n <= 31,
        "lucky8": n in LUCKY,
        "unlucky4": n in UNLUCKY,
    }


# ── Cohort: Tue/Thu (actually Mon/Thu) split — testable, honest ───────────────
def day_cohort():
    s = _load()
    out = {}
    for day in ("Mon", "Thu"):
        counts = s["by_day"][day]
        nd = s["day_draw_count"][day]
        exp = nd * MAIN_PER_DRAW / POOL
        chi2 = sum((counts.get(k, 0) - exp) ** 2 / exp for k in range(1, POOL + 1)) if exp else 0
        top = sorted(((k, counts.get(k, 0)) for k in range(1, POOL + 1)),
                     key=lambda x: x[1], reverse=True)[:6]
        out[day] = {
            "draws": nd,
            "expected_freq": round(exp, 1),
            "chi2": round(chi2, 2),
            "critical_0_05": 65.17,
            "significant": chi2 > 65.17,
            "top6": [k for k, _ in top],
        }
    return out
