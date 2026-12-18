import { describe, expect, it } from 'vitest';
import { criteriaFromTags, parseAxeResults } from './parse.js';

const sample = {
  violations: [
    {
      id: 'color-contrast',
      impact: 'serious',
      helpUrl: 'https://dequeuniversity.com/rules/axe/4.10/color-contrast',
      tags: ['cat.color', 'wcag2aa', 'wcag143'],
      nodes: [{}, {}],
    },
  ],
  incomplete: [{ id: 'aria-valid-attr-value', impact: null, tags: ['wcag412'], nodes: [{}] }],
  passes: [{ id: 'image-alt', tags: ['wcag111'], nodes: [{}] }],
  inapplicable: [{ id: 'video-caption', tags: ['wcag122'], nodes: [] }],
};

describe('criteriaFromTags', () => {
  it('turns criterion tags into numbers', () => {
    expect(criteriaFromTags(['wcag143', 'wcag2411', 'wcag1410'])).toEqual([
      '1.4.3',
      '2.4.11',
      '1.4.10',
    ]);
  });

  it('ignores level tags and other tags, and removes duplicates', () => {
    expect(
      criteriaFromTags(['wcag2aa', 'wcag21aa', 'best-practice', 'wcag111', 'wcag111']),
    ).toEqual(['1.1.1']);
  });
});

describe('parseAxeResults', () => {
  it('reads violations, incomplete and passes and skips inapplicable', () => {
    const parsed = parseAxeResults(sample);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.value.map((f) => [f.ruleId, f.outcome])).toEqual([
      ['color-contrast', 'violation'],
      ['aria-valid-attr-value', 'incomplete'],
      ['image-alt', 'pass'],
    ]);
    expect(parsed.value[0]).toMatchObject({ impact: 'serious', nodes: 2, criteria: ['1.4.3'] });
    expect(parsed.value[1]?.impact).toBeNull();
    expect(parsed.value[1]?.helpUrl).toBeUndefined();
    expect(parsed.value[0]?.helpUrl).toContain('color-contrast');
  });

  it('treats unknown impact and missing tags or nodes as empty', () => {
    const parsed = parseAxeResults({ violations: [{ id: 'x', impact: 'weird' }] });
    expect(parsed).toEqual({
      ok: true,
      value: [{ ruleId: 'x', impact: null, outcome: 'violation', criteria: [], nodes: 0 }],
    });
  });

  it('skips rules without an id', () => {
    const parsed = parseAxeResults({ violations: [{ tags: [] }, 'oops'] });
    expect(parsed).toEqual({ ok: true, value: [] });
  });

  it.each([null, 'text', 42, [], undefined])('rejects %j as not an object', (input) => {
    const parsed = parseAxeResults(input);
    expect(parsed).toMatchObject({ ok: false, error: { code: 'not-an-object' } });
  });

  it('rejects an object with no result sections', () => {
    expect(parseAxeResults({ url: 'x' })).toMatchObject({
      ok: false,
      error: { code: 'no-results' },
    });
  });

  it('rejects a section that is not an array', () => {
    expect(parseAxeResults({ violations: {} })).toMatchObject({
      ok: false,
      error: { code: 'invalid-section' },
    });
  });
});
