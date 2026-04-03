import markdown as md_lib
import bleach
import re
import logging

logger = logging.getLogger(__name__)

ALLOWED_TAGS = list(bleach.sanitizer.ALLOWED_TAGS) + [
    "p", "h1", "h2", "h3", "h4", "h5", "h6",
    "pre", "code", "blockquote", "ul", "ol", "li",
    "strong", "em", "table", "thead", "tbody", "tr", "th", "td",
    "hr", "br",
]


class ConversionService:
    def text_to_markdown(self, text: str) -> str:
        """Convert plain text to basic Markdown."""
        lines = text.strip().split("\n")
        result = []
        for line in lines:
            stripped = line.strip()
            if not stripped:
                result.append("")
                continue
            # Detect list items
            if stripped.startswith(("-", "*", "•")):
                result.append(f"- {stripped.lstrip('-*• ').strip()}")
            elif re.match(r"^\d+[\.\)]\s", stripped):
                result.append(stripped)
            else:
                result.append(stripped)
        return "\n".join(result)

    def markdown_to_html(self, markdown_text: str) -> str:
        """Convert Markdown to sanitized HTML."""
        html = md_lib.markdown(
            markdown_text,
            extensions=["tables", "fenced_code", "nl2br", "sane_lists"],
        )
        return bleach.clean(html, tags=ALLOWED_TAGS, strip=True)

    def markdown_to_text(self, markdown_text: str) -> str:
        """Convert Markdown to readable plain text by stripping markup."""
        # Remove fenced code blocks
        text = re.sub(r"```[\s\S]*?```", lambda m: m.group().replace("```", ""), markdown_text)
        # Remove inline code
        text = re.sub(r"`([^`]*)`", r"\1", text)
        # Remove headers markers
        text = re.sub(r"^#{1,6}\s+", "", text, flags=re.MULTILINE)
        # Remove bold/italic
        text = re.sub(r"\*{1,3}([^*]+)\*{1,3}", r"\1", text)
        text = re.sub(r"_{1,3}([^_]+)_{1,3}", r"\1", text)
        # Remove links
        text = re.sub(r"\[([^\]]+)\]\([^\)]+\)", r"\1", text)
        # Remove images
        text = re.sub(r"!\[([^\]]*)\]\([^\)]+\)", r"\1", text)
        # Remove horizontal rules
        text = re.sub(r"^[-*_]{3,}\s*$", "", text, flags=re.MULTILINE)
        # Remove blockquote markers
        text = re.sub(r"^>\s+", "", text, flags=re.MULTILINE)
        # Collapse multiple blank lines
        text = re.sub(r"\n{3,}", "\n\n", text)
        return text.strip()

    def extract_text_from_file(self, file_bytes: bytes, filename: str) -> str:
        """Extract readable text from uploaded files."""
        ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""

        if ext in ("txt", "md"):
            return file_bytes.decode("utf-8", errors="replace")

        if ext == "docx":
            try:
                from docx import Document
                import io
                doc = Document(io.BytesIO(file_bytes))
                return "\n".join(p.text for p in doc.paragraphs if p.text.strip())
            except Exception as e:
                logger.error(f"DOCX extraction error: {e}")
                return ""

        if ext == "pdf":
            try:
                import io
                try:
                    import pypdf
                    reader = pypdf.PdfReader(io.BytesIO(file_bytes))
                    return "\n".join(page.extract_text() or "" for page in reader.pages)
                except ImportError:
                    pass
                return "[PDF extraction requires pypdf. Install: pip install pypdf]"
            except Exception as e:
                logger.error(f"PDF extraction error: {e}")
                return ""

        # Fallback: try decode as text
        try:
            return file_bytes.decode("utf-8", errors="replace")
        except Exception:
            return f"[Binary file: {filename}]"


conversion_service = ConversionService()
