// History: past predictions (GET /api/predictions) with search, a risk-level
// filter, sortable date/risk columns and 10 rows per page.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../api";
import Badge from "../components/Badge";
import Skeleton from "../components/Skeleton";
import Toast from "../components/Toast";

const PAGE_SIZE = 10;

export default function History() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [sortKey, setSortKey] = useState("date");
  const [sortDir, setSortDir] = useState("desc");
  const [page, setPage] = useState(1);
  const navigate = useNavigate();

  useEffect(() => {
    apiFetch("/api/predictions")
      .then(setRows)
      .catch((err) => {
        setError(err.message);
        setToast({ kind: "error", message: err.message });
      })
      .finally(() => setLoading(false));
  }, []);

  // start again on page 1 whenever the view changes
  useEffect(() => {
    setPage(1);
  }, [query, filter, sortKey, sortDir]);

  // search + risk filter, then sort by date or score
  const filtered = rows.filter((p) => {
    const hay = `${new Date(p.created_at).toLocaleString()} ${p.risk_label} ${p.risk_score}`.toLowerCase();
    const matchQuery = hay.includes(query.trim().toLowerCase());
    const matchLevel = filter === "all" || p.risk_label === filter;
    return matchQuery && matchLevel;
  });

  const sorted = [...filtered].sort((a, b) => {
    const dir = sortDir === "asc" ? 1 : -1;
    if (sortKey === "risk") return (a.risk_score - b.risk_score) * dir;
    return (new Date(a.created_at) - new Date(b.created_at)) * dir;
  });

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const pageRows = sorted.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  function toggleSort(key) {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  }
  const arrow = (key) => (sortKey === key ? (sortDir === "asc" ? " ↑" : " ↓") : "");

  return (
    <div>
      <h1>Prediction History</h1>
      <p>View past predictions and reports.</p>

      {error && <div className="error-banner">{error}</div>}

      <div className="card">
        {loading ? (
          <Skeleton lines={8} />
        ) : (
          <>
            <div className="toolbar">
              <label className="field">
                <span>Search</span>
                <input
                  type="search"
                  placeholder="Date, score, or label…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <label className="field" style={{ maxWidth: 190 }}>
                <span>Risk level</span>
                <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                  <option value="all">All levels</option>
                  <option value="Low">Low</option>
                  <option value="Moderate">Moderate</option>
                  <option value="High">High</option>
                </select>
              </label>
            </div>

            {sorted.length === 0 ? (
              <div className="empty-state">
                <h2>No predictions found</h2>
                {rows.length === 0
                  ? "No predictions yet — run a new prediction first."
                  : "Try a different search or risk level."}
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>
                      <button className={"sort-btn" + (sortKey === "date" ? " active" : "")} onClick={() => toggleSort("date")}>
                        Date & Time{arrow("date")}
                      </button>
                    </th>
                    <th>
                      <button className={"sort-btn" + (sortKey === "risk" ? " active" : "")} onClick={() => toggleSort("risk")}>
                        Risk Score{arrow("risk")}
                      </button>
                    </th>
                    <th>Result</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((p) => (
                    <tr key={p.id}>
                      <td>{new Date(p.created_at).toLocaleString()}</td>
                      <td>{p.risk_score}%</td>
                      <td><Badge label={p.risk_label} /></td>
                      <td>
                        <button className="btn btn-sm" onClick={() => navigate(`/history/${p.id}`)}>
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {sorted.length > 0 && (
              <div className="pager">
                <button className="btn btn-sm btn-outline" disabled={current === 1}
                        onClick={() => setPage(current - 1)}>
                  Prev
                </button>
                <span>Page {current} of {totalPages}</span>
                <button className="btn btn-sm btn-outline" disabled={current === totalPages}
                        onClick={() => setPage(current + 1)}>
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
