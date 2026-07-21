import { useState, useEffect } from "react";
import { api, getHandle } from "../api.js";
import { BallRow, GOLD, DIM, GREEN, RED, go, relTime } from "./ui.jsx";

export default function HistoryFeed() {
  const [combos, setCombos] = useState(null);
  const [lensMeta, setLensMeta] = useState({});
  const [scope, setScope] = useState("everyone");   // everyone | mine

  useEffect(() => { api.lenses().then(setLensMeta); }, []);
  useEffect(() => {
    setCombos(null);
    api.combos(scope === "mine" ? (getHandle() || "anon") : undefined).then(setCombos);
  }, [scope]);

  const shareColor = (s) => (s < 35 ? GREEN : s < 60 ? GOLD : RED);

  return (
    <div style={{ padding: "16px 18px" }}>
      <div style={{ display: "flex", alignItems: "center", marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700, color: "#fafafa" }}>The floor</div>
          <div style={{ fontSize: 11, color: DIM }}>what everyone's riding — and whether it hit</div>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 4 }}>
          {["everyone", "mine"].map((s) => (
            <button key={s} onClick={() => setScope(s)} style={{
              padding: "6px 12px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 11, fontWeight: 600,
              background: scope === s ? "#1c1608" : "#141418", color: scope === s ? GOLD : DIM,
            }}>{s === "everyone" ? "Everyone" : "Mine"}</button>
          ))}
        </div>
      </div>

      {combos === null && <div style={{ color: DIM, fontSize: 12 }}>loading the floor…</div>}
      {combos && combos.length === 0 && (
        <div style={{ color: DIM, fontSize: 12, padding: "30px 0", textAlign: "center" }}>
          Nothing here yet. <span onClick={() => go("/")} style={{ color: GOLD, cursor: "pointer" }}>Go pick a combo →</span>
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {combos?.map((c) => {
          const lm = lensMeta[c.lens] || {};
          return (
            <div key={c.id} onClick={() => go(`/c/${c.id}`)} style={{
              padding: 14, background: "#141418", border: "1px solid #26262e", borderRadius: 14, cursor: "pointer",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <span style={{ fontSize: 13 }}>{lm.emoji} <b style={{ fontSize: 11, color: GOLD }}>{lm.name || c.lens}</b></span>
                <span style={{ fontSize: 11, color: "#a1a1aa" }}>@{c.handle}</span>
                <span style={{ marginLeft: "auto", fontSize: 10, color: DIM }}>{relTime(c.created_at)}</span>
              </div>
              <BallRow numbers={c.numbers} size={32} />
              <div style={{ display: "flex", alignItems: "center", marginTop: 10, gap: 10 }}>
                <span style={{ fontSize: 10, color: shareColor(c.prize_sharing_score) }}>
                  crowd {c.prize_sharing_score}
                </span>
                <span style={{ marginLeft: "auto", fontSize: 11, color: GOLD }}>view & track →</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
