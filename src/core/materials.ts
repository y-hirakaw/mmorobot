import cfg from '../data/materials.json';
import { ENEMIES, type EnemyType } from './enemy';

/** 敵ごとの通常ドロップ。土地の等級で品が変わる。'crawler.1' のように書く */
export type MatId = `${EnemyType}.${number}`;
export type Mats = Partial<Record<MatId, number>>;
export const currency = cfg.currency;
export const money = (v: number) => `${v.toLocaleString('ja-JP')} ${currency}`;

const parse = (id: MatId) => {
  const [type, grade] = id.split('.');
  return { def: (ENEMIES[type as EnemyType] as (typeof ENEMIES)[EnemyType] | undefined)?.material, grade: Number(grade) };
};
export const isMat = (id: string): id is MatId => {
  const { def, grade } = parse(id as MatId);
  return !!def && grade in cfg.grades;
};
export const matOf = (type: EnemyType, grade: number): MatId => `${type}.${Math.min(grade, cfg.grades.length - 1)}`;
export const matName = (id: MatId) => parse(id).def!.names[parse(id).grade];
export const matPrice = (id: MatId) => Math.round(parse(id).def!.price * cfg.grades[parse(id).grade]);
export const matCount = (type: EnemyType) => ENEMIES[type].material.count;
export const matIds = (m: Mats) => (Object.keys(m) as MatId[]).filter((k) => m[k]! > 0).sort((a, b) => matPrice(b) - matPrice(a));
export const matTotal = (m: Mats) => matIds(m).reduce((v, k) => v + m[k]!, 0);
export const matValue = (m: Mats) => matIds(m).reduce((v, k) => v + m[k]! * matPrice(k), 0);
export function addMat(m: Mats, id: MatId, n: number) {
  m[id] = (m[id] ?? 0) + n;
  if (m[id]! <= 0) delete m[id];
}
