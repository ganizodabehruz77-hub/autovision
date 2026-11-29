import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Sky } from "@react-three/drei";
import * as THREE from "three";
import CarModel from "./CarModel.jsx";

export const TRACK = { a: 42, b: 26, width: 10 };

function roadGeometry(a, b, width, segments = 256) {
  const pos = [];
  const idx = [];
  const uv = [];
  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * Math.PI * 2;
    const x = a * Math.cos(t);
    const z = b * Math.sin(t);
    const tx = -a * Math.sin(t);
    const tz = b * Math.cos(t);
    const len = Math.hypot(tx, tz);
    const nx = tz / len;
    const nz = -tx / len;
    pos.push(x - (nx * width) / 2, 0, z - (nz * width) / 2, x + (nx * width) / 2, 0, z + (nz * width) / 2);
    uv.push(0, i / 8, 1, i / 8);
    if (i < segments) {
      const k = i * 2;
      idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function roadTexture() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#3a3d42";
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = "#e9e9e9";
  ctx.fillRect(30, 0, 4, 32);
  ctx.fillStyle = "#d63a2a";
  ctx.fillRect(0, 0, 3, 32);
  ctx.fillRect(61, 0, 3, 32);
  ctx.fillStyle = "#f2f2f2";
  ctx.fillRect(0, 32, 3, 32);
  ctx.fillRect(61, 32, 3, 32);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function offTrack(x, z) {
  const { a, b, width } = TRACK;
  const d = Math.hypot(x / a, z / b);
  return Math.abs(d - 1) * Math.min(a, b) * 1.1 > width / 2;
}

function Track() {
  const geo = useMemo(() => roadGeometry(TRACK.a, TRACK.b, TRACK.width), []);
  const tex = useMemo(roadTexture, []);
  const cones = useMemo(() => {
    const list = [];
    for (let i = 0; i < 40; i++) {
      const t = (i / 40) * Math.PI * 2;
      const inner = i % 2 === 0;
      const k = inner ? 1 - (TRACK.width / 2 + 0.8) / TRACK.b : 1 + (TRACK.width / 2 + 0.8) / TRACK.b;
      list.push([TRACK.a * Math.cos(t) * (inner ? 1 - (TRACK.width / 2 + 0.8) / TRACK.a : 1 + (TRACK.width / 2 + 0.8) / TRACK.a), TRACK.b * Math.sin(t) * k]);
    }
    return list;
  }, []);
  const trees = useMemo(() => {
    const list = [];
    for (let i = 0; i < 70; i++) {
      const t = Math.random() * Math.PI * 2;
      const r = 1.35 + Math.random() * 0.8;
      list.push({ p: [TRACK.a * r * Math.cos(t), 0, TRACK.b * r * Math.sin(t)], s: 0.8 + Math.random() * 0.9 });
    }
    for (let i = 0; i < 16; i++) {
      const t = Math.random() * Math.PI * 2;
      const r = Math.random() * 0.45;
      list.push({ p: [TRACK.a * r * Math.cos(t), 0, TRACK.b * r * Math.sin(t)], s: 0.7 + Math.random() * 0.6 });
    }
    return list;
  }, []);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial color="#5d8a3a" roughness={1} />
      </mesh>
      <mesh geometry={geo} position={[0, 0.01, 0]} receiveShadow>
        <meshStandardMaterial map={tex} roughness={0.85} />
      </mesh>
      {/* Линия старта */}
      <mesh position={[TRACK.a, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[TRACK.width, 1.2]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      {Array.from({ length: 10 }).map((_, i) => (
        <mesh key={i} position={[TRACK.a - TRACK.width / 2 + 0.5 + i, 0.025, (i % 2) * 0.6 - 0.3]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1, 0.6]} />
          <meshStandardMaterial color="#111" />
        </mesh>
      ))}
      {/* Арка старта */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[TRACK.a + s * (TRACK.width / 2 + 0.6), 2.5, 0]} castShadow>
          <boxGeometry args={[0.4, 5, 0.4]} />
          <meshStandardMaterial color="#20232a" />
        </mesh>
      ))}
      <mesh position={[TRACK.a, 5.2, 0]} castShadow>
        <boxGeometry args={[TRACK.width + 2, 0.8, 0.4]} />
        <meshStandardMaterial color="#ff5a36" emissive="#ff5a36" emissiveIntensity={0.3} />
      </mesh>
      {cones.map(([x, z], i) => (
        <mesh key={i} position={[x, 0.35, z]} castShadow>
          <coneGeometry args={[0.25, 0.7, 12]} />
          <meshStandardMaterial color="#ff7a1a" />
        </mesh>
      ))}
      {trees.map((t, i) => (
        <group key={i} position={t.p} scale={t.s}>
          <mesh position={[0, 0.8, 0]} castShadow>
            <cylinderGeometry args={[0.15, 0.2, 1.6, 6]} />
            <meshStandardMaterial color="#6b4a2b" />
          </mesh>
          <mesh position={[0, 2.4, 0]} castShadow>
            <coneGeometry args={[1.1, 2.6, 8]} />
            <meshStandardMaterial color="#2f6b2f" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Простая аркадная физика: газ/тормоз, руль, сцепление с дорогой, замедление вне трассы.
 * input.current — { up, down, left, right, brake }, telemetry.current заполняется для HUD.
 */
function Driver({ carProps, input, telemetry, maxSpeed, onLap }) {
  const carRef = useRef();
  const drive = useRef({ speed: 0, steer: 0 });
  const state = useRef({ x: TRACK.a, z: -3, heading: -Math.PI / 2, angle: 0, prevT: null, laps: 0 });
  const { camera } = useThree();
  const camPos = useRef(new THREE.Vector3(TRACK.a, 4, -12));

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const st = state.current;
    const d = drive.current;
    const inp = input.current.enabled ? input.current : {};
    const off = offTrack(st.x, st.z);

    // Продольная динамика
    const accel = maxSpeed * 0.45;
    if (inp.up) d.speed += accel * dt;
    else if (inp.down) d.speed -= (d.speed > 0 ? accel * 1.6 : accel * 0.6) * dt;
    else d.speed -= Math.sign(d.speed) * Math.min(Math.abs(d.speed), 4 * dt);
    if (inp.brake) d.speed -= Math.sign(d.speed) * Math.min(Math.abs(d.speed), accel * 2.5 * dt);
    const limit = off ? maxSpeed * 0.35 : maxSpeed;
    if (d.speed > limit) d.speed -= Math.min(d.speed - limit, accel * 2 * dt);
    d.speed = Math.max(-maxSpeed * 0.3, d.speed);

    // Руль
    const target = (inp.left ? 1 : 0) - (inp.right ? 1 : 0);
    d.steer += (target - d.steer) * Math.min(1, dt * 6);
    const speedFactor = Math.min(1, Math.abs(d.speed) / 6);
    st.heading += d.steer * 1.6 * speedFactor * dt * Math.sign(d.speed || 1) * (1 - Math.min(0.5, Math.abs(d.speed) / maxSpeed / 2));

    st.x += Math.cos(st.heading) * d.speed * dt;
    st.z += -Math.sin(st.heading) * d.speed * dt;

    // Граница мира
    const lim = 110;
    st.x = THREE.MathUtils.clamp(st.x, -lim, lim);
    st.z = THREE.MathUtils.clamp(st.z, -lim, lim);

    // Подсчёт кругов по развёрнутому углу вокруг центра
    const t = Math.atan2(st.z / TRACK.b, st.x / TRACK.a);
    if (st.prevT !== null) {
      let delta = t - st.prevT;
      if (delta > Math.PI) delta -= Math.PI * 2;
      if (delta < -Math.PI) delta += Math.PI * 2;
      st.angle += delta;
      if (st.angle >= Math.PI * 2 * (st.laps + 1)) {
        st.laps += 1;
        onLap(st.laps);
      }
    }
    st.prevT = t;

    const car = carRef.current;
    car.position.set(st.x, 0, st.z);
    car.rotation.y = st.heading;

    // Камера сзади
    const fx = Math.cos(st.heading);
    const fz = -Math.sin(st.heading);
    const desired = new THREE.Vector3(st.x - fx * 8, 3.4, st.z - fz * 8);
    camPos.current.lerp(desired, 1 - Math.pow(0.02, dt));
    camera.position.copy(camPos.current);
    camera.lookAt(st.x + fx * 2, 1, st.z + fz * 2);

    telemetry.current.speed = d.speed;
    telemetry.current.off = off;
  });

  return (
    <group ref={carRef}>
      <CarModel {...carProps} driveRef={drive} lightsOn />
    </group>
  );
}

export default function DriveScene(props) {
  return (
    <>
      <Sky sunPosition={[80, 40, 30]} turbidity={4} rayleigh={1} />
      <fog attach="fog" args={["#cfe3f2", 60, 180]} />
      <ambientLight intensity={0.6} />
      <hemisphereLight args={["#dff0ff", "#4a6b2a", 0.6]} />
      <directionalLight
        position={[40, 50, 20]}
        intensity={2.4}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-70}
        shadow-camera-right={70}
        shadow-camera-top={70}
        shadow-camera-bottom={-70}
      />
      <Track />
      <Driver {...props} />
    </>
  );
}
