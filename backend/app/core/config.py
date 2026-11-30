import os
from typing import List
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    PROJECT_NAME: str = "CyberShield AI"
    VERSION: str = "0.2.0"
    API_V1_STR: str = "/api/v1"
    
    # Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "dev-secret-key-cybershield-ai-soc-2026-super-secure-change-in-prod")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    
    # Database: Default PostgreSQL, with SQLite fallback if needed
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", 
        "postgresql+asyncpg://mishikaparshva@localhost:5432/cybershield"
    )
    
    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
    ]
    
    # File Uploads
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", os.path.join(os.path.dirname(__file__), "..", "..", "uploads"))
    MAX_UPLOAD_SIZE_BYTES: int = 10 * 1024 * 1024  # 10 MB
    ALLOWED_EXTENSIONS: set = {
        "pdf", "png", "jpg", "jpeg", "txt", "eml", "msg", "pcap", "log", "json", "csv"
    }
    
    # Demo and Seed
    DEMO_MODE: bool = True
    AUTO_SEED: bool = True

    class Config:
        case_sensitive = True
        env_file = ".env"


settings = Settings()
