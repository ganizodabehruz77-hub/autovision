// Преобразует данные машины и выбор пользователя в параметры 3D-модели и локальную цену.

export function defaultSelection(car) {
  const pick = (list) => (list.find((x) => x.is_default) || list[0])?.id ?? null;
  return {
    color: pick(car.colors),
    wheel: pick(car.wheels),
    interior: pick(car.interiors),
    options: [],
  };
}

export function resolve(car, sel) {
  const color = car.colors.find((c) => c.id === sel.color) || car.colors[0];
  const wheel = car.wheels.find((w) => w.id === sel.wheel) || car.wheels[0];
  const interior = car.interiors.find((i) => i.id === sel.interior) || car.interiors[0];
  const options = car.options.filter((o) => sel.options.includes(o.id));
  return { color, wheel, interior, options };
}

export function localPrice(car, sel) {
  const { color, wheel, interior, options } = resolve(car, sel);
  return [car.base_price, color?.price, wheel?.price, interior?.price, ...options.map((o) => o.price)]
    .map(Number)
    .reduce((a, b) => a + (b || 0), 0);
}

export function modelProps(car, sel) {
  const { color, wheel, interior } = resolve(car, sel);
  return {
    bodyType: car.body_type,
    paint: color?.hex || "#888",
    finish: color?.finish || "gloss",
    wheelStyle: wheel?.style || "spoke",
    wheelSize: wheel?.size_inch || 19,
    rimColor: wheel?.rim_hex || "#c0c0c0",
    interiorColor: interior?.hex || "#222",
    accentColor: interior?.accent_hex || "#444",
  };
}

// Сериализация выбора в URL, чтобы конфигурацией можно было делиться до сохранения.
export function selectionToQuery(sel) {
  const p = new URLSearchParams();
  if (sel.color) p.set("c", sel.color);
  if (sel.wheel) p.set("w", sel.wheel);
  if (sel.interior) p.set("i", sel.interior);
  if (sel.options.length) p.set("o", sel.options.join("."));
  return p.toString();
}

export function selectionFromQuery(car, search) {
  const p = new URLSearchParams(search);
  const base = defaultSelection(car);
  const num = (k) => (p.get(k) ? Number(p.get(k)) : null);
  const has = (list, id) => id !== null && list.some((x) => x.id === id);
  return {
    color: has(car.colors, num("c")) ? num("c") : base.color,
    wheel: has(car.wheels, num("w")) ? num("w") : base.wheel,
    interior: has(car.interiors, num("i")) ? num("i") : base.interior,
    options: (p.get("o") || "")
      .split(".")
      .map(Number)
      .filter((id) => car.options.some((o) => o.id === id)),
  };
}
