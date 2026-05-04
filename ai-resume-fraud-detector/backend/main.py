"""
AI Resume Fraud Detector — FastAPI Backend
==========================================
Entry point: uvicorn main:app --reload --port 8000
"""

import os
import uuid
import logging
from pathlib import Path
from datetime import datetime

from fastapi import FastAPI, File, Form, UploadFile, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from models import AnalysisResult, AnalysisRequest
from resume_parser import extract_text_from_file
from fraud_analyzer import FraudAnalyzer
from database import db_manager  # optional – gracefully skipped if not configured

# ── Logging ──────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s — %(message)s",
    handlers=[logging.StreamHandler()],
)
logger = logging.getLogger("fraud-detector")

# ── FastAPI app ───────────────────────────────────────────────────────────────
app = FastAPI(
    title="AI Resume Fraud Detector",
    description="GenAI-powered resume fraud detection using Claude AI",
    version="2.1.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],          # restrict in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

analyzer = FraudAnalyzer(api_key=os.getenv("ANTHROPIC_API_KEY", ""))


# ── Health check ──────────────────────────────────────────────────────────────
@app.get("/", tags=["Health"])
async def root():
    return {"status": "online", "service": "AI Resume Fraud Detector v2.1.0"}


@app.get("/api/health", tags=["Health"])
async def health():
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "ai_model": "claude-opus-4-5",
    }


# ── Upload + Analyze (single endpoint) ───────────────────────────────────────
@app.post("/api/analyze", response_model=AnalysisResult, tags=["Analysis"])
async def analyze_resume(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(..., description="Resume file (.pdf / .docx / .txt)"),
    job_description: str = Form("", description="Optional job description for cross-matching"),
    api_key: str = Form("", description="Anthropic API key (overrides server env var)"),
):
    """
    Upload a resume and receive a full fraud-detection report.

    Steps:
    1. Save file to disk
    2. Extract text (PDF / DOCX / TXT)
    3. Run NLP + GenAI fraud analysis
    4. Return structured JSON report
    """
    # Validate file type
    allowed = {".pdf", ".docx", ".txt"}
    suffix = Path(file.filename).suffix.lower()
    if suffix not in allowed:
        raise HTTPException(
            status_code=415,
            detail=f"Unsupported file type '{suffix}'. Allowed: {allowed}",
        )

    # Save uploaded file
    job_id = str(uuid.uuid4())
    save_path = UPLOAD_DIR / f"{job_id}{suffix}"
    content = await file.read()
    save_path.write_bytes(content)
    logger.info("Saved upload → %s (%d bytes)", save_path, len(content))

    # Extract text
    try:
        resume_text = extract_text_from_file(save_path)
    except Exception as exc:
        logger.error("Text extraction failed: %s", exc)
        raise HTTPException(status_code=422, detail=f"Could not parse file: {exc}")

    if not resume_text.strip():
        raise HTTPException(status_code=422, detail="No readable text found in the file.")

    # Choose API key (request overrides env)
    effective_key = api_key.strip() or os.getenv("ANTHROPIC_API_KEY", "")
    if not effective_key:
        raise HTTPException(
            status_code=401,
            detail="No Anthropic API key provided. Set ANTHROPIC_API_KEY env var or pass api_key field.",
        )

    # Run analysis
    try:
        result = await analyzer.run(
            resume_text=resume_text,
            job_description=job_description,
            api_key=effective_key,
            job_id=job_id,
            filename=file.filename,
        )
    except Exception as exc:
        logger.error("Analysis error: %s", exc)
        raise HTTPException(status_code=500, detail=str(exc))

    # Persist to DB in background (optional)
    background_tasks.add_task(db_manager.save_result, job_id, result)

    logger.info("Job %s complete — fraud_score=%d", job_id, result.fraud_score)
    return result


# ── Retrieve stored result ────────────────────────────────────────────────────
@app.get("/api/results/{job_id}", response_model=AnalysisResult, tags=["Analysis"])
async def get_result(job_id: str):
    """Retrieve a previously computed analysis result by job ID."""
    result = await db_manager.get_result(job_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Result not found.")
    return result


# ── List recent analyses ──────────────────────────────────────────────────────
@app.get("/api/results", tags=["Analysis"])
async def list_results(limit: int = 20, skip: int = 0):
    """Return a paginated list of past analysis results."""
    results = await db_manager.list_results(limit=limit, skip=skip)
    return {"results": results, "count": len(results)}
