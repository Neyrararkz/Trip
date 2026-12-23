import { describe, it, expect } from 'vitest';
import countries from './fixtures/countries.json';
import geocoding from './fixtures/geocoding.json';
import ratesFile from './fixtures/rates.json';
import mini from './fixtures/mini.json';
import { buildGraph, shortestPath } from './borders.js';
import {
  MAX_TRIP_DAYS, MAX_TRIPS, tripDates, currencyOf, toKzt, tripBudget, pickCapital,
  holidaysInTrip, splitByForecast, pluralRu, routeLabel, initialTrips, tripsReducer,
  encodeTrip, decodeTrip,
} from './trip.js';

const rates = ratesFile.kzt;
const get = (code) => countries.find((c) => c.cca3 === code);
const trip = (over = {}) => ({
  id: 'a', country: 'TUR', start: '2027-03-01', end: '2027-03-05', daily: 1500, ...over,
});
const add = (state, t) => tripsReducer(state, { type: 'ADD', trip: t });

describe('tripDates', () => {
  it('все даты включительно, через границу месяца и года', () => {
    expect(tripDates('2026-12-30', '2027-01-02')).toEqual([
      '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02',
    ]);
    expect(tripDates('2027-03-01', '2027-03-01')).toEqual(['2027-03-01']);
  });
  it('конец раньше начала → []', () => {
    expect(tripDates('2027-03-05', '2027-03-01')).toEqual([]);
  });
  it('30 дней можно, 31 → null', () => {
    expect(tripDates('2027-01-01', '2027-01-30')).toHaveLength(MAX_TRIP_DAYS);
    expect(tripDates('2027-01-01', '2027-01-31')).toBeNull();
  });
  it('неверный формат и 30 февраля → null', () => {
    expect(tripDates('2027-02-30', '2027-03-01')).toBeNull();
    expect(tripDates('2027-2-1', '2027-02-03')).toBeNull();
    expect(tripDates('', '2027-02-03')).toBeNull();
    expect(tripDates('2027-02-01', undefined)).toBeNull();
  });
  it('29 февраля только в високосный год', () => {
    expect(tripDates('2028-02-29', '2028-02-29')).toEqual(['2028-02-29']);
    expect(tripDates('2027-02-29', '2027-02-29')).toBeNull();
  });
});

describe('currencyOf', () => {
  it('Турция → TRY, Панама (PAB и USD) → PAB', () => {
    expect(currencyOf(get('TUR'))).toBe('TRY');
    expect(currencyOf(get('PAN'))).toBe('PAB');
  });
  it('Палестина: своей нет → первая по алфавиту', () => {
    expect(currencyOf(get('PSE'))).toBe('EGP');
  });
  it('несколько своих → первая по алфавиту', () => {
    expect(currencyOf({ cca2: 'UY', currencies: { UYU: {}, UYI: {}, AAA: {} } })).toBe('UYI');
  });
  it('валют нет → null', () => {
    expect(currencyOf(get('ATA'))).toBeNull();
    expect(currencyOf({ cca2: 'XX' })).toBeNull();
  });
});

describe('toKzt и tripBudget', () => {
  it('сумма делится на курс', () => {
    expect(toKzt(1500, 'TRY', { try: 0.1 })).toBe(15000);
    expect(toKzt(1, 'USD', { usd: 0.003 })).toBe(333.33);
  });
  it('KZT → та же сумма, даже без курсов', () => {
    expect(toKzt(5000, 'KZT', null)).toBe(5000);
  });
  it('нет курса или кода → null', () => {
    expect(toKzt(100, 'XXX', rates)).toBeNull();
    expect(toKzt(100, null, rates)).toBeNull();
    expect(toKzt(100, 'TRY', null)).toBeNull();
  });
  it('бюджет с дополнительными расходами', () => {
    expect(
      tripBudget({ dailyLocal: 1500, days: 5, code: 'TRY', rates: { try: 0.1 }, extraKzt: 100.5 }),
    ).toEqual({ totalLocal: 7500, totalKzt: 75100.5 });
  });
  it('отрицательная сумма, дробные дни, нет курса → null', () => {
    const ok = { dailyLocal: 10, days: 2, code: 'TRY', rates };
    expect(tripBudget({ ...ok, dailyLocal: -1 })).toBeNull();
    expect(tripBudget({ ...ok, days: 1.5 })).toBeNull();
    expect(tripBudget({ ...ok, code: 'XXX' })).toBeNull();
  });
  it('нулевая сумма — это 0, а не null', () => {
    expect(tripBudget({ dailyLocal: 0, days: 3, code: 'TRY', rates })).toEqual({
      totalLocal: 0, totalKzt: 0,
    });
  });
});

describe('pickCapital', () => {
  it('ответ геокодинга по Ankara → столица Турции', () => {
    expect(pickCapital(geocoding.results, 'TR')).toEqual({
      name: 'Ankara', lat: 39.91987, lon: 32.85427,
    });
  });
  it('PPLC важнее порядка в ответе', () => {
    const r = [
      { name: 'X', latitude: 1, longitude: 1, country_code: 'TR', feature_code: 'PPL' },
      { name: 'Y', latitude: 2, longitude: 2, country_code: 'TR', feature_code: 'PPLC' },
    ];
    expect(pickCapital(r, 'TR').name).toBe('Y');
    expect(pickCapital([r[0]], 'TR').name).toBe('X');
  });
  it('страны нет в ответе или ответ пустой → null', () => {
    expect(pickCapital(geocoding.results, 'FR')).toBeNull();
    expect(pickCapital(undefined, 'TR')).toBeNull();
  });
});

describe('holidaysInTrip', () => {
  const list = [
    { date: '2027-05-19', name: 'C', localName: 'c' },
    { date: '2027-05-01', name: 'A' },
    { date: '2027-05-01', name: 'B' },
    { date: '2027-08-30', name: 'D' },
  ];
  it('только даты поездки, по порядку, без повторов', () => {
    expect(holidaysInTrip(list, tripDates('2027-05-01', '2027-05-20'))).toEqual([
      { date: '2027-05-01', name: 'A' },
      { date: '2027-05-19', name: 'C' },
    ]);
  });
  it('не массив → []', () => {
    expect(holidaysInTrip(null, ['2027-05-01'])).toEqual([]);
    expect(holidaysInTrip({ status: 404 }, ['2027-05-01'])).toEqual([]);
  });
});

describe('splitByForecast', () => {
  it('сегодня + 15 ещё в прогнозе, + 16 уже нет, прошлое пропущено', () => {
    expect(
      splitByForecast(['2026-12-22', '2026-12-23', '2027-01-07', '2027-01-08'], '2026-12-23'),
    ).toEqual({ forecast: ['2026-12-23', '2027-01-07'], beyond: ['2027-01-08'] });
  });
});

describe('pluralRu и routeLabel', () => {
  const w = ['граница', 'границы', 'границ'];
  it.each([
    [0, 'границ'], [1, 'граница'], [2, 'границы'], [4, 'границы'], [5, 'границ'],
    [11, 'границ'], [14, 'границ'], [21, 'граница'], [22, 'границы'], [111, 'границ'],
  ])('%i → %s', (n, word) => {
    expect(pluralRu(n, w)).toBe(word);
  });
  it('подпись маршрута по результату shortestPath', () => {
    const g = buildGraph(mini);
    expect(routeLabel(shortestPath(g, 'KAZ', 'FRA'))).toBe('По суше: 4 границы');
    expect(routeLabel(shortestPath(g, 'KAZ', 'RUS'))).toBe('По суше: 1 граница');
    expect(routeLabel(shortestPath(g, 'KAZ', 'KAZ'))).toBe('Вы уже здесь');
    expect(routeLabel(shortestPath(g, 'KAZ', 'AUS'))).toBe('Только самолётом');
  });
});

describe('tripsReducer', () => {
  it('ADD сортирует по дате начала и не меняет исходный state', () => {
    const s1 = add(initialTrips, trip());
    const s2 = add(s1, trip({ id: 'b', country: 'GEO', start: '2027-02-01', end: '2027-02-02' }));
    expect(s2.trips.map((t) => t.id)).toEqual(['b', 'a']);
    expect(s1.trips).toHaveLength(1);
    expect(initialTrips).toEqual({ trips: [] });
  });
  it('ADD: повтор id, повтор «страна + начало», неверные даты → тот же объект', () => {
    const s = add(initialTrips, trip());
    expect(add(s, trip({ start: '2027-03-02' }))).toBe(s);
    expect(add(s, trip({ id: 'b' }))).toBe(s);
    expect(add(s, trip({ id: 'b', start: '2027-04-05', end: '2027-04-01' }))).toBe(s);
    expect(add(s, trip({ id: 'b', start: '2027-02-30' }))).toBe(s);
  });
  it('ADD: не больше 10 поездок', () => {
    let s = initialTrips;
    for (let i = 1; i <= MAX_TRIPS; i++) {
      const d = `2027-03-${String(i).padStart(2, '0')}`;
      s = add(s, trip({ id: String(i), start: d, end: d }));
    }
    expect(s.trips).toHaveLength(MAX_TRIPS);
    expect(add(s, trip({ id: 'x', start: '2027-04-01', end: '2027-04-01' }))).toBe(s);
  });
  it('REMOVE и SET_DAILY', () => {
    const s = add(initialTrips, trip());
    expect(tripsReducer(s, { type: 'REMOVE', id: 'a' }).trips).toEqual([]);
    expect(tripsReducer(s, { type: 'REMOVE', id: 'zzz' })).toBe(s);
    expect(tripsReducer(s, { type: 'SET_DAILY', id: 'a', daily: 0 }).trips[0].daily).toBe(0);
    expect(tripsReducer(s, { type: 'SET_DAILY', id: 'a', daily: -1 })).toBe(s);
    expect(tripsReducer(s, { type: 'SET_DAILY', id: 'zzz', daily: 5 })).toBe(s);
    expect(s.trips[0].daily).toBe(1500);
  });
});

describe('encodeTrip / decodeTrip', () => {
  const url = '?c=TUR&s=2027-03-01&e=2027-03-05&d=1500';
  it('туда и обратно', () => {
    expect(encodeTrip(trip())).toBe(url);
    expect(decodeTrip(url)).toEqual({
      country: 'TUR', start: '2027-03-01', end: '2027-03-05', daily: 1500,
    });
  });
  it('неверная страна или даты → null', () => {
    expect(decodeTrip(url.replace('TUR', 'tur'))).toBeNull();
    expect(decodeTrip(url.replace('TUR', 'TURK'))).toBeNull();
    expect(decodeTrip(url.replace('03-05', '02-05'))).toBeNull();
    expect(decodeTrip(url.replace('03-05', '13-05'))).toBeNull();
    expect(decodeTrip('')).toBeNull();
  });
  it('неверная сумма → 0', () => {
    expect(decodeTrip(url.replace('1500', 'abc')).daily).toBe(0);
    expect(decodeTrip(url.replace('1500', '-5')).daily).toBe(0);
    expect(decodeTrip(url.replace('&d=1500', '')).daily).toBe(0);
  });
});
