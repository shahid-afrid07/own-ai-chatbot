import { useRef, useState } from "react";
import MessageComposer from "./MessageComposer.jsx";
import MessageList from "./MessageList.jsx";

const prompts = [
  { mark: "↗", title: "Understand a topic", prompt: "Explain a difficult topic in simple terms" },
  { mark: "✎", title: "Write with clarity", prompt: "Help me turn these notes into a clear outline" },
  { mark: "⌘", title: "Work through an idea", prompt: "Help me think through an idea step by step" },
];

export default function ChatView({ messages, sending, error, modelAvailable, onSend, onStop, chatTitle, provider }) {
  const [draft, setDraft] = useState("");
  const composerInput = useRef(null);
  const isEmpty = messages.length === 0;
  const send = () => {
    if (!draft.trim()) return;
    onSend(draft);
    setDraft("");
  };
  const composer = <MessageComposer inputRef={composerInput} value={draft} onChange={setDraft} onSend={send} onStop={onStop} sending={sending} modelAvailable={modelAvailable} />;
  const choosePrompt = (prompt) => {
    setDraft(prompt);
    requestAnimationFrame(() => composerInput.current?.focus());
  };

  return (
    <section className="chat-view" aria-label="Chat">
      <div className="chat-scroll-area">
        {isEmpty ? (
          <div className="welcome-state">
            <div className="welcome-kicker"><span className="kicker-dot" /> RUNE AI · {provider === "huggingface" ? "YOUR PRIVATE ASSISTANT" : "YOUR LOCAL ASSISTANT"}</div>
            <h1>What can I help with?</h1>
            <p className="welcome-description">Ask a question, explore an idea, or get help with your work.</p>
            {composer}
            {!modelAvailable && <div className="connect-note"><span>●</span> Your model is offline. Check the model endpoint and retry the connection.</div>}
            <div className="prompt-heading"><span>TRY ONE OF THESE</span></div>
            <div className="prompt-grid">
              {prompts.map((item, index) => (
                <button className={`prompt-card prompt-card-${index + 1}`} key={item.title} onClick={() => choosePrompt(item.prompt)} type="button" aria-label={`Use prompt: ${item.title}`}>
                  <span className="prompt-mark">{item.mark}</span><span className="prompt-arrow">↗</span>
                  <strong>{item.title}</strong>
                  <small>{item.prompt}</small>
                </button>
              ))}
            </div>

          </div>
        ) : (
          <div className="conversation-content">
            <MessageList messages={messages} sending={sending} />
          </div>
        )}
      </div>
      {error && !isEmpty && <div className="error-banner" role="alert"><span>!</span>{error}</div>}
      {!isEmpty && composer}
    </section>
  );
}
