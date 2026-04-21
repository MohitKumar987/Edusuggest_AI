import re
from datetime import datetime, timedelta

from fastapi import APIRouter, Header, HTTPException, Query

from database.connection import feedback_collection, progress_collection, users_collection
from services.admin_auth import is_admin_token

router = APIRouter(prefix="/admin", tags=["admin"])


def _require_admin(authorization: str | None):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing token")
    token = authorization.split(" ", 1)[1]
    if not is_admin_token(token):
        raise HTTPException(status_code=403, detail="Admin access required")
    return True


def _to_iso(value):
    if isinstance(value, datetime):
        return value.isoformat()
    return None


def _resolve_joined_cutoff(joined_within: str) -> datetime | None:
    now = datetime.utcnow()
    if joined_within == "week":
        return now - timedelta(days=7)
    if joined_within == "month":
        return now - timedelta(days=30)
    return None


@router.get("/users")
def list_users(
    limit: int = Query(default=200, ge=1, le=1000),
    name: str | None = Query(default=None),
    joined_within: str = Query(default="all", pattern="^(all|week|month)$"),
    authorization: str = Header(...),
):
    _require_admin(authorization)

    normalized_name = (name or "").strip()
    joined_cutoff = _resolve_joined_cutoff(joined_within)
    query: dict = {}

    if normalized_name:
        query["name"] = {"$regex": re.escape(normalized_name), "$options": "i"}
    if joined_cutoff:
        query["created_at"] = {"$gte": joined_cutoff}

    user_projection = {
        "_id": 1,
        "name": 1,
        "email": 1,
        "role": 1,
        "skill_level": 1,
        "interests": 1,
        "skills": 1,
        "course_details": 1,
        "branch": 1,
        "academic_year": 1,
        "created_at": 1,
        "updated_at": 1,
    }

    user_docs = list(users_collection.find(query, user_projection).sort("created_at", -1).limit(limit))
    user_ids = [doc["_id"] for doc in user_docs]
    progress_by_user: dict[str, list[dict]] = {}
    feedback_by_user: dict[str, list[dict]] = {}

    if user_ids:
        progress_cursor = progress_collection.find(
            {"user_id": {"$in": user_ids}},
            {
                "_id": 0,
                "user_id": 1,
                "course_id": 1,
                "title": 1,
                "subject": 1,
                "status": 1,
                "minutes": 1,
                "updated_at": 1,
            },
        ).sort("updated_at", -1)

        for item in progress_cursor:
            user_key = str(item.get("user_id"))
            progress_by_user.setdefault(user_key, []).append(
                {
                    "course_id": item.get("course_id"),
                    "title": item.get("title"),
                    "subject": item.get("subject"),
                    "status": item.get("status"),
                    "minutes": item.get("minutes", 0),
                    "updated_at": _to_iso(item.get("updated_at")),
                }
            )

        feedback_cursor = feedback_collection.find(
            {"user_id": {"$in": user_ids}},
            {
                "_id": 0,
                "user_id": 1,
                "course_id": 1,
                "rating": 1,
                "comment": 1,
                "created_at": 1,
            },
        ).sort("created_at", -1)

        for item in feedback_cursor:
            user_key = str(item.get("user_id"))
            feedback_by_user.setdefault(user_key, []).append(
                {
                    "course_id": item.get("course_id"),
                    "rating": item.get("rating"),
                    "comment": item.get("comment"),
                    "created_at": _to_iso(item.get("created_at")),
                }
            )

    safe_users = []
    for doc in user_docs:
        user_key = str(doc["_id"])
        safe_users.append(
            {
                "id": user_key,
                "name": doc.get("name", ""),
                "email": doc.get("email", ""),
                "role": doc.get("role", "student"),
                "skill_level": doc.get("skill_level", "beginner"),
                "interests": doc.get("interests", []),
                "skills": doc.get("skills", []),
                "course_details": doc.get("course_details"),
                "branch": doc.get("branch"),
                "academic_year": doc.get("academic_year"),
                "created_at": _to_iso(doc.get("created_at")),
                "updated_at": _to_iso(doc.get("updated_at")),
                "watched_courses": progress_by_user.get(user_key, []),
                "feedback": feedback_by_user.get(user_key, []),
            }
        )

    now = datetime.utcnow()
    return {
        "total_users": len(safe_users),
        "total_platform_users": users_collection.count_documents({}),
        "users_last_week": users_collection.count_documents({"created_at": {"$gte": now - timedelta(days=7)}}),
        "users_last_month": users_collection.count_documents({"created_at": {"$gte": now - timedelta(days=30)}}),
        "applied_filters": {
            "name": normalized_name,
            "joined_within": joined_within,
        },
        "users": safe_users,
    }
