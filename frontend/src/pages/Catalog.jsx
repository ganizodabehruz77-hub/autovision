import { useState } from "react";
import { Link } from "react-router-dom";
import CarSilhouette from "../components/CarSilhouette.jsx";
import SpecGrid from "../components/SpecGrid.jsx";
import { ErrorState, Loader } from "../components/States.jsx";
import { api } from "../lib/api.js";
import { formatPrice } from "../lib/format.js";
import { useFetch } from "../lib/useFetch.js";

const SORTS = {
  order: { label: "По умолчанию", fn: () => 0 },
  price: { label: "Сначала дешевле", fn: (a, b) => a.base_price - b.base_price },
  power: { label: "Мощнее", fn: (a, b) => b.power_hp - a.power_hp },
  range: { label: "Больший запас хода", fn: (a, b) => b.range_km - a.range_km },
};

export default function Catalog() {
  const { data, error, loading } = useFetch((s) => api.cars(s), []);
  const [type, setType] = useState("all");
  const [sort, setSort] = useState("order");

  if (loading) return <Loader />;
  if (error) return <ErrorState error={error} />;

  const types = [...new Map(data.map((c) => [c.body_type, c.body_type_display])).entries()];
  const cars = data.filter((c) => type === "all" || c.body_type === type).sort(SORTS[sort].fn);

  return (
    <div className="container page">
      <header className="page__head">
        <h1>Модели</h1>
        <p className="muted">Выберите автомобиль, чтобы настроить его в 3D.</p>
      </header>
      <div className="toolbar">
        <div className="row" role="group" aria-label="Тип кузова">
          <button className={`chip ${type === "all" ? "chip--active" : ""}`} onClick={() => setType("all")}>
            Все
          </button>
          {types.map(([value, label]) => (
            <button key={value} className={`chip ${type === value ? "chip--active" : ""}`} onClick={() => setType(value)}>
              {label}
            </button>
          ))}
        </div>
        <label className="select">
          <span className="visually-hidden">Сортировка</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            {Object.entries(SORTS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="catalog">
        {cars.map((c) => (
          <article key={c.slug} className="card catalog__item">
            <CarSilhouette type={c.body_type} color={c.default_color} />
            <div className="card__body">
              <p className="eyebrow">
                {c.body_type_display} · {c.drivetrain} привод · {c.seats} мест
              </p>
              <h2>{c.name}</h2>
              <p className="muted">{c.tagline}</p>
              <SpecGrid car={c} compact />
              <div className="card__foot">
                <span className="card__price">от {formatPrice(c.base_price)}</span>
                <div className="row">
                  <Link className="btn btn--ghost btn--sm" to={`/drive/${c.slug}`}>
                    Тест-драйв
                  </Link>
                  <Link className="btn btn--sm" to={`/configure/${c.slug}`}>
                    Настроить
                  </Link>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
