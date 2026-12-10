// Offline scorer, based on the Dish Taxonomy rules (dishtaxonomy.com):
//   Soup     = the majority of the dish is fluid.
//   Sandwich = solid, and one ingredient supports / wraps / surrounds the others.
//   Salad    = solid, and the ingredients are combined without one holding the rest.
//   Ingredient (the center/floor) = a single thing, not really a "dish" yet.
//
// Every food is described by three traits, each 0..1:
//   liquid  how much of it is fluid as served (tomato bisque 1, cereal 0.5, toast 0)
//   held    how much one part holds/wraps the rest (burrito 1, pizza 0.6, fruit salad 0)
//   dish    how much of a combined dish it is (salt 0, apple 0.1, lasagna 1)
//
// Lookup order: food list -> known food inside the name -> words in the name
//               -> Wikipedia's description -> treat as a plain ingredient.

import { FOODS, normalizeName } from "./foods.js";

export function traitsToScores({ liquid, held, dish }) {
  // Dish Taxonomy puts a lone "Ingredient" at the center of the triangle,
  // so the less of a dish something is, the more it's pulled toward 1/3 each.
  const toCenter = (w) => dish * w + (1 - dish) / 3;
  const soup = toCenter(liquid);
  const sandwich = toCenter((1 - liquid) * held);
  const salad = toCenter((1 - liquid) * (1 - held));
  const scores = { soup, salad, sandwich };
  const verdict = Object.keys(scores).reduce((a, b) => (scores[b] > scores[a] ? b : a));
  return { ...scores, confidence: dish, verdict };
}

// Word patterns and the traits they suggest. Used on the food's name, and on
// Wikipedia's description (where the earliest match wins, since descriptions
// usually start with what the thing is: "Pho is a Vietnamese soup...").
const KEYWORDS = [
  // sandwich family
  [/sandwich|burger|\bsub\b|hoagie|\bhero\b|panini|\bmelt\b|slider|bagel|toast|\bclub\b|\bblt\b|gyro|kebab|shawarma|\bpita\b/, { liquid: 0, held: 0.95, dish: 0.85 }],
  [/wrap|burrito|taco|quesadilla|enchilada|tortilla|crepe|\broll\b|egg roll|spring roll|sushi|onigiri|dumpling|gyoza|\bbao\b|\bbuns?\b|empanada|samosa|calzone|pierogi|ravioli|\bpie\b|pasty|\btart\b|strudel|wellington|hot ?pocket|turnover|pocket|stuffed|filled|pastry|\bpatty\b/, { liquid: 0.05, held: 0.9, dish: 0.8 }],
  [/pizza|flatbread|nacho|bruschetta|crostini|tostada|open.faced|pancake|fritter|flat ?cake/, { liquid: 0, held: 0.55, dish: 0.75 }],
  // soup family
  [/soup|bisque|chowder|broth|consomm|bouillon|gazpacho|borscht|\bpho\b|ramen|laksa|udon|miso|gumbo|minestrone/, { liquid: 0.95, held: 0, dish: 0.9 }],
  [/stew|chili|curry|goulash|\bragu|ragout|stroganoff|bourguignon|tagine|\bdal\b|daal|congee|porridge|oatmeal|grits|risotto|fondue|\bdip\b|queso|gravy|braised|sauce/, { liquid: 0.6, held: 0, dish: 0.85 }],
  [/smoothie|shake|juice|latte|coffee|\btea\b|cocoa|\bmilk\b|soda|lemonade|cocktail|\bpunch\b|beverage|\bdrink\b|liqueur|\bwine\b|\bbeer\b/, { liquid: 1, held: 0, dish: 0.4 }],
  [/cereal|granola|parfait|sundae|\bfloat\b|pudding|custard/, { liquid: 0.45, held: 0, dish: 0.75 }],
  // salad family
  [/salad|slaw|\bbowl\b|poke|ceviche|salsa|platter|\bboard\b|charcuterie|stir.fr|fried rice|rice dish|noodle dish|\bhash\b|scramble|medley|\bmix\b|trail mix|pasta|noodle|spaghetti|\bmac\b|casserole|skewer/, { liquid: 0.05, held: 0, dish: 0.85 }],
];

// A thing Wikipedia calls a dish/food, but no word above says what shape it is.
const GENERIC_DISH = { liquid: 0.1, held: 0.2, dish: 0.7 };
const SINGLE_INGREDIENT = { liquid: 0, held: 0, dish: 0.1 };

const FOOD_WORDS = /\b(dish|dishes|foods?|cuisine|snacks?|desserts?|sweets?|confection(ery)?|meal|breads?|pastry|pastries|cakes?|cookies?|biscuits?|cand(y|ies)|sauces?|condiment|beverages?|drinks?|soups?|stews?|salads?|sandwich(es)?|fruits?|vegetables?|cheeses?|sausages?|delicacy|appetizers?|breakfast|eaten|cooked|baked|fried|edible|recipe|pancakes?|dumplings?|noodles?|rice|meat|curry|porridge)\b/;
const NOT_FOOD = /\b(born|died|album|song|film|band|singer|actor|actress|politician|footballer|company|brand of|video game|television|novel|village|town|city|county|river)\b/;

function earliestMatch(text) {
  let best = null;
  for (const [pattern, traits] of KEYWORDS) {
    const m = pattern.exec(text);
    if (m && (!best || m.index < best.index)) best = { index: m.index, traits };
  }
  return best && best.traits;
}

function nameKeywordTraits(name) {
  for (const [pattern, traits] of KEYWORDS) if (pattern.test(name)) return traits;
  return null;
}

/** Score using only what's built in. Always answers; source says how sure it is. */
export function scoreFood(rawName) {
  const food = rawName.trim();
  const name = normalizeName(food);

  if (FOODS[name]) return { food, source: "list", ...traitsToScores(FOODS[name]) };

  // A known food named inside the query, as whole words ("spicy tuna roll" -> "tuna roll").
  const words = ` ${name} `;
  const partial = Object.keys(FOODS)
    .filter((k) => k.length >= 3 && words.includes(` ${k} `))
    .sort((a, b) => b.length - a.length)[0];
  if (partial) return { food, source: "similar", similarTo: partial, ...traitsToScores(FOODS[partial]) };

  const guess = nameKeywordTraits(name);
  if (guess) return { food, source: "guess", ...traitsToScores(guess) };

  return { food, source: "unknown", ...traitsToScores(SINGLE_INGREDIENT) };
}

// ---- Wikipedia fallback -------------------------------------------------------
// Free public API, no key, allows calls from any website (origin=*).

async function searchWikipedia(query) {
  const url =
    "https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*" +
    "&generator=search&gsrlimit=1&gsrsearch=" + encodeURIComponent(query) +
    "&prop=extracts|description&exintro=1&explaintext=1&exsentences=2&redirects=1";
  const res = await fetch(url);
  if (!res.ok) return null;
  const page = Object.values((await res.json()).query?.pages ?? {})[0];
  if (!page?.extract) return null;
  const text = normalizeName(`${page.description ?? ""}. ${page.extract}`);
  // Judge "is this a food?" on the short description when there is one
  // ("Filled bread pocket"), else the first sentence. The full extract is too
  // loose: an article about chairs can still mention a kitchen or a meal.
  const desc = normalizeName(page.description ?? "");
  const judged = desc || normalizeName(page.extract.split(". ")[0]);
  const looksLikeFood =
    (FOOD_WORDS.test(judged) || earliestMatch(judged) !== null) && !NOT_FOOD.test(judged);
  if (!looksLikeFood) return null;
  return {
    title: page.title,
    url: `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, "_"))}`,
    summary: page.description || page.extract.split(". ")[0],
    text,
  };
}

/**
 * Look a food up on Wikipedia and score its description.
 * Returns null if nothing food-like was found or the request failed.
 */
export async function scoreFromWikipedia(rawName) {
  const food = rawName.trim();
  try {
    // Plain name first; if that finds something that isn't food, try again as a dish.
    const page = (await searchWikipedia(food)) ?? (await searchWikipedia(`${food} dish`));
    if (!page) return null;
    const traits = earliestMatch(page.text) ?? GENERIC_DISH;
    return { food, source: "wikipedia", wiki: page, ...traitsToScores(traits) };
  } catch {
    return null; // offline, blocked, etc.: caller falls back to the built-in guess
  }
}
