import { useEffect, useMemo, useState } from "react";
import useChat from "./hooks/useChat.js";
import useModels from "./hooks/useModels.js";
import ChatView from "./components/ChatView.jsx";
import ConnectionStatus from "./components/ConnectionStatus.jsx";
import DocumentPanel from "./components/DocumentPanel.jsx";
import ModelSelector from "./components/ModelSelector.jsx";
import Sidebar from "./components/Sidebar.jsx";

export default function App() {
  const chat = useChat();
  const models = useModels();
  const [documentsOpen, setDocumentsOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  useEffect(() => {
    if (!mobileSidebarOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMobileSidebarOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobileSidebarOpen]);
  const activeChat = useMemo(() => chat.chats.find((item) => item.id === chat.activeId), [chat.activeId, chat.chats]);
  const modelAvailable = models.connected && Boolean(models.model);

  return (
    <div className="app-shell">
      {mobileSidebarOpen && <button className="mobile-sidebar-backdrop" aria-label="Close conversation menu" onClick={() => setMobileSidebarOpen(false)} type="button" />}
      <Sidebar chats={chat.chats} activeId={chat.activeId} onNewChat={() => { chat.newChat(); setMobileSidebarOpen(false); }} onOpenChat={(id) => { chat.openChat(id); setMobileSidebarOpen(false); }} onDeleteChat={chat.deleteChat} disabled={chat.sending} mobileOpen={mobileSidebarOpen} onCloseMobile={() => setMobileSidebarOpen(false)} />
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-title"><button className="mobile-menu-button" onClick={() => setMobileSidebarOpen(true)} aria-label="Open conversations" aria-controls="conversation-sidebar" aria-expanded={mobileSidebarOpen} type="button"><span aria-hidden="true">☰</span></button><strong>{activeChat?.title || "Rune AI"}</strong><span>Local AI</span></div>
          <div className="topbar-controls">
            <ConnectionStatus connected={models.connected} loading={models.loading} error={models.error} onRetry={() => { models.refresh(); chat.refreshChats(); }} />
            <div className="topbar-divider" />
            <ModelSelector models={models.models} model={models.model} onChange={models.setModel} disabled={chat.sending} loading={models.loading} />
            <button className={`documents-toggle ${documentsOpen ? "selected" : ""}`} onClick={() => setDocumentsOpen((open) => !open)} type="button"><span aria-hidden="true">▤</span> Documents</button>
          </div>
        </header>
        <div className={`workspace ${documentsOpen ? "with-documents" : ""}`}>
          <ChatView messages={chat.messages} sending={chat.sending} error={chat.error} modelAvailable={modelAvailable} onSend={(text) => chat.send(text, models.model)} onStop={chat.stop} chatTitle={activeChat?.title} />
          {documentsOpen && <DocumentPanel onClose={() => setDocumentsOpen(false)} />}
        </div>
        <footer className="app-footer"><span>Your conversations stay on this device.</span><span>LOCAL BY DEFAULT <i /></span></footer>
      </main>
    </div>
  );
}
