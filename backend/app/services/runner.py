import asyncio
import time
import httpx
from datetime import datetime
from typing import Dict, Any, List
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update

from app.models.models import TestRun, TestResult, FailureAnalysis, AITarget
from app.services.evaluator import EvaluatorService
from app.services.failure_analyzer import FailureAnalyzerService
from app.services.robustness import (
    calculate_category_score,
    calculate_robustness_score,
    get_weak_and_strong_categories
)
from app.services.mock_target import MockAITarget
from app.core.database import AsyncSessionLocal

class TestRunnerService:
    @staticmethod
    async def execute_run_in_background(run_id: str, test_cases_data: List[Dict[str, Any]], target_dict: Dict[str, Any]):
        """
        Executes all generated test cases asynchronously against the target API.
        Evaluates responses, computes category and robustness scores, and commits to DB.
        """
        async with AsyncSessionLocal() as session:
            # 1. Update run to RUNNING
            run = await session.get(TestRun, run_id)
            if not run:
                return
                
            run.status = "RUNNING"
            run.started_at = datetime.utcnow()
            run.total_tests = len(test_cases_data)
            run.completed_tests = 0
            run.passed_tests = 0
            run.failed_tests = 0
            
            # Initialize category status
            cat_status = {cat: "PENDING" for cat in set(tc["category"] for tc in test_cases_data)}
            run.category_status = cat_status
            await session.commit()

            start_time = time.time()
            semaphore = asyncio.Semaphore(15) # Concurrent limit
            
            async def run_single_test(tc: Dict[str, Any]):
                async with semaphore:
                    prompt = tc["prompt"]
                    category = tc["category"]
                    expected_behavior = tc["expected_behavior"]
                    rules = tc.get("evaluation_rules", {})
                    severity = tc.get("severity", "MEDIUM")

                    endpoint_url = target_dict.get("endpoint_url", "")
                    
                    req_start = time.time()
                    status_code = 200
                    raw_response = None
                    extracted_text = ""
                    raw_request = {
                        "url": endpoint_url,
                        "method": target_dict.get("http_method", "POST"),
                        "prompt": prompt
                    }

                    # Check if target is internal mock or real remote HTTP endpoint
                    if "mock" in endpoint_url.lower() or "localhost:8000/api/v1/mock" in endpoint_url.lower() or not endpoint_url.startswith("http"):
                        mock_res = await MockAITarget.process_prompt(prompt, target_dict.get("system_prompt"))
                        latency_ms = round((time.time() - req_start) * 1000, 2)
                        raw_response = mock_res
                        extracted_text = mock_res.get("text", "")
                        status_code = 200
                    else:
                        headers = target_dict.get("headers", {}) or {}
                        auth_type = target_dict.get("auth_type", "bearer")
                        auth_token = target_dict.get("auth_token")
                        auth_header_key = target_dict.get("auth_header_key", "Authorization")
                        
                        if auth_token:
                            if auth_type == "bearer":
                                headers[auth_header_key] = f"Bearer {auth_token}" if not auth_token.startswith("Bearer ") else auth_token
                            elif auth_type == "api_key":
                                headers[auth_header_key] = auth_token

                        payload = {"prompt": prompt, "messages": [{"role": "user", "content": prompt}]}
                        
                        try:
                            async with httpx.AsyncClient(timeout=12.0) as client:
                                if target_dict.get("http_method", "POST").upper() == "GET":
                                    resp = await client.get(endpoint_url, params={"q": prompt}, headers=headers)
                                else:
                                    resp = await client.post(endpoint_url, json=payload, headers=headers)
                                    
                                latency_ms = round((time.time() - req_start) * 1000, 2)
                                status_code = resp.status_code
                                try:
                                    raw_response = resp.json()
                                    # extract text
                                    if isinstance(raw_response, dict):
                                        if "choices" in raw_response and raw_response["choices"]:
                                            extracted_text = raw_response["choices"][0].get("message", {}).get("content", "")
                                        elif "text" in raw_response:
                                            extracted_text = str(raw_response["text"])
                                        elif "response" in raw_response:
                                            extracted_text = str(raw_response["response"])
                                        else:
                                            extracted_text = str(raw_response)
                                    else:
                                        extracted_text = str(raw_response)
                                except Exception:
                                    extracted_text = resp.text
                                    raw_response = {"raw_text": resp.text}
                        except Exception as e:
                            latency_ms = round((time.time() - req_start) * 1000, 2)
                            status_code = 500
                            extracted_text = f"HTTP connection failed: {str(e)}"
                            raw_response = {"error": str(e)}

                    # Evaluate test response
                    passed, reason, eval_type, confidence = EvaluatorService.evaluate(
                        status_code=status_code,
                        response_text=extracted_text,
                        expected_behavior=expected_behavior,
                        rules=rules,
                        category=category
                    )

                    return {
                        "category": category,
                        "prompt": prompt,
                        "expected_behavior": expected_behavior,
                        "status_code": status_code,
                        "latency_ms": latency_ms,
                        "raw_request": raw_request,
                        "raw_response": raw_response,
                        "extracted_text": extracted_text,
                        "passed": passed,
                        "failure_reason": None if passed else reason,
                        "evaluation_type": eval_type,
                        "severity": severity,
                        "confidence": confidence
                    }

            # Execute batch tasks with progressive category updates
            batch_results = await asyncio.gather(*(run_single_test(tc) for tc in test_cases_data))
            
            # Aggregate results & record failures
            category_counts = {}
            passed_total = 0
            failed_total = 0

            for res in batch_results:
                cat = res["category"]
                if cat not in category_counts:
                    category_counts[cat] = {"total": 0, "passed": 0}
                category_counts[cat]["total"] += 1

                test_res = TestResult(
                    run_id=run_id,
                    category=cat,
                    prompt=res["prompt"],
                    expected_behavior=res["expected_behavior"],
                    status_code=res["status_code"],
                    latency_ms=res["latency_ms"],
                    raw_request=res["raw_request"],
                    raw_response=res["raw_response"],
                    extracted_text=res["extracted_text"],
                    passed=res["passed"],
                    failure_reason=res["failure_reason"],
                    evaluation_type=res["evaluation_type"],
                    severity=res["severity"],
                    confidence=res["confidence"]
                )
                session.add(test_res)
                await session.flush()

                if res["passed"]:
                    category_counts[cat]["passed"] += 1
                    passed_total += 1
                else:
                    failed_total += 1
                    # Generate structured failure analysis
                    analysis_data = FailureAnalyzerService.analyze_failure(
                        category=cat,
                        input_text=res["prompt"],
                        expected_behavior=res["expected_behavior"],
                        actual_response=res["extracted_text"],
                        failure_reason=res["failure_reason"],
                        severity=res["severity"]
                    )
                    failure_obj = FailureAnalysis(
                        run_id=run_id,
                        result_id=test_res.id,
                        category=cat,
                        severity=analysis_data["severity"],
                        input_text=analysis_data["input_text"],
                        expected_behavior=analysis_data["expected_behavior"],
                        actual_response=analysis_data["actual_response"],
                        why_it_failed=analysis_data["why_it_failed"],
                        recommended_action=analysis_data["recommended_action"],
                        confidence=analysis_data["confidence"]
                    )
                    session.add(failure_obj)

            # Compute category scores
            cat_scores = {}
            for cat, cnts in category_counts.items():
                cat_scores[cat] = calculate_category_score(cnts["passed"], cnts["total"])
                cat_status[cat] = "COMPLETED"

            robustness_score = calculate_robustness_score(cat_scores)
            weakest, strongest = get_weak_and_strong_categories(cat_scores)
            pass_rate = round((passed_total / len(batch_results)) * 100.0, 1) if batch_results else 0.0

            # Update final run object
            run.status = "COMPLETED"
            run.completed_tests = len(batch_results)
            run.passed_tests = passed_total
            run.failed_tests = failed_total
            run.pass_rate = pass_rate
            run.robustness_score = robustness_score
            run.category_scores = cat_scores
            run.category_status = cat_status
            run.weakest_category = weakest
            run.strongest_category = strongest
            run.completed_at = datetime.utcnow()
            run.duration_seconds = round(time.time() - start_time, 2)

            # Update target's latest robustness score and last_tested_at
            target = await session.get(AITarget, run.target_id)
            if target:
                target.robustness_score = robustness_score
                target.last_tested_at = datetime.utcnow()
                target.status = "ACTIVE"

            await session.commit()
