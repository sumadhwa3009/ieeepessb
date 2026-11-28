import { useCallback, useEffect, useRef, useState } from "react";
import { normalizeError } from "../lib/errors.js";

/**
 * Tiny data-loading hook with loading / error / reload.
 * `loader` should be stable (wrap in useCallback) or keyed via `deps`.
 */
export function useAsyncData(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const requestId = useRef(0);

  const run = useCallback(async () => {
    const id = ++requestId.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await loader();
      if (id === requestId.current) setState({ data, loading: false, error: null });
    } catch (err) {
      if (id === requestId.current) setState({ data: null, loading: false, error: normalizeError(err) });
    }
  }, [loader]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { run(); }, [run, ...deps]);

  return { ...state, reload: run };
}
