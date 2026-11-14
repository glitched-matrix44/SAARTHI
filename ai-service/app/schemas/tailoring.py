from pydantic import BaseModel
from typing import List, Optional, Dict, Any

class TailorResumeRequest(BaseModel):
    resumeData: Dict[str, Any]
    jobDescription: str
    jobTitle: Optional[str] = ""

class TailoredExperienceItem(BaseModel):
    company: str
    role: str
    originalBullets: List[str]
    tailoredBullets: List[str]

class TailorResumeResponse(BaseModel):
    targetRole: str
    optimizedSummary: str
    optimizedExperience: List[TailoredExperienceItem]
    highlightedKeywords: List[str]

class CoverLetterRequest(BaseModel):
    candidateName: Optional[str] = "Applicant"
    resumeData: Optional[Dict[str, Any]] = None
    company: str
    jobTitle: str
    tone: Optional[str] = "Professional"

class CoverLetterResponse(BaseModel):
    content: str
