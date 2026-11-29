import { Link, useSearchParams } from "react-router-dom";
import CarSilhouette from "../components/CarSilhouette.jsx";
import { ErrorState, Loader } from "../components/States.jsx";
import { api } from "../lib/api.js";
import { formatNumber, formatPrice } from "../lib/format.js";
import { useFetch } from "../lib/useFetch.js";

// best: "min" | "max" — подсвечиваем лучшее значение в строке
const ROWS = [
  { label: "Цена от", get: (c) => Number(c.base_price), fmt: formatPrice, best: "min" },
  { label: "Мощность", get: (c) => c.power_hp, fmt: (v) => `${v} л.с.`, best: "max" },
  { label: "0–100 км/ч", get: (c) => Number(c.acceleration), fmt: (v) => `${v.toFixed(1).replace(".", ",")} с`, best: "min" },
  { label: "Макс. скорость", get: (c) => c.top_speed, fmt: (v) => `${v} км/ч`, best: "max" },
  { label: "Запас хода", get: (c) => c.range_km, fmt: (v) => `${formatNumber(v)} км`, best: "max" },
  { label: "Силовая установка", get: (c) => c.engine },
  { label: "Привод", get: (c) => c.drivetrain },
  { label: "Мест", get: (c) => c.seats, best: "max" },
  { label: "Длина", get: (c) => c.length_mm, fmt: (v) => `${formatNumber(v)} мм` },
  { label: "Ширина", get: (c) => c.width_mm, fmt: (v) => `${formatNumber(v)} мм` },
  { label: "Высота", get: (c) => c.height_mm, fmt: (v) => `${formatNumber(v)} мм` },
  { label: "Цветов кузова", get: (c) => c.colors.length, best: "max" },
  { label: "Доступных опций", get: (c) => c.options.length, best: "max" },
];

export default function Compare() {
  const [params, setParams] = useSearchParams();
  const { data: cars, error: listError } = useFetch((s) => api.cars(s), []);
  const selected = (params.get("cars") || "").split(",").filter(Boolean);
  const slugs = selected.length >= 2 ? selected : cars ? cars.slice(0, 3).map((c) => c.slug) : [];
  const key = slugs.join(",");
  const { data, error, loading } = useFetch(
    (s) => (slugs.length >= 2 ? api.compare(slugs, s) : Promise.resolve(null)),
    [key]
  );

  const toggle = (slug) => {
    const next = slugs.includes(slug) ? slugs.filter((s) => s !== slug) : [...slugs, slug].slice(-3);
    if (next.length < 2) return;
    setParams({ cars: next.join(",") }, { replace: true });
  };

  if (listError) return <ErrorState error={listError} />;

  return (
    <div className="container page">
      <header className="page__head">
        <h1>Сравнение моделей</h1>
        <p className="muted">Выберите 2–3 автомобиля. Лучшие значения подсвечены.</p>
      </header>
      {cars && (
        <div className="row" role="group" aria-label="Автомобили для сравнения">
          {cars.map((c) => {
            const on = slugs.includes(c.slug);
            return (
              <button
                key={c.slug}
                className={`chip ${on ? "chip--active" : ""}`}
                aria-pressed={on}
                disabled={on && slugs.length <= 2}
                title={on && slugs.length <= 2 ? "Минимум два автомобиля" : undefined}
                onClick={() => toggle(c.slug)}
              >
                {on ? "✓ " : "+ "}
                {c.name}
              </button>
            );
          })}
        </div>
      )}

      {loading && <Loader />}
      {error && <ErrorState error={error} />}
      {data && (
        <div className="table-scroll" tabIndex={0} aria-label="Таблица сравнения">
          <table className="compare" style={{ "--cols": data.length }}>
            <thead>
              <tr>
                <th scope="col" className="compare__corner">
                  <span className="visually-hidden">Параметр</span>
                </th>
                {data.map((c) => (
                  <th key={c.slug} scope="col">
                    <CarSilhouette type={c.body_type} color={c.default_color} />
                    <span className="compare__name">{c.name}</span>
                    <span className="muted small">{c.body_type_display}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => {
                const values = data.map(row.get);
                const numeric = row.best && values.every((v) => typeof v === "number");
                const target = numeric ? (row.best === "min" ? Math.min(...values) : Math.max(...values)) : null;
                const unique = numeric && values.filter((v) => v === target).length < values.length;
                return (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    {values.map((v, i) => (
                      <td key={i} className={unique && v === target ? "is-best" : ""}>
                        {row.fmt ? row.fmt(v) : v}
                      </td>
                    ))}
                  </tr>
                );
              })}
              <tr className="compare__actions">
                <th scope="row" />
                {data.map((c) => (
                  <td key={c.slug}>
                    <Link className="btn btn--sm" to={`/configure/${c.slug}`}>
                      Настроить
                    </Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
