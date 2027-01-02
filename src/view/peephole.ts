import * as THREE from 'three';
import { enemyDef } from '../core/enemy';
import type { EnemyView } from './enemyView';
import { ACTOR } from './layers';

/** 自機の足元と、体の太さ（m）。太さが 0 なら何もしない */
const body = { at: { value: new THREE.Vector3() }, wide: { value: 0 } };
const WIDE = 3.4;
/** 描かないが、影だけは落とす層。機体を描く回（painter.ts）はこの層を見ない */
export const VEILED = 6;
/** カメラから自機へ引いた線に、これだけ近づいた敵を隠す。一度隠したら、少し離れるまで戻さない（m） */
const NEAR = { hide: 1.6, back: 2.8 };

/**
 * 敵の材質に、自機の体へ入り込んだ部分だけを描かない計算を足す。長い砲身は自機を突き抜けるので、
 * そのままだと腰や胸に砲口だけが貼り付いて見える
 */
export function peephole(m: THREE.Material) {
  if (m.userData.peephole) return;
  m.userData.peephole = true;
  const was = m.onBeforeCompile;
  const key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => `${key}|peephole`;
  m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r);
    cut(sh);
  };
  // 傷が付くと、傷の分を足し直した材質に替わる（wounds.ts）。傷を足す前の手入れにも入れておく
  const { before } = m.userData as { before?: THREE.Material['onBeforeCompile'] };
  if (before) m.userData.before = (sh: Sh, r: THREE.WebGLRenderer) => {
    before.call(m, sh, r);
    cut(sh);
  };
}
type Sh = Parameters<THREE.Material['onBeforeCompile']>[0];
function cut(sh: Sh) {
  Object.assign(sh.uniforms, { peepBody: body.at, peepWide: body.wide });
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 peepAt;').replace('#include <project_vertex>', '#include <project_vertex>\npeepAt = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 peepAt; uniform vec3 peepBody; uniform float peepWide;').replace('#include <color_fragment>', `#include <color_fragment>
      if (distance(peepAt.xz, peepBody.xz) < peepWide && peepAt.y < peepBody.y + 10.0) discard;`);
}

const hidden = new WeakSet<EnemyView>();
const [way, to] = [new THREE.Vector3(), new THREE.Vector3()];
/** 自機の位置を知らせ、カメラと自機の間に入った敵を1体まるごと隠す。切れ端を残さない。敵の姿勢とカメラが決まったあとに、毎コマ呼ぶ */
export function peepAt(p: { x: number; y: number; z: number }, on: boolean, cam: THREE.Camera, list: EnemyView[], aimed: number | null) {
  body.at.value.set(p.x, p.y, p.z);
  body.wide.value = on ? WIDE : 0;
  way.set(p.x - cam.position.x, p.y + 4.6 - cam.position.y, p.z - cam.position.z);
  const long = way.length();
  way.divideScalar(long);
  for (const v of list) {
    const { enemy: e, mech } = v;
    const was = hidden.has(v);
    const size = enemyDef(e).radius * enemyDef(e).scale;
    to.set(e.pos.x - cam.position.x, 0, e.pos.z - cam.position.z);
    const flat = Math.hypot(way.x, way.z) || 1;
    const along = (to.x * way.x + to.z * way.z) / flat;
    const side = Math.abs(to.x * way.z - to.z * way.x) / flat;
    // 狙っている敵は、自機へ本当に重なった時だけ隠す。斬った瞬間に相手が消えると、手応えが無くなる
    const near = e.id === aimed ? size * (was ? 0.75 : 0.5) : size + (was ? NEAR.back : NEAR.hide);
    // 見上げるほど大きい敵は、画面の多くを占める。まるごと消すと、居なくなったように見える
    const hide = on && enemyDef(e).size !== 'large' && e.mode !== 'dead' && along < long - size * 0.5 && along > -size * 2 && side < near;
    if (!hide && !was) continue;
    // 途中で外装や切り口が増えるので、隠している間は毎コマかけ直す
    mech.root.traverse((o) => o.layers.set(hide ? VEILED : ACTOR));
    if (hide) hidden.add(v);
    else hidden.delete(v);
  }
}
