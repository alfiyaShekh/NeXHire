import logging
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field

from app.ai.answer_evaluator import evaluate_answer
from app.ai.question_generator import generate_interview_questions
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


@router.post("/{session_id}/answer")
async def submit_interview_answer(
    session_id: str,
    request: SubmitAnswerRequest,
):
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

    question = questions[expected_index]

    try:
        evaluation = evaluate_answer(
            question=question,
            transcript=request.transcript,
            role=session.get("role", "Software Developer"),
            difficulty=session.get("difficulty", "Medium"),
            interview_type=session.get("interview_type", "Technical"),
        )
    except Exception:
        logger.exception("Answer evaluation failed")
        raise HTTPException(
            status_code=502,
            detail="Could not evaluate answer. Please retry.",
        )

    answer = {
        "question_number": expected_index + 1,
        "question": question,
        "transcript": request.transcript.strip(),
        "evaluation": evaluation,
        "submitted_at": datetime.now(timezone.utc),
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
            detail="Interview progress changed. Refresh the session before retrying.",
        )

    return {
        "success": True,
        "answer": {
            **answer,
            "submitted_at": answer["submitted_at"].isoformat(),
        },
        "next_question_number": next_index + 1 if not completed else None,
        "completed": completed,
    }


@router.post("/{session_id}/end-early")
async def end_interview_early(session_id: str):
    """Candidate-initiated early end: finalise as 'incomplete' and return a partial report."""
    session = await interview_repository.get_session(session_id)

    if session is None:
        raise HTTPException(status_code=404, detail="Interview session not found.")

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
        # Re-fetch so we get the updated status and completed_at
        session = await interview_repository.get_session(session_id)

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
        raise HTTPException(status_code=404, detail="Interview session not found.")

    if session.get("status") not in ("completed", "incomplete"):
        raise HTTPException(
            status_code=409,
            detail="The interview report is available after completion.",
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
    for s in sessions:
        answers = s.get("answers", [])
        scoring = score_interview(answers) if answers else None
        overall_score = (
            scoring["overall_score"] if scoring and scoring.get("evaluated_answers", 0) > 0
            else None
        )
        history.append({
            "session_id": s.get("session_id"),
            "role": s.get("role", "Unknown"),
            "interview_type": s.get("interview_type", "Unknown"),
            "difficulty": s.get("difficulty", "Unknown"),
            "status": s.get("status", "unknown"),
            "end_reason": s.get("end_reason"),
            "total_questions": len(s.get("questions", [])),
            "answered_questions": len(answers),
            "overall_score": overall_score,
            "created_at": s.get("created_at"),
            "completed_at": s.get("completed_at"),
            "updated_at": s.get("updated_at"),
        })

    return {"success": True, "history": history, "total": len(history)}
