import os
import json
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
import numpy as np
from server.app.nlp.preprocess import preprocess_text

def evaluate():
    current_dir = os.path.dirname(__file__)
    data_path = os.path.join(current_dir, "data", "intents.json")
    
    with open(data_path, "r", encoding="utf-8") as f:
        data = json.load(f)
        
    phrases = []
    labels = []
    
    for intent in data.get("intents", []):
        name = intent["name"]
        for phrase in intent["phrases"]:
            clean_phrase = preprocess_text(phrase)
            if clean_phrase:
                phrases.append(clean_phrase)
                labels.append(name)
                
    X = np.array(phrases)
    y = np.array(labels)
    
    # We do a stratified split so every class is represented in test
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.25, random_state=42, stratify=y
    )
    
    pipeline = Pipeline([
        ('vectorizer', TfidfVectorizer(ngram_range=(1, 2), min_df=1, sublinear_tf=True)),
        ('classifier', LogisticRegression(C=10.0, class_weight='balanced', max_iter=1000, random_state=42))
    ])
    
    pipeline.fit(X_train, y_train)
    predictions = pipeline.predict(X_test)
    
    report = classification_report(y_test, predictions, zero_division=0)
    matrix = confusion_matrix(y_test, predictions)
    classes = sorted(list(set(y)))
    
    # Generate human readable report
    report_path = os.path.join(current_dir, "evaluation_report.txt")
    
    with open(report_path, "w", encoding="utf-8") as rf:
        rf.write("=== INTENT CLASSIFIER EVALUATION REPORT ===\n\n")
        rf.write(f"Total training size: {len(X_train)}\n")
        rf.write(f"Total test size: {len(X_test)}\n\n")
        rf.write("--- Classification Performance ---\n")
        rf.write(report)
        rf.write("\n--- Confusion Matrix ---\n")
        rf.write(f"{'':<25}")
        for c in classes:
            rf.write(f"{c[:6]:<8}")
        rf.write("\n")
        for i, row in enumerate(matrix):
            rf.write(f"{classes[i]:<25}")
            for val in row:
                rf.write(f"{val:<8}")
            rf.write("\n")
            
    print(f"Evaluation report written to {report_path}")
    print("\n--- Summary ---")
    accuracy = (predictions == y_test).mean()
    print(f"Overall Accuracy: {accuracy * 100:.2f}%")
    print("----------------")
    print(report)

if __name__ == "__main__":
    evaluate()
