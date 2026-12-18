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
  name: 'rosetta-template',
  packageName: 'rosetta-template',
  mainExport: 'createEmitter',
  version: '0.0',
  tagline: 'One-line pitch of your library.',
  description:
    'Two sentences on what it does and for whom. Replace this text, the features, the examples and the API list.',
  repo: 'https://github.com/PoliGold92/rosetta',
  npm: 'https://www.npmjs.com/package/rosetta-template',
  requirements:
    'Requires Node.js 22 or newer, or any modern browser. Ships ESM and CommonJS with type definitions.',
  badges: ['MIT', 'Zero dependencies', 'ESM + CJS', 'TypeScript'],
  stats: [
    { value: 0, label: 'dependencies', suffix: '' },
    { value: 100, label: 'test coverage', suffix: '%' },
    { value: 2, label: 'module formats', suffix: '' },
  ] as readonly Stat[],
  featuresTitle: 'Why this library',
  featuresLead: 'Three to six reasons, each in one sentence.',
  features: [
    { icon: '◇', title: 'Any framework', text: 'Plain TypeScript with no framework imports.' },
    {
      icon: '▣',
      title: 'Tiny and tree-shakeable',
      text: 'ESM and CommonJS, side-effect free, fully typed.',
    },
    {
      icon: '🛡',
      title: 'Supply chain you can audit',
      text: 'Published from CI with provenance and a CycloneDX SBOM.',
    },
  ],
  demo: [
    {
      code: "emitter.emit('saved', { id: '42' })",
      out: 'listener received { id: "42" }',
      ok: true,
    },
  ] as readonly DemoLine[],
  install: [
    { label: 'npm', code: 'npm install rosetta-template' },
    { label: 'pnpm', code: 'pnpm add rosetta-template' },
    { label: 'yarn', code: 'yarn add rosetta-template' },
    { label: 'bun', code: 'bun add rosetta-template' },
    {
      label: 'Browser',
      code: `<script type="module">\n  import { createEmitter } from 'https://esm.sh/rosetta-template';\n</script>`,
    },
  ],
  examples: [
    {
      label: 'Node.js',
      language: 'ts',
      file: 'index.ts',
      code: `import { createEmitter } from 'rosetta-template';

const emitter = createEmitter<{ saved: { id: string } }>();
const stop = emitter.on('saved', ({ id }) => { console.log(id); });
emitter.emit('saved', { id: '42' });
stop();`,
    },
  ],
  api: [
    {
      name: 'createEmitter<Events>()',
      returns: 'Emitter<Events>',
      text: 'Creates a typed event emitter with on, off, emit, clear and listenerCount.',
    },
  ],
  faq: [{ q: 'Replace me?', a: 'Yes. Write the questions your users actually ask.' }],
} as const;
