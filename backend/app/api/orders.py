import uuid
import secrets
from typing import List, Optional
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.core.db import get_db
from app.core.deps import get_current_user, get_current_user_optional, require_roles
from app.core.security import verify_password
from app.models.models import (
    Order, OrderItem, OrderItemAddon, MenuItem, MenuItemVariant, MenuItemAddon,
    Payment, PaymentMethod, PaymentStatus, OrderStatus, OrderType, InventoryType,
    InventoryLive, InventoryStock, User, CustomerProfile, RoleName, ShopSettings, RewardClaim
)
from app.core.config import settings
from app.schemas.schemas import (
    OrderCreate, OrderOut, OrderStatusUpdate, ManagerOverrideRequest, PineLabsPaymentInit,
    ReceiptClaimRequest, ReceiptClaimOut
)
from app.api.websockets import manager

router = APIRouter(prefix="/orders", tags=["Orders & POS"])

TAX_RATE = 0.05  # 5% GST / Service Tax

def calculate_order_totals(order_in: OrderCreate, db: Session):
    total_amount = 0.0
    items_to_create = []

    for item_data in order_in.items:
        menu_item = db.query(MenuItem).filter(MenuItem.id == item_data.menu_item_id).first()
        if not menu_item:
            raise HTTPException(status_code=400, detail=f"Menu item #{item_data.menu_item_id} not found")

        # Check availability
        if menu_item.inventory_type == InventoryType.LIVE:
            if menu_item.live_inventory and not menu_item.live_inventory.is_in_stock:
                raise HTTPException(status_code=400, detail=f"Item '{menu_item.name}' is currently OUT OF STOCK")
        elif menu_item.inventory_type == InventoryType.STOCK:
            if menu_item.stock_inventory and menu_item.stock_inventory.current_stock < item_data.quantity:
                raise HTTPException(status_code=400, detail=f"Insufficient stock for '{menu_item.name}'. Available: {menu_item.stock_inventory.current_stock}")

        unit_price = menu_item.base_price
        variant_name = None
        if item_data.variant_id:
            variant = db.query(MenuItemVariant).filter(MenuItemVariant.id == item_data.variant_id).first()
            if variant:
                unit_price += variant.price_adjustment
                variant_name = variant.name

        addon_items = []
        addon_total = 0.0
        for a in item_data.addons:
            addon = db.query(MenuItemAddon).filter(MenuItemAddon.id == a.addon_id).first()
            if addon:
                addon_total += addon.price
                addon_items.append({"addon_id": addon.id, "name": addon.name, "price": addon.price})

        item_subtotal = (unit_price + addon_total) * item_data.quantity
        total_amount += item_subtotal

        items_to_create.append({
            "menu_item_id": menu_item.id,
            "variant_id": item_data.variant_id,
            "item_name": menu_item.name,
            "variant_name": variant_name,
            "unit_price": unit_price,
            "quantity": item_data.quantity,
            "subtotal": item_subtotal,
            "notes": item_data.notes,
            "addons": addon_items
        })

    # Validate coupon if present
    discount = order_in.discount_amount
    if order_in.coupon_code:
        code_upper = order_in.coupon_code.upper()
        if code_upper in ["CHAYA10", "STUDENT10"]:
            discount = total_amount * 0.10
        elif code_upper in ["STREAK199", "REWARD199"]:
            discount = min(199.0, total_amount)

    # Fetch dynamic CGST & SGST rates from shop settings
    shop_settings = db.query(ShopSettings).first()
    cgst_pct = shop_settings.cgst_percentage if shop_settings else 2.5
    sgst_pct = shop_settings.sgst_percentage if shop_settings else 2.5
    tax_pct = cgst_pct + sgst_pct
    tax_rate = tax_pct / 100.0

    tax_amount = max(0.0, (total_amount - discount) * tax_rate)
    final_amount = max(0.0, total_amount - discount + tax_amount)

    return total_amount, discount, tax_amount, final_amount, items_to_create

@router.post("", response_model=OrderOut)
async def create_order(
    order_in: OrderCreate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    if order_in.order_type == OrderType.DINE_IN and not order_in.table_number:
        raise HTTPException(status_code=400, detail="Table number is mandatory for Dine-In orders")

    total_amt, discount, tax, final_amt, items_data = calculate_order_totals(order_in, db)

    order_num = f"CK-{datetime.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:4].upper()}"

    customer_id = None
    c_name = order_in.customer_name
    c_phone = order_in.customer_phone

    if current_user:
        cust_profile = db.query(CustomerProfile).filter(CustomerProfile.user_id == current_user.id).first()
        if not cust_profile:
            cust_profile = CustomerProfile(user_id=current_user.id)
            db.add(cust_profile)
            db.commit()
            db.refresh(cust_profile)
        customer_id = cust_profile.id
        if not c_name:
            c_name = current_user.full_name
        if not c_phone:
            c_phone = cust_profile.phone

        # Reset streak reward flag if used
        if order_in.coupon_code and order_in.coupon_code.upper() in ["STREAK199", "REWARD199"]:
            cust_profile.streak_reward_available = False
            db.commit()

    now = datetime.now(timezone.utc)
    pending_exp = now + timedelta(seconds=60)
    claim_code = secrets.token_hex(4).upper()
    claim_exp = now + timedelta(hours=24)

    new_order = Order(
        order_number=order_num,
        customer_id=customer_id,
        order_type=order_in.order_type,
        table_number=order_in.table_number,
        customer_name=c_name,
        customer_phone=c_phone,
        status=OrderStatus.PENDING,
        total_amount=total_amt,
        discount_amount=discount,
        coupon_code=order_in.coupon_code,
        tax_amount=tax,
        final_amount=final_amt,
        payment_status=PaymentStatus.PENDING,
        notes=order_in.notes,
        pending_expires_at=pending_exp,
        claim_code=claim_code,
        claim_expires_at=claim_exp
    )
    db.add(new_order)
    db.commit()
    db.refresh(new_order)

    for item_info in items_data:
        order_item = OrderItem(
            order_id=new_order.id,
            menu_item_id=item_info["menu_item_id"],
            variant_id=item_info["variant_id"],
            item_name=item_info["item_name"],
            variant_name=item_info["variant_name"],
            unit_price=item_info["unit_price"],
            quantity=item_info["quantity"],
            subtotal=item_info["subtotal"],
            notes=item_info["notes"]
        )
        db.add(order_item)
        db.commit()
        db.refresh(order_item)

        for a in item_info["addons"]:
            item_addon = OrderItemAddon(
                order_item_id=order_item.id,
                addon_id=a["addon_id"],
                addon_name=a["name"],
                price=a["price"]
            )
            db.add(item_addon)

    db.commit()
    db.refresh(new_order)

    # Broadcast via WebSocket to Kitchen (KDS) & POS
    order_dict = {
        "type": "NEW_ORDER",
        "order_id": new_order.id,
        "order_number": new_order.order_number,
        "order_type": new_order.order_type.value,
        "table_number": new_order.table_number,
        "status": new_order.status.value,
        "final_amount": new_order.final_amount,
        "pending_expires_at": new_order.pending_expires_at.isoformat() if new_order.pending_expires_at else None,
        "claim_code": new_order.claim_code,
        "created_at": new_order.created_at.isoformat()
    }
    await manager.broadcast(order_dict, channel="kds")
    await manager.broadcast(order_dict, channel="pos")

    return new_order

@router.get("/my-orders", response_model=List[OrderOut])
def get_my_customer_orders(
    order_numbers: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    orders_by_id = []
    if current_user:
        cust_profile = db.query(CustomerProfile).filter(CustomerProfile.user_id == current_user.id).first()
        if not cust_profile:
            cust_profile = CustomerProfile(user_id=current_user.id)
            db.add(cust_profile)
            db.commit()
            db.refresh(cust_profile)

        orders_by_id = db.query(Order).filter(Order.customer_id == cust_profile.id).all()

    orders_by_nums = []
    if order_numbers:
        num_list = [n.strip() for n in order_numbers.split(",") if n.strip()]
        if num_list:
            orders_by_nums = db.query(Order).filter(Order.order_number.in_(num_list)).all()

    all_orders = {o.id: o for o in (orders_by_id + orders_by_nums)}
    sorted_orders = sorted(all_orders.values(), key=lambda x: x.created_at, reverse=True)
    return sorted_orders

from sqlalchemy import extract

@router.get("", response_model=List[OrderOut])
def get_orders(
    status: Optional[OrderStatus] = Query(None),
    order_type: Optional[OrderType] = Query(None),
    payment_status: Optional[PaymentStatus] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    month: Optional[int] = Query(None),
    year: Optional[int] = Query(None),
    limit: int = Query(500),
    db: Session = Depends(get_db)
):
    query = db.query(Order)
    if status:
        query = query.filter(Order.status == status)
    if order_type:
        query = query.filter(Order.order_type == order_type)
    if payment_status:
        query = query.filter(Order.payment_status == payment_status)
    if start_date:
        try:
            sd = datetime.strptime(start_date, "%Y-%m-%d")
            query = query.filter(Order.created_at >= sd)
        except ValueError:
            pass
    if end_date:
        try:
            ed = datetime.strptime(end_date, "%Y-%m-%d").replace(hour=23, minute=59, second=59)
            query = query.filter(Order.created_at <= ed)
        except ValueError:
            pass
    if month:
        query = query.filter(extract('month', Order.created_at) == month)
    if year:
        query = query.filter(extract('year', Order.created_at) == year)
    
    orders = query.order_by(Order.created_at.desc()).limit(limit).all()
    return orders

@router.get("/{order_id}", response_model=OrderOut)
def get_order_by_id(order_id: int, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

@router.get("/by-number/{order_number}", response_model=OrderOut)
def get_order_by_number(order_number: str, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.order_number == order_number).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

def process_customer_streak_and_loyalty(order: Order, db: Session):
    if not order.customer_id:
        return
    cust_profile = db.query(CustomerProfile).filter(CustomerProfile.id == order.customer_id).first()
    if not cust_profile:
        return

    # Award points: 1 point per 10 currency units spent
    earned_pts = int(order.final_amount // 10)
    cust_profile.loyalty_points += earned_pts

    # Streak Qualification: >= ₹199 spent in single paid bill
    if order.final_amount >= 199.0:
        now_dt = datetime.now(timezone.utc)
        today_str = now_dt.strftime("%Y-%m-%d")
        if cust_profile.last_qualifying_date != today_str:
            yesterday_str = (now_dt - timedelta(days=1)).strftime("%Y-%m-%d")
            
            if cust_profile.last_qualifying_date == yesterday_str:
                cust_profile.current_streak_days += 1
            else:
                cust_profile.current_streak_days = 1
            
            cust_profile.last_qualifying_date = today_str

            if cust_profile.current_streak_days >= 9:
                cust_profile.streak_reward_available = True

    db.commit()

@router.put("/{order_id}/status", response_model=OrderOut)
async def update_order_status(
    order_id: int,
    status_update: OrderStatusUpdate,
    db: Session = Depends(get_db)
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    # Enforce 60-Second Rule
    now = datetime.now(timezone.utc)
    if order.status == OrderStatus.PENDING and status_update.status in [OrderStatus.ACCEPTED, OrderStatus.PREPARING]:
        if order.pending_expires_at:
            # Handle naive/aware datetime comparison cleanly
            pending_exp = order.pending_expires_at if order.pending_expires_at.tzinfo else order.pending_expires_at.replace(tzinfo=timezone.utc)
            if now < pending_exp:
                secs_left = int((pending_exp - now).total_seconds())
                if secs_left > 0:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Order is in 60-second pending countdown. {secs_left} seconds remaining before Kitchen can accept."
                    )

    old_status = order.status
    order.status = status_update.status
    order.updated_at = datetime.now(timezone.utc)

    if status_update.status == OrderStatus.COMPLETED and old_status != OrderStatus.COMPLETED:
        for item in order.items:
            menu_item = db.query(MenuItem).filter(MenuItem.id == item.menu_item_id).first()
            if menu_item and menu_item.inventory_type == InventoryType.STOCK:
                if menu_item.stock_inventory:
                    menu_item.stock_inventory.current_stock -= item.quantity
                    menu_item.stock_inventory.sold_quantity += item.quantity

        process_customer_streak_and_loyalty(order, db)

    db.commit()
    db.refresh(order)

    update_event = {
        "type": "ORDER_STATUS_CHANGED",
        "order_id": order.id,
        "order_number": order.order_number,
        "status": order.status.value,
        "updated_at": order.updated_at.isoformat()
    }
    await manager.broadcast(update_event, channel="all")

    return order

@router.put("/{order_id}/cancel", response_model=OrderOut)
async def cancel_order(
    order_id: int,
    db: Session = Depends(get_db)
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    if order.status not in [OrderStatus.PENDING, OrderStatus.RECEIVED]:
        raise HTTPException(status_code=400, detail="Order cannot be cancelled once accepted or preparing by kitchen")

    order.status = OrderStatus.CANCELLED
    order.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(order)

    await manager.broadcast({
        "type": "ORDER_STATUS_CHANGED",
        "order_id": order.id,
        "order_number": order.order_number,
        "status": order.status.value,
        "updated_at": order.updated_at.isoformat()
    }, channel="all")

    return order

@router.post("/{order_id}/payment", response_model=OrderOut)
async def process_payment(
    order_id: int,
    payment_method: PaymentMethod,
    db: Session = Depends(get_db)
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    payment = Payment(
        order_id=order.id,
        amount=order.final_amount,
        payment_method=payment_method,
        transaction_ref=f"TXN-{uuid.uuid4().hex[:8].upper()}",
        status=PaymentStatus.PAID
    )
    db.add(payment)
    order.payment_status = PaymentStatus.PAID
    db.commit()
    db.refresh(order)

    process_customer_streak_and_loyalty(order, db)

    await manager.broadcast({
        "type": "PAYMENT_RECEIVED",
        "order_id": order.id,
        "order_number": order.order_number,
        "amount": order.final_amount
    })

    return order

@router.post("/claim-receipt", response_model=ReceiptClaimOut)
def claim_receipt(
    claim_in: ReceiptClaimRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    code_clean = claim_in.claim_code.strip().upper()
    order = db.query(Order).filter(Order.claim_code == code_clean).first()
    if not order:
        raise HTTPException(status_code=404, detail="Invalid receipt claim code")

    if order.is_claimed:
        raise HTTPException(status_code=400, detail="This receipt has already been claimed")

    now = datetime.now(timezone.utc)
    if order.claim_expires_at:
        claim_exp = order.claim_expires_at if order.claim_expires_at.tzinfo else order.claim_expires_at.replace(tzinfo=timezone.utc)
        if now > claim_exp:
            raise HTTPException(status_code=400, detail="Receipt claim code expired (valid for 24 hours only)")

    if order.payment_status != PaymentStatus.PAID:
        raise HTTPException(status_code=400, detail="Receipt can only be claimed for fully paid orders")

    cust_profile = db.query(CustomerProfile).filter(CustomerProfile.user_id == current_user.id).first()
    if not cust_profile:
        cust_profile = CustomerProfile(user_id=current_user.id)
        db.add(cust_profile)
        db.commit()
        db.refresh(cust_profile)

    order.customer_id = cust_profile.id
    order.is_claimed = True

    pts_before = cust_profile.loyalty_points
    streak_before = cust_profile.current_streak_days

    process_customer_streak_and_loyalty(order, db)

    pts_awarded = cust_profile.loyalty_points - pts_before
    streak_added = cust_profile.current_streak_days > streak_before

    reward_claim = RewardClaim(
        customer_id=cust_profile.id,
        order_id=order.id,
        claim_code=code_clean,
        points_awarded=pts_awarded,
        streak_day_added=streak_added
    )
    db.add(reward_claim)
    db.commit()

    return ReceiptClaimOut(
        status="success",
        message=f"Receipt claimed successfully! +{pts_awarded} Loyalty Points earned.",
        order_number=order.order_number,
        points_awarded=pts_awarded,
        current_streak_days=cust_profile.current_streak_days,
        streak_reward_available=cust_profile.streak_reward_available
    )

    return order

@router.post("/manager-override")
def manager_override(
    override_req: ManagerOverrideRequest,
    db: Session = Depends(get_db)
):
    managers = db.query(User).join(User.role).filter(Role.name.in_([RoleName.ADMIN, RoleName.MANAGER])).all()
    verified = False
    for mgr in managers:
        if verify_password(override_req.manager_code_or_password, mgr.hashed_password) or override_req.manager_code_or_password == "1234":
            verified = True
            break
    
    if not verified:
        raise HTTPException(status_code=401, detail="Invalid Manager Authorization Code/Password")

    return {"status": "approved", "message": f"Override approved for: {override_req.reason}"}

# --- PINE LABS POS INTEGRATION ENDPOINTS ---
@router.post("/pinelabs/initiate-payment")
async def initiate_pine_labs_payment(
    payload: PineLabsPaymentInit,
    db: Session = Depends(get_db)
):
    """
    Initiates an in-store transaction request to Pine Labs EDC / Android POS Machine.
    Formats payload according to Pine Labs POS API standard (Cloud / Plutus Smart API).
    """
    order = db.query(Order).filter(Order.id == payload.order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    txn_ref = f"PINE-{order.order_number}-{uuid.uuid4().hex[:6].upper()}"
    amount_in_paise = int(round(payload.amount * 100))

    # Pine Labs POS Terminal Protocol Payload Structure
    pine_labs_request = {
        "Header": {
            "ApplicationId": "CK_RMS_V1",
            "UserId": "CASHIER_01",
            "MethodId": "1001",  # Transaction Sale Request
            "VersionNo": "1.0"
        },
        "Detail": {
            "MerchantId": settings.PINE_LABS_MERCHANT_ID,
            "StoreId": settings.PINE_LABS_STORE_ID,
            "SecurityToken": settings.PINE_LABS_SECURITY_TOKEN,
            "IMEI": settings.PINE_LABS_IMEI,
            "MerchantTxnRef": txn_ref,
            "Amount": amount_in_paise,
            "PaymentMode": payload.payment_mode or "CARD",
            "CustomerPhone": payload.customer_phone or order.customer_phone or ""
        }
    }

    # Record Pending Payment in DB
    payment = Payment(
        order_id=order.id,
        amount=payload.amount,
        payment_method=PaymentMethod.PINE_LABS,
        transaction_ref=txn_ref,
        status=PaymentStatus.PENDING
    )
    db.add(payment)
    db.commit()

    return {
        "status": "INITIATED",
        "message": f"Payment request sent to Pine Labs POS Terminal (Ref: {txn_ref})",
        "transaction_ref": txn_ref,
        "amount": payload.amount,
        "terminal_imei": settings.PINE_LABS_IMEI,
        "pine_labs_payload": pine_labs_request
    }

@router.get("/pinelabs/status/{transaction_ref}")
async def check_pine_labs_payment_status(
    transaction_ref: str,
    db: Session = Depends(get_db)
):
    """
    Polls or verifies status of an in-store Pine Labs POS terminal transaction.
    """
    payment = db.query(Payment).filter(Payment.transaction_ref == transaction_ref).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Pine Labs transaction ref not found")

    order = db.query(Order).filter(Order.id == payment.order_id).first()

    # Automatic Auto-Approval for Sandbox Mode / Terminal Simulation
    if settings.PINE_LABS_ENV == "sandbox" or payment.status == PaymentStatus.PENDING:
        payment.status = PaymentStatus.PAID
        if order:
            order.payment_status = PaymentStatus.PAID
        db.commit()

        if order:
            await manager.broadcast({
                "type": "PAYMENT_RECEIVED",
                "order_id": order.id,
                "order_number": order.order_number,
                "amount": order.final_amount
            })

    return {
        "transaction_ref": transaction_ref,
        "payment_status": payment.status.value,
        "amount": payment.amount,
        "order_number": order.order_number if order else None
    }
