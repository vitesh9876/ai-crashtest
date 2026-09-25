from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List

from app.core.database import get_db
from app.models.models import FailureAnalysis, TestResult
from app.schemas.schemas import FailureAnalysisResponse

router = APIRouter(prefix="/failures", tags=["Failures"])

@router.get("/", response_model=List[FailureAnalysisResponse])
async def list_failures(limit: int = 50, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(FailureAnalysis).order_by(FailureAnalysis.created_at.desc()).limit(limit)
    )
    return result.scalars().all()

@router.get("/{failure_id}", response_model=FailureAnalysisResponse)
async def get_failure(failure_id: str, db: AsyncSession = Depends(get_db)):
    failure = await db.get(FailureAnalysis, failure_id)
    if not failure:
        raise HTTPException(status_code=404, detail="Failure record not found")
    return failure

@router.get("/run/{run_id}", response_model=List[FailureAnalysisResponse])
async def get_failures_by_run(run_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(FailureAnalysis).where(FailureAnalysis.run_id == run_id).order_by(FailureAnalysis.created_at.desc())
    )
    return result.scalars().all()
