from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

class UserSignupIn(BaseModel):
    email: str
    password: str = Field(min_length=6, max_length=128)

class UserLoginIn(BaseModel):
    email: str
    password: str

class UserOut(BaseModel): 
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    role: Literal["user", "admin"]
    created_at: datetime

class TokenOut(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"
