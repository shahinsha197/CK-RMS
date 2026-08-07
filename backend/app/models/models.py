import enum
from datetime import datetime, timezone
from typing import List, Optional
from sqlalchemy import (
    String, Integer, Float, Boolean, Text, DateTime, ForeignKey, Enum as SQLEnum, Table, Column
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.db import Base

class RoleName(str, enum.Enum):
    ADMIN = "admin"
    MANAGER = "manager"
    SUPERVISOR = "supervisor"
    CASHIER = "cashier"
    KITCHEN = "kitchen"
    CUSTOMER = "customer"

class OrderType(str, enum.Enum):
    DINE_IN = "dine_in"
    TAKEAWAY = "takeaway"

class OrderStatus(str, enum.Enum):
    PENDING = "pending"
    RECEIVED = "received"
    ACCEPTED = "accepted"
    PREPARING = "preparing"
    READY = "ready"
    COMPLETED = "completed"
    CANCELLED = "cancelled"

class InventoryType(str, enum.Enum):
    LIVE = "live"       # Type 1: Live Preparation (Tea, Coffee, Juices) - In Stock / Out of Stock
    STOCK = "stock"     # Type 2: Prepared Stock (Puffs, Samosa, Drinks) - Quantitative tracking

class PaymentMethod(str, enum.Enum):
    CASH = "cash"
    CARD = "card"
    UPI = "upi"
    PINE_LABS = "pine_labs"

class PaymentStatus(str, enum.Enum):
    PENDING = "pending"
    PAID = "paid"
    REFUNDED = "refunded"

class Role(Base):
    __tablename__ = "roles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[RoleName] = mapped_column(SQLEnum(RoleName), unique=True, index=True)
    description: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    users: Mapped[List["User"]] = relationship("User", back_populates="role")

class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    username: Mapped[str] = mapped_column(String(100), unique=True, index=True)
    full_name: Mapped[str] = mapped_column(String(255))
    hashed_password: Mapped[str] = mapped_column(String(255))
    role_id: Mapped[int] = mapped_column(ForeignKey("roles.id"))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))

    role: Mapped["Role"] = relationship("Role", back_populates="users")
    customer_profile: Mapped[Optional["CustomerProfile"]] = relationship("CustomerProfile", back_populates="user", uselist=False)
    staff_profile: Mapped[Optional["StaffProfile"]] = relationship("StaffProfile", back_populates="user", uselist=False)

class CustomerProfile(Base):
    __tablename__ = "customer_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)
    phone: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    loyalty_points: Mapped[int] = mapped_column(Integer, default=0)
    date_of_birth: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    is_dob_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    student_id_number: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    is_student_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    current_streak_days: Mapped[int] = mapped_column(Integer, default=0)
    last_qualifying_date: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    streak_reward_available: Mapped[bool] = mapped_column(Boolean, default=False)

    user: Mapped["User"] = relationship("User", back_populates="customer_profile")
    orders: Mapped[List["Order"]] = relationship("Order", back_populates="customer")

class StaffProfile(Base):
    __tablename__ = "staff_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)
    employee_code: Mapped[str] = mapped_column(String(50), unique=True)
    phone: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    shift: Mapped[Optional[str]] = mapped_column(String(50), default="Day")

    user: Mapped["User"] = relationship("User", back_populates="staff_profile")

class Category(Base):
    __tablename__ = "categories"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(100), unique=True, index=True)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    icon: Mapped[Optional[str]] = mapped_column(String(50), default="Utensils")
    display_order: Mapped[int] = mapped_column(Integer, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    items: Mapped[List["MenuItem"]] = relationship("MenuItem", back_populates="category")

class MenuItem(Base):
    __tablename__ = "menu_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    category_id: Mapped[int] = mapped_column(ForeignKey("categories.id"))
    name: Mapped[str] = mapped_column(String(150), index=True)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    base_price: Mapped[float] = mapped_column(Float)
    image_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    prep_time_minutes: Mapped[int] = mapped_column(Integer, default=10)
    inventory_type: Mapped[InventoryType] = mapped_column(SQLEnum(InventoryType), default=InventoryType.LIVE)
    is_available: Mapped[bool] = mapped_column(Boolean, default=True)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False)
    cgst_rate: Mapped[float] = mapped_column(Float, default=2.5)
    sgst_rate: Mapped[float] = mapped_column(Float, default=2.5)
    display_order: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))


    category: Mapped["Category"] = relationship("Category", back_populates="items")
    variants: Mapped[List["MenuItemVariant"]] = relationship("MenuItemVariant", back_populates="menu_item", cascade="all, delete-orphan")
    addons: Mapped[List["MenuItemAddon"]] = relationship("MenuItemAddon", back_populates="menu_item", cascade="all, delete-orphan")
    live_inventory: Mapped[Optional["InventoryLive"]] = relationship("InventoryLive", back_populates="menu_item", uselist=False, cascade="all, delete-orphan")
    stock_inventory: Mapped[Optional["InventoryStock"]] = relationship("InventoryStock", back_populates="menu_item", uselist=False, cascade="all, delete-orphan")

class MenuItemVariant(Base):
    __tablename__ = "menu_item_variants"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    menu_item_id: Mapped[int] = mapped_column(ForeignKey("menu_items.id"))
    name: Mapped[str] = mapped_column(String(100))
    price_adjustment: Mapped[float] = mapped_column(Float, default=0.0)

    menu_item: Mapped["MenuItem"] = relationship("MenuItem", back_populates="variants")

class MenuItemAddon(Base):
    __tablename__ = "menu_item_addons"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    menu_item_id: Mapped[int] = mapped_column(ForeignKey("menu_items.id"))
    name: Mapped[str] = mapped_column(String(100))
    price: Mapped[float] = mapped_column(Float, default=0.0)

    menu_item: Mapped["MenuItem"] = relationship("MenuItem", back_populates="addons")

class InventoryLive(Base):
    __tablename__ = "inventory_live"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    menu_item_id: Mapped[int] = mapped_column(ForeignKey("menu_items.id"), unique=True)
    is_in_stock: Mapped[bool] = mapped_column(Boolean, default=True)
    last_updated: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    menu_item: Mapped["MenuItem"] = relationship("MenuItem", back_populates="live_inventory")

class InventoryStock(Base):
    __tablename__ = "inventory_stock"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    menu_item_id: Mapped[int] = mapped_column(ForeignKey("menu_items.id"), unique=True)
    item_name: Mapped[str] = mapped_column(String(150))
    opening_stock: Mapped[int] = mapped_column(Integer, default=0)
    current_stock: Mapped[int] = mapped_column(Integer, default=0)
    sold_quantity: Mapped[int] = mapped_column(Integer, default=0)
    wastage_quantity: Mapped[int] = mapped_column(Integer, default=0)
    minimum_stock: Mapped[int] = mapped_column(Integer, default=5)
    unit: Mapped[str] = mapped_column(String(20), default="pcs")
    last_updated: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    menu_item: Mapped["MenuItem"] = relationship("MenuItem", back_populates="stock_inventory")
    transactions: Mapped[List["StockTransaction"]] = relationship("StockTransaction", back_populates="stock_item")

class StockTransaction(Base):
    __tablename__ = "stock_transactions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    stock_id: Mapped[int] = mapped_column(ForeignKey("inventory_stock.id"))
    transaction_type: Mapped[str] = mapped_column(String(50)) # sale, wastage, restock, adjustment
    quantity: Mapped[int] = mapped_column(Integer)
    reason: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    created_by_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))

    stock_item: Mapped["InventoryStock"] = relationship("InventoryStock", back_populates="transactions")

class Order(Base):
    __tablename__ = "orders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    order_number: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    customer_id: Mapped[Optional[int]] = mapped_column(ForeignKey("customer_profiles.id"), nullable=True)
    cashier_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id"), nullable=True)
    order_type: Mapped[OrderType] = mapped_column(SQLEnum(OrderType))
    table_number: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    status: Mapped[OrderStatus] = mapped_column(SQLEnum(OrderStatus), default=OrderStatus.PENDING, index=True)
    
    total_amount: Mapped[float] = mapped_column(Float, default=0.0)
    discount_amount: Mapped[float] = mapped_column(Float, default=0.0)
    coupon_code: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    tax_amount: Mapped[float] = mapped_column(Float, default=0.0)
    final_amount: Mapped[float] = mapped_column(Float, default=0.0)
    
    payment_status: Mapped[PaymentStatus] = mapped_column(SQLEnum(PaymentStatus), default=PaymentStatus.PENDING)
    customer_name: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    customer_phone: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    
    pending_expires_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    claim_code: Mapped[Optional[str]] = mapped_column(String(20), unique=True, index=True, nullable=True)
    is_claimed: Mapped[bool] = mapped_column(Boolean, default=False)
    claim_expires_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    customer: Mapped[Optional["CustomerProfile"]] = relationship("CustomerProfile", back_populates="orders")
    items: Mapped[List["OrderItem"]] = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    payments: Mapped[List["Payment"]] = relationship("Payment", back_populates="order", cascade="all, delete-orphan")

class OrderItem(Base):
    __tablename__ = "order_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    order_id: Mapped[int] = mapped_column(ForeignKey("orders.id"))
    menu_item_id: Mapped[int] = mapped_column(ForeignKey("menu_items.id"))
    variant_id: Mapped[Optional[int]] = mapped_column(ForeignKey("menu_item_variants.id"), nullable=True)
    
    item_name: Mapped[str] = mapped_column(String(150))
    variant_name: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    unit_price: Mapped[float] = mapped_column(Float)
    quantity: Mapped[int] = mapped_column(Integer, default=1)
    subtotal: Mapped[float] = mapped_column(Float)
    notes: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    order: Mapped["Order"] = relationship("Order", back_populates="items")
    addons: Mapped[List["OrderItemAddon"]] = relationship("OrderItemAddon", back_populates="order_item", cascade="all, delete-orphan")

class OrderItemAddon(Base):
    __tablename__ = "order_item_addons"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    order_item_id: Mapped[int] = mapped_column(ForeignKey("order_items.id"))
    addon_id: Mapped[int] = mapped_column(ForeignKey("menu_item_addons.id"))
    addon_name: Mapped[str] = mapped_column(String(100))
    price: Mapped[float] = mapped_column(Float)

    order_item: Mapped["OrderItem"] = relationship("OrderItem", back_populates="addons")

class Payment(Base):
    __tablename__ = "payments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    order_id: Mapped[int] = mapped_column(ForeignKey("orders.id"))
    amount: Mapped[float] = mapped_column(Float)
    payment_method: Mapped[PaymentMethod] = mapped_column(SQLEnum(PaymentMethod))
    transaction_ref: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    status: Mapped[PaymentStatus] = mapped_column(SQLEnum(PaymentStatus), default=PaymentStatus.PAID)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))

    order: Mapped["Order"] = relationship("Order", back_populates="payments")

class Notification(Base):
    __tablename__ = "notifications"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id"), nullable=True)
    role_target: Mapped[Optional[str]] = mapped_column(String(50), nullable=True) # e.g., kitchen, cashier
    title: Mapped[str] = mapped_column(String(150))
    message: Mapped[str] = mapped_column(Text)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id"), nullable=True)
    action: Mapped[str] = mapped_column(String(100))
    entity: Mapped[str] = mapped_column(String(100))
    entity_id: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    details: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))

class ShopSettings(Base):
    __tablename__ = "shop_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    shop_name: Mapped[str] = mapped_column(String(255), default="Chaya Kada (CK)")
    tagline: Mapped[Optional[str]] = mapped_column(String(255), default="Authentic Kerala Cafe & Eatery")
    address: Mapped[Optional[str]] = mapped_column(Text, default="Main Road, Mg Kavu, Thrissur, Kerala")
    phone: Mapped[Optional[str]] = mapped_column(String(50), default="+91 98765 43210")
    gstin: Mapped[Optional[str]] = mapped_column(String(50), default="32ABCDE1234F1Z5")
    cgst_percentage: Mapped[float] = mapped_column(Float, default=2.5)
    sgst_percentage: Mapped[float] = mapped_column(Float, default=2.5)
    tax_percentage: Mapped[float] = mapped_column(Float, default=5.0)
    max_birthday_discount_percentage: Mapped[float] = mapped_column(Float, default=50.0)
    footer_text: Mapped[Optional[str]] = mapped_column(String(255), default="Thank you for visiting! Nandi / Visit Again")
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

class Coupon(Base):
    __tablename__ = "coupons"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    code: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    discount_type: Mapped[str] = mapped_column(String(20), default="percentage") # 'percentage' or 'flat'
    discount_value: Mapped[float] = mapped_column(Float, default=0.0) # e.g. 10.0 for 10% or 50.0 for ₹50
    min_order_amount: Mapped[float] = mapped_column(Float, default=0.0)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    expiry_date: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))

class RewardClaim(Base):
    __tablename__ = "reward_claims"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    customer_id: Mapped[int] = mapped_column(ForeignKey("customer_profiles.id"))
    order_id: Mapped[int] = mapped_column(ForeignKey("orders.id"))
    claim_code: Mapped[str] = mapped_column(String(50))
    claimed_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))
    points_awarded: Mapped[int] = mapped_column(Integer, default=0)
    streak_day_added: Mapped[bool] = mapped_column(Boolean, default=False)

