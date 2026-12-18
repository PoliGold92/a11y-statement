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

const en: Strings = {
  title: 'Accessibility statement',
  intro: (entity, standard) =>
    `${entity} is committed to making its digital services accessible. This statement refers to EN 301 549 v${standard}, which includes WCAG 2.2 level AA from v4.1.1.`,
  statusHeading: 'Conformance status',
  status: {
    'fully-compliant': 'Fully compliant',
    'partially-compliant': 'Partially compliant',
    'non-compliant': 'Not compliant',
    unverified: 'Not yet verified',
  },
  statusText: {
    'fully-compliant': 'The services below meet every requirement.',
    'partially-compliant':
      'The services below are partially compliant, because of the non-compliances and exceptions listed in this statement.',
    'non-compliant': 'The services below are not compliant. The non-compliances are listed below.',
    unverified:
      'Only automatic tests have been run. They cannot confirm that a requirement is met, so conformance has not been verified yet.',
  },
  scopeHeading: 'Services covered',
  nonAccessibleHeading: 'Content that is not accessible',
  nonCompliantHeading: 'Non-compliance with the requirements',
  burdenHeading: 'Disproportionate burden',
  outOfScopeHeading: 'Content outside the scope',
  unverifiedHeading: 'Requirements not yet verified',
  unverifiedText: 'No automatic or manual check has confirmed these requirements yet.',
  none: 'None.',
  clause: 'Clause',
  requirement: 'Requirement',
  reason: 'Reason',
  alternative: 'Accessible alternative',
  preparationHeading: 'Preparation of this statement',
  preparedOn: 'Prepared on',
  method: 'Method',
  lastReview: 'Last reviewed on',
  feedbackHeading: 'Feedback and contact',
  feedbackText:
    'To report an accessibility problem or ask for content that is not accessible, use the link below or write to us.',
  contact: 'Contact',
  enforcementHeading: 'Enforcement procedure',
  enforcementText:
    'If the answer to your report is not satisfactory, you can contact the following body.',
  kind: { website: 'Website', app: 'App' },
  clauseTableCaption: (heading) => heading,
};

const it: Strings = {
  title: 'Dichiarazione di accessibilità',
  intro: (entity, standard) =>
    `${entity} si impegna a rendere accessibili i propri servizi digitali. Questa dichiarazione fa riferimento alla norma EN 301 549 v${standard}, che dalla v4.1.1 include il livello AA delle WCAG 2.2.`,
  statusHeading: 'Stato di conformità',
  status: {
    'fully-compliant': 'Pienamente conforme',
    'partially-compliant': 'Parzialmente conforme',
    'non-compliant': 'Non conforme',
    unverified: 'Non ancora verificato',
  },
  statusText: {
    'fully-compliant': 'I servizi indicati rispettano tutti i requisiti.',
    'partially-compliant':
      'I servizi indicati sono parzialmente conformi, a causa delle non conformità e delle deroghe elencate in questa dichiarazione.',
    'non-compliant':
      'I servizi indicati non sono conformi. Le non conformità sono elencate di seguito.',
    unverified:
      'Sono stati eseguiti solo test automatici. Non bastano a confermare che un requisito sia rispettato, quindi la conformità non è ancora stata verificata.',
  },
  scopeHeading: 'Servizi interessati',
  nonAccessibleHeading: 'Contenuti non accessibili',
  nonCompliantHeading: 'Non conformità ai requisiti',
  burdenHeading: 'Onere sproporzionato',
  outOfScopeHeading: 'Contenuti fuori dall’ambito di applicazione',
  unverifiedHeading: 'Requisiti non ancora verificati',
  unverifiedText: 'Nessuna verifica, automatica o manuale, ha ancora confermato questi requisiti.',
  none: 'Nessuno.',
  clause: 'Clausola',
  requirement: 'Requisito',
  reason: 'Motivo',
  alternative: 'Alternativa accessibile',
  preparationHeading: 'Redazione della dichiarazione',
  preparedOn: 'Redatta il',
  method: 'Metodo',
  lastReview: 'Ultima revisione il',
  feedbackHeading: 'Feedback e contatti',
  feedbackText:
    'Per segnalare un problema di accessibilità o richiedere contenuti non accessibili, usa il link seguente o scrivici.',
  contact: 'Contatto',
  enforcementHeading: 'Procedura di attuazione',
  enforcementText:
    'Se la risposta alla segnalazione non è soddisfacente, puoi rivolgerti al seguente organismo.',
  kind: { website: 'Sito web', app: 'App' },
  clauseTableCaption: (heading) => heading,
};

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
  return locale === 'it' ? it : en;
}
