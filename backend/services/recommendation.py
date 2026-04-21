# services/recommendation.py

from __future__ import annotations
from typing import Iterable
import requests
import os
from bson import ObjectId
from sentence_transformers import SentenceTransformer, util

from database.connection import feedback_collection, progress_collection

# Load environment variable
YOUTUBE_API_KEY = os.getenv("YOUTUBE_API_KEY")

# Load Sentence Transformer model once at startup
model = SentenceTransformer("all-MiniLM-L6-v2")


class RecommendationEngine:
    def __init__(self):
        if not YOUTUBE_API_KEY:
            raise ValueError("Missing YOUTUBE_API_KEY in environment variables.")

    def _fetch_youtube_courses(self, query: str, limit: int = 10):
        """Fetch YouTube video data using API v3"""
        url = "https://www.googleapis.com/youtube/v3/search"
        params = {
            "part": "snippet",
            "q": query or "learning",
            "type": "video",
            "maxResults": limit,
            "key": YOUTUBE_API_KEY,
            "videoDuration": "long",  # Prefer longer videos
        }
        try:
            res = requests.get(url, params=params, timeout=8)
            res.raise_for_status()
            items = res.json().get("items", [])
            videos = []
            for item in items:
                snippet = item.get("snippet", {})
                video_id = item["id"].get("videoId")
                if not video_id:
                    continue
                videos.append(
                    {
                        "course_id": f"yt_{video_id}",
                        "title": snippet.get("title", "YouTube Learning Video"),
                        "description": snippet.get("description", ""),
                        "url": f"https://youtube.com/watch?v={video_id}",
                        "thumbnail": snippet.get("thumbnails", {}).get("medium", {}).get("url", ""),
                        "channel": snippet.get("channelTitle", ""),
                        "type": "free",
                        "source": "YouTube",
                    }
                )
            return videos
        except requests.RequestException:
            return []

    def recommend(
        self,
        user_id,
        interests: Iterable[str],
        *,
        skills: Iterable[str] | None = None,
        skill_level: str = "beginner",
        limit: int = 10,
        page: int = 1,
        course_details: str | None = None,
        branch: str | None = None,
        academic_year: str | None = None,
    ):
        """
        Generate semantic YouTube recommendations using Sentence Transformers
        """
        interests = [i for i in interests if i]
        skills = [s for s in (skills or []) if s]
        academic_terms = [
            term
            for term in [course_details, branch, academic_year]
            if isinstance(term, str) and term.strip()
        ]
        page = max(int(page or 1), 1)
        limit = max(int(limit or 1), 1)

        primary_topic = (
            interests[0]
            if interests
            else (academic_terms[0] if academic_terms else (skills[0] if skills else "Learning"))
        )
        level_label = skill_level.replace("_", " ").title() or "Beginner"

        # Combine user data into a single query text
        query_parts = interests + skills + academic_terms + [skill_level]
        user_query = " ".join(part for part in query_parts if part) or "Learning"

        fetch_limit = min(50, limit * (page + 1))

        # Step 1: Fetch YouTube videos related to user's interests
        topic_queries: list[str] = []
        if interests:
            topic_queries.extend([item for item in interests if item])
        if not topic_queries and skills:
            topic_queries.extend([item for item in skills if item])
        if not topic_queries and academic_terms:
            topic_queries.extend([item for item in academic_terms if item])

        deduped_topics: list[str] = []
        seen_topic_labels: set[str] = set()
        for topic in topic_queries:
            label = topic.lower()
            if label in seen_topic_labels:
                continue
            seen_topic_labels.add(label)
            deduped_topics.append(topic)
        topic_queries = deduped_topics

        videos: list[dict] = []
        seen_ids: set[str] = set()

        if topic_queries:
            max_topics = min(len(topic_queries), 4)
            per_topic_limit = max(5, fetch_limit // max_topics)
            for topic in topic_queries[:max_topics]:
                chunk = self._fetch_youtube_courses(topic, limit=per_topic_limit)
                for video in chunk:
                    course_id = video.get("course_id")
                    if not course_id or course_id in seen_ids:
                        continue
                    seen_ids.add(course_id)
                    videos.append(video)

        if len(videos) < fetch_limit:
            fallback = self._fetch_youtube_courses(user_query, limit=fetch_limit)
            for video in fallback:
                course_id = video.get("course_id")
                if not course_id or course_id in seen_ids:
                    continue
                seen_ids.add(course_id)
                videos.append(video)

        if videos:
            videos = videos[:fetch_limit]

        if not videos:
            return {"items": [], "page": page, "has_more": False}

        # Step 2: Prepare text data for embedding
        video_texts = [
            f"{v['title']} {v['description']} {v['channel']}" for v in videos
        ]

        # Step 3: Generate embeddings
        user_embedding = model.encode(user_query, convert_to_tensor=True)
        video_embeddings = model.encode(video_texts, convert_to_tensor=True)

        # Step 4: Compute cosine similarity
        similarities = util.cos_sim(user_embedding, video_embeddings)[0].cpu().numpy()

        user_oid = user_id if isinstance(user_id, ObjectId) else ObjectId(str(user_id))
        course_ids = [v["course_id"] for v in videos]
        feedback_map = {
            item["course_id"]: item
            for item in feedback_collection.find(
                {"user_id": user_oid, "course_id": {"$in": course_ids}}
            )
        }
        progress_map = {
            item["course_id"]: item
            for item in progress_collection.find(
                {"user_id": user_oid, "course_id": {"$in": course_ids}}
            )
        }

        def _estimate_minutes(base):
            if base:
                return base
            if "beginner" in skill_level.lower():
                return 30
            if "advanced" in skill_level.lower():
                return 55
            return 40

        # Step 5: Attach similarity scores enriched with feedback
        for v, similarity in zip(videos, similarities):
            feedback = feedback_map.get(v["course_id"])
            progress = progress_map.get(v["course_id"])
            rating = feedback.get("rating") if feedback else None
            status = progress.get("status") if progress else None
            performance = progress.get("performance_score") if progress else None
            minutes = progress.get("minutes") if progress else None

            rating_multiplier = 1.0
            if rating is not None:
                if rating <= 2:
                    rating_multiplier = 0.05
                elif rating == 3:
                    rating_multiplier = 0.6
                else:
                    rating_multiplier = 0.85 + 0.15 * (rating / 5)

            if performance is None:
                if status == "completed":
                    performance = 1.0
                elif status == "in_progress":
                    performance = 0.7
                else:
                    performance = 0.5

            performance_multiplier = 0.75 + 0.25 * performance
            status_bonus = 0.0
            if status == "completed":
                status_bonus = 0.05
            elif status == "in_progress":
                status_bonus = 0.02

            weighted_score = min(
                1.0,
                max(0.0, float(similarity)) * rating_multiplier * performance_multiplier
                + status_bonus,
            )

            match_percentage = round(weighted_score * 100, 1)

            v.setdefault("subject", primary_topic.title())
            v.setdefault("level", level_label)
            v.setdefault("snippet", v.get("description", "")[:160])
            v.setdefault("estimated_minutes", _estimate_minutes(minutes))
            v["score"] = match_percentage
            v["matching_percentage"] = match_percentage
            v["user_rating"] = rating
            v["progress_status"] = status or "not_started"
            v["performance_score"] = round(performance, 2) if performance is not None else None
            if progress and progress.get("updated_at"):
                v["progress_updated_at"] = progress["updated_at"].isoformat()

        # Step 6: Sort and rank, pushing poorly rated courses to the end
        preferred: list[dict] = []
        low_rated: list[dict] = []

        for item in videos:
            rating = item.get("user_rating")
            if isinstance(rating, (int, float)) and rating <= 2:
                item["deprioritised_due_to_feedback"] = True
                low_rated.append(item)
            else:
                preferred.append(item)

        preferred.sort(key=lambda x: x["score"], reverse=True)
        low_rated.sort(key=lambda x: x["score"], reverse=True)

        ordered_videos = preferred + low_rated

        start = (page - 1) * limit
        end = start + limit
        paginated = ordered_videos[start:end]
        for idx, v in enumerate(paginated, start=start + 1):
            v["rank"] = idx

        has_more = end < len(ordered_videos)

        # Step 7: Return top results bundled with pagination metadata
        return {"items": paginated, "page": page, "has_more": has_more}
    

        # Step 6: Sort and rank
        # videos.sort(key=lambda x: x["score"], reverse=True)
        # for idx, v in enumerate(videos[:limit], start=1):
        #     v["rank"] = idx

        # # Step 7: Remove long descriptions, keep snippet only
        # # for v in videos[:limit]:
        # #     v.setdefault("snippet", v.get("description", "")[:160])  # short summary
        # #     v.pop("description", None)  # remove full description

        # # Step 8: Return top results
        # return videos[:limit]


# Instantiate the engine
engine = RecommendationEngine()
