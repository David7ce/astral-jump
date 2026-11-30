import type { LevelDef } from '../types';
import { parseTemplate } from './level';

const WIDTH = 66;
const PIT: readonly [number, number] = [31, 38];
const WALLS: ReadonlyArray<readonly [number, number]> = [[20, 22], [48, 51]];
const STEP: readonly [number, number] = [10, 11];
const MARKS: Record<number, string> = { 3: 'P', 16: 'S', 27: 'p', 29: 'S', 44: 'p', 46: 'S', 60: 'D' };

const within = (x: number, [a, b]: readonly [number, number]): boolean => x >= a && x <= b;

function cell(x: number, y: number): string {
  if (y >= 16) return within(x, PIT) ? '.' : '#';
  if (WALLS.some((wall) => within(x, wall))) return 'W';
  if (y >= 14 && within(x, STEP)) return '#';
  return (y === 15 && MARKS[x]) || '.';
}

/** The room of the lessons: it belongs to no chapter, so it counts for nothing. */
export const TUTORIAL: LevelDef = {
  id: 'T',
  name: { es: 'Aprende a salir del cuerpo', en: 'Learning to leave the body' },
  map: parseTemplate(
    Array.from({ length: 20 }, (_, y) =>
      Array.from({ length: WIDTH }, (_, x) => cell(x, y)).join('')
    ).join('\n')
  ),
  objects: [],
};
