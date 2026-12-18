import { describe, expect, it } from 'vitest';
import { evaluate } from './evaluate.js';
import { escapeHtml, renderHtml } from './html.js';
import { stringsFor } from './i18n.js';
import { mapToClauses } from './map.js';
import { buildStatement } from './statement.js';
import { meta } from './meta.fixture.js';
import type { Finding } from './types.js';

const violation: Finding = {
  ruleId: 'image-alt',
  impact: 'critical',
  outcome: 'violation',
  criteria: ['1.1.1'],
  nodes: 1,
};

const statement = buildStatement(evaluate(mapToClauses([violation])), meta);

describe('escapeHtml', () => {
  it('escapes the five special characters', () => {
    expect(escapeHtml(`<a href="x">&'`)).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&#39;');
  });
});

describe('renderHtml', () => {
  it('renders headings in order, a captioned table and the language', () => {
    const html = renderHtml(statement);
    expect(html).toContain('<article lang="en">');
    expect(html.indexOf('<h1>')).toBeLessThan(html.indexOf('<h2>'));
    expect(html).toContain('<caption>Non-compliance with the requirements</caption>');
    expect(html).toContain('<th scope="row">9.1.1.1</th>');
    expect(html).toContain('Partially compliant');
    expect(html).toContain('<a href="https://example.com">Shop</a>');
    expect(html).toContain('mailto:accessibility@example.com');
  });

  it('shows "None." for empty sections', () => {
    expect(renderHtml(statement)).toContain('<p>None.</p>');
  });

  it('adds the alternative column only when there is an alternative', () => {
    const withAlt = buildStatement(
      evaluate(mapToClauses([violation]), {
        exemptions: [
          {
            clause: '9.1.1.1',
            kind: 'disproportionate-burden',
            reason: 'Too costly.',
            assessedOn: '2026-12-01',
            alternative: 'Call us.',
          },
        ],
      }),
      meta,
    );
    const html = renderHtml(withAlt);
    expect(html).toContain('Accessible alternative');
    expect(html).toContain('Call us.');
    expect(renderHtml(statement)).not.toContain('Accessible alternative');
  });

  it('renders the Italian text', () => {
    const html = renderHtml({ ...statement, locale: 'it' });
    expect(html).toContain('<article lang="it">');
    expect(html).toContain('Dichiarazione di accessibilità');
    expect(html).toContain('Parzialmente conforme');
  });

  it('lists unverified clauses, or none when every clause is checked', () => {
    expect(renderHtml(statement)).toContain('<ul><li><strong>9.1.2.1</strong>');
    const all = Object.fromEntries(
      statement.unverified
        .concat(statement.nonAccessible.nonCompliant)
        .map((c) => [c.clause, { result: 'pass' as const, assessedOn: '2026-12-01' }]),
    );
    const done = buildStatement(evaluate(mapToClauses([]), { manual: all }), meta);
    expect(renderHtml(done)).toContain('Fully compliant');
    expect(done.unverified).toHaveLength(0);
  });

  it('escapes every user supplied text', () => {
    const hostile = '<script>alert(1)</script>';
    const html = renderHtml({
      ...statement,
      entityName: hostile,
      method: hostile,
      preparedOn: hostile,
      lastReviewOn: hostile,
      contactEmail: hostile,
      scope: [{ name: hostile, url: 'https://x.test/?a="b"', kind: 'app' }],
      enforcement: { name: hostile, url: hostile },
    });
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('href="https://x.test/?a=&quot;b&quot;"');
  });

  it('does not turn javascript: or data: addresses into links', () => {
    const html = renderHtml({
      ...statement,
      feedbackUrl: 'javascript:alert(1)',
      enforcement: { name: 'Body', url: 'data:text/html,x' },
      scope: [{ name: 'Shop', url: 'javascript:void(0)', kind: 'website' }],
    });
    expect(html).not.toContain('href="javascript');
    expect(html).not.toContain('href="data');
  });

  it('returns a complete page on request', () => {
    const page = renderHtml(statement, { document: true });
    expect(page.startsWith('<!doctype html>')).toBe(true);
    expect(page).toContain('<html lang="en">');
    expect(page).toContain('<title>Accessibility statement - Example Srl</title>');
    expect(page).toContain('<main>');
  });

  it('is deterministic', () => {
    expect(renderHtml(statement)).toBe(renderHtml(statement));
  });

  it('includes the last review date when given', () => {
    const html = renderHtml({ ...statement, lastReviewOn: '2026-11-01' });
    expect(html).toContain('<time datetime="2026-11-01">2026-11-01</time>');
  });
});

describe('stringsFor', () => {
  it('has a text for every status in both languages', () => {
    for (const locale of ['en', 'it'] as const) {
      const s = stringsFor(locale);
      for (const status of [
        'fully-compliant',
        'partially-compliant',
        'non-compliant',
        'unverified',
      ] as const) {
        expect(s.status[status].length).toBeGreaterThan(0);
        expect(s.statusText[status].length).toBeGreaterThan(0);
      }
      expect(s.clauseTableCaption('x')).toBe('x');
    }
  });
});
