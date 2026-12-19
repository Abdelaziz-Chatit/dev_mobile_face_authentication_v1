from dataclasses import dataclass, field
from pathlib import Path
import json
import os

PROJECT_ROOT = Path(__file__).resolve().parents[1]
BACKEND_ROOT = PROJECT_ROOT
ROOT_DIR = PROJECT_ROOT.parent
MODEL_DIR = BACKEND_ROOT / "ml_models"
DEFAULT_MODEL_PATH = MODEL_DIR / "depth_liveness_model.onnx"
DEFAULT_METRICS_PATH = ROOT_DIR / "outputs" / "metrics" / "final_metrics_summary.csv"
DEFAULT_CONFIG_PATH = ROOT_DIR / "outputs" / "config.json"


def resolve_model_path(explicit_path: str | None = None) -> str:
    if explicit_path:
        return explicit_path
    env_path = os.getenv("MODEL_PATH")
    if env_path:
        return env_path

    candidates = [
        BACKEND_ROOT / "ml_models" / "depth_liveness_model.onnx",
        ROOT_DIR / "outputs" / "checkpoints" / "depth_liveness_model.onnx",
        ROOT_DIR / "outputs" / "depth_liveness_model.onnx",
    ]
    for candidate in candidates:
        if candidate.exists():
            return str(candidate)
    return str(DEFAULT_MODEL_PATH)


def resolve_metrics_path(explicit_path: str | None = None) -> str:
    if explicit_path:
        return explicit_path
    env_path = os.getenv("METRICS_PATH")
    if env_path:
        return env_path

    candidates = [
        ROOT_DIR / "outputs" / "metrics" / "final_metrics_summary.csv",
        BACKEND_ROOT / "outputs" / "metrics" / "final_metrics_summary.csv",
    ]
    for candidate in candidates:
        if candidate.exists():
            return str(candidate)
    return str(DEFAULT_METRICS_PATH)


def resolve_training_config_path(explicit_path: str | None = None) -> str:
    if explicit_path:
        return explicit_path
    env_path = os.getenv("TRAINING_CONFIG_PATH")
    if env_path:
        return env_path

    candidates = [
        ROOT_DIR / "outputs" / "config.json",
        BACKEND_ROOT / "outputs" / "config.json",
    ]
    for candidate in candidates:
        if candidate.exists():
            return str(candidate)
    return str(DEFAULT_CONFIG_PATH)


def load_training_config(config_path: str | None = None) -> dict:
    path = Path(config_path or resolve_training_config_path())
    if not path.exists():
        return {}
    try:
        with path.open("r", encoding="utf-8") as handle:
            return json.load(handle)
    except Exception:
        return {}


@dataclass
class AppConfig:
    identity_threshold: float = 0.50
    liveness_threshold: float = 0.50
    ambiguity_margin: float = 0.05
    database_url: str = os.getenv("DATABASE_URL", "sqlite:///" + str(ROOT_DIR / "face_antispoofing_app.db"))
    model_path: str = field(default_factory=resolve_model_path)
    metrics_path: str = field(default_factory=resolve_metrics_path)
    training_config_path: str = field(default_factory=resolve_training_config_path)
    training_config: dict = field(default_factory=dict)

    def __post_init__(self) -> None:
        self.model_path = resolve_model_path(self.model_path)
        self.metrics_path = resolve_metrics_path(self.metrics_path)
        self.training_config_path = resolve_training_config_path(self.training_config_path)
        self.training_config = load_training_config(self.training_config_path)
        if isinstance(self.training_config, dict):
            decision_threshold = self.training_config.get("decision_threshold")
            if isinstance(decision_threshold, (int, float)):
                self.liveness_threshold = float(decision_threshold)
            identity_threshold = self.training_config.get("identity_threshold")
            if isinstance(identity_threshold, (int, float)):
                self.identity_threshold = float(identity_threshold)


CONFIG = AppConfig()
