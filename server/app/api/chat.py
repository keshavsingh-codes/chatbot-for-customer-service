from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional

from server.app.db.session import get_db
from server.app.services.chat_service import chat_service
from server.app.models.database import Message, Conversation

router = APIRouter(prefix="/chat", tags=["chat"])

# Request/Response schemas
class ChatMessageRequest(BaseModel):
    session_id: str
    message: str

class ChatMessageResponse(BaseModel):
    reply: str
    intent: str
    confidence: float
    quick_replies: List[str]
    escalated: bool

class FeedbackRequest(BaseModel):
    message_id: int
    rating: int  # 1 for thumbs up, -1 for thumbs down

class MessageHistoryResponse(BaseModel):
    id: int
    sender: str
    text: str
    predicted_intent: Optional[str] = None
    confidence_score: Optional[float] = None
    timestamp: str
    feedback: Optional[int] = None

@router.post("/message", response_model=ChatMessageResponse)
def post_message(req: ChatMessageRequest, db: Session = Depends(get_db)):
    """Receives user messages, processes through NLP & rules, logs conversation and returns reply."""
    if not req.session_id.strip() or not req.message.strip():
        raise HTTPException(status_code=400, detail="session_id and message cannot be empty")
    try:
        res = chat_service.process_message(db, req.session_id, req.message)
        return res
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error processing message: {str(e)}")

@router.get("/history/{session_id}", response_model=List[MessageHistoryResponse])
def get_chat_history(session_id: str, db: Session = Depends(get_db)):
    """Retrieves message history for a given session."""
    conv = db.query(Conversation).filter(Conversation.session_id == session_id).first()
    if not conv:
        return []
    
    messages = db.query(Message).filter(Message.conversation_id == conv.id).order_by(Message.timestamp.asc()).all()
    
    return [
        MessageHistoryResponse(
            id=msg.id,
            sender=msg.sender,
            text=msg.text,
            predicted_intent=msg.predicted_intent,
            confidence_score=msg.confidence_score,
            timestamp=msg.timestamp.isoformat(),
            feedback=msg.feedback
        )
        for msg in messages
    ]

@router.post("/feedback")
def submit_feedback(req: FeedbackRequest, db: Session = Depends(get_db)):
    """Submits user feedback (thumbs up/down) for a bot response."""
    if req.rating not in [1, -1]:
        raise HTTPException(status_code=400, detail="Rating must be 1 (thumbs up) or -1 (thumbs down)")
        
    msg = db.query(Message).filter(Message.id == req.message_id).first()
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found")
        
    msg.feedback = req.rating
    db.commit()
    return {"status": "success", "message": "Feedback submitted successfully"}
