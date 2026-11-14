from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import resume, matching, tailoring, interviews
from app.core.config import settings

app = FastAPI(
    title="ApplyIQ AI Microservice",
    description="Dedicated AI microservice powering resume parsing, semantic matching, tailoring, and mock interviews for ApplyIQ.",
    version="1.0.0"
)

# Internal CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Routers
app.include_router(resume.router)
app.include_router(matching.router)
app.include_router(tailoring.router)
app.include_router(interviews.router)

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "applyiq-ai-service",
        "version": "1.0.0"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=settings.AI_PORT, reload=True)
