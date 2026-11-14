import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    AI_PORT: int = 8000
    AI_SECRET_KEY: str = os.getenv("AI_SECRET_KEY", "applyiq_internal_secret_api_key_ai_service_2025")
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    MODEL_NAME: str = "gpt-4o-mini"
    EMBEDDING_MODEL: str = "all-MiniLM-L6-v2"

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
