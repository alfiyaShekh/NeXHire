
import os
from datetime import datetime, timedelta, timezone

import jwt
from bson import ObjectId
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, EmailStr, Field
from pymongo.errors import DuplicateKeyError
from pwdlib import PasswordHash

from .database import get_users_collection

load_dotenv()

router = APIRouter(prefix="/api/auth", tags=["Authentication"])
security = HTTPBearer()
password_hash = PasswordHash.recommended()

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")
JWT_ALGORITHM = "HS256"
TOKEN_EXPIRE_MINUTES = int(
    os.getenv("JWT_ACCESS_TOKEN_EXPIRE_MINUTES", "60")
)


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


def create_access_token(user_id: str, email: str) -> str:
    if not JWT_SECRET_KEY:
        raise HTTPException(
            status_code=500,
            detail="JWT secret is not configured.",
        )

    expires_at = datetime.now(timezone.utc) + timedelta(
        minutes=TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": user_id,
        "email": email,
        "exp": expires_at,
    }

    return jwt.encode(
        payload,
        JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM,
    )


@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(data: RegisterRequest):
    users = get_users_collection()
    email = str(data.email).strip().lower()

    existing_user = await users.find_one({"email": email})
    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists.",
        )

    user = {
        "name": data.name.strip(),
        "email": email,
        "password_hash": password_hash.hash(data.password),
        "created_at": datetime.now(timezone.utc),
    }

    if len(user["name"]) < 2:
        raise HTTPException(
            status_code=422,
            detail="Name must contain at least 2 characters.",
        )

    try:
        result = await users.insert_one(user)
    except DuplicateKeyError:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists.",
        )

    return {
        "message": "Account created successfully.",
        "user": {
            "id": str(result.inserted_id),
            "name": user["name"],
            "email": user["email"],
        },
    }


@router.post("/login")
async def login(data: LoginRequest):
    users = get_users_collection()
    email = str(data.email).strip().lower()

    user = await users.find_one({"email": email})

    if not user or not password_hash.verify(
        data.password, user["password_hash"]
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password.",
        )

    token = create_access_token(str(user["_id"]), user["email"])

    return {
        "message": "Login successful.",
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": str(user["_id"]),
            "name": user["name"],
            "email": user["email"],
        },
    }


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
):
    if not JWT_SECRET_KEY:
        raise HTTPException(
            status_code=500,
            detail="JWT secret is not configured.",
        )

    try:
        payload = jwt.decode(
            credentials.credentials,
            JWT_SECRET_KEY,
            algorithms=[JWT_ALGORITHM],
        )
        user_id = payload.get("sub")

        if not user_id or not ObjectId.is_valid(user_id):
            raise HTTPException(
                status_code=401,
                detail="Invalid authentication token.",
            )

    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired authentication token.",
        )

    user = await get_users_collection().find_one(
        {"_id": ObjectId(user_id)},
        {"password_hash": 0},
    )

    if not user:
        raise HTTPException(
            status_code=401,
            detail="User account not found.",
        )

    user["id"] = str(user.pop("_id"))
    return user


@router.get("/me")
async def get_me(user: dict = Depends(get_current_user)):
    return {
        "id": user["id"],
        "name": user["name"],
        "email": user["email"],
    }


class ProfileUpdateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    profile_image: str | None = Field(default=None, max_length=2_200_000)


def _public_user(user: dict) -> dict:
    return {
        "id": str(user.get("id") or user.get("_id", "")),
        "name": user.get("name", ""),
        "email": user.get("email", ""),
        "profile_image": user.get("profile_image"),
    }


def _validate_profile_image(image: str | None) -> None:
    if image is None:
        return
    import base64
    import binascii
    import re
    match = re.fullmatch(r"data:image/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)", image)
    if not match:
        raise HTTPException(status_code=422, detail="Profile image must be a PNG, JPEG, or WebP data URL.")
    try:
        raw = base64.b64decode(match.group(2), validate=True)
    except (binascii.Error, ValueError):
        raise HTTPException(status_code=422, detail="Invalid profile image data.")
    if not raw or len(raw) > 1_500_000:
        raise HTTPException(status_code=413, detail="Profile picture must be 1.5 MB or smaller.")
    valid = (
        (match.group(1) == "png" and raw.startswith(b"\x89PNG\r\n\x1a\n")) or
        (match.group(1) == "jpeg" and raw.startswith(b"\xff\xd8\xff")) or
        (match.group(1) == "webp" and len(raw) >= 12 and raw[:4] == b"RIFF" and raw[8:12] == b"WEBP")
    )
    if not valid:
        raise HTTPException(status_code=422, detail="Image content does not match its file type.")


@router.get("/profile")
async def get_profile(user: dict = Depends(get_current_user)):
    return _public_user(user)


@router.put("/profile")
async def update_profile(data: ProfileUpdateRequest, user: dict = Depends(get_current_user)):
    name = data.name.strip()
    if len(name) < 2:
        raise HTTPException(status_code=422, detail="Name must contain at least 2 characters.")
    _validate_profile_image(data.profile_image)
    users = get_users_collection()
    update = {"name": name, "profile_image": data.profile_image}
    await users.update_one({"_id": ObjectId(user["id"])}, {"$set": update})
    refreshed = await users.find_one({"_id": ObjectId(user["id"])}, {"password_hash": 0})
    if not refreshed:
        raise HTTPException(status_code=404, detail="User account not found.")
    refreshed["id"] = str(refreshed.pop("_id"))
    return _public_user(refreshed)
