from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, EmailStr, Field
from app.models.models import RoleName, OrderType, OrderStatus, InventoryType, PaymentMethod, PaymentStatus

# --- AUTH SCHEMAS ---
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"

class TokenData(BaseModel):
    user_id: Optional[int] = None
    roles: List[str] = []

class UserLogin(BaseModel):
    email: str
    password: str

class UserRegister(BaseModel):
    email: EmailStr
    username: str
    full_name: str
    password: str
    phone: Optional[str] = None
    role: RoleName = RoleName.CUSTOMER

class StaffUserUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None
    username: Optional[str] = None
    password: Optional[str] = None
    phone: Optional[str] = None
    role: Optional[RoleName] = None

class UserOut(BaseModel):
    id: int
    email: str
    username: str
    full_name: str
    role_name: str
    is_active: bool
    phone: Optional[str] = None
    employee_code: Optional[str] = None
    date_of_birth: Optional[str] = None
    is_dob_verified: bool = False
    student_id_number: Optional[str] = None
    is_student_verified: bool = False
    current_streak_days: int = 0
    streak_reward_available: bool = False
    loyalty_points: int = 0

    class Config:
        from_attributes = True

class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    date_of_birth: Optional[str] = None
    student_id_number: Optional[str] = None
    email_otp: Optional[str] = None
    phone_otp: Optional[str] = None

class OTPRequest(BaseModel):
    target: str
    type: str

class OTPVerify(BaseModel):
    target: str
    otp: str

# --- MENU & CATEGORY SCHEMAS ---
class VariantCreate(BaseModel):
    name: str
    price_adjustment: float = 0.0

class VariantOut(BaseModel):
    id: int
    name: str
    price_adjustment: float

    class Config:
        from_attributes = True

class AddonCreate(BaseModel):
    name: str
    price: float = 0.0

class AddonOut(BaseModel):
    id: int
    name: str
    price: float

    class Config:
        from_attributes = True

class CategoryCreate(BaseModel):
    name: str
    description: Optional[str] = None
    icon: Optional[str] = "Utensils"
    display_order: int = 0
    is_active: bool = True

class CategoryOut(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    icon: Optional[str] = "Utensils"
    display_order: int
    is_active: bool

    class Config:
        from_attributes = True

class MenuItemCreate(BaseModel):
    category_id: int
    name: str
    description: Optional[str] = None
    base_price: float
    image_url: Optional[str] = None
    prep_time_minutes: int = 10
    inventory_type: InventoryType = InventoryType.LIVE
    is_available: bool = True
    is_featured: bool = False
    cgst_rate: float = 2.5
    sgst_rate: float = 2.5
    display_order: int = 0
    variants: List[VariantCreate] = []
    addons: List[AddonCreate] = []

class MenuItemUpdate(BaseModel):
    category_id: Optional[int] = None
    name: Optional[str] = None
    description: Optional[str] = None
    base_price: Optional[float] = None
    image_url: Optional[str] = None
    prep_time_minutes: Optional[int] = None
    inventory_type: Optional[InventoryType] = None
    is_available: Optional[bool] = None
    is_featured: Optional[bool] = None
    cgst_rate: Optional[float] = None
    sgst_rate: Optional[float] = None
    display_order: Optional[int] = None
    variants: Optional[List[VariantCreate]] = None
    addons: Optional[List[AddonCreate]] = None

class MenuItemOut(BaseModel):
    id: int
    category_id: int
    category_name: Optional[str] = None
    name: str
    description: Optional[str] = None
    base_price: float
    image_url: Optional[str] = None
    prep_time_minutes: int
    inventory_type: InventoryType
    is_available: bool
    is_featured: bool
    cgst_rate: float = 2.5
    sgst_rate: float = 2.5
    display_order: int = 0
    live_stock_status: Optional[bool] = True
    current_stock: Optional[int] = None
    variants: List[VariantOut] = []
    addons: List[AddonOut] = []

    class Config:
        from_attributes = True


class ReorderItem(BaseModel):
    id: int
    display_order: int

class ReorderRequest(BaseModel):
    items: List[ReorderItem]

# --- INVENTORY SCHEMAS ---
class LiveInventoryUpdate(BaseModel):
    menu_item_id: int
    is_in_stock: bool

class LiveInventoryOut(BaseModel):
    id: int
    menu_item_id: int
    item_name: str
    is_in_stock: bool
    last_updated: datetime

class StockInventoryUpdate(BaseModel):
    menu_item_id: int
    current_stock: int
    opening_stock: Optional[int] = None
    minimum_stock: Optional[int] = None

class StockWastageCreate(BaseModel):
    menu_item_id: int
    quantity: int
    reason: str

class StockInventoryOut(BaseModel):
    id: int
    menu_item_id: int
    item_name: str
    opening_stock: int
    current_stock: int
    sold_quantity: int
    wastage_quantity: int
    minimum_stock: int
    unit: str
    last_updated: datetime

    class Config:
        from_attributes = True

# --- ORDER SCHEMAS ---
class OrderItemAddonCreate(BaseModel):
    addon_id: int

class OrderItemCreate(BaseModel):
    menu_item_id: int
    variant_id: Optional[int] = None
    quantity: int = 1
    notes: Optional[str] = None
    addons: List[OrderItemAddonCreate] = []

class OrderCreate(BaseModel):
    order_type: OrderType
    table_number: Optional[str] = None
    customer_name: Optional[str] = None
    customer_phone: Optional[str] = None
    items: List[OrderItemCreate]
    coupon_code: Optional[str] = None
    discount_amount: float = 0.0
    notes: Optional[str] = None

class OrderStatusUpdate(BaseModel):
    status: OrderStatus

class ManagerOverrideRequest(BaseModel):
    manager_code_or_password: str
    reason: str
    override_type: str # discount, stock_override, refund

class OrderItemAddonOut(BaseModel):
    id: int
    addon_name: str
    price: float

    class Config:
        from_attributes = True

class OrderItemOut(BaseModel):
    id: int
    menu_item_id: int
    item_name: str
    variant_name: Optional[str] = None
    unit_price: float
    quantity: int
    subtotal: float
    notes: Optional[str] = None
    addons: List[OrderItemAddonOut] = []

    class Config:
        from_attributes = True

class PaymentOut(BaseModel):
    id: int
    amount: float
    payment_method: PaymentMethod
    transaction_ref: Optional[str] = None
    status: PaymentStatus
    created_at: datetime

    class Config:
        from_attributes = True

class OrderOut(BaseModel):
    id: int
    order_number: str
    order_type: OrderType
    table_number: Optional[str] = None
    status: OrderStatus
    total_amount: float
    discount_amount: float
    coupon_code: Optional[str] = None
    tax_amount: float
    final_amount: float
    payment_status: PaymentStatus
    customer_name: Optional[str] = None
    customer_phone: Optional[str] = None
    notes: Optional[str] = None
    pending_expires_at: Optional[datetime] = None
    claim_code: Optional[str] = None
    is_claimed: bool = False
    claim_expires_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    items: List[OrderItemOut] = []
    payments: List[PaymentOut] = []

    class Config:
        from_attributes = True

class ReceiptClaimRequest(BaseModel):
    claim_code: str

class ReceiptClaimOut(BaseModel):
    status: str
    message: str
    order_number: str
    points_awarded: int
    current_streak_days: int
    streak_reward_available: bool

# --- REPORTS SCHEMAS ---
class ReportDashboardOut(BaseModel):
    today_sales: float
    weekly_sales: float
    monthly_sales: float
    today_orders_count: int
    completed_orders_count: int
    pending_orders_count: int
    cancelled_orders_count: int
    average_order_value: float
    top_selling_items: List[dict]
    least_selling_items: List[dict]
    sales_by_category: List[dict]
    payment_methods_summary: List[dict]
    total_wastage_count: int
    low_stock_items_count: int

# --- SHOP SETTINGS SCHEMAS ---
class ShopSettingsUpdate(BaseModel):
    shop_name: Optional[str] = None
    tagline: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    gstin: Optional[str] = None
    cgst_percentage: Optional[float] = None
    sgst_percentage: Optional[float] = None
    tax_percentage: Optional[float] = None
    max_birthday_discount_percentage: Optional[float] = None
    footer_text: Optional[str] = None

class ShopSettingsOut(BaseModel):
    id: int
    shop_name: str
    tagline: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    gstin: Optional[str] = None
    cgst_percentage: float = 2.5
    sgst_percentage: float = 2.5
    tax_percentage: float = 5.0
    max_birthday_discount_percentage: float = 50.0
    footer_text: Optional[str] = None
    updated_at: datetime

    class Config:
        from_attributes = True

# --- NOTIFICATION & STAFF CALL SCHEMAS ---
class StaffCallCreate(BaseModel):
    table_number: str
    reason: Optional[str] = "Water / Assistance Required"

class NotificationOut(BaseModel):
    id: int
    role_target: Optional[str] = None
    title: str
    message: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True

# --- COUPON SCHEMAS ---
class CouponCreate(BaseModel):
    code: str
    discount_type: str = "percentage" # percentage or flat
    discount_value: float
    min_order_amount: float = 0.0
    is_active: bool = True
    expiry_date: Optional[datetime] = None

class CouponUpdate(BaseModel):
    code: Optional[str] = None
    discount_type: Optional[str] = None
    discount_value: Optional[float] = None
    min_order_amount: Optional[float] = None
    is_active: Optional[bool] = None
    expiry_date: Optional[datetime] = None

class CouponOut(BaseModel):
    id: int
    code: str
    discount_type: str
    discount_value: float
    min_order_amount: float
    is_active: bool
    expiry_date: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True

# --- PINE LABS POS INTEGRATION SCHEMAS ---
class PineLabsPaymentInit(BaseModel):
    order_id: int
    amount: float
    payment_mode: Optional[str] = "CARD"  # CARD, UPI, BAP (BharatQR)
    customer_phone: Optional[str] = None
