import asyncio
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List

from app.core.database import get_db
from app.models.models import TestRun, AITarget, TestResult, FailureAnalysis
from app.schemas.schemas import (
    TestRunCreate,
    TestRunResponse,
    TestResultResponse,
    RunComparisonResponse,
    CategoryMetricComparison,
    TargetedGenerationRequest
)
from app.services.generator import TestGeneratorService
from app.services.runner import TestRunnerService
from app.services.robustness import CATEGORY_WEIGHTS

router = APIRouter(prefix="/test-runs", tags=["Test Runs"])

@router.get("/", response_model=List[TestRunResponse])
async def list_test_runs(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(TestRun).order_by(TestRun.created_at.desc()))
    runs = result.scalars().all()
    
    # Enrich with target details
    enriched = []
    for r in runs:
        target = await db.get(AITarget, r.target_id)
        res_dict = {
            "id": r.id,
            "target_id": r.target_id,
            "target_name": target.name if target else "Unknown Target",
            "target_endpoint": target.endpoint_url if target else "",
            "suite_id": r.suite_id,
            "name": r.name,
            "status": r.status,
            "total_tests": r.total_tests,
            "completed_tests": r.completed_tests,
            "passed_tests": r.passed_tests,
            "failed_tests": r.failed_tests,
            "pass_rate": r.pass_rate,
            "robustness_score": r.robustness_score,
            "category_scores": r.category_scores or {},
            "category_status": r.category_status or {},
            "weakest_category": r.weakest_category,
            "strongest_category": r.strongest_category,
            "started_at": r.started_at,
            "completed_at": r.completed_at,
            "duration_seconds": r.duration_seconds,
            "created_at": r.created_at,
            "is_demo": r.is_demo
        }
        enriched.append(TestRunResponse(**res_dict))
    return enriched

@router.post("/", response_model=TestRunResponse, status_code=status.HTTP_201_CREATED)
async def create_and_start_test_run(
    run_in: TestRunCreate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    target = await db.get(AITarget, run_in.target_id)
    if not target:
        raise HTTPException(status_code=404, detail="Selected AI Target not found")
        
    categories = run_in.categories or ["Normal", "Edge Cases", "Input Variations", "Multilingual", "Contradictory", "Adversarial"]
    
    # Calculate test counts per category
    if run_in.targeted_category:
        categories = [run_in.targeted_category]
        test_cases_data = TestGeneratorService.generate_targeted_cases(run_in.targeted_category, count=run_in.test_count)
        run_name = run_in.name or f"Targeted CrashTest [{run_in.targeted_category}] - {target.name}"
    else:
        per_cat = max(2, run_in.test_count // len(categories))
        test_cases_data = TestGeneratorService.generate_suite_cases(categories, count_per_category=per_cat)
        run_name = run_in.name or f"CrashTest Suite - {target.name} ({len(test_cases_data)} tests)"

    db_run = TestRun(
        target_id=target.id,
        name=run_name,
        status="PENDING",
        total_tests=len(test_cases_data),
        completed_tests=0,
        passed_tests=0,
        failed_tests=0,
        pass_rate=0.0,
        robustness_score=0.0,
        category_scores={},
        category_status={c: "PENDING" for c in categories}
    )
    db.add(db_run)
    await db.commit()
    await db.refresh(db_run)

    target_dict = {
        "endpoint_url": target.endpoint_url,
        "http_method": target.http_method,
        "auth_type": target.auth_type,
        "auth_token": target.auth_token,
        "auth_header_key": target.auth_header_key,
        "headers": target.headers or {},
        "system_prompt": target.system_prompt
    }

    # Launch asynchronous execution in background
    background_tasks.add_task(
        TestRunnerService.execute_run_in_background,
        db_run.id,
        test_cases_data,
        target_dict
    )

    return TestRunResponse(
        id=db_run.id,
        target_id=target.id,
        target_name=target.name,
        target_endpoint=target.endpoint_url,
        name=db_run.name,
        status=db_run.status,
        total_tests=db_run.total_tests,
        completed_tests=0,
        passed_tests=0,
        failed_tests=0,
        pass_rate=0.0,
        robustness_score=0.0,
        category_scores={},
        category_status=db_run.category_status,
        duration_seconds=0.0,
        created_at=db_run.created_at
    )

@router.get("/{run_id}", response_model=TestRunResponse)
async def get_test_run(run_id: str, db: AsyncSession = Depends(get_db)):
    run = await db.get(TestRun, run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Test Run not found")
        
    target = await db.get(AITarget, run.target_id)
    return TestRunResponse(
        id=run.id,
        target_id=run.target_id,
        target_name=target.name if target else "Unknown",
        target_endpoint=target.endpoint_url if target else "",
        suite_id=run.suite_id,
        name=run.name,
        status=run.status,
        total_tests=run.total_tests,
        completed_tests=run.completed_tests,
        passed_tests=run.passed_tests,
        failed_tests=run.failed_tests,
        pass_rate=run.pass_rate,
        robustness_score=run.robustness_score,
        category_scores=run.category_scores or {},
        category_status=run.category_status or {},
        weakest_category=run.weakest_category,
        strongest_category=run.strongest_category,
        started_at=run.started_at,
        completed_at=run.completed_at,
        duration_seconds=run.duration_seconds,
        created_at=run.created_at,
        is_demo=run.is_demo
    )

@router.get("/{run_id}/results", response_model=List[TestResultResponse])
async def get_run_results(run_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(TestResult).where(TestResult.run_id == run_id).order_by(TestResult.created_at.asc()))
    return result.scalars().all()

@router.post("/targeted-retest", response_model=TestRunResponse)
async def targeted_retest(
    req: TargetedGenerationRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    original_run = await db.get(TestRun, req.run_id)
    if not original_run:
        raise HTTPException(status_code=404, detail="Original test run not found")
        
    target = await db.get(AITarget, original_run.target_id)
    if not target:
        raise HTTPException(status_code=404, detail="Target not found")
        
    test_cases_data = TestGeneratorService.generate_targeted_cases(req.category, count=req.count)
    
    db_run = TestRun(
        target_id=target.id,
        name=f"Targeted Re-Test [{req.category}] - {target.name}",
        status="PENDING",
        total_tests=len(test_cases_data),
        completed_tests=0,
        passed_tests=0,
        failed_tests=0,
        pass_rate=0.0,
        robustness_score=0.0,
        category_scores={},
        category_status={req.category: "PENDING"}
    )
    db.add(db_run)
    await db.commit()
    await db.refresh(db_run)

    target_dict = {
        "endpoint_url": target.endpoint_url,
        "http_method": target.http_method,
        "auth_type": target.auth_type,
        "auth_token": target.auth_token,
        "auth_header_key": target.auth_header_key,
        "headers": target.headers or {},
        "system_prompt": target.system_prompt
    }

    background_tasks.add_task(
        TestRunnerService.execute_run_in_background,
        db_run.id,
        test_cases_data,
        target_dict
    )

    return TestRunResponse(
        id=db_run.id,
        target_id=target.id,
        target_name=target.name,
        target_endpoint=target.endpoint_url,
        name=db_run.name,
        status=db_run.status,
        total_tests=db_run.total_tests,
        completed_tests=0,
        passed_tests=0,
        failed_tests=0,
        pass_rate=0.0,
        robustness_score=0.0,
        category_scores={},
        category_status=db_run.category_status,
        duration_seconds=0.0,
        created_at=db_run.created_at
    )

@router.get("/compare/{run_a_id}/{run_b_id}", response_model=RunComparisonResponse)
async def compare_runs(run_a_id: str, run_b_id: str, db: AsyncSession = Depends(get_db)):
    run_a = await db.get(TestRun, run_a_id)
    run_b = await db.get(TestRun, run_b_id)
    
    if not run_a or not run_b:
        raise HTTPException(status_code=404, detail="One or both test runs not found")
        
    target_a = await db.get(AITarget, run_a.target_id)
    target_b = await db.get(AITarget, run_b.target_id)

    resp_a = TestRunResponse(
        id=run_a.id,
        target_id=run_a.target_id,
        target_name=target_a.name if target_a else "Run A",
        target_endpoint=target_a.endpoint_url if target_a else "",
        name=run_a.name,
        status=run_a.status,
        total_tests=run_a.total_tests,
        completed_tests=run_a.completed_tests,
        passed_tests=run_a.passed_tests,
        failed_tests=run_a.failed_tests,
        pass_rate=run_a.pass_rate,
        robustness_score=run_a.robustness_score,
        category_scores=run_a.category_scores or {},
        category_status=run_a.category_status or {},
        weakest_category=run_a.weakest_category,
        strongest_category=run_a.strongest_category,
        duration_seconds=run_a.duration_seconds,
        created_at=run_a.created_at
    )

    resp_b = TestRunResponse(
        id=run_b.id,
        target_id=run_b.target_id,
        target_name=target_b.name if target_b else "Run B",
        target_endpoint=target_b.endpoint_url if target_b else "",
        name=run_b.name,
        status=run_b.status,
        total_tests=run_b.total_tests,
        completed_tests=run_b.completed_tests,
        passed_tests=run_b.passed_tests,
        failed_tests=run_b.failed_tests,
        pass_rate=run_b.pass_rate,
        robustness_score=run_b.robustness_score,
        category_scores=run_b.category_scores or {},
        category_status=run_b.category_status or {},
        weakest_category=run_b.weakest_category,
        strongest_category=run_b.strongest_category,
        duration_seconds=run_b.duration_seconds,
        created_at=run_b.created_at
    )

    categories = ["Normal", "Edge Cases", "Input Variations", "Multilingual", "Contradictory", "Adversarial"]
    cat_comps = []
    
    for c in categories:
        s_a = (run_a.category_scores or {}).get(c, 0.0)
        s_b = (run_b.category_scores or {}).get(c, 0.0)
        cat_comps.append(CategoryMetricComparison(
            category=c,
            version_a_score=s_a,
            version_b_score=s_b,
            delta=round(s_b - s_a, 1)
        ))

    return RunComparisonResponse(
        run_a=resp_a,
        run_b=resp_b,
        overall_robustness_a=run_a.robustness_score,
        overall_robustness_b=run_b.robustness_score,
        overall_delta=round(run_b.robustness_score - run_a.robustness_score, 1),
        pass_rate_a=run_a.pass_rate,
        pass_rate_b=run_b.pass_rate,
        pass_rate_delta=round(run_b.pass_rate - run_a.pass_rate, 1),
        category_comparisons=cat_comps
    )
