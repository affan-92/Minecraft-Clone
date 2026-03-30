import { Chunk } from './Chunk.js';
import { blocks } from './blocks.js';
import { globalNoise } from '../utils/Noise.js';
import { MeshBuilder } from '../rendering/MeshBuilder.js';

export class WorldManager {
  constructor(scene) {
    this.scene = scene;
    this.chunks = new Map();
    this.renderDistance = 4; // chunks

    this.chunkUpdateQueue = [];
  }

  // Get chunk by its grid coordinate
  getChunk(cx, cz) {
    return this.chunks.get(`${cx},${cz}`);
  }

  // Get the block at absolute world coords
  getBlock(x, y, z) {
    const cx = Math.floor(x / Chunk.WIDTH);
    const cz = Math.floor(z / Chunk.DEPTH);
    
    const chunk = this.getChunk(cx, cz);
    if (!chunk) return 0; // Empty/Unloaded

    // Local coordinates within the chunk
    const lx = Math.floor(x - cx * Chunk.WIDTH);
    const lz = Math.floor(z - cz * Chunk.DEPTH);
    const ly = Math.floor(y);

    return chunk.getBlock(lx, ly, lz);
  }

  setBlock(x, y, z, id) {
    const cx = Math.floor(x / Chunk.WIDTH);
    const cz = Math.floor(z / Chunk.DEPTH);
    
    const chunk = this.getChunk(cx, cz);
    if (!chunk) return;

    const lx = Math.floor(x - cx * Chunk.WIDTH);
    const lz = Math.floor(z - cz * Chunk.DEPTH);
    const ly = Math.floor(y);

    chunk.setBlock(lx, ly, lz, id);

    // Queue mesh rebuild for this chunk
    this.chunkUpdateQueue.push(chunk);

    // If block is on the edge, we also need to rebuild neighbor chunks
    if (lx === 0) this.queueChunkRebuild(cx - 1, cz);
    if (lx === Chunk.WIDTH - 1) this.queueChunkRebuild(cx + 1, cz);
    if (lz === 0) this.queueChunkRebuild(cx, cz - 1);
    if (lz === Chunk.DEPTH - 1) this.queueChunkRebuild(cx, cz + 1);
  }

  queueChunkRebuild(cx, cz) {
    const chunk = this.getChunk(cx, cz);
    if (chunk) {
      chunk.isDirty = true;
      this.chunkUpdateQueue.push(chunk);
    }
  }

  generateChunk(cx, cz) {
    const chunk = new Chunk(cx, cz);
    
    // Procedural terrain generation
    for (let x = 0; x < Chunk.WIDTH; x++) {
      for (let z = 0; z < Chunk.DEPTH; z++) {
        // Absolute world coordinates
        const ax = cx * Chunk.WIDTH + x;
        const az = cz * Chunk.DEPTH + z;

        // Base terrain noise (0 to 1)
        const n1 = globalNoise.get(ax, az, 60);
        const n2 = globalNoise.get(ax, az, 20) * 0.5; // Detail
        
        let height = Math.floor((n1 + n2) * 30) + 40; // Base height 40 + terrain

        // Clamp height just in case
        if (height >= Chunk.HEIGHT) height = Chunk.HEIGHT - 1;

        for (let y = 0; y < height; y++) {
          if (y === height - 1) {
            // Check for beaches/sand later, default is grass
            chunk.setBlock(x, y, z, blocks.grass.id);
          } else if (y > height - 4) {
            chunk.setBlock(x, y, z, blocks.dirts.id);
          } else {
            chunk.setBlock(x, y, z, blocks.stone.id);
          }
        }
      }
    }
    
    this.chunks.set(`${cx},${cz}`, chunk);
    chunk.isDirty = true;
    this.chunkUpdateQueue.push(chunk);

    return chunk;
  }

  update(playerPos) {
    // 1. Calculate player's current chunk
    const pcx = Math.floor(playerPos.x / Chunk.WIDTH);
    const pcz = Math.floor(playerPos.z / Chunk.DEPTH);

    // 2. Load nearby chunks
    for (let x = -this.renderDistance; x <= this.renderDistance; x++) {
      for (let z = -this.renderDistance; z <= this.renderDistance; z++) {
        // Circular render distance check
        if (x * x + z * z > this.renderDistance * this.renderDistance) continue;

        const cx = pcx + x;
        const cz = pcz + z;
        const key = `${cx},${cz}`;

        if (!this.chunks.has(key)) {
          this.generateChunk(cx, cz);
        }
      }
    }

    // Unload distant chunks (not implemented for MVP simplicity, would splice map)
    
    // 3. Process Chunk Update Queue (Time-sliced for performance)
    // Only process a max of 2 chunks per frame to prevent stutter
    const MAX_CHUNKS_PER_FRAME = 2;
    let processed = 0;

    // We deduplicate the queue simply by tracking a locally scoped set
    const queueSet = new Set();

    while (this.chunkUpdateQueue.length > 0 && processed < MAX_CHUNKS_PER_FRAME) {
      const chunk = this.chunkUpdateQueue.shift();
      const key = `${chunk.x},${chunk.z}`;

      if (queueSet.has(key)) continue;

      if (chunk.isDirty) {
        // Rebuild mesh
        const newMesh = MeshBuilder.buildChunkMesh(chunk);
        
        // Remove old mesh from scene if exists
        if (chunk.mesh) {
          this.scene.remove(chunk.mesh);
          chunk.mesh.geometry.dispose();
          chunk.mesh.material.dispose();
        }

        chunk.mesh = newMesh;
        this.scene.add(chunk.mesh);
        chunk.isDirty = false;
        
        queueSet.add(key);
        processed++;
      }
    }
  }
}
