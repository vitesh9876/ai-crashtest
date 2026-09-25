from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Dict, Any

from app.core.database import get_db
from app.models.models import TestRun, AITarget, FailureAnalysis

router = APIRouter(prefix="/reports", tags=["Reports"])

@router.get("/run/{run_id}/summary")
async def generate_run_report(run_id: str, db: AsyncSession = Depends(get_db)) -> Dict[str, Any]:
    run = await db.get(TestRun, run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Test Run not found")
        
    target = await db.get(AITarget, run.target_id)
    
    # Fetch failures
    fail_res = await db.execute(select(FailureAnalysis).where(FailureAnalysis.run_id == run_id))
    failures = fail_res.scalars().all()
    
    top_failures = []
    for f in failures[:8]:
        top_failures.append({
            "id": f.id,
            "category": f.category,
            "severity": f.severity,
            "input_text": f.input_text,
            "why_it_failed": f.why_it_failed,
            "recommended_action": f.recommended_action
        })

    return {
        "report_id": f"REP-{run.id[:8].upper()}",
        "generated_at": run.completed_at or run.created_at,
        "ai_target": {
            "name": target.name if target else "Unknown",
            "endpoint": target.endpoint_url if target else "",
            "auth_type": target.auth_type if target else "bearer"
        },
        "test_run": {
            "id": run.id,
            "name": run.name,
            "status": run.status,
            "duration_seconds": run.duration_seconds
        },
        "overall_robustness": run.robustness_score,
        "pass_rate": run.pass_rate,
        "total_tests": run.total_tests,
        "passed_tests": run.passed_tests,
        "failed_tests": run.failed_tests,
        "category_scores": run.category_scores or {},
        "weakest_category": run.weakest_category,
        "strongest_category": run.strongest_category,
        "top_failures": top_failures,
        "executive_recommendation": f"Focus re-testing and safety hardening on '{run.weakest_category}' where the model demonstrated lowest robustness ({run.category_scores.get(run.weakest_category, 0)}%)."
    }
