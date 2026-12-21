import { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useAction } from '../lib/hooks.js';
import { ErrorNote } from './feedback.jsx';

/**
 * Native <dialog>: focus trap, Escape and backdrop click close it. Content mounts only while open.
 * Focus starts on the first field, or on the safe choice (Annuler) in a confirmation.
 */
export function Modal({ open, title, description, onClose, children, width }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      const first = d.querySelector('.modal-body input:not([type=hidden]), .modal-body select, .modal-body textarea, .form-actions button');
      (first ?? d).focus(); // content still loading: keep focus on the dialog itself
    }
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="modal"
      tabIndex={-1}
      style={width ? { width } : undefined}
      aria-labelledby={open ? titleId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => e.target === ref.current && onClose()}
    >
      {open && (
        <div className="modal-body">
          <header className="modal-head">
            <div>
              <h2 id={titleId}>{title}</h2>
              {description && <p className="muted small">{description}</p>}
            </div>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Fermer">
              <X size={18} />
            </button>
          </header>
          {children}
        </div>
      )}
    </dialog>
  );
}

/**
 * A button that asks for confirmation before running `onConfirm` (which may throw: the error is shown in
 * the dialog). `label` is the button content, `ariaLabel` its accessible name when it is an icon.
 */
export function ConfirmButton({
  label,
  ariaLabel,
  title,
  message,
  confirmLabel,
  onConfirm,
  className = 'btn btn-ghost',
  tone = 'brick',
}) {
  const [open, setOpen] = useState(false);
  const { busy, error, run, setError } = useAction();
  const close = () => {
    setOpen(false);
    setError(null);
  };
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)} aria-label={ariaLabel} title={ariaLabel}>
        {label}
      </button>
      <Modal open={open} title={title} onClose={close} width="min(460px, 94vw)">
        <p>{message}</p>
        <ErrorNote error={error} />
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={close}>
            Annuler
          </button>
          <button
            type="button"
            className={`btn btn-${tone}`}
            disabled={busy}
            onClick={async () => {
              if (await run(onConfirm)) setOpen(false);
            }}
          >
            {busy ? 'En cours…' : confirmLabel}
          </button>
        </div>
      </Modal>
    </>
  );
}
