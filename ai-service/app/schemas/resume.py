from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

class ContactInfo(BaseModel):
    name: Optional[str] = ""
    email: Optional[str] = ""
    phone: Optional[str] = ""
    location: Optional[str] = ""
    linkedin: Optional[str] = ""
    github: Optional[str] = ""

class EducationEntry(BaseModel):
    institution: Optional[str] = ""
    degree: Optional[str] = ""
    year: Optional[str] = ""
    gpa: Optional[str] = ""

class SkillsSchema(BaseModel):
    technical: List[str] = []
    soft: List[str] = []

class ExperienceEntry(BaseModel):
    company: Optional[str] = ""
    role: Optional[str] = ""
    duration: Optional[str] = ""
    description: List[str] = []

class ProjectEntry(BaseModel):
    name: Optional[str] = ""
    description: Optional[str] = ""
    technologies: List[str] = []
    link: Optional[str] = ""

class ParsedResumeData(BaseModel):
    contact: ContactInfo = ContactInfo()
    education: List[EducationEntry] = []
    skills: SkillsSchema = SkillsSchema()
    experience: List[ExperienceEntry] = []
    projects: List[ProjectEntry] = []
    rawText: Optional[str] = ""

class WeakBulletPoint(BaseModel):
    original: str
    critique: str
    suggestion: str

class SectionScores(BaseModel):
    contact: int = 0
    education: int = 0
    skills: int = 0
    experience: int = 0
    formatting: int = 0

class ResumeAnalysisRequest(BaseModel):
    parsedData: Dict[str, Any]
    rawText: Optional[str] = ""

class ResumeAnalysisResponse(BaseModel):
    overallScore: int
    atsScore: int
    sectionScores: SectionScores
    missingSections: List[str]
    weakBulletPoints: List[WeakBulletPoint]
    detectedSkills: List[str]
    recommendations: List[str]
