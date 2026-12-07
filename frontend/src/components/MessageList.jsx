import { useEffect, useRef } from "react";
import MessageBubble from "./MessageBubble.jsx";

export default function MessageList({ messages, sending }) {
  const endRef = useRef(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending]);

  return (
    <div className="message-list" aria-live="polite">
      {messages.map((message, index) => <MessageBubble key={message.id || `${message.role}-${index}`} message={message} />)}
      <div ref={endRef} />
    </div>
  );
}
