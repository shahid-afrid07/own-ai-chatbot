export default function ModelSelector({ models, model, onChange, disabled, loading }) {
  return (
    <label className="model-select-wrap">
      <span className="model-select-label">MODEL</span>
      <select
        className="model-select"
        value={model}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled || loading || models.length === 0}
        aria-label="Choose local model"
      >
        {models.length === 0 && <option value="">No model available</option>}
        {models.map((name) => <option key={name} value={name}>{name}</option>)}
      </select>
      <span className="select-chevron" aria-hidden="true">⌄</span>
    </label>
  );
}
