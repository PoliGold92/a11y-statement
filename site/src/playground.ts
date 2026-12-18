import { createEmitter } from '../../src/index.js';
import { escapeHtml, query } from './dom.js';

/**
 * The interactive demo. Replace it with a form that calls your library and shows the result.
 * Keep the contract: return an element, update an `aria-live` region, and handle the
 * `playground:load` event so other parts of the page can load an example.
 */
export function createPlayground(): HTMLElement {
  const root = document.createElement('div');
  root.className = 'playground';
  root.innerHTML = `
    <label class="pg-label" for="pg-input">Message to emit</label>
    <input id="pg-input" class="pg-input" value="hello" autocomplete="off" spellcheck="false" />
    <div class="pg-result" aria-live="polite" id="pg-out"></div>`;

  const emitter = createEmitter<{ message: string }>();
  const input = query<HTMLInputElement>('#pg-input', root);
  const out = query<HTMLElement>('#pg-out', root);
  emitter.on('message', (text) => {
    out.innerHTML = `<p>Listener received: <code>${escapeHtml(text)}</code></p>`;
  });
  const run = (): void => {
    emitter.emit('message', input.value);
  };
  input.addEventListener('input', run);
  root.addEventListener('playground:load', (event) => {
    input.value = (event as CustomEvent<string>).detail;
    run();
  });
  run();
  return root;
}
