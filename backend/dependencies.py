"""Shared FastAPI dependencies."""
from fastapi import Header, HTTPException


async def verify_content_type(content_type: str = Header(default="")):
    """Optional: enforce content type for JSON endpoints."""
    pass
