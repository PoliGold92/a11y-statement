import type { Statement } from './statement.js';

/** Output format of {@link renderAuditReport}. */
export type ReportFormat = 'markdown' | 'json';

function row(cells: readonly string[]): string {
  return `| ${cells.map((cell) => cell.replaceAll('|', '\\|').replaceAll('\n', ' ')).join(' | ')} |`;
}

/**
 * Renders an audit report: the status, the counts, and every non-compliance, exemption and
 * unverified clause. `markdown` suits a CI job summary or a pull request; `json` is the statement
 * itself, formatted.
 *
 * @param statement - Output of `buildStatement`.
 * @param options - `format`, `'markdown'` by default.
 * @returns The report as text.
 * @example
 * ```ts
 * console.log(renderAuditReport(statement, { format: 'markdown' }));
 * ```
 */
export function renderAuditReport(
  statement: Statement,
  options: { readonly format?: ReportFormat } = {},
): string {
  if (options.format === 'json') return JSON.stringify(statement, null, 2);
  const { summary, nonAccessible } = statement;
  const lines: string[] = [
    `# Accessibility audit: ${statement.entityName}`,
    '',
    `- Status: **${statement.status}**`,
    `- Standard: EN 301 549 v${statement.standard}`,
    `- Prepared on: ${statement.preparedOn}`,
    `- Clauses: ${String(summary.total)} (pass ${String(summary.pass)}, fail ${String(summary.fail)}, not applicable ${String(summary.notApplicable)}, unverified ${String(summary.unverified)})`,
    `- Manual checks: ${String(summary.manualChecks)}`,
    '',
  ];
  const groups = [
    ['Non-compliant', nonAccessible.nonCompliant],
    ['Disproportionate burden', nonAccessible.disproportionateBurden],
    ['Out of scope', nonAccessible.outOfScope],
  ] as const;
  for (const [heading, items] of groups) {
    lines.push(`## ${heading}`, '');
    if (items.length === 0) {
      lines.push('None.', '');
      continue;
    }
    lines.push(row(['Clause', 'Requirement', 'Reason']), row(['---', '---', '---']));
    for (const item of items) lines.push(row([item.clause, item.title, item.reason]));
    lines.push('');
  }
  lines.push('## Unverified', '');
  if (statement.unverified.length === 0) lines.push('None.');
  else for (const item of statement.unverified) lines.push(`- ${item.clause} ${item.title}`);
  return `${lines.join('\n')}\n`;
}
