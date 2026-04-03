# EnvFlow — AI-Powered Multi-Environment Workspace

A full-stack application where each user owns isolated "Environments" containing chat sessions, uploaded documents, AI-generated artifacts (MOMs, Notes, Risks), and full version history.

**Stack:** FastAPI · SQLite · Groq LLM · React · Vite · Zustand

---

## Quick Start

### Prerequisites

| Tool    | Min Version |
| ------- | ----------- |
| Python  | 3.11+       |
| Node.js | 18+         |
| npm     | 9+          |

Get a **free Groq API key** at https://console.groq.com

---

## 1. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate (macOS/Linux)
source venv/bin/activate
# Activate (Windows)
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env and set your GROQ_API_KEY
```

**Edit `backend/.env`:**

```
GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxxxxxx
SECRET_KEY=your-super-secret-key-change-me
```

**Start the backend:**

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Backend will be available at: http://localhost:8000  
Swagger docs: http://localhost:8000/docs

---

## 2. Frontend Setup

Open a **new terminal:**

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

Frontend will be at: http://localhost:5173

---

## 3. Use the App

1. Open http://localhost:5173
2. Register an account
3. Create your first Environment
4. Upload documents (.txt, .md, .pdf, .docx)
5. Start a chat and generate MOMs, Notes, or Risks

---

## Project Structure

```
envflow/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app entry point
│   │   ├── core/
│   │   │   ├── config.py        # Settings (env vars)
│   │   │   ├── database.py      # SQLAlchemy async engine
│   │   │   └── security.py      # JWT auth, password hashing
│   │   ├── models/
│   │   │   ├── user.py
│   │   │   ├── environment.py
│   │   │   ├── session.py
│   │   │   ├── document.py
│   │   │   └── artifact.py      # With version history
│   │   ├── services/
│   │   │   ├── groq_service.py  # LLM integration
│   │   │   ├── conversion_service.py  # text↔markdown
│   │   │   └── export_service.py     # .md/.txt/.docx export
│   │   └── api/routes/
│   │       ├── auth.py          # Register/login/me
│   │       ├── environments.py  # CRUD environments
│   │       ├── sessions.py      # Chat sessions + AI
│   │       ├── documents.py     # File upload
│   │       ├── artifacts.py     # Generated docs + versioning
│   │       └── convert.py       # text↔markdown API
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── DashboardPage.jsx   # Environment manager
│   │   │   └── WorkspacePage.jsx   # Main workspace
│   │   ├── components/
│   │   │   ├── chat/
│   │   │   │   ├── ChatPanel.jsx       # Chat UI + AI
│   │   │   │   └── SessionsSidebar.jsx
│   │   │   └── documents/
│   │   │       ├── ArtifactsPanel.jsx  # View/edit/export docs
│   │   │       └── DocumentsPanel.jsx  # Upload files
│   │   ├── store/
│   │   │   ├── authStore.js    # Zustand auth state
│   │   │   └── envStore.js     # Zustand env state
│   │   └── utils/
│   │       └── api.js          # Axios client with auth
│   ├── package.json
│   └── vite.config.js
│
├── start.sh         # One-command startup (Linux/macOS)
├── start.bat        # One-command startup (Windows)
└── README.md
```

---

## API Reference

### Auth

| Method | Endpoint             | Description         |
| ------ | -------------------- | ------------------- |
| POST   | `/api/auth/register` | Register new user   |
| POST   | `/api/auth/login`    | Login (returns JWT) |
| GET    | `/api/auth/me`       | Get current user    |

### Environments

| Method | Endpoint                 | Description           |
| ------ | ------------------------ | --------------------- |
| GET    | `/api/environments/`     | List all environments |
| POST   | `/api/environments/`     | Create environment    |
| PATCH  | `/api/environments/{id}` | Update environment    |
| DELETE | `/api/environments/{id}` | Delete environment    |

### Sessions (Chat)

| Method | Endpoint                     | Description                   |
| ------ | ---------------------------- | ----------------------------- |
| GET    | `/api/sessions/env/{env_id}` | List sessions                 |
| POST   | `/api/sessions/`             | Create session                |
| POST   | `/api/sessions/{id}/chat`    | Send message, get AI response |
| DELETE | `/api/sessions/{id}`         | Delete session                |

### Documents (Uploads)

| Method | Endpoint                             | Description  |
| ------ | ------------------------------------ | ------------ |
| GET    | `/api/documents/env/{env_id}`        | List uploads |
| POST   | `/api/documents/env/{env_id}/upload` | Upload file  |
| DELETE | `/api/documents/{id}`                | Delete file  |

### Artifacts (Generated Docs)

| Method | Endpoint                                | Description              |
| ------ | --------------------------------------- | ------------------------ |
| GET    | `/api/artifacts/env/{env_id}`           | List artifacts           |
| GET    | `/api/artifacts/{id}`                   | Get artifact             |
| PATCH  | `/api/artifacts/{id}`                   | Update (creates version) |
| GET    | `/api/artifacts/{id}/history`           | Get version history      |
| POST   | `/api/artifacts/{id}/restore/{version}` | Restore version          |
| GET    | `/api/artifacts/{id}/export/{fmt}`      | Export (md/txt/docx)     |
| DELETE | `/api/artifacts/{id}`                   | Delete artifact          |

### Convert

| Method | Endpoint                        | Description           |
| ------ | ------------------------------- | --------------------- |
| POST   | `/api/convert/text-to-markdown` | Plain text → Markdown |
| POST   | `/api/convert/markdown-to-text` | Markdown → plain text |
| POST   | `/api/convert/markdown-to-html` | Markdown → HTML       |

---

## Document Templates

### MOM (Minutes of Meeting)

```markdown
# Minutes of Meeting

**Date:** YYYY-MM-DD HH:MM UTC
**Meeting Type:** Update | Discussion | Decision

## Goal

...

## Agenda

- Item one
- Item two

## Next Steps

- @name — task — by Due-Date
```

### Notes

```markdown
# Notes

**Date:** ...

## Design Considerations

## Constraints / Limitations

## Open Technical Questions

## Follow-up Analysis Required

## Tools / Environments Mentioned
```

### Risks & Blockers

```markdown
# Risks & Blockers

**Date:** ...

## Identified Risks

## Dependencies

## Escalation Points
```

---

## Configuration Options

| Variable          | Default                   | Description                          |
| ----------------- | ------------------------- | ------------------------------------ |
| `GROQ_API_KEY`    | —                         | **Required.** Your Groq API key      |
| `GROQ_MODEL`      | `llama-3.3-70b-versatile` | Groq model to use                    |
| `SECRET_KEY`      | —                         | **Change in production!** JWT secret |
| `DATABASE_URL`    | SQLite                    | DB connection string                 |
| `UPLOAD_DIR`      | `./uploads`               | File upload directory                |
| `OUTPUT_DIR`      | `./outputs`               | Export output directory              |
| `MAX_UPLOAD_SIZE` | `10485760`                | Max file size (10 MB)                |

---

## Production Notes

- Replace `SECRET_KEY` with a cryptographically random value
- Consider PostgreSQL for production: `DATABASE_URL=postgresql+asyncpg://user:pass@host/db`
- Add HTTPS via a reverse proxy (nginx, Caddy)
- Build frontend: `npm run build` → serve `dist/` folder
