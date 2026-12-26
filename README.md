# Crystal Lift — 2-Day Compound Workout Companion

A clean, zero-dependency, offline-first mobile PWA tailored to **Crystal's 2-Day Compound Workout Routine** (Workouts A & B).

## Architecture (Only 6 Root Files + `icons/`)
- `index.html` — PWA shell & shared SVG icon sprites
- `app.css` — Mobile-first obsidian dark / ocean-teal light design system
- `app.js` — Unified workout engine, Double Progression coach, plate calculator, smart rest timer, SVG charts, and UI views
- `manifest.json` & `sw.js` — Full installable offline PWA support
- `.nojekyll` — Direct static hosting on GitHub Pages

## Upload to GitHub & Install on Phone
1. Upload the files in this folder to the root of your GitHub repository.
2. In GitHub, open **Settings → Pages** → **Deploy from a branch** → **`main`** / **`/ (root)`** → **Save**.
3. Open `https://<your-username>.github.io/<repo-name>/` on your phone:
   - **iPhone (Safari):** Tap **Share (↑) → Add to Home Screen**
   - **Android (Chrome):** Tap the in-app **Install** button (or **⋮ → Install app / Add to Home screen**)

## Local Preview on Windows (No Node.js Needed)
```powershell
powershell -ExecutionPolicy Bypass -File .\preview-server.ps1
```
Then open `http://localhost:4173/`.
