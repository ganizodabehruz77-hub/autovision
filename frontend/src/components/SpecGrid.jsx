import { formatNumber } from "../lib/format.js";

export default function SpecGrid({ car, compact }) {
  const items = [
    { v: car.power_hp, u: "л.с.", l: "Мощность" },
    { v: Number(car.acceleration).toFixed(1).replace(".", ","), u: "с", l: "0–100 км/ч" },
    { v: car.top_speed, u: "км/ч", l: "Макс. скорость" },
    { v: formatNumber(car.range_km), u: "км", l: "Запас хода" },
  ];
  return (
    <dl className={`specs ${compact ? "specs--compact" : ""}`}>
      {items.map((it) => (
        <div key={it.l} className="specs__item">
          <dt>{it.l}</dt>
          <dd>
            {it.v} <small>{it.u}</small>
          </dd>
        </div>
      ))}
    </dl>
  );
}
