# Build Log — Meeting Cost Evaluator

**Name:** Aysha fidha p

---

## Starred Decisions (Page 2)

### What counts as 'too expensive'?
A meeting is considered **too expensive** if its total calculated cost exceeds **$500**.

This threshold was chosen based on a realistic baseline: 5 attendees × $100/hr blended rate × 1 hour = $500. Anything above that represents a significant organisational spend and triggers stricter scrutiny.

With the Mistral AI integration, this threshold is now passed directly to the model as part of the prompt context, so the AI weighs it alongside the agenda quality rather than applying it as a hard binary rule.

### What to do for a part-time person?
Part-time costs are **normalised to an equivalent hourly rate** before input.

If someone works part-time (e.g. 20 hrs/week on a $2,000/month salary), you calculate:
`$2,000 / (20 hrs × 4 weeks) = $25/hr`

The user enters this hourly rate directly in the "Add Person" form. The app makes no distinction between full-time and part-time — it only needs the per-hour cost.

### Does currency or timezone matter?
- **Currency:** No. The app treats all values as a single consistent currency unit. As long as all hourly rates are entered in the same currency, the cost comparison is valid. The `$` symbol is display-only.
- **Timezone:** Completely irrelevant. The tool evaluates the *cost of a duration*, not when or where the meeting happens. No timezone logic was implemented.

### What should the agenda text be judged on?
Originally: keyword presence (decision words vs. vague words).

**Now (with Mistral AI):** The agenda is judged by the AI on:
1. **Intent** — does it signal a real decision or outcome (finalize, approve, sign-off) or just information-sharing (sync, update, FYI)?
2. **Specificity** — does the agenda reference a concrete topic (e.g. "Q3 budget", "product launch") or is it generic?
3. **Weight vs. Cost** — is the decision important enough to justify the number of people in the room?

Mistral returns one of three verdicts: `worth_it`, `not_worth_it`, or `borderline`.

---

## 1. What I built, and what I chose to leave out (and why)

**Built:**
- **Part A:** Live meeting cost calculator — add/remove attendees with hourly rates, set duration, total updates in real time.
- **Part B:** AI-powered "Is this meeting worth it?" evaluation using Mistral `mistral-small-latest`. Displays a colored verdict badge (✅ green / ❌ red / ⚠️ yellow) with a reason.
- **Part C:** Save meetings to a persistent list backed by a `meetings.json` file on the FastAPI server.
- **Frontend:** Fully migrated from Vanilla JS to a React (Vite) SPA.
- **Backend:** FastAPI with Mistral AI integration + keyword-based fallback if the API is unavailable.

**Left out:**
- A real database (PostgreSQL/SQLite) — used a flat JSON file to keep setup simple.
- User authentication — out of scope for a 2-hour build.
- Deleting past meetings from the history list.

---

## 2. Where AI was wrong or weak, and how I spotted it

**Weakness:** The AI's first attempt at Part B only counted agenda word length. A 6-word high-value agenda like *"finalize Q3 budget decision with legal"* was flagged as "vague" while a 15-word generic agenda like *"quick catch-up to sync the team on recent updates"* was considered "detailed."

**How I spotted it:** I tested two opposite agendas at the same cost and got nearly identical recommendations — a clear sign the logic was ignoring the actual content.

**Fix:** I first replaced it with a keyword classifier, then escalated to full Mistral AI integration so real natural language understanding drives the recommendation.

---

## 3. Where I pushed back or modified the AI solution

Two clear pushbacks:

1. **Keyword logic rejection:** The AI proposed a word-count threshold. I rejected it and provided my own keyword set with hyphen normalization (`sign-off → sign off`), making the classifier sensitive to the actual words typed.

2. **Frontend framework:** The AI built the initial UI in Vanilla HTML/JS. I requested a complete rewrite in React (Vite) for proper component state management and a more maintainable codebase.

3. **Mistral integration:** Rather than accepting the AI's basic string-matching, I directed the full integration to use Mistral's `json_object` response format, pass all 4 context fields (cost, agenda, duration, attendee count) in the prompt, and implement a graceful keyword fallback with server-side warning logging.

---

## 4. Technical blockers encountered and how I solved them

**Blocker 1 — CORS errors after React migration:**
When the frontend moved to Vite (port 5173) and the backend stayed on port 8000, every API call was blocked by CORS.

**Solution:** Configured a Vite dev proxy in `vite.config.js` to forward all `/api` requests to `http://127.0.0.1:8000`. This eliminated CORS entirely without weakening backend security.

**Blocker 2 — Mistral JSON shape validation:**
The initial Mistral call occasionally returned valid JSON but with extra or renamed keys, breaking the frontend display.

**Solution:** Added an explicit shape check (`if "verdict" in result and "reason" in result`) after parsing the Mistral response. If the shape is wrong, it logs a warning and falls back to the keyword classifier rather than crashing.

---

## 5. What I would do next if I had one more hour

1. **Add a delete button** for past meetings so the history list stays clean.
2. **Swap `meetings.json` for SQLite** using SQLAlchemy — proper persistence with no external server.
3. **Show a per-person cost breakdown** — a bar showing each attendee's share of the total, so the team lead can see at a glance who the most expensive person in the room is.
4. **Add a meeting score history chart** — plot past meeting costs and verdicts over time so trends are visible.
