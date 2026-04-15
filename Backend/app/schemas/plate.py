from typing import Optional

from pydantic import BaseModel, ConfigDict


class PlateRecordSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    plate: str
    owner: str
    location: str
    status: str
    note: str
    image_name: Optional[str] = None
    image_data: Optional[str] = None
    confidence: float
    timestamp: str


class PlateRecordCreate(BaseModel):
    plate: str
    owner: str
    location: str
    status: str
    note: str = ""
    image_name: Optional[str] = None
    image_data: Optional[str] = None
    confidence: float = 0.0


class PlateRecordUpdate(BaseModel):
    plate: str
    owner: str
    location: str
    status: str
    note: str = ""
    image_name: Optional[str] = None
    image_data: Optional[str] = None
    confidence: float = 0.0


class PlateDetectionRequest(BaseModel):
    image_data: Optional[str] = None
    image_name: Optional[str] = None
    plate_hint: Optional[str] = None


class PlateBoundingBox(BaseModel):
    x: float
    y: float
    width: float
    height: float


class PlateDetectionResult(BaseModel):
    plate: str
    confidence: float
    bounding_box: PlateBoundingBox
    image_name: Optional[str] = None
    detector_source: str
