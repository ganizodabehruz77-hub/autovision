// Лёгкая SVG-иллюстрация для карточек — без WebGL, чтобы каталог грузился мгновенно.
const PATHS = {
  sport:
    "M8 62 L14 50 Q22 44 40 42 L70 30 Q92 22 120 24 L150 30 Q172 36 186 46 L192 54 L192 62 Z",
  suv: "M8 62 L8 40 Q10 30 22 28 L42 12 Q50 8 64 8 L140 8 Q150 8 156 16 L170 30 Q188 32 192 42 L192 62 Z",
  sedan: "M8 62 L10 48 Q16 40 36 38 L62 22 Q74 16 96 16 L128 18 Q144 20 160 34 L182 40 Q192 44 192 54 L192 62 Z",
};

const WINDOWS = {
  sport: "M74 32 Q94 25 118 27 L142 34 L76 38 Z",
  suv: "M46 26 L58 14 L96 14 L96 28 Z M102 14 L136 14 Q144 14 150 22 L156 28 L102 28 Z",
  sedan: "M64 34 L76 24 Q86 20 98 20 L98 34 Z M104 20 L126 21 Q138 23 148 34 L104 34 Z",
};

export default function CarSilhouette({ type = "sport", color = "#c0161f" }) {
  return (
    <svg viewBox="0 0 200 80" className="silhouette" aria-hidden="true">
      <ellipse cx="100" cy="72" rx="92" ry="5" fill="rgba(0,0,0,.35)" />
      <path d={PATHS[type] || PATHS.sport} fill={color} stroke="rgba(255,255,255,.18)" strokeWidth="1" />
      <path d={WINDOWS[type] || WINDOWS.sport} fill="rgba(10,16,24,.75)" />
      {[46, 154].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="62" r="13" fill="#111" />
          <circle cx={cx} cy="62" r="7.5" fill="#9aa0a6" />
          <circle cx={cx} cy="62" r="2" fill="#333" />
        </g>
      ))}
    </svg>
  );
}
