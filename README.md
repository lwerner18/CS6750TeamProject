# aisle — Smart Cart 024 Interactive First-Person Store Simulation

A zero-dependency, browser-runnable **First-Person 3D grocery shopping simulation** for usability testing the **aisle · Smart Cart 024** interface inside **Greenway Market (Riverside)**.

Testers physically push their shopping cart through a 3D supermarket, use the handlebar-mounted `aisle` tablet to locate items, browse stocked shelf tiers with realistic distractor brands, drop groceries into their cart basket, tick items off on the screen, and check out at the front lanes.

## How the Real-Life Shopping Flow Works

1. **Scan list**: At the store entrance, scan the paper grocery list using the animated `LIST SCANNER` viewfinder.
2. **Review my list**: Check the matched items, remove anything unwanted, quick-add from Greenway Market's catalog, or type custom items, then click **Start shopping in store →**.
3. **Push the cart through Greenway Market (3D)**:
   - **`W A S D` or Arrow keys** (or the on-screen steering pad) push and steer the cart smoothly around shelves.
   - **Click & drag** the 3D view to look/steer left and right.
   - Your **handlebar-mounted `aisle` tablet** stays live below your wire cart basket — showing your blue `A` (`You`) marker, live directional facing cone, and dynamically recalculating dotted walkway route as you move.
   - Press **`Tab`** (or click **Expand tablet**) anytime to bring the tablet up close.
4. **Browse shelves & pick real products**:
   - Pull up next to **Produce P1/P2**, **Bakery B1**, **Dairy D1**, or **Aisles 01–06** and press **`E`** (or click the shelf/prompt) to open a close-up of the shelf tiers (`Top tier`, `Eye level`, `Middle tier`, `Lower shelf`).
   - Shelves include realistic neighboring distractor products (e.g., *Chickpea penne* vs. the *Blue bronze-die box* at *Eye level*), so testers genuinely rely on the smart cart's **Bay**, **Tier**, and **LOOK FOR** cues.
   - Clicking an item drops it into your physical wire basket; testers tick the box on the smart cart screen themselves (just like in real life), or researchers can enable auto-tick in **Test controls**.
5. **Check out & view usability report**:
   - Push the cart to **Checkouts** at the front of the store and press **`E`** to ring up everything in your physical basket.
   - Displays list accuracy (`found / missed / wrong items`), tablet checklist sync, total trip time, cart distance pushed (meters), and **JSON / CSV** telemetry export.

## URL Parameters for User Studies

- `?preset=fresh` — Starts at the entrance on **Scan list** with the 6-item sample list *(default)*.
- `?preset=midshop` — Starts directly inside the 3D store on **Store map** with Bananas & Avocados already in the basket.
- `?preset=large` — Loads a 10-item weekly trip spanning every aisle.

## Running Locally

No build tools or `npm install` needed:

```bash
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).

## Publishing on GitHub Pages

1. Push this repo to GitHub (`main` branch).
2. Go to **Settings → Pages** and set **Source** to **GitHub Actions** (uses `.github/workflows/pages.yml`).
3. Send the live browser link (`https://<username>.github.io/aisle-smart-cart/`) to your testers.
