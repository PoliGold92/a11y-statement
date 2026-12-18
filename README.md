<p align="center">
  <img src="docs/assets/banner.svg" alt="a11y-statement: from axe-core results to an honest accessibility statement" width="100%" />
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@poligold/a11y-statement"><img alt="npm version" src="https://img.shields.io/npm/v/@poligold/a11y-statement?color=7c5cff&label=npm" /></a>
  <a href="https://github.com/PoliGold92/a11y-statement/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/PoliGold92/a11y-statement/actions/workflows/ci.yml/badge.svg" /></a>
  <a href="https://sonarcloud.io/project/overview?id=PoliGold92_a11y-statement"><img alt="Quality gate" src="https://sonarcloud.io/api/project_badges/measure?project=PoliGold92_a11y-statement&metric=alert_status" /></a>
  <img alt="types included" src="https://img.shields.io/badge/types-included-3178c6" />
  <img alt="zero dependencies" src="https://img.shields.io/badge/dependencies-0-2ea44f" />
  <a href="./LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue" /></a>
</p>

<p align="center">
  <a href="https://poligold92.github.io/a11y-statement/"><strong>Live playground</strong></a> ·
  <a href="#install">Install</a> · <a href="#use-it-in-your-framework">Examples</a> · <a href="#api">API</a> · <a href="#roadmap">Roadmap</a>
</p>

---

**a11y-statement** takes the results of [axe-core](https://github.com/dequelabs/axe-core), links each finding to the web clauses of **EN 301 549** (WCAG 2.2 AA), and computes a conformance status that never claims more than your tests can prove. It is plain TypeScript with no dependencies: no browser, no network, no framework.

```ts
import {
  buildStatement,
  evaluate,
  mapToClauses,
  parseAxeResults,
  renderHtml,
} from '@poligold/a11y-statement';

const parsed = parseAxeResults(axeResults);
if (!parsed.ok) throw new Error(parsed.error.message);

const conformance = evaluate(mapToClauses(parsed.value));
conformance.status; // 'unverified' until every clause has a manual result
conformance.failing.map((c) => c.clause); // ['9.1.1.1']

const statement = buildStatement(conformance, meta); // plain JSON data
const html = renderHtml(statement, { document: true }); // accessible HTML page (EU layout)
// Italian private operators: renderHtml(statement, { profile: 'agid', document: true })
```

## Why

- **Built for the European Accessibility Act.** Clauses follow EN 301 549 v4.1.1 (WCAG 2.2) and v3.2.1 (WCAG 2.1); choose per run.
- **Honest by design.** axe-core automates only part of each criterion. Automatic results alone give `unverified`; `fully-compliant` needs a manual `pass` or `not-applicable` for every clause.
- **Bring your own scanner.** Feed it the JSON from axe-core, Playwright, Storybook or your CI. It does the mapping and the maths.
- **Documented exemptions.** Declare failing clauses as disproportionate burden, out of scope or not yet fixed, each with a reason, as the EU model statement asks.
- **Tiny and safe.** Zero runtime dependencies, side-effect free, SSR-safe, ESM and CommonJS with types.

> [!IMPORTANT]
> This library is **not legal advice** and is not affiliated with AgID or the European Commission. A clean automatic run is a starting point, never a certificate. The statement layout follows the EU model (Implementing Decision (EU) 2018/1523). The AgID layout follows the published model for private operators (Allegato 1 to the AgID guidelines on accessibility). A legal and language review of the Italian text is still to come, see the [roadmap](#roadmap). Until then treat the Italian text as a draft.

## Install

```sh
npm install @poligold/a11y-statement
```

Works with pnpm, yarn and bun too. Requires Node.js 22 or newer, or any modern browser.

## Use it in your framework

The library is plain functions, so it runs wherever your accessibility tests run.

<details>
<summary><strong>Node.js with Playwright</strong></summary>

```ts
import AxeBuilder from '@axe-core/playwright';
import { evaluate, mapToClauses, parseAxeResults } from '@poligold/a11y-statement';

const axeResults = await new AxeBuilder({ page })
  .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
  .analyze();
const parsed = parseAxeResults(axeResults);
if (parsed.ok) console.log(evaluate(mapToClauses(parsed.value)).status);
```

</details>

<details>
<summary><strong>Angular</strong></summary>

```ts
import { Injectable } from '@angular/core';
import {
  evaluate,
  mapToClauses,
  parseAxeResults,
  type Conformance,
} from '@poligold/a11y-statement';

@Injectable({ providedIn: 'root' })
export class AccessibilityReport {
  summarize(axeResults: unknown): Conformance | undefined {
    const parsed = parseAxeResults(axeResults);
    return parsed.ok ? evaluate(mapToClauses(parsed.value)) : undefined;
  }
}
```

</details>

<details>
<summary><strong>React</strong></summary>

```tsx
import { useMemo } from 'react';
import { evaluate, mapToClauses, parseAxeResults } from '@poligold/a11y-statement';

export function Status({ axeResults }: { axeResults: unknown }) {
  const status = useMemo(() => {
    const parsed = parseAxeResults(axeResults);
    return parsed.ok ? evaluate(mapToClauses(parsed.value)).status : 'invalid input';
  }, [axeResults]);
  return <p>Conformance: {status}</p>;
}
```

</details>

<details>
<summary><strong>Vue</strong></summary>

```vue
<script setup lang="ts">
import { computed } from 'vue';
import { evaluate, mapToClauses, parseAxeResults } from '@poligold/a11y-statement';

const props = defineProps<{ axeResults: unknown }>();
const status = computed(() => {
  const parsed = parseAxeResults(props.axeResults);
  return parsed.ok ? evaluate(mapToClauses(parsed.value)).status : 'invalid input';
});
</script>

<template>
  <p>Conformance: {{ status }}</p>
</template>
```

</details>

## API

Every function is pure and returns plain data.

| Export                            | Returns                         | What it does                                                                           |
| --------------------------------- | ------------------------------- | -------------------------------------------------------------------------------------- |
| `parseAxeResults(input)`          | `Result<Finding[], ParseError>` | Reads axe-core results into findings with their WCAG criteria. Never throws.           |
| `criteriaFromTags(tags)`          | `string[]`                      | Turns tags like `wcag143` into criterion numbers like `1.4.3`.                         |
| `mapToClauses(findings, options)` | `ClauseResult[]`                | One entry per EN 301 549 web clause, with `fail`, `review`, `auto-pass` or `untested`. |
| `bestPracticeFindings(findings)`  | `Finding[]`                     | Findings tied to no criterion: recommendations, not legal failures.                    |
| `evaluate(clauses, options)`      | `Conformance`                   | Status, per-clause state, failing, exempted and unverified lists, counts.              |
| `clauseCatalog(standard)`         | `ClauseInfo[]`                  | The 50 (v3.2.1) or 55 (v4.1.1) web clauses.                                            |

**Status rules.** `fully-compliant` only when every clause has a manual `pass` or `not-applicable` and nothing fails. Failing clauses give `partially-compliant`, or `non-compliant` when at least half fail (`nonCompliantRatio`). Automatic results alone give `unverified`. A manual pass never overrides an axe violation. An exemption without a reason is ignored.

**Failure behaviour.** Bad input returns `{ ok: false, error }` and never throws.

## How we know it is right

- 63 tests; 100% line and function coverage, 97% branch, with a 90% gate in CI.
- The generated HTML uses semantic landmarks, a single `h1`, a language attribute and plain tables; it was audited with axe-core during development (WCAG 2.2 A/AA, English and Italian) with no violations. Colour contrast is not checked because the output carries no styles.
- Hostile input (`<script>`, `javascript:` and `data:` addresses) is covered by tests.
- The clause catalog is checked against the structure of the standard: 50 clauses in v3.2.1 (30 A, 20 AA), 55 in v4.1.1 (the six WCAG 2.2 additions, minus 4.1.1 Parsing).
- A dedicated suite tests the honesty contract: automatic results alone can never produce `fully-compliant`.

## Security and supply chain

Zero runtime dependencies. CI runs CodeQL, Semgrep and Trivy and blocks on high or critical findings. Releases are published from CI with npm provenance and carry a CycloneDX SBOM. See [SECURITY.md](./SECURITY.md) to report a vulnerability privately.

## Roadmap

- [x] 0.1: parse axe-core results, EN 301 549 clause catalog (v3.2.1, v4.1.1), mapping, evaluation, exemptions
- [x] 0.2: statement model and JSON Schema, accessible HTML renderer for the EU layout (it, en), audit report
- [x] 0.3: AgID layout for private operators (`profile: 'agid'`), follows Allegato 1 to the AgID guidelines
- [ ] 0.4: `<accessibility-statement>` Lit component (separate package)
- [ ] 0.5: input adapters for other scanners, statement diff, manual results from files
- [ ] 1.0: stable API after a legal and language review of the texts

## Contributing and license

See [CONTRIBUTING.md](./CONTRIBUTING.md). Released under the [MIT license](./LICENSE).
