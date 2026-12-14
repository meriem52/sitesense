import { useCallback, useEffect, useState } from 'react';

interface State<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

/**
 * Charge des données asynchrones et expose { data, loading, error, reload }.
 * `deps` relance le chargement quand un paramètre change (ex. : filtre).
 */
export function useApi<T>(loader: () => Promise<T>, deps: unknown[] = []) {
  const [state, setState] = useState<State<T>>({ data: null, loading: true, error: null });

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(loader, deps);

  const run = useCallback(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: null }));
    load()
      .then((data) => !cancelled && setState({ data, loading: false, error: null }))
      .catch(
        (err: Error) =>
          !cancelled && setState({ data: null, loading: false, error: err.message || 'Erreur' }),
      );
    return () => {
      cancelled = true;
    };
  }, [load]);

  useEffect(() => run(), [run]);

  return { ...state, reload: run };
}
