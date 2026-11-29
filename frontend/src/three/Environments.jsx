import { useMemo } from "react";
import { Environment, Lightformer, MeshReflectorMaterial, Sky, Stars } from "@react-three/drei";
import * as THREE from "three";

export const ENVIRONMENTS = [
  { id: "showroom", label: "Шоурум" },
  { id: "city", label: "Ночной город" },
  { id: "desert", label: "Пустыня" },
];

function ReflectiveFloor({ color, mirror = 0.6, roughness = 0.8, size = 60, lite }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[size, size]} />
      {lite ? (
        <meshStandardMaterial color={color} roughness={roughness} metalness={0.3} />
      ) : (
        <MeshReflectorMaterial
          color={color}
          blur={[300, 80]}
          resolution={512}
          mixBlur={1}
          mixStrength={mirror * 30}
          roughness={roughness}
          depthScale={1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          metalness={0.6}
          mirror={mirror}
        />
      )}
    </mesh>
  );
}

function Showroom({ lite }) {
  return (
    <>
      <color attach="background" args={["#17191f"]} />
      <fog attach="fog" args={["#17191f", 14, 32]} />
      <ambientLight intensity={0.35} />
      <spotLight position={[0, 9, 0]} angle={0.7} penumbra={0.8} intensity={140} castShadow shadow-mapSize={[1024, 1024]} />
      <spotLight position={[6, 5, 5]} angle={0.5} penumbra={1} intensity={60} color="#ffe9d6" />
      <spotLight position={[-6, 5, -5]} angle={0.5} penumbra={1} intensity={50} color="#d6e6ff" />
      <ReflectiveFloor color="#202228" mirror={0.5} roughness={0.7} lite={lite} />
      {/* Подиум */}
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[4.2, 64]} />
        <meshStandardMaterial color="#2a2d34" metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.15, 4.25, 96]} />
        <meshBasicMaterial color="#ff5a36" toneMapped={false} />
      </mesh>
      {/* Световые панели на стенах */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 12, 3, 0]} rotation={[0, -s * Math.PI / 2, 0]}>
          <planeGeometry args={[14, 0.15]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} />
        </mesh>
      ))}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={3} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[10, 3, 1]} />
        <Lightformer form="rect" intensity={1.5} position={[-6, 2, 0]} rotation-y={Math.PI / 2} scale={[12, 1, 1]} />
        <Lightformer form="rect" intensity={1.5} position={[6, 2, 0]} rotation-y={-Math.PI / 2} scale={[12, 1, 1]} />
        <Lightformer form="ring" color="#ff5a36" intensity={1.2} position={[0, 3, -8]} scale={3} />
      </Environment>
    </>
  );
}

function windowTexture() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, 64, 128);
  for (let y = 4; y < 128; y += 8) {
    for (let x = 4; x < 64; x += 8) {
      if (Math.random() < 0.38) {
        ctx.fillStyle = Math.random() < 0.8 ? "#ffd59a" : "#9fd3ff";
        ctx.fillRect(x, y, 4, 4);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

function City({ lite }) {
  const buildings = useMemo(() => {
    const list = [];
    const rand = mulberry(7);
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * Math.PI * 2 + rand() * 0.05;
      const r = 20 + rand() * 14;
      const h = 6 + rand() * 22;
      list.push({ pos: [Math.cos(a) * r, h / 2, Math.sin(a) * r], size: [3 + rand() * 4, h, 3 + rand() * 4], rot: -a });
    }
    return list;
  }, []);
  const tex = useMemo(windowTexture, []);
  const mat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#0b0e16", emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 1.4, roughness: 0.8 }),
    [tex]
  );

  return (
    <>
      <color attach="background" args={["#05070d"]} />
      <fog attach="fog" args={["#05070d", 16, 48]} />
      <Stars radius={80} depth={30} count={1500} factor={3} fade />
      <ambientLight intensity={0.12} color="#8aa4ff" />
      <directionalLight position={[-6, 10, 4]} intensity={0.4} color="#9db4ff" castShadow />
      {[
        [-7, -5, "#ffa54a"],
        [7, 5, "#ffa54a"],
        [7, -5, "#ff4fd8"],
        [-7, 5, "#38d6ff"],
      ].map(([x, z, c], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 2.4, 0]}>
            <cylinderGeometry args={[0.05, 0.07, 4.8, 8]} />
            <meshStandardMaterial color="#20242c" />
          </mesh>
          <mesh position={[0, 4.85, 0]}>
            <sphereGeometry args={[0.18, 16, 16]} />
            <meshBasicMaterial color={c} toneMapped={false} />
          </mesh>
          <pointLight position={[0, 4.6, 0]} intensity={35} distance={14} color={c} />
        </group>
      ))}
      <ReflectiveFloor color="#0b0d12" mirror={0.85} roughness={0.35} size={120} lite={lite} />
      {/* Разметка */}
      {Array.from({ length: 12 }).map((_, i) => (
        <mesh key={i} position={[-15 + i * 2.8, 0.01, 2.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.4, 0.12]} />
          <meshBasicMaterial color="#d8d8d8" />
        </mesh>
      ))}
      {buildings.map((b, i) => (
        <mesh key={i} position={b.pos} rotation={[0, b.rot, 0]} material={mat}>
          <boxGeometry args={b.size} />
        </mesh>
      ))}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={["#05070d"]} />
        <Lightformer form="rect" color="#ff4fd8" intensity={2} position={[-5, 2, -5]} scale={[6, 1, 1]} />
        <Lightformer form="rect" color="#38d6ff" intensity={2} position={[5, 2, 5]} scale={[6, 1, 1]} />
        <Lightformer form="rect" color="#ffa54a" intensity={1.5} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[8, 2, 1]} />
      </Environment>
    </>
  );
}

function Desert() {
  const dunes = useMemo(() => {
    const rand = mulberry(3);
    return Array.from({ length: 24 }).map(() => {
      const a = rand() * Math.PI * 2;
      const r = 18 + rand() * 30;
      const s = 6 + rand() * 10;
      return { pos: [Math.cos(a) * r, -s * 0.78, Math.sin(a) * r], scale: [s * 1.6, s, s] };
    });
  }, []);
  return (
    <>
      <color attach="background" args={["#f0b77a"]} />
      <fog attach="fog" args={["#f2c08a", 20, 70]} />
      <Sky sunPosition={[60, 12, -30]} turbidity={9} rayleigh={2.5} mieCoefficient={0.01} mieDirectionalG={0.9} distance={450} />
      <ambientLight intensity={0.55} color="#ffe2bf" />
      <directionalLight
        position={[12, 9, -6]}
        intensity={3.2}
        color="#ffd2a1"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#d9a86c" roughness={1} />
      </mesh>
      {dunes.map((d, i) => (
        <mesh key={i} position={d.pos} scale={d.scale} receiveShadow>
          <sphereGeometry args={[1, 32, 16]} />
          <meshStandardMaterial color="#d29f62" roughness={1} />
        </mesh>
      ))}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={["#f0c08a"]} />
        <Lightformer form="rect" color="#fff1dc" intensity={4} position={[10, 6, -5]} scale={[6, 6, 1]} />
        <Lightformer form="rect" color="#c98b4f" intensity={1} position={[0, -2, 0]} rotation-x={-Math.PI / 2} scale={[20, 20, 1]} />
      </Environment>
    </>
  );
}

function mulberry(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export default function SceneEnvironment({ id = "showroom", lite = false }) {
  if (id === "city") return <City lite={lite} />;
  if (id === "desert") return <Desert />;
  return <Showroom lite={lite} />;
}
