from fastapi import Header, HTTPException, status
from app.core.config import settings

def verify_internal_api_key(x_internal_api_key: str = Header(...)):
    """
    Ensure requests to AI Microservice originate from the verified Node.js Main Backend.
    """
    if x_internal_api_key != settings.AI_SECRET_KEY:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid internal authentication key"
        )
    return True
