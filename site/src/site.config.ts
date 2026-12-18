/**
 * Everything that is specific to one library lives here and in `playground.ts`.
 * The rest of the site is generic: edit this file, the playground and the README, and the
 * documentation site is ready. Placeholder content below documents the `createEmitter` example.
 */
interface Stat {
  readonly value: number;
  readonly label: string;
  readonly suffix: string;
  readonly decimals?: number;
}

interface DemoLine {
  readonly code: string;
  readonly out: string;
  readonly ok: boolean;
}

export const site = {
  name: 'a11y-statement',
  packageName: '@poligold/a11y-statement',
  mainExport: 'evaluate',
  version: '0.2',
  tagline: 'From axe-core results to an honest accessibility statement.',
  description:
    'Maps axe-core findings to the web clauses of EN 301 549 (WCAG 2.2 AA) and computes a conformance status that never claims more than the tests can prove. Pure TypeScript, zero dependencies, any framework.',
  repo: 'https://github.com/PoliGold92/a11y-statement',
  npm: 'https://www.npmjs.com/package/@poligold/a11y-statement',
  requirements:
    'Requires Node.js 22 or newer, or any modern browser. Ships ESM and CommonJS with type definitions.',
  badges: ['MIT', 'Zero dependencies', 'EN 301 549 v3.2.1 and v4.1.1', 'TypeScript'],
  stats: [
    { value: 0, label: 'dependencies', suffix: '' },
    { value: 55, label: 'EN 301 549 web clauses', suffix: '' },
    { value: 2, label: 'standard editions', suffix: '' },
  ] as readonly Stat[],
  featuresTitle: 'Why this library',
  featuresLead: 'It does the mapping and the maths. You keep your scanner.',
  features: [
    {
      icon: '◇',
      title: 'Bring your own axe results',
      text: 'Takes the JSON from axe-core, Playwright or CI. No browser, no jsdom, no network.',
    },
    {
      icon: '▣',
      title: 'EN 301 549 v3.2.1 and v4.1.1',
      text: 'Every web clause of chapter 9, including the six WCAG 2.2 criteria added in v4.1.1.',
    },
    {
      icon: '🛡',
      title: 'Never over-claims',
      text: 'Automatic tests alone give "unverified". Fully compliant needs a manual result for every clause.',
    },
  ],
  demo: [
    {
      code: 'evaluate(mapToClauses(findings)).status',
      out: '"unverified"',
      ok: true,
    },
  ] as readonly DemoLine[],
  install: [
    { label: 'npm', code: 'npm install @poligold/a11y-statement' },
    { label: 'pnpm', code: 'pnpm add @poligold/a11y-statement' },
    { label: 'yarn', code: 'yarn add @poligold/a11y-statement' },
    { label: 'bun', code: 'bun add @poligold/a11y-statement' },
    {
      label: 'Browser',
      code: `<script type="module">\n  import { evaluate } from 'https://esm.sh/@poligold/a11y-statement';\n</script>`,
    },
  ],
  examples: [
    {
      label: 'Node.js',
      language: 'ts',
      file: 'statement.ts',
      code: `import { evaluate, mapToClauses, parseAxeResults } from '@poligold/a11y-statement';

const parsed = parseAxeResults(axeResults);
if (!parsed.ok) throw new Error(parsed.error.message);

const conformance = evaluate(mapToClauses(parsed.value), { manual, exemptions });
console.log(conformance.status, conformance.failing.map((c) => c.clause));`,
    },
  ],
  api: [
    {
      name: 'parseAxeResults(input)',
      returns: 'Result<Finding[], ParseError>',
      text: 'Reads the object returned by axe.run (or its JSON) into findings with their WCAG criteria.',
    },
    {
      name: 'mapToClauses(findings, options?)',
      returns: 'ClauseResult[]',
      text: 'Links findings to the web clauses of EN 301 549 v3.2.1 or v4.1.1, one entry per clause.',
    },
    {
      name: 'evaluate(clauses, options?)',
      returns: 'Conformance',
      text: 'Combines automatic results, manual checks and exemptions into a status and per-clause states.',
    },
    {
      name: 'buildStatement(conformance, meta)',
      returns: 'Statement',
      text: 'Builds the accessibility statement as plain JSON data.',
    },
    {
      name: 'renderHtml(statement, options?)',
      returns: 'string',
      text: 'Renders accessible HTML in English or Italian, with every text escaped.',
    },
    {
      name: 'clauseCatalog(standard)',
      returns: 'ClauseInfo[]',
      text: 'The clause list of an edition of the standard.',
    },
  ],
  faq: [
    {
      q: 'Can it tell me my site is fully compliant?',
      a: 'Only if you supply a manual check for every clause. axe-core covers only part of each criterion, so automatic results alone give "unverified".',
    },
    {
      q: 'Is this legal advice?',
      a: 'No. It is not affiliated with AgID or the European Commission. Have a specialist review your statement.',
    },
  ],
} as const;
