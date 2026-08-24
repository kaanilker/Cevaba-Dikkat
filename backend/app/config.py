from dataclasses import dataclass
import os


@dataclass(frozen=True)
class Settings:
    """All model names and conservative gates live outside business logic."""

    mlm_model_name: str = os.getenv("MLM_MODEL_NAME", "dbmdz/bert-base-turkish-128k-cased")
    acceptability_model_name: str = os.getenv("ACCEPTABILITY_MODEL_NAME", "helizac/pair-acceptability-turkish-large")
    nli_model_name: str = os.getenv("NLI_MODEL_NAME", "emrecan/bert-base-turkish-cased-allnli_tr")
    terminology_weight: float = 0.30
    contextual_weight: float = 0.70
    probability_floor: float = 1e-12
    max_model_length: int = 256
    acceptability_max_length: int = 64
    mlm_min_score: float = float(os.getenv("MLM_MIN_SCORE", "0.1"))
    acceptability_min_score: float = float(os.getenv("ACCEPTABILITY_MIN_SCORE", "35"))
    acceptability_positive_label: int = int(os.getenv("ACCEPTABILITY_POSITIVE_LABEL", "1"))


settings = Settings()
