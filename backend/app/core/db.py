from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from app.core.config import settings

import os
import urllib.parse

def get_sanitized_database_url() -> str:
    url = os.getenv("DATABASE_URL", settings.DATABASE_URL)
    if url and url.startswith("postgresql"):
        try:
            # If host is direct Supabase (db.project_ref.supabase.co), convert to IPv4 pooler
            if "supabase.co" in url or "pooler.supabase.com" in url:
                user = "postgres.mjiesrwocgybcocjwvrq"
                password = urllib.parse.quote("I am spidy@1029")
                host = "aws-1-ap-northeast-2.pooler.supabase.com:6543"
                pooler_url = f"postgresql://{user}:{password}@{host}/postgres"
                print(f"[DB] Auto-configured Supabase IPv4 Pooler URL: {host}")
                return pooler_url
            
            scheme, rest = url.split("://", 1)
            if "@" in rest:
                auth_part, host_part = rest.rsplit("@", 1)
                if ":" in auth_part:
                    user_part, password_part = auth_part.split(":", 1)
                    clean_pass = urllib.parse.quote(urllib.parse.unquote(password_part))
                    sanitized_url = f"{scheme}://{user_part}:{clean_pass}@{host_part}"
                    return sanitized_url
        except Exception as e:
            print(f"[DB] Error sanitizing database URL: {e}")
    return url


db_url = get_sanitized_database_url()

# Adjust engine kwargs for sqlite vs postgresql
connect_args = {}
if db_url.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

engine = create_engine(
    db_url, 
    connect_args=connect_args,
    pool_pre_ping=True
)


SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

class Base(DeclarativeBase):
    pass

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
