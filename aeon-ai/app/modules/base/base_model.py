from datetime import datetime
from typing import Optional, Any
from sqlmodel import Column, DateTime, Field, SQLModel, func
from pydantic import model_validator

class AeonBaseModel(SQLModel):
    """
    Base model for all SQLModel entities in Project Aeon.
    Provides standard primary key and audit timestamps.
    """
    
    id: Optional[int] = Field(default=None, primary_key=True, index=True)

    created_at: datetime = Field(
        sa_column=Column(
            DateTime(timezone=True), 
            default=func.now(),
            nullable=False
        ),
        description="Timestamp when the record was created (DB-managed)."
    )
    
    updated_at: datetime = Field(
        sa_column=Column(
            DateTime(timezone=True), 
            default=func.now(), 
            onupdate=func.now(),
            nullable=False
        ),
        description="Timestamp of the last update to the record (DB-managed)."
    )

    model_config = {
        "from_attributes": True,
    }

BaseModel = AeonBaseModel