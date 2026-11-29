// Геометрические параметры кузовов (метры). Ось X — вперёд, Y — вверх, Z — вправо.
export const BODY_SPECS = {
  sport: {
    L: 4.5,
    W: 1.95,
    clearance: 0.14,
    belt: 0.86,
    roof: 1.22,
    hoodDrop: 0.14,
    wheelFront: 1.42,
    wheelRear: -1.3,
    glass: { rearBase: -1.55, rearRoof: -0.55, frontRoof: 0.12, frontBase: 0.98 },
    doors: [[-0.62, 0.66]],
    frontSeats: { x: -0.25 },
    rearSeats: null,
    spoiler: true,
    rails: false,
  },
  suv: {
    L: 5.0,
    W: 2.0,
    clearance: 0.26,
    belt: 1.12,
    roof: 1.78,
    hoodDrop: 0.06,
    wheelFront: 1.52,
    wheelRear: -1.5,
    glass: { rearBase: -2.28, rearRoof: -2.12, frontRoof: 0.52, frontBase: 1.15 },
    doors: [
      [-1.02, -0.06],
      [-0.03, 1.02],
    ],
    frontSeats: { x: 0.1 },
    rearSeats: { x: -0.85, width: 1.4 },
    spoiler: false,
    rails: true,
  },
  sedan: {
    L: 4.88,
    W: 1.93,
    clearance: 0.16,
    belt: 0.92,
    roof: 1.44,
    hoodDrop: 0.1,
    wheelFront: 1.45,
    wheelRear: -1.45,
    glass: { rearBase: -1.78, rearRoof: -0.82, frontRoof: 0.34, frontBase: 1.18 },
    doors: [
      [-0.95, 0.08],
      [0.11, 1.0],
    ],
    frontSeats: { x: 0.0 },
    rearSeats: { x: -0.85, width: 1.3 },
    spoiler: false,
    rails: false,
  },
};

export const ARCH_RADIUS = 0.43;

export function wheelRadius(inches) {
  const rim = (inches * 0.0254) / 2;
  const sidewall = 0.1 - (inches - 19) * 0.006;
  return rim + sidewall;
}

// Высота верхней кромки кузова в точке x (без фаски).
export function topAt(spec, x) {
  const start = spec.wheelFront + 0.1;
  const end = spec.L / 2 - 0.4;
  if (x <= start) return spec.belt;
  const t = Math.min(1, (x - start) / (end - start));
  return spec.belt - spec.hoodDrop * t;
}

export function interiorCamera(bodyType) {
  const s = BODY_SPECS[bodyType] || BODY_SPECS.sport;
  const eyeY = s.belt + (s.roof - s.belt) * 0.7;
  const x = s.frontSeats.x - 0.08;
  return {
    position: [x, eyeY, -0.36],
    target: [x + 0.5, eyeY - 0.08, -0.3],
    fov: 72,
  };
}
