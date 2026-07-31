from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.db import get_db
from app.core.deps import get_current_user
from app.models.models import Notification, User

router = APIRouter(prefix="/notifications", tags=["Notifications"])

@router.get("")
def get_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_role = current_user.role.name.value if hasattr(current_user.role.name, 'value') else current_user.role.name
    notes = db.query(Notification).filter(
        (Notification.user_id == current_user.id) | (Notification.role_target == user_role)
    ).order_by(Notification.created_at.desc()).limit(20).all()
    return notes

@router.put("/{notification_id}/read")
def mark_read(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    note = db.query(Notification).filter(Notification.id == notification_id).first()
    if note:
        note.is_read = True
        db.commit()
    return {"message": "Notification marked as read"}
