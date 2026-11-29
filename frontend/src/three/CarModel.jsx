import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import Wheel from "./Wheel.jsx";
import { ARCH_RADIUS, BODY_SPECS, topAt, wheelRadius } from "./bodySpecs.js";

const BEVEL = 0.05;
const glassMat = new THREE.MeshPhysicalMaterial({
  color: "#1b2733",
  metalness: 0.4,
  roughness: 0.04,
  envMapIntensity: 2.5,
  transparent: true,
  opacity: 0.78,
  side: THREE.DoubleSide,
  depthWrite: false,
});
const trimMat = new THREE.MeshStandardMaterial({ color: "#0c0c0e", roughness: 0.55, metalness: 0.3 });
const chromeMat = new THREE.MeshStandardMaterial({ color: "#d8dbe0", roughness: 0.15, metalness: 1 });

function bodyShape(s) {
  const { L, clearance: cl, belt, hoodDrop, wheelFront: xf, wheelRear: xr } = s;
  const r = 0.34;
  const R = ARCH_RADIUS;
  const shape = new THREE.Shape();
  shape.moveTo(-L / 2 + 0.05, cl + 0.08);
  shape.lineTo(-L / 2, belt - 0.16);
  shape.quadraticCurveTo(-L / 2, belt, -L / 2 + 0.22, belt);
  shape.lineTo(xf + 0.1, belt);
  shape.lineTo(L / 2 - 0.4, belt - hoodDrop);
  shape.quadraticCurveTo(L / 2, belt - hoodDrop - 0.02, L / 2, belt - hoodDrop - 0.3);
  shape.lineTo(L / 2 - 0.02, cl + 0.1);
  shape.quadraticCurveTo(L / 2 - 0.04, cl, L / 2 - 0.22, cl);
  shape.lineTo(xf + R, cl);
  shape.absarc(xf, r, R, 0, Math.PI, false);
  shape.lineTo(xr + R, cl);
  shape.absarc(xr, r, R, 0, Math.PI, false);
  shape.lineTo(-L / 2 + 0.22, cl);
  shape.quadraticCurveTo(-L / 2 + 0.05, cl, -L / 2 + 0.05, cl + 0.08);
  return shape;
}

function glassShape(s) {
  const { belt, roof, glass: g } = s;
  const shape = new THREE.Shape();
  const base = belt + BEVEL - 0.01;
  shape.moveTo(g.rearBase, base);
  shape.quadraticCurveTo(g.rearRoof - 0.15, roof - 0.02, g.rearRoof, roof);
  shape.lineTo(g.frontRoof, roof);
  shape.quadraticCurveTo(g.frontRoof + 0.12, roof - 0.01, g.frontBase, topAt(s, g.frontBase) + BEVEL - 0.01);
  shape.lineTo(g.rearBase, base);
  return shape;
}

function extrude(shape, width, bevel) {
  const depth = width - 2 * bevel;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 5,
    curveSegments: 32,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

function paintParams(finish) {
  if (finish === "matte") return { metalness: 0.15, roughness: 0.72, clearcoat: 0, clearcoatRoughness: 1 };
  if (finish === "metallic") return { metalness: 0.75, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06 };
  return { metalness: 0.25, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.03 };
}

function Seat({ position, width = 0.5, height, color, accent }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.06, 0]} castShadow>
        <boxGeometry args={[0.5, 0.12, width]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      <mesh position={[-0.24, height / 2, 0]} rotation={[0, 0, 0.18]} castShadow>
        <boxGeometry args={[0.12, height, width * 0.92]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      <mesh position={[-0.215, height * 0.55, 0]} rotation={[0, 0, 0.18]}>
        <boxGeometry args={[0.122, height * 0.12, width * 0.7]} />
        <meshStandardMaterial color={accent} roughness={0.5} />
      </mesh>
    </group>
  );
}

/**
 * Процедурная модель автомобиля.
 * driveRef (необязательно) — { speed, steer } для анимации колёс в тест-драйве.
 */
export default function CarModel({
  bodyType = "sport",
  paint = "#c0161f",
  finish = "gloss",
  wheelStyle = "spoke",
  wheelSize = 19,
  rimColor = "#c8c8c8",
  interiorColor = "#1d1d1f",
  accentColor = "#c0161f",
  doorsOpen = false,
  hoodOpen = false,
  trunkOpen = false,
  lightsOn = false,
  driveRef,
  ...groupProps
}) {
  const s = BODY_SPECS[bodyType] || BODY_SPECS.sport;
  const radius = wheelRadius(wheelSize);

  const bodyGeo = useMemo(() => extrude(bodyShape(s), s.W, 0.06), [s]);
  const glassGeo = useMemo(() => extrude(glassShape(s), s.W * 0.8, 0.04), [s]);

  const paintMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: paint, envMapIntensity: 1.2 }), []);
  const targetColor = useRef(new THREE.Color(paint));
  useEffect(() => {
    targetColor.current.set(paint);
    Object.assign(paintMat, paintParams(finish));
    paintMat.needsUpdate = true;
  }, [paint, finish, paintMat]);

  const headMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e8eef5", emissive: "#cfe6ff" }), []);
  const tailMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#5a0a0a", emissive: "#ff1a1a" }), []);

  // Анимируемые части
  const doorRefs = useRef([]);
  const hoodRef = useRef();
  const trunkRef = useRef();
  const wheelSpin = useRef([]);
  const frontSteer = useRef([]);
  const spinAngle = useRef(0);
  const headLights = useRef([]);

  const g = s.glass;
  const hood = useMemo(() => {
    const x0 = g.frontBase + 0.04;
    const x1 = s.L / 2 - 0.42;
    const y0 = topAt(s, x0) + BEVEL + 0.004;
    const y1 = topAt(s, x1) + BEVEL + 0.004;
    return { x0, len: x1 - x0, y0, tilt: Math.atan2(y1 - y0, x1 - x0) };
  }, [s, g]);
  const trunk = useMemo(() => {
    const x1 = g.rearBase - 0.03;
    const x0 = -s.L / 2 + 0.25;
    return { x1, len: Math.max(0.15, x1 - x0), y: s.belt + BEVEL + 0.004 };
  }, [s, g]);

  const lightTargets = useMemo(
    () => [-1, 1].map((z) => {
      const o = new THREE.Object3D();
      o.position.set(s.L / 2 + 8, 0, z * 1.2);
      return o;
    }),
    [s]
  );

  useFrame((_, dt) => {
    const k = 1 - Math.pow(0.002, dt);
    paintMat.color.lerp(targetColor.current, k);

    const lerpTo = (obj, axis, target) => {
      if (obj) obj.rotation[axis] += (target - obj.rotation[axis]) * Math.min(1, dt * 4);
    };
    doorRefs.current.forEach((d) => d && lerpTo(d, "y", doorsOpen ? d.userData.side * 1.05 : 0));
    lerpTo(hoodRef.current, "z", hood.tilt + (hoodOpen ? 0.95 : 0));
    lerpTo(trunkRef.current, "z", trunkOpen ? -1.1 : 0);

    const intensity = lightsOn ? 3.2 : 0.15;
    headMat.emissiveIntensity += (intensity - headMat.emissiveIntensity) * Math.min(1, dt * 6);
    tailMat.emissiveIntensity = lightsOn ? 2.2 : 0.5;
    headLights.current.forEach((l) => l && (l.intensity = lightsOn ? 60 : 0));

    if (driveRef?.current) {
      const { speed = 0, steer = 0 } = driveRef.current;
      spinAngle.current -= (speed * dt) / radius;
      wheelSpin.current.forEach((w) => w && (w.rotation.z = spinAngle.current));
      frontSteer.current.forEach((w) => w && (w.rotation.y = steer * 0.5));
    }
  });

  const wheelZ = s.W / 2 - 0.16;
  const wheels = [
    [s.wheelFront, 1, true],
    [s.wheelFront, -1, true],
    [s.wheelRear, 1, false],
    [s.wheelRear, -1, false],
  ];

  const seatH = (s.roof - s.belt) * 0.85;
  const seatY = s.belt - 0.02;
  const headY = s.belt - s.hoodDrop - 0.12;
  const doorTop = s.belt - 0.03;
  const doorBottom = s.clearance + 0.12;

  return (
    <group {...groupProps}>
      {/* Кузов */}
      <mesh geometry={bodyGeo} material={paintMat} castShadow receiveShadow />
      <mesh geometry={glassGeo} material={glassMat} />

      {/* Крыша */}
      <mesh position={[(g.rearRoof + g.frontRoof) / 2, s.roof + 0.03, 0]} material={paintMat} castShadow>
        <boxGeometry args={[g.frontRoof - g.rearRoof + 0.1, 0.05, s.W * 0.8 + 0.06]} />
      </mesh>
      {s.rails &&
        [-1, 1].map((z) => (
          <mesh key={z} position={[(g.rearRoof + g.frontRoof) / 2, s.roof + 0.1, z * s.W * 0.36]} material={chromeMat}>
            <boxGeometry args={[g.frontRoof - g.rearRoof, 0.04, 0.05]} />
          </mesh>
        ))}
      {s.spoiler && (
        <group position={[-s.L / 2 + 0.2, s.belt + 0.16, 0]}>
          <mesh material={paintMat} castShadow>
            <boxGeometry args={[0.28, 0.03, s.W * 0.86]} />
          </mesh>
          {[-1, 1].map((z) => (
            <mesh key={z} position={[0.02, -0.07, z * s.W * 0.3]} material={trimMat}>
              <boxGeometry args={[0.1, 0.13, 0.03]} />
            </mesh>
          ))}
        </group>
      )}

      {/* Двери */}
      {[-1, 1].map((side) =>
        s.doors.map(([x0, x1], i) => (
          <group
            key={`${side}-${i}`}
            position={[x1, 0, side * (s.W / 2 + 0.006)]}
            ref={(el) => {
              if (el) {
                el.userData.side = side;
                doorRefs.current[(side + 1) * 2 + i] = el;
              }
            }}
          >
            <mesh position={[-(x1 - x0) / 2, (doorTop + doorBottom) / 2, 0]} material={paintMat} castShadow>
              <boxGeometry args={[x1 - x0 - 0.02, doorTop - doorBottom, 0.03]} />
            </mesh>
            <mesh position={[-(x1 - x0) / 2, (doorTop + doorBottom) / 2, -side * 0.02]}>
              <boxGeometry args={[x1 - x0 - 0.06, doorTop - doorBottom - 0.06, 0.012]} />
              <meshStandardMaterial color={interiorColor} roughness={0.8} />
            </mesh>
            <mesh position={[-(x1 - x0) + 0.25, doorTop - 0.12, side * 0.022]} material={chromeMat}>
              <boxGeometry args={[0.16, 0.03, 0.02]} />
            </mesh>
          </group>
        ))
      )}

      {/* Капот */}
      <group ref={hoodRef} position={[hood.x0, hood.y0, 0]} rotation={[0, 0, hood.tilt]}>
        <mesh position={[hood.len / 2, 0.012, 0]} material={paintMat} castShadow>
          <boxGeometry args={[hood.len, 0.024, s.W * 0.78]} />
        </mesh>
      </group>
      {/* Подкапотное пространство (видно при открытом капоте) */}
      <mesh position={[hood.x0 + hood.len / 2, hood.y0 - s.hoodDrop - 0.08, 0]}>
        <boxGeometry args={[hood.len * 0.8, 0.02, s.W * 0.7]} />
        <meshStandardMaterial color="#26282c" metalness={0.6} roughness={0.5} />
      </mesh>
      <mesh position={[hood.x0 + hood.len * 0.45, hood.y0 - s.hoodDrop - 0.05, 0]} material={chromeMat}>
        <boxGeometry args={[hood.len * 0.4, 0.05, s.W * 0.35]} />
      </mesh>

      {/* Багажник */}
      <group ref={trunkRef} position={[trunk.x1, trunk.y, 0]}>
        <mesh position={[-trunk.len / 2, 0.012, 0]} material={paintMat} castShadow>
          <boxGeometry args={[trunk.len, 0.024, s.W * 0.78]} />
        </mesh>
      </group>

      {/* Фары */}
      {[-1, 1].map((z) => (
        <group key={z} position={[s.L / 2 - 0.02, headY, z * (s.W / 2 - 0.32)]}>
          <mesh material={headMat} rotation={[0, 0, 0]}>
            <boxGeometry args={[0.1, 0.08, 0.38]} />
          </mesh>
          <spotLight
            ref={(el) => (headLights.current[(z + 1) / 2] = el)}
            target={lightTargets[(z + 1) / 2]}
            angle={0.45}
            penumbra={0.6}
            distance={25}
            intensity={0}
            color="#e9f2ff"
          />
          <primitive object={lightTargets[(z + 1) / 2]} />
        </group>
      ))}
      {/* Решётка */}
      <mesh position={[s.L / 2 + 0.035, headY - 0.14, 0]} material={trimMat}>
        <boxGeometry args={[0.04, 0.14, s.W * 0.42]} />
      </mesh>
      {/* Задние фонари */}
      <mesh position={[-s.L / 2 - 0.035, s.belt - 0.12, 0]} material={tailMat}>
        <boxGeometry args={[0.04, 0.06, s.W * 0.82]} />
      </mesh>
      <mesh position={[-s.L / 2 - 0.03, s.clearance + 0.16, 0]} material={trimMat}>
        <boxGeometry args={[0.05, 0.12, s.W * 0.7]} />
      </mesh>

      {/* Салон */}
      {[-1, 1].map((z) => (
        <Seat
          key={z}
          position={[s.frontSeats.x, seatY, z * 0.36]}
          height={seatH}
          color={interiorColor}
          accent={accentColor}
        />
      ))}
      {s.rearSeats && (
        <Seat
          position={[s.rearSeats.x, seatY, 0]}
          width={s.rearSeats.width}
          height={seatH}
          color={interiorColor}
          accent={accentColor}
        />
      )}
      <group position={[g.frontBase - 0.32, s.belt + 0.02, 0]}>
        <mesh>
          <boxGeometry args={[0.35, 0.16, s.W * 0.74]} />
          <meshStandardMaterial color="#141518" roughness={0.6} />
        </mesh>
        <mesh position={[-0.18, 0.02, 0]}>
          <boxGeometry args={[0.01, 0.03, s.W * 0.72]} />
          <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.4} />
        </mesh>
        <mesh position={[-0.12, 0.14, 0]} rotation={[0, 0, 0.3]}>
          <boxGeometry args={[0.02, 0.16, 0.36]} />
          <meshStandardMaterial color="#0a0a0a" emissive="#2b6cb0" emissiveIntensity={0.6} />
        </mesh>
        <group position={[-0.24, 0.16, -0.36]} rotation={[0, Math.PI / 2, 0.35]}>
          <mesh rotation={[0, 0, 0]}>
            <torusGeometry args={[0.15, 0.016, 10, 32]} />
            <meshStandardMaterial color="#1a1a1a" roughness={0.5} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.28, 0.025, 0.015]} />
            <meshStandardMaterial color={accentColor} />
          </mesh>
        </group>
      </group>

      {/* Колёса */}
      {wheels.map(([x, side, front], i) => (
        <group
          key={i}
          position={[x, radius, side * wheelZ]}
          ref={(el) => {
            if (front) frontSteer.current[i] = el;
          }}
        >
          <group ref={(el) => (wheelSpin.current[i] = el)}>
            <Wheel radius={radius} style={wheelStyle} rimColor={rimColor} side={side} sporty={bodyType === "sport"} />
          </group>
        </group>
      ))}
    </group>
  );
}
