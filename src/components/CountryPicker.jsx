import { useState } from 'react';
import { countryName } from '../lib/borders.js';

// Поиск по названию (рус/англ) + список для выбора.
export default function CountryPicker({ countries, value, onChange }) {
  const [q, setQ] = useState('');
  const query = q.trim().toLowerCase();
  const list = countries
    .filter(
      (c) =>
        countryName(c).toLowerCase().includes(query) ||
        c.name.common.toLowerCase().includes(query),
    )
    .sort((a, b) => countryName(a).localeCompare(countryName(b), 'ru'));

  return (
    <div className="field">
      <label htmlFor="country-search">Страна</label>
      <input
        id="country-search"
        type="search"
        placeholder="Поиск по названию"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <select size={6} aria-label="Список стран" value={value} onChange={(e) => onChange(e.target.value)}>
        {list.map((c) => (
          <option key={c.cca3} value={c.cca3}>{countryName(c)}</option>
        ))}
      </select>
      {list.length === 0 && <p className="muted">Ничего не найдено.</p>}
    </div>
  );
}
