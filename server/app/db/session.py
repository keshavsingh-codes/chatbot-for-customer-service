import os
import json
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session
from server.app.config import settings
from server.app.models.database import Base, Intent, TrainingPhrase, IntentResponse

# Configure database engine
connect_args = {}
if settings.DATABASE_URL.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

engine = create_engine(settings.DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    """FastAPI Dependency for database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_db(db: Session = None):
    """Initializes tables and seeds data if empty."""
    Base.metadata.create_all(bind=engine)
    
    close_db = False
    if db is None:
        db = SessionLocal()
        close_db = True
        
    try:
        # Check if we already have intents seeded
        if db.query(Intent).count() == 0:
            print("Database is empty. Seeding default intents...")
            
            # Load intents from intents.json
            current_dir = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
            json_path = os.path.join(current_dir, "training", "data", "intents.json")
            
            if os.path.exists(json_path):
                with open(json_path, "r", encoding="utf-8") as f:
                    seed_data = json.load(f)
                
                for item in seed_data.get("intents", []):
                    # Create Intent
                    intent = Intent(
                        name=item["name"],
                        description=item.get("description", "")
                    )
                    db.add(intent)
                    db.flush() # Populate ID
                    
                    # Create Training Phrases
                    for phrase in item.get("phrases", []):
                        db.add(TrainingPhrase(intent_id=intent.id, phrase=phrase))
                        
                    # Create Responses
                    for response in item.get("responses", []):
                        db.add(IntentResponse(intent_id=intent.id, response_text=response))
                        
                db.commit()
                print("Database successfully seeded.")
            else:
                print(f"Warning: Seed file not found at {json_path}")
    except Exception as e:
        print(f"Error seeding database: {e}")
        db.rollback()
    finally:
        if close_db:
            db.close()
