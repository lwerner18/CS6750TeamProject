# aisle — Smart Cart 024 Interactive First-Person Store Simulation

A zero-dependency, browser-runnable **First-Person 3D grocery shopping simulation** designed to showcase and usability-test the **aisle · Smart Cart 024** handlebar interface inside **Greenway Market (Riverside)**.

## How It Works

1. **Scan list**: At the store entrance, scan the sample paper grocery list using the animated `LIST SCANNER` viewfinder.
2. **Review my list**: Check matched items, remove items, quick-add from Greenway Market's catalog, or type custom items, then click **Start shopping in store →**.
3. **Push the cart through Greenway Market (3D)**:
   - **`W A S D` or Arrow keys** (or the on-screen steering pad) push and steer your shopping cart through the aisles; **click & drag** to steer/look left and right.
   - Your **handlebar-mounted `aisle` tablet** stays live right on the dark-green handlebar — tap any item in `My grocery list` (or pin on the map) to compute the dotted walkway route and view its exact **Bay**, **Tier**, and **LOOK FOR** details as your blue `A` + facing cone moves in real time.
   - Press **`Tab`** (or click **Zoom tablet**) anytime to bring the screen up close.
4. **One-click / `E` item pickup straight into the cart**:
   - Push your cart up to an item's bay and press **`E`** (or click the shelf/prompt) to immediately drop the item right into your visible wire shopping cart basket.
   - Tick each item off on the `aisle` cart screen as you pack it (or enable auto-tick in **Test controls**).
5. **Check out & view telemetry**:
   - Push your cart to **Checkouts** at the front of the store and press **`E`** to verify items found, screen ticks, trip time, cart distance pushed, and export **JSON / CSV** usability logs.

## URL Parameters

- `?preset=fresh` — Starts at the entrance on **Scan list** with the 6-item sample list *(default)*.
- `?preset=midshop` — Starts directly inside the 3D store on **Store map** with Bananas & Avocados already in the wire cart.
- `?preset=large` — Loads a 10-item weekly trip across all aisles.

## Running Locally

```bash
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).

## Publishing on GitHub Pages

1. Push this repo to GitHub (`main` branch).
2. Go to **Settings → Pages** and set **Source** to **GitHub Actions** (uses `.github/workflows/pages.yml`).
3. Share the live browser link (`https://<username>.github.io/aisle-smart-cart/`) with your testers.
