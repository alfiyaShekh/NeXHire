from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from app.ai.scoring_service import score_interview


def _unique_feedback(answers: list[dict[str, Any]], field: str) -> list[str]:
    """Collect unique feedback items while preserving their order."""
    result: list[str] = []
    seen: set[str] = set()

    for answer in answers:
        evaluation = answer.get("evaluation", {})
        if not isinstance(evaluation, dict):
            continue

        items = evaluation.get(field, [])
        if not isinstance(items, list):
            continue

        for item in items:
            if not isinstance(item, str):
                continue

            item = item.strip()
            key = item.casefold()

            if item and key not in seen:
                seen.add(key)
                result.append(item)

    return result


def generate_interview_report(
    session: dict[str, Any],
) -> dict[str, Any]:
    """
    Build a report from a session document returned by InterviewRepository.

    This function does not save the report or call Gemini.
    """
    if not isinstance(session, dict):
        raise ValueError("session must be a dictionary.")

    session_id = session.get("session_id")
    if not session_id:
        raise ValueError("Session is missing session_id.")

    answers = session.get("answers", [])
    if not isinstance(answers, list):
        raise ValueError("Session answers must be a list.")

    scoring = score_interview(answers)

    return {
        "session_id": session_id,
        "candidate_id": session.get("candidate_id"),
        "role": session.get("role", "Software Developer"),
        "difficulty": session.get("difficulty", "Medium"),
        "interview_type": session.get("interview_type", "Technical"),
        "status": session.get("status", "unknown"),
        "created_at": session.get("created_at"),
        "completed_at": session.get("completed_at"),
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "total_questions": len(session.get("questions", [])),
        "answered_questions": len(answers),
        "scoring": scoring,
        "strengths": _unique_feedback(answers, "strengths"),
        "improvements": _unique_feedback(answers, "improvements"),
        "missing_points": _unique_feedback(answers, "missing_points"),
        "answer_details": [
            {
                "question_number": answer.get("question_number"),
                "question": answer.get("question"),
                "transcript": answer.get("transcript"),
                "evaluation": answer.get("evaluation") or {},
                "evaluation_status": answer.get("evaluation_status", "completed"),
                "evaluation_error": answer.get("evaluation_error"),
                "submitted_at": answer.get("submitted_at"),
                "evaluated_at": answer.get("evaluated_at"),
            }
            for answer in answers
        ],
    }
