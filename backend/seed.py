import datetime
from sqlalchemy.orm import Session
from app.core.db import engine, SessionLocal, Base
from app.core.security import get_password_hash
from app.models.models import (
    Role, RoleName, User, StaffProfile, CustomerProfile, Category, MenuItem,
    MenuItemVariant, MenuItemAddon, InventoryLive, InventoryStock, InventoryType,
    Order, OrderItem, OrderItemAddon, OrderType, OrderStatus, Payment, PaymentMethod, PaymentStatus
)

def seed_db():
    print("[SEED] Initializing Database Schema & Seeding Initial Chaya Kada Data...")
    Base.metadata.create_all(bind=engine)
    db: Session = SessionLocal()

    try:
        # 1. Seed Roles
        roles_data = [
            (RoleName.ADMIN, "System Administrator with full permissions"),
            (RoleName.MANAGER, "Store Manager handling inventory, staff and overrides"),
            (RoleName.SUPERVISOR, "Shift Supervisor monitoring live operations, inventory and sales"),
            (RoleName.CASHIER, "Counter POS cashier processing orders and payments"),
            (RoleName.KITCHEN, "Kitchen staff operating the Kitchen Display System"),
            (RoleName.CUSTOMER, "Restaurant customer placing QR / online orders")
        ]

        roles_dict = {}
        for r_name, r_desc in roles_data:
            role = db.query(Role).filter(Role.name == r_name).first()
            if not role:
                role = Role(name=r_name, description=r_desc)
                db.add(role)
                db.commit()
                db.refresh(role)
            roles_dict[r_name] = role

        # 2. Seed Default Staff & Admin Users
        users_seed = [
            ("admin@chayakada.com", "admin", "System Admin", "admin123", RoleName.ADMIN, "ADM-CKM001-001"),
            ("manager@chayakada.com", "manager", "Store Manager", "manager123", RoleName.MANAGER, "MGR-CKM001-001"),
            ("supervisor@chayakada.com", "supervisor", "Store Supervisor", "supervisor123", RoleName.SUPERVISOR, "SUP-CKM001-001"),
            ("cashier@chayakada.com", "cashier", "Counter Cashier", "cashier123", RoleName.CASHIER, "CTR-CKM001-001"),
            ("kitchen@chayakada.com", "kitchen", "Head Chef", "kitchen123", RoleName.KITCHEN, "KIT-CKM001-001"),
            ("customer@chayakada.com", "customer", "Rahul Nair", "customer123", RoleName.CUSTOMER, None),
        ]

        for email, username, full_name, password, r_enum, emp_code in users_seed:
            user = db.query(User).filter(User.email == email).first()
            if not user:
                user = User(
                    email=email,
                    username=username,
                    full_name=full_name,
                    hashed_password=get_password_hash(password),
                    role_id=roles_dict[r_enum].id,
                    is_active=True
                )
                db.add(user)
                db.commit()
                db.refresh(user)

                if emp_code:
                    staff = StaffProfile(user_id=user.id, employee_code=emp_code, phone="+91 98765 43210")
                    db.add(staff)
                else:
                    cust = CustomerProfile(user_id=user.id, phone="+91 99950 12345", loyalty_points=150)
                    db.add(cust)
                db.commit()

        # 3. Seed Categories
        categories_data = [
            ("Hot Beverages", "Traditional Malabar Chai, Coffee & Herbal Teas", "Coffee", 1),
            ("Kerala Snacks", "Freshly baked & fried authentic Kerala savory items", "Cookie", 2),
            ("Special Combos", "Delicious breakfast & meal combos", "Utensils", 3),
            ("Cold Drinks & Shakes", "Chilled beverages, fresh juices & milkshakes", "GlassWater", 4),
            ("Bakery & Sweets", "Delicious brownies, cakes and traditional sweets", "Cake", 5)
        ]

        cat_dict = {}
        for c_name, c_desc, c_icon, c_order in categories_data:
            cat = db.query(Category).filter(Category.name == c_name).first()
            if not cat:
                cat = Category(name=c_name, description=c_desc, icon=c_icon, display_order=c_order, is_active=True)
                db.add(cat)
                db.commit()
                db.refresh(cat)
            cat_dict[c_name] = cat

        # 4. Seed Menu Items, Variants, Add-ons & Dual Inventory
        menu_items_seed = [
            {
                "category": "Hot Beverages",
                "name": "Chaya (Special Milk Tea)",
                "description": "Authentic brewed Kerala CTC tea with fresh milk and cardamom flavor",
                "base_price": 15.0,
                "prep_time": 5,
                "inventory_type": InventoryType.LIVE,
                "variants": [("Single Cup", 0.0), ("Large Flask", 45.0)],
                "addons": [("Extra Ginger", 5.0), ("Less Sugar", 0.0), ("Strong Dip", 5.0)]
            },
            {
                "category": "Hot Beverages",
                "name": "Kattan Chai (Black Tea)",
                "description": "Strong aromatic black tea with lemon or mint option",
                "base_price": 12.0,
                "prep_time": 3,
                "inventory_type": InventoryType.LIVE,
                "variants": [("Regular", 0.0), ("Large", 8.0)],
                "addons": [("Fresh Mint", 3.0), ("Honey", 5.0)]
            },
            {
                "category": "Hot Beverages",
                "name": "Sukku Coffee (Ginger Coffee)",
                "description": "Traditional herbal digestion coffee made with dry ginger and palm jaggery",
                "base_price": 20.0,
                "prep_time": 5,
                "inventory_type": InventoryType.LIVE,
                "variants": [],
                "addons": []
            },
            {
                "category": "Kerala Snacks",
                "name": "Egg Puff",
                "description": "Flaky golden bakery puff pastry filled with spiced hard-boiled egg masala",
                "base_price": 25.0,
                "prep_time": 2,
                "inventory_type": InventoryType.STOCK,
                "stock_opening": 40,
                "stock_current": 32,
                "min_stock": 10,
                "variants": [],
                "addons": [("Extra Tomato Ketchup", 2.0)]
            },
            {
                "category": "Kerala Snacks",
                "name": "Chicken Puff",
                "description": "Crusty layered pastry stuffed with slow-cooked shredded chicken curry",
                "base_price": 35.0,
                "prep_time": 2,
                "inventory_type": InventoryType.STOCK,
                "stock_opening": 50,
                "stock_current": 41,
                "min_stock": 10,
                "variants": [],
                "addons": []
            },
            {
                "category": "Kerala Snacks",
                "name": "Samosa (Veg)",
                "description": "Crispy fried triangular pastry stuffed with spicy potato and green pea filling",
                "base_price": 15.0,
                "prep_time": 2,
                "inventory_type": InventoryType.STOCK,
                "stock_opening": 60,
                "stock_current": 48,
                "min_stock": 15,
                "variants": [],
                "addons": [("Mint Chutney", 5.0)]
            },
            {
                "category": "Kerala Snacks",
                "name": "Unnakaya",
                "description": "Traditional Malabar sweet spindle-shaped banana snack stuffed with coconut & cashew",
                "base_price": 20.0,
                "prep_time": 5,
                "inventory_type": InventoryType.STOCK,
                "stock_opening": 30,
                "stock_current": 25,
                "min_stock": 5,
                "variants": [],
                "addons": []
            },
            {
                "category": "Special Combos",
                "name": "Malabar Parotta + Beef Roast",
                "description": "2 Flaky layered parottas served with spicy tender Kerala style beef roast",
                "base_price": 140.0,
                "prep_time": 12,
                "inventory_type": InventoryType.LIVE,
                "variants": [("Single Parotta Combo", -20.0), ("Double Parotta Combo", 0.0)],
                "addons": [("Extra Parotta", 15.0), ("Extra Gravy", 30.0)]
            },
            {
                "category": "Cold Drinks & Shakes",
                "name": "Sharjah Shake",
                "description": "Famous Malabar thick banana & Horlicks chocolate milkshake topped with nuts",
                "base_price": 60.0,
                "prep_time": 7,
                "inventory_type": InventoryType.LIVE,
                "variants": [("Medium", 0.0), ("Large Jumbo", 20.0)],
                "addons": [("Vanilla Ice Cream Scoop", 15.0), ("Extra Cashew Topping", 10.0)]
            },
            {
                "category": "Bakery & Sweets",
                "name": "Fudge Brownie",
                "description": "Rich dark chocolate fudge brownie baked fresh daily",
                "base_price": 45.0,
                "prep_time": 2,
                "inventory_type": InventoryType.STOCK,
                "stock_opening": 25,
                "stock_current": 18,
                "min_stock": 5,
                "variants": [],
                "addons": [("With Ice Cream", 20.0)]
            }
        ]

        for item_info in menu_items_seed:
            item = db.query(MenuItem).filter(MenuItem.name == item_info["name"]).first()
            if not item:
                cat = cat_dict[item_info["category"]]
                item = MenuItem(
                    category_id=cat.id,
                    name=item_info["name"],
                    description=item_info["description"],
                    base_price=item_info["base_price"],
                    prep_time_minutes=item_info["prep_time"],
                    inventory_type=item_info["inventory_type"],
                    is_available=True,
                    is_featured=True
                )
                db.add(item)
                db.commit()
                db.refresh(item)

                # Variants
                for v_name, v_adj in item_info.get("variants", []):
                    v = MenuItemVariant(menu_item_id=item.id, name=v_name, price_adjustment=v_adj)
                    db.add(v)

                # Addons
                for a_name, a_price in item_info.get("addons", []):
                    a = MenuItemAddon(menu_item_id=item.id, name=a_name, price=a_price)
                    db.add(a)

                # Inventory Setup
                if item.inventory_type == InventoryType.LIVE:
                    live_inv = InventoryLive(menu_item_id=item.id, is_in_stock=True)
                    db.add(live_inv)
                else:
                    stock_inv = InventoryStock(
                        menu_item_id=item.id,
                        item_name=item.name,
                        opening_stock=item_info.get("stock_opening", 50),
                        current_stock=item_info.get("stock_current", 40),
                        sold_quantity=item_info.get("stock_opening", 50) - item_info.get("stock_current", 40),
                        minimum_stock=item_info.get("min_stock", 5)
                    )
                    db.add(stock_inv)

                db.commit()

        # 5. Seed Sample Active & Past Orders
        existing_orders_count = db.query(Order).count()
        if existing_orders_count == 0:
            parotta_item = db.query(MenuItem).filter(MenuItem.name == "Malabar Parotta + Beef Roast").first()
            chaya_item = db.query(MenuItem).filter(MenuItem.name == "Chaya (Special Milk Tea)").first()
            puff_item = db.query(MenuItem).filter(MenuItem.name == "Chicken Puff").first()

            cust_profile = db.query(CustomerProfile).join(User).filter(User.email == "customer@chayakada.com").first()
            cust_id = cust_profile.id if cust_profile else None

            sample_orders = [
                ("CK-20260729-1001", OrderType.DINE_IN, "T-04", OrderStatus.RECEIVED, 170.0, 170.0, PaymentStatus.PAID),
                ("CK-20260729-1002", OrderType.TAKEAWAY, None, OrderStatus.PREPARING, 65.0, 65.0, PaymentStatus.PAID),
                ("CK-20260729-1003", OrderType.DINE_IN, "T-02", OrderStatus.COMPLETED, 210.0, 210.0, PaymentStatus.PAID),
            ]

            for ord_num, o_type, t_num, status, total, final, p_status in sample_orders:
                order = Order(
                    order_number=ord_num,
                    customer_id=cust_id,
                    order_type=o_type,
                    table_number=t_num,
                    status=status,
                    total_amount=total,
                    discount_amount=0.0,
                    tax_amount=total * 0.05,
                    final_amount=final,
                    payment_status=p_status
                )
                db.add(order)
                db.commit()
                db.refresh(order)

                # Add order items
                if parotta_item:
                    oitem1 = OrderItem(
                        order_id=order.id,
                        menu_item_id=parotta_item.id,
                        item_name=parotta_item.name,
                        unit_price=140.0,
                        quantity=1,
                        subtotal=140.0,
                        notes="Extra spicy"
                    )
                    db.add(oitem1)

                if chaya_item:
                    oitem2 = OrderItem(
                        order_id=order.id,
                        menu_item_id=chaya_item.id,
                        item_name=chaya_item.name,
                        unit_price=15.0,
                        quantity=2,
                        subtotal=30.0
                    )
                    db.add(oitem2)

                pmt = Payment(
                    order_id=order.id,
                    amount=final,
                    payment_method=PaymentMethod.UPI if o_type == OrderType.DINE_IN else PaymentMethod.CASH,
                    transaction_ref=f"TXN-SEED-{order.id}",
                    status=PaymentStatus.PAID
                )
                db.add(pmt)
                db.commit()

        print("[OK] Database successfully seeded!")
        print("--------------------------------------------------")
        print("Default Logins:")
        print("Admin:    admin@chayakada.com    / admin123")
        print("Manager:  manager@chayakada.com  / manager123")
        print("Cashier:  cashier@chayakada.com  / cashier123")
        print("Kitchen:  kitchen@chayakada.com  / kitchen123")
        print("Customer: customer@chayakada.com / customer123")
        print("--------------------------------------------------")

    except Exception as e:
        print(f"[ERROR] Error seeding database: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    seed_db()
