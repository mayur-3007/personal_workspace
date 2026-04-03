import os
import uuid
from datetime import datetime, timezone
from app.core.config import settings
from app.services.conversion_service import conversion_service
import logging

logger = logging.getLogger(__name__)


class ExportService:
    def _ensure_output_dir(self):
        os.makedirs(settings.OUTPUT_DIR, exist_ok=True)

    def export_markdown(self, content: str, title: str) -> str:
        self._ensure_output_dir()
        filename = f"{uuid.uuid4().hex}_{title[:30].replace(' ', '_')}.md"
        path = os.path.join(settings.OUTPUT_DIR, filename)
        with open(path, "w", encoding="utf-8") as f:
            f.write(content)
        return path

    def export_txt(self, content: str, title: str) -> str:
        self._ensure_output_dir()
        text = conversion_service.markdown_to_text(content)
        filename = f"{uuid.uuid4().hex}_{title[:30].replace(' ', '_')}.txt"
        path = os.path.join(settings.OUTPUT_DIR, filename)
        with open(path, "w", encoding="utf-8") as f:
            f.write(text)
        return path

    def export_docx(self, content: str, title: str) -> str:
        self._ensure_output_dir()
        try:
            from docx import Document
            from docx.shared import Pt
            import re

            doc = Document()
            doc.add_heading(title, level=0)

            text = conversion_service.markdown_to_text(content)
            for para in text.split("\n"):
                if para.strip():
                    doc.add_paragraph(para.strip())

            filename = f"{uuid.uuid4().hex}_{title[:30].replace(' ', '_')}.docx"
            path = os.path.join(settings.OUTPUT_DIR, filename)
            doc.save(path)
            return path
        except Exception as e:
            logger.error(f"DOCX export error: {e}")
            raise RuntimeError(f"DOCX export failed: {str(e)}")


export_service = ExportService()
