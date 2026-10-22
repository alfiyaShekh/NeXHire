from __future__ import annotations

from statistics import mean
from typing import Any


SCORE_FIELDS = (
    "relevance",
    "correctness",
    "completeness",
    "clarity",
)


def _valid_score(value: Any) -> float | None:
    """Return a valid 0–10 score, or None when invalid."""
    if isinstance(value, bool):
        return None

    try:
        score = float(value)
    except (TypeError, ValueError):
        return None

    if not 0 <= score <= 10:
        return None

    return score


def score_interview(answers: list[dict[str, Any]]) -> dict[str, Any]:
    """
    Calculate an overall score and per-dimension averages.

    Each answer should contain an 'evaluation' dictionary returned by
    answer_evaluator.evaluate_answer().
    """
    if not answers:
        return {
            "overall_score": 0.0,
            "max_score": 10,
            "percentage": 0.0,
            "evaluated_answers": 0,
            "dimension_scores": {
                field: 0.0 for field in SCORE_FIELDS
            },
            "message": "No evaluated answers are available.",
        }

    dimension_values: dict[str, list[float]] = {
        field: [] for field in SCORE_FIELDS
    }
    overall_values: list[float] = []

    for answer in answers:
        evaluation = answer.get("evaluation", {})

        if not isinstance(evaluation, dict):
            continue

        overall = _valid_score(evaluation.get("score"))
        if overall is not None:
            overall_values.append(overall)

        for field in SCORE_FIELDS:
            value = _valid_score(evaluation.get(field))
            if value is not None:
                dimension_values[field].append(value)

    if not overall_values:
        return {
            "overall_score": 0.0,
            "max_score": 10,
            "percentage": 0.0,
            "evaluated_answers": 0,
            "dimension_scores": {
                field: 0.0 for field in SCORE_FIELDS
            },
            "message": "No valid evaluation scores were found.",
        }

    overall_score = round(mean(overall_values), 2)

    dimension_scores = {
        field: round(mean(values), 2) if values else 0.0
        for field, values in dimension_values.items()
    }

    return {
        "overall_score": overall_score,
        "max_score": 10,
        "percentage": round(overall_score * 10, 2),
        "evaluated_answers": len(overall_values),
        "dimension_scores": dimension_scores,
        "message": "Interview scoring completed.",
    }
