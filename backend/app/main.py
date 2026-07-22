"""Toto FastAPI backend.

Sections:
  1. Number selector      -> /api/number/{n}, /api/combo/score
  2. History / track / share -> /api/combos (GET, POST), /api/combos/{id}/outcome
  3. Trend / cohort / lenses -> /api/cohort/day, /api/lens/{lens}
"""
import os
import random
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from . import stats, lenses
from .db import SessionLocal, SavedCombo, init_db

app = FastAPI(title="Toto")
app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"],
)


@app.on_event("startup")
def _startup():
    init_db()


@app.get("/api/meta")
def get_meta():
    return stats.meta()


# ── Section 1 ────────────────────────────────────────────────────────────────
@app.get("/api/number/{n}")
def get_number(n: int):
    if not 1 <= n <= 49:
        raise HTTPException(400, "number must be 1..49")
    return stats.number_detail(n)


class ComboIn(BaseModel):
    numbers: list[int] = Field(min_length=1, max_length=6)


@app.post("/api/combo/score")
def score_combo(body: ComboIn):
    nums = sorted(set(body.numbers))
    if any(not 1 <= n <= 49 for n in nums):
        raise HTTPException(400, "numbers must be 1..49")
    return {
        "numbers": nums,
        "prize_sharing_score": stats.combo_popularity(nums),
        "complete": len(nums) == 6,
    }


# ── Section 3: lenses + cohort ───────────────────────────────────────────────
@app.get("/api/lens")
def list_lenses():
    return lenses.LENS_META


@app.get("/api/lens/{lens}")
def gen_lens(lens: str, element: str = "Water", sign: str = "aries",
             birth: str | None = None, seed: int | None = None):
    if lens not in lenses.GENERATORS:
        raise HTTPException(404, "unknown lens")
    rng = random.Random(seed)
    derived = None
    if birth:
        try:
            y, m, d = (int(x) for x in birth.split("-"))
            element = lenses.element_from_year(y)
            sign = lenses.sign_from_date(m, d)
            derived = {
                "birth": birth,
                "element": element, "element_emoji": lenses.ELEMENT_EMOJI[element],
                "sign": sign, "sign_emoji": lenses.ZODIAC_EMOJI[sign],
                "label": (f"{lenses.ELEMENT_EMOJI[element]} You're a {element} year — your element's numbers"
                          if lens == "feng_shui"
                          else f"{lenses.ZODIAC_EMOJI[sign]} {sign.title()} — your star-sign numbers"),
            }
        except (ValueError, KeyError):
            derived = None
    kwargs = {}
    if lens == "feng_shui":
        kwargs["element"] = element
    if lens == "horoscope":
        kwargs["sign"] = sign
    r = lenses.generate(lens, rng=rng, **kwargs)
    r["derived"] = derived
    return r


@app.get("/api/cohort/day")
def cohort_day():
    return stats.day_cohort()


@app.get("/api/draws/latest")
def latest_draw():
    d = stats.latest_draw()
    if not d:
        raise HTTPException(404, "no draws")
    return d


# ── Section 3: trends / cohort / crowd model ─────────────────────────────────
@app.get("/api/stats/overview")
def stats_overview():
    return stats.overview()


@app.get("/api/stats/crowd")
def stats_crowd():
    """Heuristic crowd model + a 'learned' layer from the community's saved combos:
    how often each number actually gets picked here vs uniform expectation.
    """
    model = stats.crowd_model()
    with SessionLocal() as s:
        rows = s.query(SavedCombo).all()
    counts = {n: 0 for n in range(1, 50)}
    total_combos = len(rows)
    for r in rows:
        for x in r.numbers.split(","):
            if x:
                counts[int(x)] += 1
    # expected per number if picks were uniform: total_combos * 6 / 49
    exp = total_combos * 6 / 49 if total_combos else 0
    learned = sorted(
        ({"n": n, "picks": counts[n],
          "lift_pct": round((counts[n] / exp - 1) * 100, 1) if exp else 0}
         for n in range(1, 50)),
        key=lambda r: r["picks"], reverse=True)
    return {**model, "learned": {
        "combos_observed": total_combos,
        "expected_per_number": round(exp, 2),
        "note": ("Learned from the community's own picks — sharpens as more combos are saved."
                 if total_combos else "No community picks yet — save combos to train this."),
        "top_picked": learned[:8],
    }}


# ── Section 2: save / list / track ───────────────────────────────────────────
class SaveIn(BaseModel):
    numbers: list[int] = Field(min_length=6, max_length=6)
    lens: str = "statistician"
    handle: str = "anon"
    note: str = ""


@app.post("/api/combos")
def save_combo(body: SaveIn):
    nums = sorted(set(body.numbers))
    if len(nums) != 6 or any(not 1 <= n <= 49 for n in nums):
        raise HTTPException(400, "need 6 unique numbers 1..49")
    row = SavedCombo(
        handle=body.handle[:40] or "anon",
        numbers=",".join(map(str, nums)),
        lens=body.lens,
        note=body.note[:280],
        prize_sharing_score=stats.combo_popularity(nums),
    )
    with SessionLocal() as s:
        s.add(row)
        s.commit()
        s.refresh(row)
        return row.as_dict()


@app.get("/api/combos")
def list_combos(limit: int = 50, handle: str | None = None):
    with SessionLocal() as s:
        q = s.query(SavedCombo)
        if handle:
            q = q.filter(SavedCombo.handle == handle)
        rows = (q.order_by(SavedCombo.created_at.desc())
                .limit(min(limit, 200)).all())
        return [r.as_dict() for r in rows]


@app.get("/api/combos/{combo_id}")
def get_combo(combo_id: int):
    with SessionLocal() as s:
        row = s.get(SavedCombo, combo_id)
        if not row:
            raise HTTPException(404, "not found")
        return row.as_dict()


@app.get("/api/combos/{combo_id}/outcome")
def combo_outcome(combo_id: int):
    """Two views of 'did it work':
      - backtest: match against ALL historical draws (works today)
      - forward:  match against draws that happened AFTER the combo was saved.
                  Empty with the synthetic seed -> 'pending' until real draws land.
    """
    with SessionLocal() as s:
        row = s.get(SavedCombo, combo_id)
        if not row:
            raise HTTPException(404, "not found")
        picks = [int(x) for x in row.numbers.split(",")]
        created = row.created_at.isoformat()

    all_draws = stats._load()["draws"]
    backtest = stats.match_combo(picks, all_draws)

    future = [d for d in all_draws if d["date"] > created[:10]]
    if future:
        fwd = stats.match_combo(picks, future)
        forward = {"status": "tracked", **fwd,
                   "draws": [{"date": d["date"], "matched": len(set(picks) & set(d["main"]))}
                             for d in future[:10]]}
    else:
        forward = {"status": "pending", "message": "Locked in — we'll check it against the next draw.",
                   "draws": [], "best_match": None, "draws_checked": 0}

    return {"id": combo_id, "numbers": picks, "created_at": created,
            "backtest": backtest, "forward": forward}


# ── Serve the built frontend (production) ────────────────────────────────────
# Registered LAST so it never shadows the /api routes above.
DIST = Path(os.environ.get("TOTO_DIST", Path(__file__).parent.parent.parent / "frontend" / "dist"))
if (DIST / "index.html").exists():
    app.mount("/assets", StaticFiles(directory=DIST / "assets"), name="assets")

    @app.get("/{full_path:path}")
    def spa(full_path: str):
        # Any non-API path returns index.html so client-side routes (/c/2, /trends) deep-link.
        candidate = DIST / full_path
        if full_path and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(DIST / "index.html")
