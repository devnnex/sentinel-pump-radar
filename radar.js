const tableDigits = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 });
const currency = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 5 });
export const e = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
export const number = value => value == null || !Number.isFinite(Number(value)) ? '—' : tableDigits.format(Number(value));
export const sol = value => value == null ? '—' : `${currency.format(Number(value))} SOL`;
export const unitSol = value => value == null ? '—' : sol(Number(value) / 1_000_000_000);
export const pct = value => value == null ? '—' : `${value > 0 ? '+' : ''}${number(value)}%`;
export const chip = (text, tone = '') => `<span class="chip ${tone}">${e(text)}</span>`;
export const btn = (text, action, tone = '', data = '') => `<button type="button" class="button ${tone}" data-action="${action}" ${data}>${e(text)}</button>`;
export const metric = (label, display, note) => `<div class="metric"><span>${e(label)}</span><b>${e(display)}</b><small>${e(note)}</small></div>`;
export const table = (cols, rows, blank) => rows.length ? `<div class="scroll-table"><table><thead><tr>${cols.map(label => `<th scope="col">${e(label)}</th>`).join('')}</tr></thead><tbody>
  ${rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<div class="blank">${e(blank)}</div>`;
export const pair = (label, value) => `<div class="summary"><span>${e(label)}</span><b>${e(value)}</b></div>`;
export const date = value => value ? new Intl.DateTimeFormat('es-CO', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value)) : '—';
export const shorten = value => value ? `${String(value).slice(0, 5)}…${String(value).slice(-4)}` : '—';
export const age = value => {
  const mins = Math.max(0, (Date.now() - +new Date(value)) / 60_000);
  if (mins < 1) return '< 1 m';
  if (mins < 60) return `${Math.floor(mins)} m`;
  if (mins < 1440) return `${Math.floor(mins / 60)} h`;
  return `${Math.floor(mins / 1440)} d`;
};

export function marketPhase(value) {
  return ({ detected: 'Detectado', curve: 'Curva', migrated: 'Migración', pool: 'PumpSwap' })[value] ?? 'Pendiente';
}

export function radarHeader(snapshot, action = '') {
  const live = snapshot?.services.feed?.status === 'connected';
  return `<section class="mast"><div><h1>Radar Pump.fun</h1><p>Lanzamientos de Solana, reservas en cadena y seguimiento de horas a días.</p></div>
   <div class="cluster"><span class="chip ${live ? 'good' : 'warn'}"><i class="bead"></i>${live ? 'Feed conectado' : 'Feed pendiente'}</span>${action}</div></section>
   <div class="metrics">${metric('Lanzamientos · 1 h', number(snapshot?.counts.hour), 'Detectados por el feed')}
   ${metric('Lanzamientos · 24 h', number(snapshot?.counts.day), 'Mints únicos')}
   ${metric('Marcados en cadena', number(snapshot?.counts.verified), 'Últimos 15 min')}
   ${metric('En seguimiento', number(snapshot?.counts.watch), 'Filtro de reserva y cobertura')}</div>`;
}

export function radarTable(snapshot, privateView = false) {
  return table(['Proyecto / mint', 'Antigüedad', 'Mercado', 'Precio SOL', 'Reserva SOL', '15 min', '1 hora', 'Top 10', 'Score', privateView ? 'Orden' : 'Fuentes'],
    (snapshot?.tokens ?? []).map(token => {
      const risk = token.flags.length > 0;
      const action = privateView ? btn('Cotizar', 'quote', 'compact', `data-mint="${e(token.mint)}"`)
        : `<a href="https://pump.fun/coin/${e(token.mint)}" rel="noopener noreferrer" target="_blank">Pump.fun ↗</a>`;
      const content = `<a class="asset" href="https://explorer.solana.com/address/${e(token.mint)}" target="_blank" rel="noopener noreferrer" title="${e(token.mint)}"><span class="coin">${e(token.symbol.slice(0, 3))}</span>
        <span><strong>${e(token.name)}</strong><small>${e(token.symbol)} · ${e(shorten(token.mint))}</small></span></a>`;
      return [content, e(age(token.detected_at)), `${chip(marketPhase(token.phase), token.phase === 'curve' || token.phase === 'pool' ? 'good' : '')}
        ${risk ? `<span title="${e(token.flags.join(' · '))}">${chip('Veto', 'bad')}</span>` : token.stale && token.observed_at ? chip('Antiguo', 'warn') : ''}`,
        e(sol(token.mark.priceSol)), e(number(token.mark.liquiditySol)),
        `<span class="${token.rank_detail.move15m > 0 ? 'positive' : token.rank_detail.move15m < 0 ? 'negative' : ''}">${e(pct(token.rank_detail.move15m))}</span>`,
        e(pct(token.rank_detail.move1h)), e(token.top10Pct == null ? '—' : `${number(token.top10Pct)}%`),
        token.rank === null ? '—' : `<span class="rank"><progress value="${e(token.rank)}" max="100" aria-label="Puntuación"></progress>${e(number(token.rank))}</span>`, action];
    }), 'Aún no hay lanzamientos para este filtro.');
}

export function radarCard(snapshot, filters, privateView = false) {
  return `<section class="card"><div class="card-head"><div><h2>Lanzamientos observados</h2><small>Curvas Pump.fun y pools canónicos PumpSwap expresados en SOL</small></div>
    <form class="cluster" id="radar-filter"><input name="term" aria-label="Buscar proyecto o mint" placeholder="Símbolo o mint" value="${e(filters.term)}">
      <select name="order" aria-label="Orden"><option value="rank" ${filters.order === 'rank' ? 'selected' : ''}>Por seguimiento</option><option value="recent" ${filters.order === 'recent' ? 'selected' : ''}>Más recientes</option></select>
      <button class="button" type="submit">Filtrar</button></form></div><div id="radar-results">${radarTable(snapshot, privateView)}</div></section>`;
}

export function activityFooter(snapshot) {
  return `<footer class="footer"><span>Feed de <a href="https://pumpportal.fun/data-api/real-time/" rel="noreferrer" target="_blank">PumpPortal</a> · Verificación de cuentas mediante Solana RPC</span>
    <span>${snapshot ? `Actualizado ${e(date(snapshot.asOf))}` : 'Esperando actualización'} · Score de seguimiento</span></footer>`;
}
