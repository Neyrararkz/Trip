import { getCapital } from './geocoding.js';
import { getForecast } from './forecast.js';
import { getHolidays } from './holidays.js';
import { getRates } from './rates.js';
import { holidaysInTrip, splitByForecast } from '../lib/trip.js';
import { toDays } from '../lib/weekend.js';
import { todayLocal } from '../lib/date.js';

// Зависимая цепочка: столица -> координаты -> прогноз.
async function loadWeather(country, dates) {
  const { forecast, beyond } = splitByForecast(dates, todayLocal());
  if (forecast.length === 0) return { days: [], beyond };
  const capital = await getCapital(country);
  return { days: toDays(await getForecast(capital), forecast), beyond };
}

async function loadHolidays(country, dates) {
  const list = await getHolidays(country.cca2, dates);
  return list && holidaysInTrip(list, dates);
}

// Три независимых блока стартуют одновременно. onBlock(имя, блок) вызывается, как только
// готов каждый из них, чтобы страница не ждала самый медленный сервис.
// Блок: { status: 'success', data } или { status: 'error', error }.
export async function loadTrip(country, dates, onBlock = () => {}) {
  const tasks = {
    weather: loadWeather(country, dates),
    holidays: loadHolidays(country, dates),
    rates: getRates(),
  };
  const names = Object.keys(tasks);
  for (const name of names) {
    tasks[name].then(
      (data) => onBlock(name, { status: 'success', data }),
      (e) => onBlock(name, { status: 'error', error: e.message }),
    );
  }
  const settled = await Promise.allSettled(Object.values(tasks));
  return Object.fromEntries(
    settled.map((r, i) => [
      names[i],
      r.status === 'fulfilled'
        ? { status: 'success', data: r.value }
        : { status: 'error', error: r.reason.message },
    ]),
  );
}
