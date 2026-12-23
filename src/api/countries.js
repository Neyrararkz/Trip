import { cached, getJson, HOUR } from './cache.js';

const URL = 'https://cdn.jsdelivr.net/npm/world-countries@5.1.0/countries.json';

// Один раз за сессию: sessionStorage живёт, пока открыта вкладка.
// Полный файл большой, поэтому храним только нужные поля.
export function loadCountries() {
  return cached('countries', 24 * HOUR, async () => {
    const list = await getJson(URL, 'Список стран');
    if (!list) throw new Error('Список стран: файл не найден.');
    return list.map((c) => ({
      cca2: c.cca2,
      cca3: c.cca3,
      name: { common: c.name.common },
      translations: { rus: c.translations?.rus },
      capital: c.capital,
      currencies: c.currencies,
      borders: c.borders,
    }));
  }, sessionStorage);
}
