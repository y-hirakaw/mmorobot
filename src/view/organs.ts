import type { PilotType } from '../core/arts';
import type { Rig, Shape } from './frame';
import { cable, join, loft, move, rod, slab } from './sculpt';

/**
 * スキルを出す器官。タイプごとに決まっていて、装備を替えても付いたまま残る。
 * 遠くからでも何使いか分かるよう、機体の外へはみ出す形にし、灯の色もタイプの色にそろえる
 */
export const ORGANS: Record<PilotType, (r: Rig, S: Shape) => void> = {
  // 背中に浮かぶ輪。どこにもつながっていない
  gravity: (r) => {
    const R = 1.5;
    const y = 1.35;
    const z = -1.85;
    const n = 10;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2;
      const x = Math.sin(a) * R;
      const h = y + Math.cos(a) * R;
      if (i % 5 === 2) {
        r.glow('chest', [x, h, z], [0.2, 0.2, 0.14]);
        continue;
      }
      const w = ((Math.PI * 2 * R) / n) * 0.4;
      const part = join([slab(i % 2 ? 'main' : 'sub', [[-w, 0.15], [w, 0.15], [w * 0.82, -0.14], [-w * 0.82, -0.14]], 0.16), move(slab('metal', [[-w * 0.7, 0.04], [w * 0.7, 0.04], [w * 0.7, -0.04], [-w * 0.7, -0.04]], 0.05), 0, 0, -0.1, 0, Math.PI)]);
      r.add('chest', move(part, x, h, z, 0, 0, -a));
    }
  },
  // 肩から後ろへ伸びる放電の角。碍子を重ね、先端が光る
  thunder: (r) => {
    const horn = [
      rod('frame', [0.2, 0.3, -0.12], [0.62, 1.0, -0.62], 0.13, 0.1),
      rod('metal', [0.62, 1.0, -0.62], [0.7, 2.25, -0.95], 0.075, 0.03),
      ...[0, 1, 2, 3].map((i) => move(loft(i % 2 ? 'accent' : 'main', [{ y: -0.05, w: 0.42 - i * 0.05, f: 0.21 - i * 0.025 }, { y: 0.05, w: 0.34 - i * 0.05, f: 0.17 - i * 0.025 }], 12), 0.63 + i * 0.012, 1.12 + i * 0.2, -0.65 - i * 0.053, -0.25)),
      cable('dark', [0.2, 0.1, -0.2], [0.6, 0.95, -0.66], [0.12, -0.05, -0.2], 0.05),
    ];
    r.both('shoulder', ...horn);
    r.glow('shoulderL', [0.7, 2.3, -0.96], [0.17, 0.24, 0.17]);
    r.glow('shoulderR', [-0.7, 2.3, -0.96], [0.17, 0.24, 0.17]);
  },
  thermal: () => {},
  bulwark: () => {},
  tuner: () => {},
};
