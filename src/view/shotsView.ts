import * as THREE from 'three';
import type { Attr } from '../core/damage';
import type { ShotKind } from '../core/events';
import type { Shot } from '../core/shots';
import { lumpMesh } from './foes/reeler';
import { CLEAR } from './blade';
import { ACTOR, MAIN_ONLY, overlay } from './layers';
import type { Effects } from './effects';
import type { Hue } from './arms/hue';

/** 武器ごとの色の弾。芯の太さと、縁の張り出し（芯に対する倍率） */
const HUED = { core: 1.4, rim: 1.9, fat: 1.4, long: 1.12 };

const LOOK: Record<ShotKind, { size: [number, number]; color: string }> = {
  rifle: { size: [0.16, 5.5], color: '#ffe7a8' },
  cannon: { size: [0.5, 5], color: '#8ff7df' },
  shell: { size: [0.95, 4.5], color: '#ff4a4a' },
  missile: { size: [0.45, 1.8], color: '#ff9a5a' },
  orb: { size: [0.62, 1.5], color: '#ffffff' },
  water: { size: [0.11, 9], color: '#d6fff6' },
  blade: { size: [0, 0], color: '#ffffff' }, shard: { size: [1.1, 1.3], color: '#7d6f5a' },
};

/** 束ね筒の小さい弾の、太さと長さ */
const CHICK = [0.26, 1.1];

/** 速すぎて弾に見えない物は、銃口から伸びる光の筋として描く。from はその速さ（m/秒）、linger は当たったあと細りながら残るコマ数、over は当たった所の奥まで伸ばす長さ（m） */
const RAY = { from: 500, width: 0.6, color: '#ffb27a', linger: 5, over: 9 };
const isRay = (s: Shot) => s.kind === 'cannon' && Math.hypot(s.vel.x, s.vel.y, s.vel.z) > RAY.from;

/** 杖の弾の色。乗り手のタイプの属性で変わる */
const ORB: Partial<Record<Attr, string>> = { gravity: '#c78bff', thunder: '#ffe14d', fire: '#ff7a3c', ice: '#8fe4ff', bullet: '#8ff08a' };

/** 飛ぶ斬りが、当たったあとも抜けていくコマ数 */
const WAVE = 9;
/** 細い三日月を3つ、横に並べて1つの形にする。どれも進む向きへ反り、両端が尖る。片側の縁だけを濃くし、ほかは透かす（本人「斬撃の軌跡、ちょっと透過できる？」） */
function crescent(): THREE.BufferGeometry {
  const N = 8;
  const pos: number[] = [];
  const col: number[] = [];
  const index: number[] = [];
  for (const [row, x] of [-2.5, 0, 2.5].entries()) for (let i = 0; i <= N; i++) {
    const k = (i / N) * 2 - 1;
    const thick = 0.42 * (1 - k * k);
    const o = row * (N + 1) * 2;
    // 縦に長い刃。真ん中ほど前へ出る
    for (const q of [-thick, thick]) pos.push(x + q, k * 2.3, 1.1 * (1 - k * k) - (row === 1 ? 0 : 0.9));
    for (const a of CLEAR) col.push(1, 1, 1, a);
    if (i < N) index.push(...[0, 1, 2, 1, 3, 2].map((n) => o + i * 2 + n));
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('color', new THREE.Float32BufferAttribute(col, 4)).setIndex(index);
}

export class ShotsView {
  private readonly live = new Map<number, THREE.Mesh>();
  private readonly fading: { m: THREE.Mesh; left: number }[] = [];
  private readonly rayMat = new THREE.MeshBasicMaterial({ color: RAY.color, fog: false });
  /** 飛ぶ斬り。弓なりの薄い刃 */
  private readonly waveGeo = crescent();
  private readonly waveMat = overlay(new THREE.MeshBasicMaterial({ color: '#c9ffe2', side: THREE.DoubleSide, fog: false, vertexColors: true, transparent: true, depthWrite: false }));
  private readonly pool: Record<ShotKind | 'ray' | 'part' | 'chick' | 'wave', THREE.Mesh[]> = { ray: [], part: [], chick: [], wave: [], rifle: [], cannon: [], shell: [], missile: [], shard: [], blade: [], orb: [], water: [] };
  private readonly geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5);
  private readonly mats = Object.fromEntries(
    Object.entries(LOOK).map(([k, v]) => [k, new THREE.MeshBasicMaterial({ color: v.color, fog: false })]),
  ) as Record<ShotKind, THREE.MeshBasicMaterial>;

  constructor(private readonly scene: THREE.Scene, private readonly fx: Effects) {}

  private readonly hued = new Map<string, { core: THREE.MeshBasicMaterial; rim: THREE.MeshBasicMaterial; pool: THREE.Mesh[] }>();
  /** 芯を縁で囲んだ弾。縁は裏の面だけを描くので、どこから見ても芯の外に細く残る */
  private two(hue: Hue): THREE.Mesh {
    const key = hue.deep + hue.edge;
    let k = this.hued.get(key);
    if (!k) this.hued.set(key, (k = { core: new THREE.MeshBasicMaterial({ color: hue.edge, fog: false }), rim: new THREE.MeshBasicMaterial({ color: hue.deep, fog: false, side: THREE.BackSide }), pool: [] }));
    const old = k.pool.pop();
    if (old) return old;
    const m = new THREE.Mesh(this.geo, k.core);
    const rim = new THREE.Mesh(this.geo, k.rim);
    rim.scale.set(HUED.rim, HUED.rim, HUED.long);
    rim.position.z = (1 - HUED.long) / 2;
    rim.layers.set(ACTOR);
    m.add(rim);
    m.userData.key = key;
    return m;
  }

  update(shots: Shot[], muzzles: { armR: THREE.Vector3; armL: THREE.Vector3 }, enchant: 'fire' | 'ice' | null = null, hues: { armR?: Hue | null; armL?: Hue | null } = {}) {
    const seen = new Set<number>();
    for (const s of shots) {
      seen.add(s.id);
      let m = this.live.get(s.id);
      const hue = s.arm === 'armR' || s.arm === 'armL' ? hues[s.arm] ?? null : null;
      if (!m) {
        const look = isRay(s) ? 'ray' : (s.look ?? s.kind);
        m = hue && look !== 'ray' && look !== 'part' ? this.two(hue) : this.pool[look].pop() ?? (look === 'part' ? lumpMesh() : look === 'wave' ? new THREE.Mesh(this.waveGeo, this.waveMat) : new THREE.Mesh(this.geo, look === 'ray' ? this.rayMat : this.mats[s.kind]));
        m.name = look;
        // 敵の散弾は、自分の弾と見分けられるよう赤くする
        if (look === 'rifle' && !m.userData.key) m.material = s.arm ? this.mats.rifle : this.mats.shell;
        // 機体と同じ層では透けないので、斬撃は粒の層に描く
        m.layers.set(look === 'wave' ? MAIN_ONLY : ACTOR);
        const [w, l] = LOOK[s.kind].size;
        if (look === 'wave') {
          m.scale.setScalar(s.size * 1.5);
          m.userData.tilt = s.id % 2 ? 0.32 : -0.32;
        } else if (look === 'chick') m.scale.set(CHICK[0], CHICK[0], CHICK[1]);
        else if (look !== 'part') m.scale.set(w * s.size, w * s.size, l * s.size);
        if (m.userData.key) m.children[0].visible = s.kind !== 'orb';
        // 太い弾は、縁まで同じ割合で広げると枠に見えるので細くする
        const rim = w * s.size > 0.4 ? HUED.fat : HUED.rim;
        if (m.userData.key) m.children[0].scale.set(rim, rim, HUED.long);
        if (m.userData.key) m.scale.multiply(new THREE.Vector3(HUED.core, HUED.core, 1));
        // 自機の弾は、画面に見えている銃口から実際の弾道へ寄せていく
        const from = s.arm === 'armR' || s.arm === 'armL' ? muzzles[s.arm] : null;
        // 斉射の弾は、ふつうの1発より少し太い。主役は束の線（view/ensemble.ts の bundle）
        if (s.salvo && look !== 'wave') m.scale.multiplyScalar(1.3);
        m.userData.tilt ??= 0;
        m.userData.off = from ? from.clone().sub(s.pos as THREE.Vector3) : new THREE.Vector3();
        m.userData.born = s.life;
        this.scene.add(m);
        this.live.set(s.id, m);
      }
      const k = Math.max(0, 1 - (m.userData.born - s.life) / 0.14);
      m.position.set(s.pos.x, s.pos.y, s.pos.z).addScaledVector(m.userData.off, k);
      m.lookAt(m.position.x + s.vel.x, m.position.y + s.vel.y, m.position.z + s.vel.z);
      if (m.name === 'wave') {
        m.rotateZ(m.userData.tilt);
        m.userData.go = new THREE.Vector3(s.vel.x, s.vel.y, s.vel.z);
        this.fx.sparks.emit({ x: s.pos.x + (Math.random() - 0.5) * 4, y: s.pos.y + (Math.random() - 0.5) * 2, z: s.pos.z + (Math.random() - 0.5) * 4, size: 0.4, grow: 0.2, life: 0.14, color: '#b9ffd9' });
        continue;
      }
      if (m.name === 'part') {
        // 回りながら飛ぶ形を見せ、敵の弾の赤は、後ろに引く尾だけに付ける
        const t = m.userData.born - s.life;
        m.rotateX(t * 11).rotateZ(0.5 + t * 4);
        for (const k of [0.03, 0.05]) this.fx.sparks.emit({ x: s.pos.x - s.vel.x * k, y: s.pos.y - s.vel.y * k, z: s.pos.z - s.vel.z * k, size: 1.5, grow: 0.3, life: 0.14, color: '#ff3b3b' });
        continue;
      }
      if (m.name === 'ray') {
        const start = (m.userData.start ??= m.position.clone()) as THREE.Vector3;
        m.position.copy(start);
        this.streak(m, s);
        continue;
      }
      if (s.salvo) this.fx.sparks.emit({ ...s.pos, size: 1 * s.size, grow: 0.2, life: 0.16, color: '#ffe2a0' });
      if (s.kind === 'shard') this.fx.sparks.emit({ ...s.pos, size: 0.9, grow: 0.3, life: 0.16, color: '#c78bff' });
      if (enchant && (s.arm === 'armR' || s.arm === 'armL') && s.kind !== 'orb') this.fx.sparks.emit({ ...s.pos, size: 1.1 * s.size, grow: 0.2, life: 0.12, color: ORB[enchant]! });
      if (s.kind === 'orb') {
        const c = ORB[s.attr ?? 'gravity'] ?? '#ffffff';
        // 杖の弾は、乗り手の属性の色を残す。武器の色は、後ろへ引く尾だけに出す
        if (hue) this.tail(s, hue, 1.25 * s.size, 0.42);
        for (let i = 0; i < 2; i++) this.fx.sparks.emit({ x: s.pos.x + (Math.random() - 0.5) * 0.5, y: s.pos.y + (Math.random() - 0.5) * 0.5, z: s.pos.z + (Math.random() - 0.5) * 0.5, size: 1.5 * s.size, grow: 0.2, life: 0.16, color: c });
      }
      if (m.name === 'chick') {
        // 小さい弾は煙を出さず、短い火の尾だけにする。20発出ても、敵と狙いが隠れない
        this.fx.sparks.emit({ x: m.position.x, y: m.position.y, z: m.position.z, size: 0.55, grow: 0.2, life: 0.14, color: s.id % 2 ? '#ffb060' : '#ffe0a8' });
      } else if (s.kind === 'missile') {
        this.fx.smoke.emit({ ...s.pos, size: 0.7, grow: hue ? 1.5 : 2.2, life: hue ? 0.45 : 0.7, color: hue?.mist ?? '#cfc3a5', alpha: hue ? 0.75 : 0.6 });
        if (hue) this.tail(s, hue, 1.1, 0.1);
        else this.fx.sparks.emit({ ...s.pos, size: 1.2, grow: 0.3, life: 0.07, color: '#ffb060' });
      } else if (s.kind === 'shell') {
        this.fx.sparks.emit({ ...s.pos, size: 2.6 * s.size, grow: 0.3, life: 0.12, color: '#ff3b3b' });
      }
    }
    for (const [id, m] of this.live) {
      if (seen.has(id)) continue;
      this.live.delete(id);
      if (m.name === 'ray') {
        // 当たった所まで届いて見えるように伸ばし、細らせて消す
        m.scale.z += RAY.over;
        this.fading.push({ m, left: RAY.linger });
        continue;
      }
      if (m.name === 'wave') {
        // 当たっても止まらず、敵の向こうまで抜けて薄れる。速いので、残さないと飛んだことが見えない
        this.fading.push({ m, left: WAVE });
        continue;
      }
      this.scene.remove(m);
      if (m.userData.key) this.hued.get(m.userData.key)!.pool.push(m);
      else this.pool[m.name as ShotKind | 'part' | 'chick' | 'wave'].push(m);
    }
    for (const f of this.fading) {
      if (f.m.name === 'wave') {
        f.m.position.addScaledVector(f.m.userData.go as THREE.Vector3, 1 / 60);
        f.m.scale.z *= 0.86;
      } else f.m.scale.x = f.m.scale.y *= 0.72;
      if (--f.left > 0) continue;
      this.scene.remove(f.m);
      f.m.userData = {};
      this.pool[f.m.name as 'ray' | 'wave'].push(f.m);
    }
    this.fading.splice(0, this.fading.length, ...this.fading.filter((f) => f.left > 0));
  }

  private tail(s: Shot, hue: Hue, size: number, life: number) {
    for (const k of [0, 0.006]) this.fx.smoke.emit({ x: s.pos.x - s.vel.x * k, y: s.pos.y - s.vel.y * k, z: s.pos.z - s.vel.z * k, size, grow: 0.15, life, color: hue.main, alpha: 1 });
  }

  /** 銃口から弾までを1本の筋でつなぎ、周りに火の粉を散らす */
  private streak(m: THREE.Mesh, s: Shot) {
    m.lookAt(s.pos.x, s.pos.y, s.pos.z);
    const len = Math.max(0.5, m.position.distanceTo(s.pos as THREE.Vector3));
    m.scale.set(RAY.width * s.size, RAY.width * s.size, len);
    for (let i = 0; i < 14; i++) {
      const k = Math.random();
      const at = (a: number, b: number) => a + (b - a) * k;
      this.fx.sparks.emit({ x: at(m.position.x, s.pos.x), y: at(m.position.y, s.pos.y), z: at(m.position.z, s.pos.z), vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5, vz: (Math.random() - 0.5) * 5, size: 1.1, grow: 0.2, life: 0.14 + Math.random() * 0.28, color: i % 3 ? '#ff7a3c' : '#fff0d0' });
    }
  }
}
