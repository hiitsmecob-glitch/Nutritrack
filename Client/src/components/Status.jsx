import { Link } from "react-router-dom";

export function Loading({ label = "Loading…" }) {
  return <p className="muted" role="status">{label}</p>;
}

export function Notice({ kind = "success", onClose, children }) {
  return (
    <div className={`notice ${kind}`} role={kind === "error" ? "alert" : "status"}>
      <span>{children}</span>
      {onClose && <button type="button" className="link" onClick={onClose}>Dismiss</button>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="notice error" role="alert">
      <span>{message}</span>
      {onRetry && <button type="button" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export function NotFound({ what = "record" }) {
  return (
    <section>
      <h1>We couldn't find that {what}</h1>
      <p className="muted">It may have been deleted, or the link may be wrong.</p>
      <Link to="/" className="btn">Back to the list</Link>
    </section>
  );
}
