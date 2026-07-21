# Toto

Singapore Toto analysis + "pick your poison" number tool. Appetite-forward, but
never claims specific numbers are more likely to win — because they aren't. The
one real edge (prize-sharing avoidance) is built in. See [PRODUCT.md](./PRODUCT.md).

## Stack
- **backend/** — FastAPI + SQLite (SQLAlchemy). Stats engine, lens generators, saved combos.
- **frontend/** — Vite + React.
- **data/** — `draws.json` (currently a SYNTHETIC seed; replace via `scraper.py`).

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
The flagship co-occurrence view needs true per-draw history. The current seed is
synthetic (weighted to real marginal frequencies). To load real draws:

```bash
cd backend && .venv/bin/python -m app.scraper --max 200
```

`scraper.py` targets Singapore Pools markup and **must be validated against the
live site** — SP changes its HTML. Alternatively drop a real
`data/draws.json` (`{draws:[{draw_no,date,day,main:[6],additional}]}`).

## Status
- [x] Section 1 — number selector (freq/z, co-occurrence, lens tags, prize-sharing meter, save)
- [x] Lens generators (statistician / frequentist / feng shui / horoscope / contrarian)
- [x] Day cohort (Mon/Thu chi-square)
- [ ] Section 2 UI — history feed, outcome tracking, sharing
- [ ] Section 3 UI — cohort/trend dashboard, player-behavior ML model
- [ ] Real data pipeline (validate scraper against live SP)
