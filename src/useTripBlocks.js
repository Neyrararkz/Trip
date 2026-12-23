import { useCallback, useEffect, useState } from 'react';
import { loadTrip } from './api/loadTrip.js';
import { tripDates } from './lib/trip.js';

const LOADING = { status: 'loading' };
const initial = { weather: LOADING, holidays: LOADING, rates: LOADING };

// Состояние трёх блоков поездки. Сумма в день сюда не входит, поэтому
// её изменение не вызывает запросов. Компонент получает key из страны и дат.
export function useTripBlocks(country, start, end) {
  const [blocks, setBlocks] = useState(initial);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    loadTrip(country, tripDates(start, end), (name, block) => {
      if (!ignore) setBlocks((prev) => ({ ...prev, [name]: block }));
    });
    return () => {
      ignore = true;
    };
  }, [country, start, end, attempt]);

  // Удачные ответы уже в кеше, поэтому повторится только то, что упало.
  const retry = useCallback(() => {
    setBlocks((prev) =>
      Object.fromEntries(
        Object.entries(prev).map(([k, b]) => [k, b.status === 'error' ? LOADING : b]),
      ),
    );
    setAttempt((n) => n + 1);
  }, []);

  return { blocks, retry };
}
