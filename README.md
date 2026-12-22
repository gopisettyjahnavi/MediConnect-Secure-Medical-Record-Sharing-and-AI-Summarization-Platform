# MediConnect — Secure Medical Record Sharing & AI Summarization Platform

MediConnect is a full-stack healthcare platform that lets patients and doctors securely upload medical records, extract text using OCR, generate structured AI clinical summaries, ask natural-language questions across records via Retrieval-Augmented Generation (RAG), and share records through expiring, revocable QR codes.

## Tech Stack

| Category | Technology |
|---|---|
| **Frontend** | React.js (Vite), HTML5, CSS3, JavaScript, React Router, Lucide Icons |
| **Backend** | Python, FastAPI, Pydantic v2 |
| **Database** | PostgreSQL (with SQLite dev fallback) |
| **ORM** | SQLAlchemy 2.0 |
| **Authentication** | JWT (access + refresh tokens), OAuth 2.0 (Password grant + Google Authorization Code flow) |
| **Document Storage** | Local Storage (default) / Cloudinary (env-configurable) |
| **OCR** | PyMuPDF (`fitz`) + Tesseract OCR (`pytesseract`) |
| **AI Summarization** | Groq API (default) or OpenAI API (with offline heuristic fallback) |
| **RAG** | LangChain + text splitting + grounded QA |
| **Vector Database** | FAISS (with keyword fallback when embedding model isn't installed) |
| **QR Code Sharing** | Python `qrcode` library (PNG + base64 data URI) |
| **Security** | HTTPS-ready headers (HSTS in prod), bcrypt hashing, JWT auth, RBAC, audit logging |
| **API Testing** | Postman collection included (`postman/MediConnect.postman_collection.json`) |
| **Dev & VCS** | VS Code workspace config (`.vscode/`), Git |

## Project Structure

```text
mediconnect/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, CORS, security headers, health endpoint
│   │   ├── config.py            # Environment settings
│   │   ├── database.py          # SQLAlchemy engine (PostgreSQL / SQLite)
│   │   ├── models.py            # User, MedicalRecord, ShareToken, AuditLog
│   │   ├── schemas.py           # Pydantic v2 schemas
│   │   ├── security.py          # bcrypt, JWT, OAuth2Bearer, RBAC, audit logger
│   │   ├── seed.py              # Demo accounts & sample records
│   │   ├── routers/             # auth, records, rag, share, admin
│   │   └── services/            # storage, ocr, ai_summary, rag_service, qr_service
│   ├── Dockerfile
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/client.js        # Fetch API wrapper + offline demo preview fallback
│   │   ├── context/AuthContext.jsx
│   │   ├── components/          # Layout, ProtectedRoute, modals, badges
│   │   └── pages/               # Landing, Login, Register, Dashboard, Records, RAG, Shares, SharedView, Audit
│   ├── Dockerfile
│   ├── package.json
│   └── vite.config.js
├── postman/
│   └── MediConnect.postman_collection.json
├── .vscode/
├── docker-compose.yml
└── README.md
```

## Quick Start

### Option A: Docker Compose (Recommended — includes PostgreSQL + Tesseract)

```bash
docker compose up --build
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- Interactive Swagger Docs: http://localhost:8000/docs

### Option B: Run Manually

#### 1. Backend (FastAPI)

Prerequisites: **Python 3.11+**, optional **PostgreSQL 16** (SQLite works out of the box), optional **Tesseract OCR**.

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS / Linux:
source .venv/bin/activate

pip install -r requirements.txt
copy .env.example .env   # Windows (use `cp` on macOS/Linux)
uvicorn app.main:app --reload
```

#### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Even before starting the backend, you can click **"Explore Offline Demo Mode"** on the login page to preview the entire UI.

## Demo Credentials (seeded automatically on first backend start)

| Role | Email | Password |
|---|---|---|
| Patient | `patient@mediconnect.demo` | `Patient@123` |
| Doctor | `doctor@mediconnect.demo` | `Doctor@123` |
| Admin | `admin@mediconnect.demo` | `Admin@123` |

## Environment Configuration (`backend/.env`)

- **LLM Provider:** Set `LLM_PROVIDER=groq` with `GROQ_API_KEY`, or `LLM_PROVIDER=openai` with `OPENAI_API_KEY`. When keys are empty, MediConnect automatically falls back to a safe offline heuristic summary and grounded excerpt retrieval.
- **Database:** Default `DATABASE_URL=sqlite:///./mediconnect.db` for quick testing, or uncomment the PostgreSQL URL (`postgresql+psycopg2://...`).
- **Storage:** Default `STORAGE_BACKEND=local`. Set `STORAGE_BACKEND=cloudinary` and add `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` to store documents in Cloudinary.
- **OAuth 2.0 (Google):** Fill in `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI` to enable Google Sign-In.
- **Tesseract OCR (Windows):** If Tesseract isn't in PATH, set `TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe`.

## API Testing with Postman

Import `postman/MediConnect.postman_collection.json` into Postman.
Run **Auth → Login (Demo Patient)** first — its test script automatically saves the JWT `access_token` into the collection variables so subsequent requests work immediately.

## Security & HTTPS Notes

- JWT access/refresh tokens with expiration and role-based access control (`patient`, `doctor`, `admin`).
- Passwords hashed with `bcrypt`.
- Security response headers enabled (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and `Strict-Transport-Security` when `ENVIRONMENT=production`).
- Terminate TLS/HTTPS via Nginx, Caddy, or a cloud reverse proxy in production.
- Every sensitive action is logged in the `audit_logs` table.
