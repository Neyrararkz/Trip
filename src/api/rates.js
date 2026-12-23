import { cached, getJson, HOUR } from './cache.js';

const URL =
  'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/kzt.json';

// { date, kzt: { try: 0.11, ... } } — сколько стоит 1 ₸ в другой валюте.
export function getRates() {
  return cached('rates', 24 * HOUR, async () => {
    const data = await getJson(URL, 'Курсы валют');
    if (!data) throw new Error('Курсы валют: файл не найден.');
    return data;
  });
}
