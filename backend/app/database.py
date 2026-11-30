import os
from pathlib import Path
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from app.models import Base
engine = None
SessionLocal = None

def reset_engine():
    global engine, SessionLocal
    if engine is not None: engine.dispose()
    default = 'sqlite:///' + (Path(__file__).resolve().parents[1] / 'vyfood.db').as_posix()
    url = os.getenv('DATABASE_URL', default)
    engine = create_engine(url, connect_args={'check_same_thread':False} if url.startswith('sqlite') else {})
    if url.startswith('sqlite'):
        @event.listens_for(engine, 'connect')
        def configure(connection, record): connection.execute('PRAGMA foreign_keys=ON')
    SessionLocal = sessionmaker(engine, expire_on_commit=False)
    Base.metadata.create_all(engine)

def db():
    if SessionLocal is None: reset_engine()
    with SessionLocal() as session:
        try: yield session
        except Exception:
            session.rollback()
            raise
