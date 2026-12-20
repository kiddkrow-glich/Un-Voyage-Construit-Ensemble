# Un Voyage Construit Ensemble — SOS Villages d'Enfants Tunisie

> **« Un petit geste ouvre un grand chemin. »**  
> Interactive bilingual (**FR / AR RTL**) web experience celebrating **« Don volontaire SOS »** (*Opération 1 DT*) supermarket donors in support of **SOS Villages d'Enfants Tunisie**.

---

## Overview

Shoppers who add a voluntary SOS donation (`DON VOLONTAI` / `Don volontaire SOS`) at the checkout counter can scan their paper receipt to transform it into a tactile boarding pass, tear the ticket to launch an interactive 3D journey to school, watch their contribution illuminate a collective Tunisian Zellige mosaic tile by tile, and receive a downloadable institutional thank-you certificate.

> **Privacy & Scope**: This is strictly a donor-gratitude and awareness platform. It collects **no payments**, stores **no user accounts**, and processes uploaded receipt images **strictly in memory** (discarded immediately after recognition).

---

## Core Experience

1. **Optical AI & OCR Receipt Verification** (`POST /api/receipt/scan`)
   - Supports drag-and-drop, file upload (`JPG`, `PNG`, `WEBP` up to 8 MB), and mobile camera capture.
   - Uses **Gemini Vision** (`@google/genai`) with automatic **Tesseract OCR** (`fra+eng`) fallback and specialized Tunisian supermarket receipt parsing (e.g., summing repeated `DON VOLONTAI` lines while ignoring `TOTAL`, `TIMBRE`, and `ESPECES`).
2. **Realistic Transit Boarding Pass**
   - Displays the verified contribution, serial reference, Code-128 style vector barcode, die-cut notches, and validation stamp.
   - Donors drag the scissors along the serrated perforation (or use keyboard/button controls) to tear off the stub and launch the journey.
3. **Interactive 3D Mediterranean Journey** (`Three.js`)
   - Winding road through rolling hills, olive groves, and Mediterranean cypresses toward an SOS schoolhouse.
   - Interactive stops (**Fournitures**, **Livres**, **Transport scolaire**) with raycasting selection, smooth exponential camera damping, and a collapsible bottom HUD.
4. **Living Tunisian Zellige Mosaic**
   - Edge-to-edge interlocking geometric Zellige tessellation framing the four educational medallions (**Fournitures**, **Livres**, **Transport**, **École**) connected by an animated journey ribbon.
   - Illuminates **tile by tile** (`5` tesserae per confirmed `1 DT`) onto the collective campaign mural.
5. **Progressive Institutional Thank-You Certificate**
   - Scales visual ornamentation across **4 collector editions** (*Lumière de l'Aube*, *Chemin d'Azur*, *Jardin des Savoirs*, and *Grande Mosaïque d'Or*) based on the verified contribution.
   - Includes a high-resolution **`1400×940` PNG certificate download** and native/clipboard share support.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Three.js (`WebGLRenderer`, `RoomEnvironment`, `OrbitControls`)
- **Backend**: Node.js (v22+), Express (`server.ts` serving Vite middleware in dev and `dist/` in production)
- **Receipt Recognition**: `@google/genai` (primary Vision extraction) + `tesseract.js` (local OCR fallback)

---

## Local Development

### Prerequisites

- Node.js `>= 20` (tested on Node `v22+`)
- `npm`

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and configure your keys:

```bash
cp .env.example .env
```

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Recommended | Enables Gemini Vision receipt analysis (falls back to local `tesseract.js` OCR if omitted or unavailable). |
| `PORT` | Optional | Server port (defaults to `3000`). |
| `APP_URL` | Optional | Public base URL of the deployed application. |
| `CAMPAIGN_GOAL_DT` | Optional | Collective goal in DT that fills the mosaic to 100% (defaults to `1000`). |
| `TURSO_DATABASE_URL` | Production | Hosted Turso database holding the campaign total (`libsql://…`). Without it, a local SQLite file is used, which resets on most hosts. |
| `TURSO_AUTH_TOKEN` | Production | Auth token for that Turso database. |
| `DATA_DIR` | Optional | Folder for the local SQLite file when Turso is not set (defaults to `./data`). |

### 3. Run in development mode

```bash
npm run dev
```

The app and API run together on `http://localhost:3000`.

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts Express + Vite dev server via `tsx server.ts` on port `3000`. |
| `npm run build` | Builds the production frontend bundle into `dist/`. |
| `npm start` | Starts the production Node server (`node server.ts`). |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`). |
| `npm run clean` | Removes build artifacts (`dist/`). |

---

## API Endpoints

- `GET /api/health` — Returns `{ "ok": true }`.
- `POST /api/receipt/scan` — Accepts `{ imageBase64, mimeType }` (`<= 8 MB`, `image/jpeg | image/png | image/webp`) and returns:
  ```json
  {
    "status": "found",
    "detectedAmount": 3,
    "donationLineCount": 3,
    "matchedLabel": "DON VOLONTAI",
    "confidence": "high",
    "engine": "gemini-ai"
  }
  ```

---

## Deployment

The repository ships a `render.yaml` blueprint for **Render** (free web service) with the campaign total stored in **Turso** (free hosted SQLite), so the total survives restarts and redeploys.

1. Create a Turso database, then copy its URL (`libsql://…`) and an auth token.
2. On Render: **New → Blueprint**, pick this repository; Render reads `render.yaml`.
3. Fill in `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` and `GEMINI_API_KEY` when Render asks for them.

On the free plan the site sleeps after ~15 minutes without visits and takes ~30–50 s to wake.

Any other Node.js host works too: build with `npm ci && npm run build`, start with `npm start` (Node 22.18+), and set the same variables.

---

## Official Cause Reference

Built in tribute to **SOS Villages d'Enfants Tunisie** — [https://www.sosve.tn](https://www.sosve.tn).
