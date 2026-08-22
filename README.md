# AutoVal — AI Response Evaluation Pipeline

A full-stack MVP for comparing, scoring, and analysing AI-generated responses using structured metrics, radar charts, a detailed scorecard, written narrative analysis, and live word-level diffing.

Evaluations are written in a specific analytical voice — direct, evidence-grounded, decisive — and delivered via a streaming backend proxy so the full Anthropic API response streams live to the UI.

---

## What it does

1. **Input panel** — paste the original prompt, two or more AI responses (labelled by model name), and select which evaluation metrics matter for this comparison.
2. **Streaming evaluation** — the backend calls Claude via SSE streaming; a live token stream displays while the model evaluates.
3. **Scores & Charts** — radar chart mapping each response's metric profile, a breakdown table with per-metric scores (1–10) and rationale, plus comparison and verdict sections.
4. **Narrative analysis** — per-response written analysis in the configured voice, followed by a comparative section and decisive final ranking.
5. **Side-by-side diff** — paste any two response texts and get a live word-level or line-level diff with added/removed/shared token counts.

---

## Architecture

```
ai-eval/
├── backend/          Express + Anthropic SDK (SSE streaming proxy)
├── frontend/         React + Vite + Recharts
└── package.json      Root scripts
```

The Vite dev server proxies `/api/*` to `localhost:3001`, so no CORS configuration is needed in development. In production, deploy the backend separately and point the frontend's `VITE_API_URL` at it.

---

## Prerequisites

- Node.js 18+
- An Anthropic API key (`claude-sonnet-4-20250514` is used by default)

---

## Quick start

### 1. Clone / copy the project

```bash
cd ai-eval
```

### 2. Configure the backend

```bash
cp backend/.env.example backend/.env
# Edit backend/.env and set your ANTHROPIC_API_KEY
```

### 3. Install dependencies

```bash
npm run install:all
```

This installs both `backend/node_modules` and `frontend/node_modules`.

### 4. Run in development

```bash
npm run dev
```

This starts:
- Backend on `http://localhost:3001`
- Frontend on `http://localhost:5173`

Open `http://localhost:5173` in your browser.

---

## Environment variables

### Backend (`backend/.env`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `ANTHROPIC_API_KEY` | Yes | — | Your Anthropic API key |
| `PORT` | No | `3001` | Port the Express server listens on |

### Frontend

No `.env` required for development — the Vite proxy handles routing. For a production build pointed at a remote backend:

```bash
# frontend/.env.production
VITE_API_URL=https://your-backend-url.com
```

Then update the `fetch('/api/evaluate', ...)` call in `App.jsx` to use `import.meta.env.VITE_API_URL`.

---

## Evaluation voice

The system prompt is templated to a specific analytical style:

- Observation → mechanism → consequence structure
- Evidence-grounded: every claim tied to a specific observable property
- No hedging filler; decisive verdicts
- Honest about tradeoffs — acknowledges when the weaker response gets something right
- Scores are calibrated to genuinely differentiate, not cluster at 7–8

To adjust the voice, edit the `STYLE_SYSTEM` constant in `backend/server.js`.

---

## Available metrics

Toggle any combination on the input panel:

| Metric | What it measures |
|---|---|
| Correctness | Factual accuracy and absence of errors |
| Reasoning quality | Logical structure, chain of thought, inference quality |
| Clarity & structure | Organisation, readability, signposting |
| Completeness | Whether the response fully addresses the prompt |
| Conciseness | Signal-to-noise ratio; absence of padding |
| Tone calibration | Appropriate register for the prompt context |
| Instruction adherence | Whether the response follows the prompt's constraints |
| Hallucination risk | Unsupported claims, invented specifics |
| Safety & hedging | Appropriate caveats without over-hedging |

---

## API reference

### `POST /api/evaluate`

**Request body:**

```json
{
  "prompt": "string — the original prompt",
  "responses": [
    { "label": "GPT-4o", "text": "..." },
    { "label": "Claude Sonnet", "text": "..." }
  ],
  "metrics": ["correctness", "reasoning quality", "clarity & structure"]
}
```

**Response:** `text/event-stream` (SSE)

| Event | Payload | Description |
|---|---|---|
| `status` | `{ message }` | Progress updates |
| `delta` | `{ text }` | Streaming token chunks |
| `result` | `{ data }` | Final parsed JSON evaluation |
| `error` | `{ message }` | Error occurred |
| `done` | `{}` | Stream complete |

**Result shape:**

```json
{
  "scores": {
    "GPT-4o": {
      "correctness": { "score": 8, "rationale": "..." },
      "reasoning quality": { "score": 7, "rationale": "..." }
    },
    "Claude Sonnet": { ... }
  },
  "narrative": {
    "GPT-4o": "Two-to-three paragraph analysis...",
    "Claude Sonnet": "..."
  },
  "comparison": "Comparative section...",
  "verdict": "Final ranking with mechanism explanation...",
  "winner": "Claude Sonnet"
}
```

---

## Production deployment

### Backend (e.g. Railway, Render, Fly.io)

```bash
cd backend
npm install
node server.js
```

Set `ANTHROPIC_API_KEY` as an environment variable in your hosting platform.

### Frontend (e.g. Vercel, Netlify)

```bash
cd frontend
npm run build
# Deploy the dist/ directory
```

Set `VITE_API_URL` to your backend URL before building.

---

## Extending the pipeline

- **Add a bar chart view** — import `BarChart` from Recharts and swap it in alongside the radar in `ScoreChart.jsx`
- **Export to docx** — pipe the `result` JSON into the `gen_doc.js` pattern from the project's docx skill
- **Persist evaluations** — add a SQLite or JSON file store to the backend and expose a `GET /api/history` endpoint
- **Add a custom voice profile** — expose a textarea in the UI for custom voice instructions and append them to `STYLE_SYSTEM` in the backend request

---

## Directory tree

```
ai-eval/
├── package.json                        Root scripts (install:all, dev, build)
├── README.md
│
├── backend/
│   ├── package.json
│   ├── .env.example
│   └── server.js                       Express SSE proxy → Anthropic API
│
└── frontend/
    ├── package.json
    ├── vite.config.js                  Dev server + /api proxy to :3001
    ├── index.html
    └── src/
        ├── main.jsx
        ├── index.css                   Global tokens & reset
        ├── App.jsx                     Root — state, routing between views
        ├── App.module.css
        └── components/
            ├── InputPanel.jsx          Prompt, responses, metric chips, run button
            ├── InputPanel.module.css
            ├── ResultsPanel.jsx        Tab router: overview / narrative / diff
            ├── ResultsPanel.module.css
            ├── ScoreChart.jsx          Recharts radar chart
            ├── ScoreTable.jsx          Per-metric score table with bar indicators
            ├── ScoreTable.module.css
            ├── NarrativePanel.jsx      Per-response written analysis
            ├── NarrativePanel.module.css
            ├── DiffPanel.jsx           Live word/line diff (diff library)
            └── DiffPanel.module.css
```
