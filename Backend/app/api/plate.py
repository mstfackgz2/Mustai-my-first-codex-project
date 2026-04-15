from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

import app.services.plate as service
from app.api.text import get_db
from app.schemas.common import ApiResponse
from app.schemas.plate import PlateDetectionRequest, PlateRecordCreate, PlateRecordUpdate

router = APIRouter()


@router.get("/records")
async def list_records(skip: int = 0, limit: int = 50, db: Session = Depends(get_db)):
    records = service.list_records(db, skip=skip, limit=limit)
    return ApiResponse(
        code="200",
        status="Ok",
        message="Plate records fetched successfully",
        result=records,
    ).model_dump(exclude_none=True)


@router.get("/records/{record_id}")
async def get_record(record_id: int, db: Session = Depends(get_db)):
    record = service.get_record_by_id(db, record_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Plaka kaydi bulunamadi.")

    return ApiResponse(
        code="200",
        status="Ok",
        message="Plate record fetched successfully",
        result=record,
    ).model_dump(exclude_none=True)


@router.post("/records")
async def create_record(request: PlateRecordCreate, db: Session = Depends(get_db)):
    record = service.create_record(db, **request.model_dump())
    return ApiResponse(
        code="200",
        status="Ok",
        message="Plate record created successfully",
        result=record,
    ).model_dump(exclude_none=True)


@router.patch("/records/{record_id}")
async def update_record(record_id: int, request: PlateRecordUpdate, db: Session = Depends(get_db)):
    record = service.update_record(db, record_id=record_id, **request.model_dump())
    if record is None:
        raise HTTPException(status_code=404, detail="Plaka kaydi bulunamadi.")

    return ApiResponse(
        code="200",
        status="Ok",
        message="Plate record updated successfully",
        result=record,
    ).model_dump(exclude_none=True)


@router.delete("/records/{record_id}")
async def delete_record(record_id: int, db: Session = Depends(get_db)):
    record = service.delete_record(db, record_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Plaka kaydi bulunamadi.")

    return ApiResponse(
        code="200",
        status="Ok",
        message="Plate record deleted successfully",
        result=record,
    ).model_dump(exclude_none=True)


@router.post("/detect")
async def detect_plate(request: PlateDetectionRequest):
    detection = service.detect_plate(request.image_data, request.image_name, request.plate_hint)
    return ApiResponse(
        code="200",
        status="Ok",
        message="Plate detection completed",
        result=detection,
    ).model_dump(exclude_none=True)
