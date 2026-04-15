from sqlalchemy import Column, Float, Integer, String, Text

from app.config import Base


class PlateRecord(Base):
    __tablename__ = "plate_records"

    id = Column(Integer, primary_key=True, index=True)
    plate = Column(String, nullable=False, index=True)
    owner = Column(String, nullable=False)
    location = Column(String, nullable=False)
    status = Column(String, nullable=False, default="Incelemede")
    note = Column(Text, nullable=False, default="")
    image_name = Column(String, nullable=True)
    image_data = Column(Text, nullable=True)
    confidence = Column(Float, nullable=False, default=0.0)
    timestamp = Column(String, nullable=False)
