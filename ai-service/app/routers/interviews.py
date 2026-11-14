from fastapi import APIRouter, Depends, HTTPException
from app.core.security import verify_internal_api_key
from app.schemas.interview import InterviewPrepRequest, MockAnswerRequest
from app.services.interview_service import generate_interview_prep, evaluate_mock_answer

router = APIRouter(prefix="/api/interviews", tags=["Interview AI"], dependencies=[Depends(verify_internal_api_key)])

@router.post("/generate")
async def generate_prep_endpoint(payload: InterviewPrepRequest):
    """
    Generate targeted interview questions across Technical, Behavioral, DSA, and HR categories.
    """
    try:
        questions = generate_interview_prep(payload.jobTitle, payload.company or "", payload.difficulty or "Medium")
        return {
            "success": True,
            "data": { "questions": questions }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate interview prep: {str(e)}")

@router.post("/evaluate")
async def evaluate_mock_endpoint(payload: MockAnswerRequest):
    """
    Evaluate user's mock interview answer across 5 dimensions and return next question.
    """
    try:
        eval_result = evaluate_mock_answer(
            payload.question,
            payload.userAnswer,
            payload.role,
            payload.questionNumber,
            payload.totalQuestions
        )
        return {
            "success": True,
            "data": eval_result
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to evaluate answer: {str(e)}")
