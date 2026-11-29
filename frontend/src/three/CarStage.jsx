import { Suspense, useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import CarModel from "./CarModel.jsx";
import SceneEnvironment from "./Environments.jsx";
import { interiorCamera } from "./bodySpecs.js";

const EXTERIOR = { position: [6.2, 2.4, 6.2], target: [0, 0.6, 0], fov: 40 };

// Плавный перелёт камеры между внешним видом и салоном.
function CameraRig({ view, bodyType }) {
  const { camera, controls } = useThree();
  const goal = useRef(null);

  useEffect(() => {
    const preset = view === "interior" ? interiorCamera(bodyType) : EXTERIOR;
    goal.current = {
      position: new THREE.Vector3(...preset.position),
      target: new THREE.Vector3(...preset.target),
      fov: preset.fov,
    };
  }, [view, bodyType]);

  useFrame((_, dt) => {
    if (!goal.current || !controls) return;
    const k = 1 - Math.pow(0.001, dt);
    camera.position.lerp(goal.current.position, k);
    controls.target.lerp(goal.current.target, k);
    camera.fov += (goal.current.fov - camera.fov) * k;
    camera.updateProjectionMatrix();
    controls.update();
    if (camera.position.distanceTo(goal.current.position) < 0.01 && Math.abs(camera.fov - goal.current.fov) < 0.1) {
      camera.fov = goal.current.fov;
      camera.updateProjectionMatrix();
      goal.current = null;
    }
  });
  return null;
}

/**
 * Холст с машиной.
 * mode: "hero" — автовращение без управления; "config" — полное управление.
 */
export default function CarStage({
  car,
  environment = "showroom",
  view = "exterior",
  autoRotate = false,
  interactive = true,
  lite = false,
  className,
  onReady,
}) {
  const interior = view === "interior";
  return (
    <div className={className}>
      <Canvas
        shadows
        dpr={[1, lite ? 1.5 : 2]}
        camera={{ position: EXTERIOR.position, fov: 40, near: 0.05, far: 300 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, preserveDrawingBuffer: true }}
        onCreated={onReady}
      >
        <Suspense fallback={null}>
          <SceneEnvironment id={environment} lite={lite} />
          <CarModel {...car} />
          {environment !== "desert" && (
            <ContactShadows position={[0, 0.015, 0]} opacity={0.7} scale={12} blur={2.2} far={3} resolution={512} />
          )}
        </Suspense>
        <OrbitControls
          makeDefault
          enabled={interactive}
          enablePan={false}
          enableZoom={interactive && !interior}
          autoRotate={autoRotate && !interior}
          autoRotateSpeed={0.8}
          minDistance={interior ? 0.01 : 4}
          maxDistance={interior ? 1 : 13}
          minPolarAngle={interior ? 0.6 : 0.2}
          maxPolarAngle={interior ? 2.2 : Math.PI / 2 - 0.04}
          rotateSpeed={interior ? -0.35 : 0.6}
          target={EXTERIOR.target}
        />
        <CameraRig view={view} bodyType={car.bodyType} />
      </Canvas>
    </div>
  );
}
