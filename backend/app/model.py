"""Sentence-quality and Turkish NLI services with transparent local fallbacks."""
from __future__ import annotations

import math
import threading
from dataclasses import dataclass

from .config import settings


@dataclass
class NliAnalysis:
    label: str
    confidence: float
    probabilities: dict[str, float]
    signed_effect: float
    mode: str
    note: str | None = None


class _LazyModel:
    """Shared failure-safe loading behaviour for optional local models."""

    def __init__(self) -> None:
        self._tokenizer = None
        self._model = None
        self._torch = None
        self._device = None
        self._load_error: str | None = None
        self._lock = threading.Lock()

    @property
    def available(self) -> bool:
        return self._model is not None

    def _load(self, model_name: str, model_class) -> bool:
        if self._model is not None:
            return True
        if self._load_error is not None:
            return False
        with self._lock:
            if self._model is not None:
                return True
            try:
                import torch
                from transformers import AutoTokenizer

                self._torch = torch
                self._device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
                self._tokenizer = AutoTokenizer.from_pretrained(model_name)
                self._model = model_class.from_pretrained(model_name).to(self._device)
                self._model.eval()
                return True
            except Exception as error:  # Keep the teacher workflow usable offline.
                self._load_error = str(error)
                return False


class MlmQualityService(_LazyModel):
    """Scores naturalness by masking every lexical token; attention is never read."""

    @property
    def mode(self) -> str:
        return "mlm" if self.available else "unavailable"

    def _ensure_loaded(self) -> bool:
        from transformers import AutoModelForMaskedLM

        return self._load(settings.mlm_model_name, AutoModelForMaskedLM)

    def score(self, sentence: str) -> tuple[float | None, str | None]:
        if not self._ensure_loaded():
            return None, "MLM modeli yüklenemedi; bu denetim atlandı."

        torch = self._torch
        tokenizer = self._tokenizer
        encoded = tokenizer(sentence, return_tensors="pt", truncation=True, max_length=settings.max_model_length).to(self._device)
        ids = encoded["input_ids"][0]
        special_ids = set(tokenizer.all_special_ids)
        positions = [
            position
            for position, token_id in enumerate(ids.tolist())
            if token_id not in special_ids and any(char.isalpha() for char in tokenizer.convert_ids_to_tokens(token_id))
        ]
        if not positions:
            return 0.0, "Değerlendirilecek sözcüksel token bulunamadı."

        batch_ids = encoded["input_ids"].repeat(len(positions), 1)
        batch_attention = encoded["attention_mask"].repeat(len(positions), 1)
        original_ids = [int(ids[position]) for position in positions]
        for row, position in enumerate(positions):
            batch_ids[row, position] = tokenizer.mask_token_id
        with torch.no_grad():
            probabilities = torch.softmax(
                self._model(input_ids=batch_ids, attention_mask=batch_attention).logits,
                dim=-1,
            )
        log_mean = sum(
            math.log(max(float(probabilities[row, position, original_id]), settings.probability_floor))
            for row, (position, original_id) in enumerate(zip(positions, original_ids))
        ) / len(positions)
        return round(math.exp(log_mean) * 100, 4), None


class AcceptabilityService(_LazyModel):
    """Second conservative gate for word-salad, repetitions and severe mismatch."""

    @property
    def mode(self) -> str:
        return "acceptability" if self.available else "unavailable"

    def _ensure_loaded(self) -> bool:
        from transformers import AutoModelForSequenceClassification

        return self._load(settings.acceptability_model_name, AutoModelForSequenceClassification)

    def score(self, question: str, sentence: str) -> tuple[float | None, str | None]:
        if not self._ensure_loaded():
            return None, "Kabul-edilebilirlik modeli yüklenemedi; bu denetim atlandı."
        torch = self._torch
        encoded = self._tokenizer(
            question,
            sentence,
            return_tensors="pt",
            truncation=True,
            max_length=settings.acceptability_max_length,
        ).to(self._device)
        with torch.no_grad():
            probabilities = torch.softmax(self._model(**encoded).logits[0], dim=-1)
        # The published checkpoint has no label mapping. Its binary classifier's
        # positive index is explicit and overrideable in configuration.
        index = min(settings.acceptability_positive_label, probabilities.shape[0] - 1)
        return round(float(probabilities[index]) * 100, 4), None


class NliService(_LazyModel):
    @property
    def mode(self) -> str:
        return "nli" if self.available else "unavailable"

    def _ensure_loaded(self) -> bool:
        from transformers import AutoModelForSequenceClassification

        return self._load(settings.nli_model_name, AutoModelForSequenceClassification)

    def compare(self, correct_answer: str, hypothesis: str) -> NliAnalysis:
        if not self._ensure_loaded():
            return NliAnalysis(
                label="nötr",
                confidence=0.0,
                probabilities={"doğrulama": 0.0, "nötr": 1.0, "çelişki": 0.0},
                signed_effect=0.0,
                mode="unavailable",
                note="NLI modeli yüklenemedi; bu cümle puana etki etmedi.",
            )
        torch = self._torch
        encoded = self._tokenizer(
            correct_answer,
            hypothesis,
            return_tensors="pt",
            truncation=True,
            max_length=settings.max_model_length,
        ).to(self._device)
        with torch.no_grad():
            values = torch.softmax(self._model(**encoded).logits[0], dim=-1)
        model_labels = self._model.config.id2label
        normalised = {"entailment": "doğrulama", "neutral": "nötr", "contradiction": "çelişki"}
        probabilities = {"doğrulama": 0.0, "nötr": 0.0, "çelişki": 0.0}
        for index, value in enumerate(values.tolist()):
            raw_label = model_labels.get(index, model_labels.get(str(index), ""))
            label = normalised.get(str(raw_label).lower())
            if label:
                probabilities[label] = float(value)
        label = max(probabilities, key=probabilities.get)
        confidence = probabilities[label]
        sign = {"doğrulama": 1, "nötr": 0, "çelişki": -1}[label]
        return NliAnalysis(
            label=label,
            confidence=round(confidence, 4),
            probabilities={name: round(value, 4) for name, value in probabilities.items()},
            signed_effect=round(sign * confidence, 4),
            mode="nli",
        )


mlm_quality_service = MlmQualityService()
acceptability_service = AcceptabilityService()
nli_service = NliService()
