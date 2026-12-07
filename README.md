# Rune AI

Rune AI is a private AI chat app. It uses React and Vite, a FastAPI backend, SQLite for conversation and document storage, and supports local Ollama or a hosted Hugging Face Inference Endpoint.

## Requirements

- Python 3.10 or newer
- Node.js 20 or newer
- Ollama installed and running
- At least one chat model installed in Ollama

Optional: install the `nomic-embed-text` Ollama model for semantic document search. If it is not installed, the app falls back to keyword search.

```bash
ollama pull qwen2.5:3b
ollama pull nomic-embed-text
```

Set `OLLAMA_DEFAULT_MODEL` in `.env` if you want a specific installed model selected by default. Otherwise Rune AI selects the first available Ollama model.

## Backend setup

From the repository root, create a local environment and install the dependencies:

```bash
cp .env.example .env
python3 -m venv backend/.venv
source backend/.venv/bin/activate
pip install -r backend/requirements.txt
uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000 --reload
```

Keep Ollama running. The backend creates `data/privatemind.db` and `data/uploads/` on first start. It listens on localhost; uploaded documents and conversation data stay in those local paths.

Open `http://127.0.0.1:8000/docs` to inspect the API.

## Frontend setup

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL printed by the command. Its `/api` proxy sends requests to the FastAPI server on `127.0.0.1:8000`.

## Hosted model mode

The deployed app can use a private Hugging Face Inference Endpoint serving `Qwen/Qwen2.5-3B-Instruct` through the vLLM OpenAI-compatible API. Create an authenticated endpoint in Hugging Face, use a T4 GPU recipe, and enable scale-to-zero with your preferred idle timeout. Configure these backend-only Railway variables:

```text
MODEL_PROVIDER=huggingface
HF_ENDPOINT_URL=https://<your-endpoint-url>
HF_MODEL_ID=Qwen/Qwen2.5-3B-Instruct
HF_TOKEN=<read token for the private endpoint>
APP_PASSWORD=<strong workspace password>
SESSION_SECRET=<random signing secret>
SECURE_COOKIES=true
DATABASE_PATH=/data/rune-ai.db
UPLOAD_DIR=/data/uploads
```

Never put `HF_TOKEN`, the workspace password, or session secret in frontend variables or GitHub. Hugging Face charges for active endpoint compute; scale-to-zero avoids idle compute charges but cold starts add response delay. Uploaded documents and chats are stored on the app's persistent volume. Hosted prompts are processed by the configured model provider.

For local Ollama mode, use the development setup below. When the endpoint does not provide an embedding model, document search uses keyword matching.

## Production connection

When the frontend and API are hosted separately, set `VITE_API_BASE_URL` in the frontend build environment to the API origin (for example, `https://api.example.com`). Set `CORS_ORIGINS` on the backend to the exact public frontend origin. Leave `VITE_API_BASE_URL` blank for local development so Vite continues to use its `/api` proxy.

For public deployment, set `APP_PASSWORD` and `SESSION_SECRET` to enable the password gate before sharing the app. Keep model credentials server-side. The included Dockerfile serves the built frontend and API from one origin, and expects Railway persistent storage at `/data` for the database and uploaded documents.

## Supported documents

Upload text-based PDF, TXT, or Markdown files up to the configured `MAX_UPLOAD_MB` limit (10 MB by default). Scanned PDFs need OCR before upload. When an embedding model is installed, document chunks use local Ollama embeddings; otherwise retrieval uses local keyword ranking.

## API routes

- `GET /api/health` and `GET /api/models`
- `GET`, `POST /api/chats`; `GET`, `DELETE /api/chats/{chat_id}`
- `POST /api/chats/{chat_id}/messages` (Server-Sent Events)
- `GET`, `POST /api/documents`; `DELETE /api/documents/{document_id}`

## Project blueprint

See [`privatemind-structure.yaml`](./privatemind-structure.yaml) for the planned source layout, API endpoints, database tables, and local runtime data locations.
