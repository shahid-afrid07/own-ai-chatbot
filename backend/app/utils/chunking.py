from collections.abc import Iterable


def split_text(text: str, size: int = 1000, overlap: int = 140) -> list[str]:
    normalized = " ".join(text.split())
    if not normalized:
        return []
    chunks: list[str] = []
    start = 0
    while start < len(normalized):
        end = min(start + size, len(normalized))
        if end < len(normalized):
            boundary = normalized.rfind(" ", start + size // 2, end)
            if boundary > start:
                end = boundary
        chunk = normalized[start:end].strip()
        if chunk:
            chunks.append(chunk)
        if end >= len(normalized):
            break
        start = max(end - overlap, start + 1)
    return chunks


def chunk_sections(sections: Iterable[tuple[str, str]]) -> list[tuple[int, str, str]]:
    result: list[tuple[int, str, str]] = []
    for label, text in sections:
        for chunk in split_text(text):
            result.append((len(result), label, chunk))
    return result
