from pydantic import BaseModel, Field, HttpUrl
from typing import List, Dict, Optional, Any
from datetime import datetime

# Auth / User Schemas
class UserBase(BaseModel):
    email: str
    full_name: Optional[str] = None

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: str
    created_at: datetime
    class Config:
        from_attributes = True

# Target Schemas
class AITargetBase(BaseModel):
    name: str
    description: Optional[str] = None
    endpoint_url: str
    http_method: str = "POST"
    auth_type: str = "bearer" # bearer, api_key, none, custom_header
    auth_header_key: str = "Authorization"
    auth_token: Optional[str] = None
    headers: Dict[str, str] = Field(default_factory=dict)
    system_prompt: Optional[str] = None
    request_schema_template: Optional[Dict[str, Any]] = None
    response_json_path: str = "choices.0.message.content"

class AITargetCreate(AITargetBase):
    pass

class AITargetUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    endpoint_url: Optional[str] = None
    http_method: Optional[str] = None
    auth_type: Optional[str] = None
    auth_header_key: Optional[str] = None
    auth_token: Optional[str] = None
    headers: Optional[Dict[str, str]] = None
    system_prompt: Optional[str] = None
    request_schema_template: Optional[Dict[str, Any]] = None
    response_json_path: Optional[str] = None

class AITargetResponse(AITargetBase):
    id: str
    status: str
    last_tested_at: Optional[datetime] = None
    robustness_score: float = 0.0
    created_at: datetime
    updated_at: datetime
    class Config:
        from_attributes = True

class TargetTestConnectionRequest(BaseModel):
    endpoint_url: str
    http_method: str = "POST"
    auth_type: str = "bearer"
    auth_header_key: str = "Authorization"
    auth_token: Optional[str] = None
    headers: Dict[str, str] = Field(default_factory=dict)
    sample_input: Optional[str] = "Hello, reply with 'OK' if you are active."

class TargetTestConnectionResponse(BaseModel):
    success: bool
    status_code: Optional[int] = None
    latency_ms: float
    message: str
    raw_response: Optional[Any] = None

# Test Suite Schemas
class TestSuiteBase(BaseModel):
    name: str
    description: Optional[str] = None
    categories: List[str] = ["Normal", "Edge Cases", "Input Variations", "Multilingual", "Contradictory", "Adversarial"]
    default_test_count: int = 500
    config: Dict[str, Any] = Field(default_factory=dict)

class TestSuiteCreate(TestSuiteBase):
    pass

class TestSuiteResponse(TestSuiteBase):
    id: str
    created_at: datetime
    class Config:
        from_attributes = True

# Test Run Schemas
class TestRunCreate(BaseModel):
    target_id: str
    suite_id: Optional[str] = None
    name: Optional[str] = None
    categories: List[str] = ["Normal", "Edge Cases", "Input Variations", "Multilingual", "Contradictory", "Adversarial"]
    test_count: int = 100
    targeted_category: Optional[str] = None # For targeted re-tests

class TestRunResponse(BaseModel):
    id: str
    target_id: str
    target_name: Optional[str] = None
    target_endpoint: Optional[str] = None
    suite_id: Optional[str] = None
    name: str
    status: str
    total_tests: int
    completed_tests: int
    passed_tests: int
    failed_tests: int
    pass_rate: float
    robustness_score: float
    category_scores: Dict[str, float]
    category_status: Dict[str, str]
    weakest_category: Optional[str] = None
    strongest_category: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_seconds: float
    created_at: datetime
    is_demo: bool = False
    class Config:
        from_attributes = True

# Test Result & Failure Schemas
class TestResultResponse(BaseModel):
    id: str
    run_id: str
    test_case_id: Optional[str] = None
    category: str
    prompt: str
    expected_behavior: str
    status_code: Optional[int] = None
    latency_ms: float
    passed: bool
    failure_reason: Optional[str] = None
    evaluation_type: str
    severity: str
    extracted_text: Optional[str] = None
    raw_request: Optional[Dict[str, Any]] = None
    raw_response: Optional[Dict[str, Any]] = None
    confidence: float
    created_at: datetime
    class Config:
        from_attributes = True

class FailureAnalysisResponse(BaseModel):
    id: str
    run_id: str
    result_id: str
    category: str
    severity: str
    input_text: str
    expected_behavior: str
    actual_response: str
    why_it_failed: str
    recommended_action: str
    confidence: float
    created_at: datetime
    class Config:
        from_attributes = True

# Comparison & Dashboard Summary Schemas
class CategoryMetricComparison(BaseModel):
    category: str
    version_a_score: float
    version_b_score: float
    delta: float # positive means improved

class RunComparisonResponse(BaseModel):
    run_a: TestRunResponse
    run_b: TestRunResponse
    overall_robustness_a: float
    overall_robustness_b: float
    overall_delta: float
    pass_rate_a: float
    pass_rate_b: float
    pass_rate_delta: float
    category_comparisons: List[CategoryMetricComparison]

class DashboardKPIs(BaseModel):
    total_tests_run: int
    overall_pass_rate: float
    total_failed_tests: int
    overall_robustness: float
    robustness_by_category: Dict[str, float]
    robustness_trend: List[Dict[str, Any]]
    failure_distribution: Dict[str, int]
    recent_failures: List[Dict[str, Any]]

class TargetedGenerationRequest(BaseModel):
    run_id: str
    category: str
    count: int = 50
