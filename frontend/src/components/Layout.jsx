// Layout: paper sidebar, text-only links (active link has a vermilion bar),
// the doctor's name on top and the current page in the report column.
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { getRole, getName, logout } from "../api";

export default function Layout() {
  const role = getRole();
  const name = getName();
  const navigate = useNavigate();

  const links = [
    { to: "/", label: "Dashboard" },
    { to: "/predict", label: "New Prediction" },
    { to: "/history", label: "History" },
    { to: "/models", label: "Models" },
    { to: "/fl-training", label: "FL Training" },
    { to: "/settings", label: "Settings" },
  ];
  if (role === "admin") {
    links.push({ to: "/admin", label: "Admin" });
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">HeartRisk AI</div>

        <div className="sidebar-user">
          <div className="name">{name}</div>
          <div className="role">{role}</div>
        </div>

        <nav className="sidebar-nav">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === "/"}
              className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button
            className="btn btn-outline"
            onClick={() => {
              logout();
              navigate("/login");
            }}
          >
            Log out
          </button>
        </div>
      </aside>

      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
