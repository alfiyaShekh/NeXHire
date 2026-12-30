from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from fastapi import HTTPException
from pymongo import ReturnDocument

from app.database import db


COLLECTION_NAME = "interview_sessions"
MAX_PROCTORING_WARNINGS = 3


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
            for field in ("submitted_at", "evaluated_at"):
                value = answer.get(field)
                if isinstance(value, datetime):
                    answer[field] = value.isoformat()
        document.get("answers", []).sort(key=lambda item: item.get("question_number", 0))
        for event in document.get("warning_events", []):
            occurred_at = event.get("occurred_at")
            if isinstance(occurred_at, datetime):
                event["occurred_at"] = occurred_at.isoformat()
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
            "performance_metrics": {"camera": None, "voice": None},
            "warning_count": 0,
            "warning_events": [],
            "end_reason": None,
        }
        await collection.insert_one(document)
        return self._serialize(document)

    async def get_session(self, session_id: str) -> dict[str, Any] | None:
        collection = self._get_collection()
        document = await collection.find_one({"session_id": session_id})
        return self._serialize(document)


    async def record_proctoring_violation(
        self,
        session_id: str,
        event_id: str,
        event_type: str,
        details: str = "",
    ) -> dict[str, Any]:
        """Persist a distinct warning; the third distinct warning terminates the session."""
        collection = self._get_collection()
        now = datetime.now(timezone.utc)
        event = {
            "event_id": event_id,
            "event_type": event_type[:80],
            "details": details[:300],
            "occurred_at": now,
        }
        updated = await collection.find_one_and_update(
            {
                "session_id": session_id,
                "status": "in_progress",
                "warning_events.event_id": {"$ne": event_id},
            },
            [
                {
                    "$set": {
                        "warning_count": {
                            "$add": [{"$ifNull": ["$warning_count", 0]}, 1]
                        },
                        "warning_events": {
                            "$concatArrays": [
                                {"$ifNull": ["$warning_events", []]},
                                [event],
                            ]
                        },
                        "updated_at": now,
                    }
                },
                {
                    "$set": {
                        "status": {
                            "$cond": [
                                {"$gte": ["$warning_count", MAX_PROCTORING_WARNINGS]},
                                "terminated",
                                "$status",
                            ]
                        },
                        "end_reason": {
                            "$cond": [
                                {"$gte": ["$warning_count", MAX_PROCTORING_WARNINGS]},
                                "proctoring_violation",
                                "$end_reason",
                            ]
                        },
                        "completed_at": {
                            "$cond": [
                                {"$gte": ["$warning_count", MAX_PROCTORING_WARNINGS]},
                                now,
                                "$completed_at",
                            ]
                        },
                    }
                },
            ],
            return_document=ReturnDocument.AFTER,
        )
        if updated is not None:
            return {"session": self._serialize(updated), "duplicate": False}

        session = await collection.find_one({"session_id": session_id})
        if session is None:
            return {"session": None, "duplicate": False}
        duplicate = any(
            item.get("event_id") == event_id
            for item in session.get("warning_events", [])
        )
        return {"session": self._serialize(session), "duplicate": duplicate}

    async def append_answer(
        self,
        session_id: str,
        answer: dict[str, Any],
        next_question_index: int,
        completed: bool,
        expected_question_index: int,
    ) -> bool:
        """Atomically save a submitted answer and advance interview progress."""
        collection = self._get_collection()
        now = datetime.now(timezone.utc)
        update_fields: dict[str, Any] = {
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

    async def reserve_audio_transcription(
        self,
        session_id: str,
        job_id: str,
        expected_question_index: int,
    ) -> bool:
        """Reserve a question exactly once while allowing retries of failed jobs."""
        now = datetime.now(timezone.utc)
        job = {
            "job_id": job_id,
            "status": "processing",
            "question_number": expected_question_index + 1,
            "created_at": now,
            "completed_at": None,
            "error": None,
        }
        collection = self._get_collection()
        common_filter = {
            "session_id": session_id,
            "status": "in_progress",
            "answers.question_number": {"$ne": expected_question_index + 1},
            "transcription_jobs": {
                "$not": {
                    "$elemMatch": {
                        "question_number": expected_question_index + 1,
                        "status": "processing",
                    }
                }
            },
        }

        # Normal path: reserve the next question and advance the server-side cursor now.
        result = await collection.update_one(
            {**common_filter, "current_question_index": expected_question_index},
            {
                "$push": {"transcription_jobs": job},
                "$inc": {"current_question_index": 1},
                "$set": {"updated_at": now},
            },
        )
        if result.modified_count == 1:
            return True

        # Retry path: a failed or skipped earlier question can be resubmitted without
        # moving the already-advanced interview cursor backwards or forwards.
        result = await collection.update_one(
            {**common_filter, "current_question_index": {"$gt": expected_question_index}},
            {
                "$push": {"transcription_jobs": job},
                "$set": {"updated_at": now},
            },
        )
        return result.modified_count == 1

    async def get_audio_transcription_job(
        self, session_id: str, job_id: str
    ) -> dict[str, Any] | None:
        session = await self._get_collection().find_one(
            {"session_id": session_id, "transcription_jobs.job_id": job_id},
            {"_id": 0, "transcription_jobs": 1, "answers": 1, "status": 1},
        )
        if session is None:
            return None
        job = next(
            (item for item in session.get("transcription_jobs", []) if item.get("job_id") == job_id),
            None,
        )
        if job is None:
            return None
        result = {
            "job_id": job.get("job_id"),
            "status": job.get("status"),
            "question_number": job.get("question_number"),
            "error": job.get("error"),
            "completed": session.get("status") == "completed",
        }
        if job.get("status") == "completed":
            result["answer"] = next(
                (
                    answer for answer in session.get("answers", [])
                    if answer.get("question_number") == job.get("question_number")
                ),
                None,
            )
        return result

    async def complete_audio_transcription(
        self,
        session_id: str,
        job_id: str,
        answer: dict[str, Any],
        next_question_index: int,
        completed: bool,
        expected_question_index: int,
    ) -> bool:
        """Save a job's transcript independently of other question jobs."""
        now = datetime.now(timezone.utc)
        collection = self._get_collection()
        result = await collection.update_one(
            {
                "session_id": session_id,
                "transcription_jobs": {
                    "$elemMatch": {
                        "job_id": job_id,
                        "status": "processing",
                        "question_number": expected_question_index + 1,
                    }
                },
                "answers.question_number": {"$ne": expected_question_index + 1},
            },
            {
                "$push": {"answers": answer},
                "$set": {
                    "transcription_jobs.$.status": "completed",
                    "transcription_jobs.$.error": None,
                    "transcription_jobs.$.completed_at": now,
                    "updated_at": now,
                },
            },
        )
        if result.modified_count != 1:
            return False

        # Mark the interview complete only after every question has a saved transcript
        # and every reserved transcription job has finished.
        session = await collection.find_one(
            {"session_id": session_id},
            {"_id": 0, "questions": 1, "answers.question_number": 1, "transcription_jobs.status": 1, "current_question_index": 1},
        )
        if session:
            total_questions = len(session.get("questions", []))
            answered = {item.get("question_number") for item in session.get("answers", [])}
            jobs = session.get("transcription_jobs", [])
            all_jobs_finished = not any(item.get("status") == "processing" for item in jobs)
            if (
                total_questions > 0
                and session.get("current_question_index", 0) >= total_questions
                and len(answered) >= total_questions
                and all_jobs_finished
            ):
                await collection.update_one(
                    {"session_id": session_id, "status": "in_progress"},
                    {"$set": {"status": "completed", "completed_at": now, "updated_at": now}},
                )
        return True

    async def fail_audio_transcription(
        self, session_id: str, job_id: str, error: str
    ) -> bool:
        now = datetime.now(timezone.utc)
        result = await self._get_collection().update_one(
            {
                "session_id": session_id,
                "transcription_jobs": {"$elemMatch": {"job_id": job_id, "status": "processing"}},
            },
            {
                "$set": {
                    "transcription_jobs.$.status": "failed",
                    "transcription_jobs.$.error": error[:500],
                    "transcription_jobs.$.completed_at": now,
                    "updated_at": now,
                }
            },
        )
        return result.modified_count == 1

    async def set_answer_evaluation_status(
        self,
        session_id: str,
        question_number: int,
        status: str,
        error: str | None = None,
    ) -> bool:
        """Update the status of one already-persisted answer."""
        if status not in {"pending", "processing", "completed", "failed"}:
            raise ValueError("Invalid evaluation status.")

        fields: dict[str, Any] = {
            "answers.$.evaluation_status": status,
            "updated_at": datetime.now(timezone.utc),
        }
        if error:
            fields["answers.$.evaluation_error"] = error[:500]
        elif status != "failed":
            fields["answers.$.evaluation_error"] = None

        result = await self._get_collection().update_one(
            {
                "session_id": session_id,
                "answers.question_number": question_number,
            },
            {"$set": fields},
        )
        return result.modified_count == 1

    async def save_answer_evaluation(
        self,
        session_id: str,
        question_number: int,
        evaluation: dict[str, Any] | None,
        status: str,
        error: str | None = None,
    ) -> bool:
        """Persist the Gemini result for a previously saved answer."""
        if status not in {"completed", "failed"}:
            raise ValueError("Final evaluation status must be completed or failed.")

        now = datetime.now(timezone.utc)
        fields: dict[str, Any] = {
            "answers.$.evaluation": evaluation,
            "answers.$.evaluation_status": status,
            "answers.$.evaluated_at": now,
            "answers.$.evaluation_error": error[:500] if error else None,
            "updated_at": now,
        }
        result = await self._get_collection().update_one(
            {
                "session_id": session_id,
                "answers.question_number": question_number,
            },
            {"$set": fields},
        )
        return result.modified_count == 1

    async def update_performance_metrics(
        self,
        session_id: str,
        camera_metrics: dict[str, Any] | None = None,
        voice_metrics: dict[str, Any] | None = None,
    ) -> bool:
        """Save camera and/or voice metrics without overwriting the other group."""
        if camera_metrics is None and voice_metrics is None:
            return False

        fields: dict[str, Any] = {"updated_at": datetime.now(timezone.utc)}
        if camera_metrics is not None:
            fields["performance_metrics.camera"] = camera_metrics
        if voice_metrics is not None:
            fields["performance_metrics.voice"] = voice_metrics

        result = await self._get_collection().update_one(
            {"session_id": session_id},
            {"$set": fields},
        )
        return result.matched_count == 1

    async def end_early_session(
        self,
        session_id: str,
        end_reason: str = "ended_early",
    ) -> bool:
        collection = self._get_collection()
        now = datetime.now(timezone.utc)
        result = await collection.update_one(
            {"session_id": session_id, "status": "in_progress"},
            {"$set": {
                "status": "incomplete",
                "end_reason": end_reason,
                "completed_at": now,
                "updated_at": now,
            }},
        )
        return result.modified_count == 1

    async def list_sessions(self, limit: int = 20) -> list[dict[str, Any]]:
        if limit < 1 or limit > 100:
            raise ValueError("limit must be between 1 and 100.")
        cursor = self._get_collection().find({}).sort("updated_at", -1).limit(limit)
        documents = await cursor.to_list(length=limit)
        return [self._serialize(document) for document in documents]

    async def list_sessions_by_user(
        self,
        user_id: str,
        limit: int = 20,
    ) -> list[dict[str, Any]]:
        if limit < 1 or limit > 100:
            raise ValueError("limit must be between 1 and 100.")
        cursor = (
            self._get_collection()
            .find({"user_id": user_id})
            .sort("updated_at", -1)
            .limit(limit)
        )
        documents = await cursor.to_list(length=limit)
        return [self._serialize(document) for document in documents]

    async def ensure_indexes(self) -> None:
        collection = self._get_collection()
        await collection.create_index("session_id", unique=True)
        await collection.create_index([("updated_at", -1)])
        await collection.create_index([("user_id", 1), ("updated_at", -1)])


interview_repository = InterviewRepository()
