from fastapi import APIRouter
from pydantic import BaseModel
from app.services.conversion_service import conversion_service

router = APIRouter()


class TextInput(BaseModel):
    text: str


class ConvertOut(BaseModel):
    result: str


@router.post("/text-to-markdown", response_model=ConvertOut)
async def text_to_markdown(body: TextInput):
    """Convert plain text to Markdown format."""
    return {"result": conversion_service.text_to_markdown(body.text)}


@router.post("/markdown-to-text", response_model=ConvertOut)
async def markdown_to_text(body: TextInput):
    """Convert Markdown to readable plain text."""
    return {"result": conversion_service.markdown_to_text(body.text)}


@router.post("/markdown-to-html", response_model=ConvertOut)
async def markdown_to_html(body: TextInput):
    """Convert Markdown to sanitized HTML."""
    return {"result": conversion_service.markdown_to_html(body.text)}
