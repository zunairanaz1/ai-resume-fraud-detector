"""
resume_parser.py — Extract plain text from PDF, DOCX, and TXT resumes
======================================================================
Dependencies:
    pip install pdfplumber python-docx
"""

import logging
import re
from pathlib import Path
from typing import Optional

logger = logging.getLogger("fraud-detector.parser")


def clean_text(text: str) -> str:
    """
    Normalise extracted text:
    - Collapse excessive whitespace / blank lines
    - Remove non-printable characters
    - Preserve section structure
    """
    text = re.sub(r"\r\n", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"[^\x20-\x7E\n]", " ", text)
    return text.strip()


def extract_from_pdf(path: Path) -> str:
    """Extract text from PDF using pdfplumber (layout-aware)."""
    try:
        import pdfplumber
    except ImportError:
        raise RuntimeError("pdfplumber not installed. Run: pip install pdfplumber")

    pages = []
    with pdfplumber.open(path) as pdf:
        for i, page in enumerate(pdf.pages):
            page_text = page.extract_text(x_tolerance=2, y_tolerance=3)
            if page_text:
                pages.append(f"--- Page {i+1} ---\n{page_text}")
    if not pages:
        logger.warning("pdfplumber extracted no text from %s", path)
    return "\n\n".join(pages)


def extract_from_docx(path: Path) -> str:
    """Extract text from DOCX preserving paragraph order."""
    try:
        from docx import Document
    except ImportError:
        raise RuntimeError("python-docx not installed. Run: pip install python-docx")

    doc = Document(path)
    paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
    # Also extract text from tables
    for table in doc.tables:
        for row in table.rows:
            cells = [c.text.strip() for c in row.cells if c.text.strip()]
            if cells:
                paragraphs.append(" | ".join(cells))
    return "\n".join(paragraphs)


def extract_from_txt(path: Path) -> str:
    """Read plain text files with encoding fallback."""
    for enc in ("utf-8", "latin-1", "cp1252"):
        try:
            return path.read_text(encoding=enc)
        except (UnicodeDecodeError, LookupError):
            continue
    raise ValueError(f"Unable to decode text file: {path}")


def extract_text_from_file(path: Path) -> str:
    """
    Dispatch to the correct extractor based on file suffix.

    Args:
        path: Absolute or relative path to the uploaded resume file.

    Returns:
        Cleaned plain-text content of the resume.

    Raises:
        ValueError: For unsupported file types.
        RuntimeError: If a required library is missing.
    """
    suffix = path.suffix.lower()
    logger.info("Extracting text from %s (type=%s)", path.name, suffix)

    if suffix == ".pdf":
        raw = extract_from_pdf(path)
    elif suffix == ".docx":
        raw = extract_from_docx(path)
    elif suffix == ".txt":
        raw = extract_from_txt(path)
    else:
        raise ValueError(f"Unsupported file type: {suffix}")

    cleaned = clean_text(raw)
    logger.info("Extracted %d characters from %s", len(cleaned), path.name)
    return cleaned


def parse_sections(text: str) -> dict:
    """
    Heuristically split resume text into canonical sections.
    Returns a dict with keys: education, experience, skills, certifications, other.
    """
    section_patterns = {
        "education": r"(education|academic|qualification)",
        "experience": r"(experience|employment|work history|career)",
        "skills": r"(skills|technologies|technical|competencies)",
        "certifications": r"(certif|license|accredit|award)",
    }

    lines = text.split("\n")
    sections: dict = {k: [] for k in section_patterns}
    sections["other"] = []
    current = "other"

    for line in lines:
        stripped = line.strip()
        if not stripped:
            continue
        matched = False
        for sec, pat in section_patterns.items():
            if re.search(pat, stripped, re.IGNORECASE) and len(stripped) < 60:
                current = sec
                matched = True
                break
        sections[current].append(stripped)

    return {k: "\n".join(v) for k, v in sections.items()}
