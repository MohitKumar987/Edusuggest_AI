import os
import secrets

from dotenv import load_dotenv

load_dotenv()

ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "").strip().lower()
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "")
ADMIN_NAME = os.getenv("ADMIN_NAME", "Admin").strip() or "Admin"

_ACTIVE_ADMIN_TOKENS: set[str] = set()


def has_admin_credentials() -> bool:
    return bool(ADMIN_EMAIL and ADMIN_PASSWORD)


def get_admin_email() -> str:
    return ADMIN_EMAIL


def is_admin_credentials(email: str, password: str) -> bool:
    if not has_admin_credentials():
        return False
    return email.strip().lower() == ADMIN_EMAIL and password == ADMIN_PASSWORD


def issue_admin_token() -> str:
    token = f"admin_{secrets.token_hex(24)}"
    _ACTIVE_ADMIN_TOKENS.add(token)
    return token


def is_admin_token(token: str) -> bool:
    return token in _ACTIVE_ADMIN_TOKENS


def get_admin_profile() -> dict:
    return {
        "id": "admin-env",
        "name": ADMIN_NAME,
        "email": ADMIN_EMAIL,
        "role": "admin",
        "skill_level": None,
        "interests": [],
        "skills": [],
        "course_details": None,
        "branch": None,
        "academic_year": None,
    }
