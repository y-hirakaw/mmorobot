import * as THREE from 'three';
import cfg from '../data/drone.json';
import { enemyDef } from '../core/enemy';
import type { Game } from '../core/game';
import { damp } from '../core/math';

/** ドローンの映像にだけ写る目印の層 */
const MARKS = 1;

/** 上空から見下ろした補助画面。粗い解像度と低いコマ数で描き、主画面の上に重ねる */
export class DroneView {
  private readonly cam = new THREE.PerspectiveCamera(cfg.fov, 1, 10, 400);
  private readonly target: THREE.WebGLRenderTarget;
  private readonly screen = new THREE.Scene();
  private readonly flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly mat: THREE.ShaderMaterial;
  private readonly marks: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  private readonly self: THREE.Mesh;
  private readonly markGeo: THREE.BufferGeometry;
  private readonly at = new THREE.Vector3();
  private yaw = 0;
  private wait = 0;
  private size = 0;

  constructor(private readonly scene: THREE.Scene) {
    this.target = new THREE.WebGLRenderTarget(cfg.resolution, cfg.resolution, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter });
    this.cam.layers.enable(MARKS);
    this.mat = new THREE.ShaderMaterial({
      depthTest: false,
      uniforms: { map: { value: this.target.texture }, time: { value: 0 }, jam: { value: 0 }, res: { value: cfg.resolution } },
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        varying vec2 u; uniform sampler2D map; uniform float time, jam, res;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main(){
          vec2 cell = floor(u * res);
          float t = floor(time * 15.0);
          float line = hash(vec2(floor(cell.y / 5.0), t));
          float tear = (step(0.965, line) * 0.03 + jam * (line - 0.5) * 0.5);
          vec3 c = texture2D(map, fract(vec2(u.x + tear, u.y))).rgb;
          c = pow(c, vec3(0.4545));
          float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
          // 地形は1色の濃淡にまとめ、色の強い目印だけ元の色を残す
          float g = floor(dot(c, vec3(0.3, 0.59, 0.11)) * 9.0 + 0.5) / 9.0;
          vec3 mono = g * vec3(0.66, 0.8, 0.7);
          c = mix(mono, c, step(0.42, sat));
          c = mix(c, vec3(1.0), step(0.96, g));
          c *= 0.9 + 0.1 * mod(cell.y, 2.0);
          float n = hash(cell + t);
          c += (n - 0.5) * 0.05;
          c = mix(c, vec3(n * 0.68), jam);
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    quad.frustumCulled = false;
    this.screen.add(quad);

    // 矢じりの形。向いている方向が分かる
    const shape = new THREE.Shape([new THREE.Vector2(0, 1.3), new THREE.Vector2(0.95, -0.9), new THREE.Vector2(0, -0.35), new THREE.Vector2(-0.95, -0.9)]);
    this.markGeo = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).rotateY(Math.PI);
    this.self = this.mark('#7ff2d8');
  }

  private mark(color: string) {
    const m = new THREE.Mesh(this.markGeo, new THREE.MeshBasicMaterial({ color, fog: false, depthTest: false, side: THREE.DoubleSide }));
    m.layers.set(MARKS);
    m.renderOrder = 20;
    this.scene.add(m);
    return m;
  }

  /** rect は補助画面を出す場所（CSSピクセル） */
  render(renderer: THREE.WebGLRenderer, g: Game, rect: DOMRect, large: boolean, jam: number, dt: number, time: number) {
    const p = g.player;
    const k = damp(cfg.follow, dt);
    const to = new THREE.Vector3(p.pos.x + Math.sin(p.yaw) * cfg.lead, 0, p.pos.z + Math.cos(p.yaw) * cfg.lead);
    if (this.at.distanceTo(to) > 120) this.at.copy(to);
    this.at.lerp(to, k);
    this.yaw += Math.atan2(Math.sin(p.yaw - this.yaw), Math.cos(p.yaw - this.yaw)) * damp(7, dt);

    this.wait -= dt;
    // 完全に妨害されている間は、見えない映像を描かない
    if (this.wait <= 0 && jam < 1) {
      this.wait = 1 / cfg.fps;
      const res = large ? cfg.resolutionLarge : cfg.resolution;
      if (res !== this.size) {
        this.size = res;
        this.target.setSize(res, res);
        this.mat.uniforms.res.value = res;
      }
      this.placeMarks(g);
      this.cam.position.set(this.at.x, cfg.height, this.at.z);
      // 自機の正面が常に上になる
      this.cam.up.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
      this.cam.lookAt(this.at.x, 0, this.at.z);
      const fog = this.scene.fog as THREE.Fog;
      const { near, far } = fog;
      fog.near = cfg.height * 1.1;
      fog.far = cfg.height * 4;
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(this.target);
      renderer.render(this.scene, this.cam);
      renderer.setRenderTarget(null);
      renderer.shadowMap.autoUpdate = true;
      fog.near = near;
      fog.far = far;
    }

    this.mat.uniforms.time.value = time;
    this.mat.uniforms.jam.value = jam;
    const y = innerHeight - rect.bottom;
    renderer.autoClear = false;
    renderer.setViewport(rect.left, y, rect.width, rect.height);
    renderer.render(this.screen, this.flat);
    renderer.setViewport(0, 0, innerWidth, innerHeight);
    renderer.autoClear = true;
  }

  private placeMarks(g: Game) {
    const p = g.player;
    this.self.visible = p.down <= 0;
    this.self.position.set(p.pos.x, p.pos.y + 12, p.pos.z);
    this.self.rotation.y = p.yaw;
    this.self.scale.setScalar(4);
    g.enemies.forEach((e, i) => {
      const m = (this.marks[i] ??= this.mark('#ffffff') as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>);
      m.visible = e.mode !== 'dead';
      m.position.set(e.pos.x, e.pos.y + 12, e.pos.z);
      m.rotation.y = e.yaw;
      m.scale.setScalar(2.4 + enemyDef(e).scale * 1.6);
      m.material.color.set(e.id === g.lock.enemy ? '#ffffff' : e.mode === 'fight' ? '#ff5a2b' : '#ffd34d');
    });
  }
}
