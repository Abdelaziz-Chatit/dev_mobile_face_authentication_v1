from typing import Optional, Sequence, Union
import json
import threading
import numpy as np
from sqlalchemy.exc import IntegrityError

from ..config import CONFIG
from ..db.database import SessionLocal
from ..db.models import AuthLog, Enrollment
from .acquisition import read_frame_from_bytes
from .depth_liveness import predict_depth_liveness
from .detection import detect_faces
from .fusion import fuse_scores
from .recognition import compare_with_enrollment, compare_with_enrollments


class EnrollmentConflictError(ValueError):
    pass


class EnrollmentValidationError(ValueError):
    pass


_ENROLLMENT_LOCK = threading.Lock()


def register_identity(file_bytes: Union[bytes, Sequence[bytes]], user_id: str, name: str) -> dict:
    """
    Accept either a single bytes payload or a sequence of bytes (multi-frame enrollment).
    Stores a JSON array of normalized embedding vectors in the `Enrollment.embedding` column.
    """
    user_id = user_id.strip()
    if not user_id:
        raise EnrollmentValidationError("A non-empty user ID is required.")

    frames = []
    if isinstance(file_bytes, (list, tuple)):
        for fb in file_bytes:
            frames.append(read_frame_from_bytes(fb))
    else:
        frames = [read_frame_from_bytes(file_bytes)]

    if not frames:
        raise EnrollmentValidationError("At least one enrollment frame is required.")

    embeddings = []
    for index, frame in enumerate(frames):
        detections = detect_faces(frame)
        if not detections:
            raise EnrollmentValidationError(
                f"No face was detected in enrollment frame {index + 1}."
            )

        candidate = detections[0]
        emb = np.asarray(candidate["embedding"], dtype=np.float32)
        if emb.ndim != 1 or emb.size == 0 or not np.isfinite(emb).all():
            raise EnrollmentValidationError(
                f"Invalid face embedding in enrollment frame {index + 1}."
            )
        norm = np.linalg.norm(emb)
        if norm <= 1e-8:
            raise EnrollmentValidationError(
                f"Invalid face embedding in enrollment frame {index + 1}."
            )
        embeddings.append(emb / norm)

    embedding_json = json.dumps([embedding.tolist() for embedding in embeddings])

    with _ENROLLMENT_LOCK:
        db = SessionLocal()
        try:
            existing_records = db.query(Enrollment).all()
            if any(record.user_id.strip().casefold() == user_id.casefold() for record in existing_records):
                raise EnrollmentConflictError(
                    "This user ID is already enrolled. Each ID can only be registered once."
                )

            existing_embeddings = [
                {"user_id": record.user_id, "embedding": record.embedding, "name": record.name}
                for record in existing_records
            ]
            for embedding in embeddings:
                score, matched_user_id, _ = compare_with_enrollments(
                    embedding,
                    existing_embeddings,
                )
                if matched_user_id and score >= CONFIG.identity_threshold:
                    raise EnrollmentConflictError(
                        "This face matches an existing enrollment. A person cannot be registered under another ID."
                    )

            db.add(
                Enrollment(
                    user_id=user_id,
                    name=name.strip() or user_id,
                    embedding=embedding_json,
                )
            )
            db.commit()
        except IntegrityError as exc:
            db.rollback()
            raise EnrollmentConflictError(
                "This user ID is already enrolled. Each ID can only be registered once."
            ) from exc
        finally:
            db.close()

    return {
        "status": "success",
        "user_id": user_id,
        "message": "User enrolled successfully!",
        "embedding_count": len(embeddings),
    }


def run_tracking(file_bytes: bytes) -> dict:
    frame = read_frame_from_bytes(file_bytes)
    detections = detect_faces(frame)
    frame_h, frame_w = int(frame.shape[0]) if frame is not None else 480, int(frame.shape[1]) if frame is not None else 640
    if not detections:
        return {
            "face_count": 0,
            "bbox": None,
            "bbox_norm": None,
            "bboxes": [],
            "bboxes_norm": [],
            "raw_width": frame_w,
            "raw_height": frame_h,
        }

    face_boxes = [list(face.get("bbox", [0, 0, 160, 160])) for face in detections]
    face_boxes_norm = []
    for bbox in face_boxes:
        x1, y1, x2, y2 = bbox
        face_boxes_norm.append([x1 / float(frame_w), y1 / float(frame_h), x2 / float(frame_w), y2 / float(frame_h)])

    return {
        "face_count": len(face_boxes),
        "bbox": face_boxes[0],
        "bbox_norm": face_boxes_norm[0] if face_boxes_norm else None,
        "bboxes": face_boxes,
        "bboxes_norm": face_boxes_norm,
        "raw_width": frame_w,
        "raw_height": frame_h,
    }


def run_authentication(
    file_bytes: bytes,
    user_id: Optional[str] = None,
    test_session: Optional[str] = None,
    attack_type: Optional[str] = None,
    expected_result: Optional[str] = None,
) -> dict:
    frame = read_frame_from_bytes(file_bytes)
    detections = detect_faces(frame)
    candidate = detections[0] if detections else {"embedding": np.zeros(512, dtype=np.float32), "bbox": [0, 0, 160, 160], "raw_width": frame.shape[1] if frame is not None else 640, "raw_height": frame.shape[0] if frame is not None else 480}
    embedding = np.asarray(candidate["embedding"], dtype=np.float32)
    face_boxes = [list(face.get("bbox", [0, 0, 160, 160])) for face in detections] if detections else [[0, 0, 160, 160]]
    frame_h, frame_w = int(frame.shape[0]) if frame is not None else 480, int(frame.shape[1]) if frame is not None else 640
    if detections:
        face_boxes_norm = [list(face.get("bbox_norm")) if face.get("bbox_norm") is not None else [] for face in detections]
        for idx, nb in enumerate(face_boxes_norm):
            if not nb:
                bbox = face_boxes[idx]
                x1, y1, x2, y2 = bbox
                face_boxes_norm[idx] = [x1 / float(frame_w), y1 / float(frame_h), x2 / float(frame_w), y2 / float(frame_h)]
    else:
        face_boxes_norm = [[0.0, 0.0, 160.0 / float(frame_w), 160.0 / float(frame_h)]]

    db = SessionLocal()
    try:
        enrollment = None
        enrollments = []
        if user_id:
            enrollment = db.query(Enrollment).filter(Enrollment.user_id == user_id).first()
            if enrollment is not None:
                enrollments = [{"user_id": enrollment.user_id, "embedding": enrollment.embedding, "name": enrollment.name}]
        else:
            enrollments = [
                {"user_id": record.user_id, "embedding": record.embedding, "name": getattr(record, "name", record.user_id)}
                for record in db.query(Enrollment).all()
            ]

        if user_id and enrollment is not None:
            identity_score, matched_user_id, matched_user = compare_with_enrollment(
                embedding,
                {"user_id": enrollment.user_id, "embedding": enrollment.embedding, "name": enrollment.name},
            )
        else:
            identity_score, matched_user_id, matched_user = compare_with_enrollments(embedding, enrollments)

        if identity_score < CONFIG.identity_threshold or not matched_user:
            matched_user = "Unknown"
        if identity_score < CONFIG.identity_threshold or not matched_user_id:
            matched_user_id = "Unknown"

        bbox = candidate.get("bbox") or face_boxes[0]
        liveness_score, liveness_meta = predict_depth_liveness(frame, CONFIG.model_path, bbox=bbox)
        fusion = fuse_scores(
            identity_score,
            liveness_score,
            CONFIG.identity_threshold,
            CONFIG.liveness_threshold,
            CONFIG.ambiguity_margin,
            matched_user,
        )

        log = AuthLog(
            user_id=user_id or matched_user_id,
            decision=fusion["decision"],
            score_identity=identity_score,
            score_liveness=liveness_score,
            cosine_similarity=identity_score,
            threshold_identity=CONFIG.identity_threshold,
            threshold_liveness=CONFIG.liveness_threshold,
            status=fusion["status"],
            attack_type=attack_type,
            test_session=test_session,
            test_session_id=test_session,
            expected_result=expected_result,
        )
        db.add(log)
        db.commit()

        return {
            "status": fusion["status"],
            "decision": fusion["decision"],
            "identity_score": identity_score,
            "liveness_score": liveness_score,
            "identity_ok": fusion["identity_ok"],
            "liveness_ok": fusion["liveness_ok"],
            "matched_user_id": matched_user_id,
            "matched_user": matched_user,
            "face_count": len(face_boxes),
            "bbox": face_boxes[0],
            "bbox_norm": face_boxes_norm[0] if face_boxes_norm else None,
            "bboxes": face_boxes,
            "bboxes_norm": face_boxes_norm,
            "message": fusion.get("message", "Authentication processed"),
            "liveness_meta": liveness_meta,
            "raw_width": candidate.get("raw_width", frame_w),
            "raw_height": candidate.get("raw_height", frame_h),
        }
    finally:
        db.close()
