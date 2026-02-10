export enum ShapeType {
  SPHERE = 'Sphere',
  HEART = 'Heart',
  SATURN = 'Saturn',
  FLOWER = 'Flower',
  BUDDHA = 'Buddha',
  FIREWORKS = 'Fireworks',
  DNA = 'DNA',
  SPIRAL = 'Spiral',
  CUBE = 'Cube',
  PYRAMID = 'Pyramid',
  STAR = 'Star',
  TORUS = 'Torus'
}

export interface ParticleState {
  shape: ShapeType;
  color: string;
  expansion: number;
  rotationSpeed: number;
  scatter: number;
}

export interface ControlState extends ParticleState {
  isConnected: boolean;
  isStreaming: boolean;
}

export interface GeometryData {
  positions: Float32Array;
  colors?: Float32Array;
}
