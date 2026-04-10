from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId
import os
import logging
import bcrypt
import jwt
import secrets
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone, timedelta
from groq import Groq

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_ALGORITHM = "HS256"

def get_jwt_secret() -> str:
    return os.environ["JWT_SECRET"]

# Password hashing
def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))

# JWT Token Management
def create_access_token(user_id: str, email: str) -> str:
    payload = {"sub": user_id, "email": email, "exp": datetime.now(timezone.utc) + timedelta(hours=24), "type": "access"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {"sub": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=30), "type": "refresh"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

# Auth Helper
async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["id"] = str(user["_id"])
        del user["_id"]
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Create the main app
app = FastAPI(title="Concierge AI")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# ============== MODELS ==============

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    role: str

class KnowledgeBaseItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    question: str
    answer: str
    category: str = "general"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class KnowledgeBaseCreate(BaseModel):
    question: str
    answer: str
    category: str = "general"

class AppointmentCreate(BaseModel):
    customer_name: str
    customer_phone: str
    customer_email: Optional[str] = None
    channel: Literal["whatsapp", "instagram", "manual"]
    service: str
    scheduled_at: datetime
    notes: Optional[str] = None

class AppointmentResponse(BaseModel):
    id: str
    customer_name: str
    customer_phone: str
    customer_email: Optional[str]
    channel: str
    service: str
    scheduled_at: datetime
    status: str
    notes: Optional[str]
    reminder_24h_sent: bool
    reminder_1h_sent: bool
    created_at: datetime

class MessageCreate(BaseModel):
    conversation_id: str
    content: str
    sender: Literal["user", "ai", "admin"]

class ConversationResponse(BaseModel):
    id: str
    customer_name: str
    customer_phone: str
    channel: str
    status: str
    needs_handoff: bool
    last_message: Optional[str]
    last_message_at: Optional[datetime]
    created_at: datetime

class SettingsUpdate(BaseModel):
    auto_reply_enabled: Optional[bool] = None
    business_name: Optional[str] = None
    business_hours: Optional[str] = None
    business_location: Optional[str] = None
    business_phone: Optional[str] = None

class WebhookMessage(BaseModel):
    phone: str
    name: str
    message: str
    channel: Literal["whatsapp", "instagram"]

# ============== AUTH ROUTES ==============

@api_router.post("/auth/register")
async def register(user: UserCreate, response: Response):
    email = user.email.lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed = hash_password(user.password)
    user_doc = {
        "email": email,
        "password_hash": hashed,
        "name": user.name,
        "role": "user",
        "created_at": datetime.now(timezone.utc)
    }
    result = await db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)
    
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=900, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    return {"id": user_id, "email": email, "name": user.name, "role": "user"}

@api_router.post("/auth/login")
async def login(user: UserLogin, request: Request, response: Response):
    email = user.email.lower()
    
    # Check brute force protection
    client_ip = request.client.host
    identifier = f"{client_ip}:{email}"
    attempts = await db.login_attempts.find_one({"identifier": identifier})
    
    if attempts and attempts.get("count", 0) >= 5:
        lockout_time = attempts.get("last_attempt", datetime.now(timezone.utc))
        if datetime.now(timezone.utc) - lockout_time < timedelta(minutes=15):
            raise HTTPException(status_code=429, detail="Too many failed attempts. Try again later.")
        else:
            await db.login_attempts.delete_one({"identifier": identifier})
    
    db_user = await db.users.find_one({"email": email})
    if not db_user or not verify_password(user.password, db_user["password_hash"]):
        # Increment failed attempts
        await db.login_attempts.update_one(
            {"identifier": identifier},
            {"$inc": {"count": 1}, "$set": {"last_attempt": datetime.now(timezone.utc)}},
            upsert=True
        )
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Clear failed attempts on success
    await db.login_attempts.delete_one({"identifier": identifier})
    
    user_id = str(db_user["_id"])
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=900, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    return {"id": user_id, "email": db_user["email"], "name": db_user["name"], "role": db_user["role"]}

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"message": "Logged out"}

@api_router.get("/auth/me")
async def get_me(user: dict = Depends(get_current_user)):
    return user

@api_router.post("/auth/refresh")
async def refresh_token(request: Request, response: Response):
    refresh = request.cookies.get("refresh_token")
    if not refresh:
        raise HTTPException(status_code=401, detail="No refresh token")
    try:
        payload = jwt.decode(refresh, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        
        user_id = str(user["_id"])
        access_token = create_access_token(user_id, user["email"])
        response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=900, path="/")
        
        return {"message": "Token refreshed"}
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Refresh token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ============== KNOWLEDGE BASE ROUTES ==============

@api_router.get("/knowledge-base", response_model=List[KnowledgeBaseItem])
async def get_knowledge_base(user: dict = Depends(get_current_user)):
    items = await db.knowledge_base.find({}, {"_id": 0}).to_list(1000)
    for item in items:
        if isinstance(item.get('created_at'), str):
            item['created_at'] = datetime.fromisoformat(item['created_at'])
        if isinstance(item.get('updated_at'), str):
            item['updated_at'] = datetime.fromisoformat(item['updated_at'])
    return items

@api_router.post("/knowledge-base", response_model=KnowledgeBaseItem)
async def create_knowledge_base_item(item: KnowledgeBaseCreate, user: dict = Depends(get_current_user)):
    kb_item = KnowledgeBaseItem(
        question=item.question,
        answer=item.answer,
        category=item.category
    )
    doc = kb_item.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    await db.knowledge_base.insert_one(doc)
    return kb_item

@api_router.put("/knowledge-base/{item_id}", response_model=KnowledgeBaseItem)
async def update_knowledge_base_item(item_id: str, item: KnowledgeBaseCreate, user: dict = Depends(get_current_user)):
    existing = await db.knowledge_base.find_one({"id": item_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Item not found")
    
    updated_at = datetime.now(timezone.utc)
    await db.knowledge_base.update_one(
        {"id": item_id},
        {"$set": {
            "question": item.question,
            "answer": item.answer,
            "category": item.category,
            "updated_at": updated_at.isoformat()
        }}
    )
    
    updated = await db.knowledge_base.find_one({"id": item_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    if isinstance(updated.get('updated_at'), str):
        updated['updated_at'] = datetime.fromisoformat(updated['updated_at'])
    return updated

@api_router.delete("/knowledge-base/{item_id}")
async def delete_knowledge_base_item(item_id: str, user: dict = Depends(get_current_user)):
    result = await db.knowledge_base.delete_one({"id": item_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Item not found")
    return {"message": "Deleted"}

# ============== APPOINTMENTS ROUTES ==============

@api_router.get("/appointments", response_model=List[AppointmentResponse])
async def get_appointments(user: dict = Depends(get_current_user)):
    appointments = await db.appointments.find({}, {"_id": 0}).to_list(1000)
    for apt in appointments:
        if isinstance(apt.get('scheduled_at'), str):
            apt['scheduled_at'] = datetime.fromisoformat(apt['scheduled_at'])
        if isinstance(apt.get('created_at'), str):
            apt['created_at'] = datetime.fromisoformat(apt['created_at'])
    return appointments

@api_router.post("/appointments", response_model=AppointmentResponse)
async def create_appointment(apt: AppointmentCreate, user: dict = Depends(get_current_user)):
    apt_doc = {
        "id": str(uuid.uuid4()),
        "customer_name": apt.customer_name,
        "customer_phone": apt.customer_phone,
        "customer_email": apt.customer_email,
        "channel": apt.channel,
        "service": apt.service,
        "scheduled_at": apt.scheduled_at.isoformat(),
        "status": "confirmed",
        "notes": apt.notes,
        "reminder_24h_sent": False,
        "reminder_1h_sent": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.appointments.insert_one(apt_doc)
    apt_doc['scheduled_at'] = datetime.fromisoformat(apt_doc['scheduled_at'])
    apt_doc['created_at'] = datetime.fromisoformat(apt_doc['created_at'])
    return apt_doc

@api_router.put("/appointments/{apt_id}/status")
async def update_appointment_status(apt_id: str, status: str, user: dict = Depends(get_current_user)):
    result = await db.appointments.update_one(
        {"id": apt_id},
        {"$set": {"status": status}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return {"message": "Status updated"}

@api_router.delete("/appointments/{apt_id}")
async def cancel_appointment(apt_id: str, user: dict = Depends(get_current_user)):
    result = await db.appointments.update_one(
        {"id": apt_id},
        {"$set": {"status": "cancelled"}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return {"message": "Appointment cancelled"}

# ============== CONVERSATIONS ROUTES ==============

@api_router.get("/conversations", response_model=List[ConversationResponse])
async def get_conversations(user: dict = Depends(get_current_user)):
    conversations = await db.conversations.find({}, {"_id": 0}).to_list(1000)
    for conv in conversations:
        if isinstance(conv.get('last_message_at'), str):
            conv['last_message_at'] = datetime.fromisoformat(conv['last_message_at'])
        if isinstance(conv.get('created_at'), str):
            conv['created_at'] = datetime.fromisoformat(conv['created_at'])
    return sorted(conversations, key=lambda x: x.get('last_message_at') or x.get('created_at'), reverse=True)

@api_router.get("/conversations/{conv_id}")
async def get_conversation(conv_id: str, user: dict = Depends(get_current_user)):
    conversation = await db.conversations.find_one({"id": conv_id}, {"_id": 0})
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    messages = await db.messages.find({"conversation_id": conv_id}, {"_id": 0}).to_list(1000)
    for msg in messages:
        if isinstance(msg.get('created_at'), str):
            msg['created_at'] = datetime.fromisoformat(msg['created_at'])
    
    if isinstance(conversation.get('last_message_at'), str):
        conversation['last_message_at'] = datetime.fromisoformat(conversation['last_message_at'])
    if isinstance(conversation.get('created_at'), str):
        conversation['created_at'] = datetime.fromisoformat(conversation['created_at'])
    
    return {"conversation": conversation, "messages": sorted(messages, key=lambda x: x.get('created_at'))}

@api_router.post("/conversations/{conv_id}/messages")
async def send_message(conv_id: str, msg: MessageCreate, user: dict = Depends(get_current_user)):
    conversation = await db.conversations.find_one({"id": conv_id})
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    message_doc = {
        "id": str(uuid.uuid4()),
        "conversation_id": conv_id,
        "content": msg.content,
        "sender": msg.sender,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.messages.insert_one(message_doc)
    
    # Update conversation
    await db.conversations.update_one(
        {"id": conv_id},
        {"$set": {
            "last_message": msg.content,
            "last_message_at": message_doc["created_at"],
            "needs_handoff": False if msg.sender == "admin" else conversation.get("needs_handoff", False)
        }}
    )
    
    return {"message": "Message sent", "id": message_doc["id"]}

@api_router.put("/conversations/{conv_id}/handoff")
async def toggle_handoff(conv_id: str, needs_handoff: bool, user: dict = Depends(get_current_user)):
    result = await db.conversations.update_one(
        {"id": conv_id},
        {"$set": {"needs_handoff": needs_handoff}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return {"message": "Handoff status updated"}

# ============== SETTINGS ROUTES ==============

@api_router.get("/settings")
async def get_settings(user: dict = Depends(get_current_user)):
    settings = await db.settings.find_one({"type": "global"}, {"_id": 0})
    if not settings:
        settings = {
            "type": "global",
            "auto_reply_enabled": True,
            "business_name": "My Business",
            "business_hours": "Mon-Fri 9AM-6PM",
            "business_location": "123 Main St",
            "business_phone": "+1234567890"
        }
        await db.settings.insert_one(settings)
    return settings

@api_router.put("/settings")
async def update_settings(settings: SettingsUpdate, user: dict = Depends(get_current_user)):
    update_data = {k: v for k, v in settings.model_dump().items() if v is not None}
    await db.settings.update_one(
        {"type": "global"},
        {"$set": update_data},
        upsert=True
    )
    return {"message": "Settings updated"}

# ============== DASHBOARD STATS ==============

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(user: dict = Depends(get_current_user)):
    total_conversations = await db.conversations.count_documents({})
    pending_handoffs = await db.conversations.count_documents({"needs_handoff": True})
    
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    upcoming_appointments = await db.appointments.count_documents({
        "scheduled_at": {"$gte": today.isoformat()},
        "status": {"$ne": "cancelled"}
    })
    
    active_conversations = await db.conversations.count_documents({"status": "active"})
    
    return {
        "total_conversations": total_conversations,
        "pending_handoffs": pending_handoffs,
        "upcoming_appointments": upcoming_appointments,
        "active_conversations": active_conversations
    }

# ============== WEBHOOK ENDPOINTS (MOCK) ==============

@api_router.post("/webhook/whatsapp")
async def whatsapp_webhook(msg: WebhookMessage):
    """Mock WhatsApp webhook - receives messages and generates AI responses"""
    return await process_incoming_message(msg)

@api_router.post("/webhook/instagram")
async def instagram_webhook(msg: WebhookMessage):
    """Mock Instagram webhook - receives messages and generates AI responses"""
    return await process_incoming_message(msg)

async def process_incoming_message(msg: WebhookMessage):
    """Process incoming message from any channel"""
    # Check settings
    settings = await db.settings.find_one({"type": "global"})
    auto_reply = settings.get("auto_reply_enabled", True) if settings else True
    
    # Find or create conversation
    conversation = await db.conversations.find_one({"customer_phone": msg.phone})
    if not conversation:
        conversation = {
            "id": str(uuid.uuid4()),
            "customer_name": msg.name,
            "customer_phone": msg.phone,
            "channel": msg.channel,
            "status": "active",
            "needs_handoff": False,
            "last_message": msg.message,
            "last_message_at": datetime.now(timezone.utc).isoformat(),
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.conversations.insert_one(conversation)
    else:
        await db.conversations.update_one(
            {"id": conversation["id"]},
            {"$set": {
                "last_message": msg.message,
                "last_message_at": datetime.now(timezone.utc).isoformat(),
                "status": "active"
            }}
        )
    
    conv_id = conversation["id"]
    
    # Store incoming message
    user_message = {
        "id": str(uuid.uuid4()),
        "conversation_id": conv_id,
        "content": msg.message,
        "sender": "user",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.messages.insert_one(user_message)
    
    if not auto_reply:
        return {"status": "received", "auto_reply": False}
    
    # Generate AI response
    ai_response = await generate_ai_response(msg.message, conv_id)
    
    # Store AI response
    ai_message = {
        "id": str(uuid.uuid4()),
        "conversation_id": conv_id,
        "content": ai_response["response"],
        "sender": "ai",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.messages.insert_one(ai_message)
    
    # Update conversation
    await db.conversations.update_one(
        {"id": conv_id},
        {"$set": {
            "last_message": ai_response["response"],
            "last_message_at": ai_message["created_at"],
            "needs_handoff": ai_response["needs_handoff"]
        }}
    )
    
    return {
        "status": "processed",
        "response": ai_response["response"],
        "needs_handoff": ai_response["needs_handoff"]
    }

async def generate_ai_response(user_message: str, conversation_id: str) -> dict:
    """Generate AI response using Groq"""
    try:
        # Get knowledge base
        kb_items = await db.knowledge_base.find({}, {"_id": 0}).to_list(100)
        kb_context = "\n".join([f"Q: {item['question']}\nA: {item['answer']}" for item in kb_items])
        
        # Get business settings
        settings = await db.settings.find_one({"type": "global"}, {"_id": 0})
        business_info = ""
        if settings:
            business_info = f"""
Business Name: {settings.get('business_name', 'Our Business')}
Business Hours: {settings.get('business_hours', 'Mon-Fri 9AM-6PM')}
Location: {settings.get('business_location', 'Contact us for address')}
Phone: {settings.get('business_phone', 'Contact us')}
"""
        
        # Get conversation history
        messages = await db.messages.find({"conversation_id": conversation_id}, {"_id": 0}).to_list(10)
        history = "\n".join([f"{'Customer' if m['sender'] == 'user' else 'Assistant'}: {m['content']}" for m in messages[-6:]])
        
        # Get conversation info for booking
        conversation = await db.conversations.find_one({"id": conversation_id}, {"_id": 0})
        customer_name = conversation.get("customer_name", "Customer") if conversation else "Customer"
        customer_phone = conversation.get("customer_phone", "") if conversation else ""
        channel = conversation.get("channel", "whatsapp") if conversation else "whatsapp"
        
        # Get existing appointments to check availability
        existing_appointments = await db.appointments.find(
            {"status": {"$ne": "cancelled"}},
            {"_id": 0, "scheduled_at": 1, "service": 1, "customer_name": 1}
        ).to_list(100)
        
        booked_slots = []
        for apt in existing_appointments:
            try:
                apt_dt = datetime.fromisoformat(apt['scheduled_at'].replace('Z', '+00:00'))
                booked_slots.append(f"- {apt_dt.strftime('%Y-%m-%d')} at {apt_dt.strftime('%H:%M')} ({apt.get('service', 'Service')})")
            except:
                pass
        
        booked_slots_text = "\n".join(booked_slots) if booked_slots else "No appointments booked yet."
        
        system_prompt = f"""You are a helpful business concierge assistant that can book appointments automatically.

Business Information:
{business_info}

Knowledge Base (FAQ):
{kb_context}

ALREADY BOOKED APPOINTMENTS (NOT AVAILABLE):
{booked_slots_text}

CRITICAL BOOKING RULES:
1. NEVER book an appointment at a time that is already booked (see list above)
2. If the requested time is taken, suggest the nearest available time (1 hour before or after)
3. When booking is possible, include this exact command at the END of your response:
   [BOOK: service="SERVICE_NAME", date="YYYY-MM-DD", time="HH:MM"]

Examples:
- Customer: "I want a consultation tomorrow at 2pm" (today is 2026-04-10, and 14:00 is FREE)
  Your response must end with: [BOOK: service="Consultation", date="2026-04-11", time="14:00"]

- Customer: "Book me for April 20 at 3pm" (but 15:00 is ALREADY BOOKED)
  Response: "I'm sorry, but 3pm on April 20 is already booked. Would you like 2pm or 4pm instead?"
  (DO NOT include [BOOK:...] until customer confirms new time)

Available services: Consultation, Standard Service, Premium Package, Follow-up
Business hours: 9:00 to 18:00 (don't book outside these hours)

Current date: {datetime.now(timezone.utc).strftime('%Y-%m-%d')}
Current year: 2026
Customer name: {customer_name}

Rules:
1. Check the ALREADY BOOKED list before booking - NEVER double-book
2. If time is taken, suggest alternatives
3. If service not specified, default to "Consultation"
4. Convert time to 24h format (2pm = 14:00, 3pm = 15:00)
5. Be friendly and confirm the booking details
6. If you cannot answer, start with [HANDOFF_NEEDED]

Recent conversation:
{history}"""

Examples:
- Customer: "I want a consultation tomorrow at 2pm" (today is 2026-04-10)
  Your response must end with: [BOOK: service="Consultation", date="2026-04-11", time="14:00"]

- Customer: "Book me for April 20 at 3pm"  
  Your response must end with: [BOOK: service="Consultation", date="2026-04-20", time="15:00"]

- Customer: "Quero marcar para dia 15 às 10h"
  Your response must end with: [BOOK: service="Consultation", date="2026-04-15", time="10:00"]

Available services: Consultation, Standard Service, Premium Package, Follow-up

Current date: {datetime.now(timezone.utc).strftime('%Y-%m-%d')}
Current year: 2026
Customer name: {customer_name}

Rules:
1. ALWAYS include [BOOK:...] when customer provides date and time for booking
2. If service not specified, default to "Consultation"
3. Convert time to 24h format (2pm = 14:00, 3pm = 15:00)
4. Be friendly and confirm the booking details
5. If you cannot answer, start with [HANDOFF_NEEDED]

Recent conversation:
{history}"""

        # Use Groq API
        api_key = os.environ.get("GROQ_API_KEY")
        if not api_key:
            logger.error("GROQ_API_KEY not set")
            return {
                "response": "AI service is not configured. A team member will assist you shortly.",
                "needs_handoff": True
            }
        
        client = Groq(api_key=api_key)
        
        chat_completion = client.chat.completions.create(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_message}
            ],
            model="llama-3.3-70b-versatile",
            max_tokens=1024,
            temperature=0.5
        )
        
        response_text = chat_completion.choices[0].message.content
        logger.info(f"AI Response: {response_text}")
        
        # Check for booking command - more flexible regex
        import re
        booking_match = re.search(r'\[BOOK:\s*service="([^"]+)",\s*date="(\d{4}-\d{2}-\d{2})",\s*time="(\d{2}:\d{2})"\]', response_text, re.IGNORECASE)
        
        if booking_match and customer_phone:
            service = booking_match.group(1)
            date_str = booking_match.group(2)
            time_str = booking_match.group(3)
            
            try:
                # Create the appointment
                scheduled_dt = datetime.fromisoformat(f"{date_str}T{time_str}:00")
                
                # Double-check availability before booking
                start_of_slot = scheduled_dt - timedelta(minutes=30)
                end_of_slot = scheduled_dt + timedelta(minutes=30)
                
                existing = await db.appointments.find_one({
                    "scheduled_at": {
                        "$gte": start_of_slot.isoformat(),
                        "$lte": end_of_slot.isoformat()
                    },
                    "status": {"$ne": "cancelled"}
                })
                
                if existing:
                    logger.warning(f"⚠️ Slot conflict detected for {date_str} at {time_str} - not booking")
                    # Remove the booking command but add conflict note
                    response_text = re.sub(r'\[BOOK:[^\]]+\]', '', response_text, flags=re.IGNORECASE).strip()
                    response_text += "\n\n(Note: This time slot appears to be already booked. Please choose a different time.)"
                else:
                    apt_doc = {
                        "id": str(uuid.uuid4()),
                        "customer_name": customer_name,
                        "customer_phone": customer_phone,
                        "customer_email": None,
                        "channel": channel,
                        "service": service,
                        "scheduled_at": scheduled_dt.isoformat(),
                        "status": "confirmed",
                        "notes": "Booked via AI assistant",
                        "reminder_24h_sent": False,
                        "reminder_1h_sent": False,
                        "created_at": datetime.now(timezone.utc).isoformat()
                    }
                    await db.appointments.insert_one(apt_doc)
                    logger.info(f"✅ Auto-booked appointment for {customer_name}: {service} on {date_str} at {time_str}")
                    
                    # Remove the booking command from response
                    response_text = re.sub(r'\[BOOK:[^\]]+\]', '', response_text, flags=re.IGNORECASE).strip()
                
            except Exception as e:
                logger.error(f"Failed to auto-book appointment: {e}")
        else:
            logger.info(f"No booking command found in response")
        
        needs_handoff = "[HANDOFF_NEEDED]" in response_text
        clean_response = response_text.replace("[HANDOFF_NEEDED]", "").strip()
        
        return {"response": clean_response, "needs_handoff": needs_handoff}
        
    except Exception as e:
        logger.error(f"AI generation error: {e}")
        return {
            "response": "I apologize, but I'm having trouble processing your request. A team member will assist you shortly.",
            "needs_handoff": True
        }

# ============== MOCK CALENDAR ENDPOINTS ==============

@api_router.get("/calendar/slots")
async def get_available_slots(date: str, user: dict = Depends(get_current_user)):
    """Mock calendar - returns available time slots for a given date"""
    # Generate mock available slots
    slots = []
    base_times = ["09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00"]
    
    for time in base_times:
        slots.append({
            "time": time,
            "available": True
        })
    
    return {"date": date, "slots": slots}

# ============== REMINDERS ENDPOINT ==============

@api_router.get("/reminders/pending")
async def get_pending_reminders(user: dict = Depends(get_current_user)):
    """Get appointments that need reminders sent"""
    now = datetime.now(timezone.utc)
    
    # 24h reminder window (appointments in 23-25 hours)
    reminder_24h_start = now + timedelta(hours=23)
    reminder_24h_end = now + timedelta(hours=25)
    
    # 1h reminder window (appointments in 55-65 minutes)
    reminder_1h_start = now + timedelta(minutes=55)
    reminder_1h_end = now + timedelta(minutes=65)
    
    pending_24h = await db.appointments.find({
        "scheduled_at": {"$gte": reminder_24h_start.isoformat(), "$lte": reminder_24h_end.isoformat()},
        "status": "confirmed",
        "reminder_24h_sent": False
    }, {"_id": 0}).to_list(100)
    
    pending_1h = await db.appointments.find({
        "scheduled_at": {"$gte": reminder_1h_start.isoformat(), "$lte": reminder_1h_end.isoformat()},
        "status": "confirmed",
        "reminder_1h_sent": False
    }, {"_id": 0}).to_list(100)
    
    return {
        "pending_24h_reminders": pending_24h,
        "pending_1h_reminders": pending_1h
    }

@api_router.post("/reminders/send/{apt_id}")
async def send_reminder(apt_id: str, reminder_type: str, user: dict = Depends(get_current_user)):
    """Mark reminder as sent (mock - in production would send via WhatsApp/Instagram)"""
    apt = await db.appointments.find_one({"id": apt_id})
    if not apt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    
    if reminder_type == "24h":
        await db.appointments.update_one({"id": apt_id}, {"$set": {"reminder_24h_sent": True}})
    elif reminder_type == "1h":
        await db.appointments.update_one({"id": apt_id}, {"$set": {"reminder_1h_sent": True}})
    else:
        raise HTTPException(status_code=400, detail="Invalid reminder type")
    
    # In production, this would send a message via the appropriate channel
    logger.info(f"Reminder ({reminder_type}) sent for appointment {apt_id} to {apt['customer_phone']}")
    
    return {"message": f"{reminder_type} reminder marked as sent", "appointment_id": apt_id}

# ============== AI TEST ENDPOINT ==============

@api_router.post("/ai/test")
async def test_ai_connection(user: dict = Depends(get_current_user)):
    """Test the AI connection with a simple query"""
    try:
        api_key = os.environ.get("GROQ_API_KEY")
        if not api_key:
            return {"success": False, "error": "GROQ_API_KEY not configured"}
        
        client = Groq(api_key=api_key)
        
        chat_completion = client.chat.completions.create(
            messages=[
                {"role": "user", "content": "Say 'AI connection successful!' and nothing else."}
            ],
            model="llama-3.3-70b-versatile",
            max_tokens=50
        )
        
        response = chat_completion.choices[0].message.content
        
        return {"success": True, "response": response}
    except Exception as e:
        logger.error(f"AI test error: {e}")
        return {"success": False, "error": str(e)}

# ============== STARTUP ==============

@app.on_event("startup")
async def startup():
    # Create indexes
    await db.users.create_index("email", unique=True)
    await db.login_attempts.create_index("identifier")
    await db.conversations.create_index("customer_phone")
    await db.messages.create_index("conversation_id")
    await db.appointments.create_index("scheduled_at")
    
    # Seed admin
    await seed_admin()
    
    # Seed sample data
    await seed_sample_data()
    
    # Write test credentials
    await write_test_credentials()

async def seed_admin():
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@concierge.ai")
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        hashed = hash_password(admin_password)
        await db.users.insert_one({
            "email": admin_email,
            "password_hash": hashed,
            "name": "Admin",
            "role": "admin",
            "created_at": datetime.now(timezone.utc)
        })
        logger.info(f"Admin user created: {admin_email}")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_password)}}
        )
        logger.info(f"Admin password updated: {admin_email}")

async def seed_sample_data():
    """Seed sample conversations and knowledge base if empty"""
    # Sample knowledge base
    kb_count = await db.knowledge_base.count_documents({})
    if kb_count == 0:
        sample_kb = [
            {"id": str(uuid.uuid4()), "question": "What are your business hours?", "answer": "We are open Monday to Friday, 9 AM to 6 PM.", "category": "hours", "created_at": datetime.now(timezone.utc).isoformat(), "updated_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "question": "Where are you located?", "answer": "We are located at 123 Main Street, Downtown.", "category": "location", "created_at": datetime.now(timezone.utc).isoformat(), "updated_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "question": "What services do you offer?", "answer": "We offer consultation, standard service, and premium packages. Contact us for detailed pricing.", "category": "services", "created_at": datetime.now(timezone.utc).isoformat(), "updated_at": datetime.now(timezone.utc).isoformat()},
            {"id": str(uuid.uuid4()), "question": "How can I book an appointment?", "answer": "You can book an appointment by messaging us with your preferred date and time, or call us directly.", "category": "booking", "created_at": datetime.now(timezone.utc).isoformat(), "updated_at": datetime.now(timezone.utc).isoformat()},
        ]
        await db.knowledge_base.insert_many(sample_kb)
        logger.info("Sample knowledge base seeded")
    
    # Sample conversations
    conv_count = await db.conversations.count_documents({})
    if conv_count == 0:
        sample_convs = [
            {
                "id": str(uuid.uuid4()),
                "customer_name": "Sarah Johnson",
                "customer_phone": "+1234567001",
                "channel": "whatsapp",
                "status": "active",
                "needs_handoff": False,
                "last_message": "Thanks for the info!",
                "last_message_at": (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat(),
                "created_at": (datetime.now(timezone.utc) - timedelta(days=2)).isoformat()
            },
            {
                "id": str(uuid.uuid4()),
                "customer_name": "Mike Chen",
                "customer_phone": "+1234567002",
                "channel": "instagram",
                "status": "active",
                "needs_handoff": True,
                "last_message": "I need help with a specific issue",
                "last_message_at": (datetime.now(timezone.utc) - timedelta(minutes=30)).isoformat(),
                "created_at": (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
            },
            {
                "id": str(uuid.uuid4()),
                "customer_name": "Emily Davis",
                "customer_phone": "+1234567003",
                "channel": "whatsapp",
                "status": "closed",
                "needs_handoff": False,
                "last_message": "Great, see you tomorrow!",
                "last_message_at": (datetime.now(timezone.utc) - timedelta(hours=5)).isoformat(),
                "created_at": (datetime.now(timezone.utc) - timedelta(days=3)).isoformat()
            }
        ]
        await db.conversations.insert_many(sample_convs)
        
        # Add sample messages for first conversation
        conv_id = sample_convs[0]["id"]
        sample_messages = [
            {"id": str(uuid.uuid4()), "conversation_id": conv_id, "content": "Hi, what are your business hours?", "sender": "user", "created_at": (datetime.now(timezone.utc) - timedelta(hours=2)).isoformat()},
            {"id": str(uuid.uuid4()), "conversation_id": conv_id, "content": "Hello! We are open Monday to Friday, 9 AM to 6 PM. How can I help you today?", "sender": "ai", "created_at": (datetime.now(timezone.utc) - timedelta(hours=2, minutes=-5)).isoformat()},
            {"id": str(uuid.uuid4()), "conversation_id": conv_id, "content": "Thanks for the info!", "sender": "user", "created_at": (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()},
        ]
        await db.messages.insert_many(sample_messages)
        logger.info("Sample conversations seeded")
    
    # Sample appointments
    apt_count = await db.appointments.count_documents({})
    if apt_count == 0:
        sample_apts = [
            {
                "id": str(uuid.uuid4()),
                "customer_name": "Sarah Johnson",
                "customer_phone": "+1234567001",
                "customer_email": "sarah@email.com",
                "channel": "whatsapp",
                "service": "Consultation",
                "scheduled_at": (datetime.now(timezone.utc) + timedelta(days=1, hours=10)).isoformat(),
                "status": "confirmed",
                "notes": "First time customer",
                "reminder_24h_sent": False,
                "reminder_1h_sent": False,
                "created_at": datetime.now(timezone.utc).isoformat()
            },
            {
                "id": str(uuid.uuid4()),
                "customer_name": "Emily Davis",
                "customer_phone": "+1234567003",
                "customer_email": None,
                "channel": "whatsapp",
                "service": "Standard Service",
                "scheduled_at": (datetime.now(timezone.utc) + timedelta(days=2, hours=14)).isoformat(),
                "status": "confirmed",
                "notes": None,
                "reminder_24h_sent": False,
                "reminder_1h_sent": False,
                "created_at": datetime.now(timezone.utc).isoformat()
            }
        ]
        await db.appointments.insert_many(sample_apts)
        logger.info("Sample appointments seeded")

async def write_test_credentials():
    """Write test credentials to file for testing agent"""
    import os
    os.makedirs("/app/memory", exist_ok=True)
    with open("/app/memory/test_credentials.md", "w") as f:
        f.write("""# Test Credentials

## Admin Account
- Email: admin@concierge.ai
- Password: admin123
- Role: admin

## Auth Endpoints
- POST /api/auth/login
- POST /api/auth/register
- POST /api/auth/logout
- GET /api/auth/me
- POST /api/auth/refresh
""")

# Include the router
app.include_router(api_router)

# CORS - must allow multiple origins for cookies to work
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
