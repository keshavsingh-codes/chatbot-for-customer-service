import re
from typing import Dict, Any

EMAIL_REGEX = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b")
ORDER_ID_REGEX = re.compile(r"\b(?:ORD|#)-?\d{5,10}\b", re.IGNORECASE)

def extract_entities(text: str) -> Dict[str, Any]:
    """
    Extracts structured entities from user text using deterministic rules.
    Returns:
        Dict[str, Any]: Extracted entities (e.g., {'email': '...', 'order_id': '...'})
    """
    entities = {}
    if not text:
        return entities
        
    # Extract Email
    email_match = EMAIL_REGEX.search(text)
    if email_match:
        entities["email"] = email_match.group(0)
        
    # Extract Order ID
    order_match = ORDER_ID_REGEX.search(text)
    if order_match:
        # Standardize Order ID (e.g., replace '#' with 'ORD-' or keep clean)
        raw_order = order_match.group(0)
        clean_order = re.sub(r"[#\-]", "", raw_order).upper()
        if not clean_order.startswith("ORD"):
            clean_order = f"ORD{clean_order}"
        entities["order_id"] = clean_order
        
    return entities
