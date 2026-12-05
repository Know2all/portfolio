"use client";
import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
function Monolith({ paused }: { paused: boolean }) {
  const m = useRef<THREE.Group>(null);
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(1.4, 2.6, 1.4)), []);
  useFrame(({ pointer }) => { if (!m.current || paused) return; m.current.rotation.y += (pointer.x * 1.6 - m.current.rotation.y) * 0.05; m.current.rotation.x += (-pointer.y * 0.5 - m.current.rotation.x) * 0.05; });
  return <group ref={m}>
    <mesh><boxGeometry args={[1.4, 2.6, 1.4]} /><meshStandardMaterial color="#11151C" metalness={0.6} roughness={0.35} /></mesh>
    <lineSegments geometry={edges}><lineBasicMaterial color="#C8FF4D" /></lineSegments></group>;
}
function Field({ paused }: { paused: boolean }) {
  const N = 700, pts = useRef<THREE.Points>(null);
  const base = useMemo(() => Float32Array.from({ length: N * 3 }, (_, i) => (i % 3 === 2 ? 0 : (Math.random() - 0.5) * (i % 3 ? 4 : 8))), []);
  const pos = useMemo(() => base.slice(), [base]);
  useFrame(({ pointer, viewport }) => {
    if (paused) return;
    const px = (pointer.x * viewport.width) / 2, py = (pointer.y * viewport.height) / 2;
    for (let i = 0; i < N; i++) { const x = base[i * 3], y = base[i * 3 + 1], dx = x - px, dy = y - py, d = Math.hypot(dx, dy) || 1, f = Math.max(0, 1.2 - d) * 0.9;
      pos[i * 3] += (x + (dx / d) * f - pos[i * 3]) * 0.1; pos[i * 3 + 1] += (y + (dy / d) * f - pos[i * 3 + 1]) * 0.1; }
    if (pts.current) pts.current.geometry.attributes.position.needsUpdate = true;
  });
  return <points ref={pts}><bufferGeometry><bufferAttribute attach="attributes-position" args={[pos, 3]} /></bufferGeometry><pointsMaterial color="#6EA8FF" size={0.035} sizeAttenuation /></points>;
}
export default function LabScene({ mode, paused }: { mode: "cube" | "field"; paused: boolean }) {
  return <Canvas camera={{ position: [0, 0, 5], fov: 45 }} dpr={[1, 1.5]}>
    <ambientLight intensity={0.7} /><directionalLight position={[3, 4, 5]} intensity={2} color="#C8FF4D" />
    {mode === "cube" ? <Monolith paused={paused} /> : <Field paused={paused} />}</Canvas>;
}
