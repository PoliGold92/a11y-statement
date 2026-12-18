import type { StatementMeta } from './statement.js';

/** Shared test data. */
export const meta: StatementMeta = {
  entityName: 'Example Srl',
  scope: [{ name: 'Shop', url: 'https://example.com', kind: 'website' }],
  preparedOn: '2026-12-18',
  method: 'Automated tests with axe-core.',
  feedbackUrl: 'https://example.com/contact',
  contactEmail: 'accessibility@example.com',
  enforcement: { name: 'AgID', url: 'https://www.agid.gov.it' },
  locale: 'en',
};
