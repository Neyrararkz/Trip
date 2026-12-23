import { initialTrips, tripsReducer } from './trip.js';

const KEY = 'trip:trips';

// Каждая сохранённая поездка снова проходит через ADD, так битые записи отсеиваются.
export function loadTrips() {
  try {
    const { trips } = JSON.parse(localStorage.getItem(KEY));
    return trips.reduce((state, trip) => tripsReducer(state, { type: 'ADD', trip }), initialTrips);
  } catch {
    return initialTrips;
  }
}

export function saveTrips(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // приватный режим или нет места — просто не сохраняем
  }
}
