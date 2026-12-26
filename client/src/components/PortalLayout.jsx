import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { useTheme } from "../theme/ThemeContext.jsx";
import "../portal.css";

const navigation = [
  ["/dashboard", "Overview", "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"],
  ["/plans", "Workout plans", "M8 4h12v17H4V4h4m0-2h8v5H8zM8 12h8M8 16h5"],
  ["/exercises", "Exercise library", "M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"],
  ["/history", "Workout history", "M3 11a9 9 0 1 1 2 7M3 4v7h7m2-5v6l4 2"],
  ["/progress", "Progress", "M4 3v17h17M8 15l4-5 4 2 5-7"],
  ["/profile", "Profile", "M20 21v-2a7 7 0 0 0-14 0v2M17 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0"],
];

function Icon({ path }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>;
}

export default function PortalLayout() {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const menu = useRef(null);
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
      menu.current?.focus();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [open]);
  const active = navigation.find(([path]) => pathname.startsWith(path));
  async function logout() {
    setPending(true);
    setError("");
    try { await signOut(); } catch { setError("Sign out could not be confirmed. Please try again."); }
    finally { setPending(false); }
  }
  return (
    <div className="portal-shell">
      <a className="skip-link" href="#portal-content">Skip to content</a>
      <aside className="portal-sidebar" data-open={open} id="portal-navigation">
        <Link aria-label="FitTrack home" className="wordmark portal-brand" to="/">
          <span aria-hidden="true" className="wordmark-mark"><span /><span /><span /></span>FitTrack
        </Link>
        <p className="portal-nav-label">YOUR TRAINING</p>
        <nav aria-label="Account navigation" className="portal-nav">
          {navigation.map(([path, label, icon]) => <NavLink key={path} to={path}><Icon path={icon} /><span>{label}</span></NavLink>)}
        </nav>
        <div className="portal-sidebar-bottom">
          <div className="portal-training-note"><span className="portal-note-mark" aria-hidden="true">↗</span><strong>One session at a time.</strong><p>Plan with purpose.<br />Build your consistency.</p></div>
          {user.role === "admin" ? <Link aria-label="Admin portal" className="portal-admin-link" to="/admin">Open Admin portal ↗</Link> : null}
          <Link className="portal-home-link" to="/">← Back to website</Link>
        </div>
      </aside>
      <div className="portal-workspace">
        <header className="portal-topbar">
          <div className="portal-location"><button aria-controls="portal-navigation" aria-expanded={open} aria-label={open ? "Close navigation" : "Open navigation"} className="portal-menu" onClick={() => setOpen(!open)} ref={menu} type="button">☰</button><span>Workspace</span><span aria-hidden="true">/</span><strong>{pathname.startsWith("/workout/") ? "Active workout" : active?.[1] ?? "Training"}</strong></div>
          <div className="portal-account-actions">
            <button aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`} className="portal-theme" onClick={toggleTheme} type="button">{theme === "dark" ? "☀" : "☾"}</button>
            <Link className="portal-member" to="/profile"><span className="portal-avatar" aria-hidden="true">{user.name.slice(0, 1).toUpperCase()}</span><span>{user.name}</span></Link>
            <button className="button button-secondary portal-signout" disabled={pending} onClick={logout} type="button">{pending ? "Signing out…" : "Sign out"}</button>
          </div>
        </header>
        {error ? <p className="account-error portal-logout-error" role="alert">{error}</p> : null}
        <div className="portal-content" id="portal-content" tabIndex={-1}><Outlet /></div>
      </div>
    </div>
  );
}
