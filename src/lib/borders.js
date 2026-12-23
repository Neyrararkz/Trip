// Чистые функции контракта (без fetch, state и JSX).

const byCode = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

// Map: cca3 -> отсортированный массив соседей. Связи симметричны.
export function buildGraph(countries) {
  const sets = new Map();
  for (const c of countries) sets.set(c.cca3, new Set());
  for (const c of countries) {
    for (const b of c.borders ?? []) {
      if (!sets.has(b)) continue; // кода нет в наборе — отбрасываем
      sets.get(c.cca3).add(b);
      sets.get(b).add(c.cca3); // обратная связь
    }
  }
  const graph = new Map();
  for (const [code, set] of sets) graph.set(code, [...set].sort(byCode));
  return graph;
}

// Кратчайший путь BFS: массив кодов от from до to или null.
export function shortestPath(graph, from, to) {
  if (!graph.has(from) || !graph.has(to)) return null;
  if (from === to) return [from];
  const cameFrom = new Map([[from, null]]);
  const queue = [from];
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i];
    for (const next of graph.get(cur)) {
      if (cameFrom.has(next)) continue;
      cameFrom.set(next, cur);
      if (next === to) {
        const path = [];
        for (let n = to; n !== null; n = cameFrom.get(n)) path.push(n);
        return path.reverse();
      }
      queue.push(next);
    }
  }
  return null;
}

export function crossings(graph, from, to) {
  const path = shortestPath(graph, from, to);
  return path ? path.length - 1 : null;
}

// Страны в пределах k границ, без стартовой, по алфавиту.
export function withinCrossings(graph, from, k) {
  if (!graph.has(from) || !(k >= 1)) return [];
  const dist = new Map([[from, 0]]);
  const queue = [from];
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i];
    if (dist.get(cur) >= k) continue;
    for (const next of graph.get(cur)) {
      if (dist.has(next)) continue;
      dist.set(next, dist.get(cur) + 1);
      queue.push(next);
    }
  }
  return [...dist.keys()].filter((c) => c !== from).sort(byCode);
}

// Страны без моря, у которых все соседи тоже без моря (и сосед есть).
export function doublyLandlocked(countries) {
  const graph = buildGraph(countries);
  const landlocked = new Map(countries.map((c) => [c.cca3, !!c.landlocked]));
  return countries
    .filter((c) => {
      if (!c.landlocked) return false;
      const nb = graph.get(c.cca3);
      return nb.length > 0 && nb.every((n) => landlocked.get(n));
    })
    .map((c) => c.cca3)
    .sort(byCode);
}

export function countryName(country) {
  return country?.translations?.rus?.common || country?.name?.common || country?.cca3;
}

export function dailyIndex(dateISO, n) {
  if (!(n >= 1)) return -1;
  let sum = 0;
  for (const ch of dateISO) sum += ch.charCodeAt(0);
  return sum % n;
}

export function scoreGame({ finished, steps, optimal, hints }) {
  if (!finished) return 0;
  return Math.max(100, 1000 - 150 * (steps - optimal) - 100 * hints);
}

export const initialGame = { from: null, to: null, path: [], hints: 0, status: 'idle' };

export function gameReducer(state, action, graph) {
  if (state.status === 'won' || state.status === 'gaveup') return state;
  switch (action.type) {
    case 'START': {
      const { from, to } = action;
      if (from === to || !graph.has(from) || !graph.has(to)) return state;
      return { from, to, path: [from], hints: 0, status: 'playing' };
    }
    case 'MOVE': {
      if (state.status !== 'playing') return state;
      const current = state.path[state.path.length - 1];
      if (!graph.get(current).includes(action.to)) return state;
      return {
        ...state,
        path: [...state.path, action.to],
        status: action.to === state.to ? 'won' : 'playing',
      };
    }
    case 'UNDO':
      if (state.status !== 'playing' || state.path.length <= 1) return state;
      return { ...state, path: state.path.slice(0, -1) };
    case 'HINT':
      if (state.status !== 'playing') return state;
      return { ...state, hints: state.hints + 1 };
    case 'GIVE_UP':
      if (state.status !== 'playing') return state;
      return { ...state, status: 'gaveup' };
    default:
      return state;
  }
}
