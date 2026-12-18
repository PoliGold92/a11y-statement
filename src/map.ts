import { clauseCatalog } from './catalog.js';
import type { AutoResult, ClauseResult, Finding, StandardVersion } from './types.js';

/** Options for {@link mapToClauses}. */
export interface MapOptions {
  /** Edition of EN 301 549. Defaults to `'4.1.1'`. */
  readonly standard?: StandardVersion;
  /**
   * Extra rule-to-criteria links, used when a rule carries no `wcagNNN` tag.
   * Keys are axe-core rule ids, values are criterion numbers such as `'1.4.3'`.
   */
  readonly override?: Readonly<Record<string, readonly string[]>>;
}

function autoResult(findings: readonly Finding[]): AutoResult {
  if (findings.some((finding) => finding.outcome === 'violation')) return 'fail';
  if (findings.some((finding) => finding.outcome === 'incomplete')) return 'review';
  if (findings.some((finding) => finding.outcome === 'pass')) return 'auto-pass';
  return 'untested';
}

/**
 * Links axe-core findings to the web clauses of EN 301 549.
 * Every clause of the chosen edition appears in the result, even when no rule tests it.
 * A clause is `auto-pass` when rules passed: automatic checks cover only part of a criterion,
 * so this is never proof of conformance.
 *
 * @param findings - Output of `parseAxeResults`.
 * @param options - Standard edition and rule overrides.
 * @returns One entry per clause, in the order of the standard.
 * @example
 * ```ts
 * const clauses = mapToClauses(findings, { standard: '4.1.1' });
 * clauses.filter((c) => c.auto === 'fail').map((c) => c.clause); // ['9.1.4.3']
 * ```
 */
export function mapToClauses(
  findings: readonly Finding[],
  options: MapOptions = {},
): readonly ClauseResult[] {
  const override = options.override ?? {};
  return clauseCatalog(options.standard ?? '4.1.1').map((info): ClauseResult => {
    const related = findings.filter((finding) => {
      const criteria = override[finding.ruleId] ?? finding.criteria;
      return criteria.includes(info.criterion);
    });
    return { ...info, auto: autoResult(related), findings: related };
  });
}

/**
 * Returns the findings that belong to no success criterion, usually axe-core best practices.
 * They are recommendations, not legal non-conformities.
 *
 * @param findings - Output of `parseAxeResults`.
 * @param options - The same `override` given to `mapToClauses`.
 * @returns Violations and incomplete results without a criterion.
 * @example
 * ```ts
 * bestPracticeFindings(findings).map((f) => f.ruleId); // ['region']
 * ```
 */
export function bestPracticeFindings(
  findings: readonly Finding[],
  options: Pick<MapOptions, 'override'> = {},
): readonly Finding[] {
  const override = options.override ?? {};
  return findings.filter(
    (finding) =>
      finding.outcome !== 'pass' && (override[finding.ruleId] ?? finding.criteria).length === 0,
  );
}
