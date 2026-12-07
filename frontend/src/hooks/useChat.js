import { useCallback, useEffect, useRef, useState } from "react";
import {
  createChat,
  deleteChat as removeChat,
  getChat,
  getChats,
  streamMessage,
} from "../api/client.js";

export default function useChat() {
  const [chats, setChats] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const abortRef = useRef(null);

  const refreshChats = useCallback(async () => {
    try {
      setChats(await getChats());
      setError("");
    } catch (cause) {
      setError(cause.message || "Couldn't load conversation history.");
    }
  }, []);

  useEffect(() => {
    refreshChats();
  }, [refreshChats]);

  const openChat = useCallback(async (chatId) => {
    if (sending) return;
    setError("");
    try {
      const result = await getChat(chatId);
      setActiveId(chatId);
      setMessages(result.map((message) => ({ ...message, sources: message.sources || [] })));
    } catch (cause) {
      setError(cause.message || "Couldn't open that conversation.");
    }
  }, [sending]);

  const newChat = useCallback(() => {
    if (sending) return;
    setActiveId(null);
    setMessages([]);
    setError("");
  }, [sending]);

  const deleteChat = useCallback(async (chatId) => {
    if (sending) return;
    setError("");
    try {
      await removeChat(chatId);
      if (chatId === activeId) {
        setActiveId(null);
        setMessages([]);
      }
      await refreshChats();
    } catch (cause) {
      setError(cause.message || "Couldn't delete that conversation.");
    }
  }, [activeId, refreshChats, sending]);

  const stop = useCallback(() => abortRef.current?.abort(), []);

  const send = useCallback(async (rawText, model) => {
    const content = rawText.trim();
    if (!content || sending || !model) return;
    setError("");
    setSending(true);

    let chatId = activeId;
    let assistantId = `pending-${Date.now()}`;
    try {
      if (!chatId) {
        const created = await createChat();
        chatId = created.id;
        setActiveId(chatId);
      }

      setMessages((current) => [
        ...current,
        { role: "user", content },
        { id: assistantId, role: "assistant", content: "", sources: [] },
      ]);

      const controller = new AbortController();
      abortRef.current = controller;
      await streamMessage(
        chatId,
        content,
        model,
        controller.signal,
        (token) => {
          setMessages((current) => current.map((message) =>
            message.id === assistantId
              ? { ...message, content: message.content + token }
              : message,
          ));
        },
        (sources) => {
          setMessages((current) => current.map((message) =>
            message.id === assistantId ? { ...message, sources } : message,
          ));
        },
      );
    } catch (cause) {
      setMessages((current) => current.filter((message) => !(message.id === assistantId && !message.content)));
      if (cause.name !== "AbortError") setError(cause.message || "The reply couldn't be generated.");
    } finally {
      abortRef.current = null;
      setSending(false);
      refreshChats();
    }
  }, [activeId, refreshChats, sending]);

  return { chats, activeId, messages, sending, error, openChat, newChat, deleteChat, send, stop, refreshChats };
}
