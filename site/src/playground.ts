import { evaluate, mapToClauses, parseAxeResults } from '../../src/index.js';
import { escapeHtml, query } from './dom.js';

const EXAMPLE = JSON.stringify(
  {
    violations: [
      {
        id: 'image-alt',
        impact: 'critical',
        tags: ['wcag2a', 'wcag111'],
        nodes: [{}, {}],
      },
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
 * The interactive demo: paste axe-core results, see the status and the failing clauses.
 * Everything runs in the browser and nothing is sent anywhere.
 * Keep the contract: return an element, update an `aria-live` region, and handle the
 * `playground:load` event so other parts of the page can load an example.
 */
export function createPlayground(): HTMLElement {
  const root = document.createElement('div');
  root.className = 'playground';
  root.innerHTML = `
    <label class="pg-label" for="pg-input">axe-core results (JSON)</label>
    <textarea id="pg-input" class="pg-input" rows="12" spellcheck="false"></textarea>
    <div class="pg-result" aria-live="polite" id="pg-out"></div>`;

  const input = query<HTMLTextAreaElement>('#pg-input', root);
  const out = query<HTMLElement>('#pg-out', root);

  const run = (): void => {
    let data: unknown;
    try {
      data = JSON.parse(input.value);
    } catch {
      out.innerHTML = '<p>This is not valid JSON.</p>';
      return;
    }
    const parsed = parseAxeResults(data);
    if (!parsed.ok) {
      out.innerHTML = `<p>${escapeHtml(parsed.error.message)}</p>`;
      return;
    }
    const result = evaluate(mapToClauses(parsed.value));
    const failing = result.failing.map(
      (c) => `<li><code>${escapeHtml(c.clause)}</code> ${escapeHtml(c.title)}</li>`,
    );
    out.innerHTML = `
      <p>Status: <strong>${escapeHtml(result.status)}</strong> (EN 301 549 v${escapeHtml(result.standard)})</p>
      <p>${String(result.summary.fail)} failing, ${String(result.summary.unverified)} unverified of ${String(result.summary.total)} clauses.</p>
      <ul>${failing.join('')}</ul>`;
  };

  input.value = EXAMPLE;
  input.addEventListener('input', run);
  root.addEventListener('playground:load', (event) => {
    input.value = (event as CustomEvent<string>).detail;
    run();
  });
  run();
  return root;
}
