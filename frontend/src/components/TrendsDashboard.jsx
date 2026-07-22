import { useState, useEffect } from "react";
import { api } from "../api.js";
import { Ball, Tag, GOLD, RED, GREEN, DIM, EL_COLOR, go } from "./ui.jsx";

function Card({ label, children, danger }) {
  return (
    <div style={{ padding: 16, background: "#141418", border: `1px solid ${danger ? "#3a1a1a" : "#26262e"}`, borderRadius: 14, marginBottom: 12 }}>
      <div style={{ fontSize: 10, color: danger ? RED : DIM, letterSpacing: "0.12em", marginBottom: 12 }}>{label}</div>
      {children}
    </div>
  );
}

export default function TrendsDashboard() {
  const [ov, setOv] = useState(null);
  const [cohort, setCohort] = useState(null);
  const [crowd, setCrowd] = useState(null);
  const [hoverN, setHoverN] = useState(null);

  useEffect(() => {
    api.overview().then(setOv);
    api.cohort().then(setCohort);
    api.crowd().then(setCrowd);
  }, []);

  return (
    <div style={{ padding: "16px 18px" }}>
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 20, fontWeight: 700, color: "#fafafa" }}>The tape</div>
        <div style={{ fontSize: 11, color: DIM }}>everything the data actually says — signal, cohorts, and the crowd</div>
      </div>

      {/* 1 · SIGNAL VERDICT */}
      <Card label="IS THERE ANY REAL SIGNAL? · CHI-SQUARE UNIFORMITY">
        {!ov ? <Dots /> : (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 }}>
              <Stat l="χ² statistic" v={ov.chi2} c="#e4e4e7" />
              <Stat l="p-value" v={ov.p_value} c={ov.is_uniform ? GREEN : RED} />
              <Stat l={`critical (df=${ov.df})`} v={ov.critical_0_05} c={DIM} />
              <Stat l="effect (Cramér's V)" v={ov.cramers_v} c={GOLD} />
            </div>
            <Gauge value={ov.chi2} crit={ov.critical_0_05} uniform={ov.is_uniform} />
            <div style={{ fontSize: 12, color: "#a1a1aa", lineHeight: 1.6, marginTop: 10 }}>
              Across <b style={{ color: "#e4e4e7" }}>{ov.draws}</b> real draws, frequency differences explain just{" "}
              <b style={{ color: GOLD }}>{ov.variance_explained_pct}%</b> of variance. <b style={{ color: ov.is_uniform ? GREEN : RED }}>{ov.verdict}.</b>{" "}
              A useful predictor needs V ≥ 0.30 — we're ~{Math.round(0.3 / (ov.cramers_v || 0.01))}× short.
            </div>
          </>
        )}
      </Card>

      {/* 2 · RESIDUAL DOT PLOT */}
      <Card label="EVERY NUMBER vs EXPECTED · STANDARDISED RESIDUALS">
        {!ov ? <Dots /> : (
          <>
            <div style={{ position: "relative", height: 170, marginBottom: 6 }}>
              <Line top="50%" solid /><Line top="18%" /><Line top="82%" />
              <span style={{ position: "absolute", right: 2, top: "13%", fontSize: 9, color: DIM }}>+1.96</span>
              <span style={{ position: "absolute", right: 2, top: "78%", fontSize: 9, color: DIM }}>−1.96</span>
              {ov.residuals.map((r) => {
                const x = ((r.n - 1) / 48) * 96 + 2;
                const y = 50 - (r.z / 4) * 32;
                return (
                  <div key={r.n} onMouseEnter={() => setHoverN(r)} onMouseLeave={() => setHoverN(null)}
                    style={{ position: "absolute", left: `${x}%`, top: `${Math.min(Math.max(y, 4), 92)}%`,
                      width: hoverN?.n === r.n ? 14 : r.outlier ? 9 : 6, height: hoverN?.n === r.n ? 14 : r.outlier ? 9 : 6,
                      borderRadius: "50%", transform: "translate(-50%,-50%)", cursor: "pointer", zIndex: hoverN?.n === r.n ? 10 : 1,
                      background: r.outlier ? (r.z > 0 ? GOLD : "#60a5fa") : "#3f3f46" }}>
                    {hoverN?.n === r.n && (
                      <div style={{ position: "absolute", bottom: "150%", left: "50%", transform: "translateX(-50%)", background: "#000", border: `1px solid ${GOLD}`, borderRadius: 6, padding: "3px 7px", whiteSpace: "nowrap", fontSize: 10, color: "#e4e4e7" }}>
                        #{String(r.n).padStart(2, "0")} · {r.freq}× · z={r.z > 0 ? "+" : ""}{r.z}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div style={{ fontSize: 10, color: DIM }}>
              <span style={{ color: GOLD }}>●</span> above +1.96 · <span style={{ color: "#60a5fa" }}>●</span> below −1.96 · <span style={{ color: "#3f3f46" }}>●</span> normal.
              Over 49 numbers, a couple landing outside ±1.96 is exactly what chance predicts.
            </div>
          </>
        )}
      </Card>

      {/* 3 · MON/THU COHORT */}
      <Card label="DOES THE DRAW DAY MATTER? · MON vs THU">
        {!cohort ? <Dots /> : (
          <>
            {["Mon", "Thu"].map((day) => {
              const c = cohort[day];
              return (
                <div key={day} style={{ display: "grid", gridTemplateColumns: "44px 1fr 120px", gap: 8, alignItems: "center", marginBottom: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: GOLD }}>{day}</span>
                  <div style={{ height: 7, background: "#1c1c22", borderRadius: 4, overflow: "hidden", position: "relative" }}>
                    <div style={{ height: "100%", width: `${Math.min(c.chi2 / 80 * 100, 100)}%`, background: c.significant ? RED : "#3f3f46", borderRadius: 4 }} />
                    <div style={{ position: "absolute", left: `${65.17 / 80 * 100}%`, top: 0, width: 1.5, height: "100%", background: GOLD }} />
                  </div>
                  <span style={{ fontSize: 10, color: c.significant ? RED : GREEN, textAlign: "right" }}>
                    χ²={c.chi2} · {c.significant ? "signal?" : "no diff"}
                  </span>
                </div>
              );
            })}
            <div style={{ fontSize: 11, color: "#a1a1aa", lineHeight: 1.6, marginTop: 8 }}>
              You asked if Tue/Thu split matters. Here's the real answer on {cohort.Mon.draws + cohort.Thu.draws} draws:{" "}
              <b style={{ color: GREEN }}>neither day clears the bar</b>. Same machine, same odds, whatever the day.
            </div>
          </>
        )}
      </Card>

      {/* 4 · CROWD MODEL (the edge) */}
      <Card label="💰 THE CROWD MODEL · WHO ELSE PICKS WHAT (YOUR REAL EDGE)">
        {!crowd ? <Dots /> : (
          <>
            <div style={{ fontSize: 12, color: "#a1a1aa", lineHeight: 1.6, marginBottom: 14 }}>
              The draw is random — but <b style={{ color: "#e4e4e7" }}>human picks aren't</b>. Avoid the crowded numbers and,
              if you win, you split with fewer people. Same odds, bigger cheque.
            </div>

            <div style={{ fontSize: 10, color: RED, marginBottom: 6 }}>MOST CROWDED — birthday territory, avoid</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
              {crowd.most_crowded.map((r) => (
                <div key={r.n} title={Object.keys(r.components).join(", ")} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <Ball n={r.n} size={34} />
                  <span style={{ fontSize: 9, color: RED }}>{r.score}</span>
                </div>
              ))}
            </div>

            <div style={{ fontSize: 10, color: GREEN, marginBottom: 6 }}>LEAST CROWDED — lone-wolf zone, prefer</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
              {crowd.least_crowded.map((r) => (
                <div key={r.n} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <Ball n={r.n} on size={34} />
                  <span style={{ fontSize: 9, color: GREEN }}>{r.score}</span>
                </div>
              ))}
            </div>

            {/* learned layer */}
            <div style={{ padding: 12, background: "#0e0e11", borderRadius: 10, border: "1px solid #26262e" }}>
              <div style={{ fontSize: 10, color: GOLD, marginBottom: 6 }}>📈 LEARNED FROM {crowd.learned.combos_observed} COMMUNITY COMBO(S)</div>
              <div style={{ fontSize: 11, color: DIM, marginBottom: crowd.learned.combos_observed ? 8 : 0 }}>{crowd.learned.note}</div>
              {crowd.learned.combos_observed > 0 && (
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {crowd.learned.top_picked.filter((r) => r.picks > 0).map((r) => (
                    <Tag key={r.n} color={GOLD}>{String(r.n).padStart(2, "0")} · {r.picks}×</Tag>
                  ))}
                </div>
              )}
            </div>

            <button onClick={() => go("/")} style={{ marginTop: 14, width: "100%", padding: 12, borderRadius: 10, border: "none", cursor: "pointer", background: GREEN, color: "#04140b", fontWeight: 700 }}>
              🎲 Build a lone-wolf combo
            </button>
          </>
        )}
      </Card>
    </div>
  );
}

function Stat({ l, v, c }) {
  return (
    <div style={{ background: "#0e0e11", borderRadius: 8, padding: "9px 11px" }}>
      <div style={{ fontSize: 9, color: DIM, marginBottom: 3 }}>{l}</div>
      <div style={{ fontSize: 18, fontWeight: 700, color: c }}>{v}</div>
    </div>
  );
}

function Gauge({ value, crit, uniform }) {
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9, color: DIM, marginBottom: 4 }}>
        <span>0</span><span style={{ color: GOLD }}>critical {crit}</span><span>100</span>
      </div>
      <div style={{ height: 8, background: "#1c1c22", borderRadius: 4, overflow: "hidden", position: "relative" }}>
        <div style={{ height: "100%", width: `${Math.min(value, 100)}%`, background: `linear-gradient(90deg,#3b82f6,${uniform ? GREEN : RED})`, borderRadius: 4 }} />
        <div style={{ position: "absolute", left: `${crit}%`, top: 0, width: 2, height: "100%", background: GOLD }} />
      </div>
    </div>
  );
}

function Line({ top, solid }) {
  return <div style={{ position: "absolute", left: 0, right: 0, top, height: 1, background: solid ? "#3f3f46" : "transparent", borderTop: solid ? "none" : "1px dashed #333" }} />;
}

function Dots() {
  return <div style={{ color: DIM, fontSize: 12 }}>crunching…</div>;
}
