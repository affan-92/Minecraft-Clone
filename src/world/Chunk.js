export class Chunk {
  static WIDTH = 16;
  static HEIGHT = 128; // Reduced height for web constraints
  static DEPTH = 16;
  static SIZE = Chunk.WIDTH * Chunk.HEIGHT * Chunk.DEPTH;

  constructor(x, z) {
    this.x = x;
    this.z = z;
    this.data = new Uint8Array(Chunk.SIZE);
    this.isDirty = false; // Flag to rebuild mesh
    this.mesh = null; // Reference to Three.js Mesh
  }

  // Flattened 3D index
  static getIndex(x, y, z) {
    return y * (Chunk.WIDTH * Chunk.DEPTH) + z * Chunk.WIDTH + x;
  }

  // Bounds check
  static inBounds(x, y, z) {
    return (
      x >= 0 && x < Chunk.WIDTH &&
      y >= 0 && y < Chunk.HEIGHT &&
      z >= 0 && z < Chunk.DEPTH
    );
  }

  // Get a block from the chunk
  getBlock(x, y, z) {
    if (!Chunk.inBounds(x, y, z)) return 0; // Empty / Out of bounds
    return this.data[Chunk.getIndex(x, y, z)];
  }

  // Set a block in the chunk
  setBlock(x, y, z, id) {
    if (!Chunk.inBounds(x, y, z)) return;
    this.data[Chunk.getIndex(x, y, z)] = id;
    this.isDirty = true;
  }
}
