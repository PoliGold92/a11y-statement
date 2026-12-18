import {
  buildStatement,
  evaluate,
  mapToClauses,
  parseAxeResults,
  renderHtml,
} from '../../src/index.js';
import type { Locale, StandardVersion } from '../../src/index.js';
import { escapeHtml, query } from './dom.js';

const EXAMPLE = JSON.stringify(
  {
    violations: [
      { id: 'image-alt', impact: 'critical', tags: ['wcag2a', 'wcag111'], nodes: [{}, {}] },
      { id: 'label', impact: 'critical', tags: ['wcag2a', 'wcag131', 'wcag412'], nodes: [{}] },
    ],
    incomplete: [
      { id: 'color-contrast', impact: 'serious', tags: ['wcag2aa', 'wcag143'], nodes: [{}] },
    ],
    passes: [{ id: 'html-has-lang', tags: ['wcag2a', 'wcag311'], nodes: [{}] }],
  },
  null,
  2,
);

/**
 * The interactive demo: paste axe-core results, pick the standard and the language, and see
 * the status, the failing clauses and the generated statement. Everything runs in the browser
 * and nothing is sent anywhere.
 * Keep the contract: return an element, update an `aria-live` region, and handle the
 * `playground:load` event so other parts of the page can load an example.
 */
export function createPlayground(): HTMLElement {
  const root = document.createElement('div');
  root.className = 'playground pg-panel';
  root.innerHTML = `
    <div class="pg-controls">
      <div class="field">
        <label for="pg-input">axe-core results (JSON)</label>
        <textarea id="pg-input" class="pg-input" rows="14" spellcheck="false"></textarea>
      </div>
      <div class="pg-side">
        <div class="field">
          <label for="pg-standard">EN 301 549 edition</label>
          <select id="pg-standard">
            <option value="4.1.1">v4.1.1 (WCAG 2.2)</option>
            <option value="3.2.1">v3.2.1 (WCAG 2.1)</option>
          </select>
        </div>
        <div class="field">
          <label for="pg-locale">Statement language</label>
          <select id="pg-locale">
            <option value="en">English</option>
            <option value="it">Italiano</option>
          </select>
        </div>
        <div class="field">
          <label for="pg-profile">Statement layout</label>
          <select id="pg-profile">
            <option value="eu">EU model (2018/1523)</option>
            <option value="agid">AgID model (Italian)</option>
          </select>
        </div>
        <button type="button" class="btn btn-ghost" id="pg-example">Load the example</button>
        <button type="button" class="btn btn-primary" id="pg-download">Download HTML</button>
      </div>
    </div>
    <div class="pg-result" aria-live="polite" id="pg-out"></div>
    <iframe class="pg-preview" id="pg-preview" title="Preview of the generated accessibility statement" sandbox=""></iframe>`;

  const input = query<HTMLTextAreaElement>('#pg-input', root);
  const standard = query<HTMLSelectElement>('#pg-standard', root);
  const locale = query<HTMLSelectElement>('#pg-locale', root);
  const profile = query<HTMLSelectElement>('#pg-profile', root);
  const out = query<HTMLElement>('#pg-out', root);
  const preview = query<HTMLIFrameElement>('#pg-preview', root);
  let lastHtml = '';

  const run = (): void => {
    let data: unknown;
    try {
      data = JSON.parse(input.value);
    } catch {
      out.innerHTML = '<p class="pg-error">This is not valid JSON.</p>';
      preview.srcdoc = '';
      lastHtml = '';
      return;
    }
    const parsed = parseAxeResults(data);
    if (!parsed.ok) {
      out.innerHTML = `<p class="pg-error">${escapeHtml(parsed.error.message)}</p>`;
      preview.srcdoc = '';
      lastHtml = '';
      return;
    }
    const edition = standard.value as StandardVersion;
    const conformance = evaluate(mapToClauses(parsed.value, { standard: edition }), {
      standard: edition,
    });
    const statement = buildStatement(conformance, {
      entityName: 'Example Srl',
      scope: [{ name: 'Example shop', url: 'https://example.com', kind: 'website' }],
      preparedOn: new Date().toISOString().slice(0, 10),
      method: 'Automated tests with axe-core. No manual checks have been recorded.',
      feedbackUrl: 'https://example.com/accessibility-feedback',
      contactEmail: 'accessibility@example.com',
      enforcement: { name: 'AgID', url: 'https://www.agid.gov.it' },
      locale: locale.value as Locale,
    });
    const failing = conformance.failing
      .map((c) => `<li><code>${escapeHtml(c.clause)}</code> ${escapeHtml(c.title)}</li>`)
      .join('');
    out.innerHTML = `
      <p>Status: <strong>${escapeHtml(conformance.status)}</strong> · ${String(conformance.summary.fail)} failing, ${String(conformance.summary.unverified)} unverified of ${String(conformance.summary.total)} clauses.</p>
      ${failing === '' ? '' : `<ul class="pg-failing">${failing}</ul>`}
      <p class="pg-note">With axe-core results alone the status can never be "fully compliant": add manual checks to get there.</p>`;
    lastHtml = renderHtml(statement, {
      document: true,
      profile: profile.value === 'agid' ? 'agid' : 'eu',
    });
    preview.srcdoc = lastHtml;
  };

  input.value = EXAMPLE;
  input.addEventListener('input', run);
  standard.addEventListener('change', run);
  locale.addEventListener('change', run);
  profile.addEventListener('change', run);
  query<HTMLButtonElement>('#pg-example', root).addEventListener('click', () => {
    input.value = EXAMPLE;
    run();
  });
  query<HTMLButtonElement>('#pg-download', root).addEventListener('click', () => {
    if (lastHtml === '') return;
    const url = URL.createObjectURL(new Blob([lastHtml], { type: 'text/html' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'accessibility-statement.html';
    link.click();
    URL.revokeObjectURL(url);
  });
  root.addEventListener('playground:load', (event) => {
    input.value = (event as CustomEvent<string>).detail;
    run();
  });
  run();
  return root;
}
