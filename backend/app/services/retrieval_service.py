import json
import math
import re
from collections import Counter

from ..config import settings
from ..database import connect_db
from .ollama_service import ollama


TOKEN_PATTERN = re.compile(r"[\w'-]+", re.UNICODE)


def _tokens(text: str) -> list[str]:
    return [token.casefold() for token in TOKEN_PATTERN.findall(text) if len(token) > 1]


def _cosine(left: list[float], right: list[float]) -> float:
    if not left or len(left) != len(right):
        return 0.0
    dot = sum(a * b for a, b in zip(left, right))
    left_norm = math.sqrt(sum(value * value for value in left))
    right_norm = math.sqrt(sum(value * value for value in right))
    return dot / (left_norm * right_norm) if left_norm and right_norm else 0.0


def _keyword_scores(query: str, chunks: list[dict]) -> list[tuple[float, dict]]:
    query_terms = Counter(_tokens(query))
    if not query_terms or not chunks:
        return []
    corpus_terms = [_tokens(chunk["text"]) for chunk in chunks]
    document_frequency = Counter(term for terms in corpus_terms for term in set(terms))
    total_docs = len(corpus_terms)
    average_length = sum(map(len, corpus_terms)) / max(total_docs, 1)
    ranked: list[tuple[float, dict]] = []
    for chunk, terms in zip(chunks, corpus_terms):
        frequencies = Counter(terms)
        score = 0.0
        for term, query_frequency in query_terms.items():
            frequency = frequencies[term]
            if not frequency:
                continue
            inverse_frequency = math.log(1 + (total_docs - document_frequency[term] + 0.5) / (document_frequency[term] + 0.5))
            denominator = frequency + 1.2 * (1 - 0.75 + 0.75 * len(terms) / max(average_length, 1))
            score += inverse_frequency * (frequency * 2.2 / denominator) * min(query_frequency, 2)
        if score > 0:
            ranked.append((score, chunk))
    return sorted(ranked, key=lambda item: item[0], reverse=True)


async def retrieve_relevant_chunks(query: str, limit: int = 4) -> list[dict]:
    with connect_db() as db:
        rows = db.execute(
            """SELECT c.text, c.page_or_section, c.embedding, d.id AS document_id, d.filename
               FROM document_chunks c JOIN documents d ON d.id = c.document_id"""
        ).fetchall()
    chunks = [dict(row) for row in rows]
    if not chunks:
        return []

    if settings.embedding_model and any(chunk["embedding"] for chunk in chunks):
        try:
            query_embedding = (await ollama.embed([query]))[0]
            ranked_vectors = [
                (_cosine(query_embedding, json.loads(chunk["embedding"])), chunk)
                for chunk in chunks
                if chunk["embedding"]
            ]
            ranked_vectors = [item for item in ranked_vectors if item[0] > 0]
            if ranked_vectors:
                ranked_vectors.sort(key=lambda item: item[0], reverse=True)
                return [chunk for _, chunk in ranked_vectors[:limit]]
        except Exception:
            # Keyword retrieval remains available when the embedding model is stopped.
            pass

    return [chunk for _, chunk in _keyword_scores(query, chunks)[:limit]]
