// New Prediction: the 13 patient fields grouped into Vitals, Blood tests and
// ECG & exercise. Numeric fields have unit hints, clinical min/max checks and
// inline errors. "Load sample patient" fills the M2 example.
import { useState } from "react";
import { apiFetch } from "../api";
import ResultPanel from "../components/ResultPanel";
import Toast from "../components/Toast";
import WhatIfPanel from "../components/WhatIfPanel";

// The sample patient from the design diagram / M2 test.
const SAMPLE = {
  age: "52", sex: "1", cp: "1", trestbps: "120", chol: "240",
  fbs: "1", restecg: "0", thalach: "150", exang: "0",
  oldpeak: "1.5", slope: "2", ca: "0", thal: "3",
};

// Blank starting values; dropdowns keep a sensible default code.
const EMPTY = {
  age: "", sex: "1", cp: "1", trestbps: "", chol: "",
  fbs: "0", restecg: "0", thalach: "", exang: "0",
  oldpeak: "", slope: "2", ca: "0", thal: "3",
};

// Sensible clinical bounds for numeric fields (checked only when filled).
const RANGES = {
  age: { min: 1, max: 120, label: "Age" },
  trestbps: { min: 50, max: 250, label: "Resting BP" },
  chol: { min: 100, max: 600, label: "Cholesterol" },
  thalach: { min: 60, max: 220, label: "Max heart rate" },
  oldpeak: { min: 0, max: 10, label: "ST depression" },
};

function validate(form) {
  const errors = {};
  if (form.age === "") errors.age = "Age is required.";
  for (const [key, r] of Object.entries(RANGES)) {
    if (form[key] === "") continue;
    const n = Number(form[key]);
    if (Number.isNaN(n) || n < r.min || n > r.max) {
      errors[key] = `${r.label} must be between ${r.min} and ${r.max}.`;
    }
  }
  return errors;
}

export default function Predict() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [submitted, setSubmitted] = useState(null);   // patient body for What-if
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);

  // one small helper so every field can use the same onChange
  const set = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value });
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  function loadSample() {
    setForm(SAMPLE);
    setErrors({});
    setError("");
    setResult(null);
    setSubmitted(null);
    setToast({ kind: "success", message: "Sample patient loaded." });
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) {
      setError("Please fix the highlighted fields.");
      setToast({ kind: "error", message: "Check the highlighted fields." });
      return;
    }

    setBusy(true);
    setResult(null);
    try {
      // send the numbers; empty string -> null (the model treats it as unknown)
      const body = {};
      Object.entries(form).forEach(([k, v]) => {
        body[k] = v === "" ? null : Number(v);
      });
      setResult(await apiFetch("/api/predict", { method: "POST", body: JSON.stringify(body) }));
      setSubmitted(body);
      setToast({ kind: "success", message: "Prediction saved to history." });
    } catch (err) {
      setError(err.message);
      setToast({ kind: "error", message: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h1>New Patient Prediction</h1>

      <div className="row-between" style={{ marginBottom: 18 }}>
        <p style={{ margin: 0 }}>Enter the patient's details and the AI will estimate the heart-disease risk.</p>
        <button type="button" className="btn btn-outline btn-sm" onClick={loadSample}>
          Load sample patient
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="card">
        <form onSubmit={submit} noValidate>
          {/* ---- Vitals ---- */}
          <div className="form-section">
            <h3 className="form-section-title">Vitals</h3>
            <div className="form-grid">
              <label className="field">
                <span>Age (years)</span>
                <input
                  type="number" value={form.age} onChange={set("age")}
                  className={errors.age ? "invalid" : undefined}
                  aria-invalid={!!errors.age}
                />
                <div className="hint">1–120 years</div>
                {errors.age && <div className="field-error">{errors.age}</div>}
              </label>

              <label className="field">
                <span>Sex</span>
                <select value={form.sex} onChange={set("sex")}>
                  <option value="0">0 - Female</option>
                  <option value="1">1 - Male</option>
                </select>
              </label>

              <label className="field">
                <span>Chest Pain Type</span>
                <select value={form.cp} onChange={set("cp")}>
                  <option value="1">1 - Typical Angina</option>
                  <option value="2">2 - Atypical Angina</option>
                  <option value="3">3 - Non-Anginal Pain</option>
                  <option value="4">4 - Asymptomatic</option>
                </select>
              </label>

              <label className="field">
                <span>Resting BP (mmHg)</span>
                <input
                  type="number" value={form.trestbps} onChange={set("trestbps")}
                  className={errors.trestbps ? "invalid" : undefined}
                  aria-invalid={!!errors.trestbps}
                />
                <div className="hint">mmHg · 50–250</div>
                {errors.trestbps && <div className="field-error">{errors.trestbps}</div>}
              </label>

              <label className="field">
                <span>Max Heart Rate (bpm)</span>
                <input
                  type="number" value={form.thalach} onChange={set("thalach")}
                  className={errors.thalach ? "invalid" : undefined}
                  aria-invalid={!!errors.thalach}
                />
                <div className="hint">bpm · 60–220</div>
                {errors.thalach && <div className="field-error">{errors.thalach}</div>}
              </label>
            </div>
          </div>

          {/* ---- Blood tests ---- */}
          <div className="form-section">
            <h3 className="form-section-title">Blood tests</h3>
            <div className="form-grid">
              <label className="field">
                <span>Cholesterol (mg/dl)</span>
                <input
                  type="number" value={form.chol} onChange={set("chol")}
                  className={errors.chol ? "invalid" : undefined}
                  aria-invalid={!!errors.chol}
                />
                <div className="hint">mg/dl · 100–600</div>
                {errors.chol && <div className="field-error">{errors.chol}</div>}
              </label>

              <label className="field">
                <span>Fasting Blood Sugar &gt; 120 mg/dl</span>
                <select value={form.fbs} onChange={set("fbs")}>
                  <option value="0">0 - No</option>
                  <option value="1">1 - Yes</option>
                </select>
                <div className="hint">mg/dl</div>
              </label>

              <label className="field">
                <span>Thalassemia</span>
                <select value={form.thal} onChange={set("thal")}>
                  <option value="3">3 - Normal</option>
                  <option value="6">6 - Fixed Defect</option>
                  <option value="7">7 - Reversible Defect</option>
                </select>
              </label>
            </div>
          </div>

          {/* ---- ECG and exercise ---- */}
          <div className="form-section">
            <h3 className="form-section-title">ECG and exercise</h3>
            <div className="form-grid">
              <label className="field">
                <span>Resting ECG</span>
                <select value={form.restecg} onChange={set("restecg")}>
                  <option value="0">0 - Normal</option>
                  <option value="1">1 - ST-T Wave Abnormality</option>
                  <option value="2">2 - Left Ventricular Hypertrophy</option>
                </select>
              </label>

              <label className="field">
                <span>Exercise Angina</span>
                <select value={form.exang} onChange={set("exang")}>
                  <option value="0">0 - No</option>
                  <option value="1">1 - Yes</option>
                </select>
              </label>

              <label className="field">
                <span>ST Depression (oldpeak)</span>
                <input
                  type="number" step="0.1" value={form.oldpeak} onChange={set("oldpeak")}
                  className={errors.oldpeak ? "invalid" : undefined}
                  aria-invalid={!!errors.oldpeak}
                />
                <div className="hint">mm · 0–10</div>
                {errors.oldpeak && <div className="field-error">{errors.oldpeak}</div>}
              </label>

              <label className="field">
                <span>Slope of Peak Exercise ST Segment</span>
                <select value={form.slope} onChange={set("slope")}>
                  <option value="1">1 - Upsloping</option>
                  <option value="2">2 - Flat</option>
                  <option value="3">3 - Downsloping</option>
                </select>
              </label>

              <label className="field">
                <span>Major Vessels (0-3)</span>
                <select value={form.ca} onChange={set("ca")}>
                  <option value="0">0</option>
                  <option value="1">1</option>
                  <option value="2">2</option>
                  <option value="3">3</option>
                </select>
              </label>
            </div>
          </div>

          <button className="btn mt" disabled={busy}>
            {busy ? "Predicting..." : "Predict Risk"}
          </button>
        </form>
      </div>

      <ResultPanel result={result} />
      {result && submitted && (
        <WhatIfPanel patient={submitted} originalRisk={result.risk_score} />
      )}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
