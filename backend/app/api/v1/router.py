from fastapi import APIRouter
from app.api.v1.claims import router as claims_router
from app.api.v1.fraud import router as fraud_router
from app.api.v1.ai_agent import router as ai_agent_router
from app.api.v1.auth import router as auth_router
from app.api.v1.damage_estimation import router as damage_router
from app.api.v1.cost_estimation import router as cost_router

api_router = APIRouter()
api_router.include_router(claims_router,   prefix="/claims",           tags=["Claims"])
api_router.include_router(fraud_router,    prefix="/fraud",            tags=["Fraud Engine"])
api_router.include_router(ai_agent_router, prefix="/agent",            tags=["AI Agent"])
api_router.include_router(damage_router,   prefix="/damage",           tags=["Damage Estimation"])
api_router.include_router(cost_router,     prefix="/cost-estimation",  tags=["Cost Estimation"])
