import type { ClauseInfo, ConformanceLevel, StandardVersion } from './types.js';

/** Which editions of EN 301 549 contain the criterion: both, only 3.2.1 (`'3'`) or only 4.1.1 (`'4'`). */
type Edition = 'both' | '3' | '4';

type Row = readonly [criterion: string, level: ConformanceLevel, title: string, edition: Edition];

/**
 * Web success criteria at level A and AA, in the order of the standard.
 * EN 301 549 clause 9 restates each criterion under the number `9.<criterion>`.
 * Version 4.1.1 adds six WCAG 2.2 criteria and drops 4.1.1 Parsing.
 */
const ROWS: readonly Row[] = [
  ['1.1.1', 'A', 'Non-text Content', 'both'],
  ['1.2.1', 'A', 'Audio-only and Video-only (Prerecorded)', 'both'],
  ['1.2.2', 'A', 'Captions (Prerecorded)', 'both'],
  ['1.2.3', 'A', 'Audio Description or Media Alternative (Prerecorded)', 'both'],
  ['1.2.4', 'AA', 'Captions (Live)', 'both'],
  ['1.2.5', 'AA', 'Audio Description (Prerecorded)', 'both'],
  ['1.3.1', 'A', 'Info and Relationships', 'both'],
  ['1.3.2', 'A', 'Meaningful Sequence', 'both'],
  ['1.3.3', 'A', 'Sensory Characteristics', 'both'],
  ['1.3.4', 'AA', 'Orientation', 'both'],
  ['1.3.5', 'AA', 'Identify Input Purpose', 'both'],
  ['1.4.1', 'A', 'Use of Color', 'both'],
  ['1.4.2', 'A', 'Audio Control', 'both'],
  ['1.4.3', 'AA', 'Contrast (Minimum)', 'both'],
  ['1.4.4', 'AA', 'Resize Text', 'both'],
  ['1.4.5', 'AA', 'Images of Text', 'both'],
  ['1.4.10', 'AA', 'Reflow', 'both'],
  ['1.4.11', 'AA', 'Non-text Contrast', 'both'],
  ['1.4.12', 'AA', 'Text Spacing', 'both'],
  ['1.4.13', 'AA', 'Content on Hover or Focus', 'both'],
  ['2.1.1', 'A', 'Keyboard', 'both'],
  ['2.1.2', 'A', 'No Keyboard Trap', 'both'],
  ['2.1.4', 'A', 'Character Key Shortcuts', 'both'],
  ['2.2.1', 'A', 'Timing Adjustable', 'both'],
  ['2.2.2', 'A', 'Pause, Stop, Hide', 'both'],
  ['2.3.1', 'A', 'Three Flashes or Below Threshold', 'both'],
  ['2.4.1', 'A', 'Bypass Blocks', 'both'],
  ['2.4.2', 'A', 'Page Titled', 'both'],
  ['2.4.3', 'A', 'Focus Order', 'both'],
  ['2.4.4', 'A', 'Link Purpose (In Context)', 'both'],
  ['2.4.5', 'AA', 'Multiple Ways', 'both'],
  ['2.4.6', 'AA', 'Headings and Labels', 'both'],
  ['2.4.7', 'AA', 'Focus Visible', 'both'],
  ['2.4.11', 'AA', 'Focus Not Obscured (Minimum)', '4'],
  ['2.5.1', 'A', 'Pointer Gestures', 'both'],
  ['2.5.2', 'A', 'Pointer Cancellation', 'both'],
  ['2.5.3', 'A', 'Label in Name', 'both'],
  ['2.5.4', 'A', 'Motion Actuation', 'both'],
  ['2.5.7', 'AA', 'Dragging Movements', '4'],
  ['2.5.8', 'AA', 'Target Size (Minimum)', '4'],
  ['3.1.1', 'A', 'Language of Page', 'both'],
  ['3.1.2', 'AA', 'Language of Parts', 'both'],
  ['3.2.1', 'A', 'On Focus', 'both'],
  ['3.2.2', 'A', 'On Input', 'both'],
  ['3.2.3', 'AA', 'Consistent Navigation', 'both'],
  ['3.2.4', 'AA', 'Consistent Identification', 'both'],
  ['3.2.6', 'A', 'Consistent Help', '4'],
  ['3.3.1', 'A', 'Error Identification', 'both'],
  ['3.3.2', 'A', 'Labels or Instructions', 'both'],
  ['3.3.3', 'AA', 'Error Suggestion', 'both'],
  ['3.3.4', 'AA', 'Error Prevention (Legal, Financial, Data)', 'both'],
  ['3.3.7', 'A', 'Redundant Entry', '4'],
  ['3.3.8', 'AA', 'Accessible Authentication (Minimum)', '4'],
  ['4.1.1', 'A', 'Parsing', '3'],
  ['4.1.2', 'A', 'Name, Role, Value', 'both'],
  ['4.1.3', 'AA', 'Status Messages', 'both'],
];

function includes(edition: Edition, standard: StandardVersion): boolean {
  if (edition === 'both') return true;
  return edition === (standard === '3.2.1' ? '3' : '4');
}

const cache = new Map<StandardVersion, readonly ClauseInfo[]>();

/**
 * Returns the web clauses (EN 301 549 chapter 9) of an edition of the standard.
 *
 * @param standard - `'3.2.1'` (50 clauses) or `'4.1.1'` (55 clauses, WCAG 2.2).
 * @returns Clauses in the order of the standard.
 * @example
 * ```ts
 * clauseCatalog('4.1.1').length; // 55
 * clauseCatalog('4.1.1').find((c) => c.criterion === '1.4.3')?.clause; // '9.1.4.3'
 * ```
 */
export function clauseCatalog(standard: StandardVersion): readonly ClauseInfo[] {
  const cached = cache.get(standard);
  if (cached) return cached;
  const built = ROWS.filter((row) => includes(row[3], standard)).map(
    ([criterion, level, title]): ClauseInfo => ({
      clause: `9.${criterion}`,
      criterion,
      level,
      title,
    }),
  );
  cache.set(standard, built);
  return built;
}
