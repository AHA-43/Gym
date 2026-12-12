import { describe, expect, it } from 'vitest';
import { SCENARIOS, runScenario } from './scenarios';

describe('smart engine scenarios', () => {
  for (const sc of SCENARIOS) {
    it(`${sc.id}: produces ${sc.expects}`, () => {
      const ids = runScenario(sc).map((r) => r.id);
      expect(ids.some((id) => id.startsWith(sc.expects))).toBe(true);
    });
  }
  it('plateau with easy effort offers a weight raise; with max effort a decision', () => {
    const easy = runScenario(SCENARIOS.find((s) => s.id === 'plateau-easy')!).find((r) => r.id === 'plateau:hip-thrust')!;
    expect(easy.action).toMatchObject({ type: 'weight', weight: 45 });
    const hard = runScenario(SCENARIOS.find((s) => s.id === 'plateau-hard')!).find((r) => r.id === 'plateau:chest-press')!;
    expect(['extra-set', 'swap', 'weight']).toContain(hard.action.type);
  });
  it('a calm scenario with nothing to say stays quiet', () => {
    const sc = SCENARIOS.find((s) => s.id === 'progress-ready')!;
    const { data, ctx } = sc.build();
    expect(runScenario({ ...sc, build: () => ({ data: { ...data, sets: [] }, ctx }) }).filter((r) => r.kind !== 'mobility')).toHaveLength(
      0,
    );
  });
});
