from pydantic import BaseModel
from typing import List, Optional, Dict, Any

class JobMatchRequest(BaseModel):
    resumeData: Dict[str, Any]
    jobDescription: str
    jobTitle: Optional[str] = ""

class MatchBreakdown(BaseModel):
    technicalSkillScore: int
    experienceRelevanceScore: int
    educationScore: int
    keywordMatchScore: int
    semanticSimilarity: int

class JobMatchResponse(BaseModel):
    overallMatchScore: int
    breakdown: MatchBreakdown
    matchedSkills: List[str]
    missingSkills: List[str]
    keywordGaps: List[str]
    explanation: str
    recommendations: List[str]
