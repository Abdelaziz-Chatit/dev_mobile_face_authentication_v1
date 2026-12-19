from pathlib import Path
from typing import Tuple
import logging
import cv2
import numpy as np

try:
    import onnxruntime as ort
except Exception:  # pragma: no cover - optional dependency
    ort = None

_LOGGER = logging.getLogger(__name__)


def _clip_bbox(bbox, frame_h: int, frame_w: int):
    if not bbox or len(bbox) != 4:
        return None

    x1, y1, x2, y2 = [float(value) for value in bbox]
    x1 = max(0.0, min(float(frame_w), x1))
    y1 = max(0.0, min(float(frame_h), y1))
    x2 = max(0.0, min(float(frame_w), x2))
    y2 = max(0.0, min(float(frame_h), y2))
    if x2 <= x1 or y2 <= y1:
        return None
    return [x1, y1, x2, y2]


def _preprocess_frame(frame: np.ndarray, input_shape: tuple | list | None, bbox=None) -> np.ndarray:
    if frame is None:
        frame = np.zeros((224, 224, 3), dtype=np.uint8)

    frame = np.asarray(frame)
    if frame.ndim == 2:
        frame = cv2.cvtColor(frame, cv2.COLOR_GRAY2BGR)
    if frame.shape[2] == 1:
        frame = np.repeat(frame, 3, axis=2)

    h, w = int(frame.shape[0]), int(frame.shape[1])
    if bbox is None or len(bbox) < 4:
        crop = frame
    else:
        x1, y1, x2, y2 = map(int, bbox)
        x1 = max(0, min(x1, w - 1))
        y1 = max(0, min(y1, h - 1))
        x2 = max(x1 + 1, min(x2, w))
        y2 = max(y1 + 1, min(y2, h))
        crop = frame[y1:y2, x1:x2]
        if crop.size == 0 or crop.shape[0] == 0 or crop.shape[1] == 0:
            crop = frame

    target_h = 224
    target_w = 224
    if input_shape is not None and len(input_shape) >= 4:
        target_h = int(input_shape[2]) if input_shape[2] is not None else 224
        target_w = int(input_shape[3]) if input_shape[3] is not None else 224

    if crop.ndim != 3:
        crop = cv2.cvtColor(crop, cv2.COLOR_GRAY2BGR)

    crop = crop if crop.size else np.zeros((224, 224, 3), dtype=np.uint8)
    if crop.shape[0] == 0 or crop.shape[1] == 0:
        crop = np.zeros((224, 224, 3), dtype=np.uint8)

    crop_rgb = cv2.cvtColor(crop, cv2.COLOR_BGR2RGB)
    resized = cv2.resize(crop_rgb, (target_w, target_h)).astype(np.float32)
    scaled = resized / 255.0
    mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
    std = np.array([0.229, 0.224, 0.225], dtype=np.float32)
    normalized = (scaled - mean) / std
    tensor = np.transpose(normalized, (2, 0, 1))
    return np.expand_dims(tensor, axis=0).astype(np.float32)


def _select_provider() -> list[str]:
    if ort is None:
        return ["CPUExecutionProvider"]
    available = set(ort.get_available_providers())
    if "CUDAExecutionProvider" in available:
        return ["CUDAExecutionProvider", "CPUExecutionProvider"]
    return ["CPUExecutionProvider"]


def _score_from_output(output: np.ndarray) -> float:
    values = np.asarray(output, dtype=np.float32).reshape(-1)
    if values.size == 0:
        return 0.75
    return float(values[0])


class DepthLivenessEvaluator:
    def __init__(self, onnx_model_path: str, use_gpu: bool = False):
        if ort is None:
            raise RuntimeError("onnxruntime is not available")
        providers = ["CUDAExecutionProvider", "CPUExecutionProvider"] if use_gpu else ["CPUExecutionProvider"]
        self.session = ort.InferenceSession(str(onnx_model_path), providers=providers)
        self.input_name = self.session.get_inputs()[0].name
        self.output_names = [o.name for o in self.session.get_outputs()]
        self.providers = providers

    def preprocess(self, frame_bgr: np.ndarray, bbox: list = None) -> np.ndarray:
        h, w, _ = frame_bgr.shape
        if bbox is not None and len(bbox) >= 4:
            x1, y1, x2, y2 = map(int, bbox)
            pad_w = int((x2 - x1) * 0.10)
            pad_h = int((y2 - y1) * 0.10)
            x1_c = max(0, min(x1 - pad_w, w - 1))
            y1_c = max(0, min(y1 - pad_h, h - 1))
            x2_c = max(x1_c + 1, min(x2 + pad_w, w))
            y2_c = max(y1_c + 1, min(y2 + pad_h, h))
            crop = frame_bgr[y1_c:y2_c, x1_c:x2_c]
            if crop.size == 0 or crop.shape[0] == 0 or crop.shape[1] == 0:
                crop = frame_bgr
        else:
            crop = frame_bgr

        crop_rgb = cv2.cvtColor(crop, cv2.COLOR_BGR2RGB)
        resized = cv2.resize(crop_rgb, (224, 224)).astype(np.float32)
        scaled = resized / 255.0
        mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
        std = np.array([0.229, 0.224, 0.225], dtype=np.float32)
        normalized = (scaled - mean) / std
        tensor = np.transpose(normalized, (2, 0, 1))
        return np.expand_dims(tensor, axis=0).astype(np.float32)

    def predict(self, frame_bgr: np.ndarray, bbox: list = None) -> float:
        input_tensor = self.preprocess(frame_bgr, bbox)
        outputs = self.session.run(self.output_names, {self.input_name: input_tensor})
        liveness_score = float(np.squeeze(outputs[1] if len(outputs) > 1 else outputs[0]))
        return liveness_score


# Cached evaluator to avoid reloading model on every call
_EVALUATOR = None


def predict_depth_liveness(frame: np.ndarray, model_path: str, bbox=None) -> Tuple[float, dict]:
    model_file = Path(model_path)
    if not model_file.exists() or ort is None:
        return 0.0, {"status": "fallback", "reason": "onnx model unavailable"}

    global _EVALUATOR
    try:
        if _EVALUATOR is None or getattr(_EVALUATOR, "session", None) is None or str(model_file) != getattr(_EVALUATOR.session, "model_path", str(model_file)):
            providers = _select_provider()
            use_gpu = "CUDAExecutionProvider" in providers
            _EVALUATOR = DepthLivenessEvaluator(str(model_file), use_gpu=use_gpu)
            setattr(_EVALUATOR.session, "model_path", str(model_file))

        score = _EVALUATOR.predict(frame, bbox=bbox)
        if not isinstance(score, float) or score != score:
            score = 0.0
        return float(score), {"status": "onnx", "provider": _EVALUATOR.providers[0], "output_names": _EVALUATOR.output_names}
    except Exception as exc:
        _LOGGER.exception("Depth/liveness ONNX inference failed: %s", exc)
        return 0.0, {"status": "fallback", "reason": str(exc)}
