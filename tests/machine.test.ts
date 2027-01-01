import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  BODY_OPTIONS, SHOP_ITEMS, createInventory, deriveStats, deserialize, dressUp, picksOf, starters, startPicks, equip, equipped, isOptional, itemDef, rollPart, setBody, SLOTS, startBody, unequip,
  type Body, type ItemId,
} from '../src/core/inventory';
import { makeRng } from '../src/core/math';
import { ENEMIES } from '../src/core/enemy';
import items from '../src/data/items';
import { GEAR, gearBase } from '../src/view/gear';
import spoils from '../src/data/spoils.json';
import { buildPlayer, buildStatue } from '../src/view/machine';
import { animateMech } from '../src/view/mechMotion';

const ids = Object.keys(items) as ItemId[];
const box = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o, true);

describe('素体と装備の形', () => {
  it('装備に書いた形が、その場所の形として用意されている', () => {
    for (const id of ids) {
      const { slot, gear } = itemDef(id);
      if (gear) expect(GEAR[slot], id).toHaveProperty(gearBase(gear));
    }
  });
  it('どの素体でも、足が地面に着いて立つ', () => {
    for (const build of Object.keys(BODY_OPTIONS.build)) for (const legs of Object.keys(BODY_OPTIONS.legs)) {
      const body = { ...startBody(), build, legs } as Body;
      const m = buildPlayer(body, {});
      const motion = { right: 0, forward: 0, walkSpeed: 16, grounded: true, boosting: false, pitch: 0 };
      for (let i = 0; i < 120; i++) animateMech(m, motion, 1 / 60);
      const b = box(m.root);
      expect(Math.abs(b.min.y), `${build} ${legs}`).toBeLessThan(0.25);
      expect(b.max.y).toBeGreaterThan(6);
      expect(b.max.y).toBeLessThan(9.5);
    }
  });
  it('腕の種類で形が変わり、武器の銃口の位置は変わらない', () => {
    const made = Object.keys(BODY_OPTIONS.arms).map((arms) => {
      const m = buildPlayer({ ...startBody(), arms } as Body, { armR: 'rifle', armL: 'cannon' });
      m.root.updateMatrixWorld(true);
      let n = 0;
      m.root.traverse((o) => (n += (o as THREE.Mesh).geometry?.attributes.position.count ?? 0));
      return { n, at: m.muzzleR.getWorldPosition(new THREE.Vector3()) };
    });
    expect(new Set(made.map((k) => k.n)).size).toBe(made.length);
    for (const k of made) expect(k.at.distanceTo(made[0].at)).toBeLessThan(0.01);
  });
  it('脚と頭には、その場所だけの数値がある（無いと、付けたとたんに止まる）', () => {
    for (const id of ids) {
      const d = itemDef(id);
      if (d.slot === 'legs') expect(d.legs, id).toBeDefined();
      if (d.slot === 'head') expect(d.head, id).toBeDefined();
    }
  });
  it('どの装備を付けても形が作れて、銃口は前にある', () => {
    for (const id of ids) {
      const { slot, gear } = itemDef(id);
      if (!gear) continue;
      const b = box(buildStatue(startBody(), { [slot]: gear }));
      expect(Number.isFinite(b.min.x + b.max.y), id).toBe(true);
      if (slot !== 'armR' && slot !== 'armL') continue;
      const m = buildPlayer(startBody(), { [slot]: gear });
      m.root.updateMatrixWorld(true);
      const p = (slot === 'armR' ? m.muzzleR : m.muzzleL).getWorldPosition(new THREE.Vector3());
      expect(p.z, id).toBeGreaterThan(2);
      expect(Math.sign(p.x), id).toBe(slot === 'armR' ? -1 : 1);
    }
  });
});

describe('増えた装備の場所', () => {
  it('肩などは空けられるが、武器と脚と頭は外せない', () => {
    const inv = createInventory();
    const hp = deriveStats(inv).maxHp;
    expect(unequip(inv, equipped(inv, 'waist')!)).toBe(true);
    expect(deriveStats(inv).maxHp).toBeLessThan(hp);
    expect(unequip(inv, equipped(inv, 'armR')!)).toBe(false);
  });
  it('給弾機は左腕だけ、弾帯は撃つ間隔だけを変える', () => {
    const inv = createInventory();
    const before = deriveStats(inv);
    for (const id of ['feeder', 'harness'] as ItemId[]) {
      const p = { ...rollPart(inv, id, makeRng(1)), roll: 0 };
      inv.parts.push(p);
      equip(inv, p);
    }
    const after = deriveStats(inv);
    expect(after.armL.damage).toBeGreaterThan(before.armL.damage);
    expect(after.armR.damage).toBe(before.armR.damage);
    expect(after.armR.interval).toBeLessThan(before.armR.interval);
  });
  it('街で始まる装備を除き、どの装備もどこかで手に入る', () => {
    const got = new Set<string>(createInventory().parts.map((p) => p.item));
    for (const t of Object.values(ENEMIES)) [...Object.values(t.drops.parts), ...t.drops.rare].forEach((i) => got.add(i));
    for (const s of [spoils.common, ...spoils.strong, ...spoils.own]) s.items.forEach((i) => got.add(i));
    // 店で売る物は、敵からは落ちない
    for (const i of SHOP_ITEMS) expect(got.has(i), i).toBe(false);
    expect(ids.filter((i) => !got.has(i) && !SHOP_ITEMS.includes(i))).toEqual([]);
  });
  it('素体が無かったころの保存も、持ち物を残して読める', () => {
    const { body: _, created: __, ...old } = createInventory();
    old.parts = old.parts.filter((p) => !isOptional(itemDef(p.item).slot));
    const { armR, armL, legs, head } = old.equip;
    const back = deserialize(JSON.stringify({ v: 1, inv: { ...old, money: undefined, junk: 9, equip: { armR, armL, legs, head } } }))!;
    expect(back.money).toBe(90);
    expect(back.body).toEqual(startBody());
    expect(back.created).toBe(false);
    expect(new Set(back.parts.map((p) => p.uid)).size).toBe(back.parts.length);
    expect(SLOTS.every((s) => Number.isFinite(back.equip[s]))).toBe(true);
  });
  it('最初に選んだ装備だけを持って始まり、標準品は必ず持っている', () => {
    const picks = { ...startPicks(), armR: 'rifle' as const, shoulder: null };
    const inv = createInventory(startBody(), picks);
    dressUp(inv, startBody(), picks);
    expect(picksOf(inv)).toEqual(picks);
    expect(inv.parts.some((p) => p.item === 'wings')).toBe(false);
    for (const i of ['rifle', 'cannon', 'head', 'legs']) expect(inv.parts.filter((p) => p.item === i)).toHaveLength(1);
    expect(deserialize(JSON.stringify({ v: 1, inv }))).toEqual(inv);
  });
  it('続きから機体を作り直しても、持ち物は減らない', () => {
    const inv = createInventory();
    inv.money = 5;
    const mine = { ...rollPart(inv, 'missileArm', makeRng(1)), level: 3 };
    inv.parts.push(mine);
    equip(inv, mine);
    const n = inv.parts.length;
    dressUp(inv, startBody(), { ...picksOf(inv), back: 'rack' });
    expect(equipped(inv, 'armR')).toBe(mine);
    expect(inv.parts).toHaveLength(n + 1);
    expect(inv.money).toBe(5);
  });
  it('最初に選べる装備は、どの場所にもあり、奪う大物は入らない', () => {
    for (const s of SLOTS) if (s !== 'focus') expect(starters(s).length, s).toBeGreaterThan(0);
    expect(starters('focus')).toEqual([]); // 触媒は狩りで見つける
    const all = SLOTS.flatMap(starters);
    for (const i of ['missileArm', 'howitzerArm', 'colossusArm', 'colossusLegs'] as const) expect(all).not.toContain(i);
    for (const s of SLOTS) if (startPicks()[s]) expect(starters(s)).toContain(startPicks()[s]);
  });
  it('腕を下ろしても、武器が地面に刺さらない', () => {
    for (const build of ['slim', 'heavy'] as const) for (const legs of ['human', 'reverse'] as const) for (const id of ids) {
      const { slot, gear } = itemDef(id);
      if (slot !== 'armR' && slot !== 'armL') continue;
      const o = buildStatue({ ...startBody(), build, legs }, { [slot]: gear });
      expect(box(o).min.y, `${build} ${legs} ${id}`).toBeGreaterThan(-0.06);
    }
  });
  it('構えると銃口が正面を向き、休めでは外れる', () => {
    const m = buildPlayer(startBody(), { armR: 'rifle', armL: 'cannon' });
    const facing = (aiming: boolean) => {
      for (let i = 0; i < 180; i++) animateMech(m, { right: 0, forward: 0, walkSpeed: 16, grounded: true, boosting: false, pitch: 0, aiming }, 1 / 60);
      m.root.updateMatrixWorld(true);
      return [m.muzzleR, m.muzzleL].map((o) => o.getWorldDirection(new THREE.Vector3()).z);
    };
    for (const z of facing(true)) expect(z).toBeGreaterThan(0.99);
    for (const z of facing(false)) expect(z).toBeLessThan(0.85);
  });
  it('外した場所は、読み直しても空のまま', () => {
    const inv = createInventory();
    unequip(inv, equipped(inv, 'waist')!);
    expect(deserialize(JSON.stringify({ v: 1, inv }))!.equip.waist).toBe(0);
  });
  it('知らない素体の値は選べない', () => {
    const inv = createInventory();
    expect(setBody(inv, 'head', 'x')).toBe(false);
    expect(setBody(inv, 'head', 'twin')).toBe(true);
  });
});
