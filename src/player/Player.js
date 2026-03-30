import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { Controls } from './Controls.js';
import { blocks } from '../world/blocks.js';

export class Player {
  constructor(camera, documentElement, worldManager) {
    this.camera = camera;
    this.worldManager = worldManager;
    
    // Player State
    this.position = this.camera.position; // sync position
    this.velocity = new THREE.Vector3();
    this.onGround = false;
    this.radius = 0.3; // player width
    this.height = 1.8; // player height

    // Controllers
    this.input = new Controls();
    this.controls = new PointerLockControls(this.camera, documentElement);
    this.activeBlockId = blocks.grass.id;

    // UI Click Event
    documentElement.addEventListener('click', () => {
      if (!this.controls.isLocked) {
        this.controls.lock();
      }
    });

    this.setupInteraction();
  }

  setupInteraction() {
    const raycaster = new THREE.Raycaster();
    const center = new THREE.Vector2(0, 0);

    // Click event for block breaking and placing
    document.addEventListener('mousedown', (event) => {
      if (!this.controls.isLocked) return;

      raycaster.setFromCamera(center, this.camera);
      // We raycast into scene children
      const intersects = raycaster.intersectObjects(this.worldManager.scene.children);

      if (intersects.length > 0) {
        const intersection = intersects[0];
        // Only interact within a certain reach
        if (intersection.distance > 5) return;

        // Voxel coordinates need to be derived from the face normal
        // The intersection point might be exactly on a boundary, so we push it inside or outside
        // depending on whether we break or place
        
        let targetPt;

        if (event.button === 0) {
          // Left click: Break Block
          // Push slightly into the face to find the block to remove
          targetPt = intersection.point.clone().add(intersection.face.normal.clone().multiplyScalar(-0.1));
          const bx = Math.floor(targetPt.x);
          const by = Math.floor(targetPt.y);
          const bz = Math.floor(targetPt.z);

          this.worldManager.setBlock(bx, by, bz, blocks.empty.id);
        } else if (event.button === 2) {
          // Right click: Place Block
          // Push slightly away from the face to find the empty space
          targetPt = intersection.point.clone().add(intersection.face.normal.clone().multiplyScalar(0.1));
          const bx = Math.floor(targetPt.x);
          const by = Math.floor(targetPt.y);
          const bz = Math.floor(targetPt.z);

          // Only place if it wouldn't intersect player (simplified check for now)
          this.worldManager.setBlock(bx, by, bz, this.activeBlockId);
        }
      }
    });

    // Disable context menu for right-click interaction
    document.addEventListener('contextmenu', e => e.preventDefault());

    // Hotbar selection using number keys
    document.addEventListener('keydown', (event) => {
      // If we aren't playing, don't change tools
      if (!this.controls.isLocked) return;

      const keyText = event.code;
      if (keyText.startsWith('Digit') && keyText !== 'Digit0') {
        const num = parseInt(keyText.replace('Digit', ''));
        if (num >= 1 && num <= 5) {
          // Assuming blocks 1 to 5 exactly map to the hotbar (grass, dirt, stone, wood, leaves)
          this.activeBlockId = num;

          // Update UI
          const slots = document.querySelectorAll('.hotbar-slot');
          slots.forEach(slot => {
            if (parseInt(slot.dataset.id) === num) {
              slot.classList.add('active');
            } else {
              slot.classList.remove('active');
            }
          });
        }
      }
    });

    // Also support mouse wheel for hotbar selection
    document.addEventListener('wheel', (event) => {
       if (!this.controls.isLocked) return;
       // Find currently active
       let nextSlot = this.activeBlockId + Math.sign(event.deltaY);
       if (nextSlot > 5) nextSlot = 1;
       if (nextSlot < 1) nextSlot = 5;
       
       this.activeBlockId = nextSlot;

       const slots = document.querySelectorAll('.hotbar-slot');
       slots.forEach(slot => {
         if (parseInt(slot.dataset.id) === nextSlot) {
           slot.classList.add('active');
         } else {
           slot.classList.remove('active');
         }
       });
    });
  }

  update(dt) {
    if (!this.controls.isLocked) return;

    const SPEED = 50.0;
    const JUMP_FORCE = 12.0;
    const GRAVITY = 30.0;
    
    // Physics
    this.velocity.y -= GRAVITY * dt;
    
    const maxSpeed = 30;
    this.velocity.y = Math.max(-maxSpeed, Math.min(maxSpeed, this.velocity.y));

    // Desired horizontal movement
    const inputVec = this.input.getInputVector();
    
    // Convert local z/x to global based on camera yaw
    const direction = new THREE.Vector3(inputVec.x, 0, inputVec.z);
    direction.applyQuaternion(this.camera.quaternion);
    direction.y = 0; // zero out y from look pitch
    direction.normalize();

    // Calculate next movement
    let dx = direction.x * SPEED * dt;
    let dz = direction.z * SPEED * dt;
    let dy = this.velocity.y * dt;

    if (inputVec.jump && this.onGround) {
      this.velocity.y = JUMP_FORCE;
      dy = this.velocity.y * dt;
      this.onGround = false;
    }

    // AABB Collision (Simplified Box Check)
    const collideList = (x, y, z) => {
      const pad = 0.1;
      const minX = Math.floor(x - this.radius + pad);
      const maxX = Math.floor(x + this.radius - pad);
      // Feet vs Head
      const minY = Math.floor(y - this.height);
      const maxY = Math.floor(y - pad);
      const minZ = Math.floor(z - this.radius + pad);
      const maxZ = Math.floor(z + this.radius - pad);

      for (let bx = minX; bx <= maxX; bx++) {
        for (let by = minY; by <= maxY; by++) {
          for (let bz = minZ; bz <= maxZ; bz++) {
            const blockId = this.worldManager.getBlock(bx, by, bz);
            let isSolid = false;
            for (let key in blocks) {
                if (blocks[key].id === blockId && blocks[key].solid) isSolid = true;
            }
            if (isSolid) {
               return true;
            }
          }
        }
      }
      return false;
    };

    // Separate Axis Theorem
    if (!collideList(this.position.x + dx, this.position.y, this.position.z)) {
      this.position.x += dx;
    } else {
      dx = 0;
    }
    
    this.onGround = false;
    if (!collideList(this.position.x, this.position.y + dy, this.position.z)) {
      this.position.y += dy;
    } else {
      if (dy < 0) this.onGround = true;
      this.velocity.y = 0;
      dy = 0;
    }

    if (!collideList(this.position.x, this.position.y, this.position.z + dz)) {
      this.position.z += dz;
    } else {
      dz = 0;
    }
  }
}
