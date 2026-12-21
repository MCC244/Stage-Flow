import { cloneElement, isValidElement, useId } from 'react';

/** Label + control + hint/error. The first child (the control) receives the generated id. */
export default function Field({ label, hint, error, children, wide }) {
  const id = useId();
  const [control, ...rest] = Array.isArray(children) ? children : [children];
  return (
    <div className={`field${wide ? ' field-wide' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {isValidElement(control) ? cloneElement(control, { id, 'aria-invalid': error ? true : undefined }) : control}
      {rest}
      {hint && !error && <small className="hint">{hint}</small>}
      {error && <small className="field-error">{error}</small>}
    </div>
  );
}
