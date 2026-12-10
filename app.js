import { createPrism } from "./prism.js";
import { scoreFood } from "./score.js";

const EMOJI = { soup: "🍲", salad: "🥗", sandwich: "🥪" };

const form = document.getElementById("search");
const input = document.getElementById("food");
const statusEl = document.getElementById("status");
const resultCard = document.getElementById("result");
const historyCard = document.getElementById("history-card");
const historyList = document.getElementById("history");

const prism = createPrism(document.getElementById("prism"), document.getElementById("tooltip"));
const history = new Map(); // lowercased name -> result

const pct = (n) => `${Math.round(n * 100)}%`;

function setStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.classList.toggle("error", isError);
}

function verdictText(r) {
  const top = r[r.verdict];
  if (r.confidence < 0.3) return `Barely food-shaped, but leaning ${r.verdict}`;
  if (top > 0.8) return `Definitely a ${r.verdict}`;
  if (top > 0.55) return `Mostly a ${r.verdict}`;
  return `A borderline ${r.verdict}`;
}

function showResult(r) {
  resultCard.hidden = false;
  document.getElementById("emoji").textContent = EMOJI[r.verdict];
  document.getElementById("food-name").textContent = r.food;
  document.getElementById("verdict-text").textContent = verdictText(r);
  document.getElementById("reasoning").textContent = r.reasoning;
  for (const key of ["soup", "salad", "sandwich", "confidence"]) {
    const bar = resultCard.querySelector(`.bar.${key}`);
    bar.querySelector("i").style.width = pct(r[key]);
    bar.querySelector("span").textContent = pct(r[key]);
  }
  prism.select(r);
  renderHistory(r.food.toLowerCase());
}

function renderHistory(activeKey) {
  historyCard.hidden = history.size === 0;
  historyList.replaceChildren(
    ...[...history.entries()].reverse().map(([key, r]) => {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = `${EMOJI[r.verdict]} ${r.food}`;
      b.classList.toggle("active", key === activeKey);
      b.addEventListener("click", () => showResult(r));
      li.append(b);
      return li;
    })
  );
}

function explain(r) {
  const parts = {
    soup: "mostly liquid",
    salad: "solid pieces mixed together with nothing holding the rest",
    sandwich: "solid, with one part holding or wrapping the rest",
  };
  const base = r.confidence < 0.25
    ? "Close to a single ingredient, so it sits near the floor of the prism."
    : `Scored as ${parts[r.verdict]}.`;
  if (r.source === "similar") return `${base} (Based on “${r.similarTo}” from the food list.)`;
  if (r.source === "guess") return `${base} (Not in the food list, so this is a guess from the name.)`;
  if (r.source === "unknown") return "Not in the food list and the name gave no clues, so it's treated as a plain ingredient. Try a more specific name!";
  return base;
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const food = input.value.trim();
  if (!food) return;

  const key = food.toLowerCase();
  if (!history.has(key)) {
    const result = scoreFood(food);
    result.reasoning = explain(result);
    history.set(key, result);
    prism.addPoint(result);
  }
  showResult(history.get(key));
  setStatus("");
  input.select();
});
