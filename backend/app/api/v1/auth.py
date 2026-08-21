from fastapi import APIRouter, HTTPException, Depends, Header
from typing import Optional, Dict
import hashlib
import hmac
import base64
import json
import time
import os
from app.models.officer import (
    UserProfile,
    LoginRequest,
    RegisterRequest,
    AuthResponse
)
from app.db.supabase_client import supabase_service

router = APIRouter()

SECRET_KEY = os.getenv("JWT_SECRET_KEY", "claimpilot-secret-jwt-key-2026")

# In-memory user registry that persists during the server run
ACTIVE_USERS: Dict[str, Dict] = {
    "admin@claimpilot.com": {
        "id": "usr_admin",
        "name": "Claims Administrator",
        "email": "admin@claimpilot.com",
        "password_hash": hashlib.sha256("Password123!".encode()).hexdigest(),
        "avatar_url": None,
        "joined_at": "2026-01-01"
    }
}

# User file stored outside app/ to prevent uvicorn watchfiles reloading
USERS_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__)))), "backend_users.json")

def load_users() -> Dict[str, Dict]:
    try:
        if os.path.exists(USERS_FILE):
            with open(USERS_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                if isinstance(data, dict):
                    ACTIVE_USERS.update(data)
    except Exception as e:
        print("User store load note:", e)
    return ACTIVE_USERS

def save_users():
    try:
        with open(USERS_FILE, "w", encoding="utf-8") as f:
            json.dump(ACTIVE_USERS, f, indent=2)
    except Exception as e:
        print("User store save note:", e)

# Initial load
load_users()

def create_token(payload: dict) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    header_b64 = base64.urlsafe_b64encode(json.dumps(header).encode()).decode().rstrip("=")
    
    payload_copy = payload.copy()
    payload_copy["exp"] = int(time.time()) + 86400 * 7  # 7 days validity
    payload_b64 = base64.urlsafe_b64encode(json.dumps(payload_copy).encode()).decode().rstrip("=")
    
    signature = hmac.new(
        SECRET_KEY.encode(),
        f"{header_b64}.{payload_b64}".encode(),
        hashlib.sha256
    ).digest()
    sig_b64 = base64.urlsafe_b64encode(signature).decode().rstrip("=")
    
    return f"{header_b64}.{payload_b64}.{sig_b64}"

def verify_token(token: str) -> dict:
    try:
        parts = token.split(".")
        if len(parts) != 3:
            raise ValueError("Invalid token format")
        
        header_b64, payload_b64, sig_b64 = parts
        
        expected_sig = hmac.new(
            SECRET_KEY.encode(),
            f"{header_b64}.{payload_b64}".encode(),
            hashlib.sha256
        ).digest()
        expected_sig_b64 = base64.urlsafe_b64encode(expected_sig).decode().rstrip("=")
        
        if not hmac.compare_digest(sig_b64, expected_sig_b64):
            raise ValueError("Signature mismatch")
        
        padding = "=" * (4 - len(payload_b64) % 4) if len(payload_b64) % 4 else ""
        payload_json = base64.urlsafe_b64decode(payload_b64 + padding).decode()
        payload = json.loads(payload_json)
        
        if payload.get("exp", 0) < time.time():
            raise ValueError("Token expired")
            
        return payload
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Invalid or expired credentials: {str(e)}")

def get_current_user(authorization: Optional[str] = Header(None)) -> UserProfile:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Authentication token required. Please sign in.")
    
    token = authorization.split(" ")[1]
    payload = verify_token(token)
    email = payload.get("email")
    
    user_data = ACTIVE_USERS.get(email)
    if not user_data:
        user_data = supabase_service.fetch_officer_by_badge_or_email(email)
        if user_data:
            ACTIVE_USERS[email] = user_data
            
    if not user_data:
        raise HTTPException(status_code=404, detail="User record not found")
        
    return UserProfile(
        id=str(user_data.get("id")),
        name=user_data["name"],
        email=user_data["email"],
        avatar_url=user_data.get("avatar_url"),
        joined_at=user_data.get("joined_at", time.strftime("%Y-%m-%d"))
    )

@router.post("/register", response_model=AuthResponse)
def register_user(req: RegisterRequest):
    """Register a new user and activate account immediately without email rate limits."""
    email_clean = req.email.strip().lower()
    
    if email_clean in ACTIVE_USERS:
        pass_hash = hashlib.sha256(req.password.strip().encode()).hexdigest()
        existing = ACTIVE_USERS[email_clean]
        if existing.get("password_hash") == pass_hash:
            token = create_token({"sub": existing["id"], "email": existing["email"], "name": existing["name"]})
            return AuthResponse(
                access_token=token,
                token_type="bearer",
                user=UserProfile(id=existing["id"], name=existing["name"], email=existing["email"], joined_at=existing.get("joined_at")),
                message="Account already registered. Signed in successfully."
            )
        raise HTTPException(status_code=400, detail="An account with this email already exists. Please sign in.")
        
    pass_hash = hashlib.sha256(req.password.strip().encode()).hexdigest()
    user_id = f"usr_{int(time.time())}"
    
    user_record = {
        "id": user_id,
        "name": req.name.strip(),
        "email": email_clean,
        "password_hash": pass_hash,
        "avatar_url": None,
        "joined_at": time.strftime("%Y-%m-%d")
    }
    
    ACTIVE_USERS[email_clean] = user_record
    save_users()
    
    token_payload = {
        "sub": user_record["id"],
        "email": user_record["email"],
        "name": user_record["name"]
    }
    
    token = create_token(token_payload)
    profile = UserProfile(
        id=str(user_record["id"]),
        name=user_record["name"],
        email=user_record["email"],
        avatar_url=user_record.get("avatar_url"),
        joined_at=user_record.get("joined_at")
    )
    
    return AuthResponse(
        access_token=token,
        token_type="bearer",
        user=profile,
        message="Account created successfully"
    )

@router.post("/login", response_model=AuthResponse)
def login_user(req: LoginRequest):
    """Authenticate user using email and password."""
    email_clean = req.email.strip().lower()
    req_pass_hash = hashlib.sha256(req.password.strip().encode()).hexdigest()
    
    matched = ACTIVE_USERS.get(email_clean)
    
    if not matched:
        sb_user = supabase_service.fetch_officer_by_badge_or_email(email_clean)
        if sb_user:
            matched = sb_user
            ACTIVE_USERS[email_clean] = matched

    if not matched:
        raise HTTPException(
            status_code=401,
            detail="No account found with this email address. Please sign up."
        )
        
    if matched.get("password_hash") and matched["password_hash"] != req_pass_hash:
        raise HTTPException(
            status_code=401,
            detail="Incorrect password."
        )
        
    token_payload = {
        "sub": str(matched["id"]),
        "email": matched["email"],
        "name": matched["name"]
    }
    
    token = create_token(token_payload)
    profile = UserProfile(
        id=str(matched["id"]),
        name=matched["name"],
        email=matched["email"],
        avatar_url=matched.get("avatar_url"),
        joined_at=matched.get("joined_at", time.strftime("%Y-%m-%d"))
    )
    
    return AuthResponse(
        access_token=token,
        token_type="bearer",
        user=profile,
        message=f"Welcome, {profile.name}"
    )

@router.get("/me", response_model=UserProfile)
def get_me(user: UserProfile = Depends(get_current_user)):
    """Retrieve current authenticated user profile."""
    return user
