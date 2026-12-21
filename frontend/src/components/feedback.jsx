import { TriangleAlert } from 'lucide-react';

/** Placeholder blocks shown while data loads. `lines` short rows or a custom `height`. */
export function Skeleton({ lines = 3, height }) {
  if (height) return <div className="skeleton" style={{ height }} aria-hidden="true" />;
  return (
    <div className="skeleton-stack" aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className="skeleton" style={{ width: `${92 - ((i * 17) % 40)}%` }} />
      ))}
    </div>
  );
}

/** A page-shaped skeleton: header, tiles and a block. */
export function PageSkeleton() {
  return (
    <div role="status" aria-label="Chargement">
      <div className="skeleton skeleton-title" />
      <div className="skeleton skeleton-sub" />
      <div className="skeleton-tiles">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton" style={{ height: 92 }} />
        ))}
      </div>
      <div className="skeleton" style={{ height: 260 }} />
    </div>
  );
}

export function ErrorNote({ error, children }) {
  if (!error && !children) return null;
  return (
    <p className="error-note" role="alert">
      <TriangleAlert size={18} aria-hidden="true" />
      <span>{children ?? error?.message ?? String(error)}</span>
    </p>
  );
}

export function Empty({ icon: Icon, title, children, action }) {
  return (
    <div className="empty">
      {Icon && (
        <span className="empty-icon" aria-hidden="true">
          <Icon size={20} />
        </span>
      )}
      <p className="empty-title">{title}</p>
      {children && <p className="muted">{children}</p>}
      {action}
    </div>
  );
}
