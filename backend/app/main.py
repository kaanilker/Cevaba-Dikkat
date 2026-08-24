from __future__ import annotations

from uuid import uuid4
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .model import acceptability_service, mlm_quality_service, nli_service
from .schemas import AnswersCreate, AssessmentCreate, TermCreate
from .text import has_ngram, lemmatise, needs_previous_context, split_sentences

app = FastAPI(title="Cevaba Dikkat API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

assessments: dict[str, dict] = {}
WEIGHTS = {"az önemli": 0.33, "önemli": 0.66, "çok önemli": 1.0}


def get_assessment(assessment_id: str) -> dict:
    assessment = assessments.get(assessment_id)
    if not assessment:
        raise HTTPException(status_code=404, detail="Değerlendirme bulunamadı.")
    return assessment


def terminology_score(answer: str, terms: list[dict]) -> tuple[float, list[dict], list[dict]]:
    answer_lemmas = lemmatise(answer)
    found, missing = [], []
    for term in terms:
        result = {**term, "lemmas": lemmatise(term["text"])}
        (found if has_ngram(answer_lemmas, result["lemmas"]) else missing).append(result)
    denominator = sum(term["weight"] for term in terms)
    score = 100 * sum(term["weight"] for term in found) / denominator if denominator else 0
    return round(score, 2), found, missing


@app.get("/api/health")
def health() -> dict:
    return {
        "status": "ok",
        "models": {
            "mlm": {"name": settings.mlm_model_name, "mode": mlm_quality_service.mode},
            "acceptability": {"name": settings.acceptability_model_name, "mode": acceptability_service.mode},
            "nli": {"name": settings.nli_model_name, "mode": nli_service.mode},
        },
    }


@app.post("/api/assessments")
def create_assessment(payload: AssessmentCreate) -> dict:
    assessment_id = str(uuid4())
    assessments[assessment_id] = {"id": assessment_id, **payload.model_dump(), "terms": [], "answers": [], "results": []}
    return assessments[assessment_id]


@app.post("/api/assessments/{assessment_id}/terms")
def add_term(assessment_id: str, payload: TermCreate) -> dict:
    assessment = get_assessment(assessment_id)
    term = {"id": str(uuid4()), **payload.model_dump(), "weight": WEIGHTS[payload.importance_label]}
    assessment["terms"].append(term)
    return term


@app.post("/api/assessments/{assessment_id}/answers")
def add_answers(assessment_id: str, payload: AnswersCreate) -> list[dict]:
    assessment = get_assessment(assessment_id)
    created = [{"id": str(uuid4()), **item.model_dump()} for item in payload.answers]
    assessment["answers"].extend(created)
    return created


@app.post("/api/assessments/{assessment_id}/evaluate")
def evaluate(assessment_id: str) -> list[dict]:
    assessment = get_assessment(assessment_id)
    if not assessment["terms"] or not assessment["answers"]:
        raise HTTPException(status_code=400, detail="Analiz için en az bir terim ve bir öğrenci cevabı gerekir.")
    results = []
    for answer in assessment["answers"]:
        terminology, matched, missing = terminology_score(answer["answer"], assessment["terms"])
        sentence_results = []
        for index, sentence in enumerate(split_sentences(answer["answer"])):
            mlm_score, mlm_note = mlm_quality_service.score(sentence)
            acceptability_score, acceptability_note = acceptability_service.score(assessment["question"], sentence)
            eliminated = (
                mlm_score is not None
                and acceptability_score is not None
                and mlm_score < settings.mlm_min_score
                and acceptability_score < settings.acceptability_min_score
            )
            hypothesis = sentence
            if index and needs_previous_context(sentence):
                hypothesis = f"{sentence_results[index - 1]['sentence']} {sentence}"
            nli = None if eliminated else nli_service.compare(assessment["correct_answer"], hypothesis)
            sentence_results.append({
                "index": index + 1,
                "sentence": sentence,
                "hypothesis": hypothesis,
                "mlm_score": mlm_score,
                "acceptability_score": acceptability_score,
                "eliminated": eliminated,
                "quality_note": "Kelime yığını / düşük kabul edilebilirlik nedeniyle NLI'a gönderilmedi." if eliminated else mlm_note or acceptability_note,
                "nli": None if nli is None else {
                    "label": nli.label,
                    "confidence": nli.confidence,
                    "probabilities": nli.probabilities,
                    "signed_effect": nli.signed_effect,
                    "mode": nli.mode,
                    "note": nli.note,
                },
            })
        nli_rows = [row["nli"] for row in sentence_results if row["nli"]]
        excluded_from_ranking = any(row["eliminated"] for row in sentence_results)
        contradiction = max((row["confidence"] for row in nli_rows if row["label"] == "çelişki"), default=0.0)
        support = max((row["confidence"] for row in nli_rows if row["label"] == "doğrulama"), default=0.0)
        # A strong explicit reversal must be visible even if another sentence is correct.
        semantic_effect = -contradiction if contradiction else support
        contextual = round(semantic_effect * 100, 2)
        raw_final = settings.terminology_weight * terminology + settings.contextual_weight * contextual
        final = 0.0 if excluded_from_ranking else round(max(0.0, min(100.0, raw_final)), 2)
        results.append({
            "student_answer_id": answer["id"], "student_name": answer["student_name"], "answer": answer["answer"],
            "correct_answer": assessment["correct_answer"], "terminology_score": terminology,
            "contextual_score": contextual, "final_score": final, "raw_final_score": round(raw_final, 2),
            "excluded_from_ranking": excluded_from_ranking,
            "exclusion_reason": "En az bir cümle kalite kapısında elendi." if excluded_from_ranking else None,
            "matched_terms": matched, "missing_terms": missing, "sentence_results": sentence_results,
            "analysis_mode": nli_service.mode,
            "analysis_note": "Çelişki varsa NLI etkisi negatif ve baskın uygulanır; final skor 0–100 aralığında tutulur.",
        })
    assessment["results"] = sorted(
        results,
        key=lambda item: (item["excluded_from_ranking"], -item["final_score"]),
    )
    return assessment["results"]


@app.get("/api/assessments/{assessment_id}/results")
def results(assessment_id: str) -> list[dict]:
    return get_assessment(assessment_id)["results"]


@app.get("/api/results/{answer_id}")
def result_detail(answer_id: str) -> dict:
    for assessment in assessments.values():
        for result in assessment["results"]:
            if result["student_answer_id"] == answer_id:
                return result
    raise HTTPException(status_code=404, detail="Sonuç bulunamadı.")
