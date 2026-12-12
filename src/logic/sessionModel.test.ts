import { describe, expect, it } from 'vitest';
import type { Session, SetLog, SlotState } from '../db/schema';
import { blockComplete, firstIncompleteBlock, moveInOrder, moveToLater, nextIncompleteCursor, type LiftBlock } from './sessionModel';

const slot = (id: string, sets = 2): SlotState => ({
  exerciseId: id,
  position: 0,
  baseSets: sets,
  sets,
  reps: [10, 12],
  effort: '1-2',
  heavy: false,
  useAlt: false,
  skipped: false,
  later: false,
  painStopped: false,
  learnDone: true,
  honesty: false,
  honestyEligible: false,
});
const block = (): LiftBlock => ({ type: 'lift', label: 'main', slots: [slot('a'), slot('b'), slot('c')], order: [0, 1, 2] });
const set = (slotIndex: number, setIndex: number): SetLog => ({
  id: `${slotIndex}-${setIndex}`,
  sessionId: 's',
  date: '2026-12-01',
  exerciseId: 'x',
  slotExerciseId: 'x',
  blockIndex: 0,
  slotIndex,
  setIndex,
  weight: 10,
  reps: 10,
  isAlternative: false,
  kind: 'work',
  timestamp: 0,
});

describe('session model', () => {
  it('finds the next incomplete exercise, wrapping around', () => {
    const b = block();
    expect(nextIncompleteCursor(b, 0, [set(0, 0), set(0, 1)], 0)).toBe(1);
    expect(nextIncompleteCursor(b, 0, [set(1, 0), set(1, 1), set(2, 0), set(2, 1)], 2)).toBe(0);
    expect(
      nextIncompleteCursor(
        b,
        0,
        [0, 1, 2].flatMap((i) => [set(i, 0), set(i, 1)]),
        0,
      ),
    ).toBe(-1);
  });
  it('skipped / pain-stopped slots count as complete', () => {
    const b = block();
    b.slots[1] = { ...b.slots[1]!, skipped: true };
    b.slots[2] = { ...b.slots[2]!, painStopped: true };
    expect(blockComplete(b, 0, [set(0, 0), set(0, 1)])).toBe(true);
  });
  it('"later" moves the exercise to the end and flags it', () => {
    const b = moveToLater(block(), 0);
    expect(b.order).toEqual([1, 2, 0]);
    expect(b.slots[0]!.later).toBe(true);
  });
  it('reorders within bounds', () => {
    expect(moveInOrder(block(), 0, 1).order).toEqual([1, 0, 2]);
    expect(moveInOrder(block(), 0, -1).order).toEqual([0, 1, 2]);
  });
  it('first incomplete block skips finished cardio', () => {
    const s = {
      blocks: [block(), { type: 'cardio', label: 'post', done: true }],
    } as unknown as Session;
    const all = [0, 1, 2].flatMap((i) => [set(i, 0), set(i, 1)]);
    expect(firstIncompleteBlock(s, all)).toBe(-1);
    expect(firstIncompleteBlock(s, [])).toBe(0);
  });
});
