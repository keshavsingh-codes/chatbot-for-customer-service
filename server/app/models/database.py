from datetime import datetime
import json
from sqlalchemy import Column, Integer, String, Text, Float, DateTime, ForeignKey
from sqlalchemy.orm import declarative_base, relationship

Base = declarative_base()

class Intent(Base):
    __tablename__ = "intents"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, index=True, nullable=False)
    description = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    phrases = relationship("TrainingPhrase", back_populates="intent", cascade="all, delete-orphan")
    responses = relationship("IntentResponse", back_populates="intent", cascade="all, delete-orphan")

class TrainingPhrase(Base):
    __tablename__ = "training_phrases"
    
    id = Column(Integer, primary_key=True, index=True)
    intent_id = Column(Integer, ForeignKey("intents.id", ondelete="CASCADE"), nullable=False)
    phrase = Column(String(500), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    intent = relationship("Intent", back_populates="phrases")

class IntentResponse(Base):
    __tablename__ = "responses"
    
    id = Column(Integer, primary_key=True, index=True)
    intent_id = Column(Integer, ForeignKey("intents.id", ondelete="CASCADE"), nullable=False)
    response_text = Column(Text, nullable=False)
    response_type = Column(String(50), default="text")  # 'text', 'quick_reply', etc.
    variant_group = Column(String(50), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    intent = relationship("Intent", back_populates="responses")

class Conversation(Base):
    __tablename__ = "conversations"
    
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String(100), unique=True, index=True, nullable=False)
    status = Column(String(50), default="active")  # 'active', 'escalated', 'resolved'
    started_at = Column(DateTime, default=datetime.utcnow)
    ended_at = Column(DateTime, nullable=True)
    
    messages = relationship("Message", back_populates="conversation", cascade="all, delete-orphan")
    escalations = relationship("Escalation", back_populates="conversation", cascade="all, delete-orphan")

class Message(Base):
    __tablename__ = "messages"
    
    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(Integer, ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False)
    sender = Column(String(20), nullable=False)  # 'user' or 'bot'
    text = Column(Text, nullable=False)
    predicted_intent = Column(String(100), nullable=True)
    confidence_score = Column(Float, nullable=True)
    entities_extracted = Column(Text, default="{}")  # Stored as JSON string
    feedback = Column(Integer, nullable=True)  # 1 for positive, -1 for negative
    timestamp = Column(DateTime, default=datetime.utcnow)
    
    conversation = relationship("Conversation", back_populates="messages")

    @property
    def entities(self):
        try:
            return json.loads(self.entities_extracted)
        except Exception:
            return {}

    @entities.setter
    def entities(self, val):
        self.entities_extracted = json.dumps(val or {})

class Escalation(Base):
    __tablename__ = "escalations"
    
    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(Integer, ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False)
    reason = Column(String(255), nullable=False)
    status = Column(String(50), default="pending")  # 'pending', 'resolved'
    assigned_agent = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    conversation = relationship("Conversation", back_populates="escalations")
