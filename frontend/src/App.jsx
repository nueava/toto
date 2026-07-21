import { useState, useEffect, useCallback } from "react";
import { api } from "./api.js";

// ── palette ──
const GOLD = "#f5c451", RED = "#e5484d", GREEN = "#30a46c", DIM = "#6b6b76";
const EL_COLOR = { Water: "#3b82f6", Fire: "#ef4444", Wood: "#22c55e", Metal: "#e5e7eb", Earth: "#d19a66" };

function Ball({ n, on, glow, size = 46, onClick, dim }) {
  return (
    <button onClick={onClick} style={{
      width: size, height: size, borderRadius: "50%", border: "none", cursor: onClick ? "pointer" : "default",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: "'Geist Mono',monospace", fontWeight: 700, fontSize: size * 0.32,
      background: on ? "radial-gradient(circle at 35% 30%,#ffe08a,#d99e2b)" : "#1c1c22",
      color: on ? "#1a1200" : dim ? "#3f3f46" : "#a1a1aa",
      boxShadow: on || glow ? `0 0 18px ${GOLD}66` : "inset 0 0 0 1px #2a2a32",
      transition: "all .12s", flexShrink: 0,
    }}>{String(n).padStart(2, "0")}</button>
  );
}

function Meter({ score }) {
  // prize-sharing: low = few people to split with (good), high = crowded (bad)
  const color = score < 35 ? GREEN : score < 60 ? GOLD : RED;
  const label = score < 35 ? "LONE WOLF · you'd barely share" : score < 60 ? "MIDDLE OF THE PACK" : "CROWDED · birthday territory";
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: DIM, marginBottom: 4 }}>
        <span>PAYOUT (fewer sharers)</span><span>CROWD (more sharers)</span>
      </div>
      <div style={{ height: 10, background: "#1c1c22", borderRadius: 6, overflow: "hidden", position: "relative" }}>
        <div style={{ height: "100%", width: `${score}%`, background: `linear-gradient(90deg,${GREEN},${GOLD},${RED})`, borderRadius: 6, transition: "width .3s" }} />
        <div style={{ position: "absolute", top: 0, left: `${score}%`, transform: "translateX(-50%)", width: 2, height: "100%", background: "#fff" }} />
      </div>
      <div style={{ fontSize: 11, color, fontWeight: 600, marginTop: 6, textAlign: "center" }}>{label} ({score})</div>
    </div>
  );
}

export default function App() {
  const [meta, setMeta] = useState(null);
  const [lensMeta, setLensMeta] = useState({});
  const [picks, setPicks] = useState([]);
  const [active, setActive] = useState(null);      // number being inspected
  const [detail, setDetail] = useState(null);
  const [hoverPartner, setHoverPartner] = useState(null);
  const [combo, setCombo] = useState({ prize_sharing_score: 0 });
  const [lens, setLens] = useState("prize_sharing");
  const [saved, setSaved] = useState(false);

  useEffect(() => { api.meta().then(setMeta); api.lenses().then(setLensMeta); }, []);

  const inspect = useCallback((n) => {
    setActive(n); setDetail(null); setHoverPartner(null);
    api.number(n).then(setDetail);
  }, []);

  const toggle = (n) => {
    setSaved(false);
    setPicks((p) => p.includes(n) ? p.filter((x) => x !== n) : p.length < 6 ? [...p, n] : p);
    inspect(n);
  };

  useEffect(() => {
    if (picks.length) api.scoreCombo(picks).then(setCombo);
    else setCombo({ prize_sharing_score: 0 });
  }, [picks]);

  const applyLens = () => {
    api.genLens(lens).then((r) => { setPicks(r.numbers); setSaved(false); });
  };
  const save = () => {
    api.saveCombo({ numbers: picks, lens }).then(() => setSaved(true));
  };

  return (
    <div style={{ minHeight: "100vh", background: "#0c0c0f", color: "#e4e4e7", fontFamily: "'Geist Mono',monospace", paddingBottom: 60 }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;600;700&display=swap');*{box-sizing:border-box;margin:0}`}</style>

      {/* hero */}
      <div style={{ padding: "22px 18px 14px", borderBottom: "1px solid #1c1c22", background: "linear-gradient(180deg,#14100a,#0c0c0f)" }}>
        <div style={{ fontSize: 10, letterSpacing: "0.25em", color: GOLD }}>SINGAPORE TOTO · PICK YOUR POISON</div>
        <div style={{ fontSize: 24, fontWeight: 700, color: "#fafafa", margin: "4px 0 2px" }}>What kind of player are you?</div>
        <div style={{ fontSize: 11, color: DIM }}>
          {meta ? `${meta.count} draws${meta.synthetic ? " · ⚠ synthetic seed" : ""} · every style below has identical odds of winning` : "loading…"}
        </div>
      </div>

      {/* lens strip */}
      <div style={{ display: "flex", gap: 8, overflowX: "auto", padding: "14px 18px", borderBottom: "1px solid #1c1c22" }}>
        {Object.entries(lensMeta).map(([k, m]) => (
          <button key={k} onClick={() => setLens(k)} style={{
            flexShrink: 0, padding: "8px 12px", borderRadius: 10, cursor: "pointer",
            border: `1px solid ${lens === k ? GOLD : "#26262e"}`, background: lens === k ? "#1c1608" : "#141418",
            color: lens === k ? GOLD : "#a1a1aa", textAlign: "left", minWidth: 130,
          }}>
            <div style={{ fontSize: 15 }}>{m.emoji} <span style={{ fontSize: 11, fontWeight: 600 }}>{m.name}</span></div>
            <div style={{ fontSize: 9, color: DIM, marginTop: 2 }}>{m.tagline}</div>
          </button>
        ))}
        <button onClick={applyLens} style={{ flexShrink: 0, padding: "0 16px", borderRadius: 10, border: "none", background: GOLD, color: "#1a1200", fontWeight: 700, cursor: "pointer" }}>
          🎲 Deal me in
        </button>
      </div>

      {/* combo tray */}
      <div style={{ padding: "16px 18px", borderBottom: "1px solid #1c1c22" }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12 }}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Ball key={i} n={picks[i] ?? "·"} on={picks[i] != null} dim={picks[i] == null} onClick={picks[i] != null ? () => toggle(picks[i]) : undefined} />
          ))}
          <div style={{ marginLeft: "auto", fontSize: 11, color: DIM }}>{picks.length}/6</div>
        </div>
        <Meter score={combo.prize_sharing_score ?? 0} />
        {picks.length === 6 && (
          <button onClick={save} disabled={saved} style={{ marginTop: 12, width: "100%", padding: 12, borderRadius: 10, border: "none", cursor: "pointer", background: saved ? "#1c1c22" : GREEN, color: saved ? GREEN : "#04140b", fontWeight: 700 }}>
            {saved ? "✓ saved to your history" : "Lock it in & track it"}
          </button>
        )}
      </div>

      {/* number grid */}
      <div style={{ padding: "16px 18px" }}>
        <div style={{ fontSize: 10, color: DIM, letterSpacing: "0.15em", marginBottom: 10 }}>TAP A NUMBER — SEE ITS STORY</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 8, justifyItems: "center" }}>
          {Array.from({ length: 49 }, (_, i) => i + 1).map((n) => (
            <Ball key={n} n={n} on={picks.includes(n)} glow={active === n} size={40} onClick={() => (picks.includes(n) ? toggle(n) : inspect(n))} />
          ))}
        </div>
      </div>

      {/* detail panel */}
      {active && (
        <div style={{ margin: "4px 18px", padding: 16, background: "#141418", border: "1px solid #26262e", borderRadius: 14 }}>
          {!detail ? <div style={{ color: DIM, fontSize: 12 }}>reading the tape…</div> : (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
                <Ball n={active} on size={52} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, color: detail.verdict === "average" ? DIM : GOLD }}>
                    drawn <b style={{ color: "#e4e4e7" }}>{detail.freq}×</b> · expected {detail.expected} · z={detail.z} ({detail.verdict})
                  </div>
                  <div style={{ fontSize: 10, color: DIM, marginTop: 2 }}>
                    {detail.verdict === "average" ? "dead average — this is what fair looks like" : "off expectation, but that's normal variance over 1,184 draws"}
                  </div>
                </div>
                {!picks.includes(active) && picks.length < 6 && (
                  <button onClick={() => toggle(active)} style={{ padding: "8px 14px", borderRadius: 10, border: `1px solid ${GOLD}`, background: "#1c1608", color: GOLD, fontWeight: 700, cursor: "pointer" }}>+ add</button>
                )}
              </div>

              {/* lens tags */}
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
                <Tag color={EL_COLOR[detail.lens_tags.wu_xing]}>五行 {detail.lens_tags.wu_xing}</Tag>
                {detail.lens_tags.birthday_eligible && <Tag color={RED}>🎂 birthday-popular</Tag>}
                {detail.lens_tags.lucky8 && <Tag color={GOLD}>八 lucky-8</Tag>}
                {detail.lens_tags.unlucky4 && <Tag color={DIM}>四 avoided</Tag>}
                <Tag color={detail.popularity < 40 ? GREEN : detail.popularity < 65 ? GOLD : RED}>
                  crowd pull {detail.popularity}
                </Tag>
              </div>

              {/* co-occurrence */}
              <div style={{ fontSize: 10, color: DIM, marginBottom: 8 }}>DRAWN ALONGSIDE {String(active).padStart(2, "0")} MOST OFTEN (history, not prophecy)</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {detail.co_occurrence.map((p) => (
                  <div key={p.n} onMouseEnter={() => setHoverPartner(p)} onMouseLeave={() => setHoverPartner(null)}
                    onClick={() => picks.length < 6 && toggle(p.n)}
                    style={{ position: "relative", padding: "6px 10px", borderRadius: 10, background: "#1c1c22", border: "1px solid #26262e", cursor: "pointer", fontSize: 12 }}>
                    <b>{String(p.n).padStart(2, "0")}</b> <span style={{ color: DIM, fontSize: 10 }}>{p.obs}× ({p.lift > 0 ? "+" : ""}{p.lift}%)</span>
                    {hoverPartner?.n === p.n && (
                      <div style={{ position: "absolute", bottom: "115%", left: 0, background: "#000", border: `1px solid ${GOLD}`, borderRadius: 8, padding: 8, width: 190, zIndex: 5, fontSize: 10, color: "#e4e4e7" }}>
                        appeared with {String(active).padStart(2, "0")} {p.obs}× vs {detail.expected_pair} expected · z={p.z}. {Math.abs(p.z) < 1.96 ? "within noise." : "notable but not tradeable."}
                        <div style={{ marginTop: 6, color: DIM }}>recent {active} draws:</div>
                        <div style={{ display: "flex", gap: 3, flexWrap: "wrap", marginTop: 3 }}>
                          {detail.history.slice(0, 6).map((h, i) => <span key={i} style={{ color: GOLD }}>{h.date.slice(2)}</span>)}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Tag({ children, color }) {
  return <span style={{ fontSize: 10, padding: "4px 8px", borderRadius: 8, background: "#1c1c22", color, border: `1px solid ${color}44` }}>{children}</span>;
}
