import { useMemo, useState } from "react";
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
  const activeChat = useMemo(() => chat.chats.find((item) => item.id === chat.activeId), [chat.activeId, chat.chats]);
  const modelAvailable = models.connected && Boolean(models.model);

  return (
    <div className="app-shell">
      <Sidebar chats={chat.chats} activeId={chat.activeId} onNewChat={chat.newChat} onOpenChat={chat.openChat} onDeleteChat={chat.deleteChat} disabled={chat.sending} />
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-title"><span>PRIVATE AI, BUILT AROUND YOU</span><strong>Workspace <span> / </span> Chat</strong></div>
          <div className="topbar-controls">
            <ConnectionStatus connected={models.connected} loading={models.loading} error={models.error} onRetry={() => { models.refresh(); chat.refreshChats(); }} />
            <div className="topbar-divider" />
            <ModelSelector models={models.models} model={models.model} onChange={models.setModel} disabled={chat.sending} loading={models.loading} />
            <button className={`documents-toggle ${documentsOpen ? "selected" : ""}`} onClick={() => setDocumentsOpen((open) => !open)} type="button"><span aria-hidden="true">▤</span> Documents</button>
          </div>
        </header>
        <div className={`workspace ${documentsOpen ? "with-documents" : ""}`}>
          <ChatView messages={chat.messages} sending={chat.sending} error={chat.error || models.error} modelAvailable={modelAvailable} onSend={(text) => chat.send(text, models.model)} onStop={chat.stop} chatTitle={activeChat?.title} />
          {documentsOpen && <DocumentPanel onClose={() => setDocumentsOpen(false)} />}
        </div>
        <footer className="app-footer"><span>MADE FOR THOUGHTFUL WORK</span><span>LOCAL BY DEFAULT <i /></span></footer>
      </main>
    </div>
  );
}
