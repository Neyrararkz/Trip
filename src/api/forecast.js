import { cached, getJson, MINUTE } from './cache.js';

const URL = 'https://api.open-meteo.com/v1/forecast';
const DAILY =
  'temperature_2m_max,precipitation_probability_max,sunshine_duration,wind_speed_10m_max';

// Сразу берём все 16 доступных дней: при смене дат поездки новый запрос не нужен.
// timezone=auto — дни считаются по времени столицы.
export function getForecast({ lat, lon }) {
  return cached(`forecast:${lat},${lon}`, 30 * MINUTE, async () => {
    const data = await getJson(
      `${URL}?latitude=${lat}&longitude=${lon}&daily=${DAILY}&timezone=auto&forecast_days=16`,
      'Прогноз погоды',
    );
    if (!data) throw new Error('Прогноз погоды: данных нет.');
    return data;
  });
}
