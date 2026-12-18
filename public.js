import { apiOrigin } from './public-config.js';
import { activityFooter, chip, e, radarCard, radarHeader, radarTable } from './radar.js';

const root = document.querySelector('#workspace');
const formState = { term: '', order: 'rank' };
let loaded = false;
const consoleUrl = new URL('/pump/', apiOrigin).href;
document.querySelector('#top-actions').innerHTML = `<a class="button primary" href="${e(consoleUrl)}">Abrir panel privado ↗</a>`;

async function refresh() {
  try {
    const url = new URL('/api/v1/public/pump', apiOrigin);
    url.search = new URLSearchParams(formState);
    const result = await fetch(url, { credentials: 'omit', signal: AbortSignal.timeout(9000) });
    if (!result.ok) throw new Error('Datos temporalmente inaccesibles');
    const snapshot = await result.json();
    if (!loaded) {
      root.innerHTML = radarHeader(snapshot, chip('Radar público', 'info')) + radarCard(snapshot, formState) + activityFooter(snapshot);
      loaded = true;
    } else {
      root.querySelector('#radar-results').innerHTML = radarTable(snapshot);
      const template = document.createElement('template');
      template.innerHTML = radarHeader(snapshot, chip('Radar público', 'info'));
      const [mast, metrics] = template.content.children;
      root.querySelector('.mast').replaceWith(mast);
      root.querySelector('.metrics').replaceWith(metrics);
      root.querySelector('.footer').outerHTML = activityFooter(snapshot);
    }
  } catch {
    if (!loaded) root.innerHTML = radarHeader(null) + '<div class="card blank">El radar está esperando conexión con el VPS. Se actualizará automáticamente.</div>';
    else root.querySelector('.mast .chip').textContent = 'Últimos datos · reconectando';
  }
}
document.addEventListener('submit', event => {
  if (event.target.id !== 'radar-filter') return;
  event.preventDefault();
  const form = new FormData(event.target);
  formState.term = form.get('term').trim();
  formState.order = form.get('order');
  void refresh();
});
await refresh();
setInterval(refresh, 18_000);
