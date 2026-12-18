import { err, ok } from './result.js';
import type { Finding, FindingOutcome, Impact, ParseError, Result } from './types.js';

const IMPACTS: readonly string[] = ['minor', 'moderate', 'serious', 'critical'];
const CRITERION_TAG = /^wcag(\d)(\d)(\d{1,2})$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Reads the WCAG success criteria from axe-core rule tags.
 * `wcag143` becomes `1.4.3` and `wcag2411` becomes `2.4.11`. Level tags such as `wcag2aa` are ignored.
 *
 * @param tags - The `tags` array of an axe-core rule.
 * @returns Unique criterion numbers in the order found.
 * @example
 * ```ts
 * criteriaFromTags(['cat.color', 'wcag2aa', 'wcag143']); // ['1.4.3']
 * ```
 */
export function criteriaFromTags(tags: readonly string[]): readonly string[] {
  const found: string[] = [];
  for (const tag of tags) {
    const match = CRITERION_TAG.exec(tag);
    if (match) {
      const criterion = `${match[1] ?? ''}.${match[2] ?? ''}.${match[3] ?? ''}`;
      if (!found.includes(criterion)) found.push(criterion);
    }
  }
  return found;
}

function readRule(raw: unknown, outcome: FindingOutcome): Finding | undefined {
  if (!isRecord(raw) || typeof raw['id'] !== 'string') return undefined;
  const tags = Array.isArray(raw['tags'])
    ? raw['tags'].filter((tag): tag is string => typeof tag === 'string')
    : [];
  const impact =
    typeof raw['impact'] === 'string' && IMPACTS.includes(raw['impact'])
      ? (raw['impact'] as Impact)
      : null;
  const nodes = Array.isArray(raw['nodes']) ? raw['nodes'].length : 0;
  const base = {
    ruleId: raw['id'],
    impact,
    outcome,
    criteria: criteriaFromTags(tags),
    nodes,
  };
  return typeof raw['helpUrl'] === 'string' ? { ...base, helpUrl: raw['helpUrl'] } : base;
}

const SECTIONS: readonly (readonly [key: string, outcome: FindingOutcome])[] = [
  ['violations', 'violation'],
  ['incomplete', 'incomplete'],
  ['passes', 'pass'],
];

/**
 * Reads an axe-core results object (the value returned by `axe.run`, or its JSON).
 * Rules marked `inapplicable` are ignored. Rules without an `id` are skipped.
 *
 * @param input - Parsed axe-core results.
 * @returns The findings, or a `ParseError` when the input is not an axe-core result.
 * @example
 * ```ts
 * const parsed = parseAxeResults(await axe.run(document));
 * if (parsed.ok) console.log(parsed.value.length);
 * ```
 */
export function parseAxeResults(input: unknown): Result<readonly Finding[], ParseError> {
  if (!isRecord(input)) {
    return err({ code: 'not-an-object', message: 'axe-core results must be an object.' });
  }
  const present = SECTIONS.filter(([key]) => key in input);
  if (present.length === 0) {
    return err({
      code: 'no-results',
      message: 'Expected at least one of violations, incomplete or passes.',
    });
  }
  const findings: Finding[] = [];
  for (const [key, outcome] of present) {
    const section = input[key];
    if (!Array.isArray(section)) {
      return err({ code: 'invalid-section', message: `"${key}" must be an array.` });
    }
    for (const raw of section) {
      const finding = readRule(raw, outcome);
      if (finding) findings.push(finding);
    }
  }
  return ok(findings);
}
