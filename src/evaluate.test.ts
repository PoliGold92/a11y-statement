import { describe, expect, it } from 'vitest';
import { evaluate } from './evaluate.js';
import { clauseCatalog } from './catalog.js';
import { mapToClauses } from './map.js';
import type { Exemption, Finding, ManualAssessment } from './types.js';

const violation = (criterion: string): Finding => ({
  ruleId: `rule-${criterion}`,
  impact: 'serious',
  outcome: 'violation',
  criteria: [criterion],
  nodes: 1,
});

const pass = (criterion: string): Finding => ({
  ...violation(criterion),
  outcome: 'pass',
  impact: null,
});

const manualPass: ManualAssessment = { result: 'pass', assessedOn: '2026-12-01' };

/** A manual result for every clause of 4.1.1. */
function allManual(result: ManualAssessment['result']): Record<string, ManualAssessment> {
  return Object.fromEntries(
    clauseCatalog('4.1.1').map((c) => [c.clause, { result, assessedOn: '2026-12-01' }]),
  );
}

describe('evaluate: the honesty contract', () => {
  it('never returns fully-compliant from automatic results alone', () => {
    const everything = clauseCatalog('4.1.1').map((c) => pass(c.criterion));
    const result = evaluate(mapToClauses(everything));
    expect(result.status).toBe('unverified');
    expect(result.summary.unverified).toBe(55);
  });

  it('returns unverified for an empty scan', () => {
    expect(evaluate(mapToClauses([])).status).toBe('unverified');
  });

  it('returns fully-compliant only when every clause has a manual pass or n/a', () => {
    const clauses = mapToClauses(clauseCatalog('4.1.1').map((c) => pass(c.criterion)));
    const manual = {
      ...allManual('pass'),
      '9.1.2.1': { result: 'not-applicable' as const, assessedOn: '2026-12-01' },
    };
    const result = evaluate(clauses, { manual });
    expect(result.status).toBe('fully-compliant');
    expect(result.summary).toMatchObject({
      pass: 54,
      notApplicable: 1,
      unverified: 0,
      manualChecks: 55,
    });
  });

  it('is partially-compliant when manual checks are incomplete', () => {
    const result = evaluate(mapToClauses([]), { manual: { '9.1.1.1': manualPass } });
    expect(result.status).toBe('partially-compliant');
    expect(result.unverified).toHaveLength(54);
  });

  it('a manual pass does not override an axe violation', () => {
    const clauses = mapToClauses([violation('1.1.1')]);
    const result = evaluate(clauses, { manual: { '9.1.1.1': manualPass } });
    expect(result.failing.map((c) => c.clause)).toEqual(['9.1.1.1']);
  });
});

describe('evaluate: failures', () => {
  it('is partially-compliant with a few failures and non-compliant above the ratio', () => {
    expect(evaluate(mapToClauses([violation('1.1.1')])).status).toBe('partially-compliant');
    const many = clauseCatalog('4.1.1')
      .slice(0, 30)
      .map((c) => violation(c.criterion));
    expect(evaluate(mapToClauses(many)).status).toBe('non-compliant');
    expect(evaluate(mapToClauses(many), { nonCompliantRatio: 0.9 }).status).toBe(
      'partially-compliant',
    );
  });

  it('counts a manual fail', () => {
    const result = evaluate(mapToClauses([]), {
      manual: { '9.2.4.7': { result: 'fail', assessedOn: '2026-12-01' } },
    });
    expect(result.failing.map((c) => c.clause)).toEqual(['9.2.4.7']);
  });

  it('removes a failure from failing when a valid exemption exists', () => {
    const exemption: Exemption = {
      clause: '9.1.1.1',
      kind: 'not-yet-fixed',
      reason: 'Legacy PDF archive, fix planned for Q1.',
      assessedOn: '2026-12-01',
    };
    const result = evaluate(mapToClauses([violation('1.1.1')]), { exemptions: [exemption] });
    expect(result.failing).toHaveLength(0);
    expect(result.exempted[0]?.exemption).toEqual(exemption);
    expect(result.status).toBe('partially-compliant');
    expect(result.summary).toMatchObject({ fail: 1, exempted: 1 });
  });

  it('ignores an exemption without a reason', () => {
    const exemption: Exemption = {
      clause: '9.1.1.1',
      kind: 'out-of-scope',
      reason: '   ',
      assessedOn: '2026-12-01',
    };
    const result = evaluate(mapToClauses([violation('1.1.1')]), { exemptions: [exemption] });
    expect(result.failing).toHaveLength(1);
    expect(result.exempted).toHaveLength(0);
  });

  it('ignores an exemption for a clause that does not fail', () => {
    const exemption: Exemption = {
      clause: '9.1.1.1',
      kind: 'out-of-scope',
      reason: 'x',
      assessedOn: '2026-12-01',
    };
    const result = evaluate(mapToClauses([]), { exemptions: [exemption] });
    expect(result.exempted).toHaveLength(0);
  });

  it('records the standard and handles an empty clause list', () => {
    expect(evaluate([], { standard: '3.2.1' }).standard).toBe('3.2.1');
    expect(evaluate([]).status).toBe('fully-compliant');
  });
});
