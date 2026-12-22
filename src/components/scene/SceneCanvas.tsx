'use client';

import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { useState } from 'react';
import { NoToneMapping } from 'three';
import { Constellation, type ConstellationProps } from './Constellation';

interface SceneCanvasProps extends ConstellationProps {
  readonly running: boolean;
}

/** Point d'entrée WebGL : chargé à la demande, jamais côté serveur. */
export default function SceneCanvas({ running, ...constellation }: SceneCanvasProps) {
  const [maxDpr, setMaxDpr] = useState(1.75);
  // Pendant le test, la scène n'est qu'un arrière-plan doux : une résolution de 1 suffit.
  const dpr = constellation.stage === 'exam' ? 1 : maxDpr;

  return (
    <Canvas
      dpr={[1, dpr]}
      frameloop={running ? 'always' : 'never'}
      camera={{ position: [0, 0, 16], fov: 26, near: 1, far: 40 }}
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
        // Les courbes filmiques désaturent le cobalt vers le violet : on garde la couleur exacte.
        toneMapping: NoToneMapping,
      }}
    >
      <PerformanceMonitor onDecline={() => setMaxDpr(1)} flipflops={2} onFallback={() => setMaxDpr(1)} />
      <ambientLight intensity={0.5} color="#cfe8ff" />
      <directionalLight position={[-4, 7, 6]} intensity={2.6} color="#eef3ff" />
      <directionalLight position={[6, -3, 4]} intensity={0.7} color="#38bdf8" />
      {/* Studio lumineux procédural : aucun fichier HDR à télécharger. */}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#8ec5ff']} />
        <Lightformer form="rect" color="#e6f4ff" intensity={3} position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[12, 6, 1]} />
        <Lightformer form="rect" color="#d9eeff" intensity={2} position={[-6, 1, 3]} rotation-y={Math.PI / 2.4} scale={[3, 8, 1]} />
        <Lightformer form="rect" color="#0052ff" intensity={3.2} position={[7, 0, 1]} rotation-y={-Math.PI / 2} scale={[1.4, 9, 1]} />
        <Lightformer form="rect" color="#38bdf8" intensity={2.6} position={[2, -6, 2]} rotation-x={-Math.PI / 2} scale={[9, 1.4, 1]} />
        <Lightformer form="ring" color="#0b4dff" intensity={2} position={[-3, 2, -7]} scale={4} />
      </Environment>
      <Constellation {...constellation} />
    </Canvas>
  );
}
