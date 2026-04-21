from fastapi import APIRouter, Header, HTTPException
from bson import ObjectId
from typing import Literal
from database.connection import (
    users_collection,
    feedback_collection,
    progress_collection,
)
from services.progress import build_progress_payload
from services.recommendation import engine
from datetime import datetime, timedelta
from pydantic import BaseModel, Field

router = APIRouter(tags=["learning"])


class FeedbackPayload(BaseModel):
    user_id: str
    course_id: str
    rating: int = Field(..., ge=1, le=5)
    comment: str | None = None


class ProgressUpdatePayload(BaseModel):
    user_id: str
    course_id: str
    status: Literal["not_started", "in_progress", "completed"]
    subject: str | None = None
    title: str | None = None
    minutes: int | None = Field(default=None, ge=0)
    performance_score: float | None = Field(default=None, ge=0, le=1)


def _get_user(user_id: str, authorization: str | None):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing token")
    token = authorization.split(" ", 1)[1]
    try:
        oid = ObjectId(user_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid user id")
    query = {"_id": oid, "token": token}
    user = users_collection.find_one(query)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.get("/progress/{user_id}")
def get_progress(user_id: str, authorization: str = Header(...)):
    user = _get_user(user_id, authorization)
    records = list(progress_collection.find({"user_id": user["_id"]}))
    return build_progress_payload(user, records)


@router.get("/recommendations/{user_id}")
def get_recommendations(
    user_id: str,
    limit: int = 6,
    page: int = 1,
    authorization: str = Header(...),
):
    user = _get_user(user_id, authorization)
    interests = user.get("interests", [])
    skill_level = user.get("skill_level", "beginner")
    skills = user.get("skills", [])
    return engine.recommend(
        user["_id"],
        interests,
        skills=skills,
        skill_level=skill_level,
        limit=limit,
        page=page,
        course_details=user.get("course_details"),
        branch=user.get("branch"),
        academic_year=user.get("academic_year"),
    )


@router.get("/dashboard/{user_id}")
def get_dashboard(user_id: str, limit: int = 6, authorization: str = Header(...)):
    user = _get_user(user_id, authorization)
    records = list(progress_collection.find({"user_id": user["_id"]}))
    payload = build_progress_payload(user, records)
    recommendation_bundle = engine.recommend(
        user["_id"],
        user.get("interests", []),
        skills=user.get("skills", []),
        skill_level=user.get("skill_level", "beginner"),
        limit=limit,
        page=1,
        course_details=user.get("course_details"),
        branch=user.get("branch"),
        academic_year=user.get("academic_year"),
    )
    payload["recommendations"] = recommendation_bundle.get("items", [])
    payload["recommendations_page"] = recommendation_bundle.get("page", 1)
    payload["recommendations_has_more"] = recommendation_bundle.get("has_more", False)
    return payload


@router.post("/feedback")
def submit_feedback(payload: FeedbackPayload, authorization: str = Header(...)):
    user = _get_user(payload.user_id, authorization)
    now = datetime.utcnow() + timedelta(hours=5, minutes=30)
    document = {
        "user_id": user["_id"],
        "course_id": payload.course_id,
        "rating": payload.rating,
        "comment": payload.comment,
    }
    feedback_collection.update_one(
        {"user_id": user["_id"], "course_id": payload.course_id},
        {"$set": {**document, "created_at": now}},
        upsert=True,
    )
    return {
        "message": "Feedback recorded",
        "feedback": {
            "user_id": str(document["user_id"]),
            "course_id": document["course_id"],
            "rating": document["rating"],
            "comment": document["comment"],
            "created_at": now.isoformat(),
        },
    }


@router.get("/feedback/{user_id}")
def list_feedback(user_id: str, authorization: str = Header(...)):
    user = _get_user(user_id, authorization)
    cursor = feedback_collection.find({"user_id": user["_id"]}).sort("created_at", -1)
    feedback = []
    for item in cursor:
        feedback.append(
            {
                "course_id": item.get("course_id"),
                "rating": item.get("rating"),
                "comment": item.get("comment"),
                "created_at": item.get("created_at").isoformat() if item.get("created_at") else None,
            }
        )
    return feedback


@router.post("/progress/update")
def update_progress(payload: ProgressUpdatePayload, authorization: str = Header(...)):
    user = _get_user(payload.user_id, authorization)
    now = datetime.utcnow() + timedelta(hours=5, minutes=30)
    base_minutes = int(payload.minutes) if payload.minutes is not None else 0
    performance = (
        float(payload.performance_score)
        if payload.performance_score is not None
        else None
    )
    data = {
        "user_id": user["_id"],
        "course_id": payload.course_id,
        "status": payload.status,
        "subject": payload.subject,
        "title": payload.title,
        "minutes": base_minutes,
        "performance_score": performance,
        "updated_at": now,
    }
    progress_collection.update_one(
        {"user_id": user["_id"], "course_id": payload.course_id},
        {"$set": data},
        upsert=True,
    )
    return {
        "message": "Progress updated",
        "progress": {
            **{k: v for k, v in data.items() if k not in {"user_id", "updated_at"}},
            "user_id": str(user["_id"]),
            "updated_at": now.isoformat(),
        },
    }
