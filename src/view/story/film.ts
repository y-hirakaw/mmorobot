import * as THREE from 'three';
import { ACTOR, GLOW, MAIN_ONLY, maskOf } from '../layers';

export type P3 = [number, number, number];
/** カメラの置き方。drift は、写している間に少しずつ動く速さ（m/秒） */
export interface Shot { from: P3; to: P3; drift?: P3; fov?: number }
/** 話の舞台。shots と cue の名前は data/story.json から選ぶ */
export interface StorySet {
  scene: THREE.Scene;
  shots: Record<string, () => Shot>;
  cues: Record<string, () => void>;
  update(dt: number, time: number): void;
  dispose(): void;
}

/** ずっと動き続けて、行き過ぎないようにする秒数 */
const DRIFT_MAX = 14;
/** 縦長の画面で、横に確保する画角（度） */
const SIDE = 40;

/** 話を写すカメラ。上下の帯に隠れない所の真ん中へ、狙った物を置く */
export class Film {
  readonly camera = new THREE.PerspectiveCamera(38, 1, 0.08, 900);
  private age = 0;
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor() {
    this.camera.layers.mask = maskOf(0, MAIN_ONLY, ACTOR, GLOW);
  }

  cut() {
    this.age = 0;
  }

  aim(s: Shot, dt: number, bands: { top: number; low: number }) {
    this.age += dt;
    const { camera } = this;
    const W = innerWidth;
    const H = innerHeight;
    const t = this.calm ? 0 : Math.min(DRIFT_MAX, this.age);
    const at = s.from.map((v, i) => v + (s.drift?.[i] ?? 0) * t);
    camera.position.set(at[0], at[1], at[2]);
    camera.up.set(0, 1, 0);
    camera.lookAt(...s.to);
    const open = Math.max(H * 0.3, H - bands.top - bands.low);
    // 開いている所の高さで画角を決め、縦長では横が狭くなりすぎないように広げる
    const half = Math.max(Math.tan((((s.fov ?? 38) / 2) * Math.PI) / 180), (Math.tan(((SIDE / 2) * Math.PI) / 180) * open) / W);
    camera.fov = Math.min(100, (Math.atan((half * H) / open) * 360) / Math.PI);
    camera.aspect = W / H;
    camera.setViewOffset(W, H, 0, (bands.low - bands.top) / 2, W, H);
    camera.updateProjectionMatrix();
  }
}
