import { useEffect, useMemo, useState } from "react";
import useChat from "./hooks/useChat.js";
import useModels from "./hooks/useModels.js";
import ChatView from "./components/ChatView.jsx";
import ConnectionStatus from "./components/ConnectionStatus.jsx";
import DocumentPanel from "./components/DocumentPanel.jsx";
import ModelSelector from "./components/ModelSelector.jsx";
import Sidebar from "./components/Sidebar.jsx";
import { getSession, login } from "./api/client.js";

export default function App() {
  const [session, setSession] = useState(null);
  const [sessionError, setSessionError] = useState("");
  useEffect(() => {
    getSession().then(setSession).catch((error) => setSessionError(error.message || "Can't reach Rune AI."));
  }, []);
  if (!session) return <div className="auth-screen"><div className="auth-card"><img src="/rune-ai-logo.png" alt="" /><span className="auth-kicker">RUNE AI</span><h1>{sessionError ? "Connection unavailable" : "Connecting securely"}</h1><p>{sessionError || "Preparing your private AI workspace…"}</p></div></div>;
  if (session.required && !session.authenticated) {
    return <SignIn onSuccess={() => getSession().then(setSession)} />;
  }
  return <RuneWorkspace provider={session.provider} />;
}

function SignIn({ onSuccess }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    if (!password || sending) return;
    setSending(true);
    setError("");
    try {
      await login(password);
      await onSuccess();
    } catch (cause) {
      setError(cause.message || "Could not sign in. Try again.");
    } finally {
      setSending(false);
    }
  };
  return <main className="auth-screen"><form className="auth-card" onSubmit={submit}>
    <img src="/rune-ai-logo.png" alt="Rune AI" />
    <span className="auth-kicker">YOUR PRIVATE AI SPACE</span>
    <h1>Welcome back</h1>
    <p>Enter the workspace password to continue.</p>
    <label htmlFor="workspace-password">Workspace password</label>
    <input id="workspace-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} autoFocus />
    {error && <div className="auth-error" role="alert">{error}</div>}
    <button type="submit" disabled={!password || sending}>{sending ? "Signing in…" : "Continue"}</button>
    <small>Your session stays private to this browser.</small>
  </form></main>;
}

function RuneWorkspace({ provider }) {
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
      <Sidebar chats={chat.chats} activeId={chat.activeId} onNewChat={() => { chat.newChat(); setMobileSidebarOpen(false); }} onOpenChat={(id) => { chat.openChat(id); setMobileSidebarOpen(false); }} onDeleteChat={chat.deleteChat} disabled={chat.sending} mobileOpen={mobileSidebarOpen} onCloseMobile={() => setMobileSidebarOpen(false)} provider={provider} />
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-title"><button className="mobile-menu-button" onClick={() => setMobileSidebarOpen(true)} aria-label="Open conversations" aria-controls="conversation-sidebar" aria-expanded={mobileSidebarOpen} type="button"><span aria-hidden="true">☰</span></button><strong>{activeChat?.title || "Rune AI"}</strong><span>{provider === "huggingface" ? "Hosted AI" : "Local AI"}</span></div>
          <div className="topbar-controls">
            <ConnectionStatus connected={models.connected} loading={models.loading} error={models.error} onRetry={() => { models.refresh(); chat.refreshChats(); }} />
            <div className="topbar-divider" />
            <ModelSelector models={models.models} model={models.model} onChange={models.setModel} disabled={chat.sending} loading={models.loading} />
            <button className={`documents-toggle ${documentsOpen ? "selected" : ""}`} onClick={() => setDocumentsOpen((open) => !open)} type="button"><span aria-hidden="true">▤</span> Documents</button>
          </div>
        </header>
        <div className={`workspace ${documentsOpen ? "with-documents" : ""}`}>
          <ChatView messages={chat.messages} sending={chat.sending} error={chat.error} modelAvailable={modelAvailable} onSend={(text) => chat.send(text, models.model)} onStop={chat.stop} chatTitle={activeChat?.title} provider={provider} />
          {documentsOpen && <DocumentPanel onClose={() => setDocumentsOpen(false)} />}
        </div>
        <footer className="app-footer"><span>{provider === "huggingface" ? "Your workspace is password protected." : "Your conversations stay on this device."}</span><span>{provider === "huggingface" ? "HOSTED MODEL · PRIVATE ACCESS" : "LOCAL BY DEFAULT"} <i /></span></footer>
      </main>
    </div>
  );
}
