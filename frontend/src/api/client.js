const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, { credentials: "include", ...options });
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      message = body.detail || body.error || message;
    } catch {
      // Keep the status-based message when the server returns plain text.
    }
    throw new Error(message);
  }
  return response;
}

export async function getSession() {
  const response = await request("/api/auth/session");
  return response.json();
}

export async function login(password) {
  const response = await request("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  return response.json();
}

export async function getModels() {
  const response = await request("/api/models");
  return response.json();
}

export async function getChats() {
  const response = await request("/api/chats");
  return response.json();
}

export async function createChat() {
  const response = await request("/api/chats", { method: "POST" });
  return response.json();
}

export async function getChat(chatId) {
  const response = await request(`/api/chats/${chatId}`);
  return response.json();
}

export async function deleteChat(chatId) {
  await request(`/api/chats/${chatId}`, { method: "DELETE" });
}

export async function streamMessage(chatId, content, model, signal, onToken, onSources) {
  const response = await request(`/api/chats/${chatId}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content, model }),
    signal,
  });

  if (!response.body) throw new Error("Streaming is not available in this browser.");
  if (!response.headers.get("content-type")?.includes("text/event-stream")) {
    throw new Error("The chat server returned an unexpected response. Restart the backend and try again.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = "";

  const dispatch = (block) => {
    let event = "message";
    const data = [];
    for (const line of block.split("\n")) {
      if (line.startsWith("event:")) event = line.slice(6).trim();
      if (line.startsWith("data:")) data.push(line.slice(5).trimStart());
    }
    if (!data.length) return;
    let payload;
    try {
      payload = JSON.parse(data.join("\n"));
    } catch {
      throw new Error("The chat server sent an unreadable response.");
    }
    if (event === "token") onToken(payload.token || "");
    if (event === "sources") onSources?.(Array.isArray(payload) ? payload : []);
    if (event === "error") throw new Error(payload.detail || "The local model couldn't finish the reply.");
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      pending += decoder.decode(value || new Uint8Array(), { stream: !done }).replace(/\r\n/g, "\n");
      let boundary;
      while ((boundary = pending.indexOf("\n\n")) !== -1) {
        dispatch(pending.slice(0, boundary));
        pending = pending.slice(boundary + 2);
      }
      if (done) break;
    }
    if (pending.trim()) dispatch(pending);
  } finally {
    reader.releaseLock();
  }
}

export async function getDocuments() {
  const response = await request("/api/documents");
  return response.json();
}

export async function uploadDocument(file) {
  const form = new FormData();
  form.append("file", file);
  const response = await request("/api/documents", { method: "POST", body: form });
  return response.json();
}

export async function deleteDocument(documentId) {
  await request(`/api/documents/${documentId}`, { method: "DELETE" });
}
