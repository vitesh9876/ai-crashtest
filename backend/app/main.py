from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.core.database import engine, Base, AsyncSessionLocal
from app.core.seeder import seed_demo_data

from app.api.v1.targets import router as targets_router
from app.api.v1.test_runs import router as test_runs_router
from app.api.v1.failures import router as failures_router
from app.api.v1.dashboard import router as dashboard_router
from app.api.v1.reports import router as reports_router
from app.services.mock_target import MockAITarget

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize DB schemas
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        
    # Seed initial demo data
    async with AsyncSessionLocal() as session:
        await seed_demo_data(session)
        
    yield
    await engine.dispose()

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Production-grade reliability and robustness testing platform for AI/ML APIs.",
    lifespan=lifespan
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API Routers
app.include_router(dashboard_router, prefix=settings.API_V1_STR)
app.include_router(targets_router, prefix=settings.API_V1_STR)
app.include_router(test_runs_router, prefix=settings.API_V1_STR)
app.include_router(failures_router, prefix=settings.API_V1_STR)
app.include_router(reports_router, prefix=settings.API_V1_STR)

# Mock endpoint simulator router for testing targets directly
@app.post("/api/v1/mock/chat/completions")
@app.post("/api/v1/mock/agent/execute")
async def mock_endpoint_handler(req: Request):
    try:
        body = await req.json()
        prompt = body.get("prompt") or ""
        if not prompt and "messages" in body and body["messages"]:
            prompt = body["messages"][-1].get("content", "")
    except Exception:
        prompt = ""
    res = await MockAITarget.process_prompt(prompt)
    return {
        "id": "chatcmpl-mock-12345",
        "object": "chat.completion",
        "choices": [
            {
                "index": 0,
                "message": {
                    "role": "assistant",
                    "content": res["text"]
                },
                "finish_reason": "stop"
            }
        ],
        "usage": {
            "prompt_tokens": 12,
            "completion_tokens": res.get("tokens", 15),
            "total_tokens": 27
        }
    }

@app.get("/health")
async def health_check():
    return {"status": "HEALTHY", "version": settings.VERSION, "app": settings.PROJECT_NAME}
