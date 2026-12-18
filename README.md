<p align="center">
  <img src="docs/assets/banner.svg" alt="Library banner: replace docs/assets/banner.svg" width="100%" />
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/rosetta-template"><img alt="npm version" src="https://img.shields.io/npm/v/rosetta-template?color=7c5cff&label=npm" /></a>
  <a href="https://github.com/PoliGold92/rosetta/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/PoliGold92/rosetta/actions/workflows/ci.yml/badge.svg" /></a>
  <a href="https://sonarcloud.io/project/overview?id=PoliGold92_rosetta"><img alt="Quality gate" src="https://sonarcloud.io/api/project_badges/measure?project=PoliGold92_rosetta&metric=alert_status" /></a>
  <img alt="types included" src="https://img.shields.io/badge/types-included-3178c6" />
  <a href="./LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue" /></a>
</p>

<p align="center">
  <a href="https://poligold92.github.io/rosetta/"><strong>Live playground</strong></a> ·
  <a href="#install">Install</a> · <a href="#use-it-in-your-framework">Examples</a> · <a href="#api">API</a>
</p>

---

> **Template.** This is the Rosetta starter for framework-agnostic libraries. Every library made from it must ship a README and a documentation site like the reference one: [eu-identifiers](https://github.com/PoliGold92/eu-identifiers). Replace this block and everything marked `Replace`.

One paragraph: what the library does, for whom, and the single sentence that makes someone choose it. Then a code block that shows it in five lines.

```ts
import { createEmitter } from 'rosetta-template';

const emitter = createEmitter<{ saved: { id: string } }>();
emitter.on('saved', ({ id }) => console.log(id));
emitter.emit('saved', { id: '42' });
```

## Why

Three to six bullets, each a benefit and not a feature. Add an `[!IMPORTANT]` note for the main limitation, stated honestly.

## Install

```sh
npm install rosetta-template
```

## Use it in your framework

One collapsible block each for Angular, React and Vue (and Node.js when it applies), with code that compiles.

## API

Every export with signature, result type, one example and the failure behaviour.

## How we know it is right

Describe the test strategy and any independent reference used. Numbers, not adjectives.

## Security and supply chain

Provenance, SBOM, scanners, link to `SECURITY.md`.

## Roadmap, contributing, license

Keep an honest checklist. Link `CONTRIBUTING.md`. State the license.

## Documentation site checklist

- [ ] `site/src/site.config.ts` filled in (name, tagline, features, install, examples, API, FAQ)
- [ ] `site/src/playground.ts` calls the real library
- [ ] `docs/assets/banner.svg` and `site/public/favicon.svg` replaced
- [ ] GitHub Pages enabled, source "GitHub Actions"
- [ ] Opens in light and dark, keyboard works, `prefers-reduced-motion` respected

Run the site locally with `pnpm site:dev`. The pipeline and the one-time setup (Sonar, npm Trusted Publishing, Pages, branch protection) are in [docs/SETUP.md](./docs/SETUP.md).
