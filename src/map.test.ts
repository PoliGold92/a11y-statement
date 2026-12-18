import { describe, expect, it } from 'vitest';
import { bestPracticeFindings, mapToClauses } from './map.js';
import type { Finding } from './types.js';

const finding = (ruleId: string, outcome: Finding['outcome'], criteria: string[]): Finding => ({
  ruleId,
  impact: null,
  outcome,
  criteria,
  nodes: 1,
});

describe('mapToClauses', () => {
  it('returns every clause of the edition', () => {
    expect(mapToClauses([])).toHaveLength(55);
    expect(mapToClauses([], { standard: '3.2.1' })).toHaveLength(50);
  });

  it('marks clauses without rules as untested', () => {
    expect(mapToClauses([]).every((c) => c.auto === 'untested')).toBe(true);
  });

  it('ranks fail above review above auto-pass', () => {
    const clauses = mapToClauses([
      finding('a', 'pass', ['1.1.1']),
      finding('b', 'incomplete', ['1.1.1']),
      finding('c', 'violation', ['1.1.1']),
      finding('d', 'pass', ['1.4.3']),
      finding('e', 'incomplete', ['1.4.3']),
      finding('f', 'pass', ['2.4.2']),
    ]);
    const by = (clause: string): string | undefined =>
      clauses.find((c) => c.clause === clause)?.auto;
    expect(by('9.1.1.1')).toBe('fail');
    expect(by('9.1.4.3')).toBe('review');
    expect(by('9.2.4.2')).toBe('auto-pass');
    expect(clauses.find((c) => c.clause === '9.1.1.1')?.findings).toHaveLength(3);
  });

  it('ignores criteria that the edition does not contain', () => {
    const clauses = mapToClauses([finding('target-size', 'violation', ['2.5.8'])], {
      standard: '3.2.1',
    });
    expect(clauses.some((c) => c.auto === 'fail')).toBe(false);
    const v4 = mapToClauses([finding('target-size', 'violation', ['2.5.8'])]);
    expect(v4.find((c) => c.clause === '9.2.5.8')?.auto).toBe('fail');
  });

  it('applies overrides for rules without criterion tags', () => {
    const f = finding('region', 'violation', []);
    expect(mapToClauses([f]).some((c) => c.auto === 'fail')).toBe(false);
    const mapped = mapToClauses([f], { override: { region: ['1.3.1'] } });
    expect(mapped.find((c) => c.clause === '9.1.3.1')?.auto).toBe('fail');
  });
});

describe('bestPracticeFindings', () => {
  it('returns non-passing findings with no criterion', () => {
    const list = [
      finding('region', 'violation', []),
      finding('landmark', 'pass', []),
      finding('image-alt', 'violation', ['1.1.1']),
      finding('skip', 'incomplete', []),
    ];
    expect(bestPracticeFindings(list).map((f) => f.ruleId)).toEqual(['region', 'skip']);
    expect(
      bestPracticeFindings(list, { override: { region: ['1.3.1'] } }).map((f) => f.ruleId),
    ).toEqual(['skip']);
  });
});
