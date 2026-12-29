import './style.css';
import * as THREE from 'three';

// 土台の確認用。霧の中に地面が見えればよい
const app = document.getElementById('app')!;
const renderer = new THREE.WebGLRenderer({ antialias: true });
app.append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#a9a584');
scene.fog = new THREE.Fog('#a9a584', 20, 160);
scene.add(new THREE.GridHelper(400, 80, '#5f6250', '#7c7c63'));
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 400);

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

renderer.setAnimationLoop((t) => {
  camera.position.set(Math.sin(t / 4000) * 30, 8, Math.cos(t / 4000) * 30);
  camera.lookAt(0, 4, 0);
  renderer.render(scene, camera);
});
