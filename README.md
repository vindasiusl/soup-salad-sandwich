# Soup · Salad · Sandwich

Type any food and see where it lands in a 3D soup / salad / sandwich prism.
Runs entirely in the browser: no API key, no server.

Scoring follows the [Dish Taxonomy](https://dishtaxonomy.com/) rules: every food gets three traits
(`liquid`, `held`, `dish`), and [score.js](score.js) turns them into weights.

- About 2,400 pre-scored foods: a hand-tuned core list in [foods.js](foods.js), plus larger lists
  by cuisine in [data/](data/). Accents don't matter ("pho" finds "phở").
- Foods not in the list are guessed from words in their name ("lobster bisque" → soup).
- If the name gives no clue, the page reads the food's short description from Wikipedia's free
  public API and scores that ("Runza: filled bread pocket" → sandwich).

## Preview locally

```
npm start
```

Then open http://localhost:3000.

## Publish with GitHub Pages

1. Create a new **public** repository on github.com named `soup-salad-sandwich` (no README).
2. Push this folder to it:
   ```
   git remote add origin https://github.com/<your-username>/soup-salad-sandwich.git
   git push -u origin main
   ```
3. On GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, pick `main` and `/ (root)`, then **Save**.
4. After a minute the site is live at `https://<your-username>.github.io/soup-salad-sandwich/`. Share that link.

To add foods, edit `foods.js`, commit, and push; Pages updates automatically.
