"""ShareSeed backend — Mobile OTP auth, seed listings, requests, leaderboard, donation."""
import os
import uuid
import random
import hashlib
import logging
from pathlib import Path
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal

import jwt
import requests
from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Header, Query, Response
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, ConfigDict

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

# ---------- Config ----------
MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALGO = "HS256"
JWT_EXP_DAYS = 30
EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
APP_NAME = "shareseed"
ADMIN_MOBILE = "+919071315222"
ADMIN_PASSWORD = "666666"
ADMIN_NAME = "Admin"

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger("shareseed")

# ---------- Storage ----------
_storage_key: Optional[str] = None


def init_storage() -> Optional[str]:
    global _storage_key
    if _storage_key:
        return _storage_key
    if not EMERGENT_LLM_KEY:
        logger.warning("EMERGENT_LLM_KEY not set — image uploads disabled")
        return None
    try:
        resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_LLM_KEY}, timeout=30)
        resp.raise_for_status()
        _storage_key = resp.json()["storage_key"]
        logger.info("Object storage initialized")
        return _storage_key
    except Exception as e:
        logger.error(f"Storage init failed: {e}")
        return None


def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    if not key:
        raise HTTPException(status_code=503, detail="Storage not available")
    resp = requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data,
        timeout=120,
    )
    resp.raise_for_status()
    return resp.json()


def get_object(path: str):
    key = init_storage()
    if not key:
        raise HTTPException(status_code=503, detail="Storage not available")
    resp = requests.get(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": key}, timeout=60)
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")


# ---------- Models ----------
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    mobile: str  # E.164 format, e.g., +919000000000
    name: str = ""
    place: str = ""
    bio: str = ""
    avatar_url: str = ""
    created_at: str = Field(default_factory=now_iso)


class SignupRequest(BaseModel):
    mobile: str
    password: str
    name: Optional[str] = None


class LoginRequest(BaseModel):
    mobile: str
    password: str


class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    place: Optional[str] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None


SeedKind = Literal["vegetable", "flower", "fruit", "herb", "grain", "other"]
ListingKind = Literal["donate", "share", "sell"]


class Listing(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    kind: ListingKind = "donate"  # donate/share/sell
    seed_type: SeedKind
    seed_name: str
    variety: str = ""
    quantity: str = ""
    price: Optional[float] = None  # for sell
    is_native: bool = False
    is_rare: bool = False
    location: str = ""
    description: str = ""
    image_path: str = ""  # storage path
    status: Literal["available", "closed"] = "available"
    created_at: str = Field(default_factory=now_iso)


class ListingCreate(BaseModel):
    kind: ListingKind = "donate"
    seed_type: SeedKind
    seed_name: str
    variety: str = ""
    quantity: str = ""
    price: Optional[float] = None
    is_native: bool = False
    is_rare: bool = False
    location: str = ""
    description: str = ""
    image_path: str = ""


class SeedRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    seed_type: SeedKind
    seed_name: str
    variety: str = ""
    quantity_needed: str = ""
    location: str = ""
    description: str = ""
    status: Literal["open", "fulfilled"] = "open"
    created_at: str = Field(default_factory=now_iso)


class SeedRequestCreate(BaseModel):
    seed_type: SeedKind
    seed_name: str
    variety: str = ""
    quantity_needed: str = ""
    location: str = ""
    description: str = ""


class ContactMessage(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    listing_id: Optional[str] = None
    request_id: Optional[str] = None
    from_user_id: str
    to_user_id: str
    message: str
    created_at: str = Field(default_factory=now_iso)


class MessageCreate(BaseModel):
    listing_id: Optional[str] = None
    request_id: Optional[str] = None
    message: str


class Comment(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    listing_id: Optional[str] = None
    request_id: Optional[str] = None
    user_id: str
    text: str
    created_at: str = Field(default_factory=now_iso)


class CommentCreate(BaseModel):
    text: str


# ---------- Auth ----------
bearer = HTTPBearer(auto_error=False)


def create_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=JWT_EXP_DAYS),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)


async def get_current_user(creds: HTTPAuthorizationCredentials = Depends(bearer)) -> dict:
    if not creds:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(creds.credentials, JWT_SECRET, algorithms=[JWT_ALGO])
        user_id = payload["sub"]
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


async def optional_user(creds: HTTPAuthorizationCredentials = Depends(bearer)) -> Optional[dict]:
    if not creds:
        return None
    try:
        payload = jwt.decode(creds.credentials, JWT_SECRET, algorithms=[JWT_ALGO])
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0})
        return user
    except Exception:
        return None


def normalize_mobile(mobile: str) -> str:
    m = mobile.strip().replace(" ", "").replace("-", "")
    if not m.startswith("+"):
        # default to India
        if len(m) == 10:
            m = "+91" + m
        else:
            m = "+" + m
    return m


def sanitize_user_doc(user_doc: dict) -> dict:
    return {k: v for k, v in user_doc.items() if k not in {"_id", "password_hash"}}


def is_admin_mobile(mobile: str) -> bool:
    return normalize_mobile(mobile) == ADMIN_MOBILE


def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def verify_password(password: str, stored: str) -> bool:
    return hash_password(password) == stored


# ---------- App ----------
app = FastAPI(title="ShareSeed API")
api = APIRouter(prefix="/api")


async def seed_demo_listings() -> None:
    if await db.listings.count_documents({}) > 0:
        return

    demo_user = await db.users.find_one({"mobile": "+919999999999"})
    if not demo_user:
        demo_user = {
            "id": "demo-user-seed",
            "mobile": "+919999999999",
            "name": "Demo Gardener",
            "place": "Bangalore",
            "bio": "Sharing native seeds with the community",
            "avatar_url": "",
            "created_at": now_iso(),
        }
        await db.users.insert_one(demo_user)

    demo_listings = [
        Listing(
            user_id=demo_user["id"],
            kind="donate",
            seed_type="vegetable",
            seed_name="Tomato",
            variety="Desi Red",
            quantity="20 seeds",
            location="Bangalore",
            description="A hardy local tomato variety perfect for home gardens.",
            is_native=True,
            is_rare=False,
        ),
        Listing(
            user_id=demo_user["id"],
            kind="share",
            seed_type="herb",
            seed_name="Basil",
            variety="Tulsi",
            quantity="10 cuttings",
            location="Coimbatore",
            description="Fresh basil cuttings from a sunny balcony garden.",
            is_native=False,
            is_rare=False,
        ),
        Listing(
            user_id=demo_user["id"],
            kind="donate",
            seed_type="grain",
            seed_name="Finger Millet",
            variety="Local Ragi",
            quantity="500g",
            location="Mysuru",
            description="Traditional millet seeds saved from a community farm.",
            is_native=True,
            is_rare=True,
        ),
    ]
    await db.listings.insert_many([listing.model_dump() for listing in demo_listings])
    logger.info("Seeded %d demo listings", len(demo_listings))


@app.on_event("startup")
async def startup():
    init_storage()
    # Indexes
    await db.users.create_index("mobile", unique=True)
    await db.listings.create_index("created_at")
    await db.seed_requests.create_index("created_at")
    await seed_demo_listings()


# ---------- Public info ----------
@api.get("/")
async def root():
    return {"app": "ShareSeed", "status": "ok"}


@api.get("/donation-info")
async def donation_info():
    upi = "907131522@ybl"  # placeholder — used as UPI ID/phone number for intent
    return {
        "upi_id": upi,
        "phone": "9071315222",
        "payee_name": "ShareSeed",
        "note": "Support native seed preservation",
    }


# ---------- Auth: Mobile + Password ----------
@api.post("/auth/signup")
async def signup(body: SignupRequest):
    mobile = normalize_mobile(body.mobile)
    if len(mobile) < 8:
        raise HTTPException(status_code=400, detail="Invalid mobile number")
    if not body.name or not body.name.strip():
        raise HTTPException(status_code=400, detail="Name is required")
    if not body.password or len(body.password) < 4:
        raise HTTPException(status_code=400, detail="Password must be at least 4 characters")

    existing = await db.users.find_one({"mobile": mobile}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Account already exists. Please sign in instead.")

    name = body.name.strip() or (ADMIN_NAME if is_admin_mobile(mobile) else "")
    user_doc = User(mobile=mobile, name=name)
    user_doc.model_dump()
    await db.users.insert_one({
        **user_doc.model_dump(),
        "password_hash": hash_password(body.password if not is_admin_mobile(mobile) else ADMIN_PASSWORD),
    })
    token = create_token(user_doc.id)
    return {"token": token, "user": user_doc.model_dump(), "is_new_user": True}


@api.post("/auth/login")
async def login(body: LoginRequest):
    mobile = normalize_mobile(body.mobile)
    if len(mobile) < 8:
        raise HTTPException(status_code=400, detail="Invalid mobile number")

    user_doc = await db.users.find_one({"mobile": mobile})
    if not user_doc:
        raise HTTPException(status_code=404, detail="No account found. Please register first.")

    stored_hash = user_doc.get("password_hash")
    expected_password = ADMIN_PASSWORD if is_admin_mobile(mobile) else None
    if stored_hash and (expected_password is not None and body.password == expected_password or verify_password(body.password, stored_hash)):
        user = sanitize_user_doc(user_doc)
        token = create_token(user["id"])
        return {"token": token, "user": user, "is_new_user": False}

    raise HTTPException(status_code=401, detail="Invalid password")


@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return sanitize_user_doc(user)


@api.patch("/auth/me")
async def update_me(body: ProfileUpdate, user: dict = Depends(get_current_user)):
    updates = {k: v for k, v in body.model_dump().items() if v is not None}
    if updates:
        await db.users.update_one({"id": user["id"]}, {"$set": updates})
    updated = await db.users.find_one({"id": user["id"]}, {"_id": 0})
    return sanitize_user_doc(updated)


# ---------- Uploads ----------
@api.post("/upload")
async def upload(file: UploadFile = File(...), user: dict = Depends(get_current_user)):
    ct = (file.content_type or "").lower()
    if not ct.startswith("image/"):
        raise HTTPException(status_code=400, detail="Only image uploads allowed")
    ext = (file.filename or "").rsplit(".", 1)[-1].lower() if "." in (file.filename or "") else "jpg"
    if ext not in ("jpg", "jpeg", "png", "webp", "gif"):
        ext = "jpg"
    path = f"{APP_NAME}/uploads/{user['id']}/{uuid.uuid4()}.{ext}"
    data = await file.read()
    if len(data) > 8 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large (max 8MB)")
    result = put_object(path, data, ct)
    await db.files.insert_one({
        "id": str(uuid.uuid4()),
        "storage_path": result["path"],
        "user_id": user["id"],
        "content_type": ct,
        "size": result.get("size", len(data)),
        "is_deleted": False,
        "created_at": now_iso(),
    })
    return {"path": result["path"]}


@api.get("/files/{path:path}")
async def download_file(path: str):
    record = await db.files.find_one({"storage_path": path, "is_deleted": False})
    if not record:
        raise HTTPException(status_code=404, detail="File not found")
    data, ct = get_object(path)
    return Response(content=data, media_type=record.get("content_type", ct))


# ---------- Listings ----------
async def enrich_listing(doc: dict) -> dict:
    u = await db.users.find_one({"id": doc["user_id"]}, {"_id": 0, "mobile": 0})
    doc["user"] = u or {}
    return doc


@api.get("/listings")
async def list_listings(
    seed_type: Optional[SeedKind] = None,
    kind: Optional[ListingKind] = None,
    is_native: Optional[bool] = None,
    is_rare: Optional[bool] = None,
    q: Optional[str] = None,
    location: Optional[str] = None,
    limit: int = 50,
):
    query: dict = {"status": "available"}
    if seed_type:
        query["seed_type"] = seed_type
    if kind:
        query["kind"] = kind
    if is_native is not None:
        query["is_native"] = is_native
    if is_rare is not None:
        query["is_rare"] = is_rare
    if location:
        query["location"] = {"$regex": location, "$options": "i"}
    if q:
        query["$or"] = [
            {"seed_name": {"$regex": q, "$options": "i"}},
            {"variety": {"$regex": q, "$options": "i"}},
            {"description": {"$regex": q, "$options": "i"}},
        ]
    docs = await db.listings.find(query, {"_id": 0}).sort("created_at", -1).to_list(limit)
    for d in docs:
        await enrich_listing(d)
    return docs


@api.post("/listings")
async def create_listing(body: ListingCreate, user: dict = Depends(get_current_user)):
    listing = Listing(user_id=user["id"], **body.model_dump())
    await db.listings.insert_one(listing.model_dump())
    doc = listing.model_dump()
    await enrich_listing(doc)
    return doc


@api.get("/listings/{listing_id}")
async def get_listing(listing_id: str):
    doc = await db.listings.find_one({"id": listing_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Listing not found")
    await enrich_listing(doc)
    return doc


@api.patch("/listings/{listing_id}/close")
async def close_listing(listing_id: str, user: dict = Depends(get_current_user)):
    doc = await db.listings.find_one({"id": listing_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Listing not found")
    if doc["user_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Not your listing")
    await db.listings.update_one({"id": listing_id}, {"$set": {"status": "closed"}})
    return {"success": True}


@api.delete("/listings/{listing_id}")
async def delete_listing(listing_id: str, user: dict = Depends(get_current_user)):
    doc = await db.listings.find_one({"id": listing_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    if doc["user_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Not your listing")
    await db.listings.delete_one({"id": listing_id})
    return {"success": True}


@api.get("/my/listings")
async def my_listings(user: dict = Depends(get_current_user)):
    docs = await db.listings.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(200)
    for d in docs:
        await enrich_listing(d)
    return docs


# ---------- Seed Requests ----------
async def enrich_request(doc: dict) -> dict:
    u = await db.users.find_one({"id": doc["user_id"]}, {"_id": 0, "mobile": 0})
    doc["user"] = u or {}
    return doc


@api.get("/requests")
async def list_requests(
    seed_type: Optional[SeedKind] = None,
    q: Optional[str] = None,
    location: Optional[str] = None,
    limit: int = 50,
):
    query: dict = {"status": "open"}
    if seed_type:
        query["seed_type"] = seed_type
    if location:
        query["location"] = {"$regex": location, "$options": "i"}
    if q:
        query["$or"] = [
            {"seed_name": {"$regex": q, "$options": "i"}},
            {"variety": {"$regex": q, "$options": "i"}},
            {"description": {"$regex": q, "$options": "i"}},
        ]
    docs = await db.seed_requests.find(query, {"_id": 0}).sort("created_at", -1).to_list(limit)
    for d in docs:
        await enrich_request(d)
    return docs


@api.post("/requests")
async def create_request(body: SeedRequestCreate, user: dict = Depends(get_current_user)):
    req = SeedRequest(user_id=user["id"], **body.model_dump())
    await db.seed_requests.insert_one(req.model_dump())
    doc = req.model_dump()
    await enrich_request(doc)
    return doc


@api.get("/requests/{req_id}")
async def get_request(req_id: str):
    doc = await db.seed_requests.find_one({"id": req_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Request not found")
    await enrich_request(doc)
    return doc


@api.patch("/requests/{req_id}/fulfill")
async def fulfill_request(req_id: str, user: dict = Depends(get_current_user)):
    doc = await db.seed_requests.find_one({"id": req_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    if doc["user_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Not your request")
    await db.seed_requests.update_one({"id": req_id}, {"$set": {"status": "fulfilled"}})
    return {"success": True}


@api.delete("/requests/{req_id}")
async def delete_request(req_id: str, user: dict = Depends(get_current_user)):
    doc = await db.seed_requests.find_one({"id": req_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    if doc["user_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Not your request")
    await db.seed_requests.delete_one({"id": req_id})
    return {"success": True}


@api.get("/my/requests")
async def my_requests(user: dict = Depends(get_current_user)):
    docs = await db.seed_requests.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(200)
    for d in docs:
        await enrich_request(d)
    return docs


# ---------- Messages (contact seller/requester) ----------
@api.post("/messages")
async def send_message(body: MessageCreate, user: dict = Depends(get_current_user)):
    to_user_id = None
    if body.listing_id:
        listing = await db.listings.find_one({"id": body.listing_id})
        if not listing:
            raise HTTPException(status_code=404, detail="Listing not found")
        to_user_id = listing["user_id"]
    elif body.request_id:
        r = await db.seed_requests.find_one({"id": body.request_id})
        if not r:
            raise HTTPException(status_code=404, detail="Request not found")
        to_user_id = r["user_id"]
    else:
        raise HTTPException(status_code=400, detail="listing_id or request_id required")
    if to_user_id == user["id"]:
        raise HTTPException(status_code=400, detail="Cannot message yourself")
    msg = ContactMessage(
        from_user_id=user["id"],
        to_user_id=to_user_id,
        message=body.message,
        listing_id=body.listing_id,
        request_id=body.request_id,
    )
    await db.messages.insert_one(msg.model_dump())
    return msg.model_dump()


@api.get("/messages/inbox")
async def inbox(user: dict = Depends(get_current_user)):
    docs = await db.messages.find({"to_user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    for d in docs:
        sender = await db.users.find_one({"id": d["from_user_id"]}, {"_id": 0, "mobile": 0})
        d["from_user"] = sender or {}
    return docs


# ---------- Comments (public thread on listing/request) ----------
async def _enrich_comment(doc: dict) -> dict:
    u = await db.users.find_one({"id": doc["user_id"]}, {"_id": 0, "mobile": 0})
    doc["user"] = u or {}
    return doc


@api.get("/listings/{listing_id}/comments")
async def list_listing_comments(listing_id: str):
    docs = await db.comments.find({"listing_id": listing_id}, {"_id": 0}).sort("created_at", 1).to_list(500)
    for d in docs:
        await _enrich_comment(d)
    return docs


@api.post("/listings/{listing_id}/comments")
async def add_listing_comment(listing_id: str, body: CommentCreate, user: dict = Depends(get_current_user)):
    if not body.text.strip():
        raise HTTPException(status_code=400, detail="Comment cannot be empty")
    listing = await db.listings.find_one({"id": listing_id})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    c = Comment(listing_id=listing_id, user_id=user["id"], text=body.text.strip())
    await db.comments.insert_one(c.model_dump())
    doc = c.model_dump()
    await _enrich_comment(doc)
    return doc


@api.get("/requests/{req_id}/comments")
async def list_request_comments(req_id: str):
    docs = await db.comments.find({"request_id": req_id}, {"_id": 0}).sort("created_at", 1).to_list(500)
    for d in docs:
        await _enrich_comment(d)
    return docs


@api.post("/requests/{req_id}/comments")
async def add_request_comment(req_id: str, body: CommentCreate, user: dict = Depends(get_current_user)):
    if not body.text.strip():
        raise HTTPException(status_code=400, detail="Comment cannot be empty")
    r = await db.seed_requests.find_one({"id": req_id})
    if not r:
        raise HTTPException(status_code=404, detail="Request not found")
    c = Comment(request_id=req_id, user_id=user["id"], text=body.text.strip())
    await db.comments.insert_one(c.model_dump())
    doc = c.model_dump()
    await _enrich_comment(doc)
    return doc


@api.delete("/comments/{comment_id}")
async def delete_comment(comment_id: str, user: dict = Depends(get_current_user)):
    doc = await db.comments.find_one({"id": comment_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    if doc["user_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Not your comment")
    await db.comments.delete_one({"id": comment_id})
    return {"success": True}


# ---------- Leaderboard ----------
@api.get("/leaderboard")
async def leaderboard(month: Optional[str] = None):
    """Top 10 contributors for the given month (YYYY-MM). Defaults to current month."""
    if not month:
        now = datetime.now(timezone.utc)
        month = f"{now.year:04d}-{now.month:02d}"
    # Aggregate: count listings created this month by user, weighted by native/rare
    pipeline = [
        {"$match": {"created_at": {"$regex": f"^{month}"}}},
        {
            "$group": {
                "_id": "$user_id",
                "total_listings": {"$sum": 1},
                "native_count": {"$sum": {"$cond": ["$is_native", 1, 0]}},
                "rare_count": {"$sum": {"$cond": ["$is_rare", 1, 0]}},
            }
        },
        {
            "$addFields": {
                "score": {
                    "$add": [
                        "$total_listings",
                        {"$multiply": ["$native_count", 2]},
                        {"$multiply": ["$rare_count", 3]},
                    ]
                }
            }
        },
        {"$sort": {"score": -1}},
        {"$limit": 10},
    ]
    results = await db.listings.aggregate(pipeline).to_list(10)
    enriched = []
    for i, r in enumerate(results):
        u = await db.users.find_one({"id": r["_id"]}, {"_id": 0, "mobile": 0})
        enriched.append({
            "rank": i + 1,
            "user": u or {"name": "Unknown"},
            "user_id": r["_id"],
            "total_listings": r["total_listings"],
            "native_count": r["native_count"],
            "rare_count": r["rare_count"],
            "score": r["score"],
        })
    return {"month": month, "leaders": enriched}


# ---------- Stats ----------
@api.get("/stats")
async def stats():
    total_listings = await db.listings.count_documents({})
    total_users = await db.users.count_documents({})
    total_native = await db.listings.count_documents({"is_native": True})
    total_rare = await db.listings.count_documents({"is_rare": True})
    total_requests = await db.seed_requests.count_documents({})
    return {
        "total_listings": total_listings,
        "total_users": total_users,
        "total_native": total_native,
        "total_rare": total_rare,
        "total_requests": total_requests,
    }


@api.get("/users/{user_id}")
async def get_user(user_id: str):
    u = await db.users.find_one({"id": user_id}, {"_id": 0, "mobile": 0})
    if not u:
        raise HTTPException(status_code=404, detail="Not found")
    listings = await db.listings.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    requests_ = await db.seed_requests.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return {"user": u, "listings": listings, "requests": requests_}


app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
