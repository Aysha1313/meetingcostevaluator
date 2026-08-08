# Meeting Cost Evaluator

A full-stack tool that helps team leads calculate the true cost of a meeting in people's time, evaluate whether it's worth holding, and review past meetings.

## Tech Stack
- **Backend:** Python 3.10+ · FastAPI · Uvicorn · Mistral AI (`mistral-small-latest`) · python-dotenv
- **Frontend:** React 18 · Vite · Vanilla CSS

---

## Prerequisites
- Node.js v18+
- Python 3.10+
- A Mistral AI API key (free tier works) — get one at https://console.mistral.ai/

---

## Setup & Running Locally

### Step 1 — Configure your Mistral API key
Create a `.env` file in the root of the project (`meeting_tool/`):
```
MISTRAL_API_KEY=your_key_here
```
> A `.env.example` file is included showing the required format.  
> **Never commit your real `.env` file.**

### Step 2 — Start the Backend
Open a terminal in the project root (`meeting_tool/`):
```bash
pip install -r requirements.txt
python main.py
```
The FastAPI backend will run on **http://127.0.0.1:8000**

> If `MISTRAL_API_KEY` is missing or the API call fails, the backend automatically falls back to a built-in keyword-based evaluator and logs a warning — it will never crash.

### Step 3 — Start the Frontend
Open a **second terminal** and navigate to the `frontend/` folder:
```bash
cd frontend
npm install
npm run dev
```
The React app will run on **http://localhost:5173**

> Vite is configured to proxy all `/api` requests to the backend, so no CORS configuration is needed.

---

## Features

| Part | Feature |
|------|---------|
| A | Add / remove attendees with individual hourly rates; live total cost calculation |
| B | AI-powered evaluation using Mistral — returns a **verdict badge** (✅ Worth It / ❌ Not Worth It / ⚠️ Borderline) with a 1-2 sentence reason |
| C | Save meetings and view a persistent history list with cost and attendee details |

---

## Project Structure
```
meeting_tool/
├── main.py              # FastAPI backend (API + static file serving)
├── requirements.txt     # Python dependencies
├── meetings.json        # Auto-created: persistent meeting history
├── .env                 # Your real API key (do NOT commit)
├── .env.example         # Key format reference (safe to commit)
├── Build_Log.md         # Project decisions and development log
├── static/              # Legacy Vanilla JS frontend (kept for reference)
└── frontend/            # React (Vite) frontend
    ├── src/
    │   ├── App.jsx      # Main React component
    │   ├── index.css    # All styles including verdict badge
    │   └── main.jsx
    └── vite.config.js   # Includes /api proxy to backend
```
