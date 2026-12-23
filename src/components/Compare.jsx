import { useData } from '../DataContext.jsx';
import { useTripBlocks } from '../useTripBlocks.js';
import { PROFILE } from '../data/variant.js';
import { countryName } from '../lib/borders.js';
import { summarizeTrip } from '../lib/compare.js';
import { formatDate, formatMoney } from '../lib/format.js';
import { currencyOf, tripDates } from '../lib/trip.js';

// Нет значения: ещё грузится, упало с ошибкой или данных просто нет.
function cell(block, value, empty) {
  if (block.status === 'loading') return 'загрузка…';
  if (block.status === 'error') return <span className="error">{block.error}</span>;
  return value ?? empty;
}

function Column({ trip }) {
  const { byCode } = useData();
  const country = byCode.get(trip.country);
  const { blocks, retry } = useTripBlocks(country, trip.start, trip.end);
  const { weather, holidays, rates } = blocks;
  const s = summarizeTrip(
    {
      dates: tripDates(trip.start, trip.end),
      daily: trip.daily,
      code: currencyOf(country),
      weather: weather.data,
      holidays: holidays.data,
      rates: rates.data,
    },
    PROFILE,
  );
  const failed = Object.values(blocks).some((b) => b.status === 'error');

  return (
    <div className="card">
      <h3>{countryName(country)}</h3>
      <p className="muted">{formatDate(trip.start)} – {formatDate(trip.end)}</p>
      <dl>
        <dt>Дней</dt>
        <dd>{s.days}</dd>
        <dt>Погода</dt>
        <dd>
          {cell(
            weather,
            s.score !== null &&
              `оценка ${s.score}, в среднем ${s.avgTemp ?? '—'}° (прогноз на ${s.forecastDays} из ${s.days} дн.)`,
          ) || 'прогноза пока нет'}
        </dd>
        <dt>Праздников</dt>
        <dd>{cell(holidays, s.holidays, 'нет данных')}</dd>
        <dt>Бюджет</dt>
        <dd>{cell(rates, s.totalKzt === null ? null : formatMoney(s.totalKzt, 'KZT'), 'нет курса')}</dd>
      </dl>
      {failed && <button onClick={retry}>Повторить</button>}
    </div>
  );
}

export default function Compare({ trips }) {
  return (
    <section>
      <h2>Сравнение</h2>
      <div className="columns">
        {trips.map((t) => <Column key={t.id} trip={t} />)}
      </div>
    </section>
  );
}
