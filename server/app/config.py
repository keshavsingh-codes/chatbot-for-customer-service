import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "Customer Service Chatbot"
    ENV: str = "development"
    DATABASE_URL: str = "sqlite:///./chatbot.db"
    MODEL_DIR: str = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "training", "models")
    CONFIDENCE_THRESHOLD: float = 0.55
    CORS_ORIGINS: str = "*"

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
