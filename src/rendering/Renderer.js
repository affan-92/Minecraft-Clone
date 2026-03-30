import * as THREE from 'three';

export class Renderer {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    
    // Scene setup
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#87CEEB'); // Sky blue
    
    // Camera setup
    this.camera = new THREE.PerspectiveCamera(
      75, 
      window.innerWidth / window.innerHeight, 
      0.1, 
      1000
    );
    // Start camera a bit higher up
    this.camera.position.set(0, 100, 0);

    // Renderer setup
    this.renderer = new THREE.WebGLRenderer({ antialias: false });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // Limit pixel ratio for performance
    
    // Add canvas to DOM
    this.container.appendChild(this.renderer.domElement);
    
    // Handle Window Resize
    window.addEventListener('resize', this.onWindowResize.bind(this));
    
    // Add some basic lighting
    this.setupLighting();
  }

  setupLighting() {
    // Ambient light (base illumination)
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambientLight);

    // Directional light (sun)
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(100, 200, 50);
    this.scene.add(directionalLight);
  }

  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
