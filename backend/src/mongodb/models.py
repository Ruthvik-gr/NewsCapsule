from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class NewsModel(BaseModel):
    title: str
    source: str
    description: str = ""
    media: Optional[str] = None
    timestamp: datetime
    finetuned:str
