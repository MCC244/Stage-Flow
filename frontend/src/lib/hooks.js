import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Runs `loader` on mount and whenever `deps` change (or `reload()` is called).
 * The previous data stays available while a new request runs; `loading` is true until it settles.
 */
export function useLoad(loader, deps = []) {
  const [tick, setTick] = useState(0);
  const key = JSON.stringify([...deps, tick]);
  const [state, setState] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    let alive = true;
    loader().then(
      (data) => alive && setState({ key, data, error: null }),
      (error) => alive && setState((s) => ({ key, data: s.data, error })),
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` encodes the caller's dependencies
  }, [key]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data: state.data, error: state.key === key ? state.error : null, loading: state.key !== key, reload };
}

/** Wraps an async action: tracks `busy`, keeps the error, resolves to true on success. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const run = useCallback(async (fn) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      return true;
    } catch (e) {
      setError(e);
      return false;
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, error, setError, run };
}

/** Calls `handler` on a keyboard shortcut. `match(event)` decides whether the event is the shortcut. */
export function useHotkey(match, handler) {
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  });
  useEffect(() => {
    const onKey = (e) => {
      if (match(e)) {
        e.preventDefault();
        ref.current(e);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [match]);
}

/** Reads a <form> into a plain object; empty strings become null. */
export function formValues(form) {
  const out = {};
  for (const [k, v] of new FormData(form).entries()) {
    const s = typeof v === 'string' ? v.trim() : v;
    out[k] = s === '' ? null : s;
  }
  return out;
}
