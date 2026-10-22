from __future__ import annotations

from datetime import datetime, timezone
from threading import RLock
from uuid import uuid4
from typing import Any

from app.ai.answer_evaluator import evaluate_answer


class InterviewSessionError(RuntimeError):
    """Raised when an interview session operation is invalid."""


class InterviewSessionService:
    def __init__(self) -> None:
        self._sessions: dict[str, dict[str, Any]] = {}
        self._lock = RLock()

    def start_session(
        self,
        questions: list[str],
        role: str = "Software Developer",
        difficulty: str = "Medium",
        interview_type: str = "Technical",
    ) -> dict[str, Any]:
        """Create a new interview session using a list of question strings."""

        cleaned_questions = [
            question.strip()
            for question in questions
            if isinstance(question, str) and question.strip()
        ]

        if not cleaned_questions:
            raise ValueError("At least one valid question is required.")

        session_id = str(uuid4())

        session = {
            "session_id": session_id,
            "role": role,
            "difficulty": difficulty,
            "interview_type": interview_type,
            "questions": cleaned_questions,
            "current_question_index": 0,
            "answers": [],
            "status": "in_progress",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "completed_at": None,
        }

        with self._lock:
            self._sessions[session_id] = session

        return self._public_session(session)

    def get_session(self, session_id: str) -> dict[str, Any]:
        """Return the current state of a session."""

        with self._lock:
            session = self._sessions.get(session_id)

            if session is None:
                raise InterviewSessionError("Interview session not found.")

            return self._public_session(session)

    def get_current_question(self, session_id: str) -> dict[str, Any]:
        """Return the current question and its progress."""

        with self._lock:
            session = self._get_session_or_raise(session_id)

            if session["status"] == "completed":
                raise InterviewSessionError("This interview is already completed.")

            index = session["current_question_index"]

            return {
                "session_id": session_id,
                "question_number": index + 1,
                "total_questions": len(session["questions"]),
                "question": session["questions"][index],
            }

    def submit_answer(
        self,
        session_id: str,
        transcript: str,
    ) -> dict[str, Any]:
        """Evaluate the answer to the current question and advance the session."""

        transcript = (transcript or "").strip()

        if not transcript:
            raise ValueError("Answer transcript cannot be empty.")

        with self._lock:
            session = self._get_session_or_raise(session_id)

            if session["status"] == "completed":
                raise InterviewSessionError("This interview is already completed.")

            index = session["current_question_index"]
            question = session["questions"][index]

            # Prevent another request from submitting the same question
            # while an evaluation is in progress.
            session["status"] = "evaluating"

            role = session["role"]
            difficulty = session["difficulty"]
            interview_type = session["interview_type"]

        try:
            evaluation = evaluate_answer(
                question=question,
                transcript=transcript,
                role=role,
                difficulty=difficulty,
                interview_type=interview_type,
            )
        except Exception:
            with self._lock:
                session = self._sessions.get(session_id)
                if session and session["status"] == "evaluating":
                    session["status"] = "in_progress"
            raise

        with self._lock:
            session = self._get_session_or_raise(session_id)

            answer_record = {
                "question_number": index + 1,
                "question": question,
                "transcript": transcript,
                "evaluation": evaluation,
                "submitted_at": datetime.now(timezone.utc).isoformat(),
            }

            session["answers"].append(answer_record)
            session["current_question_index"] += 1

            if session["current_question_index"] >= len(session["questions"]):
                session["status"] = "completed"
                session["completed_at"] = datetime.now(timezone.utc).isoformat()
            else:
                session["status"] = "in_progress"

            return {
                "session_id": session_id,
                "answer": answer_record,
                "next_question_number": (
                    session["current_question_index"] + 1
                    if session["status"] == "in_progress"
                    else None
                ),
                "completed": session["status"] == "completed",
            }

    def _get_session_or_raise(self, session_id: str) -> dict[str, Any]:
        session = self._sessions.get(session_id)

        if session is None:
            raise InterviewSessionError("Interview session not found.")

        return session

    @staticmethod
    def _public_session(session: dict[str, Any]) -> dict[str, Any]:
        """Return a copy so callers cannot directly mutate stored session data."""

        return {
            **session,
            "questions": list(session["questions"]),
            "answers": [dict(answer) for answer in session["answers"]],
        }


# Shared service instance for later use by API routes.
interview_session_service = InterviewSessionService()
