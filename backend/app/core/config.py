import os
from pydantic_settings import BaseSettings
from typing import List

class Settings(BaseSettings):
    PROJECT_NAME: str = "AI CrashTest"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    # SQLite async default for easy local zero-config run, can point to PostgreSQL via env
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///./aicrashtest.db")
    
    SECRET_KEY: str = os.getenv("SECRET_KEY", "aicrashtest_super_secret_jwt_key_2026_robustness_test")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7 # 7 days
    
    # CORS
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:3001",
        "http://localhost:8000",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:8000"
    ]
    
    # Test Runner Limits
    MAX_CONCURRENT_REQUESTS: int = 10
    DEFAULT_TIMEOUT_SECONDS: float = 15.0
    MAX_RETRIES: int = 2

    class Config:
        case_sensitive = True

settings = Settings()
