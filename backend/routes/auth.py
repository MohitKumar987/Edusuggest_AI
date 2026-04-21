from datetime import datetime
from fastapi import APIRouter, HTTPException, Header
from pydantic import BaseModel, EmailStr, Field
from database.connection import users_collection
from pymongo import ReturnDocument

import secrets
from services.admin_auth import (
    get_admin_email,
    get_admin_profile,
    has_admin_credentials,
    is_admin_credentials,
    is_admin_token,
    issue_admin_token,
)

router = APIRouter(prefix="/auth", tags=["auth"])

# -------------------------
# MODELS
# -------------------------
class RegisterUser(BaseModel):
    name: str
    email: EmailStr
    password: str
    skill_level: str = "beginner"
    interests: list[str] = Field(default_factory=list)
    skills: list[str] = Field(default_factory=list)
    course_details: str | None = None
    branch: str | None = None
    academic_year: str | None = None

class LoginUser(BaseModel):
    email: EmailStr
    password: str

class UpdateProfile(BaseModel):
    name: str
    skill_level: str
    interests: list[str] = Field(default_factory=list)
    skills: list[str] = Field(default_factory=list)
    course_details: str | None = None
    branch: str | None = None
    academic_year: str | None = None


def _clean_terms(values: list[str] | None) -> list[str]:
    cleaned: list[str] = []
    seen: set[str] = set()
    for item in values or []:
        if not item:
            continue
        value = item.strip()
        if not value:
            continue
        key = value.lower()
        if key in seen:
            continue
        seen.add(key)
        cleaned.append(value)
    return cleaned


class ForgotPasswordRequest(BaseModel):
    email: EmailStr
    new_password: str


# -------------------------
# REGISTER
# -------------------------
@router.post("/register")
def register_user(user: RegisterUser):
    admin_email = get_admin_email()
    if admin_email and user.email.lower() == admin_email:
        raise HTTPException(status_code=400, detail="This email is reserved for admin login")
    if users_collection.find_one({"email": user.email}):
        raise HTTPException(status_code=400, detail="Email already exists")
    user_data = user.dict()
    user_data["interests"] = _clean_terms(user_data.get("interests"))
    user_data["skills"] = _clean_terms(user_data.get("skills"))
    for key in ("name", "course_details", "branch", "academic_year"):
        value = user_data.get(key)
        if isinstance(value, str):
            user_data[key] = value.strip()
    missing_field = next(
        (
            field
            for field in ("course_details", "branch", "academic_year")
            if not user_data.get(field)
        ),
        None,
    )
    if missing_field:
        label = missing_field.replace("_", " ").title()
        raise HTTPException(status_code=400, detail=f"{label} is required")
    now = datetime.utcnow()
    user_data["role"] = "student"
    user_data["token"] = secrets.token_hex(16)
    user_data["created_at"] = now
    user_data["updated_at"] = now
    users_collection.insert_one(user_data)
    return {"message": "Account created. You can now login."}


# -------------------------
# LOGIN
# -------------------------
@router.post("/login")
def login_user(user: LoginUser):
    admin_email = get_admin_email()
    if admin_email and user.email.lower() == admin_email:
        if not has_admin_credentials():
            raise HTTPException(status_code=500, detail="Admin credentials are not configured")
        if not is_admin_credentials(user.email, user.password):
            raise HTTPException(status_code=401, detail="Incorrect admin credentials")
        token = issue_admin_token()
        return {
            "access_token": token,
            "user": get_admin_profile(),
        }

    found = users_collection.find_one({"email": user.email})
    if not found:
        raise HTTPException(status_code=404, detail="Email not found")
    if found["password"] != user.password:
        raise HTTPException(status_code=401, detail="Incorrect password")

    token = secrets.token_hex(16)
    users_collection.update_one({"_id": found["_id"]}, {"$set": {"token": token}})
    return {
        "access_token": token,
        "user": {
            "id": str(found["_id"]),
            "name": found.get("name", ""),
            "email": found["email"],
            "role": found.get("role", "student"),
            "skill_level": found.get("skill_level", "beginner"),
            "interests": found.get("interests", []),
            "skills": found.get("skills", []),
            "course_details": found.get("course_details"),
            "branch": found.get("branch"),
            "academic_year": found.get("academic_year"),
        },
    }


# -------------------------
# GET CURRENT USER
# -------------------------
@router.get("/me")
def get_me(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing token")
    token = authorization.split(" ")[1]

    if is_admin_token(token):
        return get_admin_profile()

    user = users_collection.find_one({"token": token})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid token")
    return {
        "id": str(user["_id"]),
        "name": user.get("name", ""),
        "email": user["email"],
        "role": user.get("role", "student"),
        "skill_level": user.get("skill_level", "beginner"),
        "interests": user.get("interests", []),
        "skills": user.get("skills", []),
        "course_details": user.get("course_details"),
        "branch": user.get("branch"),
        "academic_year": user.get("academic_year"),
    }


# -------------------------
# UPDATE PROFILE
# -------------------------
@router.put("/profile")
def update_profile(data: UpdateProfile, authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing token")
    token = authorization.split(" ")[1]
    if is_admin_token(token):
        raise HTTPException(status_code=403, detail="Admin profile cannot be updated here")
    user = users_collection.find_one({"token": token})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid token")

    payload = {
        "name": data.name.strip(),
        "skill_level": data.skill_level,
        "interests": _clean_terms(data.interests),
        "skills": _clean_terms(data.skills),
        "course_details": data.course_details.strip() if data.course_details else None,
        "branch": data.branch.strip() if data.branch else None,
        "academic_year": data.academic_year.strip() if data.academic_year else None,
        "updated_at": datetime.utcnow(),
    }

    missing_field = next(
        (
            field
            for field in ("course_details", "branch", "academic_year")
            if not payload.get(field)
        ),
        None,
    )
    if missing_field:
        label = missing_field.replace("_", " ").title()
        raise HTTPException(status_code=400, detail=f"{label} is required")

    updated_user = users_collection.find_one_and_update(
        {"_id": user["_id"]},
        {"$set": payload},
        return_document=ReturnDocument.AFTER,
    )
    # updated_user = users_collection.find_one_and_update(
    # {"_id": user["_id"]},
    # {"$set": payload},
    # return_document={"after": True},
    # )

    if not updated_user:
        raise HTTPException(status_code=500, detail="Unable to update profile")

    return {
        "id": str(updated_user["_id"]),
        "name": updated_user.get("name", ""),
        "email": updated_user.get("email", ""),
        "role": updated_user.get("role", "student"),
        "skill_level": updated_user.get("skill_level", "beginner"),
        "interests": updated_user.get("interests", []),
        "skills": updated_user.get("skills", []),
        "course_details": updated_user.get("course_details"),
        "branch": updated_user.get("branch"),
        "academic_year": updated_user.get("academic_year"),
    }


# -------------------------
# FORGOT PASSWORD
# -------------------------
@router.put("/forgot-password")
def forgot_password(request: ForgotPasswordRequest):
    admin_email = get_admin_email()
    if admin_email and request.email.lower() == admin_email:
        raise HTTPException(
            status_code=400,
            detail="Admin password is configured via environment variables",
        )
    user = users_collection.find_one({"email": request.email})
    if not user:
        raise HTTPException(status_code=404, detail="Email not found")
    users_collection.update_one(
        {"email": request.email},
        {"$set": {"password": request.new_password}}
    )
    return {"message": "Password updated successfully. You can now login with your new password."}
