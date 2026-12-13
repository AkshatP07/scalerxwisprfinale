"""
Party reconciliation pipeline: rename a party or merge two party names ("is same as"),
then propagate the canonical name across the consultation transcript, summary, snapshot,
facts, timeline, tasks, and search index.
"""

from __future__ import annotations

import logging
import re
import uuid
from typing import Any, Literal, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from models import (
    Brief,
    CaseFact,
    FactCategory,
    Task,
    TimelineEvent,
    TranscriptSegment,
    User,
)
from services.categorizer import confirm_summary_and_extract_snapshot
from services.retrieval import sync_case
from services.versioning import SUMMARY_FIELDS, record_version, snapshot

logger = logging.getLogger("casesaathi.party_reconcile")


def _replace_name(text: Optional[str], source_name: str, target_name: str) -> Optional[str]:
    if not text or not source_name.strip():
        return text
    pattern = re.compile(rf"(?<!\w){re.escape(source_name.strip())}(?!\w)", re.IGNORECASE)
    return pattern.sub(target_name.strip(), text)


def _replace_in_value(val: Any, source_name: str, target_name: str) -> Any:
    if isinstance(val, str):
        return _replace_name(val, source_name, target_name) or val
    if isinstance(val, list):
        return [_replace_in_value(item, source_name, target_name) for item in val]
    if isinstance(val, dict):
        return {k: _replace_in_value(v, source_name, target_name) for k, v in val.items()}
    return val


def _dedupe_parties(items: list[str]) -> list[str]:
    out: list[str] = []
    seen: set[str] = set()
    for raw in items:
        clean = (raw or "").strip()
        key = clean.lower()
        if clean and key not in seen:
            seen.add(key)
            out.append(clean)
    return out


async def reconcile_parties(
    session: AsyncSession,
    *,
    brief: Brief,
    action: Literal["rename", "merge"],
    source_name: str,
    target_name: str,
    actor: User,
) -> dict[str, Any]:
    """
    Rename `source_name` -> `target_name` (or merge `source_name` into `target_name`),
    update transcript/summary/verified records, and rerun the full extraction pipeline.
    """
    src = source_name.strip()
    dst = target_name.strip()
    if not src or not dst:
        raise ValueError("Both source and target party names are required.")
    if src.lower() == dst.lower() and src == dst:
        raise ValueError("Source and target party names are identical.")

    # 1. Update transcript segments for this consultation so every downstream rerun sees `dst`.
    seg_res = await session.execute(
        select(TranscriptSegment).where(TranscriptSegment.consultation_id == brief.consultation_id)
    )
    for seg in seg_res.scalars().all():
        seg.original_text = _replace_name(seg.original_text, src, dst) or seg.original_text
        if seg.translated_text:
            seg.translated_text = _replace_name(seg.translated_text, src, dst)
        if seg.edited_text:
            seg.edited_text = _replace_name(seg.edited_text, src, dst)

    # 2. Update the narrative summary and summary_sections on the brief.
    summary_before = snapshot(brief, SUMMARY_FIELDS)
    new_summary = _replace_name(brief.summary, src, dst) or brief.summary
    summary_changed = new_summary != brief.summary
    brief.summary = new_summary

    snap = dict(brief.structured_snapshot or {})
    if isinstance(snap.get("summary_sections"), dict):
        snap["summary_sections"] = _replace_in_value(snap["summary_sections"], src, dst)

    # Update parties list in-place before rerun (preserving order, deduplicating on merge).
    current_snap = dict(snap.get("snapshot") or {})
    parties = list(current_snap.get("parties_involved") or brief.parties or [])
    updated_parties = _dedupe_parties([dst if p.strip().lower() == src.lower() else (_replace_name(p, src, dst) or p) for p in parties])
    if dst.lower() not in {p.lower() for p in updated_parties}:
        updated_parties.append(dst)
    brief.parties = updated_parties
    if current_snap:
        current_snap["parties_involved"] = updated_parties
        snap["snapshot"] = current_snap
    brief.structured_snapshot = snap

    if summary_changed:
        await record_version(
            session,
            case_id=brief.case_id,
            entity_type="consultation_summary",
            entity_id=brief.id,
            data=snapshot(brief, SUMMARY_FIELDS),
            previous=summary_before,
            action="edited",
            actor=actor,
            source="manual",
            note=f"Party {action}: {src} -> {dst}",
        )

    # 3. Update existing facts (including verified/edited ones) and deduplicate PARTY facts.
    facts_res = await session.execute(
        select(CaseFact).where(CaseFact.case_id == brief.case_id)
    )
    all_facts = list(facts_res.scalars().all())
    seen_party_facts: set[str] = set()
    for fact in all_facts:
        replaced = _replace_name(fact.statement, src, dst) or fact.statement
        if fact.category == FactCategory.PARTY:
            key = replaced.strip().lower()
            if key in seen_party_facts:
                await session.delete(fact)
                continue
            seen_party_facts.add(key)
        if replaced != fact.statement:
            fact.statement = replaced

    # 4. Update existing timeline events and tasks on the case.
    ev_res = await session.execute(
        select(TimelineEvent).where(TimelineEvent.case_id == brief.case_id)
    )
    for ev in ev_res.scalars().all():
        ev.description = _replace_name(ev.description, src, dst) or ev.description

    task_res = await session.execute(
        select(Task).where(Task.case_id == brief.case_id)
    )
    for task in task_res.scalars().all():
        task.title = _replace_name(task.title, src, dst) or task.title
        if task.description:
            task.description = _replace_name(task.description, src, dst)

    await session.flush()

    # 5. Rerun the full extraction pipeline (snapshot, facts, candidate timeline, suggested tasks).
    # If the LLM extraction step fails or times out, fall back to the deterministic replacements already applied.
    try:
        result = await confirm_summary_and_extract_snapshot(
            session=session,
            brief_id=brief.id,
            actor_user_id=actor.id,
            actor=actor,
            source="manual",
            note=f"Rerun after party {action}: {src} -> {dst}",
            force=True,
        )
    except Exception as exc:
        logger.warning("party_reconcile re-extraction failed, using deterministic fallback: %r", exc)
        result = {
            "brief_id": str(brief.id),
            "summary_status": brief.summary_status,
            "summary": brief.summary,
            "degraded": True,
        }

    # 6. Guarantee canonical party list after LLM re-extraction (never re-introduce `src`).
    await session.refresh(brief)
    final_snap = dict(brief.structured_snapshot or {})
    final_inner = dict(final_snap.get("snapshot") or {})
    reextracted_parties = list(final_inner.get("parties_involved") or brief.parties or [])
    final_parties = _dedupe_parties(
        [dst if p.strip().lower() == src.lower() else (_replace_name(p, src, dst) or p) for p in reextracted_parties]
    )
    if dst.lower() not in {p.lower() for p in final_parties}:
        final_parties.append(dst)
    # Also ensure `src` doesn't linger in any snapshot text fields if the LLM quoted something.
    final_inner = _replace_in_value(final_inner, src, dst)
    final_inner["parties_involved"] = final_parties
    final_snap["snapshot"] = final_inner
    brief.structured_snapshot = final_snap
    brief.parties = final_parties
    await session.commit()

    # 7. Refresh the case search index so Q&A/search sees the updated names.
    try:
        await sync_case(session, brief.case_id)
    except Exception as exc:
        logger.warning("party_reconcile search sync failed case=%s: %r", brief.case_id, exc)

    result["snapshot"] = final_inner
    result["parties_involved"] = final_parties
    return result
