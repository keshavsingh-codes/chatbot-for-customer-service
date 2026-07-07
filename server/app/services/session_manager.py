import time
from typing import Dict, Any, Optional, List

class SessionManager:
    def __init__(self, session_ttl_seconds: int = 600):
        # Map of session_id -> session data dict
        self.sessions: Dict[str, Dict[str, Any]] = {}
        self.ttl = session_ttl_seconds

    def _cleanup_expired(self):
        """Removes sessions that have exceeded the TTL."""
        now = time.time()
        expired = [sid for sid, data in self.sessions.items() if now - data.get("last_active", 0) > self.ttl]
        for sid in expired:
            del self.sessions[sid]

    def get_session(self, session_id: str) -> Dict[str, Any]:
        """Retrieves or creates a session for the given ID, updating its active timestamp."""
        self._cleanup_expired()
        
        if session_id not in self.sessions:
            self.sessions[session_id] = {
                "session_id": session_id,
                "current_intent": None,
                "slots": {},
                "missing_slots": [],
                "fallback_count": 0,
                "last_active": time.time()
            }
        else:
            self.sessions[session_id]["last_active"] = time.time()
            
        return self.sessions[session_id]

    def update_session(self, session_id: str, updates: Dict[str, Any]):
        """Updates session dictionary parameters."""
        session = self.get_session(session_id)
        for k, v in updates.items():
            session[k] = v
        session["last_active"] = time.time()

    def clear_session(self, session_id: str):
        """Resets the state of a session."""
        if session_id in self.sessions:
            del self.sessions[session_id]

    def increment_fallback(self, session_id: str) -> int:
        """Increments consecutive fallbacks and returns the new count."""
        session = self.get_session(session_id)
        session["fallback_count"] = session.get("fallback_count", 0) + 1
        session["last_active"] = time.time()
        return session["fallback_count"]

    def reset_fallback(self, session_id: str):
        """Resets consecutive fallback counter."""
        session = self.get_session(session_id)
        session["fallback_count"] = 0
        session["last_active"] = time.time()

# Singleton instance of SessionManager
session_manager = SessionManager()
