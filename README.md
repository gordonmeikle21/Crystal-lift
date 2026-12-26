# Crystal Lift — 2-Day Compound Workout Companion (PWA)

A zero-dependency, offline-first mobile Progressive Web App tailored specifically to **Crystal's 2-Day Compound Workout Routine** (Workouts A & B).

## Features
- **Tailored 2-Day Program (Workout A & B):** Recommends the next alternating workout with 48–72 hr recovery spacing cues.
- **Fast Gym Logging:** Pure direct numeric inputs for weight (kg) and reps (auto-select on tap, Set 1 weight carries forward to remaining sets), quick RIR chips, and per-exercise notes.
- **Custom Barbell & Plate Calculator:** Pre-configured for a **0 kg lightweight custom bar** with **1 kg, 2 kg, and 3 kg plates** (editable in Settings).
- **Optional Warm-Up & Solo Safety Setup:** Collapsible auto-scaled warm-up ramp/feeler sets and one-tap rack safety standards (J-cups, safety pins, arch test, collars).
- **Smart 2–3 Min Rest Timer:** Auto-starts when a set is checked off — gentle chime & vibration at `2:00` (*"Ready when you are"*), firm chime at `3:00` (*"Start next set"*), flat `2:00` for rows, timestamp-accurate across screen locks, plus Screen Wake Lock.
- **Smart Exercise Transition:** Celebrates completing Set 4 with total reps, volume, and Double Progression status, then smoothly advances to the next lift.
- **Double Progression Coach & Analytics:** Auto-detects when all 4 working sets hit the rep ceiling and recommends the next kg jump, with interactive SVG lift charts, chronological history, and the **Weekly Fractional Volume** breakdown (1.0 Direct / 0.5 Indirect across all 8 muscle groups).
- **Offline-First + Google Sheets Sync:** Saves locally first and syncs completed workouts directly into Crystal's `Weekly Workout Log` tab via Google Apps Script (filling Weeks 1–4 and automatically appending Week 5+ with formulas intact).

## Preview Locally on Windows (No Node.js Required)
Run the included PowerShell server:
```powershell
powershell -ExecutionPolicy Bypass -File .\preview-server.ps1
```
Then open `http://localhost:4173` in Chrome/Edge (toggle Device Toolbar `F12 -> Ctrl+Shift+M` for mobile view).

## Put It on Crystal's Phone (Free Hosting — 30 Seconds)
Because this PWA requires zero build step, you can deploy the entire `crystal-lift` folder directly:
- **Netlify Drop:** Go to `https://app.netlify.com/drop` and drag-and-drop the `crystal-lift` folder.
- **GitHub Pages:** Push the folder to a GitHub repo and enable Pages on `main` root.

Once hosted on HTTPS, open the link on Crystal's phone:
- **iPhone (Safari):** Tap **Share → Add to Home Screen**
- **Android (Chrome):** Tap **Menu (⋮) → Install app / Add to Home screen**

## Connect Google Sheets Sync (60 Seconds)
1. Open Crystal's Google Sheet (`Crystal's 2-Day Compound Workout Routine`).
2. Go to **Extensions → Apps Script**.
3. Replace the default code with `google-apps-script/Code.gs` and click **Save**.
4. Click **Deploy → New deployment → Web app**.
   - **Execute as:** Me
   - **Who has access:** Anyone
5. Copy the `/exec` Web App URL and paste it in the app under **Settings → Google Sheets Sync → Save & Test**.
