import { createPrism } from "./prism.js";
import { scoreFood, scoreFromWikipedia } from "./score.js";
import { normalizeName } from "./foods.js";

const EMOJI = { soup: "🍲", salad: "🥗", sandwich: "🥪" };
// Plain ingredients sit near the middle, where the three scores nearly tie.
const emojiFor = (r) => (r.confidence < 0.25 ? "🧂" : EMOJI[r.verdict]);

const form = document.getElementById("search");
const input = document.getElementById("food");
const button = form.querySelector("button");
const statusEl = document.getElementById("status");
const resultCard = document.getElementById("result");
const reasoningEl = document.getElementById("reasoning");
const historyCard = document.getElementById("history-card");
const historyList = document.getElementById("history");

const prism = createPrism(document.getElementById("prism"), document.getElementById("tooltip"));
const history = new Map(); // normalized name -> result

const pct = (n) => `${Math.round(n * 100)}%`;

function setStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.classList.toggle("error", isError);
}

function verdictText(r) {
  const top = r[r.verdict];
  if (r.confidence < 0.25) return "More an ingredient than a dish";
  if (top > 0.8) return `Definitely a ${r.verdict}`;
  if (top > 0.55) return `Mostly a ${r.verdict}`;
  return `A borderline ${r.verdict}`;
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
  switch (r.source) {
    case "similar": return `${base} (Based on “${r.similarTo}” from the food list.)`;
    case "guess": return `${base} (Not in the food list, so this is a guess from the name.)`;
    case "wikipedia": return `${base} Not in the food list, so this is scored from Wikipedia: “${r.wiki.summary}”.`;
    case "unknown": return "Not in the food list or on Wikipedia, so it's treated as a plain ingredient. Try a more specific name!";
    default: return base;
  }
}

function showResult(r) {
  resultCard.hidden = false;
  document.getElementById("emoji").textContent = emojiFor(r);
  document.getElementById("food-name").textContent = r.food;
  document.getElementById("verdict-text").textContent = verdictText(r);

  reasoningEl.textContent = explain(r);
  if (r.wiki) {
    const link = document.createElement("a");
    link.href = r.wiki.url;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = `Read “${r.wiki.title}” on Wikipedia`;
    reasoningEl.append(document.createElement("br"), link);
  }

  for (const key of ["soup", "salad", "sandwich", "confidence"]) {
    const bar = resultCard.querySelector(`.bar.${key}`);
    bar.querySelector("i").style.width = pct(r[key]);
    bar.querySelector("span").textContent = pct(r[key]);
  }
  prism.select(r);
  renderHistory(normalizeName(r.food));
}

function renderHistory(activeKey) {
  historyCard.hidden = history.size === 0;
  historyList.replaceChildren(
    ...[...history.entries()].reverse().map(([key, r]) => {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = `${emojiFor(r)} ${r.food}`;
      b.classList.toggle("active", key === activeKey);
      b.addEventListener("click", () => showResult(r));
      li.append(b);
      return li;
    })
  );
}

async function classify(food) {
  const result = scoreFood(food);
  if (result.source !== "unknown") return result;

  // Not in the list and no clue in the name: ask Wikipedia what it is.
  setStatus(`Looking up “${food}” on Wikipedia…`);
  return (await scoreFromWikipedia(food)) ?? result;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const food = input.value.trim();
  if (!food) return;

  const key = normalizeName(food);
  if (!history.has(key)) {
    button.disabled = true;
    const result = await classify(food);
    button.disabled = false;
    history.set(key, result);
    prism.addPoint(result);
  }
  showResult(history.get(key));
  setStatus("");
  input.select();
});
