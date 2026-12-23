import { cached, getJson, HOUR } from './cache.js';
import { pickCapital } from '../lib/trip.js';

const URL = 'https://geocoding-api.open-meteo.com/v1/search';

// Страна -> { name, lat, lon } столицы. Координаты не меняются, поэтому храним долго.
export async function getCapital(country) {
  const name = country.capital?.[0];
  if (!name) throw new Error('У этой страны нет столицы, прогноз не построить.');
  const results = await cached(`geo:${name}`, 30 * 24 * HOUR, async () => {
    const data = await getJson(`${URL}?name=${encodeURIComponent(name)}&count=10`, 'Геокодинг');
    return data?.results ?? [];
  });
  const capital = pickCapital(results, country.cca2);
  if (!capital) throw new Error(`Не нашли координаты столицы (${name}).`);
  return capital;
}
