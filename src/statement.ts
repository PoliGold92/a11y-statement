import { err, ok } from './result.js';
import type {
  Conformance,
  ConformanceStatus,
  EvaluatedClause,
  Result,
  StandardVersion,
} from './types.js';

/** Language of the generated text. */
export type Locale = 'en' | 'it';

/** A website or app covered by the statement. */
export interface ScopeItem {
  readonly name: string;
  readonly url: string;
  readonly kind: 'website' | 'app';
}

/**
 * Extra facts asked by AgID's model for private operators. Every field is optional and a missing
 * one is simply left out of the AgID statement.
 */
export interface AgidInfo {
  /** Date the website or app was first published, ISO 8601. */
  readonly publishedOn?: string;
  /** Whether usability tests were run. */
  readonly usabilityTested?: boolean;
  /** Content management system of the website, if one is used. */
  readonly cms?: string;
  /** Operating systems the mobile app is built for. */
  readonly mobileOs?: readonly ('android' | 'ios')[];
  /** Number of employees with disabilities. */
  readonly employeesWithDisabilities?: number;
  /** Number of workstations for employees with disabilities. */
  readonly workstationsForEmployeesWithDisabilities?: number;
}

/** Facts about the organisation and the evaluation that the tests cannot know. */
export interface StatementMeta {
  /** Name of the organisation that publishes the statement. */
  readonly entityName: string;
  readonly scope: readonly ScopeItem[];
  /** Date the statement was prepared, ISO 8601 (`2026-12-18`). Passed in to keep output deterministic. */
  readonly preparedOn: string;
  /** How the evaluation was made, in plain words. */
  readonly method: string;
  /** Date of the last review, ISO 8601. */
  readonly lastReviewOn?: string;
  /** Link to the feedback mechanism or contact form. */
  readonly feedbackUrl: string;
  readonly contactEmail: string;
  /** Body to contact when the answer to a report is not satisfactory. */
  readonly enforcement: { readonly name: string; readonly url: string };
  readonly locale: Locale;
  /** Extra facts for the AgID layout (`renderHtml(statement, { profile: 'agid' })`). */
  readonly agid?: AgidInfo;
}

/** A clause that is not accessible, with the reason when one is known. */
export interface NonAccessibleItem {
  readonly clause: string;
  readonly criterion: string;
  readonly title: string;
  readonly reason: string;
  readonly alternative?: string;
}

/** A clause that nobody has confirmed yet. */
export interface UnverifiedItem {
  readonly clause: string;
  readonly criterion: string;
  readonly title: string;
}

/** The accessibility statement as plain data, safe to store as JSON. */
export interface Statement {
  readonly schemaVersion: 1;
  readonly standard: StandardVersion;
  readonly status: ConformanceStatus;
  readonly locale: Locale;
  readonly entityName: string;
  readonly scope: readonly ScopeItem[];
  readonly preparedOn: string;
  readonly method: string;
  readonly lastReviewOn?: string;
  readonly agid?: AgidInfo;
  readonly feedbackUrl: string;
  readonly contactEmail: string;
  readonly enforcement: { readonly name: string; readonly url: string };
  readonly nonAccessible: {
    /** Clauses that fail, and failures declared but not yet fixed. */
    readonly nonCompliant: readonly NonAccessibleItem[];
    readonly disproportionateBurden: readonly NonAccessibleItem[];
    readonly outOfScope: readonly NonAccessibleItem[];
  };
  readonly unverified: readonly UnverifiedItem[];
  readonly summary: {
    readonly total: number;
    readonly pass: number;
    readonly fail: number;
    readonly notApplicable: number;
    readonly unverified: number;
    readonly manualChecks: number;
  };
}

function automaticReason(clause: EvaluatedClause): string {
  const rules = clause.findings
    .filter((finding) => finding.outcome === 'violation')
    .map((finding) => finding.ruleId);
  if (rules.length > 0) return `Automatic test failed (${rules.join(', ')}).`;
  return clause.manual?.note ?? 'Manual check failed.';
}

function toItem(clause: EvaluatedClause): NonAccessibleItem {
  const base = {
    clause: clause.clause,
    criterion: clause.criterion,
    title: clause.title,
    reason: clause.exemption?.reason ?? automaticReason(clause),
  };
  return clause.exemption?.alternative === undefined
    ? base
    : { ...base, alternative: clause.exemption.alternative };
}

/**
 * Builds the accessibility statement data from an evaluation.
 * Failing clauses go under "non-compliant", exemptions under their own kind, and clauses nobody
 * has checked under "unverified". The result contains only strings, numbers and arrays.
 *
 * @param conformance - Output of `evaluate`.
 * @param meta - Organisation, scope, dates and contacts.
 * @returns The statement as plain data.
 * @example
 * ```ts
 * const statement = buildStatement(evaluate(mapToClauses(findings)), {
 *   entityName: 'Example Srl',
 *   scope: [{ name: 'Shop', url: 'https://example.com', kind: 'website' }],
 *   preparedOn: '2026-12-18',
 *   method: 'Automated tests with axe-core and manual review.',
 *   feedbackUrl: 'https://example.com/contact',
 *   contactEmail: 'accessibility@example.com',
 *   enforcement: { name: 'AgID', url: 'https://www.agid.gov.it' },
 *   locale: 'en',
 * });
 * ```
 */
export function buildStatement(conformance: Conformance, meta: StatementMeta): Statement {
  const exempted = conformance.exempted;
  const ofKind = (kind: string): NonAccessibleItem[] =>
    exempted.filter((c) => c.exemption?.kind === kind).map(toItem);
  const base = {
    schemaVersion: 1 as const,
    standard: conformance.standard,
    status: conformance.status,
    locale: meta.locale,
    entityName: meta.entityName,
    scope: meta.scope,
    preparedOn: meta.preparedOn,
    method: meta.method,
    feedbackUrl: meta.feedbackUrl,
    contactEmail: meta.contactEmail,
    enforcement: meta.enforcement,
    nonAccessible: {
      nonCompliant: [
        ...conformance.failing.map(toItem),
        ...exempted.filter((c) => c.exemption?.kind === 'not-yet-fixed').map(toItem),
      ],
      disproportionateBurden: ofKind('disproportionate-burden'),
      outOfScope: ofKind('out-of-scope'),
    },
    unverified: conformance.unverified.map(({ clause, criterion, title }) => ({
      clause,
      criterion,
      title,
    })),
    summary: {
      total: conformance.summary.total,
      pass: conformance.summary.pass,
      fail: conformance.summary.fail,
      notApplicable: conformance.summary.notApplicable,
      unverified: conformance.summary.unverified,
      manualChecks: conformance.summary.manualChecks,
    },
  };
  return {
    ...base,
    ...(meta.lastReviewOn === undefined ? {} : { lastReviewOn: meta.lastReviewOn }),
    ...(meta.agid === undefined ? {} : { agid: meta.agid }),
  };
}

/** A problem found while validating a statement. */
export interface ValidationError {
  /** Where the problem is, for example `scope[0].url`. */
  readonly path: string;
  readonly message: string;
}

const STATUSES: readonly string[] = [
  'fully-compliant',
  'partially-compliant',
  'non-compliant',
  'unverified',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function checkString(value: unknown, path: string, errors: ValidationError[]): void {
  if (typeof value !== 'string' || value.trim() === '') {
    errors.push({ path, message: 'Must be a non-empty string.' });
  }
}

function checkItems(value: unknown, path: string, errors: ValidationError[]): void {
  if (!Array.isArray(value)) {
    errors.push({ path, message: 'Must be an array.' });
    return;
  }
  value.forEach((item: unknown, index) => {
    if (!isRecord(item)) {
      errors.push({ path: `${path}[${String(index)}]`, message: 'Must be an object.' });
      return;
    }
    for (const key of ['clause', 'criterion', 'title']) {
      checkString(item[key], `${path}[${String(index)}].${key}`, errors);
    }
  });
}

function checkAgid(value: unknown, errors: ValidationError[]): void {
  if (value === undefined) return;
  if (!isRecord(value)) {
    errors.push({ path: 'agid', message: 'Must be an object.' });
    return;
  }
  for (const key of ['publishedOn', 'cms']) {
    if (value[key] !== undefined && typeof value[key] !== 'string') {
      errors.push({ path: `agid.${key}`, message: 'Must be a string.' });
    }
  }
  if (value['usabilityTested'] !== undefined && typeof value['usabilityTested'] !== 'boolean') {
    errors.push({ path: 'agid.usabilityTested', message: 'Must be true or false.' });
  }
  const os = value['mobileOs'];
  if (os !== undefined && (!Array.isArray(os) || os.some((o) => o !== 'android' && o !== 'ios'))) {
    errors.push({ path: 'agid.mobileOs', message: 'Must be a list of "android" or "ios".' });
  }
  for (const key of ['employeesWithDisabilities', 'workstationsForEmployeesWithDisabilities']) {
    const count = value[key];
    if (
      count !== undefined &&
      (typeof count !== 'number' || !Number.isInteger(count) || count < 0)
    ) {
      errors.push({ path: `agid.${key}`, message: 'Must be a whole number, zero or more.' });
    }
  }
}

/**
 * Checks that unknown data (for example a stored JSON file) is a valid statement.
 *
 * @param input - Parsed JSON.
 * @returns The statement, or every problem found.
 * @example
 * ```ts
 * const checked = validateStatement(JSON.parse(text));
 * if (!checked.ok) console.log(checked.error.map((e) => e.path));
 * ```
 */
export function validateStatement(input: unknown): Result<Statement, readonly ValidationError[]> {
  if (!isRecord(input)) return err([{ path: '', message: 'Must be an object.' }]);
  const errors: ValidationError[] = [];
  if (input['schemaVersion'] !== 1) errors.push({ path: 'schemaVersion', message: 'Must be 1.' });
  if (input['standard'] !== '3.2.1' && input['standard'] !== '4.1.1') {
    errors.push({ path: 'standard', message: 'Must be "3.2.1" or "4.1.1".' });
  }
  if (typeof input['status'] !== 'string' || !STATUSES.includes(input['status'])) {
    errors.push({ path: 'status', message: 'Unknown status.' });
  }
  if (input['locale'] !== 'en' && input['locale'] !== 'it') {
    errors.push({ path: 'locale', message: 'Must be "en" or "it".' });
  }
  for (const key of ['entityName', 'preparedOn', 'method', 'feedbackUrl', 'contactEmail']) {
    checkString(input[key], key, errors);
  }
  const scope = input['scope'];
  if (!Array.isArray(scope) || scope.length === 0) {
    errors.push({ path: 'scope', message: 'Must be a non-empty array.' });
  } else {
    scope.forEach((item: unknown, index) => {
      const at = `scope[${String(index)}]`;
      if (!isRecord(item)) {
        errors.push({ path: at, message: 'Must be an object.' });
        return;
      }
      checkString(item['name'], `${at}.name`, errors);
      checkString(item['url'], `${at}.url`, errors);
      if (item['kind'] !== 'website' && item['kind'] !== 'app') {
        errors.push({ path: `${at}.kind`, message: 'Must be "website" or "app".' });
      }
    });
  }
  const enforcement = input['enforcement'];
  if (isRecord(enforcement)) {
    checkString(enforcement['name'], 'enforcement.name', errors);
    checkString(enforcement['url'], 'enforcement.url', errors);
  } else {
    errors.push({ path: 'enforcement', message: 'Must be an object.' });
  }
  const nonAccessible = input['nonAccessible'];
  if (isRecord(nonAccessible)) {
    for (const key of ['nonCompliant', 'disproportionateBurden', 'outOfScope']) {
      checkItems(nonAccessible[key], `nonAccessible.${key}`, errors);
    }
  } else {
    errors.push({ path: 'nonAccessible', message: 'Must be an object.' });
  }
  checkItems(input['unverified'], 'unverified', errors);
  checkAgid(input['agid'], errors);
  if (!isRecord(input['summary'])) errors.push({ path: 'summary', message: 'Must be an object.' });
  return errors.length > 0 ? err(errors) : ok(input as unknown as Statement);
}

const item = {
  type: 'object',
  required: ['clause', 'criterion', 'title'],
  properties: {
    clause: { type: 'string' },
    criterion: { type: 'string' },
    title: { type: 'string' },
    reason: { type: 'string' },
    alternative: { type: 'string' },
  },
};

/**
 * JSON Schema (draft 2020-12) of a statement, for storing and exchanging statements.
 * `validateStatement` enforces the same required fields.
 *
 * @example
 * ```ts
 * statementJsonSchema.title; // 'Accessibility statement'
 * ```
 */
export const statementJsonSchema: Readonly<Record<string, unknown>> = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'Accessibility statement',
  type: 'object',
  required: [
    'schemaVersion',
    'standard',
    'status',
    'locale',
    'entityName',
    'scope',
    'preparedOn',
    'method',
    'feedbackUrl',
    'contactEmail',
    'enforcement',
    'nonAccessible',
    'unverified',
    'summary',
  ],
  properties: {
    schemaVersion: { const: 1 },
    standard: { enum: ['3.2.1', '4.1.1'] },
    status: { enum: STATUSES },
    locale: { enum: ['en', 'it'] },
    entityName: { type: 'string', minLength: 1 },
    scope: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        required: ['name', 'url', 'kind'],
        properties: {
          name: { type: 'string' },
          url: { type: 'string' },
          kind: { enum: ['website', 'app'] },
        },
      },
    },
    preparedOn: { type: 'string' },
    method: { type: 'string' },
    lastReviewOn: { type: 'string' },
    agid: {
      type: 'object',
      properties: {
        publishedOn: { type: 'string' },
        usabilityTested: { type: 'boolean' },
        cms: { type: 'string' },
        mobileOs: { type: 'array', items: { enum: ['android', 'ios'] } },
        employeesWithDisabilities: { type: 'integer', minimum: 0 },
        workstationsForEmployeesWithDisabilities: { type: 'integer', minimum: 0 },
      },
    },
    feedbackUrl: { type: 'string' },
    contactEmail: { type: 'string' },
    enforcement: {
      type: 'object',
      required: ['name', 'url'],
      properties: { name: { type: 'string' }, url: { type: 'string' } },
    },
    nonAccessible: {
      type: 'object',
      required: ['nonCompliant', 'disproportionateBurden', 'outOfScope'],
      properties: {
        nonCompliant: { type: 'array', items: item },
        disproportionateBurden: { type: 'array', items: item },
        outOfScope: { type: 'array', items: item },
      },
    },
    unverified: { type: 'array', items: item },
    summary: { type: 'object' },
  },
};
