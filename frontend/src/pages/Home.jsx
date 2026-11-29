import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import CarStage from "../three/CarStage.jsx";
import CarSilhouette from "../components/CarSilhouette.jsx";
import SpecGrid from "../components/SpecGrid.jsx";
import { api } from "../lib/api.js";
import { formatPrice } from "../lib/format.js";
import { useFetch } from "../lib/useFetch.js";

const FEATURES = [
  { icon: "◎", title: "Обзор 360°", text: "Вращайте автомобиль, приближайте детали, загляните в салон." },
  { icon: "◐", title: "Цвета и диски", text: "Глянец, металлик и мат, три стиля дисков и варианты салона." },
  { icon: "▣", title: "Три локации", text: "Шоурум, ночной город и пустыня с разным освещением." },
  { icon: "$", title: "Цена онлайн", text: "Стоимость пересчитывается мгновенно и сверяется с сервером." },
  { icon: "⌁", title: "Тест-драйв", text: "Проедьте круг по трассе прямо в браузере — со звуком мотора." },
  { icon: "▦", title: "QR-код", text: "Сохраните конфигурацию и поделитесь ею по ссылке или QR." },
];

export default function Home() {
  const { data: cars } = useFetch((s) => api.cars(s), []);
  const [index, setIndex] = useState(0);
  const current = cars?.[index];

  const model = useMemo(
    () =>
      current
        ? { bodyType: current.body_type, paint: current.default_color, finish: "metallic", lightsOn: true }
        : { bodyType: "sport", paint: "#c0161f", finish: "metallic", lightsOn: true },
    [current]
  );

  return (
    <>
      <section className="hero">
        <CarStage className="hero__stage" car={model} autoRotate interactive lite />
        <div className="hero__content">
          <p className="eyebrow">3D-конфигуратор</p>
          <h1>
            Соберите автомобиль
            <br />
            <span className="accent">своей мечты</span>
          </h1>
          <p className="hero__lead">
            Выберите модель, цвет, диски и салон — и сразу увидите результат в 3D с точной ценой.
          </p>
          <div className="row">
            <Link className="btn btn--lg" to={`/configure/${current?.slug || "av-sport"}`}>
              Начать конфигурацию
            </Link>
            <Link className="btn btn--lg btn--ghost" to={`/drive/${current?.slug || "av-sport"}`}>
              Тест-драйв
            </Link>
          </div>
          {cars && (
            <div className="hero__switch" role="tablist" aria-label="Модель">
              {cars.map((c, i) => (
                <button
                  key={c.slug}
                  role="tab"
                  aria-selected={i === index}
                  className={`chip ${i === index ? "chip--active" : ""}`}
                  onClick={() => setIndex(i)}
                >
                  {c.name}
                </button>
              ))}
            </div>
          )}
        </div>
        {current && (
          <div className="hero__specs">
            <SpecGrid car={current} compact />
          </div>
        )}
      </section>

      <section className="section container">
        <h2 className="section__title">Возможности</h2>
        <div className="features">
          {FEATURES.map((f) => (
            <article key={f.title} className="feature">
              <span className="feature__icon" aria-hidden="true">
                {f.icon}
              </span>
              <h3>{f.title}</h3>
              <p className="muted">{f.text}</p>
            </article>
          ))}
        </div>
      </section>

      {cars && (
        <section className="section container">
          <div className="section__head">
            <h2 className="section__title">Модельный ряд</h2>
            <Link to="/compare" className="link">
              Сравнить модели →
            </Link>
          </div>
          <div className="cards">
            {cars.map((c) => (
              <Link key={c.slug} to={`/configure/${c.slug}`} className="card card--link">
                <CarSilhouette type={c.body_type} color={c.default_color} />
                <div className="card__body">
                  <p className="eyebrow">{c.body_type_display}</p>
                  <h3>{c.name}</h3>
                  <p className="muted">{c.tagline}</p>
                  <p className="card__price">от {formatPrice(c.base_price)}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
