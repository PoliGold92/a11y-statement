import { describe, expect, it } from 'vitest';
import { evaluate } from './evaluate.js';
import { renderHtml } from './html.js';
import { mapToClauses } from './map.js';
import { buildStatement, validateStatement } from './statement.js';
import type { StatementMeta } from './statement.js';
import { meta } from './meta.fixture.js';
import type { Finding } from './types.js';

const violation: Finding = {
  ruleId: 'image-alt',
  impact: 'critical',
  outcome: 'violation',
  criteria: ['1.1.1'],
  nodes: 1,
};

function agid(overrides: Partial<StatementMeta> = {}, findings: readonly Finding[] = [violation]) {
  const statement = buildStatement(evaluate(mapToClauses(findings)), { ...meta, ...overrides });
  return renderHtml(statement, { profile: 'agid' });
}

describe('renderHtml with the AgID profile', () => {
  it('follows the sections of the AgID model, in Italian', () => {
    const html = agid();
    expect(html).toContain('<article lang="it">');
    const order = [
      'Dichiarazione di accessibilità',
      'si impegna a rendere accessibile il proprio sito web, conformemente alla legge 9 gennaio 2004, n. 4',
      'Stato di conformità',
      'Contenuti non accessibili',
      'Inosservanza della legge 9 gennaio 2004, n. 4',
      'Onere sproporzionato',
      'Redazione della dichiarazione di accessibilità',
      'Modalità di invio delle segnalazioni e recapiti del soggetto erogatore',
      'Modalità di invio delle segnalazioni all’AgID',
    ].map((text) => html.indexOf(text));
    expect(order.every((position) => position >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(html).toContain('trenta giorni');
    expect(html).toContain('appendice A della norma UNI CEI EN 301549');
  });

  it('uses the model wording for each conformance option', () => {
    expect(agid()).toContain('<strong>Parzialmente conforme</strong>');
    const none = agid({}, []);
    expect(none).toContain('<strong>Non ancora verificato</strong>');
    expect(none).toContain('solo dopo una valutazione');
    expect(none).not.toContain('pienamente conformi');
  });

  it('never calls an unverified evaluation compliant', () => {
    const statement = buildStatement(evaluate(mapToClauses([])), meta);
    const html = renderHtml(statement, { profile: 'agid' });
    expect(html).not.toContain('<strong>Conforme</strong>');
    expect(html).toContain('Requisiti non ancora verificati');
  });

  it('shows the full and the non-compliant wording', () => {
    const base = buildStatement(evaluate(mapToClauses([violation])), meta);
    const full = renderHtml(
      { ...base, status: 'fully-compliant', unverified: [] },
      { profile: 'agid' },
    );
    expect(full).toContain('<strong>Conforme</strong>');
    expect(full).toContain('sono pienamente conformi');
    const non = renderHtml({ ...base, status: 'non-compliant' }, { profile: 'agid' });
    expect(non).toContain('<strong>Non conforme</strong>');
    expect(non).toContain('non sono conformi');
  });

  it('names apps and mixed scopes', () => {
    const app = agid({ scope: [{ name: 'App', url: 'https://example.com/app', kind: 'app' }] });
    expect(app).toContain('la propria applicazione mobile');
    const both = agid({
      scope: [
        { name: 'Shop', url: 'https://example.com', kind: 'website' },
        { name: 'App', url: 'https://example.com/app', kind: 'app' },
      ],
    });
    expect(both).toContain('il proprio sito web e la propria applicazione mobile');
  });

  it('lists exemptions with their alternative and the review date', () => {
    const statement = buildStatement(
      evaluate(mapToClauses([violation]), {
        exemptions: [
          {
            clause: '9.1.1.1',
            kind: 'disproportionate-burden',
            reason: 'Archive of scanned documents.',
            assessedOn: '2026-12-01',
            alternative: 'Ask the office for a text copy.',
          },
        ],
      }),
      { ...meta, lastReviewOn: '2027-01-10' },
    );
    const html = renderHtml(statement, { profile: 'agid' });
    expect(html).toContain('Archive of scanned documents.');
    expect(html).toContain('Alternativa accessibile: Ask the office for a text copy.');
    expect(html).toContain('riesaminata da ultimo il <time datetime="2027-01-10">');
  });

  it('adds the information sections only for the facts given', () => {
    expect(agid()).not.toContain('Informazioni sul sito');
    const html = agid({
      agid: {
        publishedOn: '2025-03-01',
        usabilityTested: false,
        cms: 'WordPress',
        mobileOs: ['android', 'ios'],
        employeesWithDisabilities: 2,
        workstationsForEmployeesWithDisabilities: 1,
      },
    });
    expect(html).toContain('Data di pubblicazione');
    expect(html).toContain('Test di usabilità effettuati: no');
    expect(html).toContain('CMS utilizzato: WordPress');
    expect(html).toContain('Android, iOS');
    expect(html).toContain('Numero di dipendenti con disabilità: 2');
    expect(html).toContain('Numero di postazioni di lavoro per dipendenti con disabilità: 1');
    expect(agid({ agid: { usabilityTested: true } })).toContain('effettuati: sì');
    expect(agid({ agid: { employeesWithDisabilities: 0 } })).not.toContain('Informazioni sul sito');
  });

  it('escapes text and only links http(s) addresses', () => {
    const html = agid({
      entityName: '<script>x</script>',
      feedbackUrl: 'javascript:alert(1)',
      agid: { cms: '<b>CMS</b>' },
    });
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('href="javascript:');
    expect(html).toContain('&lt;b&gt;CMS&lt;/b&gt;');
  });

  it('returns a full Italian page when asked', () => {
    const statement = buildStatement(evaluate(mapToClauses([violation])), meta);
    const page = renderHtml(statement, { profile: 'agid', document: true });
    expect(page.startsWith('<!doctype html>')).toBe(true);
    expect(page).toContain('<html lang="it">');
    expect(page).toContain('<title>Dichiarazione di accessibilità - Example Srl</title>');
  });

  it('carries the AgID facts through a JSON round trip and validates them', () => {
    const statement = buildStatement(evaluate(mapToClauses([violation])), {
      ...meta,
      agid: { cms: 'Drupal', mobileOs: ['ios'], employeesWithDisabilities: 3 },
    });
    const checked = validateStatement(JSON.parse(JSON.stringify(statement)));
    expect(checked.ok).toBe(true);
  });

  it('reports invalid AgID facts with their path', () => {
    const statement = buildStatement(evaluate(mapToClauses([violation])), meta);
    const errors = (agidValue: unknown) => {
      const checked = validateStatement({ ...statement, agid: agidValue });
      return checked.ok ? [] : checked.error.map((e) => e.path);
    };
    expect(errors('x')).toEqual(['agid']);
    expect(
      errors({
        publishedOn: 1,
        cms: 2,
        usabilityTested: 'yes',
        mobileOs: ['windows'],
        employeesWithDisabilities: -1,
        workstationsForEmployeesWithDisabilities: 1.5,
      }),
    ).toEqual([
      'agid.publishedOn',
      'agid.cms',
      'agid.usabilityTested',
      'agid.mobileOs',
      'agid.employeesWithDisabilities',
      'agid.workstationsForEmployeesWithDisabilities',
    ]);
    expect(errors({ mobileOs: 'ios' })).toEqual(['agid.mobileOs']);
  });
});
