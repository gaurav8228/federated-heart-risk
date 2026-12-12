// Models page (M10): the 4-model comparison table from ml/models/metrics.json
// plus the SHAP summary beeswarm image served by the backend (JWT required).
import { useEffect, useState } from "react";
import { apiFetch, apiFetchBlob } from "../api";

const prettyModel = (name) =>
  name.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const fmt = (v) => (v === null || v === undefined ? "–" : Number(v).toFixed(4));

export default function Models() {
  const [metrics, setMetrics] = useState(null);
  const [imageUrl, setImageUrl] = useState("");
  const [error, setError] = useState("");

  // Load the metrics table and the SHAP image in parallel.
  useEffect(() => {
    apiFetch("/api/models")
      .then(setMetrics)
      .catch((err) => setError(err.message));

    let objectUrl = "";
    let cancelled = false;
    apiFetchBlob("/api/eval/shap-summary")
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        if (!cancelled) setImageUrl(objectUrl);
      })
      .catch((err) => setError((prev) => prev || err.message));

    // Free the blob URL when leaving the page.
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, []);

  if (error) return <div className="error-banner">{error}</div>;

  const rows = metrics ? Object.entries(metrics.metrics || {}) : [];
  const best = metrics?.best_model;

  return (
    <div>
      <h1>Models</h1>

      <div className="card">
        <h2>Model Comparison</h2>
        {!metrics ? (
          <div className="info-banner">Loading metrics…</div>
        ) : (
          <>
            <p className="muted">
              Test set: {metrics.dataset?.test ?? "–"} patients · best model:{" "}
              <strong>{best ? prettyModel(best) : "–"}</strong> (AUC{" "}
              {fmt(metrics.best_auc)})
            </p>
            <table>
              <thead>
                <tr>
                  <th>Model</th>
                  <th>Accuracy</th>
                  <th>Precision</th>
                  <th>Recall</th>
                  <th>F1</th>
                  <th>AUC</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(([name, m]) => (
                  <tr key={name}>
                    <td>
                      {prettyModel(name)}{" "}
                      {name === best && <span className="badge badge-low">best</span>}
                    </td>
                    <td>{fmt(m.accuracy)}</td>
                    <td>{fmt(m.precision)}</td>
                    <td>{fmt(m.recall)}</td>
                    <td>{fmt(m.f1)}</td>
                    <td>{fmt(m.auc)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>

      <div className="card">
        <h2>SHAP Summary</h2>
        <p className="muted">
          Each feature's impact on the whole test set (red = pushes risk up,
          blue = pushes risk down).
        </p>
        {imageUrl ? (
          <img
            src={imageUrl}
            alt="SHAP summary plot"
            style={{ width: "100%", height: "auto", border: "1px solid var(--rule)" }}
          />
        ) : (
          <div className="info-banner">Loading SHAP summary…</div>
        )}
      </div>
    </div>
  );
}
