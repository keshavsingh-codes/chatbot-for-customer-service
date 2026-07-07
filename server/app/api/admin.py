import os
import json
import threading
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime, timedelta

from server.app.db.session import get_db
from server.app.models.database import Intent, TrainingPhrase, IntentResponse, Escalation, Message, Conversation
from server.app.services.chat_service import chat_service
from server.training.train_model import train as run_training

router = APIRouter(prefix="/admin", tags=["admin"])

# --- Request / Response Schemas ---

class PhraseSchema(BaseModel):
    id: Optional[int] = None
    phrase: str

class ResponseTextSchema(BaseModel):
    id: Optional[int] = None
    response_text: str

class IntentRequest(BaseModel):
    name: str
    description: str
    phrases: List[str]
    responses: List[str]

class IntentResponseSchema(BaseModel):
    id: int
    name: str
    description: Optional[str]
    phrases_count: int
    responses_count: int
    phrases: List[PhraseSchema]
    responses: List[ResponseTextSchema]

class MessageDetail(BaseModel):
    id: int
    sender: str
    text: str
    predicted_intent: Optional[str]
    confidence_score: Optional[float]
    timestamp: str

class EscalationResponse(BaseModel):
    id: int
    conversation_id: int
    session_id: str
    reason: str
    status: str
    created_at: str
    transcript: List[MessageDetail]

class EscalationUpdate(BaseModel):
    status: str  # 'pending' or 'resolved'
    assigned_agent: Optional[str] = None

class AnalyticsResponse(BaseModel):
    total_conversations: int
    total_messages: int
    fallback_rate: float
    avg_confidence: float
    escalation_rate: float
    intent_distribution: dict
    feedback_stats: dict
    daily_volume: list

# --- Intent CRUD ---

@router.get("/intents", response_model=List[IntentResponseSchema])
def get_intents(db: Session = Depends(get_db)):
    intents = db.query(Intent).all()
    result = []
    for intent in intents:
        result.append(IntentResponseSchema(
            id=intent.id,
            name=intent.name,
            description=intent.description,
            phrases_count=len(intent.phrases),
            responses_count=len(intent.responses),
            phrases=[PhraseSchema(id=p.id, phrase=p.phrase) for p in intent.phrases],
            responses=[ResponseTextSchema(id=r.id, response_text=r.response_text) for r in intent.responses]
        ))
    return result

@router.post("/intents", response_model=IntentResponseSchema)
def create_intent(req: IntentRequest, db: Session = Depends(get_db)):
    # Check if duplicate name
    existing = db.query(Intent).filter(Intent.name == req.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="Intent name already exists")
        
    intent = Intent(name=req.name, description=req.description)
    db.add(intent)
    db.flush()
    
    for p in req.phrases:
        db.add(TrainingPhrase(intent_id=intent.id, phrase=p))
    for r in req.responses:
        db.add(IntentResponse(intent_id=intent.id, response_text=r))
        
    db.commit()
    db.refresh(intent)
    
    return IntentResponseSchema(
        id=intent.id,
        name=intent.name,
        description=intent.description,
        phrases_count=len(intent.phrases),
        responses_count=len(intent.responses),
        phrases=[PhraseSchema(id=p.id, phrase=p.phrase) for p in intent.phrases],
        responses=[ResponseTextSchema(id=r.id, response_text=r.response_text) for r in intent.responses]
    )

@router.put("/intents/{id}", response_model=IntentResponseSchema)
def update_intent(id: int, req: IntentRequest, db: Session = Depends(get_db)):
    intent = db.query(Intent).filter(Intent.id == id).first()
    if not intent:
        raise HTTPException(status_code=404, detail="Intent not found")
        
    # Check duplicate name with another intent
    dup = db.query(Intent).filter(Intent.name == req.name, Intent.id != id).first()
    if dup:
        raise HTTPException(status_code=400, detail="Intent name already exists")
        
    intent.name = req.name
    intent.description = req.description
    
    # Simple strategy: delete existing and insert new
    db.query(TrainingPhrase).filter(TrainingPhrase.intent_id == id).delete()
    db.query(IntentResponse).filter(IntentResponse.intent_id == id).delete()
    
    for p in req.phrases:
        db.add(TrainingPhrase(intent_id=intent.id, phrase=p))
    for r in req.responses:
        db.add(IntentResponse(intent_id=intent.id, response_text=r))
        
    db.commit()
    db.refresh(intent)
    
    return IntentResponseSchema(
        id=intent.id,
        name=intent.name,
        description=intent.description,
        phrases_count=len(intent.phrases),
        responses_count=len(intent.responses),
        phrases=[PhraseSchema(id=p.id, phrase=p.phrase) for p in intent.phrases],
        responses=[ResponseTextSchema(id=r.id, response_text=r.response_text) for r in intent.responses]
    )

@router.delete("/intents/{id}")
def delete_intent(id: int, db: Session = Depends(get_db)):
    intent = db.query(Intent).filter(Intent.id == id).first()
    if not intent:
        raise HTTPException(status_code=404, detail="Intent not found")
    db.delete(intent)
    db.commit()
    return {"status": "success", "message": "Intent deleted successfully"}

# --- Retraining Endpoint ---

def bg_train_and_reload():
    try:
        # Save training phrases from database back to training files, or just retrain.
        # To support admin edits, let's export db intents/phrases back to server/training/data/intents.json!
        # This keeps database entries and seed data file in sync!
        db = next(get_db())
        db_intents = db.query(Intent).all()
        
        intents_list = []
        for di in db_intents:
            intents_list.append({
                "name": di.name,
                "description": di.description or "",
                "phrases": [p.phrase for p in di.phrases],
                "responses": [r.response_text for r in di.responses]
            })
            
        current_dir = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
        json_path = os.path.join(current_dir, "training", "data", "intents.json")
        os.makedirs(os.path.dirname(json_path), exist_ok=True)
        
        with open(json_path, "w", encoding="utf-8") as f:
            json.dump({"intents": intents_list}, f, indent=2, ensure_ascii=False)
            
        # Run ML Training Script
        run_training()
        
        # Reload ML Classifier model pipeline
        chat_service.classifier.load_model()
        print("Model retraining and reloading successfully finished in background.")
    except Exception as e:
        print(f"Failed to retrain model in background: {e}")

@router.post("/train")
def trigger_retrain(background_tasks: BackgroundTasks):
    """Triggers ML classifier model retraining based on current DB intents and phrases in background."""
    background_tasks.add_task(bg_train_and_reload)
    return {"status": "processing", "message": "Model retraining triggered in background."}

# --- Escalations Management ---

@router.get("/escalations", response_model=List[EscalationResponse])
def get_escalations(db: Session = Depends(get_db)):
    escalations = db.query(Escalation).order_by(Escalation.created_at.desc()).all()
    result = []
    for esc in escalations:
        conv = esc.conversation
        messages = db.query(Message).filter(Message.conversation_id == conv.id).order_by(Message.timestamp.asc()).all()
        transcript = [
            MessageDetail(
                id=m.id,
                sender=m.sender,
                text=m.text,
                predicted_intent=m.predicted_intent,
                confidence_score=m.confidence_score,
                timestamp=m.timestamp.isoformat()
            )
            for m in messages
        ]
        
        result.append(EscalationResponse(
            id=esc.id,
            conversation_id=esc.conversation_id,
            session_id=conv.session_id,
            reason=esc.reason,
            status=esc.status,
            created_at=esc.created_at.isoformat(),
            transcript=transcript
        ))
    return result

@router.put("/escalations/{id}")
def update_escalation(id: int, req: EscalationUpdate, db: Session = Depends(get_db)):
    esc = db.query(Escalation).filter(Escalation.id == id).first()
    if not esc:
        raise HTTPException(status_code=404, detail="Escalation not found")
        
    esc.status = req.status
    if req.assigned_agent:
        esc.assigned_agent = req.assigned_agent
        
    # If resolving the escalation, also resolve the conversation
    if req.status == "resolved":
        conv = db.query(Conversation).filter(Conversation.id == esc.conversation_id).first()
        if conv:
            conv.status = "resolved"
            conv.ended_at = datetime.utcnow()
            
    db.commit()
    return {"status": "success", "message": "Escalation ticket status updated successfully"}

# --- Analytics ---

@router.get("/analytics", response_model=AnalyticsResponse)
def get_analytics(db: Session = Depends(get_db)):
    total_convs = db.query(Conversation).count()
    total_msgs = db.query(Message).count()
    
    # Fallback Rate (percentage of user messages with predicted_intent = 'fallback')
    user_msgs_count = db.query(Message).filter(Message.sender == "user").count()
    fallback_msgs_count = db.query(Message).filter(Message.sender == "user", Message.predicted_intent == "fallback").count()
    fallback_rate = (fallback_msgs_count / user_msgs_count) * 100 if user_msgs_count > 0 else 0.0
    
    # Average Confidence (of user messages)
    avg_conf_row = db.query(func.avg(Message.confidence_score)).filter(Message.sender == "user", Message.confidence_score.isnot(None)).first()
    avg_confidence = float(avg_conf_row[0]) if avg_conf_row and avg_conf_row[0] is not None else 0.0
    
    # Escalation Rate
    escalated_convs = db.query(Conversation).filter(Conversation.status == "escalated").count()
    escalation_rate = (escalated_convs / total_convs) * 100 if total_convs > 0 else 0.0
    
    # Intent distribution
    distribution = {}
    intent_rows = db.query(Message.predicted_intent, func.count(Message.id)).filter(Message.sender == "user", Message.predicted_intent.isnot(None)).group_by(Message.predicted_intent).all()
    for row in intent_rows:
        distribution[row[0]] = row[1]
        
    # Feedback stats
    thumbs_up = db.query(Message).filter(Message.feedback == 1).count()
    thumbs_down = db.query(Message).filter(Message.feedback == -1).count()
    feedback_stats = {"positive": thumbs_up, "negative": thumbs_down}
    
    # Daily message volume (last 7 days)
    daily_volume = []
    today = datetime.utcnow().date()
    for i in range(6, -1, -1):
        target_date = today - timedelta(days=i)
        next_day = target_date + timedelta(days=1)
        count = db.query(Message).filter(Message.timestamp >= target_date, Message.timestamp < next_day).count()
        daily_volume.append({
            "date": target_date.strftime("%Y-%m-%d"),
            "messages": count
        })
        
    return AnalyticsResponse(
        total_conversations=total_convs,
        total_messages=total_msgs,
        fallback_rate=round(fallback_rate, 2),
        avg_confidence=round(avg_confidence, 2),
        escalation_rate=round(escalation_rate, 2),
        intent_distribution=distribution,
        feedback_stats=feedback_stats,
        daily_volume=daily_volume
    )
