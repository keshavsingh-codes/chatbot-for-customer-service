import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager

from server.app.config import settings
from server.app.db.session import init_db
from server.app.api.chat import router as chat_router
from server.app.api.admin import router as admin_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup actions
    print("Starting FastAPI Application...")
    # Initialize DB tables and seed intents
    init_db()
    yield
    # Shutdown actions
    print("Shutting down FastAPI Application...")

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Hybrid rule-based + lightweight NLP customer service chatbot API",
    version="1.0.0",
    lifespan=lifespan
)

# Configure CORS Origins
origins = [o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins if origins else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Routers
app.include_router(chat_router, prefix="/api")
app.include_router(admin_router, prefix="/api")

@app.get("/health")
def health_check():
    """Health check endpoint for cloud monitoring."""
    return {
        "status": "healthy",
        "project": settings.PROJECT_NAME,
        "environment": settings.ENV,
        "version": "1.0.0"
    }

# Serve the static files from the frontend if built
client_dist = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "client", "dist")
if os.path.exists(client_dist):
    print(f"Serving production frontend from {client_dist}")
    app.mount("/", StaticFiles(directory=client_dist, html=True), name="static")
else:
    print(f"Frontend dist folder not found at {client_dist}. API endpoints will serve normally.")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
