import type { ConformanceStatus } from './types.js';
import type { Locale } from './statement.js';

/** All the fixed text of a generated statement in one language. */
export interface Strings {
  readonly title: string;
  readonly intro: (entity: string, standard: string) => string;
  readonly statusHeading: string;
  readonly status: Readonly<Record<ConformanceStatus, string>>;
  readonly statusText: Readonly<Record<ConformanceStatus, string>>;
  readonly scopeHeading: string;
  readonly nonAccessibleHeading: string;
  readonly nonCompliantHeading: string;
  readonly burdenHeading: string;
  readonly outOfScopeHeading: string;
  readonly unverifiedHeading: string;
  readonly unverifiedText: string;
  readonly none: string;
  readonly clause: string;
  readonly requirement: string;
  readonly reason: string;
  readonly alternative: string;
  readonly preparationHeading: string;
  readonly preparedOn: string;
  readonly method: string;
  readonly lastReview: string;
  readonly feedbackHeading: string;
  readonly feedbackText: string;
  readonly contact: string;
  readonly enforcementHeading: string;
  readonly enforcementText: string;
  readonly kind: { readonly website: string; readonly app: string };
  readonly clauseTableCaption: (heading: string) => string;
}

/** A text in English and in Italian, in this order. */
type Pair = readonly [en: string, it: string];

const STATUS_NAMES: Readonly<Record<ConformanceStatus, Pair>> = {
  'fully-compliant': ['Fully compliant', 'Pienamente conforme'],
  'partially-compliant': ['Partially compliant', 'Parzialmente conforme'],
  'non-compliant': ['Not compliant', 'Non conforme'],
  unverified: ['Not yet verified', 'Non ancora verificato'],
};

const STATUS_TEXTS: Readonly<Record<ConformanceStatus, Pair>> = {
  'fully-compliant': [
    'The services below meet every requirement.',
    'I servizi indicati rispettano tutti i requisiti.',
  ],
  'partially-compliant': [
    'The services below are partially compliant, because of the non-compliances and exceptions listed in this statement.',
    'I servizi indicati sono parzialmente conformi, a causa delle non conformità e delle deroghe elencate in questa dichiarazione.',
  ],
  'non-compliant': [
    'The services below are not compliant. The non-compliances are listed below.',
    'I servizi indicati non sono conformi. Le non conformità sono elencate di seguito.',
  ],
  unverified: [
    'Only automatic tests have been run. They cannot confirm that a requirement is met, so conformance has not been verified yet.',
    'Sono stati eseguiti solo test automatici. Non bastano a confermare che un requisito sia rispettato, quindi la conformità non è ancora stata verificata.',
  ],
};

/** Fixed text that is a plain string, in English and Italian. */
const TEXTS: Readonly<Record<PlainKey, Pair>> = {
  title: ['Accessibility statement', 'Dichiarazione di accessibilità'],
  statusHeading: ['Conformance status', 'Stato di conformità'],
  scopeHeading: ['Services covered', 'Servizi interessati'],
  nonAccessibleHeading: ['Content that is not accessible', 'Contenuti non accessibili'],
  nonCompliantHeading: ['Non-compliance with the requirements', 'Non conformità ai requisiti'],
  burdenHeading: ['Disproportionate burden', 'Onere sproporzionato'],
  outOfScopeHeading: ['Content outside the scope', 'Contenuti fuori dall’ambito di applicazione'],
  unverifiedHeading: ['Requirements not yet verified', 'Requisiti non ancora verificati'],
  unverifiedText: [
    'No automatic or manual check has confirmed these requirements yet.',
    'Nessuna verifica, automatica o manuale, ha ancora confermato questi requisiti.',
  ],
  none: ['None.', 'Nessuno.'],
  clause: ['Clause', 'Clausola'],
  requirement: ['Requirement', 'Requisito'],
  reason: ['Reason', 'Motivo'],
  alternative: ['Accessible alternative', 'Alternativa accessibile'],
  preparationHeading: ['Preparation of this statement', 'Redazione della dichiarazione'],
  preparedOn: ['Prepared on', 'Redatta il'],
  method: ['Method', 'Metodo'],
  lastReview: ['Last reviewed on', 'Ultima revisione il'],
  feedbackHeading: ['Feedback and contact', 'Feedback e contatti'],
  feedbackText: [
    'To report an accessibility problem or ask for content that is not accessible, use the link below or write to us.',
    'Per segnalare un problema di accessibilità o richiedere contenuti non accessibili, usa il link seguente o scrivici.',
  ],
  contact: ['Contact', 'Contatto'],
  enforcementHeading: ['Enforcement procedure', 'Procedura di attuazione'],
  enforcementText: [
    'If the answer to your report is not satisfactory, you can contact the following body.',
    'Se la risposta alla segnalazione non è soddisfacente, puoi rivolgerti al seguente organismo.',
  ],
};

type PlainKey = Exclude<
  keyof Strings,
  'intro' | 'status' | 'statusText' | 'kind' | 'clauseTableCaption'
>;

function pick(pair: Pair, index: 0 | 1): string {
  return pair[index];
}

function mapStatus(
  source: Readonly<Record<ConformanceStatus, Pair>>,
  index: 0 | 1,
): Readonly<Record<ConformanceStatus, string>> {
  return {
    'fully-compliant': pick(source['fully-compliant'], index),
    'partially-compliant': pick(source['partially-compliant'], index),
    'non-compliant': pick(source['non-compliant'], index),
    unverified: pick(source.unverified, index),
  };
}

function build(index: 0 | 1): Strings {
  const plain = Object.fromEntries(
    Object.entries(TEXTS).map(([key, pair]) => [key, pick(pair, index)]),
  ) as Record<PlainKey, string>;
  return {
    ...plain,
    intro: (entity, standard) =>
      index === 0
        ? `${entity} is committed to making its digital services accessible. This statement refers to EN 301 549 v${standard}, which includes WCAG 2.2 level AA from v4.1.1.`
        : `${entity} si impegna a rendere accessibili i propri servizi digitali. Questa dichiarazione fa riferimento alla norma EN 301 549 v${standard}, che dalla v4.1.1 include il livello AA delle WCAG 2.2.`,
    status: mapStatus(STATUS_NAMES, index),
    statusText: mapStatus(STATUS_TEXTS, index),
    kind: index === 0 ? { website: 'Website', app: 'App' } : { website: 'Sito web', app: 'App' },
    clauseTableCaption: (heading) => heading,
  };
}

const EN = build(0);
const IT = build(1);

/**
 * Returns the fixed text of a statement in a language.
 *
 * @param locale - `'en'` or `'it'`.
 * @returns The strings for that language.
 * @example
 * ```ts
 * stringsFor('it').status['partially-compliant']; // 'Parzialmente conforme'
 * ```
 */
export function stringsFor(locale: Locale): Strings {
  return locale === 'it' ? IT : EN;
}
