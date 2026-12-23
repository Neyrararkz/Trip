import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { loadCountries } from './api/countries.js';
import { buildGraph } from './lib/borders.js';

const DataContext = createContext(null);

// Набор стран и граф границ нужны всем страницам, поэтому грузим их один раз здесь.
export function DataProvider({ children }) {
  const [countries, setCountries] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    loadCountries().then(
      (list) => {
        setCountries(list);
        setError(null);
      },
      (e) => setError(e.message),
    );
  }, []);

  useEffect(load, [load]);

  const value = useMemo(
    () => ({
      countries,
      graph: countries && buildGraph(countries),
      byCode: countries && new Map(countries.map((c) => [c.cca3, c])),
      error,
      reload: load,
    }),
    [countries, error, load],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export const useData = () => useContext(DataContext);
