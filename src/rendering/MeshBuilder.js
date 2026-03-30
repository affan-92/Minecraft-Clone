import * as THREE from 'three';
import { Chunk } from '../world/Chunk.js';
import { blocks, blockColors } from '../world/blocks.js';

export class MeshBuilder {
  // 6 faces of a cube: X+, X-, Y+, Y-, Z+, Z-
  static F = [
    { dir: [ 1,  0,  0], corners: [ [1,0,1], [1,0,0], [1,1,0], [1,1,1] ] }, // right
    { dir: [-1,  0,  0], corners: [ [0,0,0], [0,0,1], [0,1,1], [0,1,0] ] }, // left
    { dir: [ 0,  1,  0], corners: [ [0,1,1], [1,1,1], [1,1,0], [0,1,0] ] }, // top
    { dir: [ 0, -1,  0], corners: [ [0,0,0], [1,0,0], [1,0,1], [0,0,1] ] }, // bottom
    { dir: [ 0,  0,  1], corners: [ [0,0,1], [1,0,1], [1,1,1], [0,1,1] ] }, // front
    { dir: [ 0,  0, -1], corners: [ [1,0,0], [0,0,0], [0,1,0], [1,1,0] ] }  // back
  ];

  static buildChunkMesh(chunk) {
    const positions = [];
    const normals = [];
    const colors = [];
    const indices = [];

    // Temporary flat color shading (Fake Lighting)
    // Darken some faces based on direction to create depth
    const faceLightLevels = [
      0.8, // right
      0.8, // left
      1.0, // top
      0.5, // bottom
      0.7, // front
      0.7  // back
    ];

    let vertexCount = 0;

    for (let y = 0; y < Chunk.HEIGHT; y++) {
      for (let z = 0; z < Chunk.DEPTH; z++) {
        for (let x = 0; x < Chunk.WIDTH; x++) {
          
          const blockId = chunk.getBlock(x, y, z);
          if (blockId === blocks.empty.id) continue;

          // Get base color for the block
          const baseColor = blockColors[blockId] || [255, 255, 255];

          for (let f = 0; f < 6; f++) {
            const face = MeshBuilder.F[f];
            const nx = x + face.dir[0];
            const ny = y + face.dir[1];
            const nz = z + face.dir[2];

            // Naive Face Culling: Check if neighbour is solid
            // For blocks at chunk boundaries, we assume air for now (will fix later with WorldManager)
            const neighbourId = chunk.getBlock(nx, ny, nz);
            
            if (neighbourId === blocks.empty.id) {
              // Draw face
              const lightLevel = faceLightLevels[f];
              const r = (baseColor[0] * lightLevel) / 255;
              const g = (baseColor[1] * lightLevel) / 255;
              const b = (baseColor[2] * lightLevel) / 255;

              for (let i = 0; i < 4; i++) {
                const corner = face.corners[i];
                positions.push(
                  x + corner[0],
                  y + corner[1],
                  z + corner[2]
                );
                normals.push(face.dir[0], face.dir[1], face.dir[2]);
                colors.push(r, g, b);
              }

              // Indices for two triangles
              indices.push(
                vertexCount + 0, vertexCount + 1, vertexCount + 2,
                vertexCount + 2, vertexCount + 3, vertexCount + 0
              );
              
              vertexCount += 4;
            }
          }
        }
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);

    // Create a material that uses vertex colors rather than textures for now mapping
    // We achieve a cool flat-shaded look initially for performance and simplicity
    const material = new THREE.MeshLambertMaterial({ 
      vertexColors: true,
      // wireframe: true // Uncomment to debug face culling visually
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(chunk.x * Chunk.WIDTH, 0, chunk.z * Chunk.DEPTH);
    // mesh.castShadow = true;
    // mesh.receiveShadow = true;

    return mesh;
  }
}
