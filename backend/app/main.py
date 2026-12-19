from fastapi import FastAPI, File, HTTPException, UploadFile
import logging

# Enable debug logging for diagnostics during development
logging.basicConfig(level=logging.DEBUG)
from fastapi.middleware.cors import CORSMiddleware

from .api.authenticate import router as authenticate_router
from .api.enrollment import router as enrollment_router
from .api.metrics import router as metrics_router
from .db.database import init_db
from .pipeline import detection
from .pipeline import pipeline

app = FastAPI(title="Face Anti-Spoofing App", version="0.1.0")

# Allow the React/Electron frontend to call the backend over HTTP.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(enrollment_router)
app.include_router(authenticate_router)
app.include_router(metrics_router)


@app.on_event("startup")
def startup_event() -> None:
    init_db()
    # Start loading the face detection models in the background so the first
    # client requests won't block while InsightFace downloads model files.
    try:
        detection.load_face_app()
    except Exception:
        # best-effort: if background init fails, continue startup
        pass


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/track")
def track_face(image: UploadFile | None = File(None)) -> dict:
    if image is None:
        raise HTTPException(status_code=400, detail="An image file is required")

    result = pipeline.run_tracking(image.file.read())
    return result
