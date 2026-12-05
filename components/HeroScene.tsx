"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Float, OrbitControls } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";

function SignalObject() {
  const group = useRef<THREE.Group>(null);
  const edges = useMemo(
    () => new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.65, 1)),
    [],
  );

  useFrame(({ pointer }, delta) => {
    if (!group.current) return;
    group.current.rotation.y += delta * 0.12;
    group.current.rotation.x +=
      (pointer.y * 0.18 - group.current.rotation.x) * 0.035;
  });

  return (
    <Float speed={1.2} rotationIntensity={0.2} floatIntensity={0.35}>
      <group ref={group}>
        <mesh>
          <icosahedronGeometry args={[1.65, 1]} />
          <meshPhysicalMaterial
            color="#11151C"
            metalness={0.65}
            roughness={0.18}
            transmission={0.12}
          />
        </mesh>
        <lineSegments geometry={edges}>
          <lineBasicMaterial color="#C8FF4D" transparent opacity={0.9} />
        </lineSegments>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.35, 0.012, 8, 160]} />
          <meshBasicMaterial color="#6EA8FF" />
        </mesh>
        <mesh rotation={[0.8, 0.2, 0.5]}>
          <torusGeometry args={[2.7, 0.008, 8, 160]} />
          <meshBasicMaterial color="#2A3340" />
        </mesh>
      </group>
    </Float>
  );
}

export default function HeroScene() {
  return (
    <Canvas
      camera={{ position: [0, 0, 6.8], fov: 42 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, powerPreference: "high-performance" }}
    >
      <ambientLight intensity={0.7} />
      <pointLight position={[3, 3, 4]} intensity={35} color="#6EA8FF" />
      <pointLight position={[-3, -2, 2]} intensity={25} color="#C8FF4D" />
      <SignalObject />
      <OrbitControls
        enablePan={false}
        enableZoom={false}
        autoRotate={false}
        minPolarAngle={0.75}
        maxPolarAngle={2.35}
      />
    </Canvas>
  );
}
