import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="state">
      <p className="eyebrow">Ошибка 404</p>
      <h1>Дорога закончилась</h1>
      <p className="muted">Такой страницы нет. Вернитесь на главную или выберите модель.</p>
      <div className="row">
        <Link className="btn" to="/">
          На главную
        </Link>
        <Link className="btn btn--ghost" to="/catalog">
          Модели
        </Link>
      </div>
    </div>
  );
}
