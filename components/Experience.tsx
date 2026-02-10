// @ts-nocheck
import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { ShapeType } from '../types';
import { generateGeometry } from '../utils/geometry';

interface ParticlesProps {
  shape: ShapeType;
  color: string;
  expansion: number;
  rotationSpeed: number;
  scatter: number;
}

const Particles: React.FC<ParticlesProps> = ({ shape, color, expansion, rotationSpeed, scatter }) => {
  const pointsRef = useRef<THREE.Points>(null);
  
  // Target positions based on selected shape
  const targetPositions = useMemo(() => generateGeometry(shape), [shape]);
  
  // Current positions buffer (mutable)
  const currentPositions = useMemo(() => new Float32Array(targetPositions.length), [targetPositions]);
  
  // Random offsets for scatter noise (x, y, z directions)
  const randomOffsets = useMemo(() => {
    // 3 offsets per particle for XYZ independence
    const arr = new Float32Array(targetPositions.length); 
    // Wide random distribution for explosion
    for(let i=0; i<arr.length; i++) arr[i] = (Math.random() - 0.5) * 25; 
    return arr;
  }, [targetPositions]);

  // Initial fill
  useMemo(() => {
    for(let i=0; i<targetPositions.length; i++) {
        currentPositions[i] = (Math.random() - 0.5) * 20;
    }
  }, [currentPositions]);

  // Base Color
  const baseColor = useMemo(() => new THREE.Color(color), [color]);

  useFrame((state, delta) => {
    if (!pointsRef.current) return;

    const positions = pointsRef.current.geometry.attributes.position.array as Float32Array;
    const time = state.clock.getElapsedTime();
    
    const isScattered = scatter > 0.5;
    
    // Physics Simulation Loop
    for (let i = 0; i < positions.length; i++) {
      let tx = targetPositions[i] * expansion;
      
      if (isScattered) {
          // EXPLOSION LOGIC
          // Multiply randomness by scatter value
          // Add sine wave for "floating debris" feel
          const debrisDrift = randomOffsets[i] * scatter; 
          tx += debrisDrift * (1 + Math.sin(time * 2 + i * 0.1) * 0.1);
      } else {
          // FORMING LOGIC
          // Pure shape target
      }

      // Dynamic Speed: Explode fast, Form smoothly
      const speed = 4.0;
      const lerpFactor = (isScattered ? speed * 1.5 : speed) * delta;
      
      positions[i] += (tx - positions[i]) * lerpFactor;
    }
    
    pointsRef.current.geometry.attributes.position.needsUpdate = true;

    // Global Rotation
    const spin = isScattered ? 0.05 : 0.4;
    pointsRef.current.rotation.y += rotationSpeed * delta * spin;
    
    // Dynamic Color & Scale
    const material = pointsRef.current.material as THREE.PointsMaterial;
    
    if (isScattered) {
        // High energy state: More transparent, bigger particles, but KEEP COLOR
        // Removed the white flash to look more natural
        material.color.lerp(baseColor, 0.1); 
        material.opacity = 0.5; 
        material.size = 0.1;
    } else {
        // Solid state: Opaque
        material.color.lerp(baseColor, 0.1);
        material.opacity = 1.0;
        material.size = 0.07;
    }
    
    // Breathing effect
    const breathe = 1 + Math.sin(time * 1.5) * 0.03;
    pointsRef.current.scale.set(breathe, breathe, breathe);
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={currentPositions.length / 3}
          array={currentPositions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.07}
        color={color}
        sizeAttenuation={true}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        transparent
        opacity={1.0}
      />
    </points>
  );
};

export const Experience: React.FC<ParticlesProps> = (props) => {
  return (
    <div className="absolute inset-0 z-0 bg-black">
      <Canvas camera={{ position: [0, 0, 7], fov: 60 }}>
        <color attach="background" args={['#020202']} />
        <OrbitControls makeDefault enableZoom={true} enablePan={false} />
        <ambientLight intensity={0.6} />
        <Particles {...props} />
        <Stars radius={100} depth={50} count={6000} factor={4} saturation={0} fade speed={1} />
      </Canvas>
    </div>
  );
};
