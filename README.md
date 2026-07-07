# Hybrid NLP & Rule-Based Customer Support System

This project is a production-ready, hybrid customer support chatbot system. It combines deterministic rule-based priority routing (for abuse, handoffs, and slot extraction) with a lightweight NLP classifier (TF-IDF + Logistic Regression) for fast, explainable, and compliant message classification. It features a complete FastAPI backend, SQLite database persistence, and a React + Vite frontend console containing both the support chat widget and the administrative dashboard.

---

## Key Features

1. **Hybrid Intent Routing**:
   - Priority rules evaluate input text immediately (e.g., matching "representative", "human" to trigger handoffs immediately).
   - Machine learning pipeline processes queries using a pre-trained TF-IDF vectorizer and Logistic Regression model.
2. **Multi-Turn Slot Filling**:
   - Collects missing slots (like `order_id` or `email`) statefully.
   - Automatically escalates if multiple fallbacks are encountered consecutively.
3. **Admin Dashboard Console**:
   - **Analytics KPI cards**: fallback rate, escalation rate, avg confidence, total conversations.
   - **SVG Charts**: daily volume line chart, top intents breakdown, CSAT thumbs ratio.
   - **Intent Manager**: CRUD training phrases and templates with a single-click model retraining background worker.
   - **Escalation Drawer**: inspect and resolve active human escalation tickets with PII-masked (emails/order IDs) transcripts.
4. **Clean Code & Testing**:
   - High-fidelity test coverage verifying preprocessors, classifiers, API endpoints, and multi-turn states.

---

## Technical Stack

- **Backend**: Python 3.11+, FastAPI, SQLAlchemy, SQLite, Scikit-Learn, NLTK
- **Frontend**: React 18, Vite, Lucide Icons, Vanilla CSS
- **Orchestration**: Docker, Docker Compose, GitHub Actions CI/CD

---

## Getting Started

### 1. Prerequisite Setup

Make sure you have Node.js 18+ and Python 3.11+ installed.

### 2. Local Backend Run

1. Navigate to the server folder, install dependencies:
   ```bash
   pip install -r server/requirements.txt
   ```
2. Train the initial classifier pipeline:
   ```bash
   python -m server.training.train_model
   ```
3. Run the FastAPI development server:
   ```bash
   uvicorn server.app.main:app --reload --port 8000
   ```

### 3. Local Frontend Run

1. Navigate to the client folder, install packages:
   ```bash
   cd client
   npm install
   ```
2. Start the Vite development server:
   ```bash
   npm run dev
   ```
3. Open your browser to `http://localhost:3000`.

### 4. Running the Tests

To verify that the application and NLP services are correct, run:
```bash
python -m pytest server/tests -vv
```

### 5. Running with Docker Compose

To spin up the entire system instantly using containers:
```bash
docker-compose up --build
```
Access the application at `http://localhost:3000`.
