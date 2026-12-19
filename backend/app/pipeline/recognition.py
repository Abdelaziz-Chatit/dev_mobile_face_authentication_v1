from typing import List, Tuple
import json
import numpy as np


def _parse_embeddings(embedding) -> np.ndarray:
    """
    Parse stored embeddings into a 2D numpy array with shape (N, D).
    Handles:
      - JSON array strings ([[...], [...]]),
      - CSV single-vector strings ("v1,v2,..."),
      - python lists/tuples or numpy arrays.
    Returns at least shape (1, D).
    """
    if embedding is None:
        return np.zeros((1, 512), dtype=np.float32)

    # If it's already a numpy array
    if isinstance(embedding, np.ndarray):
        arr = embedding.astype(np.float32)
        if arr.ndim == 1:
            return arr.reshape(1, -1)
        return arr

    # If it's a list/tuple (possibly list of vectors)
    if isinstance(embedding, (list, tuple)):
        arr = np.asarray(embedding, dtype=np.float32)
        if arr.ndim == 1:
            return arr.reshape(1, -1)
        return arr

    s = str(embedding).strip()
    # Try JSON first (multi-embedding storage)
    try:
        parsed = json.loads(s)
        arr = np.asarray(parsed, dtype=np.float32)
        if arr.ndim == 1:
            return arr.reshape(1, -1)
        return arr
    except Exception:
        pass

    # Fallback: CSV single vector
    try:
        values = np.fromstring(s, sep=",", dtype=np.float32)
        if values.size == 0:
            return np.zeros((1, 512), dtype=np.float32)
        return values.reshape(1, -1)
    except Exception:
        return np.zeros((1, 512), dtype=np.float32)


def cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
    a = np.asarray(a, dtype=np.float32).reshape(-1)
    b = np.asarray(b, dtype=np.float32).reshape(-1)
    norm_a = np.linalg.norm(a)
    norm_b = np.linalg.norm(b)
    if norm_a < 1e-8 or norm_b < 1e-8:
        return 0.0
    return float(np.dot(a, b) / (norm_a * norm_b))


def compare_with_enrollment(candidate_embedding: np.ndarray, enrollment: dict | None) -> Tuple[float, str | None, str | None]:
    """
    Compare a candidate embedding against a stored enrollment. If the enrollment
    contains multiple stored embeddings, return the maximum cosine similarity
    across them.
    """
    if enrollment is None:
        return 0.0, None, None

    raw = enrollment.get("embedding") if isinstance(enrollment, dict) else getattr(enrollment, "embedding", None)
    stored_arrs = _parse_embeddings(raw)  # shape (N, D)

    best = 0.0
    for row in stored_arrs:
        score = cosine_similarity(candidate_embedding, row)
        if score > best:
            best = score

    user_id = enrollment.get("user_id") if isinstance(enrollment, dict) else getattr(enrollment, "user_id", None)
    user_name = enrollment.get("name") if isinstance(enrollment, dict) else getattr(enrollment, "name", None)
    if user_name is None:
        user_name = user_id

    return best, user_id, user_name


def compare_with_enrollments(candidate_embedding: np.ndarray, enrollments: List[dict]) -> Tuple[float, str | None, str | None]:
    best_score = 0.0
    best_user_id = None
    best_user_name = None
    for enrollment in enrollments:
        score, user_id, user_name = compare_with_enrollment(candidate_embedding, enrollment)
        if score > best_score:
            best_score = score
            best_user_id = user_id
            best_user_name = user_name
    return best_score, best_user_id, best_user_name
