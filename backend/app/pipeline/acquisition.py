from io import BytesIO
from typing import Optional, Union
import base64
import cv2
import numpy as np


def read_frame_from_bytes(file_bytes: Union[bytes, str]) -> np.ndarray:
    """
    Decodes an image from raw bytes or a base64 string into an OpenCV BGR numpy array.
    """
    if not file_bytes:
        return get_dummy_frame()

    try:
        # If input is a Base64 string from React canvas
        if isinstance(file_bytes, str):
            if "," in file_bytes:
                file_bytes = file_bytes.split(",")[-1]
            file_bytes = base64.b64decode(file_bytes)

        image_array = np.frombuffer(file_bytes, dtype=np.uint8)
        frame = cv2.imdecode(image_array, cv2.IMREAD_COLOR)

        if frame is None or frame.size == 0:
            return get_dummy_frame()

        return frame

    except Exception as e:
        print(f"[Acquisition Warning] Failed to decode image frame: {e}")
        return get_dummy_frame()


def get_dummy_frame(width: int = 1920, height: int = 1080) -> np.ndarray:
    """
    Generates a high-definition (1080p default) blank frame fallback 
    when no camera input is available.
    """
    return np.zeros((height, width, 3), dtype=np.uint8)


def preprocess_webcam_frame(frame: np.ndarray, target_min_dim: int = 720) -> np.ndarray:
    """
    Optional helper: If the webcam feed is below 720p (e.g. 480p),
    upscales the frame with cubic interpolation to restore fine spatial gradients
    before passing to InsightFace and Depth Anything V2.
    """
    h, w, _ = frame.shape
    if min(h, w) < target_min_dim:
        scale = target_min_dim / float(min(h, w))
        new_w = int(w * scale)
        new_h = int(h * scale)
        frame = cv2.resize(frame, (new_w, new_h), interpolation=cv2.INTER_CUBIC)
    
    return frame