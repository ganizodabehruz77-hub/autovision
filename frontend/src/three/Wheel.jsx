import { useMemo } from "react";
import * as THREE from "three";

const tireMat = new THREE.MeshStandardMaterial({ color: "#121212", roughness: 0.9 });
const brakeMat = new THREE.MeshStandardMaterial({ color: "#555a60", metalness: 0.8, roughness: 0.35 });

function Spokes({ style, rimR, mat }) {
  const items = useMemo(() => {
    const list = [];
    if (style === "spoke") {
      for (let i = 0; i < 5; i++) list.push({ a: (i / 5) * Math.PI * 2, w: 0.075, len: rimR * 0.92, tilt: 0 });
    } else if (style === "turbine") {
      for (let i = 0; i < 14; i++) list.push({ a: (i / 14) * Math.PI * 2, w: 0.032, len: rimR * 0.9, tilt: 0.35 });
    } else {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        list.push({ a, w: 0.026, len: rimR * 0.94, tilt: 0 });
        list.push({ a: a + 0.12, w: 0.026, len: rimR * 0.94, tilt: 0 });
      }
    }
    return list;
  }, [style, rimR]);

  return items.map((s, i) => (
    <group key={i} rotation={[0, 0, s.a]}>
      <mesh position={[s.len / 2 + 0.03, 0, 0]} rotation={[s.tilt, 0, 0]} material={mat} castShadow>
        <boxGeometry args={[s.len, s.w, 0.03]} />
      </mesh>
    </group>
  ));
}

/** Колесо: шина, диск выбранного стиля, тормозной механизм. side = 1 (правое) или -1 (левое). */
export default function Wheel({ radius, style, rimColor, side, sporty }) {
  const rimR = radius * 0.68;
  const rimMat = useMemo(
    () => new THREE.MeshPhysicalMaterial({ metalness: 0.9, roughness: 0.22, clearcoat: 0.6 }),
    []
  );
  rimMat.color.set(rimColor);

  return (
    <group scale={[1, 1, side]}>
      {/* Шина */}
      <mesh rotation={[Math.PI / 2, 0, 0]} material={tireMat} castShadow>
        <cylinderGeometry args={[radius, radius, 0.25, 40]} />
      </mesh>
      <mesh position={[0, 0, 0.0]} material={tireMat}>
        <torusGeometry args={[radius - 0.035, 0.09, 12, 40]} />
      </mesh>
      {/* Тормозной диск и суппорт */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.06]} material={brakeMat}>
        <cylinderGeometry args={[rimR * 0.8, rimR * 0.8, 0.03, 32]} />
      </mesh>
      <mesh position={[rimR * 0.45, rimR * 0.45, 0.09]}>
        <boxGeometry args={[0.12, 0.2, 0.05]} />
        <meshStandardMaterial color={sporty ? "#d01e1e" : "#2a2d31"} roughness={0.4} />
      </mesh>
      {/* Обод */}
      <mesh position={[0, 0, 0.115]} material={rimMat}>
        <torusGeometry args={[rimR, 0.025, 10, 40]} />
      </mesh>
      <group position={[0, 0, 0.12]}>
        <Spokes style={style} rimR={rimR} mat={rimMat} />
        <mesh rotation={[Math.PI / 2, 0, 0]} material={rimMat}>
          <cylinderGeometry args={[0.07, 0.07, 0.04, 20]} />
        </mesh>
      </group>
    </group>
  );
}
