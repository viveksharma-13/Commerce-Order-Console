"""Pydantic request/response schemas."""
from __future__ import annotations

from pydantic import BaseModel, Field


class OrderItemIn(BaseModel):
    product_id: int = Field(gt=0)
    quantity: int = Field(gt=0)


class OrderCreate(BaseModel):
    customer_name: str = Field(min_length=1, max_length=120)
    customer_email: str = Field(min_length=3, max_length=254)
    items: list[OrderItemIn] = Field(min_length=1)
    notes: str = Field(default="", max_length=500)


class OrderStatusUpdate(BaseModel):
    status: str = Field(pattern="^(placed|packed|shipped|cancelled)$")


class ErrorBody(BaseModel):
    code: str
    message: str
    details: dict = Field(default_factory=dict)


class ErrorResponse(BaseModel):
    error: ErrorBody
