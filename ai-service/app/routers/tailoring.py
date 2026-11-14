from fastapi import APIRouter, Depends, HTTPException
from app.core.security import verify_internal_api_key
from app.schemas.tailoring import TailorResumeRequest, CoverLetterRequest
from app.services.tailoring_service import tailor_resume_bullets, generate_cover_letter

router = APIRouter(prefix="/api/tailoring", tags=["Tailoring AI"], dependencies=[Depends(verify_internal_api_key)])

@router.post("/optimize")
async def optimize_resume_endpoint(payload: TailorResumeRequest):
    """
    Generate tailored bullet points and summaries without hallucinating facts.
    """
    try:
        result = tailor_resume_bullets(payload.resumeData, payload.jobDescription, payload.jobTitle or "")
        return {
            "success": True,
            "data": result
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to optimize resume: {str(e)}")

@router.post("/cover-letter")
async def generate_cover_letter_endpoint(payload: CoverLetterRequest):
    """
    Generate tailored cover letter based solely on user-provided data.
    """
    try:
        content = generate_cover_letter(
            payload.candidateName or "Applicant",
            payload.resumeData or {},
            payload.company,
            payload.jobTitle,
            payload.tone or "Professional"
        )
        return {
            "success": True,
            "data": { "content": content }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate cover letter: {str(e)}")
