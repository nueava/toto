# toto

Nueava Singapore Toto statistics + combo picker. Public-facing (github.com/nueava/toto).
Backend: FastAPI + SQLite. Frontend: React. Scraper hits Singapore Pools live.

## Rules

- Never hardcode secrets — all via environment variables / `.env`
- Never commit `.env` or any file containing API keys
- Run `python -m py_compile <file>` after any Python edit
- `draws.json` writes must be atomic — write to temp file, then rename; never partial overwrite
- Every `httpx` call must have an explicit `timeout=` and be wrapped in try/except
- Never run `git push` or `fly deploy` without first stating the artifact + target and receiving an explicit "yes" from Winston — "everything looks good" is not a yes
- Before any dispatch: state "Artifact: X / Target: Y — correct? yes to proceed"

## Brand

Public-facing brand is **Nueava** (noo·EH·fah). Never use the legal entity name in any output.
