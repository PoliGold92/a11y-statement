import type {
  ClauseResult,
  ClauseState,
  Conformance,
  ConformanceStatus,
  EvaluatedClause,
  Exemption,
  ManualAssessment,
  StandardVersion,
} from './types.js';

/** Options for {@link evaluate}. */
export interface EvaluateOptions {
  /** Edition the clauses were built for. Defaults to `'4.1.1'`. Recorded in the result. */
  readonly standard?: StandardVersion;
  /** Manual checks, keyed by clause number (`'9.1.4.3'`). */
  readonly manual?: Readonly<Record<string, ManualAssessment>>;
  /** Reasons for failing clauses that are declared but not fixed. */
  readonly exemptions?: readonly Exemption[];
  /**
   * Share of failing clauses (0 to 1) from which the status becomes `non-compliant`
   * instead of `partially-compliant`. Defaults to `0.5`.
   */
  readonly nonCompliantRatio?: number;
}

function stateOf(clause: ClauseResult, manual: ManualAssessment | undefined): ClauseState {
  // A concrete violation found by axe-core is never overridden by a manual pass.
  if (clause.auto === 'fail' || manual?.result === 'fail') return 'fail';
  if (manual?.result === 'pass') return 'pass';
  if (manual?.result === 'not-applicable') return 'not-applicable';
  return 'unverified';
}

function hasReason(exemption: Exemption): boolean {
  return exemption.reason.trim().length > 0;
}

function pickStatus(
  failing: number,
  exempted: number,
  unverified: number,
  manualChecks: number,
  total: number,
  ratio: number,
): ConformanceStatus {
  if (failing > 0) return failing / total >= ratio ? 'non-compliant' : 'partially-compliant';
  if (exempted > 0) return 'partially-compliant';
  if (unverified > 0) return manualChecks === 0 ? 'unverified' : 'partially-compliant';
  return 'fully-compliant';
}

/**
 * Combines automatic results, manual checks and exemptions into a conformance status.
 *
 * `fully-compliant` is returned only when every clause has a manual `pass` or `not-applicable`
 * result and nothing fails. With axe-core results alone the status is at best `unverified`,
 * because automatic tests cannot confirm that a criterion is met.
 *
 * @param clauses - Output of `mapToClauses`.
 * @param options - Manual checks, exemptions and thresholds.
 * @returns The status, every clause with its final state, and counts.
 * @example
 * ```ts
 * const result = evaluate(mapToClauses(findings), {
 *   manual: { '9.1.1.1': { result: 'pass', assessedOn: '2026-12-01' } },
 * });
 * result.status; // 'unverified' until every clause is checked
 * ```
 */
export function evaluate(
  clauses: readonly ClauseResult[],
  options: EvaluateOptions = {},
): Conformance {
  const manualChecks = options.manual ?? {};
  const exemptions = (options.exemptions ?? []).filter(hasReason);
  const evaluated = clauses.map((clause): EvaluatedClause => {
    const manual = manualChecks[clause.clause];
    const state = stateOf(clause, manual);
    const exemption =
      state === 'fail' ? exemptions.find((e) => e.clause === clause.clause) : undefined;
    return {
      ...clause,
      state,
      ...(manual ? { manual } : {}),
      ...(exemption ? { exemption } : {}),
    };
  });
  const failing = evaluated.filter((c) => c.state === 'fail' && !c.exemption);
  const exempted = evaluated.filter((c) => c.state === 'fail' && c.exemption);
  const unverified = evaluated.filter((c) => c.state === 'unverified');
  const manualCount = evaluated.filter((c) => c.manual).length;
  const status = pickStatus(
    failing.length,
    exempted.length,
    unverified.length,
    manualCount,
    Math.max(evaluated.length, 1),
    options.nonCompliantRatio ?? 0.5,
  );
  return {
    standard: options.standard ?? '4.1.1',
    status,
    clauses: evaluated,
    failing,
    exempted,
    unverified,
    summary: {
      total: evaluated.length,
      pass: evaluated.filter((c) => c.state === 'pass').length,
      fail: failing.length + exempted.length,
      exempted: exempted.length,
      notApplicable: evaluated.filter((c) => c.state === 'not-applicable').length,
      unverified: unverified.length,
      manualChecks: manualCount,
    },
  };
}
