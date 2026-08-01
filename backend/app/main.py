from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.db import engine, Base
from app.api import auth, users, menu, inventory, orders, kds, reports, notifications, websockets, staff_call
from app.api import settings as shop_settings_router

from contextlib import asynccontextmanager

from seed import seed_db

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create database tables & seed initial data on startup
    try:
        Base.metadata.create_all(bind=engine)
        print("[OK] Database tables created/verified")
        
        # Auto-migrate newly added columns for existing tables
        with engine.begin() as conn:
            from sqlalchemy import text
            try:
                conn.execute(text("ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS cgst_rate FLOAT DEFAULT 2.5;"))
                conn.execute(text("ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS sgst_rate FLOAT DEFAULT 2.5;"))
                conn.execute(text("UPDATE menu_items SET cgst_rate = 2.5 WHERE cgst_rate IS NULL;"))
                conn.execute(text("UPDATE menu_items SET sgst_rate = 2.5 WHERE sgst_rate IS NULL;"))
                print("[OK] Auto-migration executed: verified cgst_rate & sgst_rate columns")

            except Exception as migrate_err:
                print(f"[INFO] Migration check note: {migrate_err}")

        seed_db()
    except Exception as e:
        print(f"[WARNING] Database initialization/seeding issue: {e}")
        print("[INFO] The app will continue — DB may be available later")
    yield

    # Shutdown cleanup (if needed)




app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_origin_regex=r"https?://.*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


import os
from fastapi.staticfiles import StaticFiles

# Ensure uploads directory exists
os.makedirs("uploads", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

from app.api import (
    auth, users, menu, inventory, orders, kds, reports, notifications,
    settings as shop_settings_router, staff_call, coupons, websockets
)

# Include Routers
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(users.router, prefix=settings.API_V1_STR)
app.include_router(menu.router, prefix=settings.API_V1_STR)
app.include_router(inventory.router, prefix=settings.API_V1_STR)
app.include_router(orders.router, prefix=settings.API_V1_STR)
app.include_router(kds.router, prefix=settings.API_V1_STR)
app.include_router(reports.router, prefix=settings.API_V1_STR)
app.include_router(notifications.router, prefix=settings.API_V1_STR)
app.include_router(shop_settings_router.router, prefix=settings.API_V1_STR)
app.include_router(staff_call.router, prefix=settings.API_V1_STR)
app.include_router(coupons.router, prefix=settings.API_V1_STR)
app.include_router(websockets.router)

@app.get("/")
def root():
    return {
        "system": "CK RMS - Chaya Kada Restaurant Management System",
        "status": "online",
        "version": settings.VERSION,
        "docs": "/docs"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
