import { createNoise2D, createNoise3D } from 'simplex-noise';

// Seeded RNG
function alea(seed) {
  let s = parseInt(seed, 10) || 0;
  return function() {
    s = s * 16807 % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export class Noise {
  constructor(seed = 'voxel_web') {
    this.random = alea(seed);
    this.noise2D = createNoise2D(this.random);
    this.noise3D = createNoise3D(this.random);
  }

  // Returns 0 to 1
  get(x, z, scale = 100) {
    return (this.noise2D(x / scale, z / scale) + 1) / 2;
  }
}

export const globalNoise = new Noise(Math.random().toString());
