import { useState } from 'react';
import { Link } from 'react-router-dom';
import Compare from '../components/Compare.jsx';
import DataGate from '../components/DataGate.jsx';
import Flag from '../components/Flag.jsx';
import { useData } from '../DataContext.jsx';
import { countryName } from '../lib/borders.js';
import { formatDate } from '../lib/format.js';
import { currencyOf, encodeTrip } from '../lib/trip.js';

function CopyButton({ trip }) {
  const [label, setLabel] = useState('Скопировать ссылку');
  const copy = async () => {
    const url = `${window.location.origin}/trip${encodeTrip(trip)}`;
    try {
      await navigator.clipboard.writeText(url);
      setLabel('Скопировано');
      setTimeout(() => setLabel('Скопировать ссылку'), 2000);
    } catch {
      window.prompt('Скопируйте ссылку:', url);
    }
  };
  return <button onClick={copy}>{label}</button>;
}

function TripRow({ trip, dispatch, checked, disabled, onToggle }) {
  const { byCode } = useData();
  const country = byCode.get(trip.country);
  return (
    <li className="card">
      <p>
        <Flag country={country} size={28} />{' '}
        <Link to={`/trip${encodeTrip(trip)}`}><b>{countryName(country)}</b></Link>{' '}
        {formatDate(trip.start)} – {formatDate(trip.end)}
      </p>
      <label className="field">
        Расходы в день, {currencyOf(country) ?? 'валюты нет'}
        <input
          type="number"
          min="0"
          step="any"
          defaultValue={trip.daily}
          onChange={(e) => dispatch({ type: 'SET_DAILY', id: trip.id, daily: Number(e.target.value) })}
        />
      </label>
      <div className="row">
        <label>
          <input type="checkbox" checked={checked} disabled={disabled} onChange={onToggle} /> Сравнить
        </label>
        <CopyButton trip={trip} />
        <button onClick={() => dispatch({ type: 'REMOVE', id: trip.id })}>Удалить</button>
      </div>
    </li>
  );
}

function TripList({ state, dispatch }) {
  const { byCode } = useData();
  const [picked, setPicked] = useState([]);
  const trips = state.trips.filter((t) => byCode.has(t.country));
  const chosen = trips.filter((t) => picked.includes(t.id));

  if (trips.length === 0) {
    return <p>Пока ничего не сохранено. <Link to="/">Спланировать поездку</Link></p>;
  }
  const toggle = (id) =>
    setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...chosen.map((t) => t.id), id]);

  return (
    <>
      <p className="muted">Отметьте две поездки, чтобы сравнить их.</p>
      <ul className="list">
        {trips.map((t) => (
          <TripRow
            key={t.id}
            trip={t}
            dispatch={dispatch}
            checked={picked.includes(t.id)}
            disabled={chosen.length === 2 && !picked.includes(t.id)}
            onToggle={() => toggle(t.id)}
          />
        ))}
      </ul>
      {chosen.length === 2 && <Compare trips={chosen} />}
    </>
  );
}

export default function Trips(props) {
  return (
    <>
      <h1>Мои поездки</h1>
      <DataGate><TripList {...props} /></DataGate>
    </>
  );
}
