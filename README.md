# Own AI Chatbot

PrivateMind is a local-first AI chatbot interface built with React and Vite. This repository currently contains the frontend and the planned project structure. The FastAPI and Ollama backend is a separate next step.

## Frontend setup

```bash
cd frontend
npm install
npm run dev
```

The Vite development server proxies `/api` requests to `http://127.0.0.1:8000`. Start the FastAPI backend on that address to use chat, model status, and document upload. The frontend shows a connection state when the backend is unavailable.

## Project blueprint

See [`privatemind-structure.yaml`](./privatemind-structure.yaml) for the planned source layout, API endpoints, database tables, and local runtime data locations.
