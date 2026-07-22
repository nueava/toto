"""SQLite persistence for saved combos and their tracked outcomes."""
import os
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy import String, Integer, DateTime, create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker

# Configurable so production can point at a persistent volume (TOTO_DB=/data/toto.db).
DB_PATH = Path(os.environ.get("TOTO_DB", Path(__file__).parent.parent / "data" / "toto.db"))
DB_PATH.parent.mkdir(parents=True, exist_ok=True)
engine = create_engine(f"sqlite:///{DB_PATH}", echo=False)
SessionLocal = sessionmaker(bind=engine, autoflush=False)


class Base(DeclarativeBase):
    pass


class SavedCombo(Base):
    __tablename__ = "saved_combos"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    handle: Mapped[str] = mapped_column(String(40), default="anon")
    numbers: Mapped[str] = mapped_column(String(40))        # "3,15,22,31,40,49"
    lens: Mapped[str] = mapped_column(String(24), default="statistician")
    note: Mapped[str] = mapped_column(String(280), default="")
    prize_sharing_score: Mapped[float] = mapped_column(default=0.0)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=lambda: datetime.now(timezone.utc))

    def as_dict(self):
        return {
            "id": self.id,
            "handle": self.handle,
            "numbers": [int(x) for x in self.numbers.split(",") if x],
            "lens": self.lens,
            "note": self.note,
            "prize_sharing_score": self.prize_sharing_score,
            "created_at": self.created_at.isoformat(),
        }


def init_db():
    Base.metadata.create_all(engine)
