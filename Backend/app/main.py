from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.model import Plate as _plate_model  # noqa: F401
from app.model import Text as _text_model  # noqa: F401
from app.api.plate import router as plate_router
from app.api.text import get_db, router as text_router
from app.config import Base, SessionLocal, engine
from app.services.plate import seed_records

app = FastAPI(title="MustAI API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(text_router, prefix="/text", tags=["text"])
app.include_router(plate_router, prefix="/plate", tags=["plate"])


@app.get("/")
async def root():
    return {"status": "ok", "service": "mustai-api"}


@app.on_event("startup")
def create_tables():
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        seed_records(db)
    finally:
        db.close()
