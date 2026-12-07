import { useState } from "react";
import MessageComposer from "./MessageComposer.jsx";
import MessageList from "./MessageList.jsx";

const prompts = [
  { mark: "↗", title: "Understand a topic", prompt: "Explain a difficult topic in simple terms" },
  { mark: "✎", title: "Write with clarity", prompt: "Help me turn these notes into a clear outline" },
  { mark: "⌘", title: "Work through an idea", prompt: "Help me think through an idea step by step" },
];

export default function ChatView({ messages, sending, error, modelAvailable, onSend, onStop, chatTitle }) {
  const [draft, setDraft] = useState("");
  const send = () => {
    if (!draft.trim()) return;
    onSend(draft);
    setDraft("");
  };

  return (
    <section className="chat-view" aria-label="Chat">
      <div className="chat-scroll-area">
        {messages.length === 0 ? (
          <div className="welcome-state">
            <div className="welcome-spark" aria-hidden="true">✳</div>
            <div className="welcome-kicker">A CLEARER WAY TO THINK</div>
            <h1>Your thoughts,<br /><em>with a little help.</em></h1>
            <p className="welcome-description">Ask questions, explore ideas, and work through what matters.<br />Your local AI is ready when you are.</p>
            <div className="prompt-grid">
              {prompts.map((item) => (
                <button className="prompt-card" key={item.title} onClick={() => setDraft(item.prompt)} type="button">
                  <span className="prompt-mark">{item.mark}</span><strong>{item.title}</strong><span className="prompt-arrow">↗</span>
                  <small>{item.prompt}</small>
                </button>
              ))}
            </div>
            {!modelAvailable && <div className="connect-note"><span>●</span> Start the FastAPI backend and Ollama to begin a real conversation.</div>}
          </div>
        ) : (
          <div className="conversation-content">
            <div className="conversation-heading"><span>CONVERSATION</span><h2>{chatTitle || "Untitled conversation"}</h2></div>
            <MessageList messages={messages} sending={sending} />
          </div>
        )}
      </div>
      {error && <div className="error-banner" role="alert"><span>!</span>{error}</div>}
      <MessageComposer value={draft} onChange={setDraft} onSend={send} onStop={onStop} sending={sending} modelAvailable={modelAvailable} />
    </section>
  );
}
