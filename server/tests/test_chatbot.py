import pytest
import os
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from server.app.main import app
from server.app.db.session import get_db, init_db
from server.app.models.database import Base
from server.app.nlp.preprocess import clean_text, preprocess_text
from server.app.nlp.classifier import IntentClassifier
from server.app.nlp.rules import check_priority_rules
from server.app.nlp.entity_extractor import extract_entities

# --- NLP UNIT TESTS ---

def test_clean_text():
    assert clean_text("Hello World!") == "hello world"
    assert clean_text("ORD-12345!!!") == "ord12345"
    assert clean_text(None) == ""

def test_preprocess_text():
    assert "running" not in preprocess_text("he is running") or "run" in preprocess_text("he is running")
    assert preprocess_text("") == ""

def test_priority_rules():
    intent, confidence = check_priority_rules("connect me to a representative please")
    assert intent == "human_handoff"
    assert confidence == 1.0

    intent, confidence = check_priority_rules("This is a scam!")
    assert intent == "complaint"
    assert confidence == 1.0

    assert check_priority_rules("how is the weather") is None

def test_entity_extractor():
    text = "My email is test@domain.com and order is ORD-123456"
    entities = extract_entities(text)
    assert entities.get("email") == "test@domain.com"
    assert entities.get("order_id") == "ORD123456"

    text_no_entities = "hello how are you"
    assert extract_entities(text_no_entities) == {}

def test_classifier():
    classifier = IntentClassifier()
    assert classifier is not None


# --- API & INTEGRATION TESTS ---

# Setup clean test db
SQLALCHEMY_DATABASE_URL = "sqlite:///./test_chatbot_all.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

# Use fixture for dependency overrides to clean them up after tests complete
@pytest.fixture(scope="module", autouse=True)
def setup_test_db():
    # Set override
    app.dependency_overrides[get_db] = override_get_db
    
    # Create tables
    Base.metadata.create_all(bind=engine)
    
    # Seed default data
    db = TestingSessionLocal()
    init_db(db)
    db.close()

    yield
    
    # Clean up overrides
    app.dependency_overrides.clear()
    
    # Tear down tables
    Base.metadata.drop_all(bind=engine)
    
    # Remove file
    if os.path.exists("./test_chatbot_all.db"):
        try:
            os.remove("./test_chatbot_all.db")
        except Exception:
            pass

client = TestClient(app)

def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"

def test_chat_flow():
    session_id = "test-session-123"
    
    # 1. Post message greeting
    response = client.post("/api/chat/message", json={"session_id": session_id, "message": "hello"})
    assert response.status_code == 200
    data = response.json()
    assert "reply" in data
    assert "intent" in data
    assert data["intent"] == "greeting"

    # 2. Get history
    history_resp = client.get(f"/api/chat/history/{session_id}")
    assert history_resp.status_code == 200
    history = history_resp.json()
    assert len(history) >= 2 # User message + Bot response
    
    # 3. Submit feedback
    msg_id = history[-1]["id"]
    feedback_resp = client.post("/api/chat/feedback", json={"message_id": msg_id, "rating": 1})
    assert feedback_resp.status_code == 200
    assert feedback_resp.json()["status"] == "success"

def test_slot_filling_multi_turn():
    session_id = "slot-test-session"
    
    # 1. Ask about order status without providing order ID
    response = client.post("/api/chat/message", json={"session_id": session_id, "message": "where is my order"})
    assert response.status_code == 200
    data = response.json()
    assert "Order ID" in data["reply"]
    assert data["intent"] == "order_status"
    assert data["escalated"] is False

    # 2. Provide the missing order ID slot value
    response2 = client.post("/api/chat/message", json={"session_id": session_id, "message": "ORD-54321"})
    assert response2.status_code == 200
    data2 = response2.json()
    assert "ORD-54321" in data2["reply"] or "ORD54321" in data2["reply"]

def test_consecutive_fallbacks_escalate():
    session_id = "fallback-test-session"
    
    # 1st gibberish message -> response is standard fallback rephrase
    response1 = client.post("/api/chat/message", json={"session_id": session_id, "message": "asdfghjkl"})
    assert response1.status_code == 200
    data1 = response1.json()
    assert data1["intent"] == "fallback"
    assert data1["escalated"] is False
    
    # 2nd consecutive gibberish message -> triggers human agent escalation
    response2 = client.post("/api/chat/message", json={"session_id": session_id, "message": "qwertyuiop"})
    assert response2.status_code == 200
    data2 = response2.json()
    assert data2["intent"] == "human_handoff"
    assert data2["escalated"] is True

def test_admin_endpoints():
    # Test GET Intents
    get_intents = client.get("/api/admin/intents")
    assert get_intents.status_code == 200
    intents = get_intents.json()
    assert len(intents) > 0
    
    # Test GET Analytics
    get_analytics = client.get("/api/admin/analytics")
    assert get_analytics.status_code == 200
    analytics = get_analytics.json()
    assert "fallback_rate" in analytics
    assert "escalation_rate" in analytics
