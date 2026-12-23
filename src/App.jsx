import { useEffect, useReducer } from 'react';
import { NavLink, Route, Routes } from 'react-router-dom';
import Home from './pages/Home.jsx';
import NotFound from './pages/NotFound.jsx';
import Trip from './pages/Trip.jsx';
import Trips from './pages/Trips.jsx';
import { loadTrips, saveTrips } from './lib/storage.js';
import { tripsReducer } from './lib/trip.js';

export default function App() {
  const [state, dispatch] = useReducer(tripsReducer, undefined, loadTrips);

  useEffect(() => {
    saveTrips(state);
  }, [state]);

  return (
    <>
      <header>
        <NavLink to="/" end>Новая поездка</NavLink>
        <NavLink to="/trips">Мои поездки</NavLink>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/trip" element={<Trip state={state} dispatch={dispatch} />} />
          <Route path="/trips" element={<Trips state={state} dispatch={dispatch} />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </>
  );
}
