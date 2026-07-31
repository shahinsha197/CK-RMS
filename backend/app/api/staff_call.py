from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.db import get_db
from app.models.models import Notification, User, RoleName
from app.schemas.schemas import StaffCallCreate, NotificationOut
from app.api.websockets import manager
from typing import List

router = APIRouter(prefix="/staff-call", tags=["Summon Staff"])

@router.post("", response_model=NotificationOut)
async def summon_staff(
    call_in: StaffCallCreate,
    db: Session = Depends(get_db)
):
    if not call_in.table_number.strip():
        raise HTTPException(status_code=400, detail="Table number is required to summon staff.")

    title = f"🔔 Staff Call: Table #{call_in.table_number}"
    message = f"Customer at Table #{call_in.table_number} requested staff assistance ({call_in.reason})."

    notification = Notification(
        role_target="staff",
        title=title,
        message=message,
        is_read=False
    )
    db.add(notification)
    db.commit()
    db.refresh(notification)

    # Broadcast WebSocket notification to all active POS/Staff screens
    await manager.broadcast({
        "type": "STAFF_SUMMONED",
        "table_number": call_in.table_number,
        "reason": call_in.reason,
        "notification": {
            "id": notification.id,
            "title": notification.title,
            "message": notification.message,
            "created_at": notification.created_at.isoformat()
        }
    }, channel="all")

    return notification
