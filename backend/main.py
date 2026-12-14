from fastapi import FastAPI, Depends, HTTPException
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from fastapi.responses import HTMLResponse
import models, schemas
from database import SessionLocal, engine
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
from fastapi import Query
from API_service import search_sounds
from sqlalchemy.exc import IntegrityError
import logging


# Create all tables in the database
models.Base.metadata.create_all(bind=engine)

# Create the FastAPI application
app = FastAPI()

# Add CORS middleware to allow React frontend to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],  # Allow all HTTP methods
    allow_headers=["*"],  # Allow all headers
)

# Dependency to get database session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# CREATE - Add a new item

#Logging configuration
logging.basicConfig(filename='server.log', encoding='utf-8', level=logging.DEBUG)


@app.post("/items/", response_model=schemas.Item)
def create_item(item: schemas.ItemCreate, db: Session = Depends(get_db)):
    db_item = models.Item(**item.model_dump())
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    logging.info("A fresh new item created with id=%s", db_item.id)
    return db_item

# READ - Get all items
@app.get("/items/", response_model=list[schemas.Item])
def read_items(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    items = db.query(models.Item).offset(skip).limit(limit).all()
    logging.info("Retrieved everything %s items", len(items))
    return items

# READ - Get a single item by ID
@app.get("/items/{item_id}", response_model=schemas.Item)
def read_item(item_id: int, db: Session = Depends(get_db)):
    item = db.query(models.Item).filter(models.Item.id == item_id).first()
    if item is None:
        logging.warning("Item id=%s couldn't be found", item_id)
        raise HTTPException(status_code=404, detail="Item not found")
    logging.info("Retrieved item id=%s", item_id)
    return item

# UPDATE - Update an existing item
@app.put("/items/{item_id}", response_model=schemas.Item)
def update_item(item_id: int, item: schemas.ItemCreate, db: Session = Depends(get_db)):
    db_item = db.query(models.Item).filter(models.Item.id == item_id).first()
    if db_item is None:
        logging.warning("Cannot update as the item is missing id=%s", item_id)
        raise HTTPException(status_code=404, detail="Item not found")

    for field, value in item.model_dump().items():
        setattr(db_item, field, value)

    db.commit()
    db.refresh(db_item)
    logging.info("Updated item id=%s", item_id)
    return db_item

# DELETE - Remove an item
@app.delete("/items/{item_id}")
def delete_item(item_id: int, db: Session = Depends(get_db)):
    item = db.query(models.Item).filter(models.Item.id == item_id).first()
    if item is None:
        logging.warning("Cannot delete as the item is missing id=%s", item_id)
        raise HTTPException(status_code=404, detail="Item not found")

    db.delete(item)
    db.commit()
    logging.info("Deleted item id=%s", item_id)
    return {"message": "Item deleted successfully"}


# SoundSpace - Collection REST API
# CREATE - Create a new sound collection
@app.post(
    "/api/collections",
    response_model=schemas.Collection,
    status_code=201
)
def create_collection(
    collection: schemas.CollectionCreate,
    db: Session = Depends(get_db)
):
    db_collection = models.Collection(
        **collection.model_dump()
    )

    db.add(db_collection)
    db.commit()
    db.refresh(db_collection)

    logging.info(
        "Created collection id=%s", db_collection.id
    )

    return db_collection


# READ - Retrieve all sound collections
@app.get(
    "/api/collections",
    response_model=list[schemas.Collection]
)
def read_collections(db: Session = Depends(get_db)):
    collections = db.query(models.Collection).all()

    logging.info(
        "Retrieved %s collections", len(collections)
    )

    return collections


# SoundSpace - Sound Discovery API
@app.get("/api/sounds/search")
def discover_sounds(
    query: str = Query(
        ...,
        min_length=1,
        max_length=100
    ),
    page: int = Query(default=1, ge=1)
):
    query = query.strip()

    if not query:
        raise HTTPException(
            status_code=422,
            detail="Search query cannot be empty"
        )

    return search_sounds(query, page)


# READ - Retrieve a single collection
@app.get(
    "/api/collections/{collection_id}",
    response_model=schemas.Collection
)
def read_collection(
    collection_id: int,
    db: Session = Depends(get_db)
):
    collection = db.query(models.Collection).filter(
        models.Collection.id == collection_id
    ).first()

    if collection is None:
        raise HTTPException(
            status_code=404,
            detail="Collection not found"
        )

    return collection


# UPDATE - Update an existing collection
@app.put(
    "/api/collections/{collection_id}",
    response_model=schemas.Collection
)
def update_collection(
    collection_id: int,
    collection: schemas.CollectionCreate,
    db: Session = Depends(get_db)
):
    db_collection = db.query(models.Collection).filter(
        models.Collection.id == collection_id
    ).first()

    if db_collection is None:
        raise HTTPException(
            status_code=404,
            detail="Collection not found"
        )

    for field, value in collection.model_dump().items():
        setattr(db_collection, field, value)

    db.commit()
    db.refresh(db_collection)

    logging.info(
        "Updated collection id=%s", collection_id
    )

    return db_collection


# DELETE - Remove a sound collection
@app.delete("/api/collections/{collection_id}")
def delete_collection(
    collection_id: int,
    db: Session = Depends(get_db)
):
    collection = db.query(models.Collection).filter(
        models.Collection.id == collection_id
    ).first()

    if collection is None:
        raise HTTPException(
            status_code=404,
            detail="Collection not found"
        )

    db.delete(collection)
    db.commit()

    logging.info(
        "Deleted collection id=%s", collection_id
    )

    return {"message": "Collection deleted successfully"}


# SoundSpace - Collection Sound REST API

# CREATE - Save a sound to a collection
@app.post(
    "/api/collections/{collection_id}/sounds",
    response_model=schemas.CollectionSound,
    status_code=201
)
def add_sound_to_collection(
    collection_id: int,
    sound: schemas.CollectionSoundCreate,
    db: Session = Depends(get_db)
):
    collection = db.query(models.Collection).filter(
        models.Collection.id == collection_id
    ).first()

    if collection is None:
        raise HTTPException(
            status_code=404,
            detail="Collection not found"
        )

    existing_sound = db.query(models.CollectionSound).filter(
        models.CollectionSound.collection_id == collection_id,
        models.CollectionSound.freesound_id == sound.freesound_id
    ).first()

    if existing_sound is not None:
        raise HTTPException(
            status_code=409,
            detail="Sound already exists in this collection"
        )

    db_sound = models.CollectionSound(
        collection_id=collection_id,
        **sound.model_dump()
    )

    db.add(db_sound)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()

        duplicate = db.query(models.CollectionSound).filter(
            models.CollectionSound.collection_id == collection_id,
            models.CollectionSound.freesound_id == sound.freesound_id
        ).first()

        if duplicate is not None:
            raise HTTPException(
                status_code=409,
                detail="Sound already exists in this collection"
            )

        raise

    db.refresh(db_sound)

    logging.info(
        "Saved sound id=%s to collection id=%s",
        db_sound.id,
        collection_id
    )

    return db_sound


# READ - Retrieve sounds from a collection
@app.get(
    "/api/collections/{collection_id}/sounds",
    response_model=list[schemas.CollectionSound]
)
def get_collection_sounds(
    collection_id: int,
    db: Session = Depends(get_db)
):
    collection = db.query(models.Collection).filter(
        models.Collection.id == collection_id
    ).first()

    if collection is None:
        raise HTTPException(
            status_code=404,
            detail="Collection not found"
        )

    sounds = db.query(models.CollectionSound).filter(
        models.CollectionSound.collection_id == collection_id
    ).order_by(models.CollectionSound.id).all()

    logging.info(
        "Retrieved %s sounds from collection id=%s",
        len(sounds),
        collection_id
    )

    return sounds


# DELETE - Remove a sound from a collection
@app.delete(
    "/api/collections/{collection_id}/sounds/{sound_id}"
)
def remove_sound_from_collection(
    collection_id: int,
    sound_id: int,
    db: Session = Depends(get_db)
):
    sound = db.query(models.CollectionSound).filter(
        models.CollectionSound.id == sound_id,
        models.CollectionSound.collection_id == collection_id
    ).first()

    if sound is None:
        raise HTTPException(
            status_code=404,
            detail="Sound not found in collection"
        )

    db.delete(sound)
    db.commit()

    logging.info(
        "Removed sound id=%s from collection id=%s",
        sound_id,
        collection_id
    )

    return {"message": "Sound removed successfully"}

frontend_build = Path(__file__).resolve().parent.parent / "frontend" / "build"
if frontend_build.is_dir():
    app.mount("/", StaticFiles(directory=frontend_build, html=True), name="frontend")
else:
    logging.warning("Frontend build not found at %s", frontend_build)