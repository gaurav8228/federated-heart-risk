// PredictionDetail: the full saved result (GET /api/predictions/{id}),
// laid out as a printable clinical lab report. "Print report" opens the
// browser print dialog; print CSS hides the sidebar and all buttons.
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiFetch } from "../api";
import ResultPanel from "../components/ResultPanel";
import Skeleton from "../components/Skeleton";
import Toast from "../components/Toast";
import WhatIfPanel from "../components/WhatIfPanel";

const dash = (v) => (v === null || v === undefined || v === "" ? "–" : v);

export default function PredictionDetail() {
  const { id } = useParams();                  // the number in the URL
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);

  useEffect(() => {
    apiFetch(`/api/predictions/${id}`)
      .then(setData)
      .catch((err) => {
        setError(err.message);
        setToast({ kind: "error", message: err.message });
      });
  }, [id]);

  if (error) return <div className="error-banner">{error}</div>;
  if (!data) {
    return (
      <div className="card">
        <Skeleton lines={7} />
        <Toast toast={toast} onClose={() => setToast(null)} />
      </div>
    );
  }

  const p = data.patient || {};

  return (
    <div>
      <div className="row-between no-print">
        <h1 style={{ margin: 0 }}>Prediction #{data.id}</h1>
        <div className="row">
          <button className="btn btn-sm" onClick={() => window.print()}>Print report</button>
          <Link to="/history">← Back to History</Link>
        </div>
      </div>

      <div className="report">
        <div className="report-head">
          <div className="report-brand">HeartRisk AI</div>
          <div>
            <div className="report-title">Clinical Prediction Report</div>
            <div className="report-date">
              {new Date(data.created_at).toLocaleString()} · model v{dash(data.model_version)}
            </div>
          </div>
        </div>

        {/* patient fields */}
        <div className="card">
          <h2>Patient</h2>
          <table>
            <tbody>
              <tr><td>Age</td><td>{dash(p.age)}</td><td>Sex</td><td>{p.sex === 1 ? "Male" : p.sex === 0 ? "Female" : "–"}</td></tr>
              <tr><td>Chest Pain Type</td><td>{dash(p.cp)}</td><td>Resting BP</td><td>{dash(p.trestbps)} mmHg</td></tr>
              <tr><td>Cholesterol</td><td>{dash(p.chol)} mg/dl</td><td>Max Heart Rate</td><td>{dash(p.thalach)} bpm</td></tr>
              <tr><td>Fasting Blood Sugar</td><td>{dash(p.fbs)}</td><td>Resting ECG</td><td>{dash(p.restecg)}</td></tr>
              <tr><td>Exercise Angina</td><td>{dash(p.exang)}</td><td>ST Depression</td><td>{dash(p.oldpeak)}</td></tr>
              <tr><td>Slope</td><td>{dash(p.slope)}</td><td>Major Vessels</td><td>{dash(p.ca)}</td></tr>
              <tr><td>Thalassemia</td><td>{dash(p.thal)}</td><td></td><td></td></tr>
            </tbody>
          </table>
        </div>

        {/* risk score, label, SHAP factors + chart */}
        <ResultPanel result={{
          risk_score: data.risk_score,
          risk_label: data.risk_label,
          key_factors: data.key_factors,
        }} />

        <p className="report-note">Decision-support only, not a diagnosis.</p>
      </div>

      <div className="no-print">
        <WhatIfPanel patient={p} originalRisk={data.risk_score} />
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
