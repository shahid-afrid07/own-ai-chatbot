# Rune AI

Rune AI is a local-first AI chat app. It uses React and Vite, a FastAPI backend, SQLite for local conversation and document storage, and Ollama for local model responses.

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

## Production connection

When the frontend and API are hosted separately, set `VITE_API_BASE_URL` in the frontend build environment to the API origin (for example, `https://api.example.com`). Set `CORS_ORIGINS` on the backend to the exact public frontend origin. Leave `VITE_API_BASE_URL` blank for local development so Vite continues to use its `/api` proxy.

Rune AI calls Ollama from the FastAPI backend. A public deployment therefore needs an Ollama service reachable by the backend, plus persistent storage for the SQLite database and uploaded documents. The API currently has no user authentication; do not expose it publicly until access control is added. Keep `DATABASE_PATH`, `UPLOAD_DIR`, and `OLLAMA_BASE_URL` in the backend environment, and never commit `.env`, local databases, or uploaded documents.

## Supported documents

Upload text-based PDF, TXT, or Markdown files up to the configured `MAX_UPLOAD_MB` limit (10 MB by default). Scanned PDFs need OCR before upload. When an embedding model is installed, document chunks use local Ollama embeddings; otherwise retrieval uses local keyword ranking.

## API routes

- `GET /api/health` and `GET /api/models`
- `GET`, `POST /api/chats`; `GET`, `DELETE /api/chats/{chat_id}`
- `POST /api/chats/{chat_id}/messages` (Server-Sent Events)
- `GET`, `POST /api/documents`; `DELETE /api/documents/{document_id}`

## Project blueprint

See [`privatemind-structure.yaml`](./privatemind-structure.yaml) for the planned source layout, API endpoints, database tables, and local runtime data locations.
