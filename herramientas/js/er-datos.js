/* Herramientas de Eternal Reapers con datos reales:
   - El roster sale de la hermandad (WG Sync o el roster guardado en la web), no de ejemplos.
   - Se quitan los datos de ejemplo que traía el launcher viejo (EC, asistencia, botín, banco, SoftReserve…).
   - El Banco de Hermandad muestra lo que hay en el banco del juego, subido por WG Sync. */
(function () {
  if (window.WG_MODE !== 'er-tools') return;
  const CF = { DEATHKNIGHT: 'dk', DRUID: 'druida', WARRIOR: 'war', PRIEST: 'sacer', MAGE: 'mago', SHAMAN: 'chaman', ROGUE: 'picaro', PALADIN: 'pala', WARLOCK: 'brujo', HUNTER: 'caza' };
  const RANGO = (x) => (x.ri === 0 ? 'GM' : x.ri === 1 ? 'Oficial' : String(x.r || 'Miembro'));

  /* ---------- 1. Huella de los datos de ejemplo (para quitarlos sin tocar los reales) ---------- */
  const DEMO_NAMES = new Set(MEMBERS.map((m) => m.n.toLowerCase()).concat(['eldrin', 'morgana']));
  const firma = (o) => { try { const c = Object.assign({}, o); ['id', 'date', 'lock', 'locked', 'stock'].forEach((k) => delete c[k]); return JSON.stringify(c); } catch (e) { return ''; } };
  const DS = defaultState();
  const DEMO = {};
  ['news', 'customEvents', 'applications', 'attendance', 'loot', 'bank', 'dkpLogs', 'sr', 'market', 'notifs'].forEach((k) => { DEMO[k] = new Set((DS[k] || []).map(firma)); });
  const DEMO_FEED = new Set(DS.feed || []);
  const DEMO_CHAT = new Set(Object.values(DS.chat || {}).flat().map((m) => JSON.stringify(m)));
  const DEMO_DKP = DS.dkp || {};

  /* ---------- 2. Roster real ---------- */
  let roster = window.ER_ROSTER || { ts: 0, list: [] };
  function aplicarRoster() {
    const real = (roster.list || []).filter((x) => (x.l || 0) >= 80).map((x) => ({
      _id: 'm-' + x.n, n: x.n, cls: CF[x.cf] || 'war', spec: '', gs: 0, rank: RANGO(x), st: x.o ? 'on' : 'off', note: String(x.r || '')
    }));
    if (!real.length) return;
    MEMBERS.splice(0, MEMBERS.length, ...real);
  }
  const realNames = () => new Set((roster.list || []).map((x) => String(x.n).toLowerCase()));

  /* ---------- 3. Limpieza de ejemplos ---------- */
  function limpiar() {
    if (typeof S !== 'object' || !S) return;
    const reales = realNames();
    const esDemoNombre = (n) => DEMO_NAMES.has(String(n || '').toLowerCase()) && !reales.has(String(n || '').toLowerCase());
    Object.keys(DEMO).forEach((k) => { if (Array.isArray(S[k])) S[k] = S[k].filter((x) => !DEMO[k].has(firma(x))); });
    if (Array.isArray(S.sr)) S.sr.forEach((e) => { if (Array.isArray(e.reserves)) e.reserves = e.reserves.filter((r) => !esDemoNombre(r.user)); });
    if (Array.isArray(S.attendance)) S.attendance.forEach((a) => { if (Array.isArray(a.present)) a.present = a.present.filter((n) => !esDemoNombre(n)); });
    if (S.dkp) Object.keys(S.dkp).forEach((n) => { const d = DEMO_DKP[n], v = S.dkp[n]; if (d && v && d.cur === v.cur && d.spent === v.spent && d.life === v.life) delete S.dkp[n]; });
    if (Array.isArray(S.feed)) S.feed = S.feed.filter((f) => !DEMO_FEED.has(f));
    if (S.chat) Object.keys(S.chat).forEach((r) => { if (Array.isArray(S.chat[r])) S.chat[r] = S.chat[r].filter((m) => !DEMO_CHAT.has(JSON.stringify(m))); });
    if (Array.isArray(S.comp)) S.comp = S.comp.map((n) => (n && esDemoNombre(n) ? null : n));
    if (S.auction && esDemoNombre(S.auction.leader)) S.auction = null;
  }

  /* ---------- 4. Engancharse al ciclo del launcher ---------- */
  aplicarRoster(); limpiar();
  const _apply = applyContent;
  applyContent = function (c) { _apply(c); aplicarRoster(); };
  const _render = render;
  render = function () { limpiar(); return _render.apply(this, arguments); };

  /* ---------- 5. Leer de Supabase el roster y el banco que sube WG Sync ---------- */
  window.ER_BANCO = null;
  async function leerSupabase(intento) {
    const sb = DB && DB.client;
    if (!sb) { if ((intento || 0) < 20) setTimeout(() => leerSupabase((intento || 0) + 1), 700); return; }
    try {
      const { data, error } = await sb.from('registros').select('id, datos').eq('sitio', 'er').eq('col', 'datos').in('id', ['roster', 'banco']);
      if (error || !data) return;
      const r = data.find((x) => x.id === 'roster'); const b = data.find((x) => x.id === 'banco');
      if (r && r.datos && Array.isArray(r.datos.lista) && r.datos.lista.length) { roster = { ts: r.datos.ts || Date.now(), list: r.datos.lista }; window.ER_ROSTER = roster; aplicarRoster(); }
      if (b && b.datos && Array.isArray(b.datos.pestanas)) window.ER_BANCO = b.datos;
      if (typeof renderFriends === 'function') renderFriends();
      render();
    } catch (e) { /* aún no se ejecutó supabase/schema.sql: seguimos con el roster guardado en la web */ }
  }
  setTimeout(leerSupabase, 300);

  /* ---------- 6. Banco de hermandad del juego ---------- */
  const oro = (c) => { c = +c || 0; const g = Math.floor(c / 10000), s = Math.floor((c % 10000) / 100), k = c % 100; return `${g.toLocaleString('es-PE')} <span style="color:#ffd36a">o</span> ${s} <span style="color:#cfd6df">p</span> ${k} <span style="color:#d79b58">c</span>`; };
  const TIPO = { withdraw: 'Retiró', deposit: 'Depositó', move: 'Movió', repair: 'Reparación', withdrawMoney: 'Retiró oro', depositMoney: 'Depositó oro' };
  const hace = (h) => (h <= 0 ? 'hace menos de 1 h' : h < 24 ? `hace ${h} h` : `hace ${Math.round(h / 24)} d`);
  const link = (it) => { const u = (window.WG_DB_URL ? window.WG_DB_URL() : 'https://wotlk.ultimowow.com'); return it.id ? `<a class="item-link" href="${esc(u)}/?item=${+it.id}" target="_blank" rel="noopener">${esc(it.n || ('Objeto ' + it.id))}</a>` : esc(it.n || ''); };
  let pestana = 0;
  function bancoHTML() {
    const B = window.ER_BANCO;
    if (!B) {
      return `<div class="card" style="margin-bottom:18px"><span class="tag">Banco del juego</span><h3>${ic('bank')} Aún no hay datos del banco</h3>
        <p class="small" style="margin-top:6px">Un oficial con el addon WG Roster 1.2 abre el banco de hermandad en el juego y hace /reload. WG Sync sube el contenido y aquí aparecen las pestañas, el oro y los últimos movimientos.</p></div>`;
    }
    const tabs = B.pestanas || [];
    if (pestana >= tabs.length) pestana = 0;
    const t = tabs[pestana] || { items: [] };
    const total = tabs.reduce((a, x) => a + (x.items || []).length, 0);
    const movs = (B.movimientos || []).slice().sort((a, b) => a.h - b.h).slice(0, 30);
    const nomTab = (n) => (tabs.find((x) => x.n === n) || {}).nombre || ('Pestaña ' + n);
    return `<div class="card" style="margin-bottom:18px">
      <div style="display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end;justify-content:space-between">
        <div><span class="tag">Banco del juego · ${esc(B.gremio || 'Eternal Reapers')}</span><h3>${ic('bank')} Contenido del banco</h3>
        <p class="small">Actualizado ${B.ts ? new Date(B.ts).toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' }) : esc(B.fecha || '')} · ${total} objetos distintos en ${tabs.length} pestañas</p></div>
        <div style="text-align:right"><small class="muted">Oro del banco</small><div style="font-size:20px;font-weight:700">${oro(B.oro)}</div></div>
      </div>
      <div class="chips" id="bkTabs" style="margin:14px 0 10px">${tabs.map((x, i) => `<span class="chip ${i === pestana ? 'on' : ''}" data-bt="${i}">${esc(x.nombre || ('Pestaña ' + x.n))} <small>${(x.items || []).length}</small></span>`).join('')}</div>
      <div class="table-wrap"><table><thead><tr><th>Objeto</th><th style="text-align:right">Cantidad</th></tr></thead><tbody>${(t.items || []).slice().sort((a, b) => String(a.n).localeCompare(String(b.n))).map((it) => `<tr><td>${link(it)}</td><td style="text-align:right">${+it.c || 1}</td></tr>`).join('') || '<tr><td colspan="2" class="muted">Esta pestaña está vacía.</td></tr>'}</tbody></table></div>
      ${movs.length ? `<div class="sec-title" style="margin-top:16px">Últimos movimientos del banco (registro del juego)</div>
      <div class="table-wrap"><table><thead><tr><th>Cuándo</th><th>Jugador</th><th>Acción</th><th>Objeto</th><th>Cant.</th><th>Pestaña</th></tr></thead><tbody>${movs.map((m) => `<tr><td class="small">${hace(+m.h || 0)}</td><td>${nameHTML(m.quien)}</td><td>${esc(TIPO[m.t] || m.t)}</td><td>${link(m)}</td><td>${+m.c || 1}</td><td class="small">${esc(nomTab(m.p))}</td></tr>`).join('')}</tbody></table></div>` : ''}
    </div>`;
  }
  const _bank = VIEWS.bank;
  VIEWS.bank = function (el) {
    _bank(el);
    const box = document.createElement('div'); box.innerHTML = bancoHTML(); el.insertBefore(box, el.firstChild);
    box.addEventListener('click', (e) => { const c = e.target.closest('[data-bt]'); if (c) { pestana = +c.dataset.bt; render(); } });
    if (window.ER_BANCO && window.WG_loadTT) window.WG_loadTT();
  };
})();
