import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <>
      <h1>404</h1>
      <p>Такой страницы нет. <Link to="/">На главную</Link></p>
    </>
  );
}
