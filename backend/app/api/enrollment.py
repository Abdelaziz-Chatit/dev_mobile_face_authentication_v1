from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from typing import List

from ..models.schemas import EnrollmentResponse
from ..pipeline.pipeline import (
    EnrollmentConflictError,
    EnrollmentValidationError,
    register_identity,
)

router = APIRouter(prefix="/enroll", tags=["enrollment"])


@router.post("", response_model=EnrollmentResponse)
async def enroll(
    user_id: str = Form(...),
    name: str | None = Form(None),
    user_name: str | None = Form(None),
    images: List[UploadFile] | None = File(None),
    image: UploadFile | None = File(None),
):
    # Accept either a single `image` (backwards compatible) or multiple `images` files.
    files = []
    if images:
        files = images
    elif image is not None:
        files = [image]

    if not files:
        raise HTTPException(status_code=400, detail="At least one image file is required for enrollment")

    payloads = [await f.read() for f in files]

    display_name = (user_name or name or "User").strip() or "User"
    try:
        result = register_identity(payloads, user_id, display_name)
    except EnrollmentConflictError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except EnrollmentValidationError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return EnrollmentResponse(**result)
