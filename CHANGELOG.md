# @poligold/a11y-statement

## 0.3.0

### Minor Changes

- [#12](https://github.com/PoliGold92/a11y-statement/pull/12) [`2b95e22`](https://github.com/PoliGold92/a11y-statement/commit/2b95e22fd183d795fa433f0f596f5ffb9091c0bf) Thanks [@PoliGold92](https://github.com/PoliGold92)! - Add the AgID layout for private operators: `renderHtml(statement, { profile: 'agid' })` follows the sections of Allegato 1 to the AgID guidelines on accessibility (always in Italian), and `StatementMeta.agid` carries the extra facts the model asks for (publication date, usability tests, CMS, mobile operating systems, structure figures). An unverified evaluation is never shown as one of the model's three conformance options.

## 0.2.0

### Minor Changes

- Add the statement model and renderers: `buildStatement`, `validateStatement`, `statementJsonSchema`, `renderHtml` (EU layout, English and Italian, accessible and escaped) and `renderAuditReport`.

## 0.1.0

### Minor Changes

- Add the 0.1 core: `parseAxeResults`, `criteriaFromTags`, `mapToClauses`, `bestPracticeFindings`, `evaluate` and `clauseCatalog`, with EN 301 549 v3.2.1 and v4.1.1 web clauses.
