import { useData } from '../DataContext.jsx';

// Показывает загрузку или ошибку, пока нет набора стран.
export default function DataGate({ children }) {
  const { countries, error, reload } = useData();
  if (countries) return children;
  if (error) {
    return (
      <p className="error">
        {error} <button onClick={reload}>Повторить</button>
      </p>
    );
  }
  return <p className="muted">Загрузка стран…</p>;
}
