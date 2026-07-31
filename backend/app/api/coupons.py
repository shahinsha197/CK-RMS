from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.db import get_db
from app.core.deps import get_current_user, require_roles
from app.models.models import Coupon, User, RoleName
from app.schemas.schemas import CouponCreate, CouponUpdate, CouponOut

router = APIRouter(prefix="/coupons", tags=["Coupons & Discounts"])

@router.get("", response_model=List[CouponOut])
def list_coupons(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List all coupons (Admin/Manager see all; customers only see active unexpired ones)."""
    is_staff = current_user.role.name in [RoleName.ADMIN, RoleName.MANAGER, RoleName.CASHIER]
    if is_staff:
        return db.query(Coupon).order_by(Coupon.created_at.desc()).all()
    
    # Active coupons for customers
    now = datetime.now(timezone.utc)
    coupons = db.query(Coupon).filter(Coupon.is_active == True).all()
    valid_coupons = []
    for c in coupons:
        if c.expiry_date:
            exp = c.expiry_date.replace(tzinfo=timezone.utc) if c.expiry_date.tzinfo is None else c.expiry_date
            if exp < now:
                continue
        valid_coupons.append(c)
    return valid_coupons

@router.post("", response_model=CouponOut)
def create_coupon(
    coupon_in: CouponCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([RoleName.ADMIN, RoleName.MANAGER]))
):
    code_upper = coupon_in.code.strip().upper()
    existing = db.query(Coupon).filter(Coupon.code == code_upper).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Coupon code '{code_upper}' already exists")

    new_coupon = Coupon(
        code=code_upper,
        discount_type=coupon_in.discount_type,
        discount_value=coupon_in.discount_value,
        min_order_amount=coupon_in.min_order_amount,
        is_active=coupon_in.is_active,
        expiry_date=coupon_in.expiry_date
    )
    db.add(new_coupon)
    db.commit()
    db.refresh(new_coupon)
    return new_coupon

@router.put("/{coupon_id}", response_model=CouponOut)
def update_coupon(
    coupon_id: int,
    coupon_in: CouponUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([RoleName.ADMIN, RoleName.MANAGER]))
):
    coupon = db.query(Coupon).filter(Coupon.id == coupon_id).first()
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found")

    if coupon_in.code is not None:
        code_upper = coupon_in.code.strip().upper()
        existing = db.query(Coupon).filter(Coupon.code == code_upper, Coupon.id != coupon_id).first()
        if existing:
            raise HTTPException(status_code=400, detail=f"Coupon code '{code_upper}' is used by another coupon")
        coupon.code = code_upper

    if coupon_in.discount_type is not None:
        coupon.discount_type = coupon_in.discount_type
    if coupon_in.discount_value is not None:
        coupon.discount_value = coupon_in.discount_value
    if coupon_in.min_order_amount is not None:
        coupon.min_order_amount = coupon_in.min_order_amount
    if coupon_in.is_active is not None:
        coupon.is_active = coupon_in.is_active
    if coupon_in.expiry_date is not None:
        coupon.expiry_date = coupon_in.expiry_date

    db.commit()
    db.refresh(coupon)
    return coupon

@router.delete("/{coupon_id}")
def delete_coupon(
    coupon_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([RoleName.ADMIN, RoleName.MANAGER]))
):
    coupon = db.query(Coupon).filter(Coupon.id == coupon_id).first()
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found")

    db.delete(coupon)
    db.commit()
    return {"message": "Coupon deleted successfully"}

@router.post("/validate/{code}")
def validate_coupon(
    code: str,
    order_amount: float = 0.0,
    db: Session = Depends(get_db)
):
    code_upper = code.strip().upper()
    coupon = db.query(Coupon).filter(Coupon.code == code_upper, Coupon.is_active == True).first()
    if not coupon:
        raise HTTPException(status_code=400, detail="Invalid or expired coupon code")

    if coupon.expiry_date:
        now = datetime.now(timezone.utc)
        exp = coupon.expiry_date.replace(tzinfo=timezone.utc) if coupon.expiry_date.tzinfo is None else coupon.expiry_date
        if exp < now:
            raise HTTPException(status_code=400, detail="Coupon code has expired")

    if order_amount < coupon.min_order_amount:
        raise HTTPException(
            status_code=400,
            detail=f"Minimum order amount of ₹{coupon.min_order_amount:.2f} required for this coupon"
        )

    # Calculate discount
    discount_amount = 0.0
    if coupon.discount_type == "percentage":
        discount_amount = (order_amount * coupon.discount_value) / 100.0
    else:
        discount_amount = coupon.discount_value

    discount_amount = min(discount_amount, order_amount)

    return {
        "valid": True,
        "code": coupon.code,
        "discount_type": coupon.discount_type,
        "discount_value": coupon.discount_value,
        "discount_amount": discount_amount,
        "message": f"Coupon {coupon.code} applied successfully!"
    }
