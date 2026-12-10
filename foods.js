// Built-in food list. Each entry: [liquid, held, dish], all 0..1 (see score.js).
// Add your own: lowercase name, then the three numbers.
// More foods live in data/, grouped by cuisine; this file merges them all.
import europeAmericas from "./data/europe-americas.js";
import asiaEast from "./data/asia-east.js";
import world from "./data/world.js";
import sweetsSnacksBasics from "./data/sweets-snacks-basics.js";

const RAW = {
  // ---- Classic soups
  "tomato soup": [1, 0, 0.85],
  "tomato bisque": [1, 0, 0.9],
  "chicken noodle soup": [0.85, 0, 0.95],
  "french onion soup": [0.8, 0.1, 0.95],
  "clam chowder": [0.9, 0, 0.95],
  "bread bowl clam chowder": [0.7, 0.6, 1],
  "minestrone": [0.85, 0, 0.95],
  "gazpacho": [1, 0, 0.85],
  "miso soup": [0.95, 0, 0.8],
  "pho": [0.85, 0, 0.95],
  "ramen": [0.8, 0, 0.95],
  "borscht": [0.95, 0, 0.9],
  "broth": [1, 0, 0.4],
  "matzo ball soup": [0.85, 0, 0.9],
  "wonton soup": [0.8, 0.15, 0.95],
  "gumbo": [0.75, 0, 0.95],

  // ---- Soup-salad middle (stews, wet bowls)
  "stew": [0.55, 0, 0.95],
  "beef stew": [0.55, 0, 0.95],
  "boeuf bourguignon": [0.55, 0, 1],
  "chili": [0.55, 0, 0.95],
  "curry": [0.55, 0, 0.95],
  "risotto": [0.4, 0, 0.9],
  "oatmeal": [0.6, 0, 0.6],
  "congee": [0.75, 0, 0.75],
  "cereal": [0.5, 0, 0.75],
  "cereal with milk": [0.5, 0, 0.75],
  "mac and cheese": [0.3, 0, 0.85],
  "spaghetti": [0.25, 0, 0.85],
  "spaghetti and meatballs": [0.25, 0, 0.9],
  "lasagna": [0.2, 0.55, 1],
  "pot pie": [0.45, 0.8, 1],
  "fondue": [0.8, 0, 0.7],
  "salsa": [0.35, 0, 0.8],
  "guacamole": [0.2, 0, 0.75],
  "hummus": [0.15, 0, 0.6],
  "smoothie": [1, 0, 0.5],
  "milkshake": [1, 0, 0.5],
  "ice cream": [0.35, 0, 0.3],
  "ice cream sundae": [0.3, 0, 0.75],
  "jello": [0.5, 0, 0.2],
  "yogurt parfait": [0.35, 0, 0.75],
  "coffee": [1, 0, 0.2],
  "tea": [1, 0, 0.15],
  "water": [1, 0, 0],

  // ---- Classic salads
  "caesar salad": [0.05, 0, 1],
  "garden salad": [0.05, 0, 0.95],
  "greek salad": [0.05, 0, 1],
  "cobb salad": [0.05, 0, 1],
  "fruit salad": [0.05, 0, 0.9],
  "potato salad": [0.1, 0, 0.9],
  "pasta salad": [0.08, 0, 0.9],
  "egg salad": [0.1, 0, 0.85],
  "tuna salad": [0.1, 0, 0.85],
  "coleslaw": [0.12, 0, 0.85],
  "caprese": [0.05, 0.15, 0.85],
  "poke bowl": [0.08, 0, 0.95],
  "burrito bowl": [0.05, 0, 0.95],
  "ceviche": [0.3, 0, 0.9],
  "stir fry": [0.1, 0, 0.9],
  "fried rice": [0, 0, 0.9],
  "trail mix": [0, 0, 0.6],
  "popcorn": [0, 0, 0.3],
  "nachos": [0.05, 0.35, 0.95],
  "charcuterie board": [0, 0.1, 0.8],
  "cheese plate": [0, 0, 0.6],
  "breakfast hash": [0.05, 0, 0.85],
  "scrambled eggs": [0.1, 0, 0.4],
  "omelette": [0, 0.7, 0.8],
  "pancakes": [0.05, 0.2, 0.6],
  "waffles": [0, 0.2, 0.6],

  // ---- Salad-sandwich middle (open, loosely held)
  "pizza": [0, 0.6, 1],
  "pizza slice": [0, 0.65, 1],
  "flatbread": [0, 0.55, 0.85],
  "bruschetta": [0, 0.6, 0.85],
  "avocado toast": [0, 0.65, 0.85],
  "toast": [0, 0.6, 0.35],
  "tostada": [0, 0.6, 0.9],
  "cheesecake": [0, 0.5, 0.75],
  "sushi": [0, 0.85, 0.9],
  "nigiri": [0, 0.7, 0.8],
  "deviled eggs": [0, 0.75, 0.75],
  "stuffed peppers": [0.05, 0.85, 0.9],
  "kebab": [0, 0.7, 0.85],

  // ---- Classic sandwiches
  "sandwich": [0, 1, 0.9],
  "blt": [0, 1, 1],
  "grilled cheese": [0, 1, 0.75],
  "peanut butter and jelly": [0, 1, 0.8],
  "pb&j": [0, 1, 0.8],
  "club sandwich": [0, 1, 1],
  "reuben": [0, 1, 1],
  "philly cheesesteak": [0, 1, 1],
  "banh mi": [0, 1, 1],
  "cuban sandwich": [0, 1, 1],
  "sloppy joe": [0.15, 0.95, 1],
  "french dip": [0.3, 0.9, 1],
  "lobster roll": [0, 0.95, 0.95],
  "breakfast sandwich": [0, 1, 0.95],
  "croque monsieur": [0, 1, 0.95],
  "sub": [0, 1, 1],
  "panini": [0, 1, 0.95],
  "hamburger": [0, 1, 1],
  "burger": [0, 1, 1],
  "cheeseburger": [0, 1, 1],
  "hot dog": [0, 0.95, 0.9],
  "corn dog": [0, 1, 0.8],
  "taco": [0, 0.9, 0.95],
  "burrito": [0.05, 1, 1],
  "quesadilla": [0, 1, 0.85],
  "wrap": [0, 1, 0.95],
  "gyro": [0, 0.95, 1],
  "falafel wrap": [0, 1, 1],
  "pita": [0, 0.5, 0.3],
  "bagel with cream cheese": [0, 0.9, 0.7],
  "ice cream sandwich": [0, 1, 0.8],
  "oreo": [0, 1, 0.7],
  "pop tart": [0, 1, 0.75],
  "pop-tart": [0, 1, 0.75],
  "dumpling": [0.05, 1, 0.85],
  "dumplings": [0.05, 1, 0.85],
  "soup dumpling": [0.4, 1, 0.95],
  "xiao long bao": [0.4, 1, 0.95],
  "empanada": [0, 1, 0.9],
  "samosa": [0, 1, 0.9],
  "egg roll": [0, 1, 0.9],
  "spring roll": [0, 1, 0.85],
  "calzone": [0, 1, 1],
  "hot pocket": [0, 1, 0.85],
  "ravioli": [0.15, 0.95, 0.85],
  "pie": [0.1, 0.9, 0.85],
  "apple pie": [0.1, 0.9, 0.85],
  "beef wellington": [0.15, 1, 1],
  "wellington": [0.15, 1, 1],
  "pierogi": [0, 1, 0.85],
  "stuffed crust pizza": [0, 0.75, 1],
  "lettuce wrap": [0, 0.85, 0.85],
  "jelly donut": [0.05, 1, 0.65],
  "cupcake": [0, 0.4, 0.6],
  "cake": [0, 0.45, 0.7],

  // ---- Single ingredients (near the center floor)
  "salt": [0, 0, 0],
  "apple": [0, 0, 0.05],
  "banana": [0, 0.1, 0.05],
  "carrot": [0, 0, 0.05],
  "bread": [0, 0, 0.1],
  "rice": [0, 0, 0.1],
  "steak": [0, 0, 0.15],
  "egg": [0.1, 0.2, 0.1],
  "cheese": [0, 0, 0.1],
  "chocolate": [0, 0, 0.15],
  "jelly bean": [0, 0, 0.1],
};

/** Lowercase, strip accents (pho = phở), collapse spaces. */
export function normalizeName(s) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

// The core list above, then the larger lists in data/. Later files don't
// override the core list, so the hand-tuned entries here always win.
const ALL = [RAW, europeAmericas, asiaEast, world, sweetsSnacksBasics];

export const FOODS = {};
for (const list of ALL) {
  for (const [name, [liquid, held, dish]] of Object.entries(list)) {
    const key = normalizeName(name);
    if (!(key in FOODS)) FOODS[key] = { liquid, held, dish };
  }
}
