import { useRef } from "react";

export default function MessageComposer({ value, onChange, onSend, onStop, sending, modelAvailable }) {
  const inputRef = useRef(null);
  const submit = () => {
    if (sending) return;
    onSend();
    requestAnimationFrame(() => {
      if (inputRef.current) inputRef.current.style.height = "auto";
    });
  };

  return (
    <div className="composer-area">
      <div className={`composer ${!modelAvailable ? "composer-disabled" : ""}`}>
        <textarea
          ref={inputRef}
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
            event.target.style.height = "auto";
            event.target.style.height = `${Math.min(event.target.scrollHeight, 180)}px`;
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
          placeholder={modelAvailable ? "Ask anything about your work…" : "Connect your local model to start chatting"}
          rows={1}
          disabled={!modelAvailable}
          aria-label="Message PrivateMind"
        />
        {sending ? (
          <button className="send-button stop-button" onClick={onStop} aria-label="Stop generating" title="Stop generating" type="button">■</button>
        ) : (
          <button className="send-button" onClick={submit} disabled={!value.trim() || !modelAvailable} aria-label="Send message" title="Send message" type="button">↑</button>
        )}
      </div>
      <div className="composer-footer"><span>↵ Send <span className="shortcut-separator">·</span> ⇧↵ New line</span><span>AI can make mistakes. Verify important details.</span></div>
    </div>
  );
}
