import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__inner">
        <div>
          <div className="logo logo--small">
            <span className="logo__mark">AV</span>
            <span className="logo__text">
              Auto<b>Vision</b>
            </span>
          </div>
          <p className="muted">3D-конфигуратор автомобилей. Учебный проект.</p>
        </div>
        <nav className="footer__nav">
          <Link to="/catalog">Модели</Link>
          <Link to="/compare">Сравнение</Link>
          <Link to="/drive">Тест-драйв</Link>
          <a href="/api/docs/">API</a>
        </nav>
      </div>
      <p className="footer__copy muted">© {new Date().getFullYear()} AutoVision</p>
    </footer>
  );
}
