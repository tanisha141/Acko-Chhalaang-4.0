# Challang-Acko (ACKO POC)

Simple full‑stack MER POC with role‑based login (Doctor/Customer), MER session flow, live voice transcription (Web Speech API), and basic video preview.

## Prerequisites
- Node.js 14.x or newer (16+ recommended)
- npm 6+

## Quick Start

1) Install dependencies

```bash
# Server deps
cd server
npm install

# Client deps
cd ../client
npm install
```

2) Start the backend (port 8080)

```bash
cd server
# Option A (uses nodemon from deps; auto-reload)
npm start

# Option B (plain node)
PORT=8080 node src/server.js
```

Notes:
- The server attempts to connect to MongoDB via `process.env.MONGODB_URI`. If not set or unreachable, it logs an error and still starts (JSON files are used for the POC).
- API base URL (local): `http://localhost:8080`

3) Start the frontend (port 3000)

```bash
cd client
# If using Node 17+ (incl. Node 18), add OpenSSL legacy flag:
NODE_OPTIONS=--openssl-legacy-provider npm start

# Optional: prevent browser auto-open
# BROWSER=none NODE_OPTIONS=--openssl-legacy-provider npm start
```

Open `http://localhost:3000` in your browser.

## Environment Variables (optional)
- `MONGODB_URI` — MongoDB connection string. Example:
  `mongodb+srv://USER:PASS@cluster0.example.mongodb.net/?retryWrites=true&w=majority`

If not provided, the app will continue with JSON storage at `server/src/data/*.json`.

## Login & Roles
- Register or login at `/login`.
- Role is selected during registration (`doctor` or `customer`).
- Client stores token and role in `localStorage` (`ackoToken`, `ackoRole`, `ackoUserId`).

## Key URLs
- Customer home: `/customerhome`
- Customer health dashboard: `/customer-health`
- Customer MER console: `/customer-mer?session=<id>`
- Doctor dashboard: `/doctor`
- Doctor MER console: `/mer?session=<id>`

## MER Flow (local demo)
1. Login as Customer → Start MER Session from Customer Health Dashboard → you’ll see a Wait page.
2. Login as Doctor (another tab/window) → Doctor Dashboard shows a Pending session → Accept.
3. Both can open their respective MER consoles (`/customer-mer` and `/mer`).
4. End Session from either side to complete and redirect.

Microphone/Camera: When prompted by the browser, allow mic/camera access for live preview and speech recognition.

## Troubleshooting
- Port already in use (macOS):
  ```bash
  # Free port 8080 (server)
  lsof -ti tcp:8080 | xargs -r kill -9
  # Free port 3000 (client)
  lsof -ti tcp:3000 | xargs -r kill -9
  ```
- MongoDB connection timeouts: ensure `MONGODB_URI` is valid and reachable. The server will still start for POC use without Mongo.
- Transcript not appearing: ensure you opened customer and doctor in separate tabs and granted mic permission.
- Node 17+/18 OpenSSL error (ERR_OSSL_EVP_UNSUPPORTED): start CRA with `NODE_OPTIONS=--openssl-legacy-provider`.

## Project Structure
- `server/` — Express API and AI helpers
  - `src/controllers/` — route controllers (e.g., `sessions.controller.js`)
  - `src/ai/` — AI/NLP helpers (e.g., `reflex.js` for suggestions, sentiment, signal detection)
  - `src/realtime/` — real‑time utilities (e.g., `sse.js` for Server‑Sent Events broadcast)
  - `src/data/` — JSON persistence for POC (`mer_sessions.json`)
- `client/` — React app (React Router, role‑based routes, MER UIs)
  - `src/components/MER/DoctorConsole.jsx` — Doctor view: camera/mic controls, live transcript, reflexive suggestions, sentiment
  - `src/components/MER/CustomerConsole.jsx` — Customer view: camera preview, mic toggle, live STT streaming
  - `src/components/MER/Summary.jsx` — Session summary page
  - `src/components/Doctor/Dashboard.jsx` — Session lists (pending/active/past), open MER / Summary
  - `src/Routes/Routes.jsx` — App routes (role‑protected)

## Architecture (How this solves the problem)
- Real‑time STT capture
  - Browser STT via Web Speech API in both consoles (continuous, interim+final; locales: `en-IN`, `hi-IN`).
  - Final lines stream to backend: `POST /sessions/:id/transcript` with `speaker`, `speakerName`, `text`, `lang`.
  - Partials optionally stored per speaker for UI typing effect.
- Dynamic reflexive questions
  - Heuristic NLU in `server/src/ai/reflex.js` detects signals (e.g., diabetes, BP, surgery, chest discomfort, lifestyle cues) from recent transcript window and generates:
    - open‑ended, binary (Yes/No), and scale‑based questions.
  - Sentiment analysis (Positive/Neutral/Negative) for doctor awareness.
  - Endpoints:
    - `POST /sessions/:id/suggest` → refresh suggestions
    - `GET /sessions/:id/suggestions` → current suggestions + sentiment
    - Feedback: `POST /sessions/:id/suggestions/:sid/{accept|edit|delete}`
- Interactive doctor interface
  - Live transcript with speaker labels.
  - Suggestions list with Accept/Edit/Delete and a Refresh button.
  - Sentiment chip.
- Consultation summary
  - `GET /sessions/:id/summary` aggregates key mentions and counts.
  - Rendered at `/mer-summary?session=<id>`.
- Real‑time UI updates
  - SSE stream: `GET /sessions/:id/stream` emits `final`, `partial`, and `suggestions` events.
  - Doctor UI subscribes via `EventSource` for instant updates without polling.

## Requirement Mapping
- Real‑Time Voice Transcription (mandatory)
  - Web Speech API (continuous, interim/final), bilingual (`en-IN`/`hi-IN`), basic auto‑detect heuristic.
  - Streams to backend; persisted transcript with timestamps and speaker labels.
- Reflexive Question Generation (mandatory)
  - Rule‑based NLU for signals → relevant follow‑ups; question types covered; sentiment detection.
  - Feedback loop (accept/edit/delete) to capture supervision for future learning.
- Interactive Doctor Interface (mandatory)
  - Live transcript, suggestion curation, sentiment visibility.
- Consultation Summary (good to have)
  - Endpoint + page with flags and key stats.
- Context Retention & Adaptability (good to have)
  - Uses recent transcript window for suggestions; persisted transcript enables multi‑turn context.
- Scalability & Performance (good to have)
  - SSE for low‑latency pushes; stateless controllers; easy swap to DB.

## Demo Flow (local)
1) Customer starts session → `/customer-mer?session=<id>` auto‑joins; allow mic/camera.
2) Doctor accepts session on `/doctor` and opens `/mer?session=<id>`.
3) Customer speaks; doctor sees live transcript and can Refresh suggestions → Accept/Edit/Delete.
4) View `/mer-summary?session=<id>` for generated summary.

## API Quick Reference
- Sessions: `POST /sessions` | `GET /sessions?status=pending|active|completed` | `GET /sessions/:id`
- Join/Complete: `POST /sessions/:id/join` | `POST /sessions/:id/complete`
- Transcript: `POST /sessions/:id/transcript` | `GET /sessions/:id/transcript` | `GET /sessions/:id/partials`
- Suggestions: `POST /sessions/:id/suggest` | `GET /sessions/:id/suggestions`
- Feedback: `POST /sessions/:id/suggestions/:sid/{accept|edit|delete}`
- Summary: `GET /sessions/:id/summary`
- Real‑time: `GET /sessions/:id/stream` (SSE: events `hello`, `partial`, `final`, `suggestions`)
