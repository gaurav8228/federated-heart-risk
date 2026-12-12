// WhatIfPanel (M10): drag cholesterol / resting BP / max heart rate / age and
// ask POST /api/predict/preview for a new risk score. The preview is debounced
// (400 ms) and NEVER saves anything, so it is safe to slide freely.
import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "../api";

const SLIDERS = [
  { key: "chol", label: "Cholesterol", min: 100, max: 600, step: 1, unit: "mg/dl", fallback: 240 },
  { key: "trestbps", label: "Resting BP", min: 50, max: 250, step: 1, unit: "mmHg", fallback: 120 },
  { key: "thalach", label: "Max Heart Rate", min: 60, max: 220, step: 1, unit: "bpm", fallback: 150 },
  { key: "age", label: "Age", min: 1, max: 120, step: 1, unit: "years", fallback: 52 },
];

export default function WhatIfPanel({ patient, originalRisk }) {
  // The untouched patient body, so only the four sliders change.
  const base = useMemo(() => ({ ...patient }), [patient]);

  const [values, setValues] = useState(() => {
    const start = {};
    for (const s of SLIDERS) {
      const v = base[s.key];
      start[s.key] = v === null || v === undefined || v === "" ? s.fallback : Number(v);
    }
    return start;
  });
  const [newRisk, setNewRisk] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Debounce: wait 400 ms after the last slider move, then call the preview.
  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(async () => {
      setBusy(true);
      setError("");
      try {
        const body = { ...base };
        for (const s of SLIDERS) body[s.key] = Number(values[s.key]);
        const r = await apiFetch("/api/predict/preview", {
          method: "POST",
          body: JSON.stringify(body),
        });
        if (!cancelled) setNewRisk(r.risk_score);
      } catch (e) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setBusy(false);
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [values, base]);

  const delta =
    newRisk === null || originalRisk === null || originalRisk === undefined
      ? null
      : +(newRisk - originalRisk).toFixed(1);

  return (
    <div className="card whatif">
      <h2>What-if Analysis</h2>
      <p className="muted">
        Move a slider to see how the risk changes. These previews are not saved
        to the patient's history.
      </p>

      {error && <div className="error-banner">{error}</div>}

      <div className="whatif-scores">
        <div>
          <div className="score-label">Original</div>
          <div className="whatif-score">
            {originalRisk}
            <span className="score-unit">%</span>
          </div>
        </div>
        <div className="whatif-arrow">→</div>
        <div>
          <div className="score-label">New {busy && <span className="muted">(updating…)</span>}</div>
          <div className={"whatif-score " + (delta > 0 ? "up" : delta < 0 ? "down" : "")}>
            {newRisk === null ? "…" : newRisk}
            <span className="score-unit">%</span>
          </div>
        </div>
        {delta !== null && (
          <div className={"whatif-delta " + (delta > 0 ? "up" : delta < 0 ? "down" : "")}>
            {delta > 0 ? "+" : ""}
            {delta} points
          </div>
        )}
      </div>

      {SLIDERS.map((s) => (
        <label className="field whatif-slider" key={s.key}>
          <span>
            {s.label} — {values[s.key]} {s.unit}
          </span>
          <input
            type="range"
            min={s.min}
            max={s.max}
            step={s.step}
            value={values[s.key]}
            onChange={(e) => setValues({ ...values, [s.key]: e.target.value })}
          />
        </label>
      ))}
    </div>
  );
}
