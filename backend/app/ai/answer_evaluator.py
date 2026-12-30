"""
NexHire answer evaluator.

Uses Google GenAI with GEMINI_API_KEY and optional GEMINI_MODEL.
This module does not define API routes or persist data; the session/API layer
should call evaluate_answer() and save its result.
"""
from __future__ import annotations

import json
import os
import re
from typing import Any

from dotenv import load_dotenv
from google import genai

load_dotenv()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")

print("Answer Evaluator - Model:", GEMINI_MODEL)
print("Answer Evaluator - API key loaded:", bool(os.getenv("GEMINI_API_KEY")))

class AnswerEvaluationError(RuntimeError):
    """Raised when a valid Gemini evaluation cannot be produced."""


def _get_client() -> genai.Client:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise AnswerEvaluationError(
            "GEMINI_API_KEY is not configured in the backend environment."
        )
    return genai.Client(api_key=api_key)


def _extract_json(text: str) -> dict[str, Any]:
    cleaned = (text or "").strip()
    cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        data = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise AnswerEvaluationError("Gemini returned invalid JSON.") from exc
    if not isinstance(data, dict):
        raise AnswerEvaluationError("Gemini response must be a JSON object.")
    return data


def _number(data: dict[str, Any], key: str, fallback: float) -> float:
    try:
        value = float(data.get(key, fallback))
    except (TypeError, ValueError) as exc:
        raise AnswerEvaluationError(f"Gemini returned an invalid '{key}' score.") from exc
    return round(max(0.0, min(10.0, value)), 1)


def _string_list(data: dict[str, Any], key: str) -> list[str]:
    value = data.get(key, [])
    if value is None:
        return []
    if not isinstance(value, list):
        raise AnswerEvaluationError(f"Gemini field '{key}' must be a list.")
    return [str(item).strip() for item in value if str(item).strip()][:8]


def _normalise_evaluation(data: dict[str, Any]) -> dict[str, Any]:
    score = _number(data, "score", 0.0)
    summary = str(data.get("summary", "")).strip()
    return {
        "score": score,
        "max_score": 10,
        "relevance": _number(data, "relevance", score),
        "correctness": _number(data, "correctness", score),
        "completeness": _number(data, "completeness", score),
        "clarity": _number(data, "clarity", score),
        "summary": summary or "No evaluation summary was provided.",
        "strengths": _string_list(data, "strengths"),
        "improvements": _string_list(data, "improvements"),
        "missing_points": _string_list(data, "missing_points"),
        "suggested_answer": str(data.get("suggested_answer", "")).strip(),
        "evaluation_model": GEMINI_MODEL,
    }


def evaluate_answer(
    question: str,
    transcript: str,
    role: str = "Software Developer",
    difficulty: str = "Medium",
    interview_type: str = "Technical",
) -> dict[str, Any]:
    """Evaluate one answer. Scores are coaching estimates, not validated hiring metrics."""
    question = (question or "").strip()
    transcript = (transcript or "").strip()
    if not question:
        raise ValueError("question is required.")
    if not transcript:
        raise ValueError("transcript is empty; there is no answer to evaluate.")

    prompt = f"""
You are NexHire, an interview-practice coach. Evaluate the candidate's answer
against the question. Be constructive, specific, fair, and concise.

Context:
- Job role: {role}
- Interview type: {interview_type}
- Difficulty: {difficulty}

Interview question:
{question}

Candidate transcript (speech recognition may contain errors):
{transcript}

Rules:
- Evaluate the answer content relevant to the question.
- Do not infer personality, honesty, emotion, or competence from accent,
  grammar style, disability, or speech-recognition artifacts.
- If the transcript is unclear or incomplete, mention that limitation.
- Do not invent facts about the candidate.
- A suggested answer is an example, not the only correct wording.
- Scores must be from 0 through 10.
- Return only one valid JSON object with these keys:
{{
  "score": 0,
  "relevance": 0,
  "correctness": 0,
  "completeness": 0,
  "clarity": 0,
  "summary": "brief overall feedback",
  "strengths": ["specific strength"],
  "improvements": ["specific improvement"],
  "missing_points": ["important omitted point"],
  "suggested_answer": "a concise example of a stronger answer"
}}
"""
    try:
        client = _get_client()
        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt,
            config={"response_mime_type": "application/json"},
        )
        response_text = getattr(response, "text", None)
        if not response_text:
            raise AnswerEvaluationError("Gemini returned an empty evaluation.")
        return _normalise_evaluation(_extract_json(response_text))
    except AnswerEvaluationError:
        raise
    except Exception as exc:
        raise AnswerEvaluationError(
            "Answer evaluation failed. Check the backend terminal for details."
        ) from exc
