export default function SourceCitation({ source }) {
  const title = typeof source === "string" ? source : source.filename || source.title || "Source document";
  const detail = typeof source === "string" ? "" : source.page ? `Page ${source.page}` : source.section || "";
  return (
    <span className="source-chip" title={source.text || title}>
      <span aria-hidden="true">↗</span> {title}{detail && <small>{detail}</small>}
    </span>
  );
}
