import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.core.database import engine, Base, AsyncSessionLocal
from app.core.seeder import seed_demo_data

@pytest_asyncio.fixture(autouse=True, scope="module")
async def setup_test_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with AsyncSessionLocal() as session:
        await seed_demo_data(session)
    yield

@pytest.mark.asyncio
async def test_health_check():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        response = await ac.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "HEALTHY"

@pytest.mark.asyncio
async def test_dashboard_kpis():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        response = await ac.get("/api/v1/dashboard/kpis")
    assert response.status_code == 200
    data = response.json()
    assert "total_tests_run" in data
    assert "overall_pass_rate" in data
    assert "robustness_by_category" in data
    assert data["total_tests_run"] > 0

@pytest.mark.asyncio
async def test_targets_api():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # List targets
        list_res = await ac.get("/api/v1/targets/")
        assert list_res.status_code == 200
        targets = list_res.json()
        assert len(targets) >= 2
        
        # Test connection endpoint
        conn_res = await ac.post("/api/v1/targets/test-connection", json={
            "endpoint_url": "http://localhost:8000/api/v1/mock/chat/completions",
            "http_method": "POST",
            "sample_input": "ping"
        })
        assert conn_res.status_code == 200
        assert conn_res.json()["success"] is True

@pytest.mark.asyncio
async def test_create_and_run_test():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        targets_res = await ac.get("/api/v1/targets/")
        target_id = targets_res.json()[0]["id"]
        
        # Create test run
        run_res = await ac.post("/api/v1/test-runs/", json={
            "target_id": target_id,
            "name": "Integration Test Run",
            "categories": ["Normal", "Edge Cases", "Adversarial"],
            "test_count": 6
        })
        assert run_res.status_code == 201
        run_data = run_res.json()
        assert run_data["status"] in ["PENDING", "RUNNING", "COMPLETED"]
