import { describe, expect, it } from 'vitest';
import type { Rec } from './adaptiveEngine';
import { coordinate } from './recommendationCoordinator';

const mk = (o: Partial<Rec> & Pick<Rec, 'id' | 'kind' | 'action'>): Rec => ({
  priority: 50,
  title: 't',
  body: 'b',
  actionLabel: 'a',
  ...o,
});
const up = mk({
  id: 'p1',
  kind: 'progress',
  exerciseId: 'chest-press',
  action: { type: 'weight', exerciseId: 'chest-press', weight: 40, reps: 10 },
});

describe('coordinator', () => {
  it('adds explanation and domain to every rec', () => {
    const r = coordinate([up])[0]!;
    expect(r.domain).toBe('progression');
    expect(r.why).toBeTruthy();
    expect(r.confidence).toBeTruthy();
  });
  it('repeated pain on an exercise blocks loading it and adds a safety rec first', () => {
    const out = coordinate([up], { painByExercise: { 'chest-press': 2 } });
    expect(out.find((r) => r.id === 'p1')).toBeUndefined();
    expect(out[0]!.domain).toBe('safety');
    expect(out[0]!.action.type).toBe('swap');
  });
  it('one pain event does not trigger the guardrail', () => {
    expect(coordinate([up], { painByExercise: { 'chest-press': 1 } }).some((r) => r.id === 'p1')).toBe(true);
  });
  it('a deload rec suppresses load increases and calorie cuts', () => {
    const dl = mk({ id: 'd', kind: 'deload', action: { type: 'deload', week: 5 } });
    const cut = mk({ id: 'c', kind: 'calories', action: { type: 'kcal', delta: -150 } });
    const out = coordinate([up, dl, cut]);
    expect(out.map((r) => r.id)).toEqual(['d']);
  });
  it('keeps one rec per exercise', () => {
    const a = mk({ id: 'a', kind: 'plateau', exerciseId: 'x', priority: 10, action: { type: 'swap', exerciseId: 'x' } });
    const b = mk({ id: 'b', kind: 'sfr', exerciseId: 'x', priority: 90, action: { type: 'swap', exerciseId: 'x' } });
    expect(coordinate([a, b])).toHaveLength(1);
  });
  it('overall weekly pain blocks all load increases', () => {
    const out = coordinate([up], { pain7: 3 });
    expect(out.some((r) => r.id === 'p1')).toBe(false);
    expect(out.some((r) => r.domain === 'safety')).toBe(true);
  });
});
