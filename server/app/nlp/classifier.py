import os
import joblib
from typing import Tuple, Dict, Any
from server.app.nlp.preprocess import preprocess_text

class IntentClassifier:
    def __init__(self, model_dir: str = None):
        if model_dir is None:
            # Set default path relative to this file
            model_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "training", "models")
        
        self.model_path = os.path.join(model_dir, "intent_pipeline.pkl")
        self.pipeline = None
        self.classes_ = []
        self.load_model()

    def load_model(self):
        """Loads the serialized TF-IDF and Classifier pipeline."""
        if os.path.exists(self.model_path):
            try:
                self.pipeline = joblib.load(self.model_path)
                # Recover classes from the classifier step in the pipeline
                self.classes_ = self.pipeline.steps[-1][1].classes_
            except Exception as e:
                print(f"Error loading model: {e}")
                self.pipeline = None
        else:
            print(f"Warning: Model file not found at {self.model_path}. Classifier will return fallback.")

    def predict(self, text: str) -> Tuple[str, float]:
        """
        Predicts intent and confidence score for input text.
        Returns:
            Tuple[str, float]: (intent_name, confidence_score)
        """
        if not self.pipeline:
            # Fallback if no model loaded
            return "fallback", 0.0
        
        preprocessed = preprocess_text(text)
        if not preprocessed:
            return "fallback", 0.0
        
        try:
            # Get probabilities
            probs = self.pipeline.predict_proba([preprocessed])[0]
            max_idx = probs.argmax()
            confidence = float(probs[max_idx])
            intent = str(self.classes_[max_idx])
            
            return intent, confidence
        except Exception as e:
            print(f"Prediction error: {e}")
            return "fallback", 0.0
