import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import DriveScene from "../three/DriveScene.jsx";
import { ErrorState, Loader } from "../components/States.jsx";
import { api } from "../lib/api.js";
import { EngineSound } from "../lib/engineSound.js";
import { modelProps, selectionFromQuery } from "../lib/selection.js";
import { useFetch } from "../lib/useFetch.js";

const KEYS = {
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  Space: "brake",
};

const fmtTime = (ms) => {
  if (ms == null) return "—";
  const s = ms / 1000;
  return `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, "0")}`;
};

export default function TestDrive() {
  const { slug = "av-sport" } = useParams();
  const { data: cars } = useFetch((s) => api.cars(s), []);
  const { data: car, error, loading } = useFetch((s) => api.car(slug, s), [slug]);
  if (loading) return <Loader label="Готовим трассу…" />;
  if (error) return <ErrorState error={error} />;
  return <Drive key={car.slug} car={car} cars={cars || []} />;
}

function Drive({ car, cars }) {
  const navigate = useNavigate();
  const location = useLocation();
  const carProps = useMemo(() => modelProps(car, selectionFromQuery(car, location.search)), [car, location.search]);
  const maxSpeed = (car.top_speed / 3.6) * 0.38;

  const input = useRef({ up: false, down: false, left: false, right: false, brake: false });
  const telemetry = useRef({ speed: 0, off: false });
  const engine = useRef(null);
  const lapStart = useRef(0);
  const [started, setStarted] = useState(false);
  const [hud, setHud] = useState({ speed: 0, off: false, time: 0 });
  const [laps, setLaps] = useState([]);

  const best = laps.length ? Math.min(...laps) : null;

  // Клавиатура
  useEffect(() => {
    const handle = (down) => (e) => {
      const k = KEYS[e.code];
      if (!k) return;
      e.preventDefault();
      input.current[k] = down;
    };
    const onDown = handle(true);
    const onUp = handle(false);
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, []);

  // HUD обновляется 10 раз в секунду, а не каждый кадр
  useEffect(() => {
    if (!started) return;
    const id = setInterval(() => {
      const t = telemetry.current;
      const kmh = Math.round((Math.abs(t.speed) / maxSpeed) * car.top_speed);
      setHud({ speed: kmh, off: t.off, time: performance.now() - lapStart.current });
      engine.current?.setLoad(Math.min(1, Math.abs(t.speed) / maxSpeed));
    }, 100);
    return () => clearInterval(id);
  }, [started, maxSpeed, car.top_speed]);

  useEffect(() => () => engine.current?.stop(), []);

  const start = () => {
    engine.current = new EngineSound(car.body_type);
    engine.current.start();
    lapStart.current = performance.now();
    input.current.enabled = true;
    setStarted(true);
  };

  const onLap = useCallback(() => {
    const now = performance.now();
    const time = now - lapStart.current;
    lapStart.current = now;
    setLaps((l) => [...l, time]);
  }, []);

  const touch = (k) => ({
    onPointerDown: (e) => {
      e.preventDefault();
      input.current[k] = true;
    },
    onPointerUp: () => (input.current[k] = false),
    onPointerLeave: () => (input.current[k] = false),
    onPointerCancel: () => (input.current[k] = false),
    onContextMenu: (e) => e.preventDefault(),
  });

  return (
    <div className="drive">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ fov: 55, near: 0.1, far: 500, position: [40, 4, -12] }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <Suspense fallback={null}>
          <DriveScene carProps={carProps} input={input} telemetry={telemetry} maxSpeed={maxSpeed} onLap={onLap} />
        </Suspense>
      </Canvas>

      <div className="hud">
        <div className="hud__speed">
          <span className="hud__value">{hud.speed}</span>
          <span className="hud__unit">км/ч</span>
        </div>
        <div className="hud__laps">
          <div>
            <span className="hud__label">Круг</span>
            <b>{laps.length + 1}</b>
          </div>
          <div>
            <span className="hud__label">Время</span>
            <b>{started ? fmtTime(hud.time) : "—"}</b>
          </div>
          <div>
            <span className="hud__label">Лучший</span>
            <b>{fmtTime(best)}</b>
          </div>
        </div>
        {hud.off && <div className="hud__warn">Вне трассы — скорость ограничена</div>}
      </div>

      <div className="drive__top">
        <label className="select select--glass">
          <span className="visually-hidden">Автомобиль</span>
          <select value={car.slug} onChange={(e) => navigate(`/drive/${e.target.value}`)}>
            {(cars.length ? cars : [car]).map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <Link className="btn btn--sm btn--glass" to={`/configure/${car.slug}${location.search}`}>
          В конфигуратор
        </Link>
      </div>

      <div className="touch" aria-hidden="true">
        <div className="touch__group">
          <button {...touch("left")}>◀</button>
          <button {...touch("right")}>▶</button>
        </div>
        <div className="touch__group">
          <button {...touch("down")}>▼</button>
          <button className="touch__gas" {...touch("up")}>
            ▲
          </button>
        </div>
      </div>

      {!started && (
        <div className="drive__overlay">
          <div className="card card--pad drive__intro">
            <p className="eyebrow">Тест-драйв</p>
            <h1>{car.name}</h1>
            <p className="muted">Проедьте круг по трассе. Время круга засчитывается при пересечении линии старта.</p>
            <ul className="keys">
              <li>
                <kbd>↑</kbd>/<kbd>W</kbd> газ
              </li>
              <li>
                <kbd>↓</kbd>/<kbd>S</kbd> тормоз, задний ход
              </li>
              <li>
                <kbd>←</kbd>
                <kbd>→</kbd>/<kbd>A</kbd>
                <kbd>D</kbd> руль
              </li>
              <li>
                <kbd>Пробел</kbd> ручник
              </li>
            </ul>
            <button className="btn btn--lg btn--block" onClick={start}>
              Завести двигатель и поехать
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
