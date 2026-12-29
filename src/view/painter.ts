import * as THREE from 'three';
import styles from '../data/styles.json';

export type StyleId = keyof typeof styles;
export const STYLE_IDS = Object.keys(styles) as StyleId[];

interface Style {
  label: string;
  /** 画面の短い辺を何マスに割るか。0 なら割らない */
  cells: number;
  /** 明るさの段数。0 なら減らさない */
  shades: number;
  /** 輪郭線の濃さと、角の明るさ */
  line: number;
  edge: number;
}
const styleDef = (id: StyleId): Style => styles[id];

/**
 * 画面全体の絵柄。いったん別の画面に描き、輪郭線、色数の制限、ドット化をまとめてかける。
 * ドット絵風のときは1マスを2x2で描いて平均し、動いたときのちらつきを抑える。
 */
export class Painter {
  style: StyleId = 'dot';
  private readonly target: THREE.WebGLRenderTarget;
  private readonly smooth: THREE.WebGLRenderTarget;
  private readonly screen = new THREE.Scene();
  private readonly flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly mat: THREE.ShaderMaterial;

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    const make = (samples: number) => {
      const t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter });
      t.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
      return t;
    };
    this.target = make(0);
    this.smooth = make(4);
    this.mat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        map: { value: null }, depth: { value: null }, cell: { value: 1 }, ss: { value: 1 }, reach: { value: 1 },
        near: { value: 0.1 }, far: { value: 900 }, angle: { value: 0.004 }, shades: { value: 0 }, line: { value: 1 }, edge: { value: 1 },
      },
      vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        uniform sampler2D map, depth;
        uniform float cell, near, far, angle, shades, line, edge;
        uniform int ss, reach;

        // 距離の逆数。平らな面の上では画面に沿って一直線に変わるので、曲がった所だけを輪郭として拾える
        float inv(ivec2 p){
          p = clamp(p, ivec2(0), textureSize(depth, 0) - 1);
          float z = texelFetch(depth, p, 0).r;
          return (far - (far - near) * z) / (near * far);
        }
        float invCell(ivec2 c){
          ivec2 p = c * ss;
          if (ss == 1) return inv(p);
          return (inv(p) + inv(p + ivec2(1, 0)) + inv(p + ivec2(0, 1)) + inv(p + ivec2(1, 1))) * 0.25;
        }
        float bayer(ivec2 p){
          int x = p.x & 3, y = p.y & 3;
          int m = x ^ y;
          int v = ((m & 1) << 3) | ((y & 1) << 2) | (m & 2) | ((y & 2) >> 1);
          return float(v) / 16.0 - 0.47;
        }
        void main(){
          ivec2 c = ivec2(floor(gl_FragCoord.xy / cell));
          vec4 s;
          if (ss == 1) s = texelFetch(map, c, 0);
          else {
            ivec2 p = c * 2;
            s = (texelFetch(map, p, 0) + texelFetch(map, p + ivec2(1, 0), 0) + texelFetch(map, p + ivec2(0, 1), 0) + texelFetch(map, p + ivec2(1, 1), 0)) * 0.25;
          }
          vec3 col = pow(max(s.rgb, 0.0), vec3(0.4545));

          float w = invCell(c);
          float kx = 2.0 * w - invCell(c + ivec2(reach, 0)) - invCell(c - ivec2(reach, 0));
          float ky = 2.0 * w - invCell(c + ivec2(0, reach)) - invCell(c - ivec2(0, reach));
          float k = max(kx, ky) / w;
          float d = 1.0 / w;
          // s.a は、煙や火花に隠れていない割合
          float seen = s.a * exp(-d / 110.0);
          float cut = smoothstep(0.045, 0.09, k - angle * 3.0) * line;
          float rim = smoothstep(angle * 0.7, angle * 1.8, k) * (1.0 - cut) * exp(-d / 38.0) * edge;
          col *= 1.0 + rim * 0.3 * seen;
          col = mix(col, col * vec3(0.2, 0.19, 0.24), cut * seen);

          if (shades > 0.0) {
            float y = dot(col, vec3(0.25, 0.5, 0.25));
            float co = col.r - col.b;
            float cg = col.g - (col.r + col.b) * 0.5;
            y = floor(y * shades + 0.5 + bayer(c) * mix(0.42, 0.18, smoothstep(120.0, 400.0, d))) / shades;
            co = floor(co * 40.0 * 1.12 + 0.5) / 40.0;
            cg = floor(cg * 40.0 * 1.12 + 0.5) / 40.0;
            float rb = y - cg * 0.5;
            col = vec3(rb + co * 0.5, y + cg * 0.5, rb - co * 0.5);
          }
          gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
        }`,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    quad.frustumCulled = false;
    this.screen.add(quad);
  }

  get label() {
    return styleDef(this.style).label;
  }

  next() {
    this.style = STYLE_IDS[(STYLE_IDS.indexOf(this.style) + 1) % STYLE_IDS.length];
  }

  /** 1マスの大きさ（実ピクセル） */
  private get cell() {
    const { cells } = styleDef(this.style);
    const { width, height } = this.renderer.domElement;
    return cells ? Math.max(2, Math.round(Math.min(width, height) / cells)) : 1;
  }

  /** 3Dを実際に描く縦の画素数。粒の大きさを合わせるのに使う */
  get height() {
    const h = this.renderer.domElement.height;
    return styleDef(this.style).cells ? Math.ceil(h / this.cell) * 2 : h;
  }

  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    const { renderer } = this;
    const def = styleDef(this.style);
    if (!def.line && !def.cells) {
      renderer.render(scene, camera);
      return;
    }
    const { width, height } = renderer.domElement;
    const { cell } = this;
    const dot = def.cells > 0;
    const t = dot ? this.target : this.smooth;
    const w = dot ? Math.ceil(width / cell) * 2 : width;
    const h = dot ? Math.ceil(height / cell) * 2 : height;
    if (t.width !== w || t.height !== h) t.setSize(w, h);
    renderer.setRenderTarget(t);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);

    const u = this.mat.uniforms;
    u.map.value = t.texture;
    u.depth.value = t.depthTexture;
    u.cell.value = cell;
    u.ss.value = dot ? 2 : 1;
    u.reach.value = dot ? 1 : Math.max(1, Math.round(renderer.getPixelRatio()));
    u.near.value = camera.near;
    u.far.value = camera.far;
    u.angle.value = (2 * Math.tan((camera.fov * Math.PI) / 360) * (dot ? 1 : u.reach.value)) / (dot ? h / 2 : h);
    u.shades.value = def.shades;
    u.line.value = def.line;
    u.edge.value = def.edge;
    renderer.render(this.screen, this.flat);
  }
}
