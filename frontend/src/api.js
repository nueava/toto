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
  saveCombo: (body) =>
    fetch("/api/combos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).then(j),
  combos: () => fetch("/api/combos").then(j),
};
