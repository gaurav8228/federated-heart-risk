// Dashboard: quick counts, a risk-level donut and the risk score over time
// (all from GET /api/predictions). The stat blocks are kept as-is.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { apiFetch } from "../api";
import Badge from "../components/Badge";
import Skeleton from "../components/Skeleton";
import Toast from "../components/Toast";

const LEVELS = [
  { name: "Low", color: "#2F6F6B" },
  { name: "Moderate", color: "#B7791F" },
  { name: "High", color: "#C8321E" },
];

export default function Dashboard() {
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);

  useEffect(() => {
    apiFetch("/api/predictions")
      .then(setPredictions)
      .catch((err) => {
        setError(err.message);
        setToast({ kind: "error", message: err.message });
      })
      .finally(() => setLoading(false));
  }, []);

  // simple counts, computed from the list we already have
  const total = predictions.length;
  const high = predictions.filter((p) => p.risk_label === "High").length;
  const moderate = predictions.filter((p) => p.risk_label === "Moderate").length;
  const low = predictions.filter((p) => p.risk_label === "Low").length;
  const recent = predictions.slice(0, 5);

  const riskData = [
    { name: "Low", value: low, fill: LEVELS[0].color },
    { name: "Moderate", value: moderate, fill: LEVELS[1].color },
    { name: "High", value: high, fill: LEVELS[2].color },
  ];

  const timeline = [...predictions]
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
    .map((p) => ({
      when: new Date(p.created_at).toLocaleDateString(),
      score: p.risk_score,
    }));

  return (
    <div>
      <h1>Dashboard</h1>
      {error && <div className="error-banner">{error}</div>}

      {loading ? (
        <>
          <div className="card"><Skeleton lines={3} /></div>
          <div className="chart-grid">
            <div className="card"><Skeleton lines={5} /></div>
            <div className="card"><Skeleton lines={5} /></div>
          </div>
        </>
      ) : (
        <>
          <div className="stat-grid">
            <div className="stat"><div className="label">Total Predictions</div><div className="value">{total}</div></div>
            <div className="stat"><div className="label">High Risk</div><div className="value value-high">{high}</div></div>
            <div className="stat"><div className="label">Moderate Risk</div><div className="value value-moderate">{moderate}</div></div>
            <div className="stat"><div className="label">Low Risk</div><div className="value value-low">{low}</div></div>
          </div>

          {total > 0 && (
            <div className="chart-grid">
              <div className="card">
                <h2>Risk Levels</h2>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={riskData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={55}
                      outerRadius={85}
                      stroke="#D9D2C3"
                      strokeWidth={1}
                      paddingAngle={0}
                    >
                      {riskData.map((d) => <Cell key={d.name} fill={d.fill} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="chart-legend">
                  {riskData.map((d) => (
                    <span key={d.name}>
                      <span className="legend-dot" style={{ background: d.fill }} />
                      {d.name} · {d.value}
                    </span>
                  ))}
                </div>
              </div>

              <div className="card">
                <h2>Risk Score over Time</h2>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={timeline} margin={{ left: -18, right: 16, top: 8 }}>
                    <XAxis dataKey="when" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="score"
                      name="Risk score"
                      stroke="#1B1A17"
                      strokeWidth={2}
                      dot={{ r: 2, fill: "#C8321E", stroke: "none" }}
                      activeDot={{ r: 4, fill: "#C8321E", stroke: "none" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="card">
            <div className="row-between">
              <h2 style={{ margin: 0 }}>Recent Predictions</h2>
              <Link to="/predict"><button className="btn btn-sm">+ New Prediction</button></Link>
            </div>
            {recent.length === 0 ? (
              <div className="empty-state">
                <h2>No predictions yet</h2>
                Run a new prediction to see risk trends here.
              </div>
            ) : (
              <table>
                <thead>
                  <tr><th>Date & Time</th><th>Risk Score</th><th>Result</th></tr>
                </thead>
                <tbody>
                  {recent.map((p) => (
                    <tr key={p.id}>
                      <td>{new Date(p.created_at).toLocaleString()}</td>
                      <td>{p.risk_score}%</td>
                      <td><Badge label={p.risk_label} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
