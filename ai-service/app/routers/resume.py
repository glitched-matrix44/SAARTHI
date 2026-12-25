from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, Body
from app.core.security import verify_internal_api_key
from app.schemas.resume import ResumeAnalysisRequest, ResumeAnalysisResponse
from app.services.parser_service import extract_text_from_pdf, parse_resume_sections
from app.services.analyzer_service import analyze_resume_quality

router = APIRouter(prefix="/api/resume", tags=["Resume AI"], dependencies=[Depends(verify_internal_api_key)])

@router.post("/parse")
async def parse_resume_endpoint(file: UploadFile = File(...)):
    """
    Extract text from PDF, DOCX, or TXT and parse into structured sections.
    """
    try:
        file_bytes = await file.read()
        raw_text = extract_text_from_pdf(file_bytes, file.filename or "")
        if len(raw_text.strip()) < 20:
            raise HTTPException(status_code=422, detail="Could not extract readable text from this file.")
        parsed_data = parse_resume_sections(raw_text)
        return {
            "success": True,
            "data": parsed_data
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to parse resume: {str(e)}")

@router.post("/analyze")
async def analyze_resume_endpoint(payload: ResumeAnalysisRequest):
    """
    Analyze resume for ATS quality, missing sections, and weak bullet points.
    """
    try:
        analysis = analyze_resume_quality(payload.parsedData, payload.rawText or "")
        return {
            "success": True,
            "data": analysis
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to analyze resume: {str(e)}")
