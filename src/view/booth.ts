import * as THREE from 'three';
import { asActor } from './layers';
import { dispose } from './debris';
import type { Painter } from './painter';

/** 機体を1体だけ立たせて眺める台。格納庫と、機体づくりのページで使う */
export class Booth {
  /** 見る向き。0 で正面 */
  angle = 0.55;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(26, 1, 1, 200);
  private readonly sun = new THREE.DirectionalLight('#ffefd2', 2.7);
  private model: THREE.Object3D | null = null;
  private top = 8;
  private see = 8;
  /** 顔に寄って見せるか。人を立たせているときだけ */
  near = false;
  private zoom = 0;
  private person = false;
  /** 背の高さの差。顔に寄るとき、その分だけ上を見る */
  private lift = 0;
  private rise = 0;
  private readonly wall = new THREE.Color('#87928a');

  constructor() {
    const { scene, camera, sun } = this;
    scene.background = this.wall;
    scene.fog = new THREE.Fog(this.wall, 40, 90);
    camera.layers.enableAll();
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.normalBias = 0.04;
    sun.shadow.bias = -0.001;
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, far: 60 });
    const sky = new THREE.HemisphereLight('#dfe6e2', '#5d564c', 1.9);
    for (const l of [sun, sky]) l.layers.enableAll();
    const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), new THREE.MeshToonMaterial({ color: '#6c746b' }));
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.3, 32), new THREE.MeshToonMaterial({ color: '#59615b' }));
    plate.position.y = -0.15;
    floor.position.y = -0.3;
    floor.receiveShadow = plate.receiveShadow = true;
    scene.add(camera, sun, sun.target, sky, floor, plate);
  }

  /** 人を立たせる。機体と同じ台で見られるよう、大きくして置く */
  showPerson(model: THREE.Object3D, add = 0) {
    this.lift = add * 3.9;
    if (!this.person) this.zoom = this.near ? 1 : 0;
    this.show(new THREE.Group().add(model));
    model.scale.multiplyScalar(3.9);
    this.person = true;
    this.top = 7;
  }

  show(model: THREE.Object3D) {
    this.person = false;
    if (this.model) {
      this.scene.remove(this.model);
      dispose(this.model);
    }
    this.model = asActor(model);
    this.scene.add(model);
    this.top = Math.max(7, new THREE.Box3().setFromObject(model).max.y);
  }

  /** 画面のうち rect に収まるように描く。rect は CSS の画素 */
  render(renderer: THREE.WebGLRenderer, painter: Painter, rect: { left: number; top: number; width: number; height: number }) {
    const { camera, sun } = this;
    const { width: W, height: H } = renderer.getSize(new THREE.Vector2());
    this.see += (this.top - this.see) * 0.2;
    // 高さと、武器を含めた幅の両方が rect に入る距離
    const half = Math.tan((camera.fov * Math.PI) / 360);
    this.zoom += ((this.person && this.near ? 1 : 0) - this.zoom) * 0.16;
    const z = this.zoom;
    this.rise += ((this.person ? this.lift : 0) - this.rise) * 0.3;
    const up = this.rise * z;
    const far = Math.max((this.see * 0.6) / half, (this.see * 0.5) / (half * (rect.width / rect.height))) * (1 - 0.62 * z);
    camera.aspect = rect.width / rect.height;
    camera.setViewOffset(rect.width, rect.height, -rect.left, -rect.top, W, H);
    camera.far = far * 6;
    const fog = this.scene.fog as THREE.Fog;
    fog.near = far * 1.1;
    fog.far = far * 3;
    camera.position.set(Math.sin(this.angle) * far, this.see * (0.62 + 0.24 * z) + up, Math.cos(this.angle) * far);
    camera.lookAt(0, this.see * (0.47 + 0.36 * z) + up, 0);
    camera.updateProjectionMatrix();
    sun.position.set(Math.sin(this.angle + 0.8) * 14, 20, Math.cos(this.angle + 0.8) * 14);
    const { cellScale } = painter;
    painter.cellScale = this.person ? 0.5 + 0.15 * z : 0.95;
    painter.render(this.scene, camera);
    painter.cellScale = cellScale;
  }
}

/** 横になぞると回る */
export function spin(el: HTMLElement, booth: Booth, onTurn = () => {}) {
  let last: number | null = null;
  el.addEventListener('pointerdown', (e) => {
    last = e.clientX;
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    if (last === null) return;
    booth.angle -= (e.clientX - last) * 0.011;
    last = e.clientX;
    onTurn();
  });
  for (const t of ['pointerup', 'pointercancel'] as const) el.addEventListener(t, () => (last = null));
}
