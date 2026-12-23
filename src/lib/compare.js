import { tripBudget } from './trip.js';
import { weekendScore } from './weekend.js';

// Итоги поездки для таблицы сравнения (задача варианта 1).
// weather, holidays, rates — данные блоков loadTrip; null, если блок не загрузился.
export function summarizeTrip({ dates, daily, code, weather, holidays, rates }, profile) {
  const days = weather?.days ?? [];
  const temps = days.map((d) => d.tmax).filter((t) => t !== null);
  const budget = rates && tripBudget({ dailyLocal: daily, days: dates.length, code, rates: rates.kzt });
  return {
    days: dates.length,
    forecastDays: days.length,
    score: days.length ? weekendScore(days, profile) : null,
    avgTemp: temps.length ? Math.round(temps.reduce((a, b) => a + b, 0) / temps.length) : null,
    holidays: holidays ? holidays.length : null,
    totalKzt: budget ? budget.totalKzt : null,
  };
}
