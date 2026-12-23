import { describe, it, expect } from 'vitest';
import { summarizeTrip } from './compare.js';

const day = (date, tmax) => ({ date, tmax, rainProb: 20, sunSec: 27000, windMax: 15 });
const base = {
  dates: ['2027-01-01', '2027-01-02', '2027-01-03'],
  daily: 1500,
  code: 'TRY',
  weather: { days: [day('2027-01-01', 24), day('2027-01-02', 20)], beyond: ['2027-01-03'] },
  holidays: [{ date: '2027-01-01', name: 'New Year' }],
  rates: { date: '2026-12-23', kzt: { try: 0.1 } },
};

describe('summarizeTrip', () => {
  it('считает дни, погоду, праздники и бюджет', () => {
    expect(summarizeTrip(base, 'city')).toEqual({
      days: 3, forecastDays: 2, score: 89, avgTemp: 22, holidays: 1, totalKzt: 45000,
    });
  });
  it('блок не загрузился → null только в его строке', () => {
    const r = summarizeTrip({ ...base, weather: null, holidays: null }, 'city');
    expect(r).toMatchObject({ days: 3, score: null, avgTemp: null, holidays: null, totalKzt: 45000 });
    expect(summarizeTrip({ ...base, rates: null }, 'city').totalKzt).toBeNull();
  });
});
