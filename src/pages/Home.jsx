import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CountryPicker from '../components/CountryPicker.jsx';
import DataGate from '../components/DataGate.jsx';
import { useData } from '../DataContext.jsx';
import { DEFAULT_COUNTRY } from '../data/variant.js';
import { countryName } from '../lib/borders.js';
import { todayLocal } from '../lib/date.js';
import { currencyOf, encodeTrip, MAX_TRIP_DAYS, pluralRu, tripDates } from '../lib/trip.js';

function datesError(start, end, dates) {
  if (!start || !end) return 'Выберите даты начала и конца.';
  if (dates === null) return `Поездка не может быть длиннее ${MAX_TRIP_DAYS} дней.`;
  if (dates.length === 0) return 'Конец поездки раньше начала.';
  if (start < todayLocal()) return 'Поездка не может начинаться в прошлом.';
  return null;
}

function NewTrip() {
  const { countries, byCode } = useData();
  const navigate = useNavigate();
  const [country, setCountry] = useState(DEFAULT_COUNTRY);
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [daily, setDaily] = useState('');

  const selected = byCode.get(country);
  const code = currencyOf(selected);
  const dates = tripDates(start, end);
  const error = datesError(start, end, dates);

  const submit = (e) => {
    e.preventDefault();
    navigate(`/trip${encodeTrip({ country, start, end, daily: Number(daily) })}`);
  };

  return (
    <form className="card form" onSubmit={submit}>
      <CountryPicker countries={countries} value={country} onChange={setCountry} />
      <p>Направление: <b>{countryName(selected)}</b></p>
      <div className="dates">
        <label className="field">
          Начало
          <input type="date" min={todayLocal()} value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
        <label className="field">
          Конец
          <input type="date" min={start || todayLocal()} value={end} onChange={(e) => setEnd(e.target.value)} />
        </label>
      </div>
      <label className="field">
        Расходы в день{code ? `, ${code}` : ''}
        <input type="number" min="0" step="any" required value={daily} onChange={(e) => setDaily(e.target.value)} />
      </label>
      {error ? (
        <p className={start && end ? 'error' : 'muted'}>{error}</p>
      ) : (
        <p>{dates.length} {pluralRu(dates.length, ['день', 'дня', 'дней'])}</p>
      )}
      <button disabled={error !== null}>Спланировать</button>
    </form>
  );
}

export default function Home() {
  return (
    <>
      <h1>Новая поездка</h1>
      <DataGate><NewTrip /></DataGate>
    </>
  );
}
