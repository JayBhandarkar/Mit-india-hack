import os
from dotenv import load_dotenv

# Load .env file from the backend directory first, then root if present
backend_env = os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env")
root_env = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), ".env")

if os.path.exists(backend_env):
    load_dotenv(backend_env, override=True)
elif os.path.exists(root_env):
    load_dotenv(root_env, override=True)

class Settings:
    PROJECT_NAME: str = os.getenv("PROJECT_NAME", "ClaimPilot AI")
    VERSION: str = os.getenv("VERSION", "1.0.0")
    API_V1_STR: str = os.getenv("API_V1_STR", "/api/v1")
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    SUPABASE_URL: str = os.getenv("SUPABASE_URL", "https://erinxumchwymwyidsfeg.supabase.co")
    SUPABASE_ANON_KEY: str = os.getenv("SUPABASE_ANON_KEY", "")
    ALLOWED_ORIGINS: list = ["*"]

settings = Settings()
