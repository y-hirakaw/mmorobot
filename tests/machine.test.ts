import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  BODY_OPTIONS, createInventory, deriveStats, deserialize, equip, equipped, isOptional, itemDef, rollPart, setBody, SLOTS, startBody, unequip,
  type Body, type ItemId,
} from '../src/core/inventory';
import { makeRng } from '../src/core/math';
import drops from '../src/data/drops.json';
import items from '../src/data/items.json';
import { GEAR } from '../src/view/gear';
import { buildPlayer, buildStatue } from '../src/view/machine';
import { animateMech } from '../src/view/mechMotion';

const ids = Object.keys(items) as ItemId[];
const box = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o);

describe('素体と装備の形', () => {
  it('装備に書いた形が、その場所の形として用意されている', () => {
    for (const id of ids) {
      const { slot, gear } = itemDef(id);
      if (gear) expect(GEAR[slot], id).toHaveProperty(gear);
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
    for (const t of Object.values(drops.enemies)) [...Object.values(t.parts), ...t.rare].forEach((i) => got.add(i));
    expect(ids.filter((i) => !got.has(i))).toEqual([]);
  });
  it('素体が無かったころの保存も、持ち物を残して読める', () => {
    const { body: _, kit: __, ...old } = createInventory();
    old.parts = old.parts.filter((p) => !isOptional(itemDef(p.item).slot));
    const { armR, armL, legs, head } = old.equip;
    const back = deserialize(JSON.stringify({ v: 1, inv: { ...old, junk: 9, equip: { armR, armL, legs, head } } }))!;
    expect(back.junk).toBe(9);
    expect(back.body).toEqual(startBody());
    expect(equipped(back, 'waist')).toBeDefined();
    expect(new Set(back.parts.map((p) => p.uid)).size).toBe(back.parts.length);
    expect(SLOTS.every((s) => Number.isFinite(back.equip[s]))).toBe(true);
  });
  it('初期の機体が変わっても、自分で選んだ物は残る', () => {
    const { kit: _, ...old } = createInventory();
    old.body = { ...startBody(), head: 'twin' };
    const mine = { ...rollPart(old as ReturnType<typeof createInventory>, 'missileArm', makeRng(1)) };
    old.parts.push(mine);
    old.equip.armR = mine.uid;
    const back = deserialize(JSON.stringify({ v: 1, inv: old }))!;
    expect(back.body.head).toBe('twin');
    expect(equipped(back, 'armR')!.item).toBe('missileArm');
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
