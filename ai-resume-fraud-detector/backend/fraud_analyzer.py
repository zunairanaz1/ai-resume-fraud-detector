"""
fraud_analyzer.py — Core AI fraud detection engine
===================================================
Combines:
  • Timeline consistency checker (regex + date parsing)
  • Skill authenticity analyzer (keyword heuristics)
  • GenAI analysis via Claude API (primary intelligence)
"""

import re
import json
import logging
import asyncio
from datetime import datetime
from typing import Optional

import anthropic

from models import AnalysisResult

logger = logging.getLogger("fraud-detector.analyzer")


# ─── Timeline utilities ───────────────────────────────────────────────────────

MONTH_MAP = {
    "jan": 1, "feb": 2, "mar": 3, "apr": 4, "may": 5, "jun": 6,
    "jul": 7, "aug": 8, "sep": 9, "oct": 10, "nov": 11, "dec": 12,
    "january": 1, "february": 2, "march": 3, "april": 4,
    "june": 6, "july": 7, "august": 8, "september": 9,
    "october": 10, "november": 11, "december": 12,
}


def parse_year(text: str) -> list[int]:
    """Extract all 4-digit years from a string."""
    return [int(y) for y in re.findall(r"\b(19[89]\d|20[0-3]\d)\b", text)]


def check_timeline(text: str) -> list[str]:
    """
    Detect basic timeline issues:
    - Experience starting before graduation is plausible, but
      claiming 10+ years post-graduation when graduated recently is not.
    - Year ranges that exceed realistic career lengths.
    """
    issues = []
    years = parse_year(text)
    current_year = datetime.now().year

    if years:
        earliest = min(years)
        latest = max(y for y in years if y <= current_year)
        span = latest - earliest

        # Heuristic: if span > 40 yrs it's likely noise, skip
        if 0 < span > 35:
            issues.append(f"Career span of {span} years may be unrealistic.")

        # Look for year ranges in parentheses or dashes: (2010 – 2009)
        range_pat = re.findall(r"(\d{4})\s*[-–—]\s*(\d{4})", text)
        for start, end in range_pat:
            s, e = int(start), int(end)
            if e < s:
                issues.append(f"Reversed date range detected: {s}–{e}")
            if e - s > 20:
                issues.append(f"Single role spanning {e-s} years ({s}–{e}) is unusual.")

        # Future dates
        future = [y for y in years if y > current_year + 1]
        if future:
            issues.append(f"Future year(s) found in resume: {future}")

    return issues


# ─── Skill heuristics ─────────────────────────────────────────────────────────

SENIOR_KEYWORDS = {
    "kubernetes", "aws certified", "gcp", "azure architect", "cto", "principal engineer",
    "machine learning", "deep learning", "llm", "neural network", "blockchain architect",
    "microservices", "system design", "distributed systems",
}

JUNIOR_INDICATORS = {
    "intern", "fresher", "graduate", "entry level", "junior", "0-1 year", "1 year",
    "recent graduate", "bootcamp",
}


def check_skills(text: str) -> list[str]:
    """Flag obvious senior-skill vs junior-experience mismatches."""
    low = text.lower()
    issues = []
    has_senior = any(kw in low for kw in SENIOR_KEYWORDS)
    has_junior = any(kw in low for kw in JUNIOR_INDICATORS)
    if has_senior and has_junior:
        issues.append(
            "Senior-level skills claimed alongside junior-level experience indicators."
        )
    return issues


# ─── Prompt builder ───────────────────────────────────────────────────────────

SYSTEM_PROMPT = """You are an elite AI resume fraud detection analyst.
Respond ONLY with valid JSON — no markdown fences, no extra text."""


def build_user_prompt(resume_text: str, job_description: str) -> str:
    jd_block = (
        f"\n\nJOB DESCRIPTION FOR CROSS-MATCHING:\n{job_description}\n"
        if job_description.strip()
        else ""
    )
    return f"""Analyze the following resume for fraud indicators including:
1. Timeline inconsistencies (gaps, overlaps, impossible experience durations)
2. Skill-experience mismatches (claiming expert-level skills with limited history)
3. Education anomalies (graduation year vs claimed years of experience)
4. Inflated or fabricated job titles
5. Template / copy-paste language patterns
6. Certification claims without backing experience
{jd_block}

RESUME:
{resume_text[:6000]}

Return ONLY this JSON object:
{{
  "fraud_score": <integer 0-100; 0=completely clean, 100=definitely fraudulent>,
  "risk_level": "<Low|Medium|High>",
  "candidate_name": "<full name extracted from resume or 'Unknown'>",
  "ai_explanation": "<2-3 sentence clear summary of key fraud findings or clean assessment>",
  "reasons": ["<specific finding 1>", "<finding 2>"],
  "flagged_sections": ["<e.g. Work Experience>", "<Education>"],
  "verified_sections": ["<e.g. Skills>"],
  "timeline_issues": ["<specific timeline issue or 'None detected'>"],
  "skill_issues": ["<specific skill issue or 'None detected'>"],
  "recommendations": ["<actionable HR recommendation 1>", "<recommendation 2>"],
  "section_scores": {{
    "Education": <0-100>,
    "Work Experience": <0-100>,
    "Skills": <0-100>,
    "Certifications": <0-100>
  }}
}}"""


# ─── Main analyzer class ──────────────────────────────────────────────────────

class FraudAnalyzer:
    """
    Orchestrates all fraud detection modules and calls Claude AI.

    Usage:
        analyzer = FraudAnalyzer(api_key="sk-ant-...")
        result   = await analyzer.run(resume_text, job_description, ...)
    """

    def __init__(self, api_key: str = ""):
        self.default_api_key = api_key

    async def run(
        self,
        resume_text: str,
        job_description: str = "",
        api_key: str = "",
        job_id: str = "unknown",
        filename: str = "",
    ) -> AnalysisResult:
        """
        Full analysis pipeline:
        1. Local heuristics (fast)
        2. Claude AI deep analysis (authoritative)
        3. Merge results
        """
        effective_key = api_key or self.default_api_key
        if not effective_key:
            raise ValueError("Anthropic API key is required.")

        logger.info("[%s] Starting analysis for %s", job_id, filename)

        # ── Step 1: Local heuristics ──────────────────────────────────────────
        local_timeline = check_timeline(resume_text)
        local_skills   = check_skills(resume_text)
        logger.info("[%s] Local checks: %d timeline, %d skill issues",
                    job_id, len(local_timeline), len(local_skills))

        # ── Step 2: Claude AI analysis ────────────────────────────────────────
        ai_result = await self._call_claude(
            resume_text=resume_text,
            job_description=job_description,
            api_key=effective_key,
        )

        # ── Step 3: Merge local heuristics into AI result ─────────────────────
        ai_result.timeline_issues = list(
            set((ai_result.timeline_issues or []) + local_timeline)
        ) or ["None detected"]
        ai_result.skill_issues = list(
            set((ai_result.skill_issues or []) + local_skills)
        ) or ["None detected"]

        # Stamp metadata
        ai_result.job_id  = job_id
        ai_result.filename = filename
        ai_result.timestamp = datetime.utcnow().isoformat()

        return ai_result

    async def _call_claude(
        self, resume_text: str, job_description: str, api_key: str
    ) -> AnalysisResult:
        """Send resume to Claude and parse the structured JSON response."""
        client = anthropic.Anthropic(api_key=api_key)

        prompt = build_user_prompt(resume_text, job_description)

        # Run in thread pool to avoid blocking the event loop
        loop = asyncio.get_event_loop()
        response = await loop.run_in_executor(
            None,
            lambda: client.messages.create(
                model="claude-opus-4-5",
                max_tokens=2000,
                system=SYSTEM_PROMPT,
                messages=[{"role": "user", "content": prompt}],
            ),
        )

        raw = "".join(
            block.text for block in response.content if hasattr(block, "text")
        )
        logger.debug("Claude raw response: %s", raw[:500])

        # Strip any accidental markdown fences
        raw = re.sub(r"```(?:json)?", "", raw).strip()

        data = json.loads(raw)

        # Map to Pydantic model
        return AnalysisResult(
            job_id="",
            fraud_score=int(data.get("fraud_score", 0)),
            risk_level=data.get("risk_level", "Low"),
            candidate_name=data.get("candidate_name", "Unknown"),
            ai_explanation=data.get("ai_explanation", ""),
            reasons=data.get("reasons", []),
            flagged_sections=data.get("flagged_sections", []),
            verified_sections=data.get("verified_sections", []),
            timeline_issues=data.get("timeline_issues", []),
            skill_issues=data.get("skill_issues", []),
            recommendations=data.get("recommendations", []),
            section_scores=data.get("section_scores"),
        )
