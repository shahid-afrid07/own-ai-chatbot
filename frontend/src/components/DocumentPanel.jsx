import { useCallback, useEffect, useRef, useState } from "react";
import { deleteDocument, getDocuments, uploadDocument } from "../api/client.js";

export default function DocumentPanel({ onClose }) {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef(null);

  const refresh = useCallback(async () => {
    try {
      const result = await getDocuments();
      setDocuments(Array.isArray(result) ? result : result.documents || []);
      setError("");
    } catch (cause) {
      setError(cause.message || "Document service isn't available yet.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      await uploadDocument(file);
      await refresh();
    } catch (cause) {
      setError(cause.message || "Couldn't upload this document.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (document) => {
    try {
      await deleteDocument(document.id);
      await refresh();
    } catch (cause) {
      setError(cause.message || "Couldn't remove this document.");
    }
  };

  return (
    <aside className="document-panel" aria-label="Knowledge documents">
      <div className="panel-heading"><div><span className="panel-eyebrow">KNOWLEDGE BASE</span><h2>Your documents</h2></div><button className="icon-button" onClick={onClose} aria-label="Close documents panel" type="button">×</button></div>
      <p className="panel-description">Add notes or reference files. Your assistant can use them to answer with context.</p>
      <button className="upload-button" onClick={() => inputRef.current?.click()} disabled={uploading} type="button">
        <span aria-hidden="true">＋</span>{uploading ? "Adding document…" : "Add a document"}
      </button>
      <input ref={inputRef} className="visually-hidden" type="file" accept=".txt,.md,.pdf,text/plain,text/markdown,application/pdf" onChange={handleFile} />
      <p className="supported-types">PDF, TXT, or Markdown</p>
      {error && <p className="panel-error" role="alert">{error}</p>}
      <div className="document-list">
        {loading ? <p className="documents-empty">Loading documents…</p> : documents.length === 0 ? (
          <div className="documents-empty"><span>▤</span><strong>No documents yet</strong><small>Uploaded files will appear here.</small></div>
        ) : documents.map((document) => (
          <div className="document-row" key={document.id}>
            <span className="file-icon">▤</span><div className="document-info"><strong>{document.filename || document.name}</strong><small>{document.file_type || document.type || "Reference file"}</small></div>
            <button className="history-delete" onClick={() => handleDelete(document)} aria-label={`Remove ${document.filename || document.name}`} type="button">×</button>
          </div>
        ))}
      </div>
      <div className="panel-footnote"><span>⌑</span> Documents are stored locally on this device.</div>
    </aside>
  );
}
