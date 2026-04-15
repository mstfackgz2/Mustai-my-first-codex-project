from typing import Optional

from pydantic import BaseModel, ConfigDict


class TextSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: Optional[int] = None
    text: Optional[str] = None
    label: Optional[str] = None


class RequestText(BaseModel):
    text: str


class RequestUpdateText(BaseModel):
    id: int
    text: str


class AnalyzeRequest(BaseModel):
    text: str


class AnalyzeResult(BaseModel):
    sentiment: str
    score: float
