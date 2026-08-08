import os
import json
import logging
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger("uvicorn.error")

app = FastAPI()

MISTRAL_API_KEY = os.getenv("MISTRAL_API_KEY")

# ── Models ────────────────────────────────────────────────────────────────────

class MeetingInfo(BaseModel):
    cost: float
    agenda: str
    length_minutes: int = 0
    attendees_count: int = 0

class SavedMeeting(BaseModel):
    agenda: str
    cost: float
    length_minutes: int
    attendees_count: int

# ── DB Helpers ────────────────────────────────────────────────────────────────

DB_FILE = "meetings.json"

def load_meetings():
    if os.path.exists(DB_FILE):
        with open(DB_FILE, "r") as f:
            return json.load(f)
    return []

def save_meetings_db(meetings):
    with open(DB_FILE, "w") as f:
        json.dump(meetings, f)

# ── Keyword Fallback ──────────────────────────────────────────────────────────

def keyword_fallback(cost: float, agenda: str) -> dict:
    """Original keyword-based evaluation used when Mistral is unavailable."""
    words = agenda.split()
    decision_keywords = {
        "decide", "decision", "finalize", "finalise", "approve",
        "review", "plan", "planning", "sign-off", "signoff"
    }
    vague_keywords = {
        "sync", "update", "fyi", "catch-up", "check-in", "checkin", "quick"
    }
    word_set = set(agenda.replace("/", " ").replace("-", " ").split())
    has_decision_words = bool(word_set & decision_keywords)
    has_vague_words = bool(word_set & vague_keywords)

    if has_decision_words and not has_vague_words:
        strength = "decision-oriented"
    elif has_vague_words:
        strength = "vague"
    else:
        strength = "decision-oriented" if len(words) >= 4 else "vague"

    if cost <= 500:
        if strength == "decision-oriented":
            return {"verdict": "worth_it",
                    "reason": f"Cost (${cost:.2f}) is reasonable for a decision-oriented agenda."}
        else:
            return {"verdict": "borderline",
                    "reason": f"Low cost (${cost:.2f}) but agenda sounds vague. Fine for a quick sync."}
    else:
        if strength == "decision-oriented":
            return {"verdict": "worth_it",
                    "reason": f"High cost (${cost:.2f}) is justified by the decision weight of the agenda."}
        else:
            return {"verdict": "not_worth_it",
                    "reason": f"High cost (${cost:.2f}) with a vague agenda. Refine the agenda or trim attendees."}

# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.post("/api/evaluate")
async def evaluate_meeting(info: MeetingInfo):
    agenda = info.agenda.strip()

    # Validate before any API call
    if not agenda:
        raise HTTPException(status_code=400, detail="Agenda cannot be empty.")

    # Try Mistral
    if MISTRAL_API_KEY:
        try:
            from mistralai import Mistral
            client = Mistral(api_key=MISTRAL_API_KEY)

            prompt = (
                f"You are evaluating whether a workplace meeting is worth holding.\n\n"
                f"Meeting details:\n"
                f"- Agenda: {agenda}\n"
                f"- Total cost: ${info.cost:.2f}\n"
                f"- Duration: {info.length_minutes} minutes\n"
                f"- Number of attendees: {info.attendees_count}\n\n"
                f"Judge whether the agenda sounds decision-oriented and high-value "
                f"(e.g. finalize, approve, decide) versus vague and informational "
                f"(e.g. sync, update, catch-up). Weigh that against the cost.\n\n"
                f"Respond ONLY in this exact JSON format:\n"
                f'{{ "verdict": "worth_it" | "not_worth_it" | "borderline", '
                f'"reason": "1-2 sentence explanation referencing cost and agenda" }}'
            )

            response = client.chat.complete(
                model="mistral-small-latest",
                messages=[{"role": "user", "content": prompt}],
                response_format={"type": "json_object"},
            )

            result = json.loads(response.choices[0].message.content)
            if "verdict" in result and "reason" in result:
                return result

            logger.warning("Mistral returned unexpected JSON shape — using keyword fallback.")
        except Exception as e:
            logger.warning(f"Mistral API call failed ({e}) — using keyword fallback.")
    else:
        logger.warning("MISTRAL_API_KEY not set — using keyword fallback.")

    return keyword_fallback(info.cost, agenda.lower())


@app.get("/api/meetings")
async def get_meetings():
    return load_meetings()

@app.post("/api/meetings")
async def save_meeting(meeting: SavedMeeting):
    meetings = load_meetings()
    new_meeting = meeting.model_dump()
    meetings.insert(0, new_meeting)
    save_meetings_db(meetings)
    return {"status": "success", "meeting": new_meeting}

if not os.path.exists("static"):
    os.makedirs("static")

app.mount("/", StaticFiles(directory="static", html=True), name="static")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
