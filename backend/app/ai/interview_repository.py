from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from fastapi import HTTPException

from app.database import db


COLLECTION_NAME = "interview_sessions"


class InterviewRepository:
    def _get_collection(self):
        if db is None:
            raise HTTPException(
                status_code=503,
                detail="MongoDB is not configured. Check backend/.env.",
            )

        return db[COLLECTION_NAME]

    @staticmethod
    def _serialize(document: dict[str, Any] | None):
        """Convert MongoDB documents into JSON-friendly dictionaries."""

        if document is None:
            return None

        document["_id"] = str(document["_id"])

        for field in ("created_at", "updated_at", "completed_at"):
            value = document.get(field)
            if isinstance(value, datetime):
                document[field] = value.isoformat()

        for answer in document.get("answers", []):
            submitted_at = answer.get("submitted_at")
            if isinstance(submitted_at, datetime):
                answer["submitted_at"] = submitted_at.isoformat()

        return document

    async def create_session(
        self,
        session_id: str,
        role: str,
        difficulty: str,
        interview_type: str,
        questions: list[str],
        user_id: str | None = None,
    ) -> dict[str, Any]:
        """Insert a new interview session."""

        collection = self._get_collection()
        now = datetime.now(timezone.utc)

        document = {
            "session_id": session_id,
            "role": role,
            "difficulty": difficulty,
            "interview_type": interview_type,
            "questions": questions,
            "current_question_index": 0,
            "answers": [],
            "status": "in_progress",
            "created_at": now,
            "updated_at": now,
            "completed_at": None,
            "user_id": user_id,
        }

        await collection.insert_one(document)
        return self._serialize(document)

    async def get_session(self, session_id: str) -> dict[str, Any] | None:
        """Find an interview session by its application-level ID."""

        collection = self._get_collection()
        document = await collection.find_one({"session_id": session_id})

        return self._serialize(document)

    async def append_answer(
        self,
        session_id: str,
        answer: dict[str, Any],
        next_question_index: int,
        completed: bool,
         expected_question_index: int,
    ) -> bool:
        """Append an evaluated answer and update interview progress."""

        collection = self._get_collection()
        now = datetime.now(timezone.utc)

        update_fields = {
            "current_question_index": next_question_index,
            "status": "completed" if completed else "in_progress",
            "updated_at": now,
        }

        if completed:
            update_fields["completed_at"] = now

        result = await collection.update_one(
            {
                "session_id": session_id,
                "status": "in_progress",
            "current_question_index": expected_question_index,

            },
            {
                "$push": {"answers": answer},
                "$set": update_fields,
            },
        )

        return result.modified_count == 1

    async def end_early_session(
        self,
        session_id: str,
        end_reason: str = "ended_early",
    ) -> bool:
        """Mark an in-progress session as incomplete (early end by candidate)."""

        collection = self._get_collection()
        now = datetime.now(timezone.utc)

        result = await collection.update_one(
            {"session_id": session_id, "status": "in_progress"},
            {
                "$set": {
                    "status": "incomplete",
                    "end_reason": end_reason,
                    "completed_at": now,
                    "updated_at": now,
                }
            },
        )

        return result.modified_count == 1

    async def list_sessions(
        self,
        limit: int = 20,
    ) -> list[dict[str, Any]]:
        """Return the most recently updated interview sessions."""

        if limit < 1 or limit > 100:
            raise ValueError("limit must be between 1 and 100.")

        collection = self._get_collection()
        cursor = (
            collection.find({})
            .sort("updated_at", -1)
            .limit(limit)
        )

        documents = await cursor.to_list(length=limit)
        return [self._serialize(document) for document in documents]

    async def list_sessions_by_user(
        self,
        user_id: str,
        limit: int = 20,
    ) -> list[dict[str, Any]]:
        """Return the most recently updated sessions owned by user_id."""

        if limit < 1 or limit > 100:
            raise ValueError("limit must be between 1 and 100.")

        collection = self._get_collection()
        cursor = (
            collection.find({"user_id": user_id})
            .sort("updated_at", -1)
            .limit(limit)
        )

        documents = await cursor.to_list(length=limit)
        return [self._serialize(document) for document in documents]

    async def ensure_indexes(self) -> None:
        """Create indexes used by repository queries."""

        collection = self._get_collection()
        await collection.create_index("session_id", unique=True)
        await collection.create_index([("updated_at", -1)])
        await collection.create_index([("user_id", 1), ("updated_at", -1)])


interview_repository = InterviewRepository()
