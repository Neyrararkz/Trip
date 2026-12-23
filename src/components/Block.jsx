// Блок страницы со своим состоянием загрузки и ошибки.
export default function Block({ title, block, retry, children }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      {block.status === 'loading' && <p className="muted">Загрузка…</p>}
      {block.status === 'error' && (
        <p className="error">
          {block.error} <button onClick={retry}>Повторить</button>
        </p>
      )}
      {block.status === 'success' && children(block.data)}
    </section>
  );
}
