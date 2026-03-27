from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, declarative_base

Basedonne= "postgresql://postgres:Admin@localhost:5433/postgres"

engine = create_engine(Basedonne,connect_args={ "options": "-csearch_path=ehotels"})
BASE = declarative_base()
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)
