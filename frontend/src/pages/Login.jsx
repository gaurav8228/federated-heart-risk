// Login page: split layout — the form on paper at left, a solid ink panel with
// a single vermilion ECG line at right. Same login/signup logic as before.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch, saveLogin } from "../api";

export default function Login() {
  const [mode, setMode] = useState("login");   // "login" | "signup"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");         // signup only
  const [confirm, setConfirm] = useState("");   // signup only
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  function switchMode(next) {
    setMode(next);
    setError("");
    setSuccess("");
  }

  async function submitLogin(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      saveLogin(data);              // store token + role + name
      navigate("/");                // go to the dashboard
    } catch (err) {
      setError(err.message);        // e.g. "Wrong email or password"
    } finally {
      setBusy(false);
    }
  }

  async function submitSignup(e) {
    e.preventDefault();
    setError("");
    if (!name.trim()) { setError("Please enter your full name."); return; }
    if (password !== confirm) { setError("The two passwords do not match."); return; }
    if (password.length < 8) { setError("Password must be at least 8 characters."); return; }
    setBusy(true);
    try {
      const data = await apiFetch("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({ full_name: name.trim(), email, password }),
      });
      saveLogin(data);              // log the new doctor in right away
      navigate("/");
    } catch (err) {
      setError(err.message);        // e.g. "This email is already registered"
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-page">
      <section className="login-form-panel">
        <div className="login-card">
          <div className="login-brand">HeartRisk AI</div>
          <div className="login-kicker">Clinical risk assessment</div>

          <h1>{mode === "login" ? "Sign in" : "Create account"}</h1>
          <div className="tagline">
            {mode === "login"
              ? "Access your patient risk reports."
              : "Register a doctor account for the console."}
          </div>

          {error && <div className="error-banner">{error}</div>}
          {success && <div className="info-banner">{success}</div>}

          {mode === "login" ? (
            <form onSubmit={submitLogin}>
              <label className="field">
                <span>Email</span>
                <input
                  type="email"
                  placeholder="doctor@hospital.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>
              <label className="field" style={{ marginTop: 12 }}>
                <span>Password</span>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </label>
              <button className="btn" disabled={busy}>
                {busy ? "Logging in..." : "Login"}
              </button>
              <div className="login-help">
                Don't have an account?{" "}
                <a href="#signup" onClick={(e) => { e.preventDefault(); switchMode("signup"); }}>
                  Sign up
                </a>
              </div>
            </form>
          ) : (
            <form onSubmit={submitSignup}>
              <label className="field">
                <span>Full name</span>
                <input
                  type="text"
                  placeholder="Dr Jane Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </label>
              <label className="field" style={{ marginTop: 12 }}>
                <span>Email</span>
                <input
                  type="email"
                  placeholder="jane@hospital.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>
              <label className="field" style={{ marginTop: 12 }}>
                <span>Password (min 8 characters)</span>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </label>
              <label className="field" style={{ marginTop: 12 }}>
                <span>Confirm password</span>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                />
              </label>
              <button className="btn" disabled={busy}>
                {busy ? "Creating account..." : "Create account"}
              </button>
              <div className="login-help">
                Already have an account?{" "}
                <a href="#login" onClick={(e) => { e.preventDefault(); switchMode("login"); }}>
                  Log in
                </a>
              </div>
            </form>
          )}
        </div>
      </section>

      <aside className="login-art">
        <div className="login-art-label">Explainable · Private · Federated</div>
        <svg
          className="ecg"
          viewBox="0 0 640 240"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            className="ecg-line"
            pathLength="1"
            d="M0 120 H96 l10 -10 l10 10 H150 l7 16 l8 -52 l10 92 l10 -56 H236 l12 -8 l12 8 H330 l7 16 l8 -52 l10 92 l10 -56 H430 l12 -8 l12 8 H540 l7 16 l8 -52 l10 92 l10 -56 H640"
          />
        </svg>
        <p className="login-quote">Know the risk.<br />Understand why.</p>
      </aside>
    </div>
  );
}
