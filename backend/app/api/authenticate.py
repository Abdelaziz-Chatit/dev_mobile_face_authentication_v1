import base64
from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from ..models.schemas import AuthenticateResponse
from ..pipeline.pipeline import run_authentication

router = APIRouter(tags=["authentication"])


class AuthenticateRequest(BaseModel):
    image_base64: str
    target_user_id: Optional[str] = None


@router.post("/authenticate", response_model=AuthenticateResponse)
async def authenticate(req: AuthenticateRequest) -> AuthenticateResponse:
    if not req.image_base64:
        raise HTTPException(status_code=400, detail="An image_base64 payload is required")

    try:
        image_bytes = base64.b64decode(req.image_base64.split(",")[-1])
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Invalid image_base64 payload") from exc

    try:
        result = run_authentication(image_bytes)
        if result["decision"] == "GRANTED" and req.target_user_id:
            target = req.target_user_id.strip().lower()
            recognized = str(result.get("matched_user_id", "")).strip().lower()
            if recognized != target:
                result["decision"] = "DENIED"
                result["status"] = "denied"
                result["message"] = (
                    f"Access Denied: Face matches '{result.get('matched_user')}' "
                    f"(ID '{result.get('matched_user_id')}'), "
                    f"not requested target '{req.target_user_id}'."
                )
        return AuthenticateResponse(**result)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
