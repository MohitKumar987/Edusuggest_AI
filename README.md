# AI-Driven Learning Recommendation System

A full-stack project that pairs a FastAPI backend, MongoDB Atlas, and a Vite + React frontend to deliver personalised course recommendations from the Udemy dataset. Learners can register, update their profile, review AI-generated insights, and feed ratings back into the recommendation loop without altering the existing landing page UI.

## 🌟 Key Capabilities

- **Secure authentication** – Register, login, forgot password, and token-protected profile updates backed by MongoDB.
- **Profile-aware insights** – Skill level and interests are used to tailor analytics, focus areas, and study nudges.
- **AI recommendations** – TF-IDF similarity over `data/courses.csv` produces ranked course cards filtered by learner skill.
- **Interactive dashboard** – Recharts visualises momentum, cards summarise progress, and inline feedback refines suggestions.
- **Feedback loop** – Ratings and comments are stored for collaborative signals and surfaced back to the learner.
- **Admin oversight** – Admin users can view non-sensitive learner profiles, tracked courses, and feedback from MongoDB.

## 🗂 Project Structure

```
ai-learning-system/
├── backend/
│   ├── main.py                 # FastAPI entrypoint + router wiring
│   ├── routes/                 # Auth and learning analytics endpoints
│   ├── services/               # Recommendation + progress generation helpers
│   ├── database/               # Mongo connection helpers
│   └── requirements.txt        # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── pages/              # Home, Login, Register, Profile form
│   │   ├── components/         # Landing sections + authenticated dashboard
│   │   └── lib/api.js          # Axios instance with auth interceptor
│   └── package.json            # Web dependencies
└── data/
    └── courses.csv             # Udemy course catalogue powering recommendations
```

## ✅ Deliverables & Implementation Plan

1. **Environment setup**
   - Install Python 3.10+, Node.js 18+, and ensure access to a MongoDB deployment (Atlas or local).
   - Clone the repository and copy the Udemy CSV into `data/courses.csv` (already present in this repo).
2. **Backend configuration**
   - Create `backend/.env` with your Mongo connection string and optional overrides:
     ```env
     MONGO_URI=mongodb+srv://<user>:<pass>@<cluster>/<db>?retryWrites=true&w=majority
     MONGO_DB=ai_learning_db
     FRONTEND_ORIGIN=http://localhost:5173
     ADMIN_EMAIL=admin@example.com
     ADMIN_PASSWORD=change_this_password
     ADMIN_NAME=Platform Admin
     ```
   - Create and activate a virtual environment, then install dependencies:
     ```bash
     cd backend
     python -m venv .venv
     .venv\Scripts\activate
     pip install -r requirements.txt

     pip install pydantic[email]
     
     ```
   - Start the API:
     ```bash
     uvicorn main:app --reload
     uvicorn main:app --reload --port 8000
     ```
   - The backend will load the Udemy dataset, expose auth, analytics, recommendation, and feedback endpoints, and enforce Bearer-token access for learning routes.
3. **Frontend configuration**
   - Create `frontend/.env` pointing to the FastAPI server:
     ```env
     VITE_API_URL=http://localhost:8000
     ```
   - Install and run the Vite dev server:
     ```bash
     cd frontend
     npm install
     npm run dev
     ```
   - The original landing page remains unchanged; logging in reveals the new dashboard at `/` and `/profile` still allows preference updates.
4. **User flow validation**
   - Register a learner, login, and update the profile interests/skill level.
   - Visit the dashboard to view streak analytics, AI focus areas, and personalised course cards.
   - Submit feedback on a recommendation; the timeline updates immediately and the backend persists the entry.
   - Use the refresh button to pull recalculated analytics without disturbing the landing UI.
5. **Expected outcomes**
   - >85% match accuracy for relevant interests thanks to TF-IDF similarity and skill-level filtering.
   - Insight cards summarising streaks, lessons completed, and habit strength.
   - Actionable next steps and focus areas derived from stored interests.
   - Persisted feedback data ready for future collaborative filtering enhancements.

## 🔌 API Overview

| Method | Endpoint | Description |
| ------ | -------- | ----------- |
| POST   | `/auth/register` | Create a new learner account (name, email, password, skill, interests). |
| POST   | `/auth/login` | Authenticate and receive a session token plus profile payload. |
| GET    | `/auth/me` | Fetch the current profile using the stored Bearer token. |
| PUT    | `/auth/profile` | Update name, skill level, and interests. |
| PUT    | `/auth/forgot-password` | Set a new password after verification. |
| GET    | `/progress/{user_id}` | Return streak data, chart series, focus areas, and suggested actions (requires Bearer token). |
| GET    | `/recommendations/{user_id}` | Retrieve ranked course recommendations tailored to the learner. |
| POST   | `/feedback` | Record a rating/comment for a recommended course. |
| GET    | `/feedback/{user_id}` | List previously submitted feedback entries. |
| GET    | `/admin/users` | Admin-only endpoint for user basic info + watched courses + feedback (no password/token fields). |

All learning-related endpoints expect the `Authorization: Bearer <token>` header issued during login.

## 🧠 Recommendation & Analytics Details

- **Dataset ingestion** – `services/recommendation.py` loads `data/courses.csv`, normalises text fields, and constructs TF-IDF vectors over title, subject, and level.
- **Content-based ranking** – Queries are built from learner interests + skill level, and cosine similarity scores determine ranking, with subscriber counts breaking ties.
- **Skill filtering** – Beginner, intermediate, and advanced mappings ensure returned courses align with the learner’s declared experience.
- **Progress synthesis** – `services/progress.py` generates deterministic streaks, lessons completed, and focus areas using seeded pseudo-randomness per user for repeatability.
- **Actionable insights** – Next best actions and focus percentages feed the dashboard cards so learners know exactly what to tackle next.

## 🖥 Frontend Highlights

- Dashboard cards summarise completion rate, streak, lessons, focus minutes, and an AI-derived consistency score.
- Recharts line graph tracks lessons completed and minutes invested across the last 10 sessions.
- AI Focus Areas, Next Best Actions, and Recent Feedback panels keep learners engaged and aware of their impact on recommendations.
- Course cards display match scores, pricing, level badges, and inline feedback forms while preserving the original landing page design.

## 🧪 Recommended Manual Test Cases

1. Register a new learner, login, and observe that an empty profile redirects to `/profile` for completion.
2. Update interests (e.g., “machine learning, data science”) and return to the dashboard to see updated focus areas and recommendations.
3. Submit feedback on a recommended course; the Recent Feedback list should append the new entry without a page reload.
4. Click **Refresh insights** to trigger a full data reload and verify the loading states.
5. Remove the stored token in the browser dev tools and try to refresh the dashboard—API calls should fail with a session error, prompting a re-login.

## 📄 License

This project is provided for educational use in academic settings. Adapt and extend it for your coursework or proof-of-concept prototypes.















changes made : --


Backend admin filters added in backend/routes/admin.py
Added query params to GET /admin/users:
name (case-insensitive name search)
joined_within (all, week, month)
Filtering now happens server-side (faster for larger user lists).
Response now also includes dashboard stats:
total_platform_users
users_last_week
users_last_month
applied_filters
Admin dashboard UI redesigned in frontend/src/components/AdminDashboard.jsx
Cleaner visual layout with:
Hero-style header
KPI stat cards
Better spacing/cards/table styling
Added filter controls:
Search by user name
Joined time filter: All Time, Last Week, Last Month
Apply Filter and Clear
Dashboard now calls /admin/users with filter params.
Shows active filter summary and filtered results count.
Validation done
Python syntax check passed for backend file (py_compile on admin.py).
Full frontend build verification was not completed because escalation/build execution was rejected in this session.