from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.db import get_db
from app.core.deps import get_current_user, require_roles
from app.models.models import ShopSettings, User, RoleName
from app.schemas.schemas import ShopSettingsOut, ShopSettingsUpdate

router = APIRouter(prefix="/shop-settings", tags=["Shop Settings"])

def get_or_create_shop_settings(db: Session) -> ShopSettings:
    settings = db.query(ShopSettings).first()
    if not settings:
        settings = ShopSettings(
            shop_name="Chaya Kada (CK)",
            tagline="Authentic Kerala Cafe & Eatery",
            address="Main Road, Mg Kavu, Thrissur, Kerala",
            phone="+91 98765 43210",
            gstin="32ABCDE1234F1Z5",
            footer_text="Thank you for visiting! Nandi / Visit Again"
        )
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings

@router.get("", response_model=ShopSettingsOut)
def get_settings(db: Session = Depends(get_db)):
    return get_or_create_shop_settings(db)

@router.put("", response_model=ShopSettingsOut)
def update_settings(
    settings_in: ShopSettingsUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([RoleName.ADMIN]))
):
    settings = get_or_create_shop_settings(db)
    
    if settings_in.shop_name is not None:
        settings.shop_name = settings_in.shop_name
    if settings_in.tagline is not None:
        settings.tagline = settings_in.tagline
    if settings_in.address is not None:
        settings.address = settings_in.address
    if settings_in.phone is not None:
        settings.phone = settings_in.phone
    if settings_in.gstin is not None:
        settings.gstin = settings_in.gstin
    if settings_in.cgst_percentage is not None:
        settings.cgst_percentage = settings_in.cgst_percentage
    if settings_in.sgst_percentage is not None:
        settings.sgst_percentage = settings_in.sgst_percentage
    
    # Auto-calculate combined tax_percentage
    if settings_in.cgst_percentage is not None or settings_in.sgst_percentage is not None:
        c_val = settings.cgst_percentage if settings.cgst_percentage is not None else 2.5
        s_val = settings.sgst_percentage if settings.sgst_percentage is not None else 2.5
        settings.tax_percentage = c_val + s_val
    elif settings_in.tax_percentage is not None:
        settings.tax_percentage = settings_in.tax_percentage
        settings.cgst_percentage = settings_in.tax_percentage / 2
        settings.sgst_percentage = settings_in.tax_percentage / 2

    if settings_in.max_birthday_discount_percentage is not None:
        settings.max_birthday_discount_percentage = settings_in.max_birthday_discount_percentage

    if settings_in.footer_text is not None:
        settings.footer_text = settings_in.footer_text

    db.commit()
    db.refresh(settings)
    return settings
