import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import CarStage from "../three/CarStage.jsx";
import { ErrorState, Loader } from "../components/States.jsx";
import { api } from "../lib/api.js";
import { formatDate, formatPrice } from "../lib/format.js";
import { selectionToQuery } from "../lib/selection.js";
import { useFetch } from "../lib/useFetch.js";

const FINISH = { gloss: "глянец", metallic: "металлик", matte: "матовый" };

export default function ConfigCard() {
  const { code } = useParams();
  const [params] = useSearchParams();
  const orderNumber = params.get("order");
  const { data: cfg, error, loading } = useFetch((s) => api.configuration(code, s), [code]);
  const { data: order } = useFetch(
    (s) => (orderNumber ? api.order(orderNumber, s) : Promise.resolve(null)),
    [orderNumber]
  );
  const [copied, setCopied] = useState(false);

  if (loading) return <Loader />;
  if (error) return <ErrorState error={error} />;

  const url = `${window.location.origin}/c/${cfg.code}`;
  const model = {
    bodyType: cfg.car.body_type,
    paint: cfg.color.hex,
    finish: cfg.color.finish,
    wheelStyle: cfg.wheel.style,
    wheelSize: cfg.wheel.size_inch,
    rimColor: cfg.wheel.rim_hex,
    interiorColor: cfg.interior.hex,
    accentColor: cfg.interior.accent_hex,
  };
  const editQuery = selectionToQuery({
    color: cfg.color.id,
    wheel: cfg.wheel.id,
    interior: cfg.interior.id,
    options: cfg.options.map((o) => o.id),
  });
  const validOrder = order && order.configuration === cfg.code;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt("Скопируйте ссылку:", url);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="container page config-card">
      {validOrder && (
        <div className="notice notice--success" role="status">
          <strong>Заказ {order.number} оформлен!</strong>
          <span>
            Статус: {order.status_display}. Менеджер свяжется с вами по телефону {order.phone}.
          </span>
        </div>
      )}

      <header className="page__head">
        <p className="eyebrow">Конфигурация {cfg.code}</p>
        <h1>{cfg.car.name}</h1>
        <p className="muted">Создана {formatDate(cfg.created_at)}</p>
      </header>

      <div className="config-card__grid">
        <div className="config-card__visual">
          <CarStage className="stage stage--card" car={model} autoRotate lite />
        </div>

        <div className="config-card__info">
          <section className="card card--pad">
            <h2 className="h3">Комплектация</h2>
            <dl className="kv">
              <dt>Цвет</dt>
              <dd>
                <span className="dot" style={{ background: cfg.color.hex }} /> {cfg.color.name}, {FINISH[cfg.color.finish]}
              </dd>
              <dt>Диски</dt>
              <dd>
                {cfg.wheel.name} ({cfg.wheel.size_inch}″)
              </dd>
              <dt>Салон</dt>
              <dd>
                {cfg.interior.name} — {cfg.interior.material}
              </dd>
              <dt>Опции</dt>
              <dd>{cfg.options.length ? cfg.options.map((o) => o.name).join(", ") : "без дополнительных опций"}</dd>
            </dl>
          </section>

          <section className="card card--pad">
            <h2 className="h3">Стоимость</h2>
            <ul className="breakdown breakdown--static">
              {cfg.price.lines.map((l, i) => (
                <li key={i}>
                  <span>{l.label}</span>
                  <span>{Number(l.price) ? formatPrice(l.price) : "—"}</span>
                </li>
              ))}
              <li className="breakdown__total">
                <span>Итого</span>
                <span>{formatPrice(cfg.total_price)}</span>
              </li>
            </ul>
          </section>
        </div>

        <aside className="card card--pad config-card__share">
          <h2 className="h3">Поделиться</h2>
          <div className="qr">
            <QRCodeSVG value={url} size={168} bgColor="#ffffff" fgColor="#0b0d12" level="M" includeMargin />
          </div>
          <p className="muted small">Отсканируйте, чтобы открыть конфигурацию на телефоне.</p>
          <div className="copy">
            <input readOnly value={url} aria-label="Ссылка на конфигурацию" onFocus={(e) => e.target.select()} />
            <button className="btn btn--sm" onClick={copy}>
              {copied ? "Скопировано" : "Копировать"}
            </button>
          </div>
          <div className="stack">
            {!validOrder && (
              <Link className="btn btn--block" to={`/order/${cfg.code}`}>
                Оформить заказ
              </Link>
            )}
            <Link className="btn btn--ghost btn--block" to={`/configure/${cfg.car.slug}?${editQuery}`}>
              Изменить конфигурацию
            </Link>
            <button className="btn btn--ghost btn--block" onClick={() => window.print()}>
              Распечатать
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
