import * as THREE from 'three';
import styles from '../data/styles.json';
import { ACTOR, GLOW, MAIN_ONLY, SHADE, maskOf, particleDepth } from './layers';

export type StyleId = keyof typeof styles;
export const STYLE_IDS = Object.keys(styles) as StyleId[];
export const STYLE_INFO: Record<StyleId, { label: string; note: string }> = styles;

interface Style {
  /** 画面の短い辺を何マスに割るか。0 なら割らない */
  cells: number;
  /** 明るさの段数。0 なら減らさない */
  shades: number;
  /** 輪郭線の濃さと、角の明るさ */
  line: number;
  edge: number;
  /** 背景は線画、動く物と粒はドットに分けて描き、重ねる */
  layered: boolean;
}
const styleDef = (id: StyleId): Style => styles[id];

/**
 * 画面全体の絵柄。いったん別の画面に描き、輪郭線、色数の制限、ドット化をまとめてかける。
 * ドット絵風のときは1マスを2x2で描いて平均し、動いたときのちらつきを抑える。
 */
export class Painter {
  style: StyleId = 'mix';
  /** マスの細かさの倍率。機体を1体だけ大きく見せる画面では下げる */
  cellScale = 1;
  private readonly target: THREE.WebGLRenderTarget;
  private readonly smooth: THREE.WebGLRenderTarget;
  /** 粒だけを描く画面。1マス1画素 */
  private readonly grains: THREE.WebGLRenderTarget;
  /** 背景の画面に残った奥行きを、動く物の画面へ写す。地形をもう一度描かずに、建物の陰に入った部分を隠せる */
  private readonly copy = new THREE.ShaderMaterial({
    colorWrite: false,
    depthFunc: THREE.AlwaysDepth,
    uniforms: { depth: { value: null }, size: { value: new THREE.Vector2() } },
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform highp sampler2D depth; uniform vec2 size;
      void main(){
        ivec2 top = textureSize(depth, 0) - 1;
        gl_FragDepth = texelFetch(depth, min(ivec2(gl_FragCoord.xy * size), top), 0).r;
        gl_FragColor = vec4(0.0);
      }`,
  });
  private readonly backdrop = new THREE.Scene();
  private shadowMask: number | null = null;
  /** 影を何コマに1回描き直すか（view/quality.ts） */
  shadowEvery = 1;
  private turn = 0;
  /** 物の位置が決まり、描き始める直前に呼ぶ */
  before: (() => void) | null = null;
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
    this.grains = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter });
    // 影は、カメラに写す層を絞っていても、すべての物から落とす
    const shadows = renderer.shadowMap as THREE.WebGLShadowMap & { render: (l: THREE.Light[], s: THREE.Scene, c: THREE.Camera) => void };
    const draw = shadows.render;
    shadows.render = (l, sc, c) => {
      const { mask } = c.layers;
      if (this.shadowMask !== null) c.layers.mask = this.shadowMask;
      draw.call(shadows, l, sc, c);
      c.layers.mask = mask;
    };
    this.mat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        map: { value: null }, depth: { value: null }, back: { value: null }, backDepth: { value: null }, grains: { value: null }, layered: { value: false }, fog: { value: new THREE.Vector2(25, 230) }, backReach: { value: 1 }, backAngle: { value: 0.001 }, cell: { value: 1 }, ss: { value: 1 }, reach: { value: 1 },
        near: { value: 0.1 }, far: { value: 900 }, angle: { value: 0.004 }, shades: { value: 0 }, line: { value: 1 }, edge: { value: 1 },
      },
      vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        uniform sampler2D map, depth, back, backDepth, grains;
        uniform float cell, near, far, angle, backAngle, shades, line, edge;
        uniform int ss, reach, backReach;
        uniform bool layered;
        uniform vec2 fog;
        // 縁のマスは半分だけ塗られる。人は不透明度を少し下げて印にしてある（view/human.ts の calm）ので、その分も拾う
        const float HALF = 0.48;

        // 距離の逆数。平らな面の上では画面に沿って一直線に変わるので、曲がった所だけを輪郭として拾える
        float inv(sampler2D t, ivec2 p){
          p = clamp(p, ivec2(0), textureSize(t, 0) - 1);
          return (far - (far - near) * texelFetch(t, p, 0).r) / (near * far);
        }
        float invAt(ivec2 c, bool fine){
          if (fine) return inv(backDepth, c);
          ivec2 p = c * ss;
          if (ss == 1) return inv(depth, p);
          // 平均すると縁のマスだけ奥行きが中途半端になり、線が途切れる。いちばん手前を使う
          return max(max(inv(depth, p), inv(depth, p + ivec2(1, 0))), max(inv(depth, p + ivec2(0, 1)), inv(depth, p + ivec2(1, 1))));
        }
        /** 輪郭線と、角の明るい縁を足す。seen は煙などに隠れていない割合。人にはマイナスで渡し、明るい縁を付けない（髪や布に白い筋が出るため） */
        vec3 trace(vec3 col, ivec2 c, bool fine, int r, float ang, float seen, out float d){
          float w = invAt(c, fine);
          float kx = 2.0 * w - invAt(c + ivec2(r, 0), fine) - invAt(c - ivec2(r, 0), fine);
          float ky = 2.0 * w - invAt(c + ivec2(0, r), fine) - invAt(c - ivec2(0, r), fine);
          float k = max(kx, ky) / w;
          d = 1.0 / w;
          float hard = step(0.0, seen);
          seen = abs(seen);
          seen *= exp(-d / 110.0);
          float cut = smoothstep(0.045, 0.09, k - ang * 3.0) * line;
          float rim = smoothstep(ang * 0.7, ang * 1.8, k) * (1.0 - cut) * exp(-d / 38.0) * edge;
          col *= 1.0 + rim * 0.3 * seen * hard;
          return mix(col, col * vec3(0.2, 0.19, 0.24), cut * seen);
        }
        float bayer(ivec2 p){
          int x = p.x & 3, y = p.y & 3;
          int m = x ^ y;
          int v = ((m & 1) << 3) | ((y & 1) << 2) | (m & 2) | ((y & 2) >> 1);
          return float(v) / 16.0 - 0.47;
        }
        vec3 posterize(vec3 col, ivec2 c, float amount){
          float y = dot(col, vec3(0.25, 0.5, 0.25));
          float co = col.r - col.b;
          float cg = col.g - (col.r + col.b) * 0.5;
          y = floor(y * shades + 0.5 + bayer(c) * amount) / shades;
          co = floor(co * 40.0 * 1.12 + 0.5) / 40.0;
          cg = floor(cg * 40.0 * 1.12 + 0.5) / 40.0;
          float rb = y - cg * 0.5;
          return vec3(rb + co * 0.5, y + cg * 0.5, rb - co * 0.5);
        }
        vec4 pick(ivec2 c){
          if (ss == 1) return texelFetch(map, c, 0);
          ivec2 p = c * 2;
          return (texelFetch(map, p, 0) + texelFetch(map, p + ivec2(1, 0), 0) + texelFetch(map, p + ivec2(0, 1), 0) + texelFetch(map, p + ivec2(1, 1), 0)) * 0.25;
        }
        /** 動く物の外側1マスに引く、太さのそろった輪郭。a に濃さが入る */
        vec4 outline(ivec2 c, float behind){
          vec4 best = vec4(0.0);
          float front = 0.0;
          for (int i = 0; i < 4; i++) {
            ivec2 n = c + (i == 0 ? ivec2(1, 0) : i == 1 ? ivec2(-1, 0) : i == 2 ? ivec2(0, 1) : ivec2(0, -1));
            if (n.x < 0 || n.y < 0) continue;
            vec4 s = pick(n);
            float w = invAt(n, false);
            // 建物の陰に入った側には引かない
            if (s.a >= HALF && w > front && w > behind) {
              front = w;
              best = vec4(pow(max(s.rgb / s.a, 0.0), vec3(0.4545)) * 0.16 + vec3(0.03, 0.028, 0.045), pow(clamp(1.0 - (1.0 / w - fog.x) / (fog.y - fog.x), 0.0, 1.0), 1.5));
            }
          }
          return best;
        }
        vec3 toScreen(vec3 v){ return pow(max(v, 0.0), vec3(0.4545)); }
        void main(){
          ivec2 c = ivec2(floor(gl_FragCoord.xy / cell));
          vec4 s = pick(c);
          float d;
          vec3 col;
          if (layered) {
            if (s.a >= HALF) {
              // 外周は outline が受け持つので、内側の線は部品どうしの重なりだけに薄く引く
              bool inside = pick(c + ivec2(1, 0)).a >= HALF && pick(c - ivec2(1, 0)).a >= HALF && pick(c + ivec2(0, 1)).a >= HALF && pick(c - ivec2(0, 1)).a >= HALF;
              col = posterize(trace(toScreen(s.rgb / s.a), c, false, reach, angle, inside ? (s.a > 0.9 && s.a < 0.99 ? -0.6 : 0.6) : 0.0, d), c, s.a > 0.9 && s.a < 0.99 ? 0.0 : 0.42);
            } else {
              ivec2 p = ivec2(gl_FragCoord.xy);
              col = trace(toScreen(texelFetch(back, p, 0).rgb), p, true, backReach, backAngle, 1.0, d);
              vec4 o = outline(c, 1.0 / d * 1.002);
              col = mix(col, o.rgb, o.a);
            }
            vec4 g = texelFetch(grains, c, 0);
            if (g.a + g.r + g.g + g.b > 0.002) {
              vec3 under = pow(max(col, 0.0), vec3(2.2));
              col = toScreen(under * (1.0 - g.a) + g.rgb);
            }
          } else {
            col = trace(toScreen(s.rgb), c, false, reach, angle, s.a, d);
            if (shades > 0.0) col = posterize(col, c, mix(0.42, 0.18, smoothstep(120.0, 400.0, d)));
          }
          gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
        }`,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    quad.frustumCulled = false;
    this.screen.add(quad);
    const sheet = new THREE.Mesh(quad.geometry, this.copy);
    sheet.frustumCulled = false;
    this.backdrop.add(sheet);
  }

  /** 背景の縁をなめらかにする回数を変える */
  smoothness(samples: number) {
    if (this.smooth.samples === samples) return;
    this.smooth.samples = samples;
    this.smooth.dispose();
  }

  next() {
    this.style = STYLE_IDS[(STYLE_IDS.indexOf(this.style) + 1) % STYLE_IDS.length];
  }

  /** 1マスの大きさ（実ピクセル） */
  private get cell() {
    const { cells } = styleDef(this.style);
    const { width, height } = this.renderer.domElement;
    return cells ? Math.max(2, Math.round(Math.min(width, height) / (cells * this.cellScale))) : 1;
  }

  /** 1マス（割らない絵柄では細い線1本）の、画面の高さに対する大きさ */
  get dot() {
    return Math.max(this.cell, this.renderer.getPixelRatio() * 1.5) / this.renderer.domElement.height;
  }

  get layered() {
    return styleDef(this.style).layered;
  }

  /** 粒を描く画面の縦の画素数。粒の大きさを合わせるのに使う */
  get height() {
    const h = this.renderer.domElement.height;
    if (!styleDef(this.style).cells) return h;
    return Math.ceil(h / this.cell) * (this.layered ? 1 : 2);
  }

  /** scale は、この1回だけマスを細かくする倍率。人が近く映る場面で上げる */
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, scale = 1) {
    const was = this.cellScale;
    this.cellScale *= scale;
    // 1コマに何度も描くが、物の位置は変わらないので、計算は初めの1回だけにする
    const { matrixWorldAutoUpdate } = scene;
    scene.updateMatrixWorld();
    scene.matrixWorldAutoUpdate = false;
    this.before?.();
    this.paint(scene, camera);
    scene.matrixWorldAutoUpdate = matrixWorldAutoUpdate;
    this.cellScale = was;
  }

  private paint(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    const { renderer } = this;
    const def = styleDef(this.style);
    if (!def.line && !def.cells) {
      renderer.render(scene, camera);
      return;
    }
    const { width, height } = renderer.domElement;
    const { cell } = this;
    if (def.layered) this.drawLayers(scene, camera, width, height, cell);
    const dot = def.cells > 0;
    const t = dot ? this.target : this.smooth;
    const w = dot ? Math.ceil(width / cell) * 2 : width;
    const h = dot ? Math.ceil(height / cell) * 2 : height;
    if (!def.layered) {
      fit(t, w, h);
      renderer.setRenderTarget(t);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
    }

    const u = this.mat.uniforms;
    u.map.value = t.texture;
    u.depth.value = t.depthTexture;
    u.cell.value = cell;
    u.ss.value = dot ? 2 : 1;
    u.reach.value = dot ? 1 : Math.max(1, Math.round(renderer.getPixelRatio()));
    u.near.value = camera.near;
    u.far.value = camera.far;
    u.angle.value = (2 * Math.tan((camera.fov * Math.PI) / 360) * (dot ? 1 : u.reach.value)) / (dot ? h / 2 : h);
    u.layered.value = def.layered;
    if (def.layered) {
      const { near, far } = scene.fog as THREE.Fog;
      u.fog.value.set(near, far); // 輪郭も霧と同じ割合で薄くする
      u.back.value = this.smooth.texture;
      u.backDepth.value = this.smooth.depthTexture;
      u.grains.value = this.grains.texture;
      u.backReach.value = Math.max(1, Math.round(renderer.getPixelRatio()));
      u.backAngle.value = (2 * Math.tan((camera.fov * Math.PI) / 360) * u.backReach.value) / height;
    }
    u.shades.value = def.shades;
    u.line.value = def.line;
    u.edge.value = def.edge;
    renderer.render(this.screen, this.flat);
  }

  /** 背景、動く物、粒を別々の画面に描く */
  private drawLayers(scene: THREE.Scene, camera: THREE.PerspectiveCamera, width: number, height: number, cell: number) {
    const { renderer } = this;
    const gw = Math.ceil(width / cell);
    const gh = Math.ceil(height / cell);
    fit(this.smooth, width, height);
    fit(this.target, gw * 2, gh * 2);
    fit(this.grains, gw, gh);
    const { mask } = camera.layers;
    const { background } = scene;
    const alpha = renderer.getClearAlpha();

    // 背景。影だけは動く物からも落とす
    this.shadowMask = mask | maskOf(SHADE);
    camera.layers.mask = maskOf(0, GLOW);
    renderer.shadowMap.autoUpdate = this.turn++ % this.shadowEvery === 0;
    renderer.setRenderTarget(this.smooth);
    renderer.render(scene, camera);
    this.shadowMask = null;
    renderer.shadowMap.autoUpdate = false;

    // 動く物。先に背景の奥行きを写し、建物の陰に入った部分を隠す
    scene.background = null;
    renderer.setClearAlpha(0);
    renderer.setRenderTarget(this.target);
    this.copy.uniforms.depth.value = this.smooth.depthTexture;
    this.copy.uniforms.size.value.set(width / (gw * 2), height / (gh * 2));
    renderer.render(this.backdrop, this.flat);
    renderer.autoClear = false;
    camera.layers.mask = maskOf(ACTOR);
    renderer.render(scene, camera);
    renderer.autoClear = true;

    // 煙と火花
    particleDepth.map.value = this.target.depthTexture;
    particleDepth.actors.value = this.target.texture;
    particleDepth.on.value = true;
    renderer.setRenderTarget(this.grains);
    camera.layers.mask = maskOf(MAIN_ONLY);
    renderer.render(scene, camera);
    particleDepth.map.value = particleDepth.actors.value = null;
    particleDepth.on.value = false;

    renderer.setRenderTarget(null);
    renderer.setClearAlpha(alpha);
    renderer.shadowMap.autoUpdate = true;
    scene.background = background;
    camera.layers.mask = mask;
  }
}

function fit(t: THREE.WebGLRenderTarget, w: number, h: number) {
  if (t.width !== w || t.height !== h) t.setSize(w, h);
}
