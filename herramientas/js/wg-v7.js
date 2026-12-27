/* =====================================================================
   Comunidad WarGames · Launcher v7 (diciembre 2026)
   Conserva el diseño y el código del launcher de Vercel y aplica:
   - Soul Reapers = equipo de Heroes of the Storm (Pathwatch Esports).
   - Eternal Reapers recibe horarios, reclutamiento, BIS y el roster real.
   - Herramientas de hermandad (EC, SoftReserve, Loot Council, Banco…)
     viven en la web de Eternal Reapers (misma base de Supabase).
   - Comunidad Arequipa: torneos online, sin LAN ni puntos de encuentro.
   - Sin arte de Blizzard: imágenes propias en img/wg/.
   - Listas BIS con íconos y fichas de la base de datos de UltimoWoW.
   - Sin datos de relleno (miembros conectados, actividad, inscritos).
   Modo: window.WG_MODE = 'hub' (por defecto) o 'er-tools'.
   ===================================================================== */
(function () {
  try { if (window.self !== window.top) document.documentElement.classList.add('en-marco'); } catch (e) { document.documentElement.classList.add('en-marco'); }
  const MODE = window.WG_MODE || 'hub';
  const TOOLS = MODE === 'er-tools';
  const ER_WEB_DEF = 'https://eternalguild.netlify.app/';
  const erWeb = () => (SETTINGS.erWeb || ER_WEB_DEF).trim();
  const erToolsUrl = () => { const u = erWeb(); return /herramientas\.html/.test(u) ? u : u.replace(/\/?$/, '') + (/claude\.ai\/artifact\//.test(u) ? '' : '/herramientas/'); };
  const DB_URL = () => String(SETTINGS.bisDb || 'https://wotlk.ultimowow.com').replace(/\/+$/, '');

  /* ---------- 1. Imágenes: lo guardado en la base también usa las propias ---------- */
  const IMG_MAP = window.WG_IMG_MAP || {};
  const remap = (v) => {
    if (typeof v === 'string') { let s = v; for (const k in IMG_MAP) if (s.indexOf(k) >= 0) s = s.split(k).join(IMG_MAP[k]); return s; }
    if (Array.isArray(v)) return v.map(remap);
    if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = remap(v[k]); return o; }
    return v;
  };
  const _apply = applyContent;
  applyContent = function (c) { _apply(remap(c || {})); fixData(); };
  SETTINGS.erWeb = SETTINGS.erWeb || '';
  SETTINGS.bisDb = SETTINGS.bisDb || '';
  if (SCHEMA.settings && !SCHEMA.settings.f.some((f) => f[0] === 'erWeb')) {
    SCHEMA.settings.f.push(['erWeb', 'Web de Eternal Reapers (para las herramientas de hermandad)'], ['bisDb', 'Base de datos de ítems para las listas BIS (vacío = UltimoWoW WotLK)']);
  }

  /* ---------- 2. Datos que eran de Soul Reapers pasan a Eternal Reapers ---------- */
  function fixData() {
    BLOG.forEach((p) => { if (p.com === 'soulreapers' && /raid|aniversario|icc|dalaran|rasganorte/i.test((p.title || '') + (p.excerpt || ''))) p.com = 'eternal'; });
    EVENTS.forEach((e) => { e.t = String(e.t || '').replace('Soul Reapers', 'Eternal Reapers'); });
    fixPromos();
  }
  function fixPromos() {
    if (typeof PROMOS === 'undefined') return;
    const REP = {
      'soulreapers-reclutamiento': { c: '#2fd36b', k: 'Buscando jugadores', t: 'Reclutamiento Eternal Reapers', s: 'Healers y DPS rango para el Core de ICC 25H.', b: 'Postular', go: 'eternal-reclutamiento' },
      'arequipa-eventos': { c: '#ff5a4e', k: 'Comunidad Arequipa', t: 'Torneos online', s: 'Varios juegos, partidas en línea para toda la comunidad.', b: 'Ver torneos', go: 'arequipa-torneos' }
    };
    for (let i = 0; i < PROMOS.length; i++) { const p = PROMOS[i]; if (REP[p.go]) PROMOS[i] = Object.assign({}, REP[p.go], { _id: p._id }); if (!TOOLS && /^eternal-(dkp|workshop|softreserve|banco)$/.test(p.go)) PROMOS[i] = Object.assign({}, p, { b: 'Abrir', go: 'eternal-herramientas' }); }
    if (!TOOLS && !PROMOS.some((p) => p.go === 'soulreapers')) PROMOS.push({ c: '#a78bfa', k: 'Pathwatch Esports', t: 'Soul Reapers · Heroes of the Storm', s: 'Conoce al equipo, sus roles y sus partidos.', b: 'Ver equipo', go: 'soulreapers', _id: 'p-sr' });
    if (!TOOLS && !PROMOS.some((p) => p.go === 'eternal-horarios')) PROMOS.splice(1, 0, { c: '#f8b700', k: 'Eternal Reapers', t: 'Raids todas las noches', s: 'ICC, TOC y SR. Revisa la semana de raids en tu hora.', b: 'Ver horarios', go: 'eternal-horarios', _id: 'p-er' });
  }
  fixData();

  /* ---------- 3. Pestañas y menús ---------- */
  const ER_TOOL_CATS = COMMUNITIES.eternal.cats.filter((c) => ['Transparencia', 'Comunidad', 'Gestión'].includes(c.n));
  COMMUNITIES.wargames.sub = 'Addons, WeakAuras, videoguías y comunidades';
  COMMUNITIES.eternal = Object.assign(COMMUNITIES.eternal, {
    name: 'Eternal Reapers', short: 'Eternal Reapers', sub: 'Hermandad · Bennu · UltimoWoW 3.3.5a', logo: 'img/er-escudo.png',
    cats: TOOLS ? [
      { n: 'Hermandad', ch: [{ id: 'inicio', t: 'Herramientas', i: 'home', v: 'erToolsHome' }] },
      ...ER_TOOL_CATS
    ] : [
      { n: 'Hermandad', ch: [{ id: 'inicio', t: 'Bienvenida', i: 'home', v: 'erHome' }, { id: 'noticias', t: 'Blog y Noticias', i: 'news', v: 'erNews' }, { id: 'reclutamiento', t: 'Reclutamiento', i: 'users', v: 'recruit', pill: 'Abierto' }, { id: 'horarios', t: 'Horarios de Raid', i: 'clock', v: 'schedule' }, { id: 'calendario', t: 'Calendario', i: 'calendar', v: 'calendar' }, { id: 'eventos', t: 'Eventos', i: 'star', v: 'events' }] },
      { n: 'Progresión PvE', ch: [{ id: 'roster', t: 'Roster', i: 'users', v: 'erRoster' }, { id: 'videoguias', t: 'Videoguías', i: 'video', v: 'videoguides' }, { id: 'bis', t: 'Items BIS', i: 'gem', v: 'bis' }, { id: 'guias', t: 'Guías y WA', i: 'scroll', v: 'guides' }] },
      { n: 'Herramientas', ch: [{ id: 'herramientas', t: 'Herramientas de la hermandad', i: 'coins', v: 'erTools' }, { id: 'normativa', t: 'Normativa', i: 'shield', v: 'rules' }, { id: 'redes', t: 'Redes Sociales', i: 'share', v: 'socials' }] },
      { n: 'Gestión', ch: [{ id: 'perfil', t: 'Mi Perfil', i: 'user', v: 'profile' }, { id: 'oficiales', t: 'Panel de Oficiales', i: 'cog', v: 'officers', officer: true }] },
      { n: 'Herramientas de oficiales', ch: ER_TOOL_CATS.flatMap((c) => c.ch).filter((h) => !['perfil', 'oficiales', 'normativa', 'rules'].includes(h.id)).map((h) => Object.assign({}, h, { officer: true })) }
    ]
  });
  COMMUNITIES.soulreapers = {
    name: 'Soul Reapers', short: 'Soul Reapers', sub: 'Heroes of the Storm · Pathwatch Esports', icon: 'zap', logo: 'img/soul-reapers-256.webp', color: '#a78bfa', rgb: '167,139,250',
    amb: 'radial-gradient(circle at 72% 18%, rgba(124,58,237,.38) 0%, transparent 55%), radial-gradient(circle at 10% 90%, rgba(37,99,235,.22) 0%, transparent 50%)',
    cats: [{ n: 'Equipo', ch: [{ id: 'inicio', t: 'El equipo', i: 'home', v: 'srTeam' }, { id: 'plantilla', t: 'Plantilla y roles', i: 'users', v: 'srRoster' }, { id: 'partidos', t: 'Partidos', i: 'trophy', v: 'srMatches' }, { id: 'mapas', t: 'Mapas', i: 'map', v: 'srMaps' }, { id: 'blog', t: 'Noticias', i: 'news', v: 'srBlog' }] }]
  };
  COMMUNITIES.pathwatch = Object.assign(COMMUNITIES.pathwatch, {
    name: 'Pathwatch Esports', short: 'Pathwatch', sub: 'Administra los equipos de esports', logo: 'img/pathwatch.webp',
    cats: [{ n: 'Esports', ch: [{ id: 'inicio', t: 'Inicio', i: 'flame', v: 'pwHome' }, { id: 'equipos', t: 'Equipos', i: 'users', v: 'pwTeams' }, { id: 'torneos', t: 'Torneos', i: 'trophy', v: 'pwTourneys' }] }]
  });
  COMMUNITIES.arequipa = Object.assign(COMMUNITIES.arequipa, {
    sub: 'Gaming, contenido y torneos online', logo: 'img/arequipa-logo.webp',
    cats: [{ n: 'Comunidad', ch: [{ id: 'inicio', t: 'Nueva Meta', i: 'home', v: 'aqHome7' }, { id: 'blog', t: 'Blog Arequipa', i: 'news', v: 'aqBlog' }, { id: 'juegos', t: 'Juegos activos', i: 'gamepad', v: 'aqGames' }, { id: 'torneos', t: 'Torneos online', i: 'trophy', v: 'aqOnline' }] }]
  });
  COMMUNITIES.wargames.logo = 'img/emblema.webp';
  if (!TOOLS) COMMUNITIES.wargames.cats.push({ n: 'Mi cuenta', ch: [{ id: 'perfil', t: 'Mi perfil y personajes', i: 'user', v: 'profile' }] });
  TAB_ORDER.splice(0, TAB_ORDER.length, ...(TOOLS ? ['eternal'] : ['wargames', 'eternal', 'pathwatch', 'soulreapers', 'servidores', 'arequipa']));
  if (TOOLS) {
    const p0 = parseHash; parseHash = function () { const r = p0(); if (r.com !== 'eternal' && r.com !== 'admin') return { com: 'eternal', ch: 'inicio', param: '' }; return r; };
  }

  /* Las herramientas de hermandad son solo de Eternal Reapers: los enlaces hechos desde Arequipa van allí */
  if (!TOOLS) { const p1 = parseHash; parseHash = function () { const m = /^#?(?:arequipa|soulreapers)-(dkp|softreserve|council|asistencia|loteo|banco|workshop|taberna|directorio|perfil|oficiales)\b(.*)$/.exec(location.hash); if (m) history.replaceState(null, '', '#eternal-' + m[1] + m[2]); return p1(); }; }
  /* Una sola entrada por cosa: lo que salía en dos sitios queda en uno y los enlaces viejos llevan allí */
  if (!TOOLS) {
    const quita = (com, ids) => { const c = COMMUNITIES[com]; c.cats.forEach((g) => { g.ch = g.ch.filter((h) => !ids.includes(h.id)); }); c.cats = c.cats.filter((g) => g.ch.length); };
    quita('eternal', ['eventos', 'perfil', 'redes']);
    quita('soulreapers', ['plantilla', 'partidos', 'mapas']);
    quita('pathwatch', ['equipos']);
    quita('arequipa', ['juegos']);
    COMMUNITIES.wargames.cats[0].ch.push({ id: 'redes', t: 'Redes Sociales', i: 'share', v: 'socials' });
    COMMUNITIES.eternal.cats.forEach((g) => g.ch.forEach((h) => { if (h.id === 'calendario') h.t = 'Calendario y eventos'; }));
    const UNICO = { 'eternal-eventos': 'eternal-calendario', 'eternal-perfil': 'wargames-perfil', 'arequipa-perfil': 'wargames-perfil', 'soulreapers-perfil': 'wargames-perfil', 'eternal-redes': 'wargames-redes', 'soulreapers-redes': 'wargames-redes',
      'soulreapers-plantilla': 'soulreapers-inicio', 'soulreapers-partidos': 'soulreapers-inicio', 'soulreapers-mapas': 'soulreapers-inicio', 'pathwatch-equipos': 'pathwatch-inicio', 'arequipa-juegos': 'wargames-juegos', 'servidores-guias': 'servidores-todos' };
    const p2 = parseHash; parseHash = function () { const h = location.hash.slice(1); if (UNICO[h]) history.replaceState(null, '', '#' + UNICO[h]); return p2(); };
  }
  /* En las herramientas, las secciones públicas están en la portada de la hermandad */
  const ER_PORTADA = { 'eternal-horarios': 'bandas', 'eternal-reclutamiento': 'reclutamiento', 'eternal-noticias': 'noticias', 'eternal-roster': 'roster' };

  /* Enlaces viejos a Soul Reapers (WoW) apuntan a Eternal Reapers */
  const OLD_GO = { 'soulreapers-bis': 'eternal-bis', 'soulreapers-horarios': 'eternal-horarios', 'soulreapers-reclutamiento': 'eternal-reclutamiento', 'soulreapers-eventos': 'eternal-eventos', 'soulreapers-videoguias': 'eternal-videoguias', 'soulreapers-redes': 'eternal-redes' };
  const TOOL_CH = ['dkp', 'softreserve', 'council', 'asistencia', 'loteo', 'banco', 'workshop', 'taberna', 'directorio'];
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]'); if (!g) return;
    let v = g.dataset.go;
    if (OLD_GO[v]) { g.dataset.go = OLD_GO[v]; v = OLD_GO[v]; }
    if (TOOLS && ER_PORTADA[v]) { e.preventDefault(); e.stopImmediatePropagation(); location.href = '../index.html#' + ER_PORTADA[v]; return; }
    const m = /^(eternal|arequipa)-([a-z]+)$/.exec(v);
    if (!TOOLS && m && TOOL_CH.includes(m[2]) && !isOfficer()) { e.preventDefault(); e.stopImmediatePropagation(); window.open(erToolsUrl() + '#eternal-' + m[2], '_blank', 'noopener'); }
  }, true);
  window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (OLD_GO[h]) history.replaceState(null, '', '#' + OLD_GO[h]); else if (TOOLS && ER_PORTADA[h]) location.href = '../index.html#' + ER_PORTADA[h]; }, true);

  /* Logos propios en el encabezado lateral y las pestañas */
  const _side = renderSidebar;
  renderSidebar = function () { _side(); if (!TOOLS && isOfficer()) document.querySelectorAll('.chan[href="#eternal-herramientas"]').forEach((a) => a.remove()); if (!TOOLS && !isOfficer()) document.querySelectorAll('.chan.locked').forEach((a) => { const g = a.parentElement; a.remove(); if (g && g !== document.body && !g.querySelector('.chan')) g.style.display = 'none'; }); document.querySelectorAll('#channels .cat').forEach((t) => { const x = t.nextElementSibling; if (!x || x.classList.contains('cat')) t.remove(); }); const c = COMMUNITIES[route.com]; if (c && c.logo) { const cr = $('#sideHead .crest'); if (cr) { cr.classList.add('has-logo'); cr.innerHTML = `<img src="${c.logo}" alt="">`; } } };

  /* ---------- 4. Barra derecha: sin miembros ni actividad inventados ---------- */
  renderFriends = function () {
    const head = $('.friends-head'); if (head && head.firstChild) head.firstChild.nodeValue = TOOLS ? 'Eternal Reapers ' : 'Comunidad ';
    $('#onlineCount').textContent = '';
    const n = raidOccurrences()[0];
    const raid = n && !(!TOOLS && /^(wargames-inicio|eternal-(inicio|horarios))$/.test(route.com + '-' + route.ch)) ? `<div class="side-raid" data-go="eternal-horarios"><small>Próxima raid · Eternal Reapers</small><b>${esc(n.s.raid)}</b><span>${esc(n.s.day)} · ${esc(peT(n.run))} Perú</span><div class="countdown mini" data-cd="${n.inst}">${countdownHTML(n.inst - Date.now())}</div></div>` : '';
    const er = ER_ROSTER(); const roster = er.length ? `<div class="side-stat"><b>${er.length}</b><span>personajes en el roster de Eternal Reapers</span></div>` : '';
    $('#flist').innerHTML = raid + roster + (TOOLS ? `<div class="fgroup"><span>Volver</span></div><a class="side-com" href="../index.html" style="--c:#f8b700"><img src="img/er-escudo.png" alt=""><span><b>Web de Eternal Reapers</b><small>Bandas, roster y noticias</small></span></a><a class="side-com" href="${esc(SETTINGS.hubWeb || window.WG_HUB_DEF || '#')}" target="_blank" rel="noopener" style="--c:#148eff"><img src="img/emblema.webp" alt=""><span><b>Comunidad WarGames</b><small>Web principal</small></span></a>` : '');
  };
  renderFeed = function () {
    if (!TOOLS && /^(inicio|novedades|noticias|blog)$/.test(route.ch)) { $('#liveFeed').innerHTML = ''; return; }
    const posts = BLOG.slice().sort((a, b) => String(b.date).localeCompare(a.date)).slice(0, 5);
    $('#liveFeed').innerHTML = `<div class="fgroup" style="padding:0 0 4px"><span>Últimas publicaciones</span></div>` + posts.map((p) => `<div class="feed-post" data-go="wargames-novedades-${p._id}"><b>${esc(p.title)}</b><small>${fmtDate(p.date)}</small></div>`).join('');
  };
  const peT = (r) => { const [h, m] = String(r).split(':').map(Number); const t = ((h * 60 + m) - 300 + 1440) % 1440; return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };

  /* ---------- 5. Barra inferior ---------- */
  if (TOOLS) PROMOS.splice(0, PROMOS.length, { c: '#f8b700', k: 'Herramientas', t: 'Eternal Coins, SoftReserve y Loot Council', s: 'Todo con la misma cuenta del launcher.', b: 'Ir al EC', go: 'eternal-dkp' });

  /* ---------- 6. Vistas ---------- */
  const card = (i, t, g, d, k) => `<a class="card hov fade-in" style="animation-delay:${(k || 0) * .05}s;text-decoration:none" data-go="${g}"><h3><span style="color:var(--accent)">${ic(i)}</span>${t}</h3><p class="small">${d}</p></a>`;
  const ER_ROSTER = () => (window.ER_ROSTER && ER_ROSTER_DATA().list) || [];
  function ER_ROSTER_DATA() { return window.ER_ROSTER || { list: [] }; }

  VIEWS.wgHome = (el) => {
    el.innerHTML = heroE('wgHome7', { img: 'img/wg/hero-hub.webp', pos: 'right center', icon: 'zap', kicker: 'Comunidad gaming', title: 'Comunidad WarGames',
      text: 'Administramos la hermandad <b>Eternal Reapers</b>, <b>Pathwatch Esports</b> con nuestro equipo <b>Soul Reapers</b> de Heroes of the Storm, los <b>servidores que jugamos</b> y la <b>Comunidad Arequipa</b>. Todo en un solo launcher.',
      stats: [['Comunidades', TAB_ORDER.length - 1], ['Addons propios', ADDONS.length], ['Listas BIS', BIS_LISTS.length]],
      actions: `<button class="btn btn-blue" data-go="eternal-reclutamiento">${ic('users')} Únete a Eternal Reapers</button><button class="btn btn-ghost" data-go="wargames-addons">${ic('download')} Descargar addons</button>` })
      + nextRaidCard()
      + `<div class="sec-title">Noticias</div><div class="grid g3" id="hubNews">${BLOG.slice().sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || String(b.date).localeCompare(a.date)).slice(0, 3).map((p) => `<article class="bcard" data-go="wargames-novedades-${p._id}"><div class="cv" style="background-image:url('${coverOf(p)}')">${hasVideo(p) ? `<span class="vbadge">${ic('play', 'fill')} VIDEO</span>` : ''}</div><div class="bd"><span class="tag" style="margin:0">${esc(p.tag)}</span><h3>${esc(p.title)}</h3><div class="bmeta">${nameHTML(p.author)} · ${fmtDate(p.date)}</div></div></article>`).join('')}</div>
      <div class="sec-title">Explora las comunidades</div><div class="grid g3">${TAB_ORDER.filter((k) => k !== 'wargames').map((k, i) => { const c = COMMUNITIES[k]; return `<a class="card hov fade-in com-card" style="animation-delay:${i * .06}s;text-decoration:none;--c:${c.color}" data-go="${k}">${c.logo ? `<img class="com-logo" src="${c.logo}" alt="">` : `<span class="com-ic">${ic(c.icon)}</span>`}<div><h3>${esc(c.name)}</h3><p>${esc(c.sub)}</p><p class="small muted" style="margin-top:6px">${c.cats.flatMap((x) => x.ch).map((x) => x.t).slice(0, 4).join(' · ')}</p></div></a>`; }).join('')}</div>`;
    every(1000, tickCountdowns);
  };
  VIEWS.about = (el) => {
    el.innerHTML = heroE('about7', { img: 'img/wg/hero-about.webp', pos: 'right center', kicker: 'Acerca de nosotros', title: 'Diseño por KilJaiden',
      text: 'La Comunidad WARGAMES administra la hermandad Eternal Reapers en UltimoWoW, Pathwatch Esports con el equipo Soul Reapers de Heroes of the Storm, y la Comunidad Arequipa. Creamos addons, WeakAuras y videoguías para la comunidad.' })
      + `<div class="grid g3">${card('crown', 'Eternal Reapers', 'eternal', 'Hermandad de WoW 3.3.5a en Bennu, UltimoWoW.')}${card('flame', 'Pathwatch Esports', 'pathwatch', 'Administra los equipos de esports de la comunidad.', 1)}${card('map', 'Comunidad Arequipa', 'arequipa', 'Varios juegos y torneos online.', 2)}</div>`;
  };

  /* Eternal Reapers */
  VIEWS.erHome = (el) => {
    el.innerHTML = heroE('erHome7', { img: 'img/wg/hero-er.webp', pos: 'right center', icon: 'crown', kicker: 'Bennu · UltimoWoW 3.3.5a', title: 'Eternal Reapers',
      text: 'Hermandad de World of Warcraft 3.3.5a. Raids todas las noches en Ciudadela de la Corona de Hielo, Prueba del Cruzado y Sagrario Rubí.',
      stats: [['Personajes en el roster', ER_ROSTER().length || '—'], ['Raids por semana', SCHEDULE.reduce((a, s) => a + (s.runs || []).length, 0)], ['Listas BIS', BIS_LISTS.length]],
      actions: `<button class="btn btn-blue" data-go="eternal-reclutamiento">${ic('users')} Postular</button><a class="btn btn-ghost" href="${esc(erWeb())}" target="_blank" rel="noopener">${ic('globe')} Web de la hermandad</a>` })
      + nextRaidCard()
      + `<div class="sec-title">Categorías</div><div class="grid g3">${[['news', 'Blog y Noticias', 'eternal-noticias', 'Anuncios de la hermandad'], ['clock', 'Horarios de Raid', 'eternal-horarios', 'La semana de raids en tu hora'], ['users', 'Roster', 'eternal-roster', 'Todos los personajes, sincronizados desde el juego'], ['gem', 'Items BIS', 'eternal-bis', `${BIS_LISTS.length} listas con íconos de UltimoWoW`], ['video', 'Videoguías ICC', 'eternal-videoguias', 'Los jefes de ICC en video'], ['coins', 'Herramientas', 'eternal-herramientas', 'EC, SoftReserve, Loot Council, Banco y más']].map(([i, t, g, d], k) => card(i, t, g, d, k)).join('')}</div>`;
    every(1000, tickCountdowns);
  };
  VIEWS.erRoster = (el) => {
    const D = ER_ROSTER_DATA(); const L = D.list || [];
    el.innerHTML = `<div class="card" style="margin-bottom:16px;display:flex;gap:14px;align-items:center;flex-wrap:wrap"><img src="img/er-escudo.png" alt="" style="width:54px;height:54px;object-fit:contain"><div style="flex:1;min-width:220px"><span class="tag">Roster oficial</span><p>Sincronizado desde el juego con el addon <b>WG Roster</b>. Íconos de clase propios de la comunidad.</p></div><button class="btn btn-blue btn-sm" data-go="eternal-reclutamiento">${ic('users')} Postular</button></div><div id="erRos"></div>`;
    if (window.WGRosterUI && L.length) WGRosterUI.render($('#erRos'), L, { ts: D.ts }); else $('#erRos').innerHTML = '<div class="empty">El roster aparecerá cuando subas una exportación del addon WG Roster.</div>';
  };
  const TOOL_LIST = [['coins', 'Eternal Coins (EC)', 'dkp', 'Subastas en vivo, dados 1-100 y saldo de cada jugador.'], ['bookmark', 'SoftReserve', 'softreserve', 'Reserva tus ítems antes de cada raid.'], ['gavel', 'Loot Council', 'council', 'Votación de oficiales para ítems clave.'], ['check', 'Asistencia', 'asistencia', 'Registro de asistencia por raid.'], ['gem', 'Registro de Botín', 'loteo', 'Quién se llevó cada ítem y cómo.'], ['bank', 'Banco de Hermandad', 'banco', 'Inventario y movimientos del banco.'], ['store', 'Workshop', 'workshop', 'Mercado de la hermandad con EC u oro.'], ['music', 'Taberna y Gramófono', 'taberna', 'Chat y música de la hermandad.']];
  VIEWS.erTools = (el) => {
    el.innerHTML = `<div class="card" style="margin-bottom:16px;display:flex;gap:16px;align-items:center;flex-wrap:wrap;border-color:rgba(248,183,0,.4);background:linear-gradient(135deg,rgba(248,183,0,.1),rgba(20,24,32,.6))"><img src="img/er-escudo.png" alt="" style="width:64px;height:64px;object-fit:contain"><div style="flex:1;min-width:240px"><span class="tag" style="color:var(--gold)">Herramientas de la hermandad</span><h3 style="font-size:18px;margin-top:4px">Ahora viven en la web de Eternal Reapers</h3><p class="small">Usan la misma cuenta y la misma base de datos del launcher, así que los EC, reservas y registros siguen intactos.</p></div><a class="btn btn-gold" href="${esc(erToolsUrl())}" target="_blank" rel="noopener">${ic('crown')} Abrir herramientas</a></div>
      <div class="grid g4">${TOOL_LIST.map(([i, t, ch, d], k) => `<a class="card hov fade-in" style="animation-delay:${k * .04}s;text-decoration:none" data-go="eternal-${ch}"><h3><span style="color:var(--gold)">${ic(i)}</span>${t}</h3><p class="small">${d}</p></a>`).join('')}</div>`;
  };
  VIEWS.erToolsHome = (el) => {
    el.innerHTML = hero({ img: 'img/wg/hero-er.webp', pos: 'right center', kicker: `${ic('crown')} Eternal Reapers`, title: 'Herramientas de la hermandad', text: 'Eternal Coins, SoftReserve, Loot Council, asistencia, botín, banco y Workshop. Usan la misma cuenta y la misma base de datos que el launcher de la Comunidad WarGames.' })
      + `<div class="grid g4">${TOOL_LIST.map(([i, t, ch, d], k) => card(i, t, 'eternal-' + ch, d, k)).join('')}</div>`;
  };

  /* Soul Reapers · Heroes of the Storm */
  const HROLES = { Tanque: ['shield', '#60a5fa'], Bruiser: ['sword', '#f59e0b'], Sanador: ['heart', '#34d399'], 'Asesino a distancia': ['target', '#f87171'], 'Asesino cuerpo a cuerpo': ['skull', '#fb7185'], Soporte: ['star', '#c084fc'] };
  const SR_DEF = { lema: 'Cosechamos almas en el Nexo.', players: [], matches: [], maps: ['Campo de Batalla de la Eternidad', 'Torres de la Perdición', 'Templo Celeste', 'Mina Embrujada', 'Bahía de Almanegra', 'Jardín del Terror', 'Santuarios Infernales', 'Cumbre Alterac'] };
  const SR = () => Object.assign({}, SR_DEF, S.srTeam || {});
  const srRec = () => { const m = SR().matches; return { w: m.filter((x) => /victoria/i.test(x[2])).length, l: m.filter((x) => /derrota/i.test(x[2])).length }; };
  const srEditBtn = () => canEdit() ? `<button class="btn btn-gold btn-sm" data-sredit>${ic('cog')} Editar equipo</button>` : '';
  function srEdit() {
    const t = SR();
    openModal(`<div class="modal-h"><h3>Editar Soul Reapers</h3></div><div class="modal-b"><form id="fSR">
      <div class="field"><label>Lema</label><input class="inp" id="srL" value="${esc(t.lema)}"></div>
      <div class="field"><label>Plantilla · una persona por línea: Nombre | Rol | Héroes</label><textarea class="inp" id="srP" rows="6">${esc(t.players.map((p) => p.join(' | ')).join('\n'))}</textarea><small class="muted">Roles: ${Object.keys(HROLES).join(', ')}</small></div>
      <div class="field"><label>Partidos · uno por línea: 2027-01-09 | Rival | Victoria 2-1, Derrota 0-2 o Próximo | Torneo</label><textarea class="inp" id="srM" rows="5">${esc(t.matches.map((p) => p.join(' | ')).join('\n'))}</textarea></div>
      <div class="field"><label>Mapas favoritos · separados por coma</label><input class="inp" id="srMap" value="${esc(t.maps.join(', '))}"></div>
      <button class="btn btn-gold" style="width:100%">Guardar</button></form></div>`);
    $('#fSR').onsubmit = (e) => { e.preventDefault(); const rows = (v) => v.split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((r) => r[0]);
      S.srTeam = { lema: $('#srL').value.trim(), players: rows($('#srP').value), matches: rows($('#srM').value), maps: $('#srMap').value.split(',').map((x) => x.trim()).filter(Boolean) }; save(); closeModal(); toast('Equipo actualizado'); render(); };
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-sredit]')) srEdit(); });
  const roleChip = (p) => { const r = HROLES[p[1]] || ['user', '#94a3b8']; return `<div class="hrole" style="--rc:${r[1]}"><span class="hr-ic">${ic(r[0])}</span><b>${esc(p[0])}</b><small>${esc(p[1] || '')}</small>${p[2] ? `<em>${esc(p[2])}</em>` : ''}</div>`; };
  const matchRow = (m) => { const st = /victoria/i.test(m[2]) ? 'ok' : /derrota/i.test(m[2]) ? 'no' : 'wait'; return `<div class="hmatch"><span class="hm-date">${esc(fmtDate(m[0]))}</span><b>Soul Reapers <span class="muted">vs</span> ${esc(m[1] || '')}</b><span class="st ${st}">${esc(m[2] || '')}</span><small class="muted">${esc(m[3] || '')}</small></div>`; };
  VIEWS.srTeam = (el) => {
    const t = SR(), r = srRec(), next = t.matches.find((m) => /pr[oó]ximo/i.test(m[2]));
    setHead(srEditBtn());
    el.innerHTML = `<section class="hots-hero"><div class="hh-glow"></div><img class="hh-logo" src="img/soul-reapers.webp" alt="Soul Reapers">
      <div class="hh-in"><span class="tag hh-k">${ic('zap')} Heroes of the Storm · Pathwatch Esports</span><h2>Soul Reapers</h2><p class="hh-lema">“${esc(t.lema)}”</p>
      <div class="hh-stats"><div><b>${t.players.length}</b><small>Jugadores</small></div><div><b>${r.w}</b><small>Victorias</small></div><div><b>${r.l}</b><small>Derrotas</small></div><div><b>${r.w + r.l ? Math.round(r.w * 100 / (r.w + r.l)) + '%' : '—'}</b><small>Victorias del total</small></div></div>
      ${next ? `<div class="hh-next">${ic('calendar')} Próximo: <b>${esc(next[1])}</b> · ${esc(fmtDate(next[0]))} · ${esc(next[3] || '')}</div>` : ''}</div></section>
      <div class="sec-title">La alineación</div><div class="hroles">${t.players.map(roleChip).join('')}</div>${t.players.length ? '' : '<div class="empty">La plantilla se anunciará pronto.</div>'}
      <div class="split" style="margin-top:6px"><div><div class="sec-title">Últimos partidos</div>${t.matches.slice(-4).reverse().map(matchRow).join('') || '<div class="empty">Sin partidos todavía.</div>'}</div>
      <div><div class="sec-title">Mapas favoritos</div><div class="chips">${t.maps.map((m) => `<span class="chip on">${esc(m)}</span>`).join('')}</div></div></div>`;
  };
  VIEWS.srRoster = (el) => { setHead(srEditBtn()); el.innerHTML = `<div class="hroles big">${SR().players.map(roleChip).join('')}</div><div class="card" style="margin-top:16px"><h3>${ic('info')} Roles de Heroes of the Storm</h3><div class="chips">${Object.entries(HROLES).map(([k, v]) => `<span class="chip" style="border-color:${v[1]};color:${v[1]}">${ic(v[0])} ${k}</span>`).join('')}</div></div>`; };
  VIEWS.srMatches = (el) => { setHead(srEditBtn()); const r = srRec(); el.innerHTML = `<div class="kpis" style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:16px">${[['Victorias', r.w], ['Derrotas', r.l], ['Partidos', SR().matches.length]].map(([k, v]) => `<div class="card" style="text-align:center"><div class="muted small">${k}</div><b style="font-size:26px;font-family:Cinzel">${v}</b></div>`).join('')}</div>${SR().matches.slice().reverse().map(matchRow).join('')}`; };
  VIEWS.srMaps = (el) => { setHead(srEditBtn()); el.innerHTML = `<div class="grid g4">${SR().maps.map((m, k) => `<div class="card fade-in hmap" style="animation-delay:${k * .04}s"><span>${ic('map')}</span><b>${esc(m)}</b></div>`).join('')}</div>`; };

  /* Pathwatch Esports */
  const PW_TEAMS = () => [{ n: 'Soul Reapers', j: 'Heroes of the Storm', go: 'soulreapers', logo: 'img/soul-reapers-256.webp', st: 'Activo' }].concat(S.pwTeams || [{ n: 'Equipo de CS2', j: 'Counter-Strike 2', st: 'En formación' }]);
  const teamCard = (t, k) => `<a class="card hov fade-in pw-team" style="animation-delay:${k * .05}s;text-decoration:none" ${t.go ? `data-go="${t.go}"` : ''}>${t.logo ? `<img src="${t.logo}" alt="">` : `<span class="pw-ic">${ic('users')}</span>`}<div><h3>${esc(t.n)}</h3><p class="small">${esc(t.j)}</p><span class="st ${t.st === 'Activo' ? 'ok' : 'wait'}">${esc(t.st)}</span></div></a>`;
  VIEWS.pwHome = (el) => {
    el.innerHTML = heroE('pwHome7', { img: 'img/wg/hero-pw.webp', pos: 'right center', icon: 'flame', kicker: 'Pathwatch Esports', title: 'Forjados en batalla, unidos por la gloria',
      text: 'Pathwatch administra los equipos de esports de la Comunidad WarGames: arma las plantillas, organiza los entrenamientos y los lleva a torneos.',
      actions: `<button class="btn btn-blue" data-go="soulreapers">${ic('zap')} Ver Soul Reapers</button>` })
      + `<div class="sec-title">Nuestros equipos</div><div class="grid g3">${PW_TEAMS().map(teamCard).join('')}</div>
      <div class="sec-title">Qué hacemos</div><div class="grid g3">${[['users', 'Plantillas', 'Buscamos y formamos jugadores para cada juego.'], ['target', 'Entrenamiento', 'Revisamos partidas y practicamos estrategias.'], ['trophy', 'Torneos', 'Inscribimos a los equipos y seguimos sus resultados.']].map(([i, t, d]) => `<div class="card"><h3><span style="color:var(--accent)">${ic(i)}</span>${t}</h3><p class="small">${d}</p></div>`).join('')}</div>`;
  };
  VIEWS.pwTeams = (el) => { el.innerHTML = `<div class="grid g3">${PW_TEAMS().map(teamCard).join('')}</div>`; };
  VIEWS.pwTourneys = (el) => {
    const L = S.pwTourneys || [];
    setHead(canEdit() ? `<button class="btn btn-gold btn-sm" data-pwt>${ic('plus')} Nuevo torneo</button>` : '');
    el.innerHTML = L.length ? L.map((t) => `<div class="card" style="margin-bottom:12px"><span class="tag">${esc(t.j)}</span><h3>${esc(t.n)}</h3><p class="small">${esc(fmtDate(t.d))} · ${esc(t.e || '')}</p></div>`).join('') : '<div class="empty">Pronto anunciamos los próximos torneos de Pathwatch.</div>';
    el.onclick = (e) => { if (!e.target.closest('[data-pwt]')) return; };
  };
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-pwt]')) return;
    openModal(`<div class="modal-h"><h3>Nuevo torneo</h3></div><div class="modal-b"><form id="fPT"><div class="field"><label>Nombre</label><input class="inp" id="ptN" required></div><div class="field"><label>Juego</label><input class="inp" id="ptJ" value="Heroes of the Storm"></div><div class="field"><label>Fecha</label><input class="inp" type="date" id="ptD" required></div><div class="field"><label>Equipo</label><input class="inp" id="ptE" value="Soul Reapers"></div><button class="btn btn-gold" style="width:100%">Guardar</button></form></div>`);
    $('#fPT').onsubmit = (ev) => { ev.preventDefault(); (S.pwTourneys ||= []).push({ n: $('#ptN').value, j: $('#ptJ').value, d: $('#ptD').value, e: $('#ptE').value }); save(); closeModal(); render(); };
  });

  /* Comunidad Arequipa */
  VIEWS.aqHome7 = (el) => {
    el.innerHTML = heroE('aqHome7', { img: 'img/wg/hero-aq.webp', icon: 'map', kicker: 'Rebranding oficial', title: 'De AREQUIPA a Comunidad Arequipa',
      text: 'La hermandad AREQUIPA ahora es la Comunidad Arequipa: una comunidad de varios juegos, enfocada en la creación de contenido y en torneos online para todos.' })
      + `<div class="grid g3">${card('news', 'Blog', 'arequipa-blog', 'Novedades de la comunidad')}${card('gamepad', 'Juegos', 'wargames-juegos', 'Los juegos donde nos reunimos', 1)}${card('trophy', 'Torneos online', 'arequipa-torneos', 'Partidas en línea para toda la comunidad', 2)}</div>`;
  };
  VIEWS.aqOnline = (el) => {
    const sign = (S.aqSign ||= []); const me = S.user && sign.includes(S.user.name);
    el.innerHTML = hero({ img: 'img/wg/hero-aq.webp', kicker: `${ic('trophy')} Online`, title: 'Torneos online de la Comunidad Arequipa', text: 'Organizamos torneos en línea de varios juegos. Inscríbete y te avisaremos el juego, la fecha y el formato de cada torneo.' })
      + `<div class="split"><div><div class="sec-title">Cómo funcionan</div><div class="grid g2">${[['globe', 'Desde tu casa', 'Todas las partidas se juegan en línea.'], ['gamepad', 'Varios juegos', 'Rotamos entre los juegos activos de la comunidad.'], ['chat', 'Coordinación por Discord', 'Los horarios y llaves se publican en el Discord.'], ['trophy', 'Premios', 'Cada torneo anuncia sus premios al abrir inscripciones.']].map(([i, t, d]) => `<div class="card"><h3><span style="color:var(--accent)">${ic(i)}</span>${t}</h3><p class="small">${d}</p></div>`).join('')}</div></div>
      <div class="card"><h3>${ic('users')} Inscripción</h3><p class="small" style="margin-bottom:12px">${sign.length ? `${sign.length} ${sign.length === 1 ? 'persona inscrita' : 'personas inscritas'}.` : 'Aún no hay inscritos.'}</p><button class="btn ${me ? 'btn-ghost' : 'btn-gold'}" style="width:100%" data-aqsign>${me ? 'Cancelar inscripción' : 'Inscribirme'}</button></div></div>`;
    el.onclick = (e) => { if (!e.target.closest('[data-aqsign]') || needLogin()) return; const i = sign.indexOf(S.user.name); i < 0 ? sign.push(S.user.name) : sign.splice(i, 1); save(); toast(i < 0 ? 'Inscripción registrada' : 'Inscripción cancelada'); VIEWS.aqOnline(el); };
  };

  /* Eventos: solo inscritos reales */
  VIEWS.events = (el) => {
    S.eventSign ||= {};
    el.innerHTML = `<div class="grid g3">${EVENTS.map((e, i) => { const l = S.eventSign[e.t] || []; const on = S.user && l.includes(S.user.name); return `<div class="vcard fade-in" style="animation-delay:${i * .05}s;cursor:default"><div class="vthumb" style="background-image:url(${e.img});aspect-ratio:16/8"><span class="n ev-tag">${esc(e.tag)}</span></div><div class="vinfo"><b style="font-size:16px">${esc(e.t)}</b><small>${esc(e.d)}</small><div style="display:flex;align-items:center;gap:10px;margin-top:10px"><span class="small muted">${l.length ? `${l.length} inscrito${l.length === 1 ? '' : 's'}` : 'Sin inscritos aún'}</span><span style="flex:1"></span><button class="btn ${on ? 'btn-ghost' : 'btn-gold'} btn-sm" data-ev="${esc(e.t)}">${on ? 'Inscrito' : 'Inscribirme'}</button></div></div></div>`; }).join('')}</div>`;
    el.onclick = (e) => { const b = e.target.closest('[data-ev]'); if (!b || needLogin()) return; const l = S.eventSign[b.dataset.ev] ||= []; const i = l.indexOf(S.user.name); i < 0 ? l.push(S.user.name) : l.splice(i, 1); save(); toast(i < 0 ? '¡Inscrito!' : 'Inscripción cancelada'); VIEWS.events(el); };
  };

  if (!TOOLS) {
    const _cal = VIEWS.calendar; VIEWS.calendar = (el, ch, p) => { _cal(el, ch, p); el.insertAdjacentHTML('beforeend', '<div class="sec-title">Eventos de la comunidad</div><div id="calEv"></div>'); VIEWS.events(el.querySelector('#calEv')); };
    const _srv = VIEWS.servers; VIEWS.servers = (el, ch, p) => { _srv(el, ch, p); const t = document.createElement('div'); VIEWS.serverGuides(t); const g = el.querySelector('.grid'); if (g && t.firstElementChild) g.insertAdjacentElement('beforebegin', t.firstElementChild); };
  }
  /* Videoguías: si varios jefes comparten el mismo enlace, ese video no es la guía de cada uno */
  const _vg = VIEWS.videoguides;
  VIEWS.videoguides = (el, ch, p) => {
    if (canEdit()) return _vg(el, ch, p);
    const k = (v) => v.yt + '@' + (+v.ini || 0) + (v.grupo || ''); const c = {}; VIDEOGUIDES.forEach((v) => { if (v.yt) c[k(v)] = (c[k(v)] || 0) + 1; });
    const falta = VIDEOGUIDES.filter((v) => !v.yt || c[k(v)] > 1), hay = VIDEOGUIDES.filter((v) => !falta.includes(v));
    const jefes = hay.filter((v) => !v.grupo), otros = hay.filter((v) => v.grupo); const G = [...new Set(otros.map((v) => v.grupo))];
    el.innerHTML = `<div class="card" style="margin-bottom:18px"><h3>Ciudadela de la Corona de Hielo</h3><p class="small">Toca un jefe y el video empieza justo en ese combate. Grabados en UltimoWoW por <a href="https://www.youtube.com/@FrutasyVegetalesWow" target="_blank" rel="noopener">FrutasyVegetalesWow</a>.</p></div>
      ${jefes.length ? `<div class="grid g3">${jefes.map((v, i) => videoCard(v, i)).join('')}</div>` : ''}${falta.length ? `<p class="muted small" style="margin:14px 0">Sin video todavía: ${falta.map((v) => esc(v.t)).join(', ')}.</p>` : ''}
      ${G.map((g) => `<div class="sec-title">${esc(g)}</div><div class="grid g3">${otros.filter((v) => v.grupo === g).map((v, i) => videoCard(v, i)).join('')}</div>`).join('')}`;
    bindVideos(el, hay);
  };

  /* ---------- 7. Listas BIS con íconos y fichas de UltimoWoW ---------- */
  const IDS = window.WG_ITEM_IDS || {};
  const baseName = (n) => String(n).replace(/\s*\((A|H|Aflicción|Demonología|Aguante|Esquive|Armadura)\)/g, '').trim();
  let ttFor = '';
  function loadTT() {
    const b = DB_URL(); if (ttFor === b) return; ttFor = b;
    window.aowow_tooltips = { colorlinks: true, iconizelinks: true, renamelinks: false };
    const s = document.createElement('script'); s.src = b + '/static/widgets/power.js'; s.async = true; s.onerror = () => { ttFor = ''; }; document.head.appendChild(s);
  }
  window.WG_loadTT = loadTT; window.WG_DB_URL = DB_URL;
  function enhanceBis(root) {
    if (!root) return;
    root.querySelectorAll('a.item-link:not([data-wg])').forEach((a) => {
      a.dataset.wg = 1;
      let n = a.textContent.trim(); const m = /#(\d{3,6})\s*$/.exec(n); if (m) { n = n.slice(0, m.index).trim(); a.textContent = n; }
      const id = m ? m[1] : (IDS[n] || IDS[baseName(n)]);
      a.href = id ? `${DB_URL()}/?item=${id}` : `${DB_URL()}/?search=${encodeURIComponent(baseName(n))}`;
      a.target = '_blank'; a.rel = 'noopener';
      if (!id) a.classList.add('wsr');
    });
    root.querySelectorAll('p.muted.small').forEach((p) => { if (/Wowhead/.test(p.textContent)) p.textContent = 'Los íconos y las fichas vienen de la base de datos de UltimoWoW: pasa el mouse sobre un ítem para ver sus estadísticas. Los que tienen lupa abren la búsqueda.'; });
    loadTT();
  }
  const _bis0 = VIEWS.bis;
  VIEWS.bis = (el, ch, p) => {
    _bis0(el, ch, p);
    enhanceBis(el);
    const out = el.querySelector('#bisOut');
    if (out && !out._wgObs) { out._wgObs = new MutationObserver(() => enhanceBis(out)); out._wgObs.observe(out, { childList: true, subtree: true }); }
  };

  /* ---------- Logo propio, carrusel arriba y sin barra inferior ---------- */
  (function () {
    const mark = document.querySelector('.topbar .brand-mark');
    if (mark) { mark.textContent = ''; mark.classList.add('has-logo'); mark.innerHTML = '<img src="img/emblema.webp" alt="Comunidad WarGames">'; }
    const nm = document.querySelector('.topbar .brand-name small'); if (nm) nm.textContent = 'Comunidad gaming';
    if (TOOLS) return;
    const promo = document.getElementById('promo'); const top = document.querySelector('.topbar');
    if (promo && top) {
      const strip = document.createElement('div'); strip.className = 'promo-top';
      top.insertAdjacentElement('afterend', strip); strip.appendChild(promo);
      document.documentElement.classList.add('sin-barra');
    }
  })();

  /* ---------- Noticias y fechas publicadas en las otras dos webs ---------- */
  const WEBS = { wg: ['Comunidad Wargames', 'https://cwargames.netlify.app/'], er: ['Eternal Reapers', 'https://eternalguild.netlify.app/'] };
  let WEB_POSTS = []; window.WEB_FECHAS = [];
  const imgWeb = (s, u) => { u = String(u || '').trim(); const casa = s === 'er' ? 'https://eternalguild.netlify.app/' : 'https://cwargames.netlify.app/'; return /^https:\/\//i.test(u) ? u : /^(\.?\/)?img\//.test(u) ? casa + u.replace(/^\.?\//, '') : ''; };
  async function leerWebs() {
    if (!DB.client) return false;
    try {
      const { data, error } = await DB.client.from('contenido').select('sitio,id,tipo,datos').in('sitio', ['wg', 'er']).in('tipo', ['post', 'evento']).eq('estado', 'publicado');
      if (error || !data) return false;
      const antes = JSON.stringify([WEB_POSTS, window.WEB_FECHAS]);
      WEB_POSTS = data.filter((x) => x.tipo === 'post').map((x) => ({ s: x.sitio, id: x.id, b: x.datos.cuerpo, t: x.datos.titulo, r: x.datos.resumen, c: x.datos.categoria, i: imgWeb(x.sitio, x.datos.imagen), f: String(x.datos.fecha || '').slice(0, 10) })).sort((a, b) => b.f.localeCompare(a.f));
      window.WEB_FECHAS = data.filter((x) => x.tipo === 'evento' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(x.datos.inicio || '')).map((x) => ({ id: x.sitio + x.id, date: x.datos.inicio.slice(0, 10), time: x.datos.inicio.slice(11, 16), name: x.datos.titulo, web: true }));
      if (antes !== JSON.stringify([WEB_POSTS, window.WEB_FECHAS]) && !['INPUT', 'TEXTAREA', 'SELECT'].includes((document.activeElement || {}).tagName) && /inicio|novedades|blog|noticias|calendario/.test(route.ch)) render();
    } catch (e) { return false; }
    return true;
  }
  (async function arranca(n) { if (!(await leerWebs()) && n < 25) setTimeout(() => arranca(n + 1), n < 15 ? 700 : 4000); })(0);
  setInterval(() => { if (!document.hidden) leerWebs(); }, 120000);
  /* La noticia se lee aquí mismo; el enlace lleva a esa noticia en su web, no a la portada. */
  const notaUrl = (p) => WEBS[p.s][1] + '#ver-' + encodeURIComponent(p.id);
  const notaTxt = (src) => {
    const inl = (t) => t.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>').replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    let out = '', ul = false, par = []; const fp = () => { if (par.length) out += `<p>${inl(par.join('<br>'))}</p>`; par = []; }, fl = () => { if (ul) out += '</ul>'; ul = false; };
    esc(src || '').split(/\r?\n/).forEach((l) => { let m; if (!l.trim()) { fp(); fl(); } else if ((m = l.match(/^#{1,3}\s+(.*)/))) { fp(); fl(); out += `<h3>${inl(m[1])}</h3>`; } else if ((m = l.match(/^\s*[-*]\s+(.*)/))) { fp(); if (!ul) out += '<ul>'; ul = true; out += `<li>${inl(m[1])}</li>`; } else { fl(); par.push(l); } });
    fp(); fl(); return out;
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-webnota]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const p = WEB_POSTS.find((x) => x.s + ':' + x.id === a.dataset.webnota); if (!p) return;
    e.preventDefault();
    openModal(`<div style="padding:26px">${p.i ? `<img src="${esc(p.i)}" alt="" onerror="this.remove()" style="display:block;max-width:100%;max-height:320px;border-radius:8px;margin:0 auto 18px">` : ''}<span class="tag">${esc(WEBS[p.s][0])}${p.f ? ' · ' + fmtDate(p.f) : ''}</span><h2 style="margin:6px 0 14px">${esc(p.t)}</h2><div class="prose">${notaTxt(p.b || p.r)}</div><a class="btn btn-gold btn-sm" href="${esc(notaUrl(p))}" target="_blank" rel="noopener">Ver la noticia en ${esc(WEBS[p.s][0])}</a></div>`, { wide: true });
  });
  const _renderWebs = render;
  render = function () {
    const r = _renderWebs.apply(this, arguments);
    const en = route.param ? null : route.com === 'wargames' && /^novedades$/.test(route.ch) ? ['wg', 'er'] : route.com === 'eternal' && /^(inicio|blog|noticias)$/.test(route.ch) ? ['er', 'wg'] : null;
    const L = en ? WEB_POSTS.filter((p) => en.includes(p.s)).slice(0, 6) : [], v = document.querySelector('#view');
    /* Debajo de la cabecera o del destacado; el blog se redibuja al buscar, y entonces se vuelve a poner. */
    const pon = () => {
    if (!v || !L.length || v.querySelector('.web-news')) return;
    const h = v.querySelector('.hero') || v.querySelector('.feat');
    (h || v).insertAdjacentHTML(h ? 'afterend' : 'afterbegin', `<div class="web-news" style="margin:24px 0 28px"><div class="sec-title">Noticias de las webs</div><div class="grid g3">${L.map((p) => `<a class="card hov" href="${esc(notaUrl(p))}" data-webnota="${esc(p.s + ':' + p.id)}" style="display:block;color:inherit;text-decoration:none">${p.i ? `<img src="${esc(p.i)}" alt="" loading="lazy" onerror="this.nextElementSibling.style.display='flex';this.remove()" style="display:block;width:100%;height:150px;object-fit:cover;border-radius:6px;margin-bottom:12px">` : ''}<div style="display:${p.i ? 'none' : 'flex'};height:150px;align-items:center;justify-content:center;border-radius:6px;margin-bottom:12px;background:radial-gradient(circle,#24384a,#141c26)"><img src="${p.s === 'er' ? 'https://eternalguild.netlify.app/img/escudo.png' : 'https://cwargames.netlify.app/img/wargames-plano.jpg'}" alt="" style="height:110px"></div><span class="tag">${esc(WEBS[p.s][0])}</span><h3>${esc(p.t)}</h3><p>${esc(p.r || '')}</p><div class="muted small" style="margin-top:8px">${p.f ? fmtDate(p.f) : ''}</div></a>`).join('')}</div></div>`);
    };
    pon();
    const hn = v && v.querySelector('#hubNews');
    if (hn && WEB_POSTS.length) {
      const T = BLOG.filter((p) => !p.draft && !p.hidden).map((p) => ({ f: String(p.date || '').slice(0, 10), pin: p.pin, h: `data-go="wargames-novedades-${esc(p._id)}"`, i: coverOf(p), k: p.tag || 'Launcher', t: p.title }))
        .concat(WEB_POSTS.map((p) => ({ f: p.f, h: `data-webnota="${esc(p.s + ':' + p.id)}"`, i: p.i || (p.s === 'er' ? 'img/wg/hero-er.webp' : 'img/wg/hero-hub.webp'), k: WEBS[p.s][0], t: p.t })));
      hn.innerHTML = T.sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || b.f.localeCompare(a.f)).slice(0, 6).map((x) => `<article class="bcard" ${x.h} style="cursor:pointer"><div class="cv" style="background-image:url('${esc(x.i)}')"></div><div class="bd"><span class="tag" style="margin:0">${esc(x.k)}</span><h3>${esc(x.t)}</h3><div class="bmeta">${x.f ? fmtDate(x.f) : ''}</div></div></article>`).join('');
    }
    renderFriends(); renderFeed();
    const blog = v && v.querySelector('#bOut'); if (blog && L.length) new MutationObserver(pon).observe(blog, { childList: true });
    return r;
  };

  /* ---------- Dashboard: resumen con datos reales y a qué web llega cada publicación ---------- */
  const DESTINOS = { all: ['Launcher', 'Comunidad Wargames', 'Eternal Reapers'], eternal: ['Launcher', 'Comunidad Wargames', 'Eternal Reapers'], wargames: ['Launcher', 'Comunidad Wargames'], pathwatch: ['Launcher', 'Comunidad Wargames'], soulreapers: ['Launcher', 'Comunidad Wargames'], arequipa: ['Launcher', 'Comunidad Wargames'] };
  const COL_WEB = { Launcher: '#148eff', 'Comunidad Wargames': '#e5484d', 'Eternal Reapers': '#f8b700' };
  const chipsWeb = (com) => (DESTINOS[com || 'all'] || ['Launcher']).map((w) => `<span class="dw" style="--c:${COL_WEB[w]}">${w}</span>`).join('');
  VIEWS.dash = function (el) {
    if (typeof ensureGuilds === 'function') { ensureGuilds(); activateGuild('eternal'); }
    if (typeof normLoot === 'function') normLoot();
    const u = S.user, R = ER_ROSTER();
    const pA = S.applications.filter((a) => a.status === 'pend'), pB = S.bank.filter((b) => b.status === 'pend');
    const n80 = R.filter((x) => (x.l || 0) >= 80), gs = n80.filter((x) => x.gs > 0), prox = raidOccurrences().slice(0, 5);
    const cl = {}; n80.forEach((x) => { const k = x.c || 'Sin clase'; cl[k] = (cl[k] || 0) + 1; });
    const posts = BLOG.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 6);
    const cuando = (t) => new Date(t).toLocaleString('es-PE', { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    const wa = WEAKAURAS.filter((w) => w.str).length, dkp = Object.entries(S.dkp).sort((a, b) => b[1].cur - a[1].cur).slice(0, 6), att = S.attendance.slice(0, 8).reverse();
    const sync = (window.ER_ROSTER || {}).ts, abiertos = S.councils.filter((c) => c.status === 'open').length;
    setHead(`<button class="btn btn-gold btn-sm" data-newpost="all">${ic('plus')} Nueva publicación</button>`);
    const kpi = (i, k, v, s, g, al) => `<div class="kpi ${al ? 'alert' : ''}" data-go="${g}"><div class="k">${ic(i)} ${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`;
    const grupo = (t, L) => `<div class="dq"><h4>${t}</h4><div class="qa">${L.map(([i, n, a]) => `<button ${a}>${ic(i)} ${n}</button>`).join('')}</div></div>`;
    el.innerHTML = `
    <div class="card dash-hola">${avatarHTML(u.name, u.cls, u.status, 54)}<div style="flex:1;min-width:220px"><span class="tag" style="color:var(--gold);margin:0">${esc(u.rank)}</span><h3 style="font-size:20px;margin:2px 0">Hola, ${esc(u.name)}</h3>
      <p class="small">${pA.length + pB.length ? `Tienes <b style="color:var(--gold2)">${pA.length + pB.length} solicitudes</b> por revisar.` : 'No hay solicitudes pendientes.'}${prox[0] ? ` Próxima raid: <b style="color:#fff">${esc(prox[0].s.raid)}</b> (${cuando(prox[0].inst)})` : ''}</p></div>
      <button class="btn ${canEdit() ? 'btn-gold' : 'btn-ghost'} btn-sm" onclick="toggleEdit()">${ic('cog')} Modo edición: ${canEdit() ? 'activado' : 'desactivado'}</button></div>
    ${S.auction || abiertos || S.lootQueue.length ? `<div class="card dash-hola"><b>Loteo en curso</b><span class="small muted">${S.auction ? 'Subasta abierta. ' : ''}${S.lootQueue.length ? S.lootQueue.length + ' objetos en cola. ' : ''}${abiertos ? abiertos + ' votaciones abiertas.' : ''}</span><span style="flex:1"></span><button class="btn btn-gold btn-sm" data-go="eternal-dkp">Ir al loteo</button></div>` : ''}
    <div class="kpis">
      ${kpi('users', 'Roster', R.length, `${n80.length} a nivel 80`, 'eternal-directorio')}
      ${kpi('shield', 'GS medio', gs.length ? Math.round(gs.reduce((a, x) => a + x.gs, 0) / gs.length) : '—', gs.length ? `de ${gs.length} miembros con GS` : 'aún sin GS: llega con WG Sync', 'eternal-directorio')}
      ${kpi('scroll', 'Postulaciones', pA.length, 'por revisar', 'eternal-oficiales', pA.length)}
      ${kpi('bank', 'Banco', pB.length, 'solicitudes por revisar', 'eternal-oficiales', pB.length)}
      ${kpi('news', 'Publicaciones', BLOG.length, 'en el launcher', 'admin-blog')}
      ${kpi('puzzle', 'Addons', ADDONS.length, `y ${wa} WeakAuras con texto`, 'admin-contenido-addons')}
    </div>
    <div class="dgrid">
      <div class="card c8"><div class="chart-t">Tus publicaciones y dónde salen</div><div class="chart-s">La comunidad que eliges al publicar decide en qué webs aparece</div>
        ${posts.map((p) => `<div class="dp"><div class="meta"><b>${esc(p.title)}</b><small>${esc(p.tag || 'Noticias')} · ${fmtDate(p.date)}</small></div><div class="dws">${chipsWeb(p.com)}</div><button class="icon-btn" data-editpost="${esc(p._id)}" title="Editar" aria-label="Editar ${esc(p.title)}">${ic('cog')}</button></div>`).join('') || '<div class="empty" style="padding:20px">Todavía no hay publicaciones.</div>'}
        <div class="dnota"><b>«Todas»</b> y <b>Eternal Reapers</b> salen en las tres webs. <b>El resto</b> sale en el launcher y en Comunidad Wargames. Las noticias y fechas que publiques en cualquiera de las webs también llegan aquí.</div></div>
      <div class="card c4"><div class="chart-t">Pendientes de revisión</div><div class="chart-s">Aprueba sin salir de aquí</div>
        ${[...pA.map((a) => ['app', a.id, a.char, `Postulación · ${(CLASSES[a.cls] || {}).n || ''} ${a.spec || ''} · GS ${a.gs || '—'}`]), ...pB.map((b) => ['bank', b.id, b.user, `Banco · ${b.qty}× ${b.detail}`])].map(([t, id, n, s]) => `<div class="dp"><div class="meta"><b>${esc(n)}</b><small>${esc(s)}</small></div><button class="icon-btn" style="color:var(--ok)" data-qa="${t}|${esc(id)}|ok" title="Aprobar" aria-label="Aprobar">${ic('check')}</button><button class="icon-btn" style="color:var(--bad)" data-qa="${t}|${esc(id)}|no" title="Rechazar" aria-label="Rechazar">${ic('x')}</button></div>`).join('') || '<div class="empty" style="padding:20px">Nada pendiente</div>'}
        <div class="chart-t" style="margin-top:18px">Próximas raids</div>${prox.map((o) => `<div class="dp"><div class="meta"><b>${esc(o.s.raid)}</b><small>${cuando(o.inst)} (tu hora)</small></div></div>`).join('') || '<div class="empty" style="padding:20px">Sin horarios</div>'}</div>
      <div class="card c12"><div class="chart-t">Acciones rápidas</div><div class="dqs">
        ${grupo('Publicar', [['news', 'Noticia', 'data-newpost="all"'], ['puzzle', 'Addon', 'data-add="addons"'], ['aura', 'WeakAura', 'data-add="weakauras"'], ['video', 'Videoguía', 'data-add="videoguides"'], ['star', 'Evento', 'data-add="events"'], ['zap', 'Anuncio', 'data-add="promos"']])}
        ${grupo('Hermandad', [['gavel', 'Panel de oficiales', 'data-go="eternal-oficiales"'], ['coins', 'EC y subastas', 'data-go="eternal-dkp"'], ['bookmark', 'SoftReserve', 'data-go="eternal-softreserve"'], ['users', 'Asistencia', 'data-go="eternal-asistencia"'], ['bank', 'Banco', 'data-go="eternal-banco"'], ['clock', 'Horarios', 'data-go="admin-contenido-schedule"']])}
        ${grupo('Sitio', [['layout', 'Todo el contenido', 'data-go="admin-contenido"'], ['cog', 'Ajustes', 'data-go="admin-ajustes"'], ['share', 'Copia de seguridad', 'data-go="admin-publicar"'], ['globe', 'Web Comunidad Wargames', 'data-abre="https://cwargames.netlify.app/"'], ['globe', 'Web Eternal Reapers', 'data-abre="https://eternalguild.netlify.app/"']])}</div></div>
      <div class="card ${dkp.length || att.length ? 'c6' : 'c12'}"><div class="chart-t">Nivel 80 por clase</div><div class="chart-s">Roster de Eternal Reapers${sync ? ` · sincronizado el ${new Date(sync).toLocaleDateString('es-PE')}` : ''}</div>${hbars(Object.entries(cl).sort((a, b) => b[1] - a[1]).map(([l, v]) => ({ l, v, u: 'personajes' })))}</div>
      ${dkp.length ? `<div class="card c6"><div class="chart-t">EC actuales</div><div class="chart-s">Jugadores con más puntos</div>${hbars(dkp.map(([l, d]) => ({ l, v: d.cur, u: 'EC' })))}</div>` : ''}
      ${att.length ? `<div class="card c6"><div class="chart-t">Asistencia por raid</div><div class="chart-s">Últimas ${att.length} raids</div>${vbars(att.map((a) => ({ l: `${a.raid} · ${fmtDate(a.date)}`, s: a.date.slice(5).split('-').reverse().join('/'), v: a.present.length, tip: `${a.present.length} jugadores` })))}</div>` : ''}
    </div>`;
    el.onclick = (e) => {
      const w = e.target.closest('[data-abre]'); if (w) { window.open(w.dataset.abre, '_blank', 'noopener'); return; }
      const q = e.target.closest('[data-qa]'); if (!q) return; const [t, id, st] = q.dataset.qa.split('|');
      const x = (t === 'app' ? S.applications : S.bank).find((y) => y.id === id); if (!x) return;
      x.status = st; save(); toast(st === 'ok' ? '✅ Aprobado' : 'Rechazado'); render();
    };
  };
  document.head.insertAdjacentHTML('beforeend', `<style>
    .dash-hola{margin-bottom:16px;display:flex;gap:16px;align-items:center;flex-wrap:wrap}
    .dp{display:flex;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line)}
    .dp .meta{flex:1;min-width:0}.dp .meta b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dp .meta small{color:var(--muted)}
    .dws{display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end}
    .dw{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:600;color:var(--text2);white-space:nowrap;padding:3px 8px;border:1px solid var(--line2);border-radius:99px}
    .dw::before{content:'';width:7px;height:7px;border-radius:50%;background:var(--c)}
    .dnota{margin-top:12px;font-size:12.5px;line-height:1.55;color:var(--muted)}.dnota b{color:var(--text2)}
    .dqs{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:12px}.dq h4{font-size:12.5px;color:var(--muted);margin-bottom:8px}.dq .qa{grid-template-columns:1fr 1fr}
    @media(max-width:1100px){.dqs{grid-template-columns:1fr}}
    @media(max-width:640px){.dp{flex-wrap:wrap}.dws{order:3;width:100%;justify-content:flex-start}}
  </style>`);

  /* ---------- Ingresar con Discord (mismo proyecto de Supabase) ---------- */
  if (typeof openLogin === 'function') {
    const _login = openLogin;
    openLogin = function () {
      _login.apply(this, arguments);
      const mk = document.querySelector('#modal .modal-h .brand-mark'); if (mk) { mk.textContent = ''; mk.classList.add('has-logo'); mk.innerHTML = '<img src="img/emblema.webp" alt="">'; }
      const f = document.getElementById('authForm'); if (!f || !DB.isConfigured()) return;
      f.insertAdjacentHTML('beforeend', `<div class="or-sep"><span>o</span></div><button type="button" class="btn btn-discord" id="authDiscord" style="width:100%">${ic('dc')} Ingresar con Discord</button>`);
      document.getElementById('authDiscord').onclick = async (e) => {
        const b = e.currentTarget; b.disabled = true;
        try {
          if (!DB.client) throw new Error('Supabase no se ha inicializado. Recarga la página.');
          const { error } = await DB.client.auth.signInWithOAuth({ provider: 'discord', options: { redirectTo: location.origin + location.pathname, scopes: 'identify email' } });
          if (error) throw error;
        } catch (x) { b.disabled = false; toast('⚠️ ' + esc(x.message || 'No se pudo abrir Discord')); }
      };
    };
  }
})();
