from pydantic import BaseModel
from typing import List, Optional, Dict, Any

class StarFramework(BaseModel):
    situation: Optional[str] = ""
    task: Optional[str] = ""
    action: Optional[str] = ""
    result: Optional[str] = ""

class QuestionItem(BaseModel):
    category: str
    difficulty: str
    question: str
    starFramework: Optional[StarFramework] = None
    modelAnswer: str
    tips: str

class InterviewPrepRequest(BaseModel):
    jobTitle: str
    company: Optional[str] = ""
    difficulty: Optional[str] = "Medium"

class InterviewPrepResponse(BaseModel):
    questions: List[QuestionItem]

class AnswerEvaluationScores(BaseModel):
    relevance: int
    technicalAccuracy: int
    completeness: int
    clarity: int
    communicationStructure: int
    overall: int

class MockAnswerRequest(BaseModel):
    question: str
    userAnswer: str
    role: str
    questionNumber: int
    totalQuestions: int

class MockAnswerResponse(BaseModel):
    scores: AnswerEvaluationScores
    feedback: str
    suggestedModelAnswer: str
    nextQuestion: Optional[str] = None
