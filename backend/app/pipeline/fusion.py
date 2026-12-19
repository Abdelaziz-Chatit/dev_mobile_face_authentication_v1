from typing import Dict, Any


def fuse_scores(identity_score: float, liveness_score: float, identity_threshold: float, liveness_threshold: float, ambiguity_margin: float, matched_user: str | None = None) -> Dict[str, Any]:
    identity_ok = identity_score >= identity_threshold
    liveness_ok = liveness_score >= liveness_threshold
    matched_user_display = matched_user if matched_user else "Unknown"

    if (abs(identity_score - identity_threshold) <= ambiguity_margin) or (abs(liveness_score - liveness_threshold) <= ambiguity_margin):
        return {
            "status": "new_capture_requested",
            "decision": "RETRY",
            "identity_ok": identity_ok,
            "liveness_ok": liveness_ok,
            "identity_score": round(identity_score, 4),
            "liveness_score": round(liveness_score, 4),
            "matched_user": matched_user_display,
            "message": "Ambiguous result detected. Please capture a new frame.",
        }

    if liveness_ok and identity_ok:
        return {
            "status": "authorized",
            "decision": "GRANTED",
            "identity_ok": True,
            "liveness_ok": True,
            "identity_score": round(identity_score, 4),
            "liveness_score": round(liveness_score, 4),
            "matched_user": matched_user_display,
            "message": f"Access Granted! Identified as {matched_user_display}.",
        }

    if not liveness_ok:
        return {
            "status": "denied",
            "decision": "DENIED",
            "identity_ok": identity_ok,
            "liveness_ok": False,
            "identity_score": round(identity_score, 4),
            "liveness_score": round(liveness_score, 4),
            "matched_user": matched_user_display,
            "message": "Access Denied: Spoofing / Fake Face Detected!",
        }

    return {
        "status": "denied",
        "decision": "DENIED",
        "identity_ok": False,
        "liveness_ok": liveness_ok,
        "identity_score": round(identity_score, 4),
        "liveness_score": round(liveness_score, 4),
        "matched_user": matched_user_display,
        "message": "Access Denied: Identity not recognized.",
    }


def evaluate_authentication(liveness_score: float, identity_score: float, matched_user: str, identity_threshold: float = 0.50, liveness_threshold: float = 0.50):
    is_live = liveness_score >= liveness_threshold
    is_identified = identity_score >= identity_threshold

    if is_live and is_identified:
        decision = "GRANTED"
        status = "authorized"
        message = f"Access Granted! Identified as {matched_user}."
    elif not is_live:
        decision = "DENIED"
        status = "denied"
        message = "Access Denied: Spoofing / Fake Face Detected!"
    else:
        decision = "DENIED"
        status = "denied"
        message = "Access Denied: Unrecognized Identity."

    return {
        "status": status,
        "decision": decision,
        "liveness_score": round(liveness_score, 4),
        "identity_score": round(identity_score, 4),
        "matched_user": matched_user if is_identified else "Unknown",
        "message": message,
        "liveness_ok": is_live,
        "identity_ok": is_identified,
    }
