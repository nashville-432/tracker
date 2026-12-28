# Complete Copy & Theme Index (`TEXT_INDEX.md`)

Exact file paths, line numbers, and current user-visible text across **all** tabs, modals, and theme tokens in RNSIT Campus Navigator.

> **Interactive Prototypes:** `mech-prototype.html` (`MECH`) and `cy-prototype.html` (`CY`) are embedded verbatim via same-tab `<iframe>` inside `#view-floor` with a `"← Back to Campus Map"` bar.
>
> **Data Summary (`data/campus.json`):** 22 uppercase block codes (`CY`, `MECH`, `ADM`, `NB`, `MBA`, `PUC`, `AUDI`, `FC`, `MA`, `BH`, `GH`, `AI`, `ECE`, `IT`, `FGC`, `COM`, `LIB`, `AMPHI`, `PARK`, `SIC`, `COE`, `PE`) positioned to match the RNS Campus Master Plan layout. Interactive (`"Open Floor Plan"` button): `MECH`, `CY`, `ADM`. All other blocks show a compact description bubble only.
>
> **Data Summary (`data/timetables.json`):** 4 CSE-Cybersecurity sections (`CY-3A`, `CY-3B`, `CY-5A`, `CY-7A`) on the locked 55-minute bell schedule (`S1: 09:20–10:15`, `S2: 10:15–11:10`, Short Break `11:10–11:30`, `S3: 11:30–12:25`, `S4: 12:25–13:20`, Lunch Break `13:20–14:05`, `S5: 14:05–15:00`, `S6: 15:00–15:55`, `S7: 15:55–16:50`).
>
> **Floor Block Schemas:** `data/blocks/MECH.json`, `data/blocks/CY.json`, `data/blocks/NB.json`.

---

## 1. Color & Theme Tokens (`css/theme.css`)

Editing any hex code below updates **both** the landing page and **all** main app tabs simultaneously.

| File | Line | Token | Purpose | Value |
| :--- | :--- | :--- | :--- | :--- |
| `css/theme.css` | 7 | `--bg` | Page background (vintage parchment) | `#F3E1C0` |
| `css/theme.css` | 8 | `--surface` | Card surface (lighter parchment) | `#F7EAD0` |
| `css/theme.css` | 9 | `--surface-muted` | Muted secondary surface / table headers | `#E9D4AE` |
| `css/theme.css` | 10 | `--surface-alt` | Light brown structural tone | `#AA9378` |
| `css/theme.css` | 12 | `--primary` | Primary accent (active pill, pins, CTAs, compass ring) | `#A9C5BD` |
| `css/theme.css` | 13 | `--primary-hover` | Secondary accent (hover / secondary buttons) | `#9BB3AC` |
| `css/theme.css` | 14 | `--primary-soft` | Soft tint of primary accent | `#DCE8E4` |
| `css/theme.css` | 16 | `--border` | Borders, frames, contour/grid lines | `#967C78` |
| `css/theme.css` | 17 | `--text` | Primary text ink | `#3A2F2D` |
| `css/theme.css` | 18 | `--text-muted` | Muted secondary ink | `#594946` |

---

## 2. Top Nav & Landing Page (`index.html`)

| File | Line | Element / Role | Current Text |
| :--- | :--- | :--- | :--- |
| `index.html` | 6 | Document Title | `RNSIT Campus Navigator` |
| `index.html` | 20 | Unified Nav Pill 1 | `Overview` |
| `index.html` | 21 | Unified Nav Pill 2 | `Map` |
| `index.html` | 22 | Unified Nav Pill 3 | `Timetable` |
| `index.html` | 23 | Unified Nav Pill 4 | `Live Share` |
| `index.html` | 42 | Hero Left Heading | `RNSIT Campus Navigator` |
| `index.html` | 43 | Hero Left Body | `A direct field guide to campus blocks, floor plans, class schedules, and live peer locations.` |
| `index.html` | 47 | Scroll Feature 1 Heading | `Main Entrance & Campus Overview` |
| `index.html` | 48 | Scroll Feature 1 Body | `Start at the north-oriented map with all 22 uppercase block codes and hover-to-preview pins.` |
| `index.html` | 52 | Scroll Feature 2 Heading | `Mechanical Block (MECH) — Indoor Plans & 360°` |
| `index.html` | 53 | Scroll Feature 2 Body | `Browse floor layouts, labs, washrooms, and 360° corridor views right inside the browser.` |
| `index.html` | 57 | Scroll Feature 3 Heading | `Auditorium & Food Court (AUDI / FC)` |
| `index.html` | 58 | Scroll Feature 3 Body | `Filter campus amenities and toggle well-lit Night-Safety walkways after evening classes.` |
| `index.html` | 74 | Upright Map Label | `RNSIT Campus Map · North Up` |
| `index.html` | 81 | Hero Right Heading | `Scroll to Orient` |
| `index.html` | 82 | Hero Right Body | `As you scroll, the map rotates 180° toward the main entrance and highlights key campus zones before opening the CY-focused navigator.` |
| `index.html` | 87 | Final CTA Heading | `Let's walk through our campus` |
| `index.html` | 88 | Final CTA Button | `Enter Navigator` |

---

## 3. Campus Map View (`index.html` + `js/mapView.js`)

| File | Line | Element / Role | Current Text |
| :--- | :--- | :--- | :--- |
| `index.html` | 100 | Filter Chip 1 | `All` |
| `index.html` | 101 | Filter Chip 2 | `Academic` |
| `index.html` | 102 | Filter Chip 3 | `Amenities` |
| `index.html` | 103 | Night-Safety Toggle | `Night-Safety` |
| `index.html` | 108 | Legend Label 1 | `Priority (CY, MECH, NB)` |
| `index.html` | 112 | Legend Label 2 | `Map-only` |
| `js/mapView.js` | 84 | Missing Map Fallback | `Drop accurate campus-map.png in assets/` |
| `js/mapView.js` | 133 | Pin Bubble Action Button | `Open Floor Plan` |
| `js/mapView.js` | 134 | Pin Bubble Fallback Label | `Map-only block` |

---

## 4. Floor View & 360° Modal (`js/floorView.js` + `js/panoView.js` + `index.html`)

| File | Line | Element / Role | Current Text |
| :--- | :--- | :--- | :--- |
| `js/floorView.js` | 13–17 | Layer Filter Chips | `All`, `Washroom`, `Vending`, `Bin`, `Water`, `360° Spots` |
| `js/floorView.js` | 21–24 | Utility Pin Short Labels | `WC`, `VND`, `BIN`, `H2O` |
| `js/floorView.js` | 38 | Loading State | `Loading ${blockCode} floor plan…` |
| `js/floorView.js` | 50 | Error Back Button | `← Back to Campus Map` |
| `js/floorView.js` | 53 | Load Error Heading | `Could not load floor plan` |
| `js/floorView.js` | 68 | Floor Header Back Button | `← Back to Campus Map` |
| `js/floorView.js` | 73 | 3D Exterior Button | `3D Exterior` |
| `js/floorView.js` | 202 | Empty Floors Error | `No floors configured for this block.` |
| `js/floorView.js` | 211 | Missing Plan Image Fallback | `Drop ${floor.planImage} here` |
| `index.html` | 237 | Pano Modal Title | `Panorama View` |
| `index.html` | 239 | Pano Close Button | `Close (Esc)` |
| `index.html` | 246 | Pano Fallback Heading | `360° Photo Pending` |
| `index.html` | 247 | Pano Fallback Message | `Drop equirectangular phone photo at:` |

---

## 5. Timetable View (`index.html` + `js/timetable.js`)

| File | Line | Element / Role | Current Text |
| :--- | :--- | :--- | :--- |
| `index.html` | 129 | Section Label | `CY Section` |
| `index.html` | 136 | Simulator Toggle Label | `Demo Time Simulator` |
| `js/timetable.js` | 69 | Load Error | `Could not load data/timetables.json.` |
| `js/timetable.js` | 128 | Empty Status Heading | `No class scheduled right now` |
| `js/timetable.js` | 132 | Active Class Badge | `Current Class` |
| `js/timetable.js` | 144 | Next Class Badge | `Next Class` |
| `js/timetable.js` | 160 | Locate Button Label | `Locate on Map (${blockCode} · ${room})` |

---

## 6. Live Share View (`index.html` + `js/liveLocation.js`)

| File | Line | Element / Role | Current Text |
| :--- | :--- | :--- | :--- |
| `index.html` | 155 | Card Heading | `Live Peer Location` |
| `index.html` | 156 | Card Subtext | `Share real-time GPS with teammates using a room code.` |
| `index.html` | 158 | Status Pill Default | `Demo Mode` |
| `index.html` | 162 | Fallback Banner | `Supabase keys not set — running in Local Demo Mode` |
| `index.html` | 167 | Name Input Label | `Display Name` |
| `index.html` | 171 | Session Input Label | `Session Code` |
| `index.html` | 177 | Start Button | `Start Sharing` |
| `index.html` | 178 | Stop Button | `Stop Sharing` |
| `index.html` | 179 | Simulate Button | `Simulate Peer (Demo)` |
| `index.html` | 183 | Peer List Heading | `Connected Peers` |
| `js/liveLocation.js` | 92 | Empty Peer List Message | `No active peers yet. Start sharing or simulate a peer dot.` |
| `js/liveLocation.js` | 171 | Demo Mode Banner Text | `Supabase keys not set — running in Local Demo Mode` |

---

## 7. 3D Exterior Modal (`index.html` + `js/model3d.js`)

| File | Line | Element / Role | Current Text |
| :--- | :--- | :--- | :--- |
| `index.html` | 263 | Modal Default Title | `Block Exterior` |
| `index.html` | 264 | Modal Subtitle | `Exterior Massing Preview · Opaque Shell` |
| `index.html` | 276 | Rotate Left Button | `← Rotate` |
| `index.html` | 277 | Rotate Right Button | `Rotate →` |
| `index.html` | 278 | Reset View Button | `Reset View` |
| `index.html` | 280 | Tilt Readout Default | `Tilt: 16° (0–22° max)` |
| `js/model3d.js` | 12 | MECH Label | `Mechanical Block (B+G+3)` |
| `js/model3d.js` | 25 | CY Label | `Cybersecurity Block (G+4)` |
| `js/model3d.js` | 38 | NB Label | `New IT Block (LG+G+3)` |
| `js/model3d.js` | 274 | Dynamic Tilt Readout | `Tilt: ${tilt}° (0–22° max)` |
| `js/model3d.js` | 353 | Subtitle | `Exterior Massing Preview · Opaque Shell` |
