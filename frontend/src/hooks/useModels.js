import { useCallback, useEffect, useState } from "react";
import { getModels } from "../api/client.js";

export default function useModels() {
  const [models, setModels] = useState([]);
  const [model, setModel] = useState("");
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getModels();
      const nextModels = Array.isArray(result.models) ? result.models : [];
      setModels(nextModels);
      setModel((current) =>
        nextModels.includes(current)
          ? current
          : nextModels.includes(result.default)
            ? result.default
            : nextModels[0] || "",
      );
      setConnected(true);
      setError(nextModels.length ? "" : "Ollama is connected, but no models are installed.");
    } catch (cause) {
      setConnected(false);
      setError(cause.message || "Can't reach the local backend.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { models, model, setModel, connected, loading, error, refresh };
}
