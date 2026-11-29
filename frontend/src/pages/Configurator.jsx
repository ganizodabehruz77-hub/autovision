import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import CarStage from "../three/CarStage.jsx";
import { ENVIRONMENTS } from "../three/Environments.jsx";
import { ErrorState, Loader } from "../components/States.jsx";
import { api } from "../lib/api.js";
import { EngineSound } from "../lib/engineSound.js";
import { formatPrice } from "../lib/format.js";
import {
  localPrice,
  modelProps,
  resolve,
  selectionFromQuery,
  selectionToQuery,
} from "../lib/selection.js";
import { useFetch } from "../lib/useFetch.js";

const TABS = [
  { id: "color", label: "Цвет" },
  { id: "wheel", label: "Диски" },
  { id: "interior", label: "Салон" },
  { id: "options", label: "Опции" },
];

const FINISH = { gloss: "Глянец", metallic: "Металлик", matte: "Матовый" };
const STYLE = { spoke: "Спицы", turbine: "Турбина", multi: "Многоспицевые" };

function PriceTag({ value }) {
  return Number(value) > 0 ? <span className="tag">+{formatPrice(value)}</span> : <span className="tag tag--free">Включено</span>;
}

export default function Configurator() {
  const { slug } = useParams();
  const { data: cars } = useFetch((s) => api.cars(s), []);
  const { data: car, error, loading } = useFetch((s) => api.car(slug, s), [slug]);
  if (loading) return <Loader label="Загружаем автомобиль…" />;
  if (error) return <ErrorState error={error} />;
  return <ConfiguratorView key={car.slug} car={car} cars={cars || []} />;
}

function ConfiguratorView({ car, cars }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [sel, setSel] = useState(() => selectionFromQuery(car, location.search));
  const [tab, setTab] = useState("color");
  const [env, setEnv] = useState("showroom");
  const [view, setView] = useState("exterior");
  const [parts, setParts] = useState({ doorsOpen: false, hoodOpen: false, trunkOpen: false, lightsOn: false });
  const [engineOn, setEngineOn] = useState(false);
  const [server, setServer] = useState({ status: "idle", total: null });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const engine = useRef(null);

  const total = useMemo(() => localPrice(car, sel), [car, sel]);
  const resolved = useMemo(() => resolve(car, sel), [car, sel]);
  const model = useMemo(() => ({ ...modelProps(car, sel), ...parts }), [car, sel, parts]);

  // Ссылка на текущую конфигурацию всегда в адресной строке
  useEffect(() => {
    navigate({ search: selectionToQuery(sel) }, { replace: true });
  }, [sel, navigate]);

  // Сверка цены с сервером (с задержкой, отменяя устаревшие запросы)
  useEffect(() => {
    const ctrl = new AbortController();
    setServer((s) => ({ ...s, status: "checking" }));
    const timer = setTimeout(() => {
      api
        .price({ car: car.slug, ...sel }, ctrl.signal)
        .then((r) => setServer({ status: "ok", total: Number(r.total) }))
        .catch((e) => e.name !== "AbortError" && setServer({ status: "error", total: null }));
    }, 350);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [car.slug, sel]);

  useEffect(() => () => engine.current?.stop(), []);

  const toggleEngine = () => {
    if (engineOn) {
      engine.current?.stop();
      setEngineOn(false);
      setParts((p) => ({ ...p, lightsOn: false }));
    } else {
      engine.current = new EngineSound(car.body_type);
      engine.current.start();
      setEngineOn(true);
      setParts((p) => ({ ...p, lightsOn: true }));
    }
  };

  const toggleOption = (id) =>
    setSel((s) => ({ ...s, options: s.options.includes(id) ? s.options.filter((x) => x !== id) : [...s.options, id] }));

  const save = async (then) => {
    setSaving(true);
    setSaveError(null);
    try {
      const cfg = await api.saveConfiguration({ car: car.slug, ...sel });
      navigate(then === "order" ? `/order/${cfg.code}` : `/c/${cfg.code}`);
    } catch (e) {
      setSaveError(e.message || "Не удалось сохранить конфигурацию");
      setSaving(false);
    }
  };

  const mismatch = server.status === "ok" && Math.abs(server.total - total) > 0.5;
  const optionGroups = car.options.reduce((acc, o) => {
    (acc[o.category_display] ||= []).push(o);
    return acc;
  }, {});

  return (
    <div className="configurator">
      <section className="configurator__stage">
        <CarStage className="stage" car={model} environment={env} view={view} />

        <div className="stage__top">
          <label className="select select--glass">
            <span className="visually-hidden">Модель</span>
            <select value={car.slug} onChange={(e) => navigate(`/configure/${e.target.value}`)}>
              {(cars.length ? cars : [car]).map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <div className="segmented" role="group" aria-label="Окружение">
            {ENVIRONMENTS.map((e) => (
              <button key={e.id} className={env === e.id ? "is-active" : ""} onClick={() => setEnv(e.id)}>
                {e.label}
              </button>
            ))}
          </div>
        </div>

        <div className="stage__tools" role="toolbar" aria-label="Управление автомобилем">
          <ToolButton active={view === "interior"} onClick={() => setView((v) => (v === "interior" ? "exterior" : "interior"))} icon="◉" label={view === "interior" ? "Снаружи" : "Салон"} />
          <ToolButton active={parts.doorsOpen} onClick={() => setParts((p) => ({ ...p, doorsOpen: !p.doorsOpen }))} icon="⇋" label="Двери" />
          <ToolButton active={parts.hoodOpen} onClick={() => setParts((p) => ({ ...p, hoodOpen: !p.hoodOpen }))} icon="⌃" label="Капот" />
          <ToolButton active={parts.trunkOpen} onClick={() => setParts((p) => ({ ...p, trunkOpen: !p.trunkOpen }))} icon="⌄" label="Багажник" />
          <ToolButton active={parts.lightsOn} onClick={() => setParts((p) => ({ ...p, lightsOn: !p.lightsOn }))} icon="☀" label="Фары" />
          <ToolButton active={engineOn} onClick={toggleEngine} icon="⏻" label={engineOn ? "Заглушить" : "Запуск"} accent />
          {engineOn && <ToolButton onClick={() => engine.current?.rev()} icon="↯" label="Газ" />}
        </div>
        <p className="stage__hint">Вращайте мышью или пальцем · колесо — масштаб</p>
      </section>

      <aside className="configurator__panel">
        <header className="panel__head">
          <p className="eyebrow">{car.body_type_display}</p>
          <h1>{car.name}</h1>
          <p className="muted">{car.tagline}</p>
        </header>

        <div className="tabs" role="tablist">
          {TABS.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} className={`tabs__tab ${tab === t.id ? "is-active" : ""}`} onClick={() => setTab(t.id)}>
              {t.label}
              {t.id === "options" && sel.options.length > 0 && <span className="badge">{sel.options.length}</span>}
            </button>
          ))}
        </div>

        <div className="panel__body">
          {tab === "color" && (
            <div className="choice-block">
              <p className="choice-block__title">
                {resolved.color.name} <span className="muted">· {FINISH[resolved.color.finish]}</span>
              </p>
              <div className="swatches">
                {car.colors.map((c) => (
                  <button
                    key={c.id}
                    className={`swatch swatch--${c.finish} ${sel.color === c.id ? "is-active" : ""}`}
                    style={{ "--c": c.hex }}
                    onClick={() => setSel((s) => ({ ...s, color: c.id }))}
                    aria-label={`${c.name}, ${FINISH[c.finish]}`}
                    title={c.name}
                  />
                ))}
              </div>
              <ul className="choice-list">
                {car.colors.map((c) => (
                  <li key={c.id}>
                    <button className={`choice ${sel.color === c.id ? "is-active" : ""}`} onClick={() => setSel((s) => ({ ...s, color: c.id }))}>
                      <span className="dot" style={{ background: c.hex }} />
                      <span className="choice__name">
                        {c.name}
                        <small>{FINISH[c.finish]}</small>
                      </span>
                      <PriceTag value={c.price} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {tab === "wheel" && (
            <ul className="choice-list">
              {car.wheels.map((w) => (
                <li key={w.id}>
                  <button className={`choice ${sel.wheel === w.id ? "is-active" : ""}`} onClick={() => setSel((s) => ({ ...s, wheel: w.id }))}>
                    <span className="wheel-icon" style={{ "--c": w.rim_hex }}>
                      {w.size_inch}″
                    </span>
                    <span className="choice__name">
                      {w.name}
                      <small>
                        {STYLE[w.style]} · {w.size_inch} дюймов
                      </small>
                    </span>
                    <PriceTag value={w.price} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {tab === "interior" && (
            <>
              <ul className="choice-list">
                {car.interiors.map((i) => (
                  <li key={i.id}>
                    <button className={`choice ${sel.interior === i.id ? "is-active" : ""}`} onClick={() => setSel((s) => ({ ...s, interior: i.id }))}>
                      <span className="dot dot--split" style={{ "--a": i.hex, "--b": i.accent_hex }} />
                      <span className="choice__name">
                        {i.name}
                        <small>{i.material}</small>
                      </span>
                      <PriceTag value={i.price} />
                    </button>
                  </li>
                ))}
              </ul>
              {view !== "interior" && (
                <button className="btn btn--ghost btn--block" onClick={() => setView("interior")}>
                  Посмотреть салон изнутри
                </button>
              )}
            </>
          )}

          {tab === "options" &&
            Object.entries(optionGroups).map(([group, opts]) => (
              <div key={group} className="choice-block">
                <p className="choice-block__title">{group}</p>
                <ul className="choice-list">
                  {opts.map((o) => {
                    const on = sel.options.includes(o.id);
                    return (
                      <li key={o.id}>
                        <label className={`choice choice--check ${on ? "is-active" : ""}`}>
                          <input type="checkbox" checked={on} onChange={() => toggleOption(o.id)} />
                          <span className="check" aria-hidden="true" />
                          <span className="choice__name">
                            {o.name}
                            <small>{o.description}</small>
                          </span>
                          <PriceTag value={o.price} />
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
        </div>

        <footer className="panel__foot">
          <button className="summary-toggle" onClick={() => setSummaryOpen((v) => !v)} aria-expanded={summaryOpen}>
            <span className="summary-toggle__label">
              Итого
              <span className={`verify verify--${mismatch ? "error" : server.status}`}>
                {server.status === "checking" && "сверяем…"}
                {server.status === "ok" && !mismatch && "✓ подтверждено сервером"}
                {mismatch && "цена обновлена"}
                {server.status === "error" && "сервер недоступен"}
              </span>
            </span>
            <span className="summary-toggle__price">{formatPrice(mismatch ? server.total : total)}</span>
          </button>
          {summaryOpen && (
            <ul className="breakdown">
              <li>
                <span>Базовая цена</span>
                <span>{formatPrice(car.base_price)}</span>
              </li>
              {[resolved.color, resolved.wheel, resolved.interior].map((x) => (
                <li key={x.name}>
                  <span>{x.name}</span>
                  <span>{Number(x.price) ? formatPrice(x.price) : "—"}</span>
                </li>
              ))}
              {resolved.options.map((o) => (
                <li key={o.id}>
                  <span>{o.name}</span>
                  <span>{formatPrice(o.price)}</span>
                </li>
              ))}
            </ul>
          )}
          {saveError && <p className="form-error">{saveError}</p>}
          <div className="row row--stretch">
            <button className="btn btn--ghost" disabled={saving} onClick={() => save("card")}>
              Сохранить
            </button>
            <button className="btn" disabled={saving} onClick={() => save("order")}>
              {saving ? "Сохраняем…" : "Заказать"}
            </button>
          </div>
          <Link className="link link--small" to={`/drive/${car.slug}?${selectionToQuery(sel)}`}>
            Прокатиться на этой конфигурации →
          </Link>
        </footer>
      </aside>
    </div>
  );
}

function ToolButton({ active, onClick, icon, label, accent }) {
  return (
    <button className={`tool ${active ? "is-active" : ""} ${accent ? "tool--accent" : ""}`} onClick={onClick} aria-pressed={!!active}>
      <span className="tool__icon" aria-hidden="true">
        {icon}
      </span>
      <span className="tool__label">{label}</span>
    </button>
  );
}
