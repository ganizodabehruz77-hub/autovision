import { Link } from "react-router-dom";

export function Loader({ label = "Загрузка…" }) {
  return (
    <div className="state" role="status">
      <div className="spinner" />
      <p>{label}</p>
    </div>
  );
}

export function ErrorState({ error, title = "Не удалось загрузить данные" }) {
  const notFound = error?.status === 404;
  return (
    <div className="state state--error">
      <h2>{notFound ? "Не найдено" : title}</h2>
      <p className="muted">
        {notFound ? "Такой страницы или записи не существует." : error?.message || "Проверьте соединение и попробуйте снова."}
      </p>
      <div className="row">
        {!notFound && (
          <button className="btn" onClick={() => window.location.reload()}>
            Повторить
          </button>
        )}
        <Link className="btn btn--ghost" to="/">
          На главную
        </Link>
      </div>
    </div>
  );
}
