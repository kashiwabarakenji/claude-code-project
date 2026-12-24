import {hull} from './hull.ts';
import type {Polyhedron, Vec3} from './polyhedra.ts';

export type Word = readonly number[];
export const permutations = (n: number): Word[] =>
  n === 0 ? [[]] : permutations(n - 1).flatMap((w) => Array.from({length: n}, (_, i) => [...w.slice(0, i), n, ...w.slice(i)]));

export const WORDS: readonly Word[] = permutations(4).sort((a, b) => Number(a.join('')) - Number(b.join('')));
/** 並び w での数 1, 2, 3, 4 の位置を座標にして、和が一定の 3 次元の空間に写す */
export const place = (w: Word): Vec3 => {
  const [a, b, c, d] = [1, 2, 3, 4].map((k) => w.indexOf(k) + 1);
  return [(a + b - c - d) / 2, (a - b - c + d) / 2, (a - b + c - d) / 2];
};
export const PERMUTOHEDRON: Polyhedron = hull(WORDS.map(place));

/** 大小が逆になっている組の数 */
export const inversions = (w: Word) => w.reduce((s, x, i) => s + w.slice(i + 1).filter((y) => y < x).length, 0);
export const indexOfWord = (w: Word) => WORDS.findIndex((x) => x.join() === w.join());
/** 辺の両端の並びで、入れ替わっている位置（0, 1, 2 = 左から何番目の隣どうしか） */
export const swapAt = (a: Word, b: Word) => a.findIndex((x, i) => x !== b[i]);

/** 左から順に、逆順の隣どうしを入れ替えていく（バブルソート） */
export const bubble = (w: Word): Word[] => {
  const steps: Word[] = [w];
  for (let sorted = false; !sorted; ) {
    sorted = true;
    for (let i = 0; i + 1 < w.length; i++) {
      const now = steps[steps.length - 1];
      if (now[i] > now[i + 1]) {
        steps.push([...now.slice(0, i), now[i + 1], now[i], ...now.slice(i + 2)]);
        sorted = false;
      }
    }
  }
  return steps;
};
