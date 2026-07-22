"""Lens generators — each produces a 6-number pick from a labeled 'worldview'.

Every lens is transparently equal in WIN odds. They differ only in flavor and,
for prize_sharing, in expected PAYOUT (via avoiding over-picked numbers).
No lens claims higher odds of winning.
"""
import random

from . import stats

POOL = list(range(1, 50))

# Western zodiac traditional lucky numbers (entertainment).
ZODIAC = {
    "aries": [1, 9, 17], "taurus": [6, 15, 24], "gemini": [5, 14, 23],
    "cancer": [2, 11, 20], "leo": [1, 10, 19], "virgo": [5, 14, 32],
    "libra": [6, 15, 33], "scorpio": [8, 11, 18], "sagittarius": [3, 12, 21],
    "capricorn": [4, 8, 22], "aquarius": [4, 13, 22], "pisces": [3, 7, 16],
}

WU_XING_NUMBERS = {
    el: [n for n in POOL if stats.WU_XING[n % 10] == el]
    for el in ("Water", "Fire", "Wood", "Metal", "Earth")
}

# Chinese year element from the year's heavenly stem (last digit of the year).
YEAR_ELEMENT = {0: "Metal", 1: "Metal", 2: "Water", 3: "Water", 4: "Wood",
                5: "Wood", 6: "Fire", 7: "Fire", 8: "Earth", 9: "Earth"}
ELEMENT_EMOJI = {"Metal": "⚙️", "Water": "💧", "Wood": "🌳", "Fire": "🔥", "Earth": "⛰️"}

# Western zodiac cut-off dates (month*100+day upper bound -> sign).
_ZODIAC_CUTOFFS = [
    (120, "capricorn"), (219, "aquarius"), (320, "pisces"), (420, "aries"),
    (521, "taurus"), (621, "gemini"), (722, "cancer"), (823, "leo"),
    (923, "virgo"), (1023, "libra"), (1122, "scorpio"), (1222, "sagittarius"),
    (1231, "capricorn"),
]
ZODIAC_EMOJI = {"aries": "♈", "taurus": "♉", "gemini": "♊", "cancer": "♋",
                "leo": "♌", "virgo": "♍", "libra": "♎", "scorpio": "♏",
                "sagittarius": "♐", "capricorn": "♑", "aquarius": "♒", "pisces": "♓"}


def element_from_year(year):
    return YEAR_ELEMENT[year % 10]


def sign_from_date(month, day):
    md = month * 100 + day
    for cutoff, sign in _ZODIAC_CUTOFFS:
        if md <= cutoff:
            return sign
    return "capricorn"


def _fill(picks, rng, prefer=None):
    """Complete to 6 unique numbers, optionally drawing extras from `prefer`."""
    picks = list(dict.fromkeys(p for p in picks if 1 <= p <= 49))[:6]
    prefer = [p for p in (prefer or POOL) if p not in picks]
    rng.shuffle(prefer)
    for p in prefer:
        if len(picks) >= 6:
            break
        picks.append(p)
    while len(picks) < 6:
        c = rng.randint(1, 49)
        if c not in picks:
            picks.append(c)
    return sorted(picks[:6])


def statistician(rng):
    """Honest default: uniform quick-pick, biased >31 to trim prize-sharing."""
    high = [n for n in POOL if n > 31]
    return _fill([], rng, prefer=high + POOL)


def frequentist(rng):
    """Hot numbers by historical frequency. Real data, zero edge (labeled)."""
    s = stats._load()
    hot = sorted(s["freq"], key=lambda k: s["freq"][k], reverse=True)[:6]
    return sorted(hot)


def feng_shui(rng, element="Water"):
    """Numbers matching a favorable Wu Xing element."""
    return _fill([], rng, prefer=WU_XING_NUMBERS.get(element, POOL))


def horoscope(rng, sign="aries"):
    lucky = ZODIAC.get(sign.lower(), [])
    return _fill(lucky, rng)


def prize_sharing(rng):
    """The defensible one: minimize human popularity -> maximize expected payout."""
    ranked = sorted(POOL, key=lambda n: (stats.popularity(n), rng.random()))
    return sorted(ranked[:6])


GENERATORS = {
    "statistician": statistician,
    "frequentist": frequentist,
    "feng_shui": feng_shui,
    "horoscope": horoscope,
    "prize_sharing": prize_sharing,
}

LENS_META = {
    "statistician": {"emoji": "🎓", "name": "The Statistician",
                     "tagline": "It's all noise. Here's the proof.", "edge": "truth"},
    "frequentist": {"emoji": "🔥", "name": "The Frequentist",
                    "tagline": "Chase the hot numbers. (Zero edge.)", "edge": "none"},
    "feng_shui": {"emoji": "☯️", "name": "Feng Shui 五行",
                  "tagline": "Balance your elements.", "edge": "vibe"},
    "horoscope": {"emoji": "♌", "name": "The Horoscope",
                  "tagline": "Written in the stars.", "edge": "vibe"},
    "prize_sharing": {"emoji": "💰", "name": "The Contrarian",
                      "tagline": "Same odds, fewer people to split with.", "edge": "real"},
}


def generate(lens, rng=None, **kwargs):
    rng = rng or random.Random()
    fn = GENERATORS[lens]
    try:
        nums = fn(rng, **kwargs)
    except TypeError:
        nums = fn(rng)
    return {
        "lens": lens,
        "numbers": nums,
        "prize_sharing_score": stats.combo_popularity(nums),
        "meta": LENS_META[lens],
    }
