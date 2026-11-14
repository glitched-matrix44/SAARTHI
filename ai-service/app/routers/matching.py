from fastapi import APIRouter, Depends, HTTPException
from app.core.security import verify_internal_api_key
from app.schemas.matching import JobMatchRequest
from app.services.matching_service import calculate_job_match

router = APIRouter(prefix="/api/matching", tags=["Matching AI"], dependencies=[Depends(verify_internal_api_key)])

@router.post("/analyze")
async def analyze_match_endpoint(payload: JobMatchRequest):
    """
    Compute compatibility score and skill gap between parsed resume and job description.
    """
    try:
        result = calculate_job_match(payload.resumeData, payload.jobDescription, payload.jobTitle or "")
        return {
            "success": True,
            "data": result
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to match resume to job: {str(e)}")
