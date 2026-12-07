import json
from collections.abc import AsyncIterator, Sequence

import httpx
from fastapi import HTTPException

from ..config import settings


class OllamaService:
    def __init__(self) -> None:
        self.base_url = settings.ollama_base_url
        self.timeout = httpx.Timeout(connect=3, read=180, write=20, pool=5)

    async def list_models(self) -> list[str]:
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.get(f"{self.base_url}/api/tags")
                response.raise_for_status()
        except (httpx.HTTPError, ValueError) as exc:
            raise HTTPException(
                status_code=503,
                detail=f"Can't reach Ollama at {self.base_url}. Start Ollama and retry.",
            ) from exc
        return [item["name"] for item in response.json().get("models", []) if item.get("name")]

    async def require_model(self, model: str) -> None:
        models = await self.list_models()
        if model not in models:
            raise HTTPException(status_code=400, detail=f"Model '{model}' is not installed in Ollama.")

    async def embed(self, inputs: Sequence[str]) -> list[list[float]]:
        if not inputs:
            return []
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            response = await client.post(
                f"{self.base_url}/api/embed",
                json={"model": settings.embedding_model, "input": list(inputs)},
            )
            response.raise_for_status()
        result = response.json().get("embeddings", [])
        if len(result) != len(inputs):
            raise ValueError("Ollama returned an unexpected number of document embeddings.")
        return result

    async def stream_chat(self, model: str, messages: list[dict[str, str]]) -> AsyncIterator[str]:
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            async with client.stream(
                "POST",
                f"{self.base_url}/api/chat",
                json={"model": model, "messages": messages, "stream": True},
            ) as response:
                response.raise_for_status()
                async for line in response.aiter_lines():
                    if not line:
                        continue
                    item = json.loads(line)
                    token = item.get("message", {}).get("content", "")
                    if token:
                        yield token


ollama = OllamaService()
