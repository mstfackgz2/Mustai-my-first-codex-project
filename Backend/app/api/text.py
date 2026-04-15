from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

import app.services.text as service
from app.config import SessionLocal
from app.schemas.common import ApiResponse
from app.schemas.text import AnalyzeRequest, RequestText, RequestUpdateText

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.delete("/delete/{id}")
async def remove_text(id: int, db: Session = Depends(get_db)):
    text_record = service.remove_text(db, text_id=id)
    if text_record is None:
        raise HTTPException(status_code=404, detail="Kayit bulunamadi.")

    return ApiResponse(
        code="200",
        status="Ok",
        message="Text deleted successfully",
        result=text_record,
    ).model_dump(exclude_none=True)


@router.get("/get/{id}")
async def get_text_by_id(id: int, db: Session = Depends(get_db)):
    text_record = service.get_text_by_id(db, id)
    if text_record is None:
        raise HTTPException(status_code=404, detail="Kayit bulunamadi.")

    return ApiResponse(
        code="200",
        status="Ok",
        message="Text fetched successfully",
        result=text_record,
    ).model_dump(exclude_none=True)


@router.get("/get")
async def get_text(skip: int = 0, limit: int = 50, db: Session = Depends(get_db)):
    texts = service.get_text(db=db, skip=skip, limit=limit)
    return ApiResponse(
        code="200",
        status="Ok",
        message="Texts fetched successfully",
        result=texts,
    ).model_dump(exclude_none=True)


@router.patch("/update")
async def update_text(request: RequestUpdateText, db: Session = Depends(get_db)):
    updated_text = service.update_text(db, text_id=request.id, text=request.text)
    if updated_text is None:
        raise HTTPException(status_code=404, detail="Kayit bulunamadi.")

    return ApiResponse(
        code="200",
        status="Ok",
        message="Text updated successfully",
        result=updated_text,
    ).model_dump(exclude_none=True)


@router.post("/create")
async def create_text(request: RequestText, db: Session = Depends(get_db)):
    created_text = service.create_text(db, request.text)
    return ApiResponse(
        code="200",
        status="Ok",
        message="Text created successfully",
        result=created_text,
    ).model_dump(exclude_none=True)


@router.post("/analyze")
async def analyze_text(request: AnalyzeRequest):
    result = service.analyze_text(request.text)
    return ApiResponse(
        code="200",
        status="Ok",
        message="Analyze completed",
        result=result,
    ).model_dump(exclude_none=True)
