// FlPanel: the "FL Training Status" dashboard.
// Shown on the FL Training page (read-only) and on the Admin page (with the
// disabled FedAvg/FedProx selector + Start/Stop buttons). Data is REAL, from
// GET /api/fl/rounds (see src/mock/flData.js -> fetchFlRuns).
import { Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const RUN_COLORS = ["#1B1A17", "#C8321E", "#2F6F6B", "#B7791F", "#6B665C", "#8A5A12"];

export default function FlPanel({ status, history, hospitals, controls, runs, selectedRunId, onRunChange }) {
  const epsilon =
    status.epsilon === null || status.epsilon === undefined ? "Not private" : status.epsilon;

  // Merge every run's accuracy-per-round history onto a shared round axis so
  // the "Compare runs" chart can overlay one line per run.
  const runList = (runs || []).filter((r) => r.history && r.history.length);
  const maxRound = runList.reduce(
    (m, r) => Math.max(m, ...r.history.map((h) => h.round)),
    0
  );
  const compareData = Array.from({ length: maxRound + 1 }, (_, round) => {
    const point = { round };
    runList.forEach((r) => {
      const h = r.history.find((x) => x.round === round);
      if (h) point[`run_${r.id}`] = h.accuracy;
    });
    return point;
  });

  return (
    <div>
      {/* header with the status chip */}
      <div className="row-between" style={{ marginBottom: 14 }}>
        <h1 style={{ margin: 0 }}>FL Training Status</h1>
        <span className="chip">{status.status}</span>
      </div>

      {/* run selector - pick which federated run to view */}
      {runs && runs.length > 0 && (
        <label className="field" style={{ maxWidth: 360, marginBottom: 14 }}>
          <span>Run</span>
          <select value={selectedRunId} onChange={(e) => onRunChange(e.target.value)}>
            {runs.map((r) => (
              <option key={r.id} value={String(r.id)}>{r.label}</option>
            ))}
          </select>
        </label>
      )}

      {/* the 4 stat boxes from the design diagram */}
      <div className="stat-grid">
        <div className="stat">
          <div className="label">Round</div>
          <div className="value">
            {status.currentRound} <small>/ {status.totalRounds}</small>
          </div>
        </div>
        <div className="stat">
          <div className="label">Global Accuracy</div>
          <div className="value">{status.globalAccuracy}%</div>
        </div>
        <div className="stat">
          <div className="label">ε (Privacy Budget)</div>
          <div className="value">{epsilon}</div>
        </div>
        <div className="stat">
          <div className="label">Communication Cost</div>
          <div className="value">
            {status.communicationCostMb} <small>MB</small>
          </div>
        </div>
      </div>

      {/* accuracy over rounds line chart */}
      <div className="card">
        <h2>Accuracy over Rounds</h2>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={history} margin={{ left: -20, right: 16, top: 8 }}>
            <XAxis dataKey="round" label={{ value: "Round", position: "insideBottom", offset: -4 }} />
            <YAxis domain={[0.6, 1.0]} />
            <ReferenceLine y={0.87} stroke="#D9D2C3" strokeDasharray="4 4" />
            <Tooltip />
            <Line
              type="monotone"
              dataKey="accuracy"
              stroke="#1B1A17"
              strokeWidth={2}
              dot={(p) => (
                <circle
                  key={p.index}
                  cx={p.cx}
                  cy={p.cy}
                  r={p.index === history.length - 1 ? 4.5 : 0}
                  fill="#C8321E"
                  stroke="none"
                />
              )}
              activeDot={{ r: 4, fill: "#C8321E", stroke: "none" }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* overlay every available run on one accuracy chart */}
      {runList.length > 0 && (
        <div className="card">
          <h2>Compare Runs</h2>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={compareData} margin={{ left: -20, right: 16, top: 8 }}>
              <XAxis
                dataKey="round"
                label={{ value: "Round", position: "insideBottom", offset: -4 }}
              />
              <YAxis />
              <Tooltip />
              <Legend wrapperStyle={{ fontFamily: "IBM Plex Mono", fontSize: 10 }} />
              {runList.map((r, i) => (
                <Line
                  key={r.id}
                  type="monotone"
                  dataKey={`run_${r.id}`}
                  name={r.label}
                  stroke={RUN_COLORS[i % RUN_COLORS.length]}
                  strokeWidth={2}
                  dot={false}
                  connectNulls
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* the 3 hospital client cards (A 250, B 238, C 248 patients) */}
      <div className="card">
        <h2>Hospital Clients</h2>
        <p className="muted">Training patients per client, fixed by the federated split.</p>
        <div className="hospital-grid">
          {hospitals.map((h) => (
            <div className="hospital-card" key={h.name}>
              <div className="label">{h.name}</div>
              <div className="value">{h.patients} <small>patients</small></div>
              <span className="chip">{h.status}</span>
            </div>
          ))}
        </div>
      </div>

      {/* optional controls (only passed in by the Admin page) */}
      {controls}
    </div>
  );
}
