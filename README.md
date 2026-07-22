# Toto

Singapore Toto analysis + "pick your poison" number tool. Appetite-forward, but
never claims specific numbers are more likely to win — because they aren't. The
one real edge (prize-sharing avoidance) is built in. See [PRODUCT.md](./PRODUCT.md).

## Stack
- **backend/** — FastAPI + SQLite (SQLAlchemy). Stats engine, lens generators, saved combos.
- **frontend/** — Vite + React.
- **data/** — `draws.json` — **real** draws scraped from Singapore Pools (313 draws,
  Jul 2023–present). Refresh with `scraper.py`. `gen_seed.py` still produces a synthetic
  fallback if needed.

## Run

```bash
# backend
cd backend
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python gen_seed.py                      # (re)build synthetic seed
.venv/bin/uvicorn app.main:app --port 8010

# frontend (new terminal)
cd frontend
npm install
npm run dev                                        # http://localhost:5173
```

Frontend proxies `/api` → `localhost:8010`.

## Real data
`data/draws.json` holds real draws scraped from Singapore Pools. To refresh (e.g.
after new Mon/Thu draws):

```bash
cd backend && .venv/bin/python -m app.scraper            # all draws in the SP index
cd backend && .venv/bin/python -m app.scraper --max 50   # latest 50 only
```

The scraper parses the SP results page (`class='win1'..'win6'`, `class='additional'`,
`class='drawDate'`), validated live 2026-07. If a refresh returns 0 draws, SP changed
its markup — re-inspect the results page. A weekly cron here keeps the site current.

## Status
- [x] Section 1 — number selector (freq/z, co-occurrence, lens tags, prize-sharing meter, save)
- [x] Lens generators (statistician / frequentist / feng shui / horoscope / contrarian)
- [x] Day cohort (Mon/Thu chi-square)
- [x] Section 2 UI — history feed, deep-link combo pages, forward-ready outcomes
- [x] Real data pipeline — 313 real draws from Singapore Pools via `scraper.py`
- [x] Section 3 UI — signal verdict, residual plot, Mon/Thu cohort, crowd model
- [ ] Deploy (Fly.io) + weekly cron to auto-refresh draws after each Mon/Thu draw
- [ ] Grow the crowd model from real community picks as the feed fills
