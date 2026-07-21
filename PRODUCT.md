# Toto — Product Design

## Thesis

You cannot predict a random draw. You **can** predict human picking behavior.
That single distinction resolves the tension between statistical honesty and
"gambler appetite" features.

- **The draw is i.i.d.** — no model beats quick-pick at *winning*.
- **Human number choice is highly non-random** — birthdays (1–31), lucky 8s,
  visual patterns, re-used past winning combos. This is learnable.
- **The edge:** predict what everyone else picks → avoid it → when you win, you
  split the jackpot with fewer people. Same win-odds, higher expected payout.
  This is the only mathematically defensible edge in the entire lottery space,
  and it's a real ML problem.

## The Lens System

Instead of ONE model that outputs 7 numbers (boring or dishonest), offer
**lenses** — labeled worldviews, each transparently equal in win-odds:

| Lens | Mechanic | Honesty framing |
|---|---|---|
| The Statistician | Quick-pick optimal; pick >31 to reduce sharing | The truth / trust anchor |
| Frequentist | Hot/cold, co-occurrence | Real data, zero edge (labeled) |
| Feng Shui (五行) | Numbers→Wu Xing elements, Kua/zodiac year | Cultural entertainment |
| Western Horoscope | Star sign → lucky numbers | Entertainment |
| Prize-Sharing Optimizer | ML-predicted unpopular combos → higher payout | Genuinely defensible |
| Tue/Thu Cohort | Real chi-square split by draw day | Testable, show real result |

**The punchline (viral + brand-safe):** let users pick their superstition, then
show transparently that all lenses are identical at *winning*. "Which kind of
Toto player are you?" is shareable. Honesty is the hook, not a buried disclaimer.

## Sections

### 1. Number Selector (conditional picker)
Pick a number (e.g. 13) →
- Real frequency + standardized residual (z-score) — "average, nothing special"
- Co-occurrence: numbers historically drawn most alongside 13 (real history, not prediction)
- Lens tags: Wu Xing element, zodiac, **birthday-popularity flag** (prize-sharing)
- Hover → sparkline of when 13 appeared
- Guided completion of remaining picks with a live **prize-sharing / popularity meter**

### 2. History / Track / Share
- Save a combo tagged with the lens that generated it
- Track it across future draws (matched numbers, payout if any)
- Public outcome feed: "Combo X (Feng Shui) matched 3 numbers"
- Self-generating dataset that proves, over time, all lenses converge to noise

### 3. Trend / Cohort / "ML"
- Player-behavior model (predict popular combos → prize-sharing optimizer)
- Tue/Thu cohort: real chi-square by draw weekday (show the honest result)
- Lens generators = the "machine learning feel," kept honest

## Hard requirement

The conditional picker and cohort analysis need **full per-draw history**
(every draw's 6 + additional numbers), not just aggregate frequencies.
Singapore Pools' public index gives dates only; numbers require scraping
individual draw pages, or importing an existing dataset.
