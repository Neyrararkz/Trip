import { describe, it, expect } from 'vitest';
import mini from './fixtures/mini.json';
import {
  buildGraph, shortestPath, crossings, withinCrossings, doublyLandlocked,
  countryName, dailyIndex, scoreGame, initialGame, gameReducer,
} from './borders.js';

const g = buildGraph(mini);
const start = (from, to) => gameReducer(initialGame, { type: 'START', from, to }, g);

describe('buildGraph', () => {
  it('делает связи симметричными (LKA → IND)', () => {
    expect(g.get('IND')).toContain('LKA');
    expect(g.get('LKA')).toContain('IND');
  });
  it('страна без границ — пустой массив', () => {
    expect(g.get('AUS')).toEqual([]);
  });
  it('отбрасывает коды, которых нет в наборе', () => {
    expect(g.get('UZB')).toEqual(['KAZ', 'KGZ', 'TKM']);
  });
  it('соседи по алфавиту', () => {
    expect(g.get('KAZ')).toEqual(['CHN', 'KGZ', 'RUS', 'TKM', 'UZB']);
  });
  it('страна без поля borders — пустой массив', () => {
    const gg = buildGraph([{ cca3: 'AAA' }]);
    expect(gg.get('AAA')).toEqual([]);
  });
});

describe('shortestPath / crossings', () => {
  it('KAZ → FRA', () => {
    expect(shortestPath(g, 'KAZ', 'FRA')).toEqual(['KAZ', 'RUS', 'POL', 'DEU', 'FRA']);
    expect(crossings(g, 'KAZ', 'FRA')).toBe(4);
  });
  it('from === to', () => {
    expect(shortestPath(g, 'KAZ', 'KAZ')).toEqual(['KAZ']);
    expect(crossings(g, 'KAZ', 'KAZ')).toBe(0);
  });
  it('нет пути → null', () => {
    expect(shortestPath(g, 'KAZ', 'AUS')).toBeNull();
    expect(crossings(g, 'KAZ', 'AUS')).toBeNull();
  });
  it('неизвестный код → null', () => {
    expect(shortestPath(g, 'KAZ', 'XXX')).toBeNull();
    expect(shortestPath(g, 'XXX', 'KAZ')).toBeNull();
  });
});

describe('withinCrossings', () => {
  it('k = 1', () => {
    expect(withinCrossings(g, 'KAZ', 1)).toEqual(['CHN', 'KGZ', 'RUS', 'TKM', 'UZB']);
  });
  it('k = 2 включает POL и IND, но не стартовую', () => {
    const r = withinCrossings(g, 'KAZ', 2);
    expect(r).toContain('POL');
    expect(r).toContain('IND');
    expect(r).not.toContain('KAZ');
  });
  it('k < 1 или неизвестный код → []', () => {
    expect(withinCrossings(g, 'KAZ', 0)).toEqual([]);
    expect(withinCrossings(g, 'XXX', 3)).toEqual([]);
  });
  it('результат по алфавиту', () => {
    const r = withinCrossings(g, 'KAZ', 6);
    expect(r).toEqual([...r].sort());
  });
});

describe('doublyLandlocked', () => {
  it('на фикстурах', () => {
    expect(doublyLandlocked(mini)).toEqual(['LIE', 'TKM', 'UZB']);
  });
});

describe('countryName / dailyIndex / scoreGame', () => {
  it('countryName с запасными вариантами', () => {
    expect(countryName(mini.find((c) => c.cca3 === 'KAZ'))).toBe('Казахстан');
    expect(countryName({ cca3: 'AAA', name: { common: 'Foo' } })).toBe('Foo');
    expect(countryName({ cca3: 'AAA' })).toBe('AAA');
  });
  it('dailyIndex', () => {
    expect(dailyIndex('2026-12-02', 0)).toBe(-1);
    expect(dailyIndex('2026-12-02', 1)).toBe(0);
    expect(dailyIndex('2026-12-02', 1000)).toBe(
      [...'2026-12-02'].reduce((s, c) => s + c.charCodeAt(0), 0) % 1000,
    );
  });
  it('scoreGame', () => {
    expect(scoreGame({ finished: false, steps: 4, optimal: 4, hints: 0 })).toBe(0);
    expect(scoreGame({ finished: true, steps: 4, optimal: 4, hints: 0 })).toBe(1000);
    expect(scoreGame({ finished: true, steps: 6, optimal: 4, hints: 1 })).toBe(600);
    expect(scoreGame({ finished: true, steps: 30, optimal: 4, hints: 5 })).toBe(100);
  });
});

describe('gameReducer', () => {
  it('START одинаковых или неизвестных кодов игнорируется', () => {
    expect(gameReducer(initialGame, { type: 'START', from: 'KAZ', to: 'KAZ' }, g)).toBe(initialGame);
    expect(gameReducer(initialGame, { type: 'START', from: 'KAZ', to: 'XXX' }, g)).toBe(initialGame);
  });
  it('MOVE только в соседа', () => {
    const s = start('KAZ', 'FRA');
    expect(gameReducer(s, { type: 'MOVE', to: 'FRA' }, g)).toBe(s);
    const s2 = gameReducer(s, { type: 'MOVE', to: 'RUS' }, g);
    expect(s2.path).toEqual(['KAZ', 'RUS']);
    expect(s.path).toEqual(['KAZ']); // исходный state не изменён
  });
  it('дошёл → won, дальше действия игнорируются', () => {
    const w = gameReducer(start('KAZ', 'RUS'), { type: 'MOVE', to: 'RUS' }, g);
    expect(w.status).toBe('won');
    expect(gameReducer(w, { type: 'HINT' }, g)).toBe(w);
    expect(gameReducer(w, { type: 'GIVE_UP' }, g)).toBe(w);
  });
  it('UNDO не убирает стартовую страну', () => {
    const s = start('KAZ', 'FRA');
    expect(gameReducer(s, { type: 'UNDO' }, g)).toBe(s);
    const s2 = gameReducer(gameReducer(s, { type: 'MOVE', to: 'RUS' }, g), { type: 'UNDO' }, g);
    expect(s2.path).toEqual(['KAZ']);
  });
  it('HINT и GIVE_UP', () => {
    const s = gameReducer(start('KAZ', 'FRA'), { type: 'HINT' }, g);
    expect(s.hints).toBe(1);
    expect(gameReducer(s, { type: 'GIVE_UP' }, g).status).toBe('gaveup');
  });
});
