import os
import warnings
from typing import List
from dotenv import load_dotenv

# Load .env file on module import
load_dotenv()


class Settings:
    """
    Application settings loaded from environment variables and .env file.
    Priority order:
    1. Load from .env file (if it exists) — via python-dotenv
    2. Load from environment variables
    3. Use the default values specified here
    """
    # Application
    APP_NAME: str = os.getenv("APP_NAME", "EnvFlow")
    DEBUG: bool = os.getenv("DEBUG", "False").lower() == "true"

    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///./envflow.db")

    # Authentication
    SECRET_KEY: str = os.getenv("SECRET_KEY", "")
    ALGORITHM: str = os.getenv("ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", str(60 * 24 * 7)))

    # Groq/LLM
    GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")
    GROQ_MODEL: str = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

    # File uploads and exports
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", "./uploads")
    OUTPUT_DIR: str = os.getenv("OUTPUT_DIR", "./outputs")
    MAX_UPLOAD_SIZE: int = int(os.getenv("MAX_UPLOAD_SIZE", str(10 * 1024 * 1024)))

    # CORS
    ALLOWED_ORIGINS: List[str] = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173").split(",")

    def __init__(self):
        """Validate settings on initialization."""
        self._validate_settings()

    def _validate_settings(self):
        """Validate critical settings and warn if using defaults or missing required values."""
        # Check SECRET_KEY
        if not self.SECRET_KEY or self.SECRET_KEY == "":
            warnings.warn(
                "⚠️  SECRET_KEY is not set. Using empty default. "
                "For production, set SECRET_KEY in backend/.env or as an environment variable.",
                RuntimeWarning
            )
        
        # Check GROQ_API_KEY
        if not self.GROQ_API_KEY or self.GROQ_API_KEY == "":
            warnings.warn(
                "⚠️  GROQ_API_KEY not set. AI features will be disabled. "
                "Set GROQ_API_KEY in backend/.env or as an environment variable.",
                RuntimeWarning
            )
        
        # Check DATABASE_URL for development defaults
        if self.DATABASE_URL == "sqlite+aiosqlite:///./envflow.db":
            print(f"ℹ️  Using default SQLite database: {self.DATABASE_URL}")
        
        # Check ALLOWED_ORIGINS
        if not self.ALLOWED_ORIGINS or len(self.ALLOWED_ORIGINS) == 0:
            warnings.warn(
                "⚠️  ALLOWED_ORIGINS is empty. CORS will not allow any origins. "
                "Set ALLOWED_ORIGINS in backend/.env",
                RuntimeWarning
            )


settings = Settings()
