import os

class Settings:
    PROJECT_NAME: str = "ClaimPilot AI"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    ALLOWED_ORIGINS: list = ["*"]

settings = Settings()
