from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timedelta
from typing import Iterable


def _minutes_from_record(record: dict) -> int:
    minutes = record.get("minutes")
    if isinstance(minutes, (int, float)) and minutes > 0:
        return int(minutes)
    status = record.get("status")
    if status == "completed":
        return 60
    if status == "in_progress":
        return 35
    return 0


def _subject_from_record(record: dict) -> str | None:
    subject = record.get("subject")
    if subject:
        return subject.title()
    title = record.get("title")
    if title:
        head = title.split("|")[0].split("-")[0].strip()
        return head.title()
    return None


def _build_series(daily: dict[datetime.date, dict[str, int]], days: int = 10):
    recorded_days = [
        day
        for day, metrics in daily.items()
        if metrics.get("minutes", 0) > 0 or metrics.get("completed", 0) > 0
    ]
    if not recorded_days:
        today = datetime.utcnow().date()
        return [
            {
                "date": (today - timedelta(days=offset)).strftime("%b %d"),
                "completed": 0,
                "minutes": 0,
            }
            for offset in range(days - 1, -1, -1)
        ]

    recent_days = sorted(recorded_days)[-days:]
    return [
        {
            "date": day.strftime("%b %d"),
            "completed": daily[day].get("completed", 0),
            "minutes": daily[day].get("minutes", 0),
        }
        for day in recent_days
    ]


def _coerce_datetime(value):
    if isinstance(value, datetime):
        return value
    if isinstance(value, str):
        try:
            cleaned = value.replace("Z", "+00:00")
            return datetime.fromisoformat(cleaned)
        except ValueError:
            return None
    return None


def _compute_streak(daily: dict[datetime.date, dict[str, int]]) -> int:
    today = datetime.utcnow().date()
    streak = 0
    for offset in range(0, 30):
        day = today - timedelta(days=offset)
        metrics = daily.get(day)
        if metrics and (metrics.get("completed") or metrics.get("minutes")):
            streak += 1
        else:
            break
    return streak


def build_progress_payload(user: dict, records: Iterable[dict]):
    records = list(records or [])
    daily = defaultdict(lambda: {"completed": 0, "minutes": 0})
    subjects = defaultdict(int)
    completed_courses = set()
    for record in records:
        status = record.get("status") or "not_started"
        when = _coerce_datetime(record.get("updated_at"))
        minutes = _minutes_from_record(record)

        if when:
            entry = daily[when.date()]
            entry["minutes"] += minutes
            if status == "completed":
                entry["completed"] += 1
                completed_courses.add(record.get("course_id"))
        subject = _subject_from_record(record)
        if subject:
            subjects[subject] += minutes
        if status == "completed":
            completed_courses.add(record.get("course_id"))

    total_courses = len({rec.get("course_id") for rec in records if rec.get("course_id")})
    completion_rate = (len(completed_courses) / total_courses) if total_courses else 0.0
    series = _build_series(daily)
    today = datetime.utcnow().date()
    minutes_this_week = 0
    for offset in range(7):
        day = today - timedelta(days=offset)
        metrics = daily.get(day)
        if metrics:
            minutes_this_week += metrics.get("minutes", 0)
    streak_days = _compute_streak(daily)

    focus_areas = []
    total_subject_minutes = sum(subjects.values())
    if total_subject_minutes:
        for name, minutes in sorted(subjects.items(), key=lambda item: item[1], reverse=True):
            focus_areas.append(
                {
                    "name": name,
                    "weight": round(minutes / total_subject_minutes, 2),
                }
            )

    next_actions = []
    for record in sorted(
        records,
        key=lambda item: item.get("updated_at") or datetime.min,
        reverse=True,
    ):
        status = record.get("status") or "not_started"
        title = record.get("title") or "this course"
        if status == "in_progress":
            next_actions.append(f"Complete {title}")
        elif status == "not_started":
            next_actions.append(f"Begin {title}")
        if len(next_actions) >= 3:
            break

    skill_alignment = []
    skills = user.get("skills") or []
    base_confidence = completion_rate * 60 + minutes_this_week * 0.3
    if skills:
        for skill in skills:
            confidence = min(95, round(50 + base_confidence / max(len(skills), 1)))
            skill_alignment.append({"skill": skill.title(), "confidence": confidence})
    elif focus_areas:
        for item in focus_areas[:3]:
            confidence = min(90, round(45 + completion_rate * 40))
            skill_alignment.append({"skill": item["name"], "confidence": confidence})

    return {
        "completion_rate": round(completion_rate, 2),
        "streak_days": streak_days,
        "series": series,
        "lessons_completed": len(completed_courses),
        "minutes_this_week": minutes_this_week,
        "focus_areas": focus_areas[:5],
        "skill_alignment": skill_alignment,
        "next_actions": next_actions[:3],
        "profile": {
            "name": user.get("name", ""),
            "email": user.get("email", ""),
            "skill_level": user.get("skill_level", "beginner"),
            "skills": user.get("skills", []),
            "interests": user.get("interests", []),
            "course_details": user.get("course_details"),
            "branch": user.get("branch"),
            "academic_year": user.get("academic_year"),
        },
    }
