import json
import uuid
from collections.abc import AsyncIterator

from fastapi import HTTPException

from ..database import connect_db, serialize_message, utc_now
from .ollama_service import get_model_service
from .retrieval_service import retrieve_relevant_chunks


def create_chat() -> dict:
    chat_id = str(uuid.uuid4())
    created_at = utc_now()
    with connect_db() as db:
        db.execute(
            "INSERT INTO chats (id, title, created_at) VALUES (?, ?, ?)",
            (chat_id, "New conversation", created_at),
        )
    return {"id": chat_id, "title": "New conversation", "created_at": created_at}


def list_chats() -> list[dict]:
    with connect_db() as db:
        rows = db.execute("SELECT id, title, created_at FROM chats ORDER BY created_at DESC").fetchall()
    return [dict(row) for row in rows]


def chat_exists(chat_id: str) -> bool:
    with connect_db() as db:
        return db.execute("SELECT 1 FROM chats WHERE id = ?", (chat_id,)).fetchone() is not None


def get_messages(chat_id: str) -> list[dict]:
    with connect_db() as db:
        rows = db.execute(
            "SELECT id, role, content, created_at, sources_json FROM messages WHERE chat_id = ? ORDER BY rowid",
            (chat_id,),
        ).fetchall()
    return [serialize_message(row) for row in rows]


def delete_chat(chat_id: str) -> bool:
    with connect_db() as db:
        cursor = db.execute("DELETE FROM chats WHERE id = ?", (chat_id,))
    return cursor.rowcount > 0


def save_user_message(chat_id: str, content: str) -> dict:
    message = {"id": str(uuid.uuid4()), "role": "user", "content": content, "created_at": utc_now(), "sources": []}
    with connect_db() as db:
        db.execute(
            "INSERT INTO messages (id, chat_id, role, content, created_at) VALUES (?, ?, ?, ?, ?)",
            (message["id"], chat_id, "user", content, message["created_at"]),
        )
        row = db.execute("SELECT title FROM chats WHERE id = ?", (chat_id,)).fetchone()
        if row and row["title"] == "New conversation":
            title = " ".join(content.split())[:60]
            if len(" ".join(content.split())) > 60:
                title = title.rstrip() + "…"
            db.execute("UPDATE chats SET title = ? WHERE id = ?", (title or "New conversation", chat_id))
    return message


def _source_payload(chunk: dict) -> dict:
    label = chunk["page_or_section"] or ""
    source = {"id": chunk["document_id"], "filename": chunk["filename"], "text": chunk["text"]}
    if label.startswith("Page ") and label[5:].isdigit():
        source["page"] = int(label[5:])
    elif label and label != "Document":
        source["section"] = label
    return source


def _system_message(sources: list[dict]) -> str:
    base = (
        "You are Rune AI, a helpful AI assistant. Be clear and thoughtful, use simple language, and say when you are uncertain. "
        "Do not claim that information was processed locally unless it actually was."
    )
    if not sources:
        return base
    context = "\n\n".join(f"[{index}] {source['filename']} — {source.get('section') or ('Page ' + str(source['page']) if source.get('page') else 'Document')}\n{source['text']}" for index, source in enumerate(sources, 1))
    return (
        f"{base} Use the local reference excerpts below when they help answer the question. "
        "Cite supporting excerpts inline as [1], [2], and so on. If the excerpts do not answer the question, "
        "say so and answer from your general knowledge separately.\n\nReference excerpts:\n"
        f"{context}"
    )


def _sse(event: str, payload: object) -> bytes:
    return f"event: {event}\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n".encode("utf-8")


async def stream_assistant_reply(chat_id: str, model: str, content: str) -> AsyncIterator[bytes]:
    chunks = await retrieve_relevant_chunks(content)
    sources = [_source_payload(chunk) for chunk in chunks]
    messages = [{"role": "system", "content": _system_message(sources)}]
    messages.extend(
        {"role": message["role"], "content": message["content"]}
        for message in get_messages(chat_id)
        if message["role"] in {"user", "assistant"}
    )

    yield _sse("sources", sources)
    answer: list[str] = []
    try:
        async for token in get_model_service().stream_chat(model, messages):
            answer.append(token)
            yield _sse("token", {"token": token})
        reply = "".join(answer).strip()
        if not reply:
            yield _sse("error", {"detail": "The model returned an empty reply. Try again."})
            return
        with connect_db() as db:
            db.execute(
                """INSERT INTO messages (id, chat_id, role, content, created_at, sources_json)
                   VALUES (?, ?, 'assistant', ?, ?, ?)""",
                (str(uuid.uuid4()), chat_id, reply, utc_now(), json.dumps(sources, ensure_ascii=False)),
            )
        yield _sse("done", {})
    except HTTPException as exc:
        yield _sse("error", {"detail": str(exc.detail)})
    except Exception:
        yield _sse("error", {"detail": "The model couldn't finish the reply. Check its connection and try again."})
