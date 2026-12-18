import axe from 'axe-core';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { evaluate } from './evaluate.js';
import { renderHtml } from './html.js';
import { mapToClauses } from './map.js';
import { meta } from './meta.fixture.js';
import { parseAxeResults } from './parse.js';
import { buildStatement } from './statement.js';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function audit(html: string): Promise<axe.AxeResults> {
  const dom = new JSDOM(html, { runScripts: 'outside-only' });
  dom.window.eval(axe.source);
  const run = dom.window as unknown as { axe: typeof axe };
  return run.axe.run(dom.window.document.documentElement, {
    runOnly: { type: 'tag', values: TAGS },
  });
}

describe('the generated statement is itself accessible', () => {
  const failing = evaluate(
    mapToClauses([
      {
        ruleId: 'image-alt',
        impact: 'critical',
        outcome: 'violation',
        criteria: ['1.1.1'],
        nodes: 1,
      },
    ]),
    {
      exemptions: [
        {
          clause: '9.1.1.1',
          kind: 'disproportionate-burden',
          reason: 'Too costly.',
          assessedOn: '2026-12-01',
          alternative: 'Call us.',
        },
      ],
    },
  );

  it.each(['en', 'it'] as const)('has no axe violations (%s)', async (locale) => {
    const statement = buildStatement(failing, { ...meta, locale, lastReviewOn: '2026-11-01' });
    const results = await audit(renderHtml(statement, { document: true }));
    expect(results.violations.map((v) => v.id)).toEqual([]);
    expect(results.passes.length).toBeGreaterThan(0);
  });

  it('can be fed back into the library without failing clauses', async () => {
    const statement = buildStatement(failing, meta);
    const parsed = parseAxeResults(await audit(renderHtml(statement, { document: true })));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(evaluate(mapToClauses(parsed.value)).failing).toEqual([]);
  });
});
