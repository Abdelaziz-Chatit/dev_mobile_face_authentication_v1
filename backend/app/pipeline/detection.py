import threading
from typing import Any, Dict, List
import logging
import numpy as np

try:
    from insightface.app import FaceAnalysis
except Exception:  # pragma: no cover - optional dependency
    FaceAnalysis = None

_LOGGER = logging.getLogger(__name__)
_FACE_APP = None
_FACE_APP_LOCK = threading.Lock()
_FACE_APP_ERROR = None
_FACE_APP_LOADING = False


def load_face_app():
    global _FACE_APP, _FACE_APP_ERROR, _FACE_APP_LOADING
    if _FACE_APP is not None:
        return _FACE_APP if _FACE_APP is not False else None
    if FaceAnalysis is None:
        _FACE_APP = False
        return None

    with _FACE_APP_LOCK:
        if _FACE_APP is not None:
            return _FACE_APP if _FACE_APP is not False else None
        if _FACE_APP_LOADING:
            return None
        _FACE_APP_LOADING = True

    def _initialize_backend() -> None:
        global _FACE_APP, _FACE_APP_ERROR, _FACE_APP_LOADING
        try:
            app = FaceAnalysis(name="buffalo_l", providers=["CPUExecutionProvider"])
            app.prepare(ctx_id=0, det_size=(640, 640))
            with _FACE_APP_LOCK:
                _FACE_APP = app
                _FACE_APP_ERROR = None
                _FACE_APP_LOADING = False
                _LOGGER.info("InsightFace FaceAnalysis loaded successfully")
        except Exception as exc:
            with _FACE_APP_LOCK:
                _FACE_APP = False
                _FACE_APP_ERROR = str(exc)
                _FACE_APP_LOADING = False
            _LOGGER.exception("Failed to initialize InsightFace FaceAnalysis: %s", exc)

    threading.Thread(target=_initialize_backend, daemon=True).start()
    return None


def detect_faces(frame: np.ndarray) -> List[Dict[str, Any]]:
    app = load_face_app()
    if app is None:
        _LOGGER.debug("FaceAnalysis is unavailable; no face detection result")
        return []

    try:
        faces = app.get(frame)
    except Exception as exc:
        _LOGGER.exception("Error running face detector: %s", exc)
        return []

    if not faces:
        _LOGGER.debug("No faces returned by FaceAnalysis")
        return []

    h, w = int(frame.shape[0]), int(frame.shape[1])
    parsed_faces = []
    for face in faces:
        raw_bbox = getattr(face, "bbox", None)
        if raw_bbox is None:
            continue
        if hasattr(raw_bbox, "tolist"):
            bbox = [float(x) for x in raw_bbox.tolist()]
        elif isinstance(raw_bbox, (list, tuple)):
            bbox = [float(x) for x in raw_bbox]
        else:
            continue

        if len(bbox) != 4:
            continue

        x1, y1, x2, y2 = bbox
        area = max(0.0, (x2 - x1) * (y2 - y1))
        if area < 4000.0:
            continue

        bbox_norm = [x1 / float(w), y1 / float(h), x2 / float(w), y2 / float(h)]
        emb = face.embedding.astype(np.float32) if hasattr(face, "embedding") else np.zeros(512, dtype=np.float32)
        try:
            emb_norm = float(np.linalg.norm(emb))
        except Exception:
            emb_norm = 0.0
        _LOGGER.debug("Detected face bbox=%s bbox_norm=%s emb_norm=%.6f emb_all_zero=%s", bbox, bbox_norm, emb_norm, bool(np.allclose(emb, 0.0)))
        kps = getattr(face, "kps", None)
        if hasattr(kps, "tolist"):
            kps_list = kps.tolist()
        elif isinstance(kps, (list, tuple)):
            kps_list = [list(point) if isinstance(point, (list, tuple)) else point for point in kps]
        else:
            kps_list = []

        parsed_faces.append({
            "bbox": bbox,
            "bbox_norm": bbox_norm,
            "embedding": emb,
            "kps": kps_list,
            "raw_width": w,
            "raw_height": h,
        })

    if not parsed_faces:
        return []

    parsed_faces.sort(key=lambda item: (item["bbox"][2] - item["bbox"][0]) * (item["bbox"][3] - item["bbox"][1]), reverse=True)
    return [parsed_faces[0]]
