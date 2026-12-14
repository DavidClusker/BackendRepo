from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    ForeignKey,
    UniqueConstraint
)
from sqlalchemy.orm import relationship
from database import Base


# Original lecturer Item model
class Item(Base):
    __tablename__ = "items"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True, unique=True)
    description = Column(String, index=True)


# SoundSpace Collection model
class Collection(Base):
    __tablename__ = "collections"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, index=True)
    description = Column(String(500), nullable=True)

    sounds = relationship(
        "CollectionSound",
        back_populates="collection",
        cascade="all, delete-orphan"
    )


# SoundSpace Saved Sound model
class CollectionSound(Base):
    __tablename__ = "collection_sounds"

    __table_args__ = (
        UniqueConstraint(
            "collection_id",
            "freesound_id",
            name="unique_collection_sound"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)

    collection_id = Column(
        Integer,
        ForeignKey("collections.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    freesound_id = Column(Integer, nullable=False)
    name = Column(String(255), nullable=False)
    username = Column(String(255), nullable=False)
    duration = Column(Float, nullable=False)
    preview_url = Column(String(2048), nullable=False)
    license = Column(String(2048), nullable=False)
    source_url = Column(String(2048), nullable=False)

    collection = relationship(
        "Collection",
        back_populates="sounds"
    )