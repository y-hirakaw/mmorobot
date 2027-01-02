import * as THREE from 'three';
import { artDef, type ArtId } from '../core/arts';
import type { GameEvent } from '../core/events';
import type { Game } from '../core/game';
import { quickened } from '../core/quick';
import { SCHOOL } from './artView';
import { MAIN_ONLY, particleDepth } from './layers';
import type { Mech } from './mechModel';

/** 同時に残す数。1つが1回の描画になる */
export const MOST = 6;
/** 消えるまで（秒）と、初めの濃さ。体は移動、腕は撃つ、振る */
const LOOK = { body: { life: 0.3, alpha: 0.5 }, arm: { life: 0.2, alpha: 0.62 } };
/** 前の残像からこの距離を動いたら、次を残す（m）。詰めすぎると、つながって1つの塊に見える。残像は機体の速さのこの割合で付いてきて、画面の手前まで伸びない */
const gapOf = (art: ArtId) => (art === 'blink' ? 10 : 5.4);
const FOLLOW = 0.5;
/** 同じ腕の残像の間隔（秒） */
const BEAT = 0.05;
/** 撃つ腕は形がほとんど動かないので、肩から少し開いた所へ残す。上と外への角度を順に使う */
const FAN = [[0.5, 0.12], [0.18, 0.5], [-0.3, 0.3]];

type Side = 'L' | 'R';
export interface MoldPart { o: THREE.Object3D; side: Side | null }
/** 機体の面を1つの形にまとめる。parts は元の部品と、どの腕に付いているか。関節の番号は parts の順。毎コマ形の変わる布は写せないので除く */
export function moldOf(mech: Mech): { geo: THREE.BufferGeometry; parts: MoldPart[] } {
  const parts: MoldPart[] = [];
  const pos: number[] = [];
  const nor: number[] = [];
  const joint: number[] = [];
  const index: number[] = [];
  mech.root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !(o.material instanceof THREE.MeshToonMaterial)) return;
    const g: THREE.BufferGeometry = o.geometry;
    const p = g.getAttribute('position');
    const q = g.getAttribute('normal');
    if ((p as THREE.BufferAttribute).usage === THREE.DynamicDrawUsage) return;
    const from = pos.length / 3;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(q?.getX(i) ?? 0, q?.getY(i) ?? 1, q?.getZ(i) ?? 0);
      joint.push(parts.length);
    }
    const n = g.index?.count ?? p.count;
    for (let i = 0; i < n; i++) index.push(from + (g.index ? g.index.getX(i) : i));
    let side: Side | null = null;
    for (let k: THREE.Object3D | null = o; k && !side; k = k.parent) side = k === mech.parts.armR ? 'R' : k === mech.parts.armL ? 'L' : null;
    parts.push({ o, side });
  });
  const n = joint.length;
  const skin = new Uint16Array(n * 4);
  const weight = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    skin[i * 4] = joint[i];
    weight[i * 4] = 1;
  }
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)).setAttribute('skinIndex', new THREE.BufferAttribute(skin, 4)).setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));
  geo.setIndex(index);
  return { geo, parts };
}
interface Ghost { mesh: THREE.SkinnedMesh; left: number; life: number; alpha: number; color: THREE.Color; vel: THREE.Vector3 }

/**
 * 速さが上がるスキルの残像。機体の面を1つの形にまとめておき、残すときは関節の位置だけを写すので、形は複製しない。
 * 粒の層に平らな1色で描き、機体や敵の上には重ねない。影も輪郭も付かない
 */
export class Afterimage {
  private mech: Mech | null = null;
  /** まとめた面の元になった部品と、どの腕に付いているか */
  private parts: MoldPart[] = [];
  private geo: THREE.BufferGeometry | null = null;
  private ghosts: Ghost[] = [];
  private next = 0;
  private readonly last = new THREE.Vector3(Infinity, 0, 0);
  private readonly beat: Record<Side, number> = { L: 0, R: 0 };
  private turn = 0;
  private readonly mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    // 面が重なっても、残像どうしが重なっても濃くならないよう、明るいほうを取る
    blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    uniforms: { color: { value: new THREE.Color() }, alpha: { value: 0 }, sceneDepth: particleDepth.map, actors: particleDepth.actors, useDepth: particleDepth.on },
    vertexShader: `
      #include <skinning_pars_vertex>
      varying float far;
      void main(){
        #include <skinbase_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
        far = -mvPosition.z;
        gl_Position = projectionMatrix * mvPosition;
      }`,
    fragmentShader: `
      uniform sampler2D sceneDepth, actors; uniform bool useDepth; uniform vec3 color; uniform float alpha; varying float far;
      void main(){
        if (useDepth) {
          ivec2 p = ivec2(gl_FragCoord.xy) * 2;
          if (gl_FragCoord.z > texelFetch(sceneDepth, p, 0).r || texelFetch(actors, p, 0).a > 0.48) discard;
        }
        // カメラのすぐ前では薄くして、前をふさがない
        float a = alpha * smoothstep(5.0, 13.0, far);
        gl_FragColor = vec4(color * a, a);
      }`,
  });

  constructor(private readonly scene: THREE.Scene) {}

  clear() {
    for (const g of this.ghosts) g.mesh.visible = false;
    this.last.x = Infinity;
  }
  /** いま見えている数 */
  get count() {
    return this.ghosts.filter((g) => g.mesh.visible).length;
  }

  /** 組み直した機体で初めて残すときだけ、面を1つにまとめる */
  private adopt(mech: Mech) {
    for (const g of this.ghosts) {
      this.scene.remove(g.mesh);
      g.mesh.skeleton.dispose();
    }
    this.geo?.dispose();
    this.mech = mech;
    const mold = moldOf(mech);
    this.parts = mold.parts;
    this.geo = mold.geo;
    this.ghosts = Array.from({ length: MOST }, (): Ghost => {
      const mesh = new THREE.SkinnedMesh(this.geo!, this.mat);
      mesh.bindMode = THREE.DetachedBindMode;
      mesh.bind(new THREE.Skeleton(this.parts.map(() => new THREE.Bone()), this.parts.map(() => new THREE.Matrix4())), new THREE.Matrix4());
      mesh.frustumCulled = mesh.visible = false;
      mesh.renderOrder = -1;
      mesh.layers.set(MAIN_ONLY);
      const g: Ghost = { mesh, left: 0, life: 1, alpha: 0, color: new THREE.Color(), vel: new THREE.Vector3() };
      mesh.onBeforeRender = () => {
        // 3段で薄くする。ドットの絵柄では、滑らかに消すより形が残る
        this.mat.uniforms.alpha.value = (g.alpha * Math.ceil((g.left / g.life) * 3)) / 3;
        this.mat.uniforms.color.value = g.color;
        this.mat.uniformsNeedUpdate = true;
      };
      this.scene.add(mesh);
      return g;
    });
  }

  /** いまの姿勢を写す。side を渡すと、その腕だけ。turn は肩を中心に開く角度 */
  private leave(mech: Mech, art: ArtId, vel: { x: number; y: number; z: number }, side?: Side, fan?: number[]) {
    if (mech !== this.mech) this.adopt(mech);
    const g = this.ghosts[(this.next = (this.next + 1) % MOST)];
    const { life, alpha } = LOOK[side ? 'arm' : 'body'];
    const move = new THREE.Matrix4();
    if (side && fan) {
      const at = mech.parts[side === 'R' ? 'armR' : 'armL'].getWorldPosition(new THREE.Vector3());
      const q = mech.root.getWorldQuaternion(new THREE.Quaternion());
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
      move.makeTranslation(at).multiply(new THREE.Matrix4().makeRotationAxis(up, fan[1] * (side === 'R' ? -1 : 1))).multiply(new THREE.Matrix4().makeRotationAxis(right, -fan[0])).multiply(new THREE.Matrix4().makeTranslation(-at.x, -at.y, -at.z));
    }
    this.parts.forEach((p, i) => {
      const m = g.mesh.skeleton.bones[i].matrixWorld;
      let k: THREE.Object3D | null = side && p.side !== side ? null : p.o;
      // 壊れて外れた装備は写さない
      while (k && k !== mech.root) k = k.visible ? k.parent : null;
      if (k) m.multiplyMatrices(move, p.o.matrixWorld);
      else m.makeScale(0, 0, 0);
    });
    g.mesh.position.set(0, 0, 0);
    g.mesh.visible = true;
    g.left = g.life = life;
    g.alpha = alpha;
    g.color.set(SCHOOL[artDef(art).school][0]);
    g.vel.set(vel.x, vel.y, vel.z).multiplyScalar(FOLLOW);
  }

  /** 機体の姿勢が決まったあとに呼ぶ。shown は、機体が見える視点か */
  update(dt: number, game: Game, mech: Mech, events: GameEvent[], shown: boolean) {
    for (const g of this.ghosts) {
      if (!g.mesh.visible) continue;
      g.mesh.visible = shown && (g.left -= dt) > 0;
      g.mesh.position.addScaledVector(g.vel, dt);
    }
    if (!shown || dt <= 0) return;
    const { body, arms } = quickened(game);
    const { pos, vel } = game.player;
    if (!body) this.last.x = Infinity;
    else if (this.last.distanceTo(pos as THREE.Vector3) > gapOf(body) || this.last.x === Infinity) {
      this.leave(mech, body, vel);
      this.last.copy(pos as THREE.Vector3);
    }
    for (const [side, arm] of [['R', 'armR'], ['L', 'armL']] as const) {
      this.beat[side] -= dt;
      if (!arms || this.beat[side] > 0) continue;
      const { left, recover } = game.swing[arm];
      const fire = events.some((e) => e.type === 'fire' && e.arm === arm);
      if (!fire && left <= 0 && recover <= 0) continue;
      this.leave(mech, arms, vel, side, fire ? FAN[(this.turn = (this.turn + 1) % FAN.length)] : undefined);
      this.beat[side] = BEAT;
    }
  }
}
