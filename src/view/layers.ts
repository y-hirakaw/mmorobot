import * as THREE from 'three';

/**
 * 描き分けのための層。どれにも入れない物（層0）は地形や建物。
 * MARKS はドローンの映像だけに写る目印、MAIN_ONLY は主画面だけに出す粒、
 * ACTOR は機体や弾などの動く物、GLOW は奥行きを書かない空と光の柱。
 */
export const MARKS = 1;
export const MAIN_ONLY = 2;
export const ACTOR = 3;
export const GLOW = 4;
/** 影を落とすだけで、どの画面にも描かない粗い形（view/lump.ts） */
export const SHADE = 7;

/** 中の部品までまとめて「動く物」にする */
export function asActor<T extends THREE.Object3D>(o: T): T {
  o.traverse((c) => c.layers.set(ACTOR));
  return o;
}

export const maskOf = (...layers: number[]) => layers.reduce((m, l) => m | (1 << l), 0);

/** 粒を別の画面に描くとき、手前の物に隠れるかを調べるための奥行き */
export const particleDepth = {
  map: { value: null as THREE.Texture | null },
  on: { value: false },
  /** 動く物だけを描いた絵。不透明な所が、機体や敵や弾 */
  actors: { value: null as THREE.Texture | null },
};
/** 粒のシェーダーの main の先頭に入れる */
export const PARTICLE_DEPTH_HEAD = 'uniform sampler2D sceneDepth; uniform bool useDepth;';
/** 透ける水などを、機体のあとから重ねる。MAIN_ONLY の層に置き、手前の物には隠れるようにする */
export function overlay<T extends THREE.Material>(m: T): T {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { sceneDepth: particleDepth.map, useDepth: particleDepth.on });
    s.fragmentShader = s.fragmentShader.replace('void main() {', `${PARTICLE_DEPTH_HEAD}\nvoid main() {\n${PARTICLE_DEPTH_TEST}`);
  };
  return m;
}
export const PARTICLE_DEPTH_TEST = 'if (useDepth && gl_FragCoord.z > texelFetch(sceneDepth, ivec2(gl_FragCoord.xy) * 2, 0).r) discard;';
