import { describe, expect, it } from 'vitest';
import { clauseCatalog } from './catalog.js';

describe('clauseCatalog', () => {
  it('has 50 clauses in 3.2.1 and 55 in 4.1.1', () => {
    expect(clauseCatalog('3.2.1')).toHaveLength(50);
    expect(clauseCatalog('4.1.1')).toHaveLength(55);
  });

  it('numbers clauses 9.<criterion>', () => {
    const contrast = clauseCatalog('4.1.1').find((c) => c.criterion === '1.4.3');
    expect(contrast).toMatchObject({ clause: '9.1.4.3', level: 'AA' });
  });

  it('adds the six WCAG 2.2 criteria and drops Parsing in 4.1.1', () => {
    const v3 = new Set(clauseCatalog('3.2.1').map((c) => c.criterion));
    const v4 = new Set(clauseCatalog('4.1.1').map((c) => c.criterion));
    const added = [...v4].filter((c) => !v3.has(c));
    expect(added.sort()).toEqual(['2.4.11', '2.5.7', '2.5.8', '3.2.6', '3.3.7', '3.3.8']);
    expect(v3.has('4.1.1')).toBe(true);
    expect(v4.has('4.1.1')).toBe(false);
  });

  it('has 30 level A and 20 level AA criteria in 3.2.1', () => {
    const levels = clauseCatalog('3.2.1').map((c) => c.level);
    expect(levels.filter((l) => l === 'A')).toHaveLength(30);
    expect(levels.filter((l) => l === 'AA')).toHaveLength(20);
  });

  it('returns the same list on every call', () => {
    expect(clauseCatalog('4.1.1')).toBe(clauseCatalog('4.1.1'));
  });
});
