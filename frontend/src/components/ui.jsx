// Shared UI primitives + palette, used across Picker / HistoryFeed / ComboPage.
import { useState, useEffect } from "react";

export const GOLD = "#f5c451", RED = "#e5484d", GREEN = "#30a46c", DIM = "#988c78";
export const EL_COLOR = { Water: "#3b82f6", Fire: "#ef4444", Wood: "#22c55e", Metal: "#e5e7eb", Earth: "#d19a66" };
export const FONT = "'Plus Jakarta Sans',system-ui,sans-serif";
export const MONO = "'JetBrains Mono',ui-monospace,monospace";   // ball digits only

export function Ball({ n, on, glow, size = 46, onClick, dim }) {
  return (
    <button onClick={onClick} className={on ? "lucky" : undefined} style={{
      width: size, height: size, borderRadius: "50%", border: "none", cursor: onClick ? "pointer" : "default",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: MONO, fontWeight: 700, fontSize: size * 0.34,
      background: on ? "radial-gradient(circle at 35% 28%,#ffe79a,#e0a52e 70%,#c98a1c)" : "#241c11",
      color: on ? "#231400" : dim ? "#4a4232" : "#b5aa96",
      boxShadow: on ? `0 2px 10px ${GOLD}55, inset 0 1px 1px #fff4` : glow ? `0 0 18px ${GOLD}66` : "inset 0 0 0 1px #38301c",
      transition: "all .12s", flexShrink: 0,
    }}>{String(n).padStart(2, "0")}</button>
  );
}

export function Tag({ children, color }) {
  return <span style={{ fontSize: 10, padding: "4px 8px", borderRadius: 8, background: "#241c11", color, border: `1px solid ${color}44` }}>{children}</span>;
}

export function Meter({ score }) {
  // prize-sharing: low = few people to split with (good), high = crowded (bad)
  const color = score < 35 ? GREEN : score < 60 ? GOLD : RED;
  const label = score < 35 ? "LONE WOLF · you'd barely share" : score < 60 ? "MIDDLE OF THE PACK" : "CROWDED · birthday territory";
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: DIM, marginBottom: 4 }}>
        <span>PAYOUT (fewer sharers)</span><span>CROWD (more sharers)</span>
      </div>
      <div style={{ height: 10, background: "#241c11", borderRadius: 6, overflow: "hidden", position: "relative" }}>
        <div style={{ height: "100%", width: `${score}%`, background: `linear-gradient(90deg,${GREEN},${GOLD},${RED})`, borderRadius: 6, transition: "width .3s" }} />
        <div style={{ position: "absolute", top: 0, left: `${score}%`, transform: "translateX(-50%)", width: 2, height: "100%", background: "#fff" }} />
      </div>
      <div style={{ fontSize: 11, color, fontWeight: 600, marginTop: 6, textAlign: "center" }}>{label} ({score})</div>
    </div>
  );
}

// Row of small balls, non-interactive — for feed / combo display.
export function BallRow({ numbers, size = 34, highlight = [] }) {
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      {numbers.map((n) => <Ball key={n} n={n} on={highlight.length ? highlight.includes(n) : true} size={size} />)}
    </div>
  );
}

// Client-side navigation helper (path-based, dependency-free).
export function go(path) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

export function relTime(iso) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

// ── Draw-day countdown (the ritual hook) ─────────────────────────────────────
// SG Toto draws Mon & Thu at 6:30pm SGT (UTC+8 → 10:30 UTC).
function nextDrawTarget() {
  const now = Date.now();
  for (let i = 0; i < 10; i++) {
    const g = new Date(now + i * 86400000 + 8 * 3600000); // shift into SGT wall clock
    const wd = g.getUTCDay(); // 1=Mon, 4=Thu in SGT
    if (wd === 1 || wd === 4) {
      const target = Date.UTC(g.getUTCFullYear(), g.getUTCMonth(), g.getUTCDate(), 10, 30, 0);
      if (target > now) return { at: target, wd };
    }
  }
  return null;
}

const DAY_NAME = { 1: "Monday", 4: "Thursday" };

export function NextDraw() {
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const d = nextDrawTarget();
  if (!d) return null;
  const ms = Math.max(0, d.at - Date.now());
  const days = Math.floor(ms / 86400000);
  const hrs = Math.floor((ms % 86400000) / 3600000);
  const mins = Math.floor((ms % 3600000) / 60000);
  const secs = Math.floor((ms % 60000) / 1000);
  const cd = days > 0 ? `${days}d ${hrs}h ${mins}m` : `${hrs}h ${mins}m ${secs}s`;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 16px",
      background: "linear-gradient(90deg,#1c1305,#100b07)", borderBottom: "1px solid #241c11" }}>
      <span style={{ fontSize: 14 }}>⏳</span>
      <span style={{ fontSize: 12, color: DIM }}>Next {DAY_NAME[d.wd]} draw · 6:30pm</span>
      <span style={{ marginLeft: "auto", fontFamily: MONO, fontSize: 13, fontWeight: 700, color: GOLD, letterSpacing: "0.02em" }}>{cd}</span>
    </div>
  );
}
