"use client";
import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { CATEGORIES } from "@/lib/data";

function Nodes({ active, onPick, still }: { active: string; onPick: (t: string, c: string) => void; still: boolean }) {
  const group = useRef<THREE.Group>(null);
  const nodes = useMemo(() => CATEGORIES.flatMap((c, ci) => c.techs.map((t, ti) => {
    const a = (ti / c.techs.length) * Math.PI * 2 + ci * 0.7, r = 1.6 + ci * 0.85;
    return { t, c: c.name, p: [Math.cos(a) * r, (ci - 1.5) * 0.45 + Math.sin(a * 2) * 0.2, Math.sin(a) * r] as [number, number, number] };
  })), []);
  useFrame((_, d) => { if (group.current && !still) group.current.rotation.y += d * 0.08; });
  return (
    <group ref={group}>
      <mesh><sphereGeometry args={[0.35, 32, 32]} /><meshStandardMaterial color="#C8FF4D" emissive="#C8FF4D" emissiveIntensity={0.6} /></mesh>
      {nodes.map((n) => { const on = n.t === active; return (
        <group key={n.t} position={n.p}>
          <mesh scale={on ? 1.6 : 1}><sphereGeometry args={[0.1, 16, 16]} /><meshStandardMaterial color={on ? "#C8FF4D" : "#A8B1BF"} emissive={on ? "#C8FF4D" : "#2A3340"} emissiveIntensity={on ? 1 : 0.4} /></mesh>
          <Html center distanceFactor={9} zIndexRange={[10, 0]}>
            <button type="button" onClick={() => onPick(n.t, n.c)} aria-pressed={on}
              className={`translate-y-5 whitespace-nowrap rounded-sm border px-2 py-1 text-[11px] font-medium transition-colors ${on ? "border-primary bg-primary-container text-on-primary-container" : "border-line bg-surface-low/80 text-ink hover:border-primary"}`}>{n.t}</button>
          </Html>
        </group>); })}
    </group>
  );
}
export default function ConstellationScene(props: { active: string; onPick: (t: string, c: string) => void }) {
  const still = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (
    <Canvas camera={{ position: [0, 3.2, 8], fov: 45 }} dpr={[1, 1.5]} gl={{ antialias: true, powerPreference: "high-performance" }}>
      <ambientLight intensity={0.6} /><pointLight position={[0, 0, 0]} intensity={30} color="#6EA8FF" />
      <Nodes {...props} still={still} />
      <OrbitControls enableZoom={false} enablePan={false} minPolarAngle={0.9} maxPolarAngle={2.2} />
    </Canvas>
  );
}
