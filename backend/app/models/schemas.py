from typing import Any, Optional
from pydantic import BaseModel, Field


class EnrollmentRequest(BaseModel):
    user_id: str = Field(..., min_length=1)
    name: str = Field(default="User")


class EnrollmentResponse(BaseModel):
    status: str
    user_id: str
    message: str
    embedding_count: int = Field(..., alias='embedding_size')

    model_config = {
        'populate_by_name': True,
        'extra': 'allow',
    }


class AuthenticateResponse(BaseModel):
    status: str
    decision: str
    identity_score: float
    liveness_score: float
    identity_ok: bool
    liveness_ok: bool
    matched_user_id: Optional[str] = None
    matched_user: Optional[str] = None
    face_count: int = 0
    bbox: Optional[list[float]] = None
    bboxes: list[list[float]] = Field(default_factory=list)
    bbox_norm: Optional[list[float]] = None
    bboxes_norm: list[list[float]] = Field(default_factory=list)
    message: str
    liveness_meta: Optional[dict[str, Any]] = None
    raw_width: int = 640
    raw_height: int = 480


class MetricsResponse(BaseModel):
    metrics: dict[str, Any]
