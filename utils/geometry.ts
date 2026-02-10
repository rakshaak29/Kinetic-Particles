import * as THREE from 'three';
import { ShapeType } from '../types';

const COUNT = 4000;

export const generateGeometry = (type: ShapeType): Float32Array => {
  const positions = new Float32Array(COUNT * 3);

  for (let i = 0; i < COUNT; i++) {
    let x = 0, y = 0, z = 0;
    const i3 = i * 3;
    const ratio = i / COUNT;

    switch (type) {
      case ShapeType.HEART: {
        const t2 = Math.random() * Math.PI * 2;
        // Simpler reliable heart formula
        // x = 16sin^3(t)
        // y = 13cos(t) - 5cos(2t) - 2cos(3t) - cos(4t)
        // z = scaled thickness
        x = 16 * Math.pow(Math.sin(t2), 3);
        y = 13 * Math.cos(t2) - 5 * Math.cos(2 * t2) - 2 * Math.cos(3 * t2) - Math.cos(4 * t2);
        z = (Math.random() - 0.5) * 6; // Thickness
        // Scale down
        x *= 0.1; y *= 0.1; z *= 0.1;
        break;
      }
      
      case ShapeType.SATURN: {
        if (i < COUNT * 0.4) {
          // Planet
          const phi = Math.acos(1 - 2 * (i / (COUNT * 0.4)));
          const theta = Math.sqrt(COUNT * 0.4 * Math.PI) * phi;
          x = Math.cos(theta) * Math.sin(phi);
          y = Math.sin(theta) * Math.sin(phi);
          z = Math.cos(phi);
        } else {
          // Rings
          const angle = Math.random() * Math.PI * 2;
          const dist = 1.4 + Math.random() * 1.0;
          x = Math.cos(angle) * dist;
          z = Math.sin(angle) * dist;
          y = (Math.random() - 0.5) * 0.1;
        }
        break;
      }

      case ShapeType.FLOWER: {
        const spacing = 0.1;
        const angle = i * 137.5 * (Math.PI / 180);
        const r = spacing * Math.sqrt(i);
        x = r * Math.cos(angle);
        z = r * Math.sin(angle);
        y = Math.sin(r) * 0.5 - r * 0.2;
        break;
      }

      case ShapeType.BUDDHA: {
        // Simplified stacked spheres approximation
        const p = Math.random();
        let cy = 0, cr = 1;
        if(p < 0.2) { cy = 1.2; cr = 0.4; } // Head
        else if(p < 0.6) { cy = 0.3; cr = 0.75; } // Chest
        else { cy = -0.5; cr = 1.0; } // Base
        
        const u = Math.random();
        const v = Math.random();
        const theta = 2 * Math.PI * u;
        const phi = Math.acos(2 * v - 1);
        x = cr * Math.sin(phi) * Math.cos(theta);
        y = cr * Math.sin(phi) * Math.sin(theta) * (p > 0.6 ? 0.6 : 1) + cy; // Squash base
        z = cr * Math.cos(phi);
        break;
      }

      case ShapeType.FIREWORKS: {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos((Math.random() * 2) - 1);
        const r = Math.pow(Math.random(), 0.3) * 3;
        x = r * Math.sin(phi) * Math.cos(theta);
        y = r * Math.sin(phi) * Math.sin(theta);
        z = r * Math.cos(phi);
        break;
      }

      case ShapeType.DNA: {
        const turns = 5;
        const angle = (i / COUNT) * Math.PI * 2 * turns;
        const radius = 1;
        const height = 4;
        const yPos = (i / COUNT) * height - height / 2;
        const strand = i % 2 === 0 ? 0 : Math.PI;
        x = Math.cos(angle + strand) * radius + (Math.random()-0.5)*0.2;
        z = Math.sin(angle + strand) * radius + (Math.random()-0.5)*0.2;
        y = yPos + (Math.random()-0.5)*0.2;
        break;
      }

      case ShapeType.SPIRAL: {
        // Galaxy spiral
        const armCount = 3;
        const armIndex = i % armCount;
        const radius = Math.random() * 3;
        const spin = radius * 2;
        const armAngle = (Math.PI * 2 * armIndex) / armCount;
        const angle = spin + armAngle;
        
        x = Math.cos(angle) * radius;
        z = Math.sin(angle) * radius;
        y = (Math.random() - 0.5) * (0.5 / (radius + 0.1)); // Flat center
        // Add scatter based on radius
        x += (Math.random()-0.5) * 0.2;
        z += (Math.random()-0.5) * 0.2;
        break;
      }

      case ShapeType.CUBE: {
        // Surface of a cube
        const face = Math.floor(Math.random() * 6);
        const u = (Math.random() * 2) - 1;
        const v = (Math.random() * 2) - 1;
        const s = 1.5; // size
        switch(face) {
            case 0: x=s; y=u*s; z=v*s; break;
            case 1: x=-s; y=u*s; z=v*s; break;
            case 2: x=u*s; y=s; z=v*s; break;
            case 3: x=u*s; y=-s; z=v*s; break;
            case 4: x=u*s; y=v*s; z=s; break;
            case 5: x=u*s; y=v*s; z=-s; break;
        }
        break;
      }

      case ShapeType.PYRAMID: {
        // Square pyramid
        const h = 2; // height
        const b = 1.5; // base half-width
        // Random point inside or on surface? Let's do surface edges mostly
        // Lerp from base to tip
        const t = Math.sqrt(Math.random()); // Bias towards base for uniform area
        const yLevel = (1-t) * h - h/2;
        const currentBase = t * b;
        const side = Math.floor(Math.random() * 4);
        const u = (Math.random() * 2) - 1; 
        
        if (side === 0) { x = currentBase; z = u * currentBase; }
        else if (side === 1) { x = -currentBase; z = u * currentBase; }
        else if (side === 2) { z = currentBase; x = u * currentBase; }
        else { z = -currentBase; x = u * currentBase; }
        
        y = yLevel;
        break;
      }

      case ShapeType.STAR: {
        // Simple 3D star (spikes)
        const spikes = 12;
        const whichSpike = Math.floor(Math.random() * spikes);
        // Golden ratio distribution for spikes roughly
        // Actually just random directions
        const theta = Math.acos(1 - 2 * (whichSpike / spikes)); 
        const phi = Math.sqrt(spikes * Math.PI) * theta; 
        
        // Direction vector for this spike
        const dx = Math.sin(theta) * Math.cos(phi);
        const dy = Math.sin(theta) * Math.sin(phi);
        const dz = Math.cos(theta);
        
        const dist = Math.pow(Math.random(), 2) * 2.5; // Concentrate at center, trail out
        x = dx * dist;
        y = dy * dist;
        z = dz * dist;
        break;
      }

      case ShapeType.TORUS: {
        const u = Math.random() * Math.PI * 2;
        const v = Math.random() * Math.PI * 2;
        const R = 2; // Major radius
        const r = 0.5; // Minor radius
        x = (R + r * Math.cos(v)) * Math.cos(u);
        z = (R + r * Math.cos(v)) * Math.sin(u);
        y = r * Math.sin(v);
        break;
      }

      case ShapeType.SPHERE:
      default: {
        const phi = Math.acos(1 - 2 * ratio);
        const theta = Math.sqrt(COUNT * Math.PI) * phi;
        x = Math.cos(theta) * Math.sin(phi);
        y = Math.sin(theta) * Math.sin(phi);
        z = Math.cos(phi);
        break;
      }
    }

    positions[i3] = x;
    positions[i3 + 1] = y;
    positions[i3 + 2] = z;
  }

  return positions;
};
