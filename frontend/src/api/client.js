async function request(path, options = {}) {
  const response = await fetch(path, options);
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

export async function streamMessage(chatId, content, model, signal, onToken) {
  const response = await request(`/api/chats/${chatId}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content, model }),
    signal,
  });

  if (!response.body) throw new Error("Streaming is not available in this browser.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      const token = decoder.decode(value, { stream: true });
      if (token) onToken(token);
    }
    const finalText = decoder.decode();
    if (finalText) onToken(finalText);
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
