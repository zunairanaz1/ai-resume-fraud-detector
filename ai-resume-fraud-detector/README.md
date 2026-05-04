# ⚡ AI Resume Fraud Detector

> **"Hack the Lies. Hire the Truth."**

A full-stack, GenAI-powered system that analyzes resumes and detects fraud using Claude AI, NLP, and a Cyber AI dashboard interface.

---

## 🧠 Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│  Frontend  (Vanilla React • Cyber UI • index.html)  │
│  • Upload Panel  • Processing Terminal  • Results   │
└───────────────────────┬─────────────────────────────┘
                        │ REST (JSON)
┌───────────────────────▼─────────────────────────────┐
│  Backend  (FastAPI • Python)                        │
│  ├─ resume_parser.py  → PDF / DOCX / TXT extraction │
│  ├─ fraud_analyzer.py → Local NLP + Claude AI       │
│  └─ database.py       → MongoDB / SQLite            │
└─────────────────────────────────────────────────────┘
```

---

## 📁 Project Structure

```
ai-resume-fraud-detector/
├── frontend/
│   └── index.html          ← Full standalone UI (open in browser)
├── backend/
│   ├── main.py             ← FastAPI entry point
│   ├── models.py           ← Pydantic request/response schemas
│   ├── resume_parser.py    ← PDF/DOCX/TXT text extraction
│   ├── fraud_analyzer.py   ← AI + NLP fraud detection engine
│   ├── database.py         ← MongoDB / SQLite persistence
│   └── requirements.txt    ← Python dependencies
├── sample_data/
│   ├── sample_fraudulent_resume.txt
│   └── sample_clean_resume.txt
└── README.md
```

---

## 🚀 Quick Start

### Option A — Frontend Only (No Backend Required)

1. Open `frontend/index.html` directly in any modern browser.
2. Enter your **Anthropic API key** on the landing screen.
3. Upload a `.pdf`, `.docx`, or `.txt` resume → click **Run Fraud Analysis**.

> The frontend calls the Anthropic API directly from your browser. Your key is never stored.

---

### Option B — Full Stack (Frontend + FastAPI Backend)

#### 1. Clone & Install

```bash
cd backend
pip install -r requirements.txt
python -m spacy download en_core_web_sm   # optional NLP model
```

#### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env:
ANTHROPIC_API_KEY=sk-ant-...
MONGODB_URI=mongodb://localhost:27017   # optional; falls back to SQLite
```

#### 3. Start Backend

```bash
uvicorn main:app --reload --port 8000
```

API docs available at: `http://localhost:8000/api/docs`

#### 4. Open Frontend

Open `frontend/index.html` in your browser — it's ready to connect to the backend.

---

## 🔌 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET`  | `/api/health` | Health check |
| `POST` | `/api/analyze` | Upload & analyze resume |
| `GET`  | `/api/results/{job_id}` | Retrieve stored result |
| `GET`  | `/api/results` | List all analyses |

### POST `/api/analyze` — Form Data

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `file` | File | ✅ | Resume (.pdf/.docx/.txt) |
| `job_description` | string | ❌ | Job posting for cross-matching |
| `api_key` | string | ❌ | Overrides ANTHROPIC_API_KEY env var |

### Example Response

```json
{
  "job_id": "a1b2c3d4",
  "filename": "john_doe_resume.pdf",
  "fraud_score": 78,
  "risk_level": "High",
  "candidate_name": "John Doe",
  "ai_explanation": "The candidate graduated in 2021 yet claims 13 years of senior-level experience, an impossible timeline...",
  "reasons": [
    "Claims 15 years experience but graduated in 2021",
    "Concurrent roles at CryptoVault and CloudSystems overlap by 3 years"
  ],
  "flagged_sections": ["Work Experience", "Education"],
  "verified_sections": ["Skills"],
  "timeline_issues": ["2009–2012 at CryptoVault overlaps 2012–2015 at CloudSystems"],
  "skill_issues": ["Principal ML Engineer claimed with only 2 years since graduation"],
  "recommendations": [
    "Request verified degree certificate",
    "Conduct in-depth technical interview",
    "Contact previous employers for reference verification"
  ],
  "section_scores": {
    "Education": 85,
    "Work Experience": 30,
    "Skills": 60,
    "Certifications": 70
  }
}
```

---

## 🎨 UI Theme

| Color | Hex | Meaning |
|-------|-----|---------|
| Background | `#050505` | Pure dark |
| Primary Neon | `#8A2BE2` | AI / System |
| Secondary Neon | `#00FF9F` | Verified / Safe |
| Accent | `#00E5FF` | Cyan highlights |
| Danger | `#FF3B3B` | Fraud detected |
| Text | `#EAEAEA` | Soft white |

**Fonts:** `Orbitron` (headings) + `Fira Code` (terminal/body)

---

## 🔍 Fraud Detection Modules

| Module | Method | Description |
|--------|--------|-------------|
| Timeline Checker | Regex + date parsing | Detects overlaps, gaps, future dates |
| Skill Auditor | Keyword heuristics | Senior skills vs junior experience |
| GenAI Analysis | Claude claude-opus-4-5 | Deep semantic fraud detection |
| JD Matching | Claude AI | Cross-references job description |
| Section Scorer | Claude AI | Per-section risk scoring (0–100) |

---

## 🧪 Testing

```bash
# Run backend tests
cd backend
pytest tests/ -v

# Test with sample resumes
curl -X POST http://localhost:8000/api/analyze \
  -F "file=@../sample_data/sample_fraudulent_resume.txt" \
  -F "api_key=sk-ant-..."
```

---

## 🐳 Docker (Optional)

```bash
# Build image
docker build -t resume-fraud-detector ./backend

# Run container
docker run -p 8000:8000 \
  -e ANTHROPIC_API_KEY=sk-ant-... \
  resume-fraud-detector
```

---

## ⚠️ Constraints & Notes

- The frontend (`index.html`) is fully self-contained — zero build step needed.
- API key is used client-side only; **never committed to source control**.
- For production, move API calls server-side and serve via HTTPS.
- PDF parsing works best for text-based PDFs; scanned images require OCR (not included).

---

## 📄 License

MIT — Free for educational and commercial use.

---

*Built with Claude AI · FastAPI · React · Fira Code · Orbitron*
