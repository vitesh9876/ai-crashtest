from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.database import get_db
from app.models.models import TestRun, FailureAnalysis, TestResult, AITarget
from app.schemas.schemas import DashboardKPIs
from app.services.robustness import calculate_robustness_score

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@router.get("/kpis", response_model=DashboardKPIs)
async def get_dashboard_kpis(target_id: str = None, db: AsyncSession = Depends(get_db)):
    # 1. Total tests, passes, failures
    if target_id and target_id != "ALL":
        runs_query = select(TestRun).where(TestRun.target_id == target_id)
        runs_res = await db.execute(runs_query)
        runs = runs_res.scalars().all()
        run_ids = [r.id for r in runs]
        
        if run_ids:
            fail_res = await db.execute(select(FailureAnalysis).where(FailureAnalysis.run_id.in_(run_ids)))
            all_fails = fail_res.scalars().all()
        else:
            all_fails = []
    else:
        runs_res = await db.execute(select(TestRun))
        runs = runs_res.scalars().all()
        fail_res = await db.execute(select(FailureAnalysis))
        all_fails = fail_res.scalars().all()
    
    total_tests = sum(r.total_tests for r in runs)
    passed_tests = sum(r.passed_tests for r in runs)
    failed_tests = sum(r.failed_tests for r in runs)
    pass_rate = round((passed_tests / total_tests) * 100.0, 1) if total_tests > 0 else 0.0

    # 2. Category robustness
    cat_totals = {"Normal": [0, 0], "Edge Cases": [0, 0], "Input Variations": [0, 0], "Multilingual": [0, 0], "Contradictory": [0, 0], "Adversarial": [0, 0]}
    
    for r in runs:
        if r.category_scores:
            for cat, sc in r.category_scores.items():
                if cat in cat_totals:
                    cat_totals[cat][0] += sc
                    cat_totals[cat][1] += 1
                    
    robustness_by_cat = {}
    for cat, (sum_sc, count) in cat_totals.items():
        if count > 0:
            robustness_by_cat[cat] = round(sum_sc / count, 1)
        else:
            robustness_by_cat[cat] = 0.0

    overall_robustness = calculate_robustness_score(robustness_by_cat)

    # 3. Robustness trend across test runs
    trend = []
    sorted_runs = sorted(runs, key=lambda x: x.created_at)
    for r in sorted_runs[-8:]: # last 8 runs
        trend.append({
            "run_id": r.id,
            "name": r.name,
            "robustness": r.robustness_score,
            "pass_rate": r.pass_rate,
            "date": r.created_at.strftime("%b %d, %H:%M")
        })

    # 4. Failure distribution by category
    failure_dist = {"Normal": 0, "Edge Cases": 0, "Input Variations": 0, "Multilingual": 0, "Contradictory": 0, "Adversarial": 0}
    for f in all_fails:
        if f.category in failure_dist:
            failure_dist[f.category] += 1
        else:
            failure_dist[f.category] = 1

    # 5. Recent failures
    recent_fails = []
    for f in all_fails[:10]:
        recent_fails.append({
            "id": f.id,
            "category": f.category,
            "test": f.input_text[:60] + ("..." if len(f.input_text) > 60 else ""),
            "severity": f.severity,
            "run_id": f.run_id,
            "why_it_failed": f.why_it_failed[:80] + "...",
            "status": "FAILED",
            "created_at": f.created_at.strftime("%Y-%m-%d %H:%M")
        })

    return DashboardKPIs(
        total_tests_run=total_tests,
        overall_pass_rate=pass_rate,
        total_failed_tests=failed_tests,
        overall_robustness=overall_robustness,
        robustness_by_category=robustness_by_cat,
        robustness_trend=trend,
        failure_distribution=failure_dist,
        recent_failures=recent_fails
    )
