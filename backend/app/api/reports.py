from datetime import datetime, timedelta, timezone
from typing import List, Dict
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.core.db import get_db
from app.core.deps import require_roles
from app.models.models import (
    Order, OrderItem, Payment, PaymentMethod, OrderStatus, InventoryStock, RoleName
)
from app.schemas.schemas import ReportDashboardOut

router = APIRouter(prefix="/reports", tags=["Reports & Analytics"])

@router.get("/dashboard", response_model=ReportDashboardOut)
def get_dashboard_metrics(
    db: Session = Depends(get_db),
    current_user = Depends(require_roles([RoleName.ADMIN, RoleName.MANAGER]))
):
    now = datetime.now(timezone.utc)
    today_start = datetime(now.year, now.month, now.day, tzinfo=timezone.utc)
    week_start = today_start - timedelta(days=7)
    month_start = today_start - timedelta(days=30)

    # Sales calculations
    today_sales = db.query(func.coalesce(func.sum(Order.final_amount), 0.0)).filter(
        Order.created_at >= today_start, Order.status != OrderStatus.CANCELLED
    ).scalar()

    weekly_sales = db.query(func.coalesce(func.sum(Order.final_amount), 0.0)).filter(
        Order.created_at >= week_start, Order.status != OrderStatus.CANCELLED
    ).scalar()

    monthly_sales = db.query(func.coalesce(func.sum(Order.final_amount), 0.0)).filter(
        Order.created_at >= month_start, Order.status != OrderStatus.CANCELLED
    ).scalar()

    # Order Counts
    today_orders_count = db.query(Order).filter(Order.created_at >= today_start).count()
    completed_orders_count = db.query(Order).filter(Order.created_at >= today_start, Order.status == OrderStatus.COMPLETED).count()
    pending_orders_count = db.query(Order).filter(Order.status.in_([OrderStatus.RECEIVED, OrderStatus.ACCEPTED, OrderStatus.PREPARING])).count()
    cancelled_orders_count = db.query(Order).filter(Order.created_at >= today_start, Order.status == OrderStatus.CANCELLED).count()

    avg_order_value = (today_sales / today_orders_count) if today_orders_count > 0 else 0.0

    # Top selling items
    top_items_raw = db.query(
        OrderItem.item_name, func.sum(OrderItem.quantity).label("total_qty")
    ).group_by(OrderItem.item_name).order_by(func.sum(OrderItem.quantity).desc()).limit(5).all()

    top_selling = [{"name": item[0], "quantity": item[1]} for item in top_items_raw]

    # Least selling items
    least_items_raw = db.query(
        OrderItem.item_name, func.sum(OrderItem.quantity).label("total_qty")
    ).group_by(OrderItem.item_name).order_by(func.sum(OrderItem.quantity).asc()).limit(5).all()

    least_selling = [{"name": item[0], "quantity": item[1]} for item in least_items_raw]

    # Payment methods summary
    pymts = db.query(
        Payment.payment_method, func.sum(Payment.amount)
    ).group_by(Payment.payment_method).all()

    payment_summary = [
        {"method": p[0].value if hasattr(p[0], 'value') else str(p[0]), "amount": float(p[1])} for p in pymts
    ]

    # Category sales breakdown mock calculation
    category_sales = [
        {"category": "Hot Beverages", "sales": today_sales * 0.35},
        {"category": "Kerala Snacks", "sales": today_sales * 0.40},
        {"category": "Cold Drinks & Shakes", "sales": today_sales * 0.25}
    ]

    # Wastage and Stock Alerts
    stocks = db.query(InventoryStock).all()
    total_wastage = sum(s.wastage_quantity for s in stocks)
    low_stock_count = sum(1 for s in stocks if s.current_stock <= s.minimum_stock)

    return ReportDashboardOut(
        today_sales=float(today_sales),
        weekly_sales=float(weekly_sales),
        monthly_sales=float(monthly_sales),
        today_orders_count=today_orders_count,
        completed_orders_count=completed_orders_count,
        pending_orders_count=pending_orders_count,
        cancelled_orders_count=cancelled_orders_count,
        average_order_value=float(avg_order_value),
        top_selling_items=top_selling,
        least_selling_items=least_selling,
        sales_by_category=category_sales,
        payment_methods_summary=payment_summary,
        total_wastage_count=total_wastage,
        low_stock_items_count=low_stock_count
    )
