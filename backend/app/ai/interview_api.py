
import asyncio
import logging
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, UploadFile, File, Form
from pydantic import BaseModel, Field

from app.ai.answer_evaluator import evaluate_answer
from app.ai.whisper_service import generate_report
from app.ai.question_generator import generate_interview_questions
import os
import tempfile
from app.ai.report_service import generate_interview_report
from app.ai.interview_repository import interview_repository
from app.ai.scoring_service import score_interview
from app.auth import get_current_user

logger = logging.getLogger("nexhire.interview_api")
router = APIRouter(prefix="/api/interview", tags=["Interview"])


class StartInterviewRequest(BaseModel):
    role: str = Field(min_length=1, max_length=100)
    experience: str = Field(min_length=1, max_length=50)
    interviewType: str = Field(pattern="^(Technical|HR|Mixed)$")
    difficulty: str = Field(pattern="^(Easy|Medium|Hard)$")
    questionCount: int = Field(ge=5, le=20)
    skills: list[str] = Field(default_factory=list, max_length=30)


class SubmitAnswerRequest(BaseModel):
    question_number: int = Field(ge=1)
    transcript: str = Field(min_length=1, max_length=20000)


class PerformanceMetricsRequest(BaseModel):
    camera_metrics: dict | None = None
    voice_metrics: dict | None = None


class ProctoringViolationRequest(BaseModel):
    event_id: str = Field(min_length=1, max_length=160)
    event_type: str = Field(min_length=1, max_length=80)
    details: str = Field(default="", max_length=300)


@router.post("/start")
async def start_interview(
    request: StartInterviewRequest,
    user: dict = Depends(get_current_user),
):
    try:
        questions = generate_interview_questions(
            role=request.role.strip(),
            experience=request.experience.strip(),
            interview_type=request.interviewType,
            difficulty=request.difficulty,
            question_count=request.questionCount,
            skills=request.skills,
        )

        if not questions:
            raise HTTPException(
                status_code=502,
                detail="Question generator returned no questions.",
            )

        session_id = str(uuid4())

        session = await interview_repository.create_session(
            session_id=session_id,
            role=request.role.strip(),
            difficulty=request.difficulty,
            interview_type=request.interviewType,
            questions=questions,
            user_id=user["id"],
        )

        return {
            "success": True,
            "session_id": session_id,
            "questions": questions,
            "total_questions": len(questions),
            "session": session,
        }

    except HTTPException:
        raise
    except Exception:
        logger.exception("Could not start interview")
        raise HTTPException(
            status_code=502,
            detail="Could not start interview. Check backend logs.",
        )


@router.post("/{session_id}/metrics")
async def save_interview_metrics(
    session_id: str,
    request: PerformanceMetricsRequest,
):
    """Persist measured camera and/or voice metrics for an interview."""
    if (
        request.camera_metrics is None
        and request.voice_metrics is None
    ):
        raise HTTPException(
            status_code=400,
            detail="Provide camera_metrics, voice_metrics, or both.",
        )

    session = await interview_repository.get_session(session_id)

    if session is None:
        raise HTTPException(
            status_code=404,
            detail="Interview session not found.",
        )

    try:
        saved = await interview_repository.update_performance_metrics(
            session_id=session_id,
            camera_metrics=request.camera_metrics,
            voice_metrics=request.voice_metrics,
        )

        if not saved:
            raise HTTPException(
                status_code=409,
                detail="Performance metrics could not be saved.",
            )

        return {
            "success": True,
            "message": "Performance metrics saved.",
        }

    except HTTPException:
        raise
    except Exception:
        logger.exception("Could not save interview performance metrics")
        raise HTTPException(
            status_code=500,
            detail="Could not save performance metrics.",
        )


@router.post("/{session_id}/violation")
async def record_interview_violation(
    session_id: str,
    request: ProctoringViolationRequest,
):
    """Persist one proctoring warning and terminate after three distinct warnings."""
    try:
        result = await interview_repository.record_proctoring_violation(
            session_id=session_id,
            event_id=request.event_id,
            event_type=request.event_type,
            details=request.details,
        )
    except Exception:
        logger.exception("Could not persist proctoring violation")
        raise HTTPException(status_code=500, detail="Could not save proctoring warning.")

    session = result.get("session")
    if session is None:
        raise HTTPException(status_code=404, detail="Interview session not found.")

    return {
        "success": True,
        "duplicate": result.get("duplicate", False),
        "warning_count": session.get("warning_count", 0),
        "max_warnings": 3,
        "terminated": session.get("status") == "terminated",
        "status": session.get("status"),
    }


async def evaluate_answer_in_background(
    session_id: str,
    question_number: int,
    question: str,
    transcript: str,
    role: str,
    difficulty: str,
    interview_type: str,
):
    """Run Gemini off the event loop and persist the result for this answer."""
    try:
        await interview_repository.set_answer_evaluation_status(
            session_id=session_id,
            question_number=question_number,
            status="processing",
        )
        evaluation = await asyncio.to_thread(
            evaluate_answer,
            question=question,
            transcript=transcript,
            role=role,
            difficulty=difficulty,
            interview_type=interview_type,
        )
        saved = await interview_repository.save_answer_evaluation(
            session_id=session_id,
            question_number=question_number,
            evaluation=evaluation,
            status="completed",
        )
        if not saved:
            logger.error(
                "Evaluation completed but answer %s for session %s was not updated",
                question_number,
                session_id,
            )
    except Exception as exc:
        logger.exception(
            "Background answer evaluation failed for session %s question %s",
            session_id,
            question_number,
        )
        try:
            await interview_repository.save_answer_evaluation(
                session_id=session_id,
                question_number=question_number,
                evaluation=None,
                status="failed",
                error="AI evaluation failed. The submitted transcript was saved.",
            )
        except Exception:
            logger.exception(
                "Could not persist evaluation failure for session %s question %s",
                session_id,
                question_number,
            )


@router.post("/{session_id}/answer")
async def submit_interview_answer(
    session_id: str,
    request: SubmitAnswerRequest,
    background_tasks: BackgroundTasks,
):
    """Persist the transcript immediately and evaluate it after the response."""
    session = await interview_repository.get_session(session_id)

    if session is None:
        raise HTTPException(status_code=404, detail="Interview session not found.")
    if session.get("status") != "in_progress":
        raise HTTPException(status_code=409, detail="Interview is not in progress.")

    expected_index = session.get("current_question_index", 0)
    if request.question_number != expected_index + 1:
        raise HTTPException(
            status_code=409,
            detail=f"Expected answer for question {expected_index + 1}.",
        )

    questions = session.get("questions", [])
    if expected_index >= len(questions):
        raise HTTPException(status_code=409, detail="No questions remain.")

    transcript = request.transcript.strip()
    if not transcript:
        raise HTTPException(status_code=422, detail="Transcript cannot be empty.")

    question = questions[expected_index]
    answer = {
        "question_number": expected_index + 1,
        "question": question,
        "transcript": transcript,
        "evaluation": None,
        "evaluation_status": "pending",
        "evaluation_error": None,
        "submitted_at": datetime.now(timezone.utc),
        "evaluated_at": None,
    }

    next_index = expected_index + 1
    completed = next_index >= len(questions)
    saved = await interview_repository.append_answer(
        session_id=session_id,
        answer=answer,
        next_question_index=next_index,
        completed=completed,
        expected_question_index=expected_index,
    )
    if not saved:
        raise HTTPException(
            status_code=409,
            detail=(
                "Interview progress changed. Refresh the session before retrying. "
                "The answer was not added twice."
            ),
        )

    # FastAPI sends the response before running this task. asyncio.to_thread keeps
    # the synchronous Gemini SDK call from blocking camera/vision API requests.
    background_tasks.add_task(
        evaluate_answer_in_background,
        session_id,
        expected_index + 1,
        question,
        transcript,
        session.get("role", "Software Developer"),
        session.get("difficulty", "Medium"),
        session.get("interview_type", "Technical"),
    )

    return {
        "success": True,
        "answer": {
            **answer,
            "submitted_at": answer["submitted_at"].isoformat(),
            "evaluated_at": None,
        },
        "evaluation_status": "pending",
        "next_question_number": next_index + 1 if not completed else None,
        "completed": completed,
    }

async def process_audio_transcription_in_background(
    session_id: str,
    job_id: str,
    tmp_path: str,
    expected_index: int,
    question: str,
    role: str,
    difficulty: str,
    interview_type: str,
    total_questions: int,
):
    """Run Whisper after acknowledging the upload, then persist and evaluate the answer."""
    try:
        report = await asyncio.to_thread(generate_report, tmp_path)
        transcript = (report.get("transcript") or "").strip()
        if not transcript:
            raise ValueError("Transcription resulted in empty transcript.")

        answer = {
            "question_number": expected_index + 1,
            "question": question,
            "transcript": transcript,
            "evaluation": None,
            "evaluation_status": "pending",
            "evaluation_error": None,
            "submitted_at": datetime.now(timezone.utc),
            "evaluated_at": None,
            "voice_metrics": {
                "duration": report.get("duration"),
                "word_count": report.get("word_count"),
                "wpm": report.get("wpm"),
                "filler_words": report.get("filler_words"),
                "pause_count": report.get("pause_count"),
                "total_pause_duration": report.get("total_pause_duration"),
                "average_pause": report.get("average_pause"),
                "transcription_model": report.get("transcription_model"),
            },
        }
        next_index = expected_index + 1
        completed = next_index >= total_questions
        saved = await interview_repository.complete_audio_transcription(
            session_id=session_id,
            job_id=job_id,
            answer=answer,
            next_question_index=next_index,
            completed=completed,
            expected_question_index=expected_index,
        )
        if not saved:
            raise RuntimeError("The interview session changed before this answer could be saved.")

        await evaluate_answer_in_background(
            session_id,
            expected_index + 1,
            question,
            transcript,
            role,
            difficulty,
            interview_type,
        )
    except Exception as exc:
        logger.exception(
            "Background audio transcription failed for session %s job %s",
            session_id,
            job_id,
        )
        try:
            await interview_repository.fail_audio_transcription(
                session_id, job_id, str(exc) or "Audio transcription failed."
            )
        except Exception:
            logger.exception("Could not persist transcription failure for job %s", job_id)
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


@router.post("/{session_id}/answer/audio", status_code=202)
async def submit_interview_answer_audio(
    session_id: str,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    question_number: int = Form(..., ge=1),
):
    """Accept an audio upload and return a job ID before Whisper transcription."""
    session = await interview_repository.get_session(session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Interview session not found.")
    if session.get("status") != "in_progress":
        raise HTTPException(status_code=409, detail="Interview is not in progress.")

    expected_index = question_number - 1
    current_index = session.get("current_question_index", 0)
    questions = session.get("questions", [])
    if expected_index >= len(questions):
        raise HTTPException(status_code=422, detail="Invalid question number.")
    if expected_index > current_index:
        raise HTTPException(status_code=409, detail="Submit the interview questions in order.")

    content = await file.read()
    if not content:
        raise HTTPException(status_code=422, detail="The uploaded audio recording is empty.")
    try:
        media_type = (file.content_type or "").lower().split(";")[0].strip()
        suffix_by_type = {
            "audio/webm": ".webm",
            "video/webm": ".webm",
            "audio/ogg": ".ogg",
            "application/ogg": ".ogg",
            "audio/mp4": ".mp4",
            "video/mp4": ".mp4",
            "audio/wav": ".wav",
            "audio/x-wav": ".wav",
            "audio/wave": ".wav",
        }
        suffix = suffix_by_type.get(media_type, ".webm")
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp_path = tmp.name
            tmp.write(content)
    except Exception:
        logger.exception("Failed to write uploaded audio file")
        raise HTTPException(status_code=500, detail="Could not process uploaded audio.")

    job_id = str(uuid4())
    reserved = False
    try:
        reserved = await interview_repository.reserve_audio_transcription(
            session_id=session_id,
            job_id=job_id,
            expected_question_index=expected_index,
        )
        if not reserved:
            raise HTTPException(
                status_code=409,
                detail="An answer is already being processed or interview progress changed. Please wait and retry.",
            )
    except Exception:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)
        raise

    background_tasks.add_task(
        process_audio_transcription_in_background,
        session_id,
        job_id,
        tmp_path,
        expected_index,
        questions[expected_index],
        session.get("role", "Software Developer"),
        session.get("difficulty", "Medium"),
        session.get("interview_type", "Technical"),
        len(questions),
    )

    return {
        "success": True,
        "job_id": job_id,
        "status": "processing",
        "question_number": expected_index + 1,
    }


@router.get("/{session_id}/transcription/{job_id}")
async def get_audio_transcription_status(session_id: str, job_id: str):
    """Return the persisted status and answer for an audio transcription job."""
    job = await interview_repository.get_audio_transcription_job(session_id, job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Transcription job not found.")

    answer = job.get("answer")
    if answer and isinstance(answer.get("submitted_at"), datetime):
        answer["submitted_at"] = answer["submitted_at"].isoformat()
    if answer and isinstance(answer.get("evaluated_at"), datetime):
        answer["evaluated_at"] = answer["evaluated_at"].isoformat()
    return {"success": True, **job}


@router.get("/{session_id}/evaluations")
async def get_answer_evaluation_status(session_id: str):
    """Return persisted evaluation states so the frontend can update/poll safely."""
    session = await interview_repository.get_session(session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Interview session not found.")

    answers = session.get("answers", [])
    pending_count = sum(
        1 for answer in answers
        if answer.get("evaluation_status", "completed") in {"pending", "processing"}
    )
    failed_count = sum(
        1 for answer in answers if answer.get("evaluation_status") == "failed"
    )
    return {
        "success": True,
        "session_status": session.get("status"),
        "pending_count": pending_count,
        "failed_count": failed_count,
        "answers": [
            {
                "question_number": answer.get("question_number"),
                "evaluation_status": answer.get("evaluation_status", "completed"),
                "evaluation": answer.get("evaluation"),
                "evaluation_error": answer.get("evaluation_error"),
            }
            for answer in answers
        ],
    }


@router.post("/{session_id}/end-early")
async def end_interview_early(session_id: str):
    """End an interview early and return its partial report."""
    session = await interview_repository.get_session(session_id)

    if session is None:
        raise HTTPException(
            status_code=404,
            detail="Interview session not found.",
        )

    if session.get("status") not in ("in_progress", "incomplete"):
        raise HTTPException(
            status_code=409,
            detail="Interview is not in progress.",
        )

    if session.get("status") == "in_progress":
        marked = await interview_repository.end_early_session(
            session_id=session_id,
            end_reason="ended_early",
        )

        if not marked:
            raise HTTPException(
                status_code=409,
                detail="Session state changed. Refresh and retry.",
            )

        session = await interview_repository.get_session(session_id)

    pending_answers = [
        answer.get("question_number")
        for answer in session.get("answers", [])
        if answer.get("evaluation_status", "completed") in {"pending", "processing"}
    ]
    if pending_answers:
        raise HTTPException(
            status_code=409,
            detail={
                "message": "Some submitted answers are still being evaluated.",
                "pending_questions": pending_answers,
            },
        )

    try:
        report = generate_interview_report(session)
        return {"success": True, "report": report}
    except Exception:
        logger.exception("Early-end report generation failed")
        raise HTTPException(
            status_code=500,
            detail="Could not generate the partial report.",
        )


@router.get("/{session_id}/report")
async def get_interview_report(session_id: str):
    session = await interview_repository.get_session(session_id)

    if session is None:
        raise HTTPException(
            status_code=404,
            detail="Interview session not found.",
        )

    if session.get("status") not in ("completed", "incomplete", "terminated"):
        raise HTTPException(
            status_code=409,
            detail="The interview report is available after completion.",
        )

    pending_answers = [
        answer.get("question_number")
        for answer in session.get("answers", [])
        if answer.get("evaluation_status", "completed") in {"pending", "processing"}
    ]
    if pending_answers:
        raise HTTPException(
            status_code=409,
            detail={
                "message": "Answer evaluations are still in progress.",
                "pending_questions": pending_answers,
            },
        )

    try:
        report = generate_interview_report(session)
        return {"success": True, "report": report}
    except Exception:
        logger.exception("Report generation failed")
        raise HTTPException(
            status_code=500,
            detail="Could not generate the interview report.",
        )


@router.get("/history")
async def get_interview_history(
    limit: int = 10,
    user: dict = Depends(get_current_user),
):
    """Return the authenticated user's interview sessions, newest first."""
    if limit < 1 or limit > 50:
        limit = 10

    try:
        sessions = await interview_repository.list_sessions_by_user(
            user_id=user["id"],
            limit=limit,
        )
    except Exception:
        logger.exception("Could not fetch interview history")
        raise HTTPException(
            status_code=500,
            detail="Could not fetch interview history.",
        )

    history = []

    for session in sessions:
        answers = session.get("answers", [])
        scoring = score_interview(answers) if answers else None

        overall_score = (
            scoring["overall_score"]
            if scoring and scoring.get("evaluated_answers", 0) > 0
            else None
        )

        history.append({
            "session_id": session.get("session_id"),
            "role": session.get("role", "Unknown"),
            "interview_type": session.get("interview_type", "Unknown"),
            "difficulty": session.get("difficulty", "Unknown"),
            "status": session.get("status", "unknown"),
            "end_reason": session.get("end_reason"),
            "total_questions": len(session.get("questions", [])),
            "answered_questions": len(answers),
            "overall_score": overall_score,
            "created_at": session.get("created_at"),
            "completed_at": session.get("completed_at"),
            "updated_at": session.get("updated_at"),
        })

    return {
        "success": True,
        "history": history,
        "total": len(history),
    }
