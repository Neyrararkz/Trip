import { cached, getJson, HOUR } from './cache.js';

const URL = 'https://date.nager.at/api/v3/PublicHolidays';

function getYear(year, cca2) {
  return cached(`holidays:${year}:${cca2}`, 24 * HOUR, () =>
    getJson(`${URL}/${year}/${cca2}`, 'Праздники'),
  );
}

// Поездка может задеть два года. null — страны нет в Nager.Date (ответ 404).
export async function getHolidays(cca2, dates) {
  const years = [...new Set(dates.map((d) => d.slice(0, 4)))];
  const lists = await Promise.all(years.map((y) => getYear(y, cca2)));
  return lists.every((l) => l === null) ? null : lists.flatMap((l) => l ?? []);
}
