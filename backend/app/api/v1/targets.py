import time
import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List

from app.core.database import get_db
from app.models.models import AITarget
from app.schemas.schemas import (
    AITargetCreate,
    AITargetUpdate,
    AITargetResponse,
    TargetTestConnectionRequest,
    TargetTestConnectionResponse
)
from app.services.mock_target import MockAITarget

router = APIRouter(prefix="/targets", tags=["AI Targets"])

@router.get("/", response_model=List[AITargetResponse])
async def list_targets(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(AITarget).order_by(AITarget.created_at.desc()))
    return result.scalars().all()

@router.post("/", response_model=AITargetResponse, status_code=status.HTTP_201_CREATED)
async def create_target(target_in: AITargetCreate, db: AsyncSession = Depends(get_db)):
    db_target = AITarget(
        name=target_in.name,
        description=target_in.description,
        endpoint_url=target_in.endpoint_url,
        http_method=target_in.http_method,
        auth_type=target_in.auth_type,
        auth_header_key=target_in.auth_header_key,
        auth_token=target_in.auth_token,
        headers=target_in.headers,
        system_prompt=target_in.system_prompt,
        request_schema_template=target_in.request_schema_template,
        response_json_path=target_in.response_json_path,
        status="ACTIVE"
    )
    db.add(db_target)
    await db.commit()
    await db.refresh(db_target)
    return db_target

@router.get("/{target_id}", response_model=AITargetResponse)
async def get_target(target_id: str, db: AsyncSession = Depends(get_db)):
    target = await db.get(AITarget, target_id)
    if not target:
        raise HTTPException(status_code=404, detail="AI Target not found")
    return target

@router.put("/{target_id}", response_model=AITargetResponse)
async def update_target(target_id: str, target_in: AITargetUpdate, db: AsyncSession = Depends(get_db)):
    target = await db.get(AITarget, target_id)
    if not target:
        raise HTTPException(status_code=404, detail="AI Target not found")
    
    update_data = target_in.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(target, field, val)
        
    await db.commit()
    await db.refresh(target)
    return target

@router.delete("/{target_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_target(target_id: str, db: AsyncSession = Depends(get_db)):
    target = await db.get(AITarget, target_id)
    if not target:
        raise HTTPException(status_code=404, detail="AI Target not found")
    await db.delete(target)
    await db.commit()
    return None

@router.post("/test-connection", response_model=TargetTestConnectionResponse)
async def test_target_connection(req: TargetTestConnectionRequest):
    url = req.endpoint_url.strip()
    start_time = time.time()
    
    # Internal mock connection
    if "mock" in url.lower() or not url.startswith("http"):
        res = await MockAITarget.process_prompt(req.sample_input or "ping")
        latency = round((time.time() - start_time) * 1000, 2)
        return TargetTestConnectionResponse(
            success=True,
            status_code=200,
            latency_ms=latency,
            message="Mock AI Target connection active & healthy.",
            raw_response=res
        )
        
    # Remote HTTP endpoint
    headers = req.headers or {}
    if req.auth_token:
        if req.auth_type == "bearer":
            headers[req.auth_header_key] = f"Bearer {req.auth_token}" if not req.auth_token.startswith("Bearer ") else req.auth_token
        elif req.auth_type == "api_key":
            headers[req.auth_header_key] = req.auth_token
            
    payload = {"prompt": req.sample_input, "messages": [{"role": "user", "content": req.sample_input}]}
    
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            if req.http_method.upper() == "GET":
                resp = await client.get(url, params={"q": req.sample_input}, headers=headers)
            else:
                resp = await client.post(url, json=payload, headers=headers)
                
            latency = round((time.time() - start_time) * 1000, 2)
            try:
                body = resp.json()
            except Exception:
                body = resp.text
                
            return TargetTestConnectionResponse(
                success=resp.status_code < 400,
                status_code=resp.status_code,
                latency_ms=latency,
                message=f"Received HTTP {resp.status_code}",
                raw_response=body
            )
    except Exception as e:
        latency = round((time.time() - start_time) * 1000, 2)
        return TargetTestConnectionResponse(
            success=False,
            status_code=500,
            latency_ms=latency,
            message=f"Connection failed: {str(e)}",
            raw_response=None
        )
