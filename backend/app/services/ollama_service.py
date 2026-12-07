import asyncio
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


class HuggingFaceEndpointService:
    """OpenAI-compatible Hugging Face Inference Endpoint client (vLLM engine)."""

    def __init__(self) -> None:
        self.timeout = httpx.Timeout(connect=8, read=180, write=20, pool=5)

    def _headers(self) -> dict[str, str]:
        if not settings.hf_endpoint_url or not settings.hf_token:
            raise HTTPException(
                status_code=503,
                detail="The hosted model is not configured. Add HF_ENDPOINT_URL and HF_TOKEN to the backend environment.",
            )
        return {"Authorization": f"Bearer {settings.hf_token}"}

    async def list_models(self) -> list[str]:
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.get(f"{settings.hf_endpoint_url}/v1/models", headers=self._headers())
                response.raise_for_status()
            names = [item.get("id") for item in response.json().get("data", [])]
            return [name for name in names if name] or [settings.hf_model_id]
        except HTTPException:
            raise
        except (httpx.HTTPError, ValueError) as exc:
            raise HTTPException(status_code=503, detail="Can't reach the hosted Hugging Face model endpoint.") from exc

    async def require_model(self, model: str) -> None:
        if model != settings.hf_model_id and model not in await self.list_models():
            raise HTTPException(status_code=400, detail=f"Model '{model}' is not available on this endpoint.")

    async def embed(self, inputs: Sequence[str]) -> list[list[float]]:
        # This Rune endpoint serves chat only. Documents use keyword retrieval unless embeddings are configured separately.
        return []

    async def stream_chat(self, model: str, messages: list[dict[str, str]]) -> AsyncIterator[str]:
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                async with client.stream(
                    "POST",
                    f"{settings.hf_endpoint_url}/v1/chat/completions",
                    headers={**self._headers(), "Content-Type": "application/json"},
                    json={"model": model, "messages": messages, "stream": True},
                ) as response:
                    response.raise_for_status()
                    async for line in response.aiter_lines():
                        if not line.startswith("data:"):
                            continue
                        payload = line[5:].strip()
                        if payload == "[DONE]":
                            break
                        item = json.loads(payload)
                        token = (item.get("choices") or [{}])[0].get("delta", {}).get("content") or ""
                        if token:
                            yield token
        except HTTPException:
            raise
        except (httpx.HTTPError, ValueError) as exc:
            raise HTTPException(status_code=502, detail="The hosted model endpoint could not finish the reply.") from exc


hosted_model = HuggingFaceEndpointService()


class GeminiService:
    """Google Gemini Developer API client using its free-tier REST streaming endpoint."""

    base_url = "https://generativelanguage.googleapis.com/v1beta"

    def __init__(self) -> None:
        self.timeout = httpx.Timeout(connect=8, read=30, write=20, pool=5)

    def _headers(self) -> dict[str, str]:
        if not settings.gemini_api_key:
            raise HTTPException(
                status_code=503,
                detail="The hosted model is not configured. Add GEMINI_API_KEY to the backend environment.",
            )
        return {"x-goog-api-key": settings.gemini_api_key, "Content-Type": "application/json"}

    async def list_models(self) -> list[str]:
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.get(f"{self.base_url}/models", headers=self._headers())
                response.raise_for_status()
            models = response.json().get("models", [])
            supported = [
                item.get("name", "").removeprefix("models/")
                for item in models
                if "streamGenerateContent" in item.get("supportedGenerationMethods", [])
            ]
            return supported or [settings.gemini_model]
        except HTTPException:
            raise
        except (httpx.HTTPError, ValueError) as exc:
            raise HTTPException(status_code=503, detail="Can't reach the Gemini API. Check its API key and free-tier access.") from exc

    async def require_model(self, model: str) -> None:
        if model != settings.gemini_model and model not in await self.list_models():
            raise HTTPException(status_code=400, detail=f"Model '{model}' is not available on this API key.")

    async def embed(self, inputs: Sequence[str]) -> list[list[float]]:
        return []

    async def stream_chat(self, model: str, messages: list[dict[str, str]]) -> AsyncIterator[str]:
        system_text = "\n\n".join(message["content"] for message in messages if message["role"] == "system")
        contents = [
            {
                "role": "model" if message["role"] == "assistant" else "user",
                "parts": [{"text": message["content"]}],
            }
            for message in messages
            if message["role"] in {"user", "assistant"}
        ]
        url = f"{self.base_url}/models/{model}:streamGenerateContent?alt=sse"
        payload: dict[str, object] = {
            "contents": contents,
            "generationConfig": {
                "maxOutputTokens": 1024,
                "thinkingConfig": {"thinkingLevel": "MINIMAL"},
            },
        }
        if system_text:
            payload["systemInstruction"] = {"parts": [{"text": system_text}]}
        for attempt in range(2):
            try:
                async with httpx.AsyncClient(timeout=self.timeout) as client:
                    async with client.stream("POST", url, headers=self._headers(), json=payload) as response:
                        response.raise_for_status()
                        async for line in response.aiter_lines():
                            if not line.startswith("data:"):
                                continue
                            item = json.loads(line[5:].strip())
                            for candidate in item.get("candidates", []):
                                for part in candidate.get("content", {}).get("parts", []):
                                    token = part.get("text", "")
                                    if token:
                                        yield token
                return
            except HTTPException:
                raise
            except httpx.HTTPStatusError as exc:
                status = exc.response.status_code
                if status == 503 and attempt == 0:
                    await asyncio.sleep(0.8)
                    continue
                if status == 429:
                    detail = "Gemini's free-tier limit was reached. Check Google AI Studio usage or try again after the quota resets."
                    raise HTTPException(status_code=429, detail=detail) from exc
                if status in {401, 403}:
                    detail = "Gemini rejected the API request. Check the API key, model access, and Generative Language API settings."
                    raise HTTPException(status_code=502, detail=detail) from exc
                if status == 503:
                    raise HTTPException(
                        status_code=503,
                        detail="Gemini is temporarily busy. Please try again in a few seconds.",
                    ) from exc
                raise HTTPException(status_code=502, detail=f"Gemini returned HTTP {status}. Check Google AI Studio usage and try again.") from exc
            except httpx.ReadTimeout as exc:
                raise HTTPException(
                    status_code=504,
                    detail="Gemini took too long to start replying. Please try again.",
                ) from exc
            except (httpx.HTTPError, ValueError) as exc:
                raise HTTPException(status_code=502, detail="Gemini couldn't finish the reply. Check model access and free-tier limits.") from exc


gemini_model = GeminiService()


def get_model_service():
    if settings.model_provider == "gemini":
        return gemini_model
    if settings.model_provider == "huggingface":
        return hosted_model
    return ollama
