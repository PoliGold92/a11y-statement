/** Edition of EN 301 549 used to build the clause catalog. */
export type StandardVersion = '3.2.1' | '4.1.1';

/** Conformance level of a WCAG success criterion covered by EN 301 549 clause 9. */
export type ConformanceLevel = 'A' | 'AA';

/** Outcome of a clause after combining automatic findings, manual checks and exemptions. */
export type ConformanceStatus =
  'fully-compliant' | 'partially-compliant' | 'non-compliant' | 'unverified';

/** A value or an error. Library functions return it instead of throwing on bad input. */
export type Result<T, E> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: E };

/** Impact reported by axe-core for a rule. */
export type Impact = 'minor' | 'moderate' | 'serious' | 'critical';

/** What axe-core concluded for one rule. */
export type FindingOutcome = 'violation' | 'incomplete' | 'pass';

/** One axe-core rule result, reduced to what the statement needs. */
export interface Finding {
  readonly ruleId: string;
  readonly impact: Impact | null;
  readonly outcome: FindingOutcome;
  /** WCAG success criteria the rule belongs to, for example `1.4.3`. Empty for best practices. */
  readonly criteria: readonly string[];
  /** Number of page elements involved. */
  readonly nodes: number;
  readonly helpUrl?: string;
}

/** An EN 301 549 web clause (chapter 9) and the WCAG criterion it restates. */
export interface ClauseInfo {
  /** Clause number, for example `9.1.4.3`. */
  readonly clause: string;
  /** WCAG success criterion number, for example `1.4.3`. */
  readonly criterion: string;
  readonly level: ConformanceLevel;
  /** English title of the success criterion. */
  readonly title: string;
}

/** Result of automatic testing for one clause. */
export type AutoResult = 'fail' | 'review' | 'auto-pass' | 'untested';

/** The automatic result for one clause together with the findings behind it. */
export interface ClauseResult extends ClauseInfo {
  readonly auto: AutoResult;
  readonly findings: readonly Finding[];
}

/** A check made by a person. */
export interface ManualAssessment {
  readonly result: 'pass' | 'fail' | 'not-applicable';
  /** Date of the check, ISO 8601. */
  readonly assessedOn: string;
  readonly assessedBy?: string;
  readonly note?: string;
}

/** Why a failing clause is declared but not fixed. */
export type ExemptionKind = 'disproportionate-burden' | 'out-of-scope' | 'not-yet-fixed';

/** A documented reason for a non-accessible clause, as asked by the EU model statement. */
export interface Exemption {
  readonly clause: string;
  readonly kind: ExemptionKind;
  /** Plain-language reason. An exemption without one is ignored. */
  readonly reason: string;
  /** Date the reason was assessed, ISO 8601. */
  readonly assessedOn: string;
  /** Accessible alternative, if any. */
  readonly alternative?: string;
}

/** State of a clause once every input has been considered. */
export type ClauseState = 'pass' | 'fail' | 'not-applicable' | 'unverified';

/** A clause with its final state. */
export interface EvaluatedClause extends ClauseResult {
  readonly manual?: ManualAssessment;
  readonly state: ClauseState;
  readonly exemption?: Exemption;
}

/** Counts for a conformance evaluation. */
export interface ConformanceSummary {
  readonly total: number;
  readonly pass: number;
  readonly fail: number;
  readonly exempted: number;
  readonly notApplicable: number;
  readonly unverified: number;
  readonly manualChecks: number;
}

/** Result of evaluating every clause. */
export interface Conformance {
  readonly standard: StandardVersion;
  readonly status: ConformanceStatus;
  readonly clauses: readonly EvaluatedClause[];
  /** Clauses that fail and have no valid exemption. */
  readonly failing: readonly EvaluatedClause[];
  /** Clauses that fail and carry a valid exemption. */
  readonly exempted: readonly EvaluatedClause[];
  /** Clauses nobody has been able to confirm yet. */
  readonly unverified: readonly EvaluatedClause[];
  readonly summary: ConformanceSummary;
}

/** Why an axe-core result could not be read. */
export interface ParseError {
  readonly code: 'not-an-object' | 'no-results' | 'invalid-section';
  readonly message: string;
}
