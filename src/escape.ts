/**
 * Escapes text for use in HTML content and attribute values.
 *
 * @param text - Any string.
 * @returns The string with `& < > " '` replaced by entities.
 * @example
 * ```ts
 * escapeHtml('<b>"x"</b>'); // '&lt;b&gt;&quot;x&quot;&lt;/b&gt;'
 * ```
 */
export function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const SAFE_URL = /^https?:\/\//i;

/** An anchor for http(s) addresses; anything else (javascript:, data:) stays plain text. */
export function link(url: string, label: string): string {
  return SAFE_URL.test(url)
    ? `<a href="${escapeHtml(url)}">${escapeHtml(label)}</a>`
    : escapeHtml(label);
}
