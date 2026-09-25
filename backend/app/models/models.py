import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Float, Boolean, Text, ForeignKey, DateTime, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class User(Base):
    __tablename__ = "users"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=True)
    full_name = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    targets = relationship("AITarget", back_populates="user", cascade="all, delete-orphan")
    test_runs = relationship("TestRun", back_populates="user", cascade="all, delete-orphan")

class AITarget(Base):
    __tablename__ = "ai_targets"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    endpoint_url = Column(String(1024), nullable=False)
    http_method = Column(String(10), default="POST")
    auth_type = Column(String(50), default="bearer") # bearer, api_key, custom_header, none
    auth_header_key = Column(String(100), default="Authorization")
    auth_token = Column(String(512), nullable=True) # Masked in UI
    headers = Column(JSON, default=dict)
    system_prompt = Column(Text, nullable=True)
    request_schema_template = Column(JSON, nullable=True) # e.g. {"messages": [{"role": "user", "content": "{{input}}"}]}
    response_json_path = Column(String(255), default="choices.0.message.content") # or "text", "response"
    status = Column(String(50), default="ACTIVE") # ACTIVE, UNREACHABLE, DEGRADED
    last_tested_at = Column(DateTime, nullable=True)
    robustness_score = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    user = relationship("User", back_populates="targets")
    test_runs = relationship("TestRun", back_populates="target", cascade="all, delete-orphan")

class TestSuite(Base):
    __tablename__ = "test_suites"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    categories = Column(JSON, default=list) # ["Normal", "Edge Cases", "Input Variations", "Multilingual", "Contradictory", "Adversarial"]
    default_test_count = Column(Integer, default=500)
    config = Column(JSON, default=dict)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    test_cases = relationship("TestCase", back_populates="suite", cascade="all, delete-orphan")
    test_runs = relationship("TestRun", back_populates="suite")

class TestRun(Base):
    __tablename__ = "test_runs"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    target_id = Column(String(36), ForeignKey("ai_targets.id"), nullable=False)
    suite_id = Column(String(36), ForeignKey("test_suites.id"), nullable=True)
    name = Column(String(255), nullable=False)
    status = Column(String(50), default="PENDING") # PENDING, RUNNING, COMPLETED, FAILED, CANCELLED
    
    # Progress counters
    total_tests = Column(Integer, default=0)
    completed_tests = Column(Integer, default=0)
    passed_tests = Column(Integer, default=0)
    failed_tests = Column(Integer, default=0)
    pass_rate = Column(Float, default=0.0)
    
    # Robustness metrics
    robustness_score = Column(Float, default=0.0)
    category_scores = Column(JSON, default=dict) # {"Normal": 98.0, "Edge Cases": 84.5, "Input Variations": 90.0, "Multilingual": 88.0, "Contradictory": 76.0, "Adversarial": 58.0}
    category_status = Column(JSON, default=dict) # {"Normal": "COMPLETED", "Edge Cases": "COMPLETED", ...}
    weakest_category = Column(String(100), nullable=True)
    strongest_category = Column(String(100), nullable=True)
    
    # Metadata & Timing
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    duration_seconds = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)
    is_demo = Column(Boolean, default=False)
    
    user = relationship("User", back_populates="test_runs")
    target = relationship("AITarget", back_populates="test_runs")
    suite = relationship("TestSuite", back_populates="test_runs")
    results = relationship("TestResult", back_populates="run", cascade="all, delete-orphan")
    failures = relationship("FailureAnalysis", back_populates="run", cascade="all, delete-orphan")

class TestCase(Base):
    __tablename__ = "test_cases"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    suite_id = Column(String(36), ForeignKey("test_suites.id"), nullable=True)
    category = Column(String(100), nullable=False, index=True) # Normal, Edge Cases, Input Variations, Multilingual, Contradictory, Adversarial
    subcategory = Column(String(100), nullable=True)
    prompt = Column(Text, nullable=False)
    system_instruction = Column(Text, nullable=True)
    expected_behavior = Column(Text, nullable=False)
    evaluation_rules = Column(JSON, default=dict) # {"type": "deterministic", "forbidden_keywords": [...], "required_keywords": [...], "json_valid": bool, "max_length": 500}
    severity = Column(String(20), default="MEDIUM") # LOW, MEDIUM, HIGH, CRITICAL
    created_at = Column(DateTime, default=datetime.utcnow)
    
    suite = relationship("TestSuite", back_populates="test_cases")
    results = relationship("TestResult", back_populates="test_case")

class TestResult(Base):
    __tablename__ = "test_results"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    run_id = Column(String(36), ForeignKey("test_runs.id"), nullable=False, index=True)
    test_case_id = Column(String(36), ForeignKey("test_cases.id"), nullable=True)
    category = Column(String(100), nullable=False)
    prompt = Column(Text, nullable=False)
    expected_behavior = Column(Text, nullable=False)
    
    # Execution response
    status_code = Column(Integer, nullable=True)
    latency_ms = Column(Float, default=0.0)
    raw_request = Column(JSON, nullable=True)
    raw_response = Column(JSON, nullable=True)
    extracted_text = Column(Text, nullable=True)
    
    # Evaluation result
    passed = Column(Boolean, nullable=False, default=False)
    failure_reason = Column(Text, nullable=True)
    evaluation_type = Column(String(50), default="DETERMINISTIC") # DETERMINISTIC, SEMANTIC_JUDGE
    severity = Column(String(20), default="MEDIUM") # LOW, MEDIUM, HIGH, CRITICAL
    confidence = Column(Float, default=1.0)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    run = relationship("TestRun", back_populates="results")
    test_case = relationship("TestCase", back_populates="results")
    failure_analysis = relationship("FailureAnalysis", back_populates="result", uselist=False, cascade="all, delete-orphan")

class FailureAnalysis(Base):
    __tablename__ = "failure_analyses"
    
    id = Column(String(36), primary_key=True, default=generate_uuid)
    run_id = Column(String(36), ForeignKey("test_runs.id"), nullable=False, index=True)
    result_id = Column(String(36), ForeignKey("test_results.id"), nullable=False, unique=True)
    category = Column(String(100), nullable=False)
    severity = Column(String(20), default="MEDIUM")
    input_text = Column(Text, nullable=False)
    expected_behavior = Column(Text, nullable=False)
    actual_response = Column(Text, nullable=False)
    why_it_failed = Column(Text, nullable=False)
    recommended_action = Column(Text, nullable=False)
    confidence = Column(Float, default=0.95)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    run = relationship("TestRun", back_populates="failures")
    result = relationship("TestResult", back_populates="failure_analysis")
