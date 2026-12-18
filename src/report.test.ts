import { describe, expect, it } from 'vitest';
import { evaluate } from './evaluate.js';
import { mapToClauses } from './map.js';
import { renderAuditReport } from './report.js';
import { buildStatement } from './statement.js';
import { meta } from './meta.fixture.js';

const statement = buildStatement(
  evaluate(
    mapToClauses([
      {
        ruleId: 'image-alt',
        impact: 'critical',
        outcome: 'violation',
        criteria: ['1.1.1'],
        nodes: 1,
      },
    ]),
  ),
  meta,
);

describe('renderAuditReport', () => {
  it('renders markdown with the status, counts and a table of failures', () => {
    const text = renderAuditReport(statement);
    expect(text).toContain('# Accessibility audit: Example Srl');
    expect(text).toContain('Status: **partially-compliant**');
    expect(text).toContain('| 9.1.1.1 | Non-text Content | Automatic test failed (image-alt). |');
    expect(text).toContain('## Disproportionate burden\n\nNone.');
    expect(text).toContain('- 9.1.2.1 ');
    expect(text.endsWith('\n')).toBe(true);
  });

  it('escapes pipes and line breaks in table cells', () => {
    const odd = {
      ...statement,
      nonAccessible: {
        ...statement.nonAccessible,
        nonCompliant: [{ clause: '9.1.1.1', criterion: '1.1.1', title: 'a|b', reason: 'x\ny' }],
      },
    };
    expect(renderAuditReport(odd)).toContain('| 9.1.1.1 | a\\|b | x y |');
  });

  it('writes None for an empty unverified list', () => {
    expect(renderAuditReport({ ...statement, unverified: [] })).toContain('## Unverified\n\nNone.');
  });

  it('returns the statement as formatted JSON', () => {
    const text = renderAuditReport(statement, { format: 'json' });
    expect(JSON.parse(text)).toEqual(JSON.parse(JSON.stringify(statement)));
  });
});
