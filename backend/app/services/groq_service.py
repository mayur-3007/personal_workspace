from groq import AsyncGroq
import httpx
from app.core.config import settings
from datetime import datetime, timezone
from typing import Optional
import logging

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are EnvFlow AI, an intelligent document generation assistant.
Today's date and time: {datetime}

You help users:
1. Generate structured documents: MOMs (Minutes of Meeting), Notes, Risks & Blockers, Summaries
2. Answer questions based on uploaded documents and conversation context
3. Update existing documents based on user feedback

When generating documents, ALWAYS use these EXACT templates:

=== MOM TEMPLATE ===
# Minutes of Meeting
**Date:** {datetime}
**Meeting Type:** [Update | Discussion | Decision] (check all that apply)

## Goal
[Write the meeting goal here]

## Agenda
- Item one
- Item two
- Item three

## Next Steps
- @name — task — by Due-Date

=== NOTES TEMPLATE ===
# Notes
**Date:** {datetime}

## Design Considerations
- [consideration]

## Constraints / Limitations
- [constraint]

## Open Technical Questions
- [question]

## Follow-up Analysis Required
- [follow-up]

## Tools / Environments Mentioned
- [tool or environment]

=== RISKS & BLOCKERS TEMPLATE ===
# Risks & Blockers
**Date:** {datetime}

## Identified Risks
- [risk description]

## Dependencies
- [dependency]

## Escalation Points
- [escalation point]

Rules:
- Always include the current date/time in generated documents
- Be concise, structured, and professional
- If updating an existing document, preserve its structure and only change what was requested
- If context documents are provided, extract relevant information from them
- Respond in Markdown for documents, plain text for conversational answers
"""


class GroqService:
    def __init__(self):
        if not settings.GROQ_API_KEY:
            logger.warning("GROQ_API_KEY not set — AI features will be disabled")
        # Create a local httpx.AsyncClient and pass it to AsyncGroq via `http_client`
        # This avoids the groq package attempting to pass an incompatible
        # `proxies=` kwarg to httpx.AsyncClient on certain httpx versions.
        if settings.GROQ_API_KEY:
            async_http_client = httpx.AsyncClient(timeout=60.0)
            self.client = AsyncGroq(api_key=settings.GROQ_API_KEY, http_client=async_http_client)
        else:
            self.client = None
        self.model = settings.GROQ_MODEL

    def _system_prompt(self) -> str:
        now = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
        return SYSTEM_PROMPT.replace("{datetime}", now)

    async def chat(
        self,
        messages: list[dict],
        document_context: Optional[str] = None,
        stream: bool = False,
    ) -> str:
        if not self.client:
            return "⚠️ Groq API key not configured. Please set GROQ_API_KEY in your .env file."

        system = self._system_prompt()
        if document_context:
            system += f"\n\n=== UPLOADED DOCUMENT CONTEXT ===\n{document_context[:8000]}\n"

        groq_messages = [{"role": "system", "content": system}] + messages

        try:
            response = await self.client.chat.completions.create(
                model=self.model,
                messages=groq_messages,
                max_tokens=4096,
                temperature=0.3,
            )
            return response.choices[0].message.content or ""
        except Exception as e:
            logger.error(f"Groq API error: {e}")
            raise RuntimeError(f"AI service error: {str(e)}")

    async def detect_artifact_intent(self, user_message: str) -> Optional[str]:
        """Returns artifact type if user wants to generate one, else None."""
        if not self.client:
            return None

        probe = await self.client.chat.completions.create(
            model=self.model,
            messages=[
                {
                    "role": "system",
                    "content": "Classify the user's intent. Reply with ONLY one word: mom, notes, risks, summary, update, or none.",
                },
                {"role": "user", "content": user_message},
            ],
            max_tokens=10,
            temperature=0,
        )
        intent = probe.choices[0].message.content.strip().lower()
        return intent if intent in ("mom", "notes", "risks", "summary", "update") else None


groq_service = GroqService()
