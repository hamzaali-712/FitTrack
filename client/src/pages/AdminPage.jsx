import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { apiRequest } from "../auth/api.js";

export function AdminPage() {
  const { user, signOut } = useAuth();
  const [counts, setCounts] = useState(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/admin/overview", { signal: controller.signal }).then(setCounts).catch((err) => {
      if (err.name !== "AbortError") setError(err.message);
    });
    return () => controller.abort();
  }, []);
  async function logout() {
    setPending(true);
    try { await signOut(); } catch (err) { setError(err.message); }
    finally { setPending(false); }
  }
  return (
    <main className="account-page profile-page">
      <header className="account-header">
        <Link className="wordmark" to="/">FitTrack</Link>
        <div className="profile-header-actions">
          <Link className="profile-library-link" to="/profile">User portal</Link>
          <button className="button button-secondary" disabled={pending} onClick={logout} type="button">
            {pending ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </header>
      <section className="profile-card" aria-labelledby="admin-title">
        <p className="eyebrow">Admin portal</p>
        <h1 id="admin-title">Application overview</h1>
        <p className="section-description">Welcome, {user.name}. Review activity across FitTrack.</p>
        {error ? <p className="account-error" role="alert">{error}</p> : null}
        {!counts && !error ? <p role="status">Loading overview…</p> : null}
        {counts ? <dl className="admin-metrics">{Object.entries(counts).map(([label, value]) =>
          <div key={label}><dt>{label[0].toUpperCase() + label.slice(1)}</dt><dd>{value}</dd></div>
        )}</dl> : null}
      </section>
    </main>
  );
}
