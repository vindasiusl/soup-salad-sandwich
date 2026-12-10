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

import { FOODS } from "./foods.js";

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

// Name-based guessing for foods that aren't in the list. Checked in order,
// so more specific words come first ("ice cream sandwich" before "cream").
const KEYWORDS = [
  // sandwich family
  [/sandwich|burger|sub\b|hoagie|hero\b|panini|melt\b|slider|bagel|toast|club\b|blt|gyro|kebab|shawarma|pita/, { liquid: 0, held: 0.95, dish: 0.85 }],
  [/wrap|burrito|taco|quesadilla|enchilada|tortilla|crepe|roll\b|egg roll|spring roll|sushi|onigiri|dumpling|gyoza|bao|bun\b|empanada|samosa|calzone|pierogi|ravioli|pie\b|pasty|tart\b|strudel|wellington|hot ?pocket/, { liquid: 0.05, held: 0.9, dish: 0.8 }],
  [/pizza|flatbread|nacho|bruschetta|crostini|tostada|open.faced/, { liquid: 0, held: 0.6, dish: 0.8 }],
  // soup family
  [/soup|bisque|chowder|broth|consomm|bouillon|gazpacho|borscht|pho\b|ramen|laksa|udon|miso|gumbo|minestrone/, { liquid: 0.95, held: 0, dish: 0.9 }],
  [/stew|chili|curry|goulash|ragu|ragout|stroganoff|bourguignon|tagine|dal\b|daal|congee|porridge|oatmeal|grits|risotto|fondue|dip\b|queso|gravy/, { liquid: 0.6, held: 0, dish: 0.85 }],
  [/smoothie|shake|juice|latte|coffee|tea\b|cocoa|milk|soda|lemonade|cocktail|punch\b/, { liquid: 1, held: 0, dish: 0.4 }],
  [/cereal|granola|parfait|sundae|float\b/, { liquid: 0.45, held: 0, dish: 0.75 }],
  // salad family
  [/salad|slaw|bowl|poke|ceviche|salsa|platter|board\b|charcuterie|stir.fry|fried rice|hash\b|scramble|medley|mix\b|trail mix|pasta|noodle|spaghetti|mac/, { liquid: 0.05, held: 0, dish: 0.85 }],
];

const SINGLE_INGREDIENT = { liquid: 0, held: 0, dish: 0.1 };

/** Look a food up: exact match, then partial match, then keyword guess. */
export function scoreFood(rawName) {
  const name = rawName.trim().toLowerCase().replace(/\s+/g, " ");

  if (FOODS[name]) return { food: rawName.trim(), source: "list", ...traitsToScores(FOODS[name]) };

  // Partial match against the list, preferring the longest known name inside the query
  // (so "spicy tuna roll" finds "tuna roll", not "roll").
  const partial = Object.keys(FOODS)
    .filter((k) => name.includes(k) || k.includes(name))
    .sort((a, b) => b.length - a.length)[0];
  if (partial && partial.length >= 3) {
    return { food: rawName.trim(), source: "similar", similarTo: partial, ...traitsToScores(FOODS[partial]) };
  }

  for (const [pattern, traits] of KEYWORDS) {
    if (pattern.test(name)) return { food: rawName.trim(), source: "guess", ...traitsToScores(traits) };
  }

  return { food: rawName.trim(), source: "unknown", ...traitsToScores(SINGLE_INGREDIENT) };
}
