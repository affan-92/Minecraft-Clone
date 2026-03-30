import * as THREE from 'three';
import { Renderer } from './rendering/Renderer.js';
import { WorldManager } from './world/WorldManager.js';
import { Player } from './player/Player.js';
import { Chunk } from './world/Chunk.js';

let renderer;
let worldManager;
let player;
let lastTime = performance.now();
const statsEl = document.getElementById('fps-counter');

function init() {
  // Initialize Renderer
  renderer = new Renderer('game-container');

  // Initialize World
  worldManager = new WorldManager(renderer.scene);
  
  // Initialize Player
  player = new Player(renderer.camera, document.body, worldManager);

  // Set initial player position above terrain
  player.position.set(Chunk.WIDTH / 2, 80, Chunk.DEPTH / 2);

  // Start the Game Loop
  requestAnimationFrame(gameLoop);
  
  // UI overlays
  const instructions = document.getElementById('instructions');
  const crosshair = document.getElementById('crosshair');

  instructions.addEventListener('click', () => {
    player.controls.lock();
    instructions.style.display = 'none';
    crosshair.style.display = 'block';
  });

  player.controls.addEventListener('unlock', () => {
    instructions.style.display = 'flex';
    crosshair.style.display = 'none';
  });
}

function gameLoop() {
  requestAnimationFrame(gameLoop);
  
  const currentTime = performance.now();
  const deltaTime = (currentTime - lastTime) / 1000;
  lastTime = currentTime;

  // 1. Logic Updates
  if (player.controls.isLocked) {
    // player.update handles input processing, physics, collisions
    player.update(deltaTime);
  }
  
  // Update chunks around player position and handle mesh building
  worldManager.update(player.position);
  
  // 2. Rendering
  renderer.render();
  
  // 3. Stats monitoring
  if (statsEl) {
    statsEl.innerText = Math.round(1 / deltaTime);
  }
}

window.addEventListener('DOMContentLoaded', init);
