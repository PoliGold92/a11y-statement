import { describe, expect, it } from 'vitest';
import { evaluate } from './evaluate.js';
import { mapToClauses } from './map.js';
import { buildStatement, statementJsonSchema, validateStatement } from './statement.js';
import { meta } from './meta.fixture.js';
import type { Exemption, Finding } from './types.js';

const violation = (criterion: string, ruleId = `rule-${criterion}`): Finding => ({
  ruleId,
  impact: 'serious',
  outcome: 'violation',
  criteria: [criterion],
  nodes: 1,
});

const exemption = (clause: string, kind: Exemption['kind'], alternative?: string): Exemption => ({
  clause,
  kind,
  reason: `Reason for ${clause}`,
  assessedOn: '2026-12-01',
  ...(alternative === undefined ? {} : { alternative }),
});

describe('buildStatement', () => {
  it('lists failing clauses with the failed rules as reason', () => {
    const conformance = evaluate(mapToClauses([violation('1.1.1', 'image-alt')]));
    const statement = buildStatement(conformance, meta);
    expect(statement.nonAccessible.nonCompliant).toEqual([
      {
        clause: '9.1.1.1',
        criterion: '1.1.1',
        title: 'Non-text Content',
        reason: 'Automatic test failed (image-alt).',
      },
    ]);
    expect(statement.status).toBe('partially-compliant');
    expect(statement.unverified).toHaveLength(54);
  });

  it('puts exemptions under their own kind and keeps the alternative', () => {
    const conformance = evaluate(
      mapToClauses([
        violation('1.1.1'),
        violation('1.4.3'),
        violation('2.4.7'),
        violation('1.2.2'),
      ]),
      {
        exemptions: [
          exemption('9.1.1.1', 'disproportionate-burden', 'Call us.'),
          exemption('9.1.4.3', 'out-of-scope'),
          exemption('9.2.4.7', 'not-yet-fixed'),
        ],
      },
    );
    const { nonAccessible } = buildStatement(conformance, meta);
    expect(nonAccessible.disproportionateBurden[0]).toMatchObject({
      clause: '9.1.1.1',
      reason: 'Reason for 9.1.1.1',
      alternative: 'Call us.',
    });
    expect(nonAccessible.outOfScope.map((i) => i.clause)).toEqual(['9.1.4.3']);
    expect(nonAccessible.nonCompliant.map((i) => i.clause)).toEqual(['9.1.2.2', '9.2.4.7']);
  });

  it('uses the manual note for a manual failure', () => {
    const conformance = evaluate(mapToClauses([]), {
      manual: { '9.2.4.7': { result: 'fail', assessedOn: '2026-12-01', note: 'No focus ring.' } },
    });
    expect(buildStatement(conformance, meta).nonAccessible.nonCompliant[0]?.reason).toBe(
      'No focus ring.',
    );
    const bare = evaluate(mapToClauses([]), {
      manual: { '9.2.4.7': { result: 'fail', assessedOn: '2026-12-01' } },
    });
    expect(buildStatement(bare, meta).nonAccessible.nonCompliant[0]?.reason).toBe(
      'Manual check failed.',
    );
  });

  it('includes lastReviewOn only when given', () => {
    const conformance = evaluate(mapToClauses([]));
    expect('lastReviewOn' in buildStatement(conformance, meta)).toBe(false);
    expect(buildStatement(conformance, { ...meta, lastReviewOn: '2026-11-01' }).lastReviewOn).toBe(
      '2026-11-01',
    );
  });

  it('is deterministic and JSON-safe', () => {
    const conformance = evaluate(mapToClauses([violation('1.1.1')]));
    const a = buildStatement(conformance, meta);
    expect(JSON.parse(JSON.stringify(a))).toEqual(a);
    expect(buildStatement(conformance, meta)).toEqual(a);
  });
});

describe('validateStatement', () => {
  const valid = buildStatement(evaluate(mapToClauses([violation('1.1.1')])), meta);

  it('accepts a built statement and a JSON round trip', () => {
    expect(validateStatement(valid).ok).toBe(true);
    expect(validateStatement(JSON.parse(JSON.stringify(valid))).ok).toBe(true);
  });

  it('rejects non-objects', () => {
    expect(validateStatement(null)).toEqual({
      ok: false,
      error: [{ path: '', message: 'Must be an object.' }],
    });
  });

  it('reports every problem with its path', () => {
    const broken = {
      schemaVersion: 2,
      standard: '1.0',
      status: 'great',
      locale: 'fr',
      entityName: '',
      scope: [{ name: 'x', url: '', kind: 'tv' }, 'oops'],
      enforcement: 'none',
      nonAccessible: { nonCompliant: [{ clause: '9.1.1.1' }], disproportionateBurden: 'x' },
      unverified: [1],
    };
    const result = validateStatement(broken);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    const paths = result.error.map((e) => e.path);
    expect(paths).toEqual(
      expect.arrayContaining([
        'schemaVersion',
        'standard',
        'status',
        'locale',
        'entityName',
        'preparedOn',
        'scope[0].url',
        'scope[0].kind',
        'scope[1]',
        'enforcement',
        'nonAccessible.nonCompliant[0].criterion',
        'nonAccessible.disproportionateBurden',
        'nonAccessible.outOfScope',
        'unverified[0]',
        'summary',
      ]),
    );
  });

  it('requires a non-empty scope and a nonAccessible object', () => {
    const result = validateStatement({ ...valid, scope: [], nonAccessible: null, enforcement: {} });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.map((e) => e.path)).toEqual(
      expect.arrayContaining(['scope', 'nonAccessible', 'enforcement.name', 'enforcement.url']),
    );
  });
});

describe('statementJsonSchema', () => {
  it('requires the same top-level fields that validateStatement checks', () => {
    const required = statementJsonSchema['required'] as string[];
    const statement = buildStatement(evaluate(mapToClauses([])), meta);
    for (const key of required) expect(statement).toHaveProperty(key);
    for (const key of required) {
      const copy = Object.fromEntries(Object.entries(statement).filter(([k]) => k !== key));
      expect(validateStatement(copy).ok).toBe(false);
    }
  });
});
