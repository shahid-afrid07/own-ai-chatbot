import formatDate from "../utils/formatDate.js";

function SparkIcon() {
  return <span className="brand-mark" aria-hidden="true"><span>✳</span></span>;
}

export default function Sidebar({ chats, activeId, onNewChat, onOpenChat, onDeleteChat, disabled }) {
  return (
    <aside className="sidebar">
      <div className="brand-lockup">
        <SparkIcon />
        <div><strong>PrivateMind</strong><span>YOUR LOCAL AI SPACE</span></div>
      </div>

      <button className="new-chat-button" onClick={onNewChat} disabled={disabled} type="button">
        <span className="plus-icon">＋</span> New conversation
      </button>

      <div className="sidebar-section-title"><span>YOUR HISTORY</span><span className="history-count">{chats.length}</span></div>
      <nav className="chat-history" aria-label="Conversation history">
        {chats.length === 0 ? (
          <p className="history-empty">Your conversations will appear here.</p>
        ) : chats.map((chat) => (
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
        <div className="privacy-card"><span className="privacy-icon">⌑</span><div><strong>Your data stays yours</strong><span>Processed by your local model</span></div></div>
        <div className="sidebar-foot"><span className="foot-dot" /> LOCAL WORKSPACE <span className="foot-version">v0.1</span></div>
      </div>
    </aside>
  );
}
