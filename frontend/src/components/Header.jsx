import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

const LINKS = [
  { to: "/catalog", label: "Модели" },
  { to: "/configure/av-sport", label: "Конфигуратор", match: "/configure" },
  { to: "/compare", label: "Сравнение" },
  { to: "/drive", label: "Тест-драйв" },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <header className="header">
      <Link to="/" className="logo" aria-label="AutoVision — на главную">
        <span className="logo__mark">AV</span>
        <span className="logo__text">
          Auto<b>Vision</b>
        </span>
      </Link>
      <button
        className={`burger ${open ? "burger--open" : ""}`}
        aria-label="Меню"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span />
        <span />
        <span />
      </button>
      <nav className={`nav ${open ? "nav--open" : ""}`}>
        {LINKS.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            className={({ isActive }) =>
              `nav__link ${isActive || (l.match && pathname.startsWith(l.match)) ? "nav__link--active" : ""}`
            }
          >
            {l.label}
          </NavLink>
        ))}
        <a className="nav__link nav__link--muted" href="/admin/">
          Админка
        </a>
      </nav>
    </header>
  );
}
