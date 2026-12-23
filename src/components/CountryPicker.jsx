import { useState } from 'react';
import { countryName } from '../lib/borders.js';

// Одно поле: показывает выбранную страну, а при вводе — подсказки (рус/англ).
export default function CountryPicker({ countries, value, onChange }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0); // подсказка, выбранная стрелками

  const selectedName = countryName(countries.find((c) => c.cca3 === value));
  const query = q.trim().toLowerCase();
  // сначала страны, которые начинаются с введённых букв, потом остальные
  const startsWithQuery = (c) => countryName(c).toLowerCase().startsWith(query);
  const list = countries
    .filter(
      (c) =>
        countryName(c).toLowerCase().includes(query) ||
        c.name.common.toLowerCase().includes(query),
    )
    .sort(
      (a, b) =>
        startsWithQuery(b) - startsWithQuery(a) ||
        countryName(a).localeCompare(countryName(b), 'ru'),
    );

  const show = () => {
    if (open) return;
    setQ('');
    setActive(0);
    setOpen(true);
  };

  const choose = (country) => {
    onChange(country.cca3);
    setOpen(false);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') setOpen(false);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) return show();
      const next = active + (e.key === 'ArrowDown' ? 1 : -1);
      setActive(Math.max(0, Math.min(list.length - 1, next)));
    }
    if (e.key === 'Enter' && open) {
      e.preventDefault(); // Enter выбирает страну, а не отправляет форму
      if (list[active]) choose(list[active]);
    }
  };

  return (
    <div className="field picker">
      <label htmlFor="country">Страна</label>
      <input
        id="country"
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls="country-list"
        aria-activedescendant={open && list[active] ? `country-${list[active].cca3}` : undefined}
        autoComplete="off"
        placeholder={selectedName}
        value={open ? q : selectedName}
        onFocus={show}
        onClick={show}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        onChange={(e) => {
          setQ(e.target.value);
          setActive(0);
          setOpen(true);
        }}
      />
      {open && (
        // preventDefault: клик по списку не должен забирать фокус у поля
        <ul id="country-list" className="options" role="listbox" onMouseDown={(e) => e.preventDefault()}>
          {list.map((c, i) => (
            <li
              key={c.cca3}
              id={`country-${c.cca3}`}
              role="option"
              aria-selected={i === active}
              ref={i === active ? (el) => el?.scrollIntoView({ block: 'nearest' }) : undefined}
              onClick={() => choose(c)}
            >
              {countryName(c)}
            </li>
          ))}
          {list.length === 0 && <li className="muted">Ничего не найдено</li>}
        </ul>
      )}
    </div>
  );
}
