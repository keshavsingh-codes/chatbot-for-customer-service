import re
from typing import Optional, Tuple

# Priority phrases that bypass classifier
HUMAN_KEYWORDS = [
    r"\bhuman\b", 
    r"\bagent\b", 
    r"\brepresentative\b", 
    r"\bsupport staff\b", 
    r"\breal person\b", 
    r"\bspeak to someone\b",
    r"\boperator\b",
    r"\bhuman support\b"
]

ABUSE_KEYWORDS = [
    r"\bscam\b",
    r"\bstole my money\b",
    r"\bfuck\b",
    r"\bshit\b",
    r"\bidiot\b",
    r"\bbullshit\b"
]

GREETING_KEYWORDS = [
    r"\bhi+\b",
    r"\bhey+\b",
    r"\bhello+\b",
    r"\byo+\b",
    r"\bhowdy\b"
]

def check_priority_rules(text: str) -> Optional[Tuple[str, float]]:
    """
    Checks high-priority keyword rules.
    If matched, returns (intent_name, confidence_score) directly.
    Otherwise, returns None.
    """
    if not text:
        return "fallback", 1.0
        
    lower_text = text.lower().strip()
    
    # 1. Human Escalation Override
    for pattern in HUMAN_KEYWORDS:
        if re.search(pattern, lower_text):
            return "human_handoff", 1.0
            
    # 2. Urgent Complaint/Abuse Override
    for pattern in ABUSE_KEYWORDS:
        if re.search(pattern, lower_text):
            return "complaint", 1.0
            
    # 3. Spelling-Resilient Greetings Override
    for pattern in GREETING_KEYWORDS:
        if re.search(pattern, lower_text):
            return "greeting", 1.0
            
    return None
