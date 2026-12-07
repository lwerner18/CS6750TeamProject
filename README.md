# aisle — Smart Cart 024 Interactive Browser Simulation

An interactive, zero-dependency browser prototype of the **aisle** smart shopping cart interface for **Greenway Market (Riverside)**, designed for usability testing and stakeholder demos.

## Features

- **Scan list view**: Animated paper grocery list scanner matching the Figma prototype, with item-by-item scan feedback.
- **Review my list**: Inspect matched store items, remove items, pick additional Greenway Market items across Produce, Bakery, Dairy, and Aisles 01–06, or type custom items.
- **Interactive store map**:
  - Tap any item in the grocery list or pin on the map to highlight its shelf location, bay/tier detail, and visual cue (`LOOK FOR`).
  - Live orthogonal shortest-path routing around store aisles (`Dijkstra` over the Greenway Market walkway graph).
  - Tick/untick checkboxes to pack items in the cart with live progress and synced pin checkmarks.
  - **Simulated cart movement**: Click any store walkway or drag the blue `A` (`You`) marker to move the cart through the store and watch routes dynamically update.
  - Automatic checkout routing once every item on the list is packed.
- **Usability testing controls** *(collapsed in the bottom-right corner outside the tablet bezel)*:
  - Switch starting scenarios (`Start at scan`, `Mid-shop (2/6)`, `10-item trip`).
  - Toggle auto-moving the cart when ticking items, or toggle the physical cart bezel frame.
  - Export local timestamped interaction logs as **JSON** or **CSV** (100% client-side, no external analytics).

## URL Parameters for Sending Specific Test Scenarios

Once hosted (for example on GitHub Pages), you can link testers directly into a scenario:

- `?preset=fresh` — Starts on **Scan list** with the 6-item sample list *(default)*.
- `?preset=midshop` — Starts directly on **Store map** with Bananas & Avocados already packed.
- `?preset=large` — Loads a 10-item trip spanning every aisle in Greenway Market.
- `?view=map` / `?view=review` / `?view=scan` — Opens a specific screen directly.
- `?frame=0` — Hides the physical cart handlebar & bezel (useful for full-screen tablet testing).

## Running Locally

No build tools or `npm install` required. Start any static HTTP server from the repo root:

```bash
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).

## Publishing a Shareable Browser Link via GitHub Pages

1. Push this repository to GitHub (e.g. `lwerner18/aisle-smart-cart`).
2. In your repository on GitHub, open **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **GitHub Actions** (the included `.github/workflows/pages.yml` deploys automatically on every push to `main`).
4. Share the generated URL (`https://<username>.github.io/aisle-smart-cart/`) with your testers.
