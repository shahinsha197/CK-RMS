import os
from typing import List, Union
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import AnyHttpUrl, validator

class Settings(BaseSettings):
    PROJECT_NAME: str = "CK RMS - Chaya Kada Restaurant Management System"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    # Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "ck_rms_super_secret_jwt_key_2026_change_in_production")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    
    # Database
    RAW_DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./ck_rms.db")

    @property
    def DATABASE_URL(self) -> str:
        url = self.RAW_DATABASE_URL
        if url.startswith("postgresql"):
            try:
                scheme, rest = url.split("://", 1)
                if "@" in rest:
                    auth_part, host_part = rest.rsplit("@", 1)
                    if ":" in auth_part:
                        user_part, password_part = auth_part.split(":", 1)
                        # Fix Supabase pooler username requirement (postgres.project_ref)
                        if "pooler.supabase.com" in host_part and user_part == "postgres":
                            user_part = "postgres.mjiesrwocgybcocjwvrq"
                        import urllib.parse
                        clean_pass = urllib.parse.quote(urllib.parse.unquote(password_part))
                        return f"{scheme}://{user_part}:{clean_pass}@{host_part}"
            except Exception:
                pass
        return url


    
    # Supabase Storage (for product image uploads in production)
    SUPABASE_URL: str = os.getenv("SUPABASE_URL", "")
    SUPABASE_SERVICE_KEY: str = os.getenv("SUPABASE_SERVICE_KEY", "")
    SUPABASE_BUCKET: str = os.getenv("SUPABASE_BUCKET", "product-images")

    # CORS — always allow localhost for dev, plus the deployed Vercel frontend URL
    FRONTEND_URL: str = os.getenv("FRONTEND_URL", "")

    @property
    def BACKEND_CORS_ORIGINS(self) -> List[str]:
        origins = [
            "http://localhost:5173",
            "http://localhost:3000",
            "http://localhost",
            "http://127.0.0.1:5173",
            "http://127.0.0.1:3000",
        ]
        if self.FRONTEND_URL:
            origins.append(self.FRONTEND_URL)
            origins.append(self.FRONTEND_URL.rstrip("/"))
        return origins



    # Real Email Delivery (SMTP)
    SMTP_HOST: str = os.getenv("SMTP_HOST", "smtp.gmail.com")
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USER: str = os.getenv("SMTP_USER", "")
    SMTP_PASSWORD: str = os.getenv("SMTP_PASSWORD", "")
    EMAILS_FROM_NAME: str = os.getenv("EMAILS_FROM_NAME", "CK RMS - Chaya Kada")

    # Real SMS Delivery (Twilio)
    TWILIO_ACCOUNT_SID: str = os.getenv("TWILIO_ACCOUNT_SID", "")
    TWILIO_AUTH_TOKEN: str = os.getenv("TWILIO_AUTH_TOKEN", "")
    TWILIO_PHONE_NUMBER: str = os.getenv("TWILIO_PHONE_NUMBER", "")

    # Pine Labs In-Store POS Integration
    PINE_LABS_MERCHANT_ID: str = os.getenv("PINE_LABS_MERCHANT_ID", "106598")
    PINE_LABS_SECURITY_TOKEN: str = os.getenv("PINE_LABS_SECURITY_TOKEN", "demo_sec_token_ck_rms")
    PINE_LABS_STORE_ID: str = os.getenv("PINE_LABS_STORE_ID", "STORE_001")
    PINE_LABS_IMEI: str = os.getenv("PINE_LABS_IMEI", "990000112233445")
    PINE_LABS_ENV: str = os.getenv("PINE_LABS_ENV", "sandbox")  # sandbox or production

    model_config = SettingsConfigDict(case_sensitive=True, env_file=".env")

settings = Settings()

