"""
models.py — Pydantic schemas for AI Resume Fraud Detector
"""

from typing import List, Optional, Dict
from pydantic import BaseModel, Field


class SectionScores(BaseModel):
    Education: int = Field(..., ge=0, le=100)
    Work_Experience: int = Field(..., alias="Work Experience", ge=0, le=100)
    Skills: int = Field(..., ge=0, le=100)
    Certifications: int = Field(..., ge=0, le=100)

    class Config:
        populate_by_name = True


class AnalysisResult(BaseModel):
    """Full fraud-detection report returned by the API."""

    job_id: str = Field(..., description="Unique analysis job identifier")
    filename: Optional[str] = Field(None, description="Original uploaded filename")
    timestamp: Optional[str] = Field(None, description="ISO timestamp of analysis")

    # ── Core fraud fields ──
    fraud_score: int = Field(..., ge=0, le=100, description="0 = clean, 100 = definite fraud")
    risk_level: str = Field(..., description="Low | Medium | High")
    candidate_name: str = Field("Unknown", description="Extracted candidate name")

    # ── Explanations ──
    ai_explanation: str = Field(..., description="Human-readable AI summary")
    reasons: List[str] = Field(default_factory=list, description="Specific fraud indicators")
    recommendations: List[str] = Field(default_factory=list, description="HR recommendations")

    # ── Section analysis ──
    flagged_sections: List[str] = Field(default_factory=list)
    verified_sections: List[str] = Field(default_factory=list)
    timeline_issues: List[str] = Field(default_factory=list)
    skill_issues: List[str] = Field(default_factory=list)
    section_scores: Optional[Dict[str, int]] = Field(None)

    class Config:
        json_schema_extra = {
            "example": {
                "job_id": "abc-123",
                "filename": "john_doe_resume.pdf",
                "fraud_score": 72,
                "risk_level": "High",
                "candidate_name": "John Doe",
                "ai_explanation": "Multiple timeline overlaps detected...",
                "reasons": ["Graduation year conflict", "Skill mismatch"],
                "flagged_sections": ["Work Experience", "Education"],
                "verified_sections": ["Skills"],
                "timeline_issues": ["2015–2017 overlaps 2014–2016"],
                "skill_issues": ["Kubernetes expertise claimed despite 1 yr exp"],
                "recommendations": ["Request degree certificate", "Conduct technical interview"],
                "section_scores": {
                    "Education": 80,
                    "Work Experience": 65,
                    "Skills": 70,
                    "Certifications": 50,
                },
            }
        }


class AnalysisRequest(BaseModel):
    """For JSON-based analysis requests (text already extracted)."""

    resume_text: str = Field(..., min_length=50)
    job_description: Optional[str] = ""
    api_key: Optional[str] = ""
