import os
import uuid
import shutil
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, File, UploadFile
from sqlalchemy.orm import Session
from app.core.db import get_db
from app.core.deps import require_roles, get_current_user
from app.core.config import settings
from app.models.models import Category, MenuItem, MenuItemVariant, MenuItemAddon, InventoryLive, InventoryStock, InventoryType, RoleName
from app.schemas.schemas import (
    CategoryCreate, CategoryOut, MenuItemCreate, MenuItemUpdate, MenuItemOut,
    VariantCreate, VariantOut, AddonCreate, AddonOut, ReorderRequest
)

router = APIRouter(prefix="/menu", tags=["Menu Management"])

def _upload_to_supabase(file_bytes: bytes, filename: str, content_type: str) -> str:
    """Upload file to Supabase Storage and return the public URL."""
    import urllib.request
    import json

    bucket = settings.SUPABASE_BUCKET
    path = f"products/{filename}"
    url = f"{settings.SUPABASE_URL}/storage/v1/object/{bucket}/{path}"

    req = urllib.request.Request(
        url,
        data=file_bytes,
        method="POST",
        headers={
            "Authorization": f"Bearer {settings.SUPABASE_SERVICE_KEY}",
            "Content-Type": content_type,
            "x-upsert": "true",
        },
    )
    try:
        with urllib.request.urlopen(req) as resp:
            resp.read()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Supabase Storage upload failed: {e}")

    public_url = f"{settings.SUPABASE_URL}/storage/v1/object/public/{bucket}/{path}"
    return public_url


@router.post("/upload-image")
def upload_product_image(
    file: UploadFile = File(...),
    current_user = Depends(require_roles([RoleName.ADMIN, RoleName.MANAGER]))
):
    """Upload product image — uses Supabase Storage in production, local disk in dev."""
    allowed_extensions = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"}
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in allowed_extensions:
        raise HTTPException(status_code=400, detail="Invalid image format. Allowed formats: JPG, PNG, WEBP, GIF")

    filename = f"prod_{uuid.uuid4().hex[:10]}{ext}"
    file_bytes = file.file.read()

    # Production: upload to Supabase Storage
    if settings.SUPABASE_URL and settings.SUPABASE_SERVICE_KEY:
        image_url = _upload_to_supabase(file_bytes, filename, file.content_type or "image/jpeg")
        return {"image_url": image_url}

    # Local dev: save to disk as before
    os.makedirs("uploads/products", exist_ok=True)
    filepath = os.path.join("uploads/products", filename)
    with open(filepath, "wb") as buffer:
        buffer.write(file_bytes)
    return {"image_url": f"/uploads/products/{filename}"}


# --- CATEGORIES ---
@router.get("/categories", response_model=List[CategoryOut])
def get_categories(db: Session = Depends(get_db)):
    categories = db.query(Category).order_by(Category.display_order.asc(), Category.id.asc()).all()
    return categories

@router.post("/categories/reorder")
def reorder_categories(
    reorder_in: ReorderRequest,
    db: Session = Depends(get_db),
    current_user = Depends(require_roles([RoleName.ADMIN, RoleName.MANAGER]))
):
    for item in reorder_in.items:
        db.query(Category).filter(Category.id == item.id).update({"display_order": item.display_order})
    db.commit()
    return {"message": "Categories reordered successfully"}

@router.post("/items/reorder")
def reorder_menu_items(
    reorder_in: ReorderRequest,
    db: Session = Depends(get_db),
    current_user = Depends(require_roles([RoleName.ADMIN, RoleName.MANAGER]))
):
    for item in reorder_in.items:
        db.query(MenuItem).filter(MenuItem.id == item.id).update({"display_order": item.display_order})
    db.commit()
    return {"message": "Menu items reordered successfully"}

@router.post("/categories", response_model=CategoryOut)
def create_category(
    cat_in: CategoryCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_roles([RoleName.ADMIN, RoleName.MANAGER]))
):
    existing = db.query(Category).filter(Category.name == cat_in.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="Category name already exists")
    
    category = Category(**cat_in.model_dump())
    db.add(category)
    db.commit()
    db.refresh(category)
    return category

@router.put("/categories/{category_id}", response_model=CategoryOut)
def update_category(
    category_id: int,
    cat_in: CategoryCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_roles([RoleName.ADMIN, RoleName.MANAGER]))
):
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    
    for key, value in cat_in.model_dump().items():
        setattr(cat, key, value)
    
    db.commit()
    db.refresh(cat)
    return cat

@router.delete("/categories/{category_id}")
def delete_category(
    category_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(require_roles([RoleName.ADMIN]))
):
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    
    if cat.items and len(cat.items) > 0:
        raise HTTPException(status_code=400, detail="Cannot delete category containing menu items")
    
    db.delete(cat)
    db.commit()
    return {"message": "Category deleted successfully"}

# --- MENU ITEMS ---
@router.get("/items", response_model=List[MenuItemOut])
def get_menu_items(
    category_id: Optional[int] = Query(None),
    available_only: bool = Query(False),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(MenuItem)
    
    if category_id:
        query = query.filter(MenuItem.category_id == category_id)
    
    if available_only:
        query = query.filter(MenuItem.is_available == True)
        
    if search:
        query = query.filter(MenuItem.name.ilike(f"%{search}%"))

    items = query.order_by(MenuItem.display_order.asc(), MenuItem.id.asc()).all()
    res = []
    for item in items:
        live_status = item.live_inventory.is_in_stock if item.live_inventory else True
        stock_qty = item.stock_inventory.current_stock if item.stock_inventory else None
        
        # If type 1 and out of stock, or type 2 and current_stock <= 0
        effective_available = item.is_available
        if item.inventory_type == InventoryType.LIVE and not live_status:
            effective_available = False
        elif item.inventory_type == InventoryType.STOCK and (stock_qty is not None and stock_qty <= 0):
            effective_available = False

        res.append(MenuItemOut(
            id=item.id,
            category_id=item.category_id,
            category_name=item.category.name if item.category else None,
            name=item.name,
            description=item.description,
            base_price=item.base_price,
            image_url=item.image_url,
            prep_time_minutes=item.prep_time_minutes,
            inventory_type=item.inventory_type,
            is_available=effective_available,
            is_featured=item.is_featured,
            cgst_rate=float(getattr(item, 'cgst_rate', 2.5) if getattr(item, 'cgst_rate', None) is not None else 2.5),
            sgst_rate=float(getattr(item, 'sgst_rate', 2.5) if getattr(item, 'sgst_rate', None) is not None else 2.5),

            display_order=getattr(item, 'display_order', 0),
            live_stock_status=live_status,
            current_stock=stock_qty,
            variants=[VariantOut.model_validate(v) for v in item.variants],
            addons=[AddonOut.model_validate(a) for a in item.addons]
        ))
    return res

@router.post("/items", response_model=MenuItemOut)
def create_menu_item(
    item_in: MenuItemCreate,
    db: Session = Depends(get_db),
    current_user = Depends(require_roles([RoleName.ADMIN, RoleName.MANAGER]))
):
    item_data = item_in.model_dump(exclude={"variants", "addons"})
    menu_item = MenuItem(**item_data)
    db.add(menu_item)
    db.commit()
    db.refresh(menu_item)

    # Add variants
    for v in item_in.variants:
        var = MenuItemVariant(menu_item_id=menu_item.id, name=v.name, price_adjustment=v.price_adjustment)
        db.add(var)

    # Add addons
    for a in item_in.addons:
        addon = MenuItemAddon(menu_item_id=menu_item.id, name=a.name, price=a.price)
        db.add(addon)

    # Create inventory record based on type
    if menu_item.inventory_type == InventoryType.LIVE:
        live_inv = InventoryLive(menu_item_id=menu_item.id, is_in_stock=True)
        db.add(live_inv)
    else:
        stock_inv = InventoryStock(
            menu_item_id=menu_item.id,
            item_name=menu_item.name,
            opening_stock=50,
            current_stock=50,
            minimum_stock=5
        )
        db.add(stock_inv)

    db.commit()
    db.refresh(menu_item)

    return MenuItemOut(
        id=menu_item.id,
        category_id=menu_item.category_id,
        category_name=menu_item.category.name if menu_item.category else None,
        name=menu_item.name,
        description=menu_item.description,
        base_price=menu_item.base_price,
        image_url=menu_item.image_url,
        prep_time_minutes=menu_item.prep_time_minutes,
        inventory_type=menu_item.inventory_type,
        is_available=menu_item.is_available,
        is_featured=menu_item.is_featured,
        cgst_rate=getattr(menu_item, 'cgst_rate', 2.5),
        sgst_rate=getattr(menu_item, 'sgst_rate', 2.5),
        display_order=getattr(menu_item, 'display_order', 0),
        variants=[VariantOut.model_validate(v) for v in menu_item.variants],
        addons=[AddonOut.model_validate(a) for a in menu_item.addons]
    )


@router.put("/items/{item_id}", response_model=MenuItemOut)
def update_menu_item(
    item_id: int,
    item_in: MenuItemUpdate,
    db: Session = Depends(get_db),
    current_user = Depends(require_roles([RoleName.ADMIN, RoleName.MANAGER]))
):
    item = db.query(MenuItem).filter(MenuItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Menu item not found")

    update_data = item_in.model_dump(exclude_unset=True, exclude={"variants", "addons"})
    for key, value in update_data.items():
        setattr(item, key, value)

    # Update variants if provided
    if item_in.variants is not None:
        db.query(MenuItemVariant).filter(MenuItemVariant.menu_item_id == item.id).delete()
        for v in item_in.variants:
            var = MenuItemVariant(menu_item_id=item.id, name=v.name, price_adjustment=v.price_adjustment)
            db.add(var)

    # Update addons if provided
    if item_in.addons is not None:
        db.query(MenuItemAddon).filter(MenuItemAddon.menu_item_id == item.id).delete()
        for a in item_in.addons:
            addon = MenuItemAddon(menu_item_id=item.id, name=a.name, price=a.price)
            db.add(addon)

    db.commit()
    db.refresh(item)

    live_status = item.live_inventory.is_in_stock if item.live_inventory else True
    stock_qty = item.stock_inventory.current_stock if item.stock_inventory else None
    
    effective_available = item.is_available
    if item.inventory_type == InventoryType.LIVE and not live_status:
        effective_available = False
    elif item.inventory_type == InventoryType.STOCK and (stock_qty is not None and stock_qty <= 0):
        effective_available = False

    return MenuItemOut(
        id=item.id,
        category_id=item.category_id,
        category_name=item.category.name if item.category else None,
        name=item.name,
        description=item.description,
        base_price=item.base_price,
        image_url=item.image_url,
        prep_time_minutes=item.prep_time_minutes,
        inventory_type=item.inventory_type,
        is_available=effective_available,
        is_featured=item.is_featured,
        cgst_rate=float(getattr(item, 'cgst_rate', 2.5) if getattr(item, 'cgst_rate', None) is not None else 2.5),
        sgst_rate=float(getattr(item, 'sgst_rate', 2.5) if getattr(item, 'sgst_rate', None) is not None else 2.5),
        display_order=getattr(item, 'display_order', 0),
        live_stock_status=live_status,
        current_stock=stock_qty,
        variants=[VariantOut.model_validate(v) for v in item.variants],
        addons=[AddonOut.model_validate(a) for a in item.addons]
    )



@router.delete("/items/{item_id}")
def delete_menu_item(
    item_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(require_roles([RoleName.ADMIN]))
):
    item = db.query(MenuItem).filter(MenuItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Menu item not found")
    
    db.delete(item)
    db.commit()
    return {"message": "Menu item deleted successfully"}
