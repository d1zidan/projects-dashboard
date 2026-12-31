import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'

export default function Orb() {
  const size = 2.5

  return (
    <Canvas>
      <perspectiveCamera position={[4, 4, 4]} makeDefault />
      <ambientLight intensity={0.5} />
      <pointLight position={[5, 5, 5]} intensity={0.5} />
      <pointLight position={[-5, -5, 5]} intensity={0.5} color="#4a6cff" />
      <mesh>
        <sphereGeometry args={[size, 64, 64]} />
        <meshStandardMaterial color="#2563eb" emissive="#4a6cff" emissiveIntensity={0.4} />
      </mesh>
      {Array.from({ length: 12 }).map((_, i) => (
        <mesh key={i}>
          <icosahedronGeometry args={[0.6, 0]} />
          <meshStandardMaterial color="#a78bfa" transparent opacity={0.6} />
        </mesh>
      ))}
      <OrbitControls />
    </Canvas>
  )
}