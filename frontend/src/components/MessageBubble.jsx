import SourceCitation from "./SourceCitation.jsx";
import ReactMarkdown from "react-markdown";

export default function MessageBubble({ message }) {
  const isAssistant = message.role === "assistant";
  return (
    <article className={`message-row ${isAssistant ? "assistant-message" : "user-message"}`}>
      {isAssistant && <div className="assistant-avatar" aria-hidden="true">✳</div>}
      <div className="message-content-wrap">
        {isAssistant && <div className="message-author">PRIVATE MIND <span>·</span> LOCAL MODEL</div>}
        <div className={`message-bubble ${isAssistant ? "assistant-bubble" : "user-bubble"}`}>
          {message.content ? <ReactMarkdown>{message.content}</ReactMarkdown> : <span className="typing-indicator"><i /><i /><i /></span>}
        </div>
        {isAssistant && message.sources?.length > 0 && (
          <div className="message-sources"><span className="sources-label">SOURCES</span>{message.sources.map((source, index) => <SourceCitation key={`${index}-${typeof source === "string" ? source : source.filename}`} source={source} />)}</div>
        )}
      </div>
    </article>
  );
}
