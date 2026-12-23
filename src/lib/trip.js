// Чистые функции контракта МП11 (без fetch, state и JSX).

export const MAX_TRIP_DAYS = 30;
export const MAX_TRIPS = 10;
const FORECAST_DAYS = 15; // прогноз есть на сегодня + 15 дней
const DAY_MS = 24 * 60 * 60 * 1000;

const round2 = (n) => Math.round(n * 100) / 100;

// 'ГГГГ-ММ-ДД' -> миллисекунды UTC; неверный формат или 30 февраля -> null
function parseDate(iso) {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const ms = Date.parse(`${iso}T00:00:00Z`);
  if (Number.isNaN(ms)) return null;
  return toISO(ms) === iso ? ms : null;
}

const toISO = (ms) => new Date(ms).toISOString().slice(0, 10);

export function tripDates(start, end) {
  const from = parseDate(start);
  const to = parseDate(end);
  if (from === null || to === null) return null;
  if (to < from) return [];
  const count = (to - from) / DAY_MS + 1;
  if (count > MAX_TRIP_DAYS) return null;
  return Array.from({ length: count }, (_, i) => toISO(from + i * DAY_MS));
}

// Своя валюта страны начинается с её cca2 (TR -> TRY); нет такой — первая по алфавиту.
export function currencyOf(country) {
  const codes = Object.keys(country?.currencies ?? {}).sort();
  if (codes.length === 0) return null;
  return codes.find((code) => code.startsWith(country.cca2)) ?? codes[0];
}

// rates: сколько стоит 1 ₸ в другой валюте, поэтому делим.
export function toKzt(amount, code, rates) {
  if (!Number.isFinite(amount) || !code) return null;
  if (code.toUpperCase() === 'KZT') return amount;
  const rate = rates?.[code.toLowerCase()];
  if (!Number.isFinite(rate) || rate <= 0) return null;
  return round2(amount / rate);
}

export function tripBudget({ dailyLocal, days, code, rates, extraKzt = 0 }) {
  if (!Number.isFinite(dailyLocal) || dailyLocal < 0) return null;
  if (!Number.isInteger(days) || days < 0) return null;
  if (!Number.isFinite(extraKzt) || extraKzt < 0) return null;
  const totalLocal = round2(dailyLocal * days);
  const kzt = toKzt(totalLocal, code, rates);
  if (kzt === null) return null;
  return { totalLocal, totalKzt: round2(kzt + extraKzt) };
}

export function pickCapital(results, cca2) {
  if (!Array.isArray(results)) return null;
  const same = results.filter((r) => r.country_code === cca2);
  const place = same.find((r) => r.feature_code === 'PPLC') ?? same[0];
  return place ? { name: place.name, lat: place.latitude, lon: place.longitude } : null;
}

export function holidaysInTrip(holidays, dates) {
  if (!Array.isArray(holidays) || !Array.isArray(dates)) return [];
  const byDate = new Map();
  for (const h of holidays) {
    if (dates.includes(h.date) && !byDate.has(h.date)) {
      byDate.set(h.date, { date: h.date, name: h.name });
    }
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

// Даты раньше сегодняшней не попадают ни в один список.
export function splitByForecast(dates, today) {
  const last = toISO(parseDate(today) + FORECAST_DAYS * DAY_MS);
  return {
    forecast: dates.filter((d) => d >= today && d <= last),
    beyond: dates.filter((d) => d > last),
  };
}

export function pluralRu(n, [one, few, many]) {
  const mod100 = Math.abs(n) % 100;
  const mod10 = mod100 % 10;
  if (mod100 >= 11 && mod100 <= 14) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

export function routeLabel(path) {
  if (!path || path.length === 0) return 'Только самолётом';
  if (path.length === 1) return 'Вы уже здесь';
  const n = path.length - 1;
  return `По суше: ${n} ${pluralRu(n, ['граница', 'границы', 'границ'])}`;
}

export const initialTrips = { trips: [] };

const isDaily = (n) => Number.isFinite(n) && n >= 0;

export function tripsReducer(state, action) {
  switch (action.type) {
    case 'ADD': {
      const { trip } = action;
      if (!trip || !tripDates(trip.start, trip.end)?.length) return state;
      if (state.trips.length >= MAX_TRIPS) return state;
      const repeated = state.trips.some(
        (t) => t.id === trip.id || (t.country === trip.country && t.start === trip.start),
      );
      if (repeated) return state;
      const trips = [...state.trips, trip].sort((a, b) => a.start.localeCompare(b.start));
      return { ...state, trips };
    }
    case 'REMOVE': {
      const trips = state.trips.filter((t) => t.id !== action.id);
      return trips.length === state.trips.length ? state : { ...state, trips };
    }
    case 'SET_DAILY': {
      if (!isDaily(action.daily) || !state.trips.some((t) => t.id === action.id)) return state;
      return {
        ...state,
        trips: state.trips.map((t) => (t.id === action.id ? { ...t, daily: action.daily } : t)),
      };
    }
    default:
      return state;
  }
}

export function encodeTrip({ country, start, end, daily }) {
  return `?${new URLSearchParams({ c: country, s: start, e: end, d: daily })}`;
}

export function decodeTrip(search) {
  const params = new URLSearchParams(search ?? '');
  const country = params.get('c') ?? '';
  const start = params.get('s');
  const end = params.get('e');
  if (!/^[A-Z]{3}$/.test(country) || !tripDates(start, end)?.length) return null;
  const daily = Number(params.get('d'));
  return { country, start, end, daily: isDaily(daily) ? daily : 0 };
}
