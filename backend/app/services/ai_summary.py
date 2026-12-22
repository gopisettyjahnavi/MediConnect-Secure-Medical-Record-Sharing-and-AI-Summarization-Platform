import json
import re
from typing import Any, Dict, Optional, Tuple

from app.config import settings

SYSTEM_PROMPT = """You are a clinical document summarization assistant inside MediConnect.
Summarize the medical record accurately and clearly for a patient and their physician.
Respond strictly in valid JSON with these exact keys:
{
  "overview": "Concise 2-4 sentence plain-language summary.",
  "key_findings": ["bullet point", ...],
  "medications": ["medication name, dosage, duration if present", ...],
  "abnormal_values": ["lab marker with value and flag if present", ...],
  "recommended_actions": ["follow-up or lifestyle instruction mentioned in the record", ...],
  "disclaimer": "AI-generated summary for informational purposes only. Always consult a licensed physician."
}
Never fabricate values or diagnoses not present in the source text."""


def _parse_json_response(raw: str) -> Dict[str, Any]:
    cleaned = raw.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    return json.loads(cleaned)


def _offline_fallback_summary(text: str, title: str) -> Tuple[str, Dict[str, Any], str]:
    """Deterministic local summary used when no Groq/OpenAI API key is configured."""
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    abnormal = [
        ln
        for ln in lines
        if any(tag in ln.upper() for tag in ["HIGH", "LOW", "ELEVATED", "ABNORMAL", "POSITIVE"])
    ][:6]
    meds = [
        ln
        for ln in lines
        if any(
            kw in ln.lower()
            for kw in ["mg", "mcg", "iu", "tablet", "capsule", "spray", "syrup", "once daily", "twice daily"]
        )
    ][:6]
    actions = [
        ln
        for ln in lines
        if any(
            kw in ln.lower()
            for kw in ["follow up", "follow-up", "recheck", "repeat", "avoid", "increase", "consult", "advice"]
        )
    ][:5]
    findings = [
        ln for ln in lines if ln not in abnormal and ln not in meds and len(ln) > 12
    ][:5]

    overview = (
        f"Offline summary for '{title}': extracted {len(lines)} text lines"
        + (f", {len(abnormal)} flagged value(s)" if abnormal else "")
        + (f", and {len(meds)} medication mention(s)" if meds else "")
        + ". Configure GROQ_API_KEY or OPENAI_API_KEY in backend/.env for full LLM summarization."
    )

    structured = {
        "overview": overview,
        "key_findings": findings or ["See extracted document text for full details."],
        "medications": meds,
        "abnormal_values": abnormal,
        "recommended_actions": actions
        or ["Review this report with a licensed healthcare professional."],
        "disclaimer": (
            "Offline heuristic summary (no LLM API key configured). "
            "Always consult a licensed physician."
        ),
    }
    return overview, structured, "offline-fallback"


def summarize_medical_text(
    text: str,
    title: str = "Medical Record",
    provider_override: Optional[str] = None,
) -> Tuple[str, Dict[str, Any], str]:
    """
    Summarize extracted medical record text via Groq or OpenAI.
    Falls back cleanly to offline heuristic summary when API keys are absent.
    Returns (summary_text, structured_dict, provider_used).
    """
    cleaned_text = (text or "").strip()
    if not cleaned_text:
        return _offline_fallback_summary("No text extracted from document.", title)

    provider = (provider_override or settings.LLM_PROVIDER or "groq").lower()
    user_prompt = f"Record Title: {title}\n\nDocument Text:\n{cleaned_text[:12000]}"

    # Groq
    if provider == "groq" and settings.GROQ_API_KEY:
        try:
            from groq import Groq

            client = Groq(api_key=settings.GROQ_API_KEY)
            resp = client.chat.completions.create(
                model=settings.GROQ_MODEL,
                temperature=0.2,
                response_format={"type": "json_object"},
                messages=[
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": user_prompt},
                ],
            )
            data = _parse_json_response(resp.choices[0].message.content)
            return data.get("overview", ""), data, f"groq:{settings.GROQ_MODEL}"
        except Exception:
            pass

    # OpenAI
    if (provider == "openai" or settings.OPENAI_API_KEY) and settings.OPENAI_API_KEY:
        try:
            from openai import OpenAI

            client = OpenAI(api_key=settings.OPENAI_API_KEY)
            resp = client.chat.completions.create(
                model=settings.OPENAI_MODEL,
                temperature=0.2,
                response_format={"type": "json_object"},
                messages=[
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": user_prompt},
                ],
            )
            data = _parse_json_response(resp.choices[0].message.content)
            return data.get("overview", ""), data, f"openai:{settings.OPENAI_MODEL}"
        except Exception:
            pass

    return _offline_fallback_summary(cleaned_text, title)
