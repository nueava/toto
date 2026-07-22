import { useState, useEffect } from "react";
import { getHandle, setHandle } from "./api.js";
import { GOLD, DIM, go, NextDraw } from "./components/ui.jsx";
import Picker from "./components/Picker.jsx";
import HistoryFeed from "./components/HistoryFeed.jsx";
import ComboPage from "./components/ComboPage.jsx";
import TrendsDashboard from "./components/TrendsDashboard.jsx";

function usePath() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const on = () => setPath(window.location.pathname);
    window.addEventListener("popstate", on);
    return () => window.removeEventListener("popstate", on);
  }, []);
  return path;
}

function Route({ path }) {
  const m = path.match(/^\/c\/(\d+)$/);
  if (m) return <ComboPage id={m[1]} />;
  if (path === "/history") return <HistoryFeed />;
  if (path === "/trends") return <TrendsDashboard />;
  return <Picker />;
}

export default function App() {
  const path = usePath();
  const [handle, setH] = useState(getHandle());
  const onHandle = (e) => { setH(e.target.value); setHandle(e.target.value); };

  const isCombo = /^\/c\//.test(path);
  const tab = path === "/history" ? "history" : path === "/trends" ? "trends" : "pick";

  return (
    <div style={{ minHeight: "100vh", background: "#0a0806", color: "#ece7df", fontFamily: "'Plus Jakarta Sans',system-ui,sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@600;700&display=swap');
        *{box-sizing:border-box;margin:0}
        html{font-size:15px}
        body{background:#0a0806;-webkit-font-smoothing:antialiased}
        @keyframes luckyPulse{0%,100%{box-shadow:0 2px 10px ${GOLD}55,inset 0 1px 1px #fff4}50%{box-shadow:0 2px 18px ${GOLD}99,inset 0 1px 1px #fff6}}
        .lucky{animation:luckyPulse 2.2s ease-in-out infinite}
      `}</style>

      <div style={{ maxWidth: 480, margin: "0 auto", minHeight: "100vh", background: "#100b07", paddingBottom: 60, boxShadow: "0 0 60px rgba(0,0,0,0.6)" }}>
      {!isCombo && <NextDraw />}
      {/* nav */}
      {!isCombo && (
        <div style={{ display: "flex", alignItems: "center", gap: 4, padding: "10px 14px", borderBottom: "1px solid #241c11" }}>
          {[["pick", "🎯 Pick", "/"], ["trends", "📊 Trends", "/trends"], ["history", "📜 History", "/history"]].map(([k, label, href]) => (
            <button key={k} onClick={() => go(href)} style={{
              padding: "6px 12px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600,
              background: tab === k ? "#1c1608" : "transparent", color: tab === k ? GOLD : DIM,
            }}>{label}</button>
          ))}
          <input value={handle} onChange={onHandle} placeholder="your handle"
            style={{ marginLeft: "auto", width: 120, padding: "6px 10px", borderRadius: 8, border: "1px solid #2f2617", background: "#191309", color: "#e4e4e7", fontFamily: "'Plus Jakarta Sans',system-ui,sans-serif", fontSize: 11 }} />
        </div>
      )}

      <Route path={path} />
      </div>
    </div>
  );
}
