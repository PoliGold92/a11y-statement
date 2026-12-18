import { stringsFor } from './i18n.js';
import type { Strings } from './i18n.js';
import type { NonAccessibleItem, Statement, UnverifiedItem } from './statement.js';

/** Options for {@link renderHtml}. */
export interface RenderOptions {
  /**
   * Statement layout. `'eu'` follows the model of Implementing Decision (EU) 2018/1523.
   * Defaults to `'eu'`.
   */
  readonly profile?: 'eu';
  /** `true` returns a complete page (`<!doctype html>`); default is a fragment to embed. */
  readonly document?: boolean;
}

/**
 * Escapes text for use in HTML content and attribute values.
 *
 * @param text - Any string.
 * @returns The string with `& < > " '` replaced by entities.
 * @example
 * ```ts
 * escapeHtml('<b>"x"</b>'); // '&lt;b&gt;&quot;x&quot;&lt;/b&gt;'
 * ```
 */
export function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const SAFE_URL = /^https?:\/\//i;

function link(url: string, label: string): string {
  // Only http(s) links are written as links; anything else (javascript:, data:) stays plain text.
  return SAFE_URL.test(url)
    ? `<a href="${escapeHtml(url)}">${escapeHtml(label)}</a>`
    : escapeHtml(label);
}

function table(heading: string, rows: readonly NonAccessibleItem[], s: Strings): string {
  const withAlternative = rows.some((row) => row.alternative !== undefined);
  const head = `<tr><th scope="col">${s.clause}</th><th scope="col">${s.requirement}</th><th scope="col">${s.reason}</th>${withAlternative ? `<th scope="col">${s.alternative}</th>` : ''}</tr>`;
  const body = rows
    .map(
      (row) =>
        `<tr><th scope="row">${escapeHtml(row.clause)}</th><td>${escapeHtml(row.title)}</td><td>${escapeHtml(row.reason)}</td>${withAlternative ? `<td>${escapeHtml(row.alternative ?? '')}</td>` : ''}</tr>`,
    )
    .join('');
  return `<table><caption>${escapeHtml(s.clauseTableCaption(heading))}</caption><thead>${head}</thead><tbody>${body}</tbody></table>`;
}

function section(heading: string, rows: readonly NonAccessibleItem[], s: Strings): string {
  return `<h3>${escapeHtml(heading)}</h3>${rows.length > 0 ? table(heading, rows, s) : `<p>${s.none}</p>`}`;
}

function unverifiedList(rows: readonly UnverifiedItem[], s: Strings): string {
  if (rows.length === 0) return `<p>${s.none}</p>`;
  const items = rows
    .map((row) => `<li><strong>${escapeHtml(row.clause)}</strong> ${escapeHtml(row.title)}</li>`)
    .join('');
  return `<p>${s.unverifiedText}</p><ul>${items}</ul>`;
}

/**
 * Renders a statement as accessible HTML: headings in order, real tables with captions and
 * header cells, a language attribute, and links only for http(s) addresses.
 * All text is escaped. The output is deterministic.
 *
 * @param statement - Output of `buildStatement` or a validated stored statement.
 * @param options - Profile and whether to return a full page.
 * @returns An HTML string.
 * @example
 * ```ts
 * const html = renderHtml(statement, { document: true });
 * ```
 */
export function renderHtml(statement: Statement, options: RenderOptions = {}): string {
  const s = stringsFor(statement.locale);
  const scope = statement.scope
    .map((item) => `<li>${escapeHtml(s.kind[item.kind])}: ${link(item.url, item.name)}</li>`)
    .join('');
  const na = statement.nonAccessible;
  const fragment = `<article lang="${statement.locale}">
<h1>${escapeHtml(s.title)}</h1>
<p>${escapeHtml(s.intro(statement.entityName, statement.standard))}</p>
<h2>${escapeHtml(s.statusHeading)}</h2>
<p><strong>${escapeHtml(s.status[statement.status])}</strong></p>
<p>${escapeHtml(s.statusText[statement.status])}</p>
<h2>${escapeHtml(s.scopeHeading)}</h2>
<ul>${scope}</ul>
<h2>${escapeHtml(s.nonAccessibleHeading)}</h2>
${section(s.nonCompliantHeading, na.nonCompliant, s)}
${section(s.burdenHeading, na.disproportionateBurden, s)}
${section(s.outOfScopeHeading, na.outOfScope, s)}
<h3>${escapeHtml(s.unverifiedHeading)}</h3>
${unverifiedList(statement.unverified, s)}
<h2>${escapeHtml(s.preparationHeading)}</h2>
<ul>
<li>${s.preparedOn}: <time datetime="${escapeHtml(statement.preparedOn)}">${escapeHtml(statement.preparedOn)}</time></li>
<li>${s.method}: ${escapeHtml(statement.method)}</li>${
    statement.lastReviewOn === undefined
      ? ''
      : `\n<li>${s.lastReview}: <time datetime="${escapeHtml(statement.lastReviewOn)}">${escapeHtml(statement.lastReviewOn)}</time></li>`
  }
</ul>
<h2>${escapeHtml(s.feedbackHeading)}</h2>
<p>${s.feedbackText}</p>
<ul>
<li>${link(statement.feedbackUrl, statement.feedbackUrl)}</li>
<li>${s.contact}: <a href="mailto:${escapeHtml(statement.contactEmail)}">${escapeHtml(statement.contactEmail)}</a></li>
</ul>
<h2>${escapeHtml(s.enforcementHeading)}</h2>
<p>${s.enforcementText}</p>
<p>${link(statement.enforcement.url, statement.enforcement.name)}</p>
</article>`;
  if (options.document !== true) return fragment;
  return `<!doctype html>
<html lang="${statement.locale}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(s.title)} - ${escapeHtml(statement.entityName)}</title>
</head>
<body>
<main>
${fragment}
</main>
</body>
</html>
`;
}
