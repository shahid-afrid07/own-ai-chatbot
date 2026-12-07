import { useState } from "react";
import formatDate from "../utils/formatDate.js";

export default function Sidebar({ chats, activeId, onNewChat, onOpenChat, onDeleteChat, disabled, mobileOpen, onCloseMobile, provider }) {
  const [query, setQuery] = useState("");
  const filteredChats = chats.filter((chat) => (chat.title || "New conversation").toLowerCase().includes(query.trim().toLowerCase()));
  const createChat = () => {
    setQuery("");
    onNewChat();
  };

  return (
    <aside id="conversation-sidebar" className={`sidebar ${mobileOpen ? "mobile-open" : ""}`}>
      <div className="brand-lockup">
        <img className="brand-logo" src="/rune-ai-logo.png" alt="" />
        <div className="brand-name"><strong>Rune AI</strong><span>{provider === "huggingface" ? "Private workspace" : "Local workspace"}</span></div>
        <button className="mobile-sidebar-close" onClick={onCloseMobile} aria-label="Close conversations" type="button">×</button>
      </div>

      <button className="new-chat-button" onClick={createChat} disabled={disabled} type="button" aria-label="New chat">
        <span className="plus-icon" aria-hidden="true">＋</span><span>New chat</span>
      </button>

      <label className="chat-search"><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search chats" aria-label="Search conversations" /></label>
      <div className="sidebar-section-title"><span>Your chats</span><span className="history-count">{filteredChats.length}</span></div>
      <nav className="chat-history" aria-label="Conversation history">
        {filteredChats.length === 0 ? (
          <p className="history-empty">{query ? "No matching conversations." : "Your conversations will appear here."}</p>
        ) : filteredChats.map((chat) => (
          <div className={`history-row ${chat.id === activeId ? "active" : ""}`} key={chat.id}>
            <button className="history-open" onClick={() => onOpenChat(chat.id)} disabled={disabled} title={chat.title} type="button">
              <span className="history-icon" aria-hidden="true">◷</span>
              <span className="history-copy"><span className="history-title">{chat.title || "New conversation"}</span>{chat.created_at && <small>{formatDate(chat.created_at)}</small>}</span>
            </button>
            <button className="history-delete" onClick={() => onDeleteChat(chat.id)} disabled={disabled} aria-label={`Delete ${chat.title || "conversation"}`} type="button">×</button>
          </div>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="privacy-card"><span className="privacy-icon">⌑</span><div><strong>{provider === "ollama" ? "Private by design" : "Password protected"}</strong><span>{provider === "ollama" ? "Processed by your local model" : "Model runs in the cloud"}</span></div></div>
        <div className="sidebar-foot"><span className="foot-dot" /> {provider === "ollama" ? "LOCAL WORKSPACE" : "HOSTED WORKSPACE"} <span className="foot-version">v0.1</span></div>
      </div>
    </aside>
  );
}
