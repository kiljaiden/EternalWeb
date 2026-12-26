/*
  Componente de roster (compartido por las webs de la Comunidad Wargames).
  WGRosterUI.render(contenedor, lista, { ts, compact })
  lista: [{ n: nombre, l: nivel, c: clase, r: rango, ri: índice de rango, o: 1 si estaba en línea, cf: clase en inglés }]
  Íconos genéricos de Font Awesome y colores de clase; sin arte de terceros.
*/
(function () {
  const CL = [
    ['DEATHKNIGHT', 'Caballero de la Muerte', /caballero|death/i, '#C41F3B', 'fa-skull'],
    ['WARRIOR', 'Guerrero', /guerr|warrior/i, '#C79C6E', 'fa-shield-halved'],
    ['PALADIN', 'Paladín', /palad/i, '#F58CBA', 'fa-hammer'],
    ['HUNTER', 'Cazador', /cazad|hunter/i, '#ABD473', 'fa-crosshairs'],
    ['ROGUE', 'Pícaro', /p[ií]car|rogue/i, '#FFF569', 'fa-mask'],
    ['PRIEST', 'Sacerdote', /sacerd|priest/i, '#FFFFFF', 'fa-sun'],
    ['SHAMAN', 'Chamán', /cham[aá]n|shaman/i, '#0070DE', 'fa-bolt'],
    ['MAGE', 'Mago', /^mag|mage/i, '#69CCF0', 'fa-hat-wizard'],
    ['WARLOCK', 'Brujo', /bruj|warlock/i, '#9482C9', 'fa-fire'],
    ['DRUID', 'Druida', /druid/i, '#FF7D0A', 'fa-paw']
  ];
  // Razas de 3.3.5: clave del juego, nombre, facción, ícono propio (Font Awesome)
  const RZ = [
    ['Human', 'Humano', 'A', 'fa-chess-rook'], ['Dwarf', 'Enano', 'A', 'fa-hammer'], ['NightElf', 'Elfo de la noche', 'A', 'fa-moon'],
    ['Gnome', 'Gnomo', 'A', 'fa-gear'], ['Draenei', 'Draenei', 'A', 'fa-gem'],
    ['Orc', 'Orco', 'H', 'fa-hand-fist'], ['Scourge', 'No-muerto', 'H', 'fa-skull-crossbones'], ['Tauren', 'Tauren', 'H', 'fa-wheat-awn'],
    ['Troll', 'Trol', 'H', 'fa-water'], ['BloodElf', 'Elfo de sangre', 'H', 'fa-fire-flame-curved']
  ];
  const FAC = { A: { n: 'Alianza', col: '#4F8CFF' }, H: { n: 'Horda', col: '#E2483D' } };
  // Íconos propios opcionales: window.WG_ICONOS = { clases: { WARRIOR: 'img/iconos/guerrero.png' }, razas: { Human: 'img/iconos/humano.png' } }
  const ICO = () => window.WG_ICONOS || {};
  const okSrc = (u) => (typeof u === 'string' && /^(img\/|https:\/\/)[^"'<>]*$/.test(u) ? u : '');
  function raceOf(m) { const r = RZ.find((x) => x[0] === m.rf); return r ? { k: r[0], n: r[1], f: r[2], fn: FAC[r[2]].n, col: FAC[r[2]].col, ic: r[3], img: okSrc((ICO().razas || {})[r[0]]) } : null; }
  function classIcon(c, sm) { const src = okSrc((ICO().clases || {})[c.k]); return `<span class="wr-ic${sm ? ' sm' : ''}" style="--cc:${c.col}">${src ? `<img src="${src}" alt="">` : `<i class="fa-solid ${c.ic}"></i>`}</span>`; }
  function raceIcon(r) { return r ? `<span class="wr-rz" style="--fc:${r.col}" title="${r.n} · ${r.fn}">${r.img ? `<img src="${r.img}" alt="">` : `<i class="fa-solid ${r.ic}"></i>`}</span>` : ''; }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function claseOf(m) { const c = CL.find((x) => x[0] === m.cf) || CL.find((x) => x[2].test(m.c || '')); return c ? { k: c[0], n: c[1], col: c[3], ic: c[4] } : { k: m.c || '?', n: m.c || '?', col: '#BFC7D2', ic: 'fa-user' }; }
  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const fecha = (ts) => { if (!ts) return ''; const d = new Date(ts); return `${d.getDate()} ${MES[d.getMonth()]} ${d.getFullYear()}`; };

  function render(el, lista, opt) {
    const o = opt || {}; const L = (Array.isArray(lista) ? lista : []).filter((x) => x && x.n);
    if (!L.length) { el.innerHTML = '<div class="wr-empty">Todavía no hay roster sincronizado.</div>'; return; }
    const st = { q: '', cl: '', rk: '', rz: '', lv: false, on: false, sort: 'rango', page: 0, per: o.per || 40 };
    const ranks = []; L.forEach((x) => { if (!ranks.find((r) => r.ri === x.ri)) ranks.push({ ri: x.ri, r: x.r, n: 0 }); }); L.forEach((x) => { ranks.find((r) => r.ri === x.ri).n++; }); ranks.sort((a, b) => a.ri - b.ri);
    const comp = {}; L.forEach((x) => { const c = claseOf(x); comp[c.k] = comp[c.k] || Object.assign({ cnt: 0 }, c); comp[c.k].cnt++; });
    const clases = Object.values(comp).sort((a, b) => b.cnt - a.cnt);
    const cgs = L.filter((x) => x.gs > 0); const gsm = cgs.length ? Math.round(cgs.reduce((a, x) => a + x.gs, 0) / cgs.length) : 0;
    const n80 = L.filter((x) => x.l >= 80).length, onl = L.filter((x) => x.o).length;
    const rzc = {}; let conRz = 0; L.forEach((x) => { const r = raceOf(x); if (r) { conRz++; rzc[r.k] = rzc[r.k] || Object.assign({ cnt: 0 }, r); rzc[r.k].cnt++; } });
    const razas = Object.values(rzc).sort((a, b) => b.cnt - a.cnt);
    const rkCols = ['#E8C15A', '#C81E2B', '#38BDF8', '#22C55E', '#A78BFA', '#F59E0B', '#89929B', '#64748B', '#475569', '#334155'];

    el.innerHTML = `<div class="wr">
      <div class="wr-stats"><div><b>${L.length}</b><span>Miembros</span></div><div><b>${n80}</b><span>Nivel 80</span></div><div><b>${clases.length}</b><span>Clases</span></div><div><b>${ranks.length}</b><span>Rangos</span></div>${gsm ? `<div title="Media de los ${cgs.length} miembros con GearScore conocido"><b>${gsm}</b><span>GS medio (${cgs.length})</span></div>` : ''}<div><b>${onl}</b><span>En línea al sincronizar</span></div>${o.ts ? `<div><b class="wr-sm">${esc(fecha(o.ts))}</b><span>Sincronizado</span></div>` : ''}</div>
      <h4 class="wr-h">Composición por clase</h4>
      <div class="wr-classes">${clases.map((c) => `<button class="wr-cl" data-wcl="${esc(c.k)}" style="--cc:${c.col}" aria-pressed="false">${classIcon(c)}<span class="wr-cn">${esc(c.n)}</span><b>${c.cnt}</b><small>${Math.round(c.cnt / L.length * 100)}%</small><i class="wr-bar" style="width:${Math.max(6, c.cnt / clases[0].cnt * 100)}%"></i></button>`).join('')}</div>
      ${razas.length ? `<h4 class="wr-h">Razas <small>${conRz} de ${L.length} con raza conocida</small></h4>
      <div class="wr-rkleg">${razas.map((r) => `<button data-wrz="${r.k}" aria-pressed="false">${raceIcon(r)}${esc(r.n)} <b>${r.cnt}</b></button>`).join('')}</div>` : ''}
      <h4 class="wr-h">Rangos</h4>
      <div class="wr-rkbar">${ranks.map((r, i) => `<i style="flex:${r.n};background:${rkCols[i % rkCols.length]}" title="${esc(r.r)}: ${r.n}"></i>`).join('')}</div>
      <div class="wr-rkleg">${ranks.map((r, i) => `<button data-wrk="${r.ri}" aria-pressed="false"><span style="background:${rkCols[i % rkCols.length]}"></span>${esc(r.r)} <b>${r.n}</b></button>`).join('')}</div>
      <div class="wr-tools">
        <input type="search" class="wr-q" placeholder="Buscar por nombre, clase o rango" aria-label="Buscar en el roster">
        <select class="wr-sort" aria-label="Ordenar"><option value="rango">Ordenar por rango</option><option value="nombre">Por nombre</option><option value="nivel">Por nivel</option><option value="clase">Por clase</option>${gsm ? '<option value="gs">Por GearScore</option>' : ''}</select>
        <label class="wr-tg"><input type="checkbox" class="wr-lv"> Solo nivel 80</label>
        <label class="wr-tg"><input type="checkbox" class="wr-on"> En línea</label>
        <button class="wr-clear" type="button">Quitar filtros</button>
      </div>
      <p class="wr-count"></p>
      <div class="wr-list"></div>
      <div class="wr-pager"><button type="button" class="wr-prev" aria-label="Página anterior"><i class="fa-solid fa-chevron-left"></i></button><span class="wr-pg"></span><button type="button" class="wr-next" aria-label="Página siguiente"><i class="fa-solid fa-chevron-right"></i></button></div>
    </div>`;

    const $ = (s) => el.querySelector(s);
    function filtered() {
      const q = norm(st.q);
      let f = L.filter((x) => (!st.cl || claseOf(x).k === st.cl) && (!st.rz || x.rf === st.rz) && (st.rk === '' || x.ri === +st.rk) && (!st.lv || x.l >= 80) && (!st.on || x.o) && (!q || norm(`${x.n} ${x.c} ${x.r} ${(raceOf(x) || {}).n || ''}`).includes(q)));
      const by = { rango: (a, b) => a.ri - b.ri || b.l - a.l || a.n.localeCompare(b.n), nombre: (a, b) => a.n.localeCompare(b.n), nivel: (a, b) => b.l - a.l || a.n.localeCompare(b.n), clase: (a, b) => claseOf(a).n.localeCompare(claseOf(b).n) || a.n.localeCompare(b.n), gs: (a, b) => (b.gs || 0) - (a.gs || 0) || a.n.localeCompare(b.n) }[st.sort];
      return f.sort(by);
    }
    function draw() {
      const f = filtered(); const pages = Math.max(1, Math.ceil(f.length / st.per)); st.page = Math.min(st.page, pages - 1);
      const slice = f.slice(st.page * st.per, st.page * st.per + st.per);
      $('.wr-count').textContent = f.length === L.length ? `${L.length} miembros` : `${f.length} de ${L.length} miembros`;
      $('.wr-list').innerHTML = slice.length ? slice.map((x) => { const c = claseOf(x); const r = raceOf(x); return `<div class="wr-m" style="--cc:${c.col}">${classIcon(c, true)}<span class="wr-nm"><b>${esc(x.n)}</b><small>${raceIcon(r)}${esc(r ? r.n + ' · ' + c.n : c.n)}${x.gs > 0 ? ` · <b class="wr-gs">GS ${+x.gs}</b>` : ''}</small></span><span class="wr-lvl">${x.l}</span><span class="wr-rk">${esc(x.r)}</span>${x.o ? '<span class="wr-dot" title="En línea al sincronizar"></span>' : '<span></span>'}</div>`; }).join('') : '<div class="wr-empty">Nadie coincide con esos filtros.</div>';
      $('.wr-pg').textContent = `Página ${st.page + 1} de ${pages}`;
      $('.wr-prev').disabled = st.page === 0; $('.wr-next').disabled = st.page >= pages - 1;
      el.querySelectorAll('[data-wcl]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.wcl === st.cl)));
      el.querySelectorAll('[data-wrk]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.wrk === String(st.rk))));
      el.querySelectorAll('[data-wrz]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.wrz === st.rz)));
    }
    el.querySelectorAll('[data-wcl]').forEach((b) => b.addEventListener('click', () => { st.cl = st.cl === b.dataset.wcl ? '' : b.dataset.wcl; st.page = 0; draw(); }));
    el.querySelectorAll('[data-wrk]').forEach((b) => b.addEventListener('click', () => { st.rk = String(st.rk) === b.dataset.wrk ? '' : b.dataset.wrk; st.page = 0; draw(); }));
    el.querySelectorAll('[data-wrz]').forEach((b) => b.addEventListener('click', () => { st.rz = st.rz === b.dataset.wrz ? '' : b.dataset.wrz; st.page = 0; draw(); }));
    $('.wr-q').addEventListener('input', (e) => { st.q = e.target.value; st.page = 0; draw(); });
    $('.wr-sort').addEventListener('change', (e) => { st.sort = e.target.value; draw(); });
    $('.wr-lv').addEventListener('change', (e) => { st.lv = e.target.checked; st.page = 0; draw(); });
    $('.wr-on').addEventListener('change', (e) => { st.on = e.target.checked; st.page = 0; draw(); });
    $('.wr-clear').addEventListener('click', () => { Object.assign(st, { q: '', cl: '', rk: '', rz: '', lv: false, on: false, page: 0 }); $('.wr-q').value = ''; $('.wr-lv').checked = false; $('.wr-on').checked = false; draw(); });
    $('.wr-prev').addEventListener('click', () => { st.page--; draw(); });
    $('.wr-next').addEventListener('click', () => { st.page++; draw(); });
    draw();
  }

  // Lista corta de liderazgo (rango 0 y 1)
  function leaders(lista, max) { return (lista || []).filter((x) => x.ri <= 1).sort((a, b) => a.ri - b.ri || a.n.localeCompare(b.n)).slice(0, max || 60); }

  window.WGRosterUI = { render, claseOf, raceOf, classIcon, raceIcon, leaders, CLASES: CL, RAZAS: RZ };
})();
