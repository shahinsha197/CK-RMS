from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from app.core.db import get_db
from app.core.deps import require_roles
from app.models.models import InventoryLive, InventoryStock, StockTransaction, MenuItem, RoleName
from app.schemas.schemas import LiveInventoryOut, LiveInventoryUpdate, StockInventoryOut, StockInventoryUpdate, StockWastageCreate
from app.api.websockets import manager

router = APIRouter(prefix="/inventory", tags=["Inventory Management"])

# --- TYPE 1: LIVE PREPARATION INVENTORY ---
@router.get("/live", response_model=List[LiveInventoryOut])
def get_live_inventory(db: Session = Depends(get_db)):
    items = db.query(InventoryLive).all()
    res = []
    for item in items:
        res.append(LiveInventoryOut(
            id=item.id,
            menu_item_id=item.menu_item_id,
            item_name=item.menu_item.name if item.menu_item else "Unknown",
            is_in_stock=item.is_in_stock,
            last_updated=item.last_updated
        ))
    return res

@router.put("/live/toggle", response_model=LiveInventoryOut)
async def toggle_live_inventory(
    update_in: LiveInventoryUpdate,
    db: Session = Depends(get_db),
    current_user = Depends(require_roles([RoleName.ADMIN, RoleName.MANAGER, RoleName.KITCHEN, RoleName.CASHIER]))
):
    inv = db.query(InventoryLive).filter(InventoryLive.menu_item_id == update_in.menu_item_id).first()
    if not inv:
        # Create if missing
        inv = InventoryLive(menu_item_id=update_in.menu_item_id, is_in_stock=update_in.is_in_stock)
        db.add(inv)
    else:
        inv.is_in_stock = update_in.is_in_stock
        inv.last_updated = datetime.now(timezone.utc)
    
    db.commit()
    db.refresh(inv)

    # Broadcast websocket update
    await manager.broadcast({
        "type": "INVENTORY_LIVE_UPDATED",
        "menu_item_id": inv.menu_item_id,
        "is_in_stock": inv.is_in_stock
    })

    return LiveInventoryOut(
        id=inv.id,
        menu_item_id=inv.menu_item_id,
        item_name=inv.menu_item.name if inv.menu_item else "Unknown",
        is_in_stock=inv.is_in_stock,
        last_updated=inv.last_updated
    )

# --- TYPE 2: PREPARED STOCK INVENTORY ---
@router.get("/stock", response_model=List[StockInventoryOut])
def get_stock_inventory(db: Session = Depends(get_db)):
    stocks = db.query(InventoryStock).all()
    return stocks

@router.put("/stock/update", response_model=StockInventoryOut)
async def update_stock_quantity(
    update_in: StockInventoryUpdate,
    db: Session = Depends(get_db),
    current_user = Depends(require_roles([RoleName.ADMIN, RoleName.MANAGER]))
):
    stock = db.query(InventoryStock).filter(InventoryStock.menu_item_id == update_in.menu_item_id).first()
    if not stock:
        menu_item = db.query(MenuItem).filter(MenuItem.id == update_in.menu_item_id).first()
        if not menu_item:
            raise HTTPException(status_code=404, detail="Menu item not found")
        stock = InventoryStock(
            menu_item_id=update_in.menu_item_id,
            item_name=menu_item.name,
            opening_stock=update_in.opening_stock or update_in.current_stock,
            current_stock=update_in.current_stock,
            minimum_stock=update_in.minimum_stock or 5
        )
        db.add(stock)
    else:
        diff = update_in.current_stock - stock.current_stock
        stock.current_stock = update_in.current_stock
        if update_in.opening_stock is not None:
            stock.opening_stock = update_in.opening_stock
        if update_in.minimum_stock is not None:
            stock.minimum_stock = update_in.minimum_stock
        
        # Log transaction
        trans = StockTransaction(
            stock_id=stock.id,
            transaction_type="adjustment",
            quantity=diff,
            reason="Manual Stock Adjustment",
            created_by_id=current_user.id
        )
        db.add(trans)

    db.commit()
    db.refresh(stock)

    await manager.broadcast({
        "type": "INVENTORY_STOCK_UPDATED",
        "menu_item_id": stock.menu_item_id,
        "current_stock": stock.current_stock
    })

    return stock

@router.post("/stock/wastage", response_model=StockInventoryOut)
async def record_wastage(
    wastage_in: StockWastageCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_roles([RoleName.ADMIN, RoleName.MANAGER, RoleName.KITCHEN]))
):
    stock = db.query(InventoryStock).filter(InventoryStock.menu_item_id == wastage_in.menu_item_id).first()
    if not stock:
        raise HTTPException(status_code=404, detail="Stock inventory item not found")

    if wastage_in.quantity > stock.current_stock:
        raise HTTPException(status_code=400, detail="Wastage quantity cannot exceed current stock")

    stock.current_stock -= wastage_in.quantity
    stock.wastage_quantity += wastage_in.quantity

    trans = StockTransaction(
        stock_id=stock.id,
        transaction_type="wastage",
        quantity=wastage_in.quantity,
        reason=wastage_in.reason,
        created_by_id=current_user.id
    )
    db.add(trans)
    db.commit()
    db.refresh(stock)

    await manager.broadcast({
        "type": "INVENTORY_STOCK_UPDATED",
        "menu_item_id": stock.menu_item_id,
        "current_stock": stock.current_stock
    })

    return stock
