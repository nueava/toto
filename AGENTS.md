# AGENTS.md — Reviewer Entry Point (toto)

This file is read by Codex. Your role is **reviewer only** — not implementer.
Claude implements changes guided by CLAUDE.md. You review the complete PR diff.

Shared invariants, severity definitions, and the escalation table: `~/my-agent/QUALITY.md`.
Rules in this file are additive — they extend QUALITY.md for toto specifically.

This is a Nueava public-facing app (Singapore Toto statistics + combo picker).
Backend: FastAPI + SQLite. Frontend: React. Scraper hits Singapore Pools live.

---

## When you are triggered

- After any commit to backend/ or frontend/
- Via `bash review.sh` locally (no PR workflow yet — uses `--base main`)

---

## Review guidelines

### Output format

```
FILE: <path>
PASS | FLAG
  [if FLAG]
  RULE: <rule name>
  LINE: <line number or range>
  ISSUE: <one sentence — what is wrong>
  SEVERITY: critical | major | minor
```

Final line:
```
VERDICT: APPROVE | REQUEST_CHANGES
```

`REQUEST_CHANGES` if any critical or major finding. `APPROVE` with findings listed if minor only.

---

## Rules

### SCRAPE — Scraper safety `[major]`
- Every `httpx.get()` / `client.get()` must have an explicit `timeout=` set
- A delay between requests must be present when scraping multiple draws in a loop — never fire without pause
- If Singapore Pools returns an unexpected response, the scraper must log and skip — never write partial data to `draws.json`
- `draws.json` must only be written after all draws are successfully parsed — no partial overwrites mid-run

### CORS — CORS policy `[major]`
- `allow_origins=["*"]` is currently accepted for local dev — flag if this appears in any deployment config or fly.toml intended for production
- Any new route that handles user-submitted data must not rely on CORS as a security boundary

### ERR — Error handling `[major]`
- No bare `except:` — always `except Exception as e` minimum with error logged
- Every `httpx` call must be wrapped in try/except — network errors must not crash the process
- `draws.json` read failures in `stats.py` must surface a clear error, not a silent `lru_cache` miss

### DATA — draws.json integrity `[major]`
- `draws.json` is the single source of truth for the stats engine — any write to it must be atomic (write to temp file, then rename)
- New scripts that modify `draws.json` must not truncate or overwrite existing draws without an explicit `--overwrite` flag

### CRED — Credential safety `[critical]`
- No API keys, tokens, or secrets as string literals — all via `os.getenv()`
- `.env` must not appear in the diff
- Singapore Pools URLs are public — no auth token needed; flag if anyone adds one inline

---

## Key files to focus on

- `backend/app/scraper.py` — httpx calls, timeout, rate limiting, draws.json write
- `backend/app/main.py` — FastAPI routes, CORS config, error handling
- `backend/app/stats.py` — draws.json read, lru_cache, data integrity
- `backend/app/db.py` — SQLite schema, no PII expected

---

## What NOT to flag

- Code style, formatting, naming conventions
- Missing docstrings or comments
- Frontend JSX/CSS/layout changes with no backend impact
- Lens flavor text or number labeling changes
- Anything marked `# approved` in a comment
