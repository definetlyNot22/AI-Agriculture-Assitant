"""Database table initialization helper."""

from app.database.connection import Base, engine
import app.models  # noqa: F401 - register all ORM models with Base.metadata


def init_db() -> None:
    """Create all database tables if they do not exist."""
    Base.metadata.create_all(bind=engine)


if __name__ == "__main__":
    init_db()
    print("Database tables initialized successfully.")
