import type { Session, SessionBlock, SetLog, SlotState } from '../db/schema';

export type LiftBlock = Extract<SessionBlock, { type: 'lift' }>;

export function workSetsFor(sets: readonly SetLog[], blockIndex: number, slotIndex: number): SetLog[] {
  return sets
    .filter((s) => s.kind === 'work' && s.blockIndex === blockIndex && s.slotIndex === slotIndex)
    .sort((a, b) => a.setIndex - b.setIndex);
}

export function slotComplete(slot: SlotState, doneCount: number): boolean {
  return slot.skipped || slot.painStopped || doneCount >= slot.sets;
}

export function blockComplete(block: SessionBlock, blockIndex: number, sets: readonly SetLog[]): boolean {
  if (block.type === 'cardio') return block.done || !!block.skipped;
  return block.slots.every((sl, i) => slotComplete(sl, workSetsFor(sets, blockIndex, i).length));
}

/** Next incomplete position in `order` after `from` (wrapping), or -1 when all done. */
export function nextIncompleteCursor(block: LiftBlock, blockIndex: number, sets: readonly SetLog[], from: number): number {
  const n = block.order.length;
  for (let k = 1; k <= n; k++) {
    const c = (from + k) % n;
    const si = block.order[c]!;
    if (!slotComplete(block.slots[si]!, workSetsFor(sets, blockIndex, si).length)) return c;
  }
  return -1;
}

export function firstIncompleteBlock(s: Session, sets: readonly SetLog[], from = 0): number {
  for (let i = from; i < s.blocks.length; i++) if (!blockComplete(s.blocks[i]!, i, sets)) return i;
  return -1;
}

/** Moves the slot at `cursor` to the end of the order ("do the next one first"). */
export function moveToLater(block: LiftBlock, cursor: number): LiftBlock {
  const si = block.order[cursor];
  if (si === undefined) return block;
  const order = block.order.filter((_, i) => i !== cursor).concat(si);
  return { ...block, order, slots: block.slots.map((s, i) => (i === si ? { ...s, later: true } : s)) };
}

export function moveInOrder(block: LiftBlock, cursor: number, delta: -1 | 1): LiftBlock {
  const to = cursor + delta;
  if (to < 0 || to >= block.order.length) return block;
  const order = [...block.order];
  [order[cursor], order[to]] = [order[to]!, order[cursor]!];
  return { ...block, order };
}

export function updateSlot(s: Session, blockIndex: number, slotIndex: number, patch: Partial<SlotState>): Session {
  return {
    ...s,
    blocks: s.blocks.map((b, bi) =>
      bi !== blockIndex || b.type !== 'lift'
        ? b
        : { ...b, slots: b.slots.map((sl, si) => (si === slotIndex ? { ...sl, ...patch } : sl)) },
    ),
  };
}

export function replaceBlock(s: Session, blockIndex: number, block: SessionBlock): Session {
  return { ...s, blocks: s.blocks.map((b, i) => (i === blockIndex ? block : b)) };
}

export function totalWorkSets(sets: readonly SetLog[]): number {
  return sets.filter((s) => s.kind === 'work').length;
}
