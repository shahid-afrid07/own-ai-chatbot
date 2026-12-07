export default function ConnectionStatus({ connected, loading, error, onRetry }) {
  const label = loading ? "Checking local model" : connected ? "Model connected" : "Model offline";
  return (
    <button
      className={`connection-status ${connected ? "is-connected" : "is-offline"}`}
      onClick={onRetry}
      title={error || "Click to check the local model again"}
      aria-label={`${label}. Click to retry connection.`}
      type="button"
    >
      <span className="status-light" />
      <span>{label}</span>
      <span className="status-retry" aria-hidden="true">↻</span>
    </button>
  );
}
