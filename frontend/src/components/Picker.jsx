import { useState, useEffect, useCallback } from "react";
import { api, getHandle, getBirth, setBirth } from "../api.js";
import { Ball, Meter, Tag, GOLD, RED, GREEN, DIM, EL_COLOR, go } from "./ui.jsx";

const PERSONAL = ["feng_shui", "horoscope"];

export default function Picker() {
  const [meta, setMeta] = useState(null);
  const [lensMeta, setLensMeta] = useState({});
  const [picks, setPicks] = useState([]);
  const [active, setActive] = useState(null);
  const [detail, setDetail] = useState(null);
  const [hoverPartner, setHoverPartner] = useState(null);
  const [combo, setCombo] = useState({ prize_sharing_score: 0 });
  const [lens, setLens] = useState("prize_sharing");
  const [savedId, setSavedId] = useState(null);
  const [showMath, setShowMath] = useState(false);
  const [birth, setB] = useState(getBirth());
  const [derived, setDerived] = useState(null);

  useEffect(() => { api.meta().then(setMeta); api.lenses().then(setLensMeta); }, []);

  const inspect = useCallback((n) => {
    setActive(n); setDetail(null); setHoverPartner(null);
    api.number(n).then(setDetail);
  }, []);

  const toggle = (n) => {
    setSavedId(null);
    setPicks((p) => p.includes(n) ? p.filter((x) => x !== n) : p.length < 6 ? [...p, n] : p);
    inspect(n);
  };

  useEffect(() => {
    if (picks.length) api.scoreCombo(picks).then(setCombo);
    else setCombo({ prize_sharing_score: 0 });
  }, [picks]);

  const applyLens = () => {
    const q = PERSONAL.includes(lens) && birth ? `?birth=${birth}` : "";
    api.genLens(lens, q).then((r) => { setPicks(r.numbers); setSavedId(null); setDerived(r.derived || null); });
  };
  const onBirth = (e) => { setB(e.target.value); setBirth(e.target.value); };
  const save = () =>
    api.saveCombo({ numbers: picks, lens, handle: getHandle() || "anon" }).then((r) => setSavedId(r.id));

  return (
    <div>
      {/* hero */}
      <div style={{ padding: "22px 18px 14px", borderBottom: "1px solid #241c11", background: "linear-gradient(180deg,#171008,#100b07)" }}>
        <div style={{ fontSize: 10, letterSpacing: "0.25em", color: GOLD }}>SINGAPORE TOTO · PICK YOUR POISON</div>
        <div style={{ fontSize: 24, fontWeight: 700, color: "#fafafa", margin: "4px 0 2px" }}>What kind of player are you?</div>
        <div style={{ fontSize: 11, color: DIM }}>
          {meta ? `${meta.count} draws${meta.synthetic ? " · ⚠ synthetic seed" : ""} · every style below has identical odds of winning` : "loading…"}
        </div>
      </div>

      {/* lens strip */}
      <div style={{ display: "flex", gap: 8, overflowX: "auto", padding: "14px 18px", borderBottom: "1px solid #241c11" }}>
        {Object.entries(lensMeta).map(([k, m]) => (
          <button key={k} onClick={() => setLens(k)} style={{
            flexShrink: 0, padding: "8px 12px", borderRadius: 10, cursor: "pointer",
            border: `1px solid ${lens === k ? GOLD : "#2f2617"}`, background: lens === k ? "#1c1608" : "#191309",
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

      {/* personalize row — only for feng-shui / horoscope */}
      {PERSONAL.includes(lens) && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 18px", borderBottom: "1px solid #241c11", background: "#130d07" }}>
          <span style={{ fontSize: 12, color: DIM }}>Your birthday</span>
          <input type="date" value={birth} onChange={onBirth} max="2015-12-31"
            style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #2f2617", background: "#191309", color: "#ece7df", fontFamily: "'Plus Jakarta Sans',system-ui,sans-serif", fontSize: 12, colorScheme: "dark" }} />
          <span style={{ fontSize: 11, color: DIM }}>{birth ? "→ tap Deal me in" : "for your personal pick"}</span>
        </div>
      )}

      {/* derived persona */}
      {derived && (
        <div style={{ padding: "10px 18px", borderBottom: "1px solid #241c11", fontSize: 13, color: GOLD, fontWeight: 600 }}>
          {derived.label}
        </div>
      )}

      {/* combo tray */}
      <div style={{ padding: "16px 18px", borderBottom: "1px solid #241c11" }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12 }}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Ball key={i} n={picks[i] ?? "·"} on={picks[i] != null} dim={picks[i] == null} onClick={picks[i] != null ? () => toggle(picks[i]) : undefined} />
          ))}
          <div style={{ marginLeft: "auto", fontSize: 11, color: DIM }}>{picks.length}/6</div>
        </div>
        <Meter score={combo.prize_sharing_score ?? 0} />
        {picks.length === 6 && (
          savedId ? (
            <button onClick={() => go(`/c/${savedId}`)} style={{ marginTop: 12, width: "100%", padding: 12, borderRadius: 10, border: `1px solid ${GREEN}`, cursor: "pointer", background: "#100b07", color: GREEN, fontWeight: 700 }}>
              ✓ saved — view & share this combo →
            </button>
          ) : (
            <button onClick={save} style={{ marginTop: 12, width: "100%", padding: 12, borderRadius: 10, border: "none", cursor: "pointer", background: GREEN, color: "#04140b", fontWeight: 700 }}>
              Lock it in & track it
            </button>
          )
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

      {/* detail panel — plain language first, stats on tap */}
      {active && (
        <div style={{ margin: "4px 18px", padding: 18, background: "#191309", border: "1px solid #2f2617", borderRadius: 16 }}>
          {!detail ? <div style={{ color: DIM, fontSize: 13 }}>checking the history…</div> : (() => {
            const v = plainVerdict(detail);
            const crowd = crowdNote(detail);
            return (
              <>
                {/* headline */}
                <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 10 }}>
                  <Ball n={active} on size={56} />
                  <div style={{ flex: 1, fontSize: 17, fontWeight: 700, color: "#fafafa", lineHeight: 1.25 }}>{v.title}</div>
                  {!picks.includes(active) && picks.length < 6 && (
                    <button onClick={() => toggle(active)} style={{ padding: "10px 18px", borderRadius: 12, border: "none", background: GOLD, color: "#1a1200", fontWeight: 700, fontSize: 15, cursor: "pointer" }}>+ Add</button>
                  )}
                </div>
                <div style={{ fontSize: 14, color: "#c4c4cc", lineHeight: 1.6, marginBottom: 14 }}>{v.body}</div>

                {/* the one note that matters — prize sharing */}
                <div style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: 13, background: "#130d07", borderRadius: 12, marginBottom: 18 }}>
                  <span style={{ fontSize: 20, lineHeight: 1 }}>{detail.popularity >= 65 ? "🎂" : detail.popularity <= 40 ? "🐺" : "👥"}</span>
                  <div style={{ fontSize: 13, color: crowd.color, lineHeight: 1.5 }}>{crowd.text}</div>
                </div>

                {/* comes up with */}
                <div style={{ fontSize: 14, color: "#e4e4e7", fontWeight: 600, marginBottom: 3 }}>Often drawn with {String(active).padStart(2, "0")}</div>
                <div style={{ fontSize: 12, color: DIM, marginBottom: 12, lineHeight: 1.5 }}>Just past history — it doesn't change your odds, but tap any to add it.</div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {detail.co_occurrence.slice(0, 6).map((p) => (
                    <button key={p.n} onClick={() => picks.length < 6 && toggle(p.n)}
                      title={`${p.n} came up with ${active} ${p.obs} times — that's just chance`}
                      style={{ display: "flex", alignItems: "center", gap: 7, padding: "9px 13px", borderRadius: 12, background: "#241c11", border: "1px solid #38301c", cursor: "pointer" }}>
                      <span style={{ fontSize: 15, fontWeight: 700, color: "#e4e4e7" }}>{String(p.n).padStart(2, "0")}</span>
                      <span style={{ fontSize: 11, color: DIM }}>{p.obs}×</span>
                    </button>
                  ))}
                </div>

                {/* the math, tucked away for the curious */}
                <button onClick={() => setShowMath((m) => !m)} style={{ marginTop: 16, background: "none", border: "none", color: DIM, fontSize: 12, cursor: "pointer", padding: 0 }}>
                  {showMath ? "▾ hide the numbers" : "▸ show me the numbers"}
                </button>
                {showMath && (
                  <div style={{ marginTop: 8, fontSize: 12, color: DIM, lineHeight: 1.7 }}>
                    Drawn <b style={{ color: "#a1a1aa" }}>{detail.freq}×</b> vs {detail.expected} expected · z-score {detail.z} (within ±1.96 = statistically normal) · crowd score {detail.popularity}/100 · Wu Xing element {detail.lens_tags.wu_xing}.
                  </div>
                )}
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
}

// ── Plain-language explainers (no jargon up front) ───────────────────────────
function plainVerdict(d) {
  const count = `It's come up ${d.freq} times`;
  if (d.verdict === "hot")
    return { title: `${d.n} is running a little hot`,
             body: `${count} — a touch above average. Feels lucky, but that's just chance: it's no likelier to drop next draw.` };
  if (d.verdict === "cold")
    return { title: `${d.n} is running a little cold`,
             body: `${count} — a touch below average. It's not "due" though — the machine has no memory of the past.` };
  return { title: `${d.n} is bang average`,
           body: `${count} — right about what you'd expect. No number is hotter or luckier than the rest.` };
}

function crowdNote(d) {
  const p = d.popularity;
  if (p >= 65)
    return { color: RED,
             text: `Lots of people pick ${d.n}${d.lens_tags.birthday_eligible ? " — it's a birthday number" : ""}. If it wins, you'd split the prize with more of them.` };
  if (p <= 40)
    return { color: GREEN,
             text: `Hardly anyone picks ${d.n}. Win with it and you keep more of the pot to yourself.` };
  return { color: GOLD, text: `${d.n} gets picked about as often as any number — a middling crowd.` };
}
