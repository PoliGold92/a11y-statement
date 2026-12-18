export { clauseCatalog } from './catalog.js';
export { evaluate } from './evaluate.js';
export type { EvaluateOptions } from './evaluate.js';
export { bestPracticeFindings, mapToClauses } from './map.js';
export type { MapOptions } from './map.js';
export { criteriaFromTags, parseAxeResults } from './parse.js';
export type {
  AutoResult,
  ClauseInfo,
  ClauseResult,
  ClauseState,
  Conformance,
  ConformanceLevel,
  ConformanceStatus,
  ConformanceSummary,
  EvaluatedClause,
  Exemption,
  ExemptionKind,
  Finding,
  FindingOutcome,
  Impact,
  ManualAssessment,
  ParseError,
  Result,
  StandardVersion,
} from './types.js';
export { renderHtml, escapeHtml } from './html.js';
export type { RenderOptions } from './html.js';
export { stringsFor } from './i18n.js';
export type { Strings } from './i18n.js';
export { renderAuditReport } from './report.js';
export type { ReportFormat } from './report.js';
export { buildStatement, statementJsonSchema, validateStatement } from './statement.js';
export type {
  AgidInfo,
  Locale,
  NonAccessibleItem,
  ScopeItem,
  Statement,
  StatementMeta,
  UnverifiedItem,
  ValidationError,
} from './statement.js';
