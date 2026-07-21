// Shared UI primitives + palette, used across Picker / HistoryFeed / ComboPage.
export const GOLD = "#f5c451", RED = "#e5484d", GREEN = "#30a46c", DIM = "#6b6b76";
export const EL_COLOR = { Water: "#3b82f6", Fire: "#ef4444", Wood: "#22c55e", Metal: "#e5e7eb", Earth: "#d19a66" };
export const FONT = "'Geist Mono',monospace";

export function Ball({ n, on, glow, size = 46, onClick, dim }) {
  return (
    <button onClick={onClick} style={{
      width: size, height: size, borderRadius: "50%", border: "none", cursor: onClick ? "pointer" : "default",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: FONT, fontWeight: 700, fontSize: size * 0.32,
      background: on ? "radial-gradient(circle at 35% 30%,#ffe08a,#d99e2b)" : "#1c1c22",
      color: on ? "#1a1200" : dim ? "#3f3f46" : "#a1a1aa",
      boxShadow: on || glow ? `0 0 18px ${GOLD}66` : "inset 0 0 0 1px #2a2a32",
      transition: "all .12s", flexShrink: 0,
    }}>{String(n).padStart(2, "0")}</button>
  );
}

export function Tag({ children, color }) {
  return <span style={{ fontSize: 10, padding: "4px 8px", borderRadius: 8, background: "#1c1c22", color, border: `1px solid ${color}44` }}>{children}</span>;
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
      <div style={{ height: 10, background: "#1c1c22", borderRadius: 6, overflow: "hidden", position: "relative" }}>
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
