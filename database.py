from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, declarative_base

# Use SQLite for testing/development (no PostgreSQL needed)
Basedonne = "sqlite:///ehotels.db"

engine = create_engine(Basedonne, connect_args={"check_same_thread": False} if "sqlite" in Basedonne else {})
BASE = declarative_base()
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)
