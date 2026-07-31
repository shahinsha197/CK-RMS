from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.db import get_db
from app.models.models import Order, OrderStatus
from app.schemas.schemas import OrderOut

router = APIRouter(prefix="/kds", tags=["Kitchen Display System"])

@router.get("/orders", response_model=List[OrderOut])
def get_kds_orders(db: Session = Depends(get_db)):
    # KDS shows non-completed and non-cancelled orders or recently completed
    active_statuses = [
        OrderStatus.RECEIVED,
        OrderStatus.ACCEPTED,
        OrderStatus.PREPARING,
        OrderStatus.READY
    ]
    orders = db.query(Order).filter(Order.status.in_(active_statuses)).order_by(Order.created_at.asc()).all()
    return orders
