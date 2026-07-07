import os
import json
import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from server.app.nlp.preprocess import preprocess_text

def train():
    current_dir = os.path.dirname(__file__)
    data_path = os.path.join(current_dir, "data", "intents.json")
    models_dir = os.path.join(current_dir, "models")
    os.makedirs(models_dir, exist_ok=True)
    
    print(f"Loading training data from {data_path}...")
    with open(data_path, "r", encoding="utf-8") as f:
        data = json.load(f)
    
    phrases = []
    labels = []
    
    for intent in data.get("intents", []):
        name = intent["name"]
        for phrase in intent["phrases"]:
            # Preprocess the phrase
            clean_phrase = preprocess_text(phrase)
            if clean_phrase:
                phrases.append(clean_phrase)
                labels.append(name)
                
    print(f"Loaded {len(phrases)} training samples across {len(set(labels))} intents.")
    
    # Define machine learning pipeline
    pipeline = Pipeline([
        ('vectorizer', TfidfVectorizer(ngram_range=(1, 2), min_df=1, sublinear_tf=True)),
        ('classifier', LogisticRegression(
            C=10.0, 
            class_weight='balanced', 
            solver='lbfgs', 
            max_iter=1000, 
            random_state=42
        ))
    ])
    
    print("Training Logistic Regression pipeline...")
    pipeline.fit(phrases, labels)
    
    model_path = os.path.join(models_dir, "intent_pipeline.pkl")
    print(f"Saving trained pipeline to {model_path}...")
    joblib.dump(pipeline, model_path)
    print("Training completed successfully!")

if __name__ == "__main__":
    train()
