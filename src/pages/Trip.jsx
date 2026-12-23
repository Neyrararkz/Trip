import { Link, useLocation, useNavigate } from 'react-router-dom';
import Block from '../components/Block.jsx';
import DataGate from '../components/DataGate.jsx';
import Flag from '../components/Flag.jsx';
import { useData } from '../DataContext.jsx';
import { useTripBlocks } from '../useTripBlocks.js';
import { HOME, PROFILE } from '../data/variant.js';
import { countryName, shortestPath } from '../lib/borders.js';
import { formatDate, formatMoney } from '../lib/format.js';
import {
  currencyOf, decodeTrip, encodeTrip, MAX_TRIPS, pluralRu, routeLabel, tripBudget, tripDates,
} from '../lib/trip.js';
import { dayScore, formatSun } from '../lib/weekend.js';

function Route({ country }) {
  const { graph, byCode } = useData();
  const path = shortestPath(graph, HOME, country.cca3);
  return (
    <section className="card">
      <h2>Маршрут</h2>
      <p><b>{routeLabel(path)}</b></p>
      {path?.length > 1 && <p>{path.map((c) => countryName(byCode.get(c))).join(' → ')}</p>}
    </section>
  );
}

function Weather({ dates, data }) {
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr><th>Дата</th><th>Оценка</th><th>t° max</th><th>Осадки</th><th>Солнце</th><th>Ветер</th></tr>
        </thead>
        <tbody>
          {dates.map((date) => {
            const day = data.days.find((d) => d.date === date);
            if (!day) {
              return (
                <tr key={date}>
                  <td>{formatDate(date)}</td>
                  <td colSpan={5} className="muted">
                    {data.beyond.includes(date) ? 'прогноза пока нет' : 'нет данных'}
                  </td>
                </tr>
              );
            }
            return (
              <tr key={date}>
                <td>{formatDate(date)}</td>
                <td><b>{dayScore(day, PROFILE)}</b></td>
                <td>{day.tmax ?? '—'}°</td>
                <td>{day.rainProb ?? '—'} %</td>
                <td>{formatSun(day.sunSec)}</td>
                <td>{day.windMax ?? '—'} км/ч</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Holidays({ list }) {
  if (list === null) return <p>Для этой страны в Nager.Date нет данных о праздниках.</p>;
  if (list.length === 0) return <p>На даты поездки праздников нет.</p>;
  return (
    <ul>
      {list.map((h) => <li key={h.date}>{formatDate(h.date)} — {h.name}</li>)}
    </ul>
  );
}

function Budget({ code, daily, days, rates }) {
  const budget = tripBudget({ dailyLocal: daily, days, code, rates: rates.kzt });
  if (!code) return <p>У страны нет своей валюты, бюджет не посчитать.</p>;
  if (!budget) return <p>Для валюты {code} нет курса, бюджет не посчитать.</p>;
  return (
    <>
      <p>{formatMoney(daily, code)} × {days} = <b>{formatMoney(budget.totalLocal, code)}</b></p>
      <p>В тенге: <b>{formatMoney(budget.totalKzt, 'KZT')}</b></p>
      <p className="muted">Курс от {formatDate(rates.date)}</p>
    </>
  );
}

function SaveButton({ trip, state, dispatch }) {
  const saved = state.trips.some((t) => t.country === trip.country && t.start === trip.start);
  if (saved) return <p>Поездка в эту страну с этой даты сохранена. <Link to="/trips">Мои поездки</Link></p>;
  if (state.trips.length >= MAX_TRIPS) {
    return <p>Сохранено уже {MAX_TRIPS} поездок. <Link to="/trips">Удалите лишние</Link></p>;
  }
  return (
    <button onClick={() => dispatch({ type: 'ADD', trip: { ...trip, id: crypto.randomUUID() } })}>
      Сохранить поездку
    </button>
  );
}

function TripView({ trip, country, state, dispatch }) {
  const navigate = useNavigate();
  const { blocks, retry } = useTripBlocks(country, trip.start, trip.end);
  const dates = tripDates(trip.start, trip.end);
  const code = currencyOf(country);

  // Сумма живёт в адресе, чтобы ссылкой можно было поделиться в любой момент.
  const setDaily = (value) => {
    const daily = Math.max(0, Number(value) || 0);
    navigate(`/trip${encodeTrip({ ...trip, daily })}`, { replace: true });
  };

  return (
    <>
      <h1><Flag country={country} /> {countryName(country)}</h1>
      <p>
        Столица: {country.capital?.join(', ') || '—'} · {formatDate(trip.start)} – {formatDate(trip.end)},{' '}
        {dates.length} {pluralRu(dates.length, ['день', 'дня', 'дней'])}
      </p>
      <SaveButton trip={trip} state={state} dispatch={dispatch} />

      <Route country={country} />
      <Block title="Погода в столице" block={blocks.weather} retry={retry}>
        {(data) => <Weather dates={dates} data={data} />}
      </Block>
      <Block title="Праздники" block={blocks.holidays} retry={retry}>
        {(list) => <Holidays list={list} />}
      </Block>
      <Block title="Бюджет" block={blocks.rates} retry={retry}>
        {(rates) => (
          <>
            <label className="field">
              Расходы в день{code ? `, ${code}` : ''}
              <input
                type="number"
                min="0"
                step="any"
                defaultValue={trip.daily}
                onChange={(e) => setDaily(e.target.value)}
              />
            </label>
            <Budget code={code} daily={trip.daily} days={dates.length} rates={rates} />
          </>
        )}
      </Block>
    </>
  );
}

function TripFromUrl({ state, dispatch }) {
  const { search } = useLocation();
  const { byCode } = useData();
  const trip = decodeTrip(search);
  const country = trip && byCode.get(trip.country);
  if (!country) {
    return (
      <p className="error">
        В ссылке неверная страна или даты. <Link to="/">Создать новую поездку</Link>
      </p>
    );
  }
  return (
    <TripView
      key={`${trip.country}|${trip.start}|${trip.end}`}
      trip={trip}
      country={country}
      state={state}
      dispatch={dispatch}
    />
  );
}

export default function Trip(props) {
  return <DataGate><TripFromUrl {...props} /></DataGate>;
}
