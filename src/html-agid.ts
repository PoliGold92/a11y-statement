import { escapeHtml, link } from './escape.js';
import type { ConformanceStatus } from './types.js';
import type { AgidInfo, NonAccessibleItem, ScopeItem, Statement } from './statement.js';

const STANDARD = 'appendice A della norma UNI CEI EN 301549';

const STATUS_NAME: Readonly<Record<ConformanceStatus, string>> = {
  'fully-compliant': 'Conforme',
  'partially-compliant': 'Parzialmente conforme',
  'non-compliant': 'Non conforme',
  unverified: 'Non ancora verificato',
};

const STATUS_TEXT: Readonly<Record<ConformanceStatus, string>> = {
  'fully-compliant': `I servizi elencati in questa dichiarazione sono pienamente conformi ai requisiti previsti dall’${STANDARD}.`,
  'partially-compliant': `I servizi elencati in questa dichiarazione sono parzialmente conformi ai requisiti previsti dall’${STANDARD} in ragione dei casi di non conformità e delle deroghe elencati di seguito.`,
  'non-compliant': `I servizi elencati in questa dichiarazione non sono conformi ai requisiti previsti dall’${STANDARD}. I casi di non conformità e le deroghe sono elencati di seguito.`,
  unverified:
    'Sono stati eseguiti solo test automatici, che non bastano a dichiarare la conformità. Le opzioni «conforme», «parzialmente conforme» e «non conforme» del modello AgID si possono scegliere solo dopo una valutazione.',
};

function nouns(scope: readonly ScopeItem[]): { own: string; plain: string } {
  const site = scope.some((item) => item.kind === 'website');
  const app = scope.some((item) => item.kind === 'app');
  if (site && app) {
    return {
      own: 'il proprio sito web e la propria applicazione mobile',
      plain: 'sito web e applicazione mobile',
    };
  }
  return app
    ? { own: 'la propria applicazione mobile', plain: 'applicazione mobile' }
    : { own: 'il proprio sito web', plain: 'sito web' };
}

function items(rows: readonly NonAccessibleItem[]): string {
  if (rows.length === 0) return '<p>Nessuno.</p>';
  const list = rows
    .map((row) => {
      const alternative =
        row.alternative === undefined
          ? ''
          : ` Alternativa accessibile: ${escapeHtml(row.alternative)}`;
      return `<li><strong>${escapeHtml(row.clause)}</strong> ${escapeHtml(row.title)}. ${escapeHtml(row.reason)}${alternative}</li>`;
    })
    .join('');
  return `<ul>${list}</ul>`;
}

function dated(label: string, date: string): string {
  return `<p>${label} <time datetime="${escapeHtml(date)}">${escapeHtml(date)}</time>.</p>`;
}

function information(agid: AgidInfo | undefined): string {
  if (agid === undefined) return '';
  const rows: string[] = [];
  if (agid.publishedOn !== undefined) {
    rows.push(
      `<li>Data di pubblicazione: <time datetime="${escapeHtml(agid.publishedOn)}">${escapeHtml(agid.publishedOn)}</time></li>`,
    );
  }
  if (agid.usabilityTested !== undefined) {
    rows.push(`<li>Test di usabilità effettuati: ${agid.usabilityTested ? 'sì' : 'no'}</li>`);
  }
  if (agid.cms !== undefined) rows.push(`<li>CMS utilizzato: ${escapeHtml(agid.cms)}</li>`);
  if (agid.mobileOs !== undefined && agid.mobileOs.length > 0) {
    const names = agid.mobileOs.map((os) => (os === 'ios' ? 'iOS' : 'Android')).join(', ');
    rows.push(`<li>Sistemi operativi dell’applicazione mobile: ${names}</li>`);
  }
  const site =
    rows.length > 0
      ? `<h2>Informazioni sul sito / applicazione mobile</h2><ul>${rows.join('')}</ul>`
      : '';
  const structure: string[] = [];
  if (agid.employeesWithDisabilities !== undefined) {
    structure.push(
      `<li>Numero di dipendenti con disabilità: ${String(agid.employeesWithDisabilities)}</li>`,
    );
  }
  if (agid.workstationsForEmployeesWithDisabilities !== undefined) {
    structure.push(
      `<li>Numero di postazioni di lavoro per dipendenti con disabilità: ${String(agid.workstationsForEmployeesWithDisabilities)}</li>`,
    );
  }
  const body =
    structure.length > 0
      ? `<h2>Informazioni sulla struttura</h2><ul>${structure.join('')}</ul>`
      : '';
  return `${site}${body}`;
}

/**
 * Renders a statement in the layout of AgID's model for private operators (Allegato 1 to the
 * guidelines on accessibility, law 4/2004 art. 3 para. 1-bis). The text is always Italian.
 * An unverified evaluation is never presented as one of the model's three conformance options.
 *
 * @param statement - A built statement.
 * @param asDocument - `true` returns a complete page.
 * @returns An HTML string.
 */
export function renderAgidHtml(statement: Statement, asDocument: boolean): string {
  const { own, plain } = nouns(statement.scope);
  const na = statement.nonAccessible;
  const scope = statement.scope.map((item) => `<li>${link(item.url, item.name)}</li>`).join('');
  const unverified =
    statement.unverified.length === 0
      ? ''
      : `<h3>Requisiti non ancora verificati</h3><ul>${statement.unverified
          .map(
            (row) => `<li><strong>${escapeHtml(row.clause)}</strong> ${escapeHtml(row.title)}</li>`,
          )
          .join('')}</ul>`;
  const review =
    statement.lastReviewOn === undefined
      ? ''
      : dated('La dichiarazione è stata riesaminata da ultimo il', statement.lastReviewOn);
  const fragment = `<article lang="it">
<h1>Dichiarazione di accessibilità</h1>
<p>${escapeHtml(statement.entityName)} si impegna a rendere accessibile ${own}, conformemente alla legge 9 gennaio 2004, n. 4. La presente dichiarazione di accessibilità si applica a ${plain}:</p>
<ul>${scope}</ul>
<h2>Stato di conformità</h2>
<p><strong>${STATUS_NAME[statement.status]}</strong></p>
<p>${STATUS_TEXT[statement.status]}</p>
<p>Edizione di riferimento: EN 301 549 v${escapeHtml(statement.standard)}.</p>
<h2>Contenuti non accessibili</h2>
<h3>a) Inosservanza della legge 9 gennaio 2004, n. 4</h3>
${items(na.nonCompliant)}
<h3>b) Onere sproporzionato (articolo 3-ter della legge 9 gennaio 2004, n. 4)</h3>
${items(na.disproportionateBurden)}
<h3>c) Contenuto non rientrante nell’ambito della legislazione applicabile</h3>
${items(na.outOfScope)}
${unverified}
<h2>Redazione della dichiarazione di accessibilità</h2>
${dated('La presente dichiarazione è stata redatta il', statement.preparedOn)}
<p>Le informazioni sono ricavate da: ${escapeHtml(statement.method)}</p>
${review}
<h2>Modalità di invio delle segnalazioni e recapiti del soggetto erogatore</h2>
<p>${link(statement.feedbackUrl, statement.feedbackUrl)}</p>
<p>Responsabile delle segnalazioni: <a href="mailto:${escapeHtml(statement.contactEmail)}">${escapeHtml(statement.contactEmail)}</a></p>
<h2>Modalità di invio delle segnalazioni all’AgID</h2>
<p>In caso di risposta insoddisfacente o di mancata risposta, nel termine di trenta giorni, alla notifica o alla richiesta, l’interessato può inoltrare una segnalazione utilizzando la modalità indicata nel sito istituzionale di AgID: ${link(statement.enforcement.url, statement.enforcement.name)}.</p>
${information(statement.agid)}
</article>`;
  if (!asDocument) return fragment;
  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Dichiarazione di accessibilità - ${escapeHtml(statement.entityName)}</title>
</head>
<body>
<main>
${fragment}
</main>
</body>
</html>
`;
}
