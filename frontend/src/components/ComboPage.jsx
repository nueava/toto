import { useState, useEffect } from "react";
import { api } from "../api.js";
import { Ball, BallRow, GOLD, DIM, GREEN, RED, go, relTime } from "./ui.jsx";

const MATCH_COLOR = ["#3f3f46", "#52525b", "#6b6b76", GOLD, GOLD, RED, RED];

export default function ComboPage({ id }) {
  const [combo, setCombo] = useState(null);
  const [outcome, setOutcome] = useState(null);
  const [lensMeta, setLensMeta] = useState({});
  const [copied, setCopied] = useState(false);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    setCombo(null); setOutcome(null); setNotFound(false);
    api.lenses().then(setLensMeta);
    api.combo(id).then((c) => (c && c.id ? setCombo(c) : setNotFound(true))).catch(() => setNotFound(true));
    api.outcome(id).then(setOutcome).catch(() => {});
  }, [id]);

  const share = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (notFound) return (
    <div style={{ padding: 40, textAlign: "center", color: DIM }}>
      Combo not found. <span onClick={() => go("/")} style={{ color: GOLD, cursor: "pointer" }}>Back to pick →</span>
    </div>
  );
  if (!combo) return <div style={{ padding: 24, color: DIM, fontSize: 12 }}>loading combo…</div>;

  const lm = lensMeta[combo.lens] || {};
  const bt = outcome?.backtest;
  const fwd = outcome?.forward;
  const maxHist = bt ? Math.max(...bt.match_histogram) : 1;

  return (
    <div style={{ padding: "18px" }}>
      <button onClick={() => go("/history")} style={{ background: "none", border: "none", color: DIM, cursor: "pointer", fontSize: 11, marginBottom: 14 }}>← the floor</button>

      {/* persona card */}
      <div style={{ padding: 18, borderRadius: 16, background: "linear-gradient(180deg,#181206,#141418)", border: `1px solid ${GOLD}33`, marginBottom: 14 }}>
        <div style={{ fontSize: 13, color: GOLD, marginBottom: 2 }}>{lm.emoji} {lm.name || combo.lens}</div>
        <div style={{ fontSize: 10, color: DIM, marginBottom: 14 }}>{lm.tagline} · @{combo.handle} · {relTime(combo.created_at)}</div>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 6 }}>
          <BallRow numbers={combo.numbers} size={46} />
        </div>
      </div>

      {/* backtest */}
      <div style={{ padding: 16, borderRadius: 14, background: "#141418", border: "1px solid #26262e", marginBottom: 12 }}>
        <div style={{ fontSize: 10, color: DIM, letterSpacing: "0.12em", marginBottom: 10 }}>DID IT EVER HIT? · BACKTEST vs {bt?.draws_checked ?? "…"} PAST DRAWS</div>
        {!bt ? <div style={{ color: DIM, fontSize: 12 }}>crunching…</div> : (
          <>
            <div style={{ fontSize: 12, color: "#a1a1aa", marginBottom: 12 }}>
              Best this combo ever did: <b style={{ color: bt.best_match >= 3 ? GOLD : "#e4e4e7" }}>{bt.best_match}/6</b> matched.
              {bt.best_match < 3 ? " Never sniffed a prize — same as almost every combo." : " A few small prizes in hindsight (hindsight pays nothing)."}
            </div>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 5, height: 70 }}>
              {bt.match_histogram.map((v, m) => (
                <div key={m} style={{ flex: 1, textAlign: "center" }}>
                  <div style={{ fontSize: 8, color: DIM, marginBottom: 2 }}>{v || ""}</div>
                  <div style={{ height: `${(v / maxHist) * 46}px`, background: MATCH_COLOR[m], borderRadius: "3px 3px 0 0", minHeight: v ? 2 : 0 }} />
                  <div style={{ fontSize: 9, color: DIM, marginTop: 3 }}>{m}</div>
                </div>
              ))}
            </div>
            <div style={{ fontSize: 9, color: DIM, textAlign: "center", marginTop: 4 }}>numbers matched per draw</div>
          </>
        )}
      </div>

      {/* forward tracking */}
      <div style={{ padding: 16, borderRadius: 14, background: "#141418", border: "1px solid #26262e", marginBottom: 12 }}>
        <div style={{ fontSize: 10, color: DIM, letterSpacing: "0.12em", marginBottom: 10 }}>GOING FORWARD</div>
        {!fwd ? <div style={{ color: DIM, fontSize: 12 }}>…</div> :
          fwd.status === "pending" ? (
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: GOLD, boxShadow: `0 0 10px ${GOLD}` }} />
              <div style={{ fontSize: 12, color: "#a1a1aa" }}>{fwd.message}</div>
            </div>
          ) : (
            <div>
              <div style={{ fontSize: 12, color: "#a1a1aa", marginBottom: 8 }}>
                Tracked over {fwd.draws_checked} draw(s) since you locked it — best <b style={{ color: GOLD }}>{fwd.best_match}/6</b>.
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {fwd.draws.map((d, i) => (
                  <span key={i} style={{ fontSize: 10, padding: "3px 7px", borderRadius: 6, background: "#1c1c22", color: d.matched >= 3 ? GOLD : DIM }}>
                    {d.date.slice(2)} · {d.matched}
                  </span>
                ))}
              </div>
            </div>
          )}
      </div>

      {/* share + CTA */}
      <div style={{ display: "flex", gap: 10 }}>
        <button onClick={share} style={{ flex: 1, padding: 12, borderRadius: 10, border: `1px solid ${GOLD}`, cursor: "pointer", background: "#1c1608", color: GOLD, fontWeight: 700 }}>
          {copied ? "✓ link copied" : "🔗 Share this combo"}
        </button>
        <button onClick={() => go("/")} style={{ flex: 1, padding: 12, borderRadius: 10, border: "none", cursor: "pointer", background: GREEN, color: "#04140b", fontWeight: 700 }}>
          🎲 Make your own
        </button>
      </div>
    </div>
  );
}
