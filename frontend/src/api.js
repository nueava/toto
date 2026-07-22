const j = (r) => r.json();

export const api = {
  meta: () => fetch("/api/meta").then(j),
  number: (n) => fetch(`/api/number/${n}`).then(j),
  scoreCombo: (numbers) =>
    fetch("/api/combo/score", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ numbers }),
    }).then(j),
  lenses: () => fetch("/api/lens").then(j),
  genLens: (lens, q = "") => fetch(`/api/lens/${lens}${q}`).then(j),
  cohort: () => fetch("/api/cohort/day").then(j),
  overview: () => fetch("/api/stats/overview").then(j),
  crowd: () => fetch("/api/stats/crowd").then(j),
  latestDraw: () => fetch("/api/draws/latest").then(j),
  saveCombo: (body) =>
    fetch("/api/combos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).then(j),
  combos: (handle) => fetch(`/api/combos${handle ? `?handle=${encodeURIComponent(handle)}` : ""}`).then(j),
  combo: (id) => fetch(`/api/combos/${id}`).then(j),
  outcome: (id) => fetch(`/api/combos/${id}/outcome`).then(j),
};

// Handle identity, persisted locally (no auth).
export const getHandle = () => localStorage.getItem("toto_handle") || "";
export const setHandle = (h) => localStorage.setItem("toto_handle", h);

// Birthdate for personalized lenses (feng-shui element / horoscope sign).
export const getBirth = () => localStorage.getItem("toto_birth") || "";
export const setBirth = (b) => localStorage.setItem("toto_birth", b);
