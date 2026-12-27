/* Eternal Reapers · lógica de la web */
(function () {
  const B = window.WG_BACKEND; const R = window.WGRosterUI; const DEF = window.ER_ROSTER || { lista: [] };
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeLink = (u) => (typeof u === 'string' && /^https:\/\//i.test(u.trim()) ? u.trim() : '');
  const safeImg = (u) => (typeof u === 'string' && /^(https:\/\/|img\/|\/_blob\/|data:image\/)/i.test(u.trim()) ? u.trim() : '');
  const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const lines = (t) => String(t || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean).map((x) => x.split('|').map((y) => y.trim()));
  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const fdate = (d) => { if (!d) return ''; const x = new Date(typeof d === 'number' ? d : d + 'T12:00:00'); return isNaN(x) ? '' : `${x.getDate()} ${MES[x.getMonth()]} ${x.getFullYear()}`; };
  const uid = (p) => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  function inline(t) { return t.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>').replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>'); }
  function md(src) {
    const ls = esc(src || '').split(/\r?\n/); let out = '', list = false, para = [];
    const fp = () => { if (para.length) { out += `<p>${inline(para.join('<br>'))}</p>`; para = []; } };
    const fl = () => { if (list) { out += '</ul>'; list = false; } };
    for (const l of ls) { let m;
      if (!l.trim()) { fp(); fl(); continue; }
      if ((m = l.match(/^(#{1,3})\s+(.*)/))) { fp(); fl(); const n = Math.min(4, m[1].length + 1); out += `<h${n}>${inline(m[2])}</h${n}>`; continue; }
      if ((m = l.match(/^&gt;\s?(.*)/))) { fp(); fl(); out += `<blockquote>${inline(m[1])}</blockquote>`; continue; }
      if ((m = l.match(/^\s*[-*]\s+(.*)/))) { fp(); if (!list) { out += '<ul>'; list = true; } out += `<li>${inline(m[1])}</li>`; continue; }
      fl(); para.push(l);
    }
    fp(); fl(); return out;
  }
  function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 3200); }

  const S = { site: Object.assign({}, (window.WG_SEED || {}).site), items: [], roster: null, me: null, apps: [], myApp: null };
  const site = () => S.site || {};
  const ros = () => (S.roster && Array.isArray(S.roster.lista) && S.roster.lista.length ? S.roster : DEF);
  const posts = () => S.items.filter((i) => i.tipo === 'post' && i.estado === 'publicado').sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
  const isAdmin = () => !!(S.me && S.me.isAdmin);

  /* ---------- Render ---------- */
  function render() {
    const s = site(); const r = ros(); const L = r.lista || [];
    const av = $('aviso'); av.textContent = s.aviso || ''; av.classList.toggle('hide', !s.aviso);
    $('heroLema').textContent = s.lema || '';
    $('heroKicker').textContent = s.version || 'Wrath of the Lich King 3.3.5';
    $('heroRealm').textContent = [s.reino, s.faccion].filter(Boolean).join(' · ');
    $('brandRealm').textContent = s.reino || '';
    $('footAbout').textContent = s.sobre || '';
    const dc = safeLink(s.discord); ['discordHero', 'discordFoot'].forEach((k) => { $(k).classList.toggle('hide', !dc); if (dc) $(k).href = dc; });
    const wg = safeLink(s.enlaceWargames); $('wgLink').classList.toggle('hide', !wg); if (wg) $('wgLink').href = wg;
    const n80 = L.filter((x) => x.l >= 80).length; const off = L.filter((x) => x.ri === 1).length; const cls = new Set(L.map((x) => R.claseOf(x).k)).size;
    $('hstats').innerHTML = [[L.length, 'Personajes'], [n80, 'Nivel 80'], [off, 'Oficiales'], [cls, 'Clases']].map(([v, t]) => `<div><b data-count="${v}">${v}</b><span>${t}</span></div>`).join('');

    // Mensaje del GM
    const gm = L.find((x) => x.ri === 0); const gc = gm ? R.claseOf(gm) : null;
    $('gmBox').innerHTML = s.mensaje ? `<div class="seal" style="--cc:${gc ? gc.col : '#6fd6fb'}"><i class="fa-solid ${gc ? gc.ic : 'fa-crown'}"></i></div><div><blockquote>“${esc(s.mensaje)}”</blockquote><div class="who" style="--cc:${gc ? gc.col : '#6fd6fb'}"><b>Hermandad Eternal Reapers</b></div></div>` : '';
    $('mensaje').classList.toggle('hide', !s.mensaje);

    // Bandas
    const raids = lines(s.bandas);
    $('raids').innerHTML = raids.length ? raids.map(([n, p, d]) => { const m = String(p || '').match(/(\d+)\s*\/\s*(\d+)/); const a = m ? +m[1] : 0, b = m ? +m[2] : 0; const pc = b ? Math.round(a / b * 100) : 0;
      return `<article class="raid ${b && a >= b ? 'done' : ''}"><h3>${esc(n)}</h3><span class="diff">${esc(d || '')}</span><div class="num">${m ? `${a}<small>/${b}</small>` : esc(p || '')}</div>${b ? `<div class="bar" role="img" aria-label="${pc}%"><i style="width:${pc}%"></i></div>` : ''}</article>`; }).join('') : ''; $('raids').classList.toggle('hide', !raids.length);
    const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
    const hz = S.items.find((i) => i.tipo === 'horario'); const sch = lines(hz ? hz.texto : s.horario); const today = (new Date().getDay() + 6) % 7;
    $('week').innerHTML = DAYS.map((d, i) => { const sl = sch.filter((x) => norm(x[0]).slice(0, 3) === norm(d).slice(0, 3)); return `<div class="day ${sl.length ? 'on' : ''} ${i === today ? 'today' : ''}"><h4>${d}</h4>${sl.map((x) => `<div class="slot"><b>${esc(x[1] || '')}</b><span>${esc(x[2] || '')}</span></div>`).join('') || '<span style="color:var(--dim);font-size:13px">Libre</span>'}</div>`; }).join('');

    // Próximas fechas (de esta web, del launcher y de Comunidad Wargames)
    const evT = (i) => Date.parse(String(i.inicio || '') + ':00-05:00'); const evs = S.items.filter((i) => i.tipo === 'evento' && i.estado === 'publicado' && evT(i) > Date.now() - 3 * 3600e3).sort((a, b) => evT(a) - evT(b)).slice(0, 9);
    $('fechas').innerHTML = evs.length ? evs.map((i) => `<div class="day on"><h4>${esc(new Date(evT(i)).toLocaleDateString('es-PE', { timeZone: 'America/Lima', weekday: 'short', day: 'numeric', month: 'short' }))}</h4><div class="slot"><b>${esc(String(i.inicio).slice(11, 16))}</b><span>${esc(i.titulo)}</span>${i.origen && i.origen !== 'Eternal Reapers' ? `<small style="color:var(--dim)">${esc(i.origen)}</small>` : ''}</div></div>`).join('') : '<div class="empty">No hay fechas especiales programadas.</div>';

    // Liderazgo
    const lead = L.filter((x) => x.ri <= 1).sort((a, b) => a.ri - b.ri || b.o - a.o || a.n.localeCompare(b.n));
    $('leaders').innerHTML = lead.length ? `<div class="lgm">${lead.map((x) => { const c = R.claseOf(x); return `<div class="lcard ${x.ri === 0 ? 'gmc' : ''}" style="--cc:${c.col}">${R.classIcon(c)}<div><b>${esc(x.n)}${x.o ? '<span class="on" title="En línea al exportar"></span>' : ''}</b><small>${R.raceIcon(R.raceOf(x))}${esc(x.r)} · ${esc(c.n)}</small></div></div>`; }).join('')}</div>` : '<div class="empty">Importa el roster para ver al liderazgo.</div>';

    // Roster
    $('rosterSub').textContent = L.length ? `${L.length} personajes de ${r.gremio || 'Eternal Reapers'} en ${r.reino || 'Bennu'}, exportados con el addon WG Roster el ${fdate(r.ts)}. Filtra por clase, rango o nombre.` : 'Todavía no hay roster cargado.';
    R.render($('rosterBox'), L, { ts: r.ts, per: 48 });
    pintarConectados();
    const desc = {}; lines(s.rangos).forEach(([k, v]) => { desc[norm(k)] = v; });
    const rk = []; L.forEach((x) => { let e = rk.find((y) => y.ri === x.ri); if (!e) rk.push(e = { ri: x.ri, r: x.r, n: 0 }); e.n++; }); rk.sort((a, b) => a.ri - b.ri);
    $('ranks').innerHTML = rk.map((x) => `<div class="rank"><div><b>${esc(x.r)}</b><span>${x.n}</span></div>${desc[norm(x.r)] ? `<p>${esc(desc[norm(x.r)])}</p>` : ''}</div>`).join('');

    // Reclutamiento
    const rec = lines(s.reclutamiento);
    $('recruit').innerHTML = rec.length ? rec.map(([cl, p, roles]) => { const c = R.claseOf({ c: cl }); const k = norm(p || ''); const cls2 = /alta/.test(k) ? 'alta' : /media/.test(k) ? 'media' : /cerr/.test(k) ? 'cerrado' : 'baja';
      return `<div class="rc ${cls2 === 'cerrado' ? 'closed' : ''}" style="--cc:${c.col}">${R.classIcon(c)}<div><b>${esc(cl)}</b><small>${esc(roles || '')}</small><span class="pri ${cls2}">${esc(p || '')}</span></div></div>`; }).join('') : '<div class="empty">La lista de clases que buscamos aún no está publicada. Puedes postular igualmente.</div>';
    $('reqs').innerHTML = md(s.requisitos);
    $('myApp').textContent = S.myApp ? `Tu postulación está ${S.myApp.estado === 'aceptada' ? 'aceptada. ¡Bienvenido!' : S.myApp.estado === 'rechazada' ? 'rechazada por ahora.' : 'en revisión.'}` : '';

    // Noticias
    const ps = posts();
    $('news').innerHTML = ps.length ? ps.map((p) => { const img = safeImg(p.imagen); return `<button class="post" data-post="${esc(p.id)}"><div class="pc">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : '<img class="ph" src="img/escudo.png" alt="">'}</div><div class="pb"><time>${esc(fdate(p.fecha))}</time><h3>${esc(p.titulo)}</h3><p>${esc(p.resumen || '')}</p></div></button>`; }).join('') : '<div class="empty">Todavía no hay noticias.</div>';

    $('codex').innerHTML = md(s.codigo) || '<p>El código de la hermandad aún no está escrito.</p>';
    $('panelBtn').classList.toggle('hide', !isAdmin());
  }

  // Conectados ahora: los manda WG Sync desde el juego cada dos minutos
  function pintarConectados() {
    const r = S.roster || {}, L = (Array.isArray(r.lista) ? r.lista : []).filter((x) => x.o); const el = $('onlineBox'); if (!el) return;
    if (!r.ts || !L.length) { el.innerHTML = ''; return; }
    const min = Math.floor((Date.now() - r.ts) / 60000), vivo = min < 12; const hace = min < 1 ? 'hace un momento' : min < 60 ? `hace ${min} min` : min < 1440 ? `hace ${Math.floor(min / 60)} h` : `el ${fdate(r.ts)}`;
    const Z = {}; L.forEach((x) => { const z = x.z || 'Ubicación sin datos'; (Z[z] = Z[z] || []).push(x); });
    el.innerHTML = `<div class="online ${vivo ? 'vivo' : ''}"><h3 class="sub">${vivo ? `Conectados ahora: ${L.length}` : `Última lectura: ${L.length} conectados`}</h3><p>Actualizado ${esc(hace)}${vivo ? '.' : '. Se actualiza cuando un oficial está en el juego.'}</p><div class="zonas">${Object.entries(Z).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).map(([z, P]) => `<div class="zona"><h4>${esc(z)} <span>${P.length}</span></h4>${P.sort((a, b) => a.ri - b.ri || a.n.localeCompare(b.n)).map((x) => { const c = R.claseOf(x); return `<span class="cn" style="--cc:${c.col}" title="${esc(c.n)} · ${esc(x.r)}">${R.classIcon(c, true)}<b>${esc(x.n)}</b><small>${+x.l || ''}</small></span>`; }).join('')}</div>`).join('')}</div></div>`;
  }
  setInterval(pintarConectados, 60000);

  /* ---------- Modales ---------- */
  let lastFocus = null;
  function modal(html, wide) {
    lastFocus = document.activeElement;
    $('modalRoot').innerHTML = `<div class="modal" id="mod" role="dialog" aria-modal="true"><div class="box ${wide ? 'wide' : ''}"><button class="btn icon ghost x" data-x aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button>${html}</div></div>`;
    const m = $('mod'); m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-x]')) closeModal(); });
    const f = m.querySelector('input,select,textarea,button:not([data-x])'); setTimeout(() => (f || m.querySelector('[data-x]')).focus(), 30);
  }
  function closeModal() { $('modalRoot').innerHTML = ''; if (location.hash.startsWith('#ver-')) history.replaceState(null, '', '#noticias'); if (lastFocus) try { lastFocus.focus(); } catch (e) {} }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('mod')) closeModal(); });

  function openPost(id) {
    const p = S.items.find((i) => i.id === id); if (!p) return; const img = safeImg(p.imagen);
    modal(`${img ? `<img src="${esc(img)}" alt="" style="width:100%;border-radius:10px;margin-bottom:14px">` : ''}<time style="font-family:var(--mono);color:var(--soul);font-size:13px">${esc(fdate(p.fecha))}</time><h2>${esc(p.titulo)}</h2><div class="prose">${md(p.cuerpo || p.resumen)}</div>${p.deLauncher && safeLink(p.verEn) ? `<p style="margin-top:18px"><a class="btn" href="${esc(safeLink(p.verEn))}" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i>Ver la noticia en ${esc(p.origen)}</a></p>` : ''}`);
    history.replaceState(null, '', '#ver-' + id);
  }
  // Enlace directo a una noticia: #ver-identificador
  let porAbrir = true;
  function abrirEnlace() { const h = location.hash; if (!h.startsWith('#ver-')) { porAbrir = false; return; } const id = decodeURIComponent(h.slice(5)); if (S.items.some((i) => i.id === id && i.tipo === 'post' && i.estado === 'publicado')) { porAbrir = false; openPost(id); } }
  addEventListener('hashchange', abrirEnlace);

  function openApply() {
    if (!S.me) { modal(`<h2>Postular a Eternal Reapers</h2><p style="color:var(--mute)">${B.canLogin ? 'Ingresa con tu cuenta para enviar tu postulación.' : 'Esta página no pudo identificar tu cuenta. Pide al Guild Master que te dé acceso para participar.'}</p>${B.canLogin ? '<div class="fld"><label for="lgN">Tu nombre o personaje</label><input id="lgN" autocomplete="nickname"></div><div class="fld"><label for="lgE">Correo</label><input id="lgE" type="email" autocomplete="email"></div><div class="fld"><label for="lgP">Contraseña</label><input id="lgP" type="password" autocomplete="current-password"></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn soul" id="lgIn">Ingresar</button><button class="btn" id="lgUp">Crear cuenta</button></div>' : ''}`);
      if (B.canLogin) { const go = async (up) => { try { const r = up ? await B.signUp($('lgE').value, $('lgP').value, $('lgN').value) : await B.signIn($('lgE').value, $('lgP').value, $('lgN').value); closeModal(); toast(r === 'confirmar' ? 'Revisa tu correo para confirmar la cuenta.' : 'Listo, ya ingresaste.'); } catch (e) { toast(e.message || 'No se pudo ingresar'); } }; $('lgIn').onclick = () => go(false); $('lgUp').onclick = () => go(true);
        if (B.canDiscord) { const bx = $('lgIn').parentElement; bx.insertAdjacentHTML('afterend', '<div class="or-sep"><span>o</span></div><button class="btn discord" id="lgDc" style="width:100%"><i class="fa-brands fa-discord"></i>Ingresar con Discord</button>'); $('lgDc').onclick = async () => { try { await B.signInDiscord(); } catch (e) { toast(e.message || 'No se pudo abrir Discord'); } }; } }
      return;
    }
    const a = S.myApp || {}; const C = R.CLASES.map((c) => c[1]);
    modal(`<h2>Postular a Eternal Reapers</h2>${S.myApp ? `<div class="note">Ya enviaste una postulación (${esc(a.estado || 'pendiente')}). Si la envías de nuevo, se actualiza.</div>` : ''}
      <div class="row2"><div class="fld"><label for="apPj">Personaje principal</label><input id="apPj" value="${esc(a.personaje || '')}" required></div>
      <div class="fld"><label for="apCl">Clase</label><select id="apCl">${C.map((c) => `<option ${a.clase === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div></div>
      <div class="row2"><div class="fld"><label for="apRo">Rol</label><select id="apRo">${['Tanque', 'Sanador', 'DPS cuerpo a cuerpo', 'DPS a distancia'].map((c) => `<option ${a.rol === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
      <div class="fld"><label for="apNv">Nivel de equipo</label><input id="apNv" value="${esc(a.equipo || '')}" placeholder="Ej.: 5.8k GS"></div></div>
      <div class="fld"><label for="apEx">Experiencia en bandas</label><textarea id="apEx" placeholder="Qué bandas hiciste y en qué dificultad">${esc(a.experiencia || '')}</textarea></div>
      <div class="row2"><div class="fld"><label for="apDi">Disponibilidad</label><input id="apDi" value="${esc(a.disponibilidad || '')}" placeholder="Ej.: Mié y Vie desde las 21:00"></div>
      <div class="fld"><label for="apCo">Contacto</label><input id="apCo" value="${esc(a.contacto || '')}" placeholder="Usuario de Discord"><small>Solo lo ven los oficiales.</small></div></div>
      <div class="fld"><label for="apMs">¿Por qué Eternal Reapers?</label><textarea id="apMs">${esc(a.mensaje || '')}</textarea></div>
      <button class="btn soul lg" id="apSend"><i class="fa-solid fa-paper-plane"></i>Enviar postulación</button>`);
    $('apSend').onclick = async () => {
      const v = (k) => $(k).value.trim();
      if (!v('apPj')) { toast('Escribe el nombre de tu personaje'); $('apPj').focus(); return; }
      try { await B.setDoc('postulaciones', S.me.id, { uid: S.me.id, nombre: S.me.name || '', personaje: v('apPj'), clase: v('apCl'), rol: v('apRo'), equipo: v('apNv'), experiencia: v('apEx'), disponibilidad: v('apDi'), contacto: v('apCo'), mensaje: v('apMs'), estado: 'pendiente', ts: Date.now() }); S.myApp = { estado: 'pendiente', personaje: v('apPj') }; render(); closeModal(); toast('Postulación enviada. Un oficial la revisará.'); }
      catch (e) { toast('No se pudo enviar: ' + (e.message || 'error')); }
    };
  }

  /* ---------- Panel ---------- */
  let ptab = 'textos';
  const F = {
    textos: [['lema', 'Lema', 'text'], ['reino', 'Reino', 'text', 'Ej.: Bennu · UltimoWoW'], ['version', 'Versión del juego', 'text'], ['faccion', 'Facción', 'text', 'Opcional'], ['mensaje', 'Mensaje de la hermandad', 'area'], ['sobre', 'Texto del pie de página', 'area'], ['discord', 'Invitación de Discord', 'text', 'Enlace https'], ['enlaceWargames', 'Enlace a Comunidad Wargames', 'text'], ['aviso', 'Aviso arriba de la página', 'text', 'Déjalo vacío para ocultarlo']],
    bandas: [['bandas', 'Progreso de bandas', 'area', 'Una banda por línea: Nombre | 8/12 | Dificultad']],
    reclutamiento: [['reclutamiento', 'Clases que buscan', 'area', 'Una por línea: Clase | Alta, Media, Baja o Cerrado | Roles'], ['requisitos', 'Requisitos', 'area', 'Puedes usar listas con guiones'], ['rangos', 'Descripción de rangos', 'area', 'Una por línea: Rango | Descripción (el nombre igual que en el juego)']],
    codigo: [['codigo', 'Código de la hermandad', 'area', 'Usa ## para títulos y > para notas']]
  };
  function openPanel() {
    if (!isAdmin()) return;
    const tabs = [['textos', 'Textos'], ['bandas', 'Progreso de bandas'], ['fechas', 'Fechas'], ['reclutamiento', 'Reclutamiento y rangos'], ['codigo', 'Código'], ['noticias', 'Noticias'], ['roster', 'Roster'], ['postulaciones', `Postulaciones${S.apps.filter((a) => a.estado === 'pendiente').length ? ' (' + S.apps.filter((a) => a.estado === 'pendiente').length + ')' : ''}`]];
    modal(`<h2>Panel de Eternal Reapers</h2><div class="tabs" role="tablist">${tabs.map(([k, n]) => `<button role="tab" data-pt="${k}" aria-selected="${k === ptab}">${n}</button>`).join('')}</div><div id="pBody"></div>`, true);
    document.querySelectorAll('[data-pt]').forEach((b) => b.onclick = () => { ptab = b.dataset.pt; document.querySelectorAll('[data-pt]').forEach((x) => x.setAttribute('aria-selected', String(x === b))); drawPanel(); });
    drawPanel();
  }
  function fieldHtml([k, l, t, h], val) {
    const id = 'pf_' + k;
    return `<div class="fld"><label for="${id}">${esc(l)}</label>${t === 'area' ? `<textarea id="${id}" data-k="${k}">${esc(val || '')}</textarea>` : `<input id="${id}" data-k="${k}" value="${esc(val || '')}">`}${h ? `<small>${esc(h)}</small>` : ''}</div>`;
  }
  function drawPanel() {
    const el = $('pBody'); if (!el) return; const s = site();
    if (F[ptab]) {
      el.innerHTML = F[ptab].map((f) => fieldHtml(f, s[f[0]])).join('') + '<button class="btn soul" id="pSave"><i class="fa-solid fa-floppy-disk"></i>Guardar</button>';
      $('pSave').onclick = async () => { const n = Object.assign({}, S.site); el.querySelectorAll('[data-k]').forEach((x) => { n[x.dataset.k] = x.value; }); try { await B.saveSite(n); S.site = n; render(); toast('Guardado'); } catch (e) { toast('No se pudo guardar: ' + (e.message || 'error')); } };
    } else if (ptab === 'noticias') {
      const all = S.items.filter((i) => i.tipo === 'post' && !i.deLauncher).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
      el.innerHTML = `<button class="btn soul" data-ned=""><i class="fa-solid fa-plus"></i>Nueva noticia</button><div class="list" style="margin-top:14px">${all.map((p) => `<div class="li"><div><b>${esc(p.titulo)}</b><br><small>${esc(fdate(p.fecha))} · ${p.estado === 'publicado' ? 'Publicada' : 'Borrador'}</small></div><div style="display:flex;gap:6px"><button class="btn sm" data-ned="${esc(p.id)}">Editar</button><button class="btn sm danger" data-ndel="${esc(p.id)}">Borrar</button></div></div>`).join('') || '<div class="empty">No hay noticias.</div>'}</div>`;
      el.querySelectorAll('[data-ned]').forEach((b) => b.onclick = () => editPost(b.dataset.ned));
      el.querySelectorAll('[data-ndel]').forEach((b) => b.onclick = async () => { if (!confirm('¿Borrar esta noticia?')) return; await B.deleteItem(b.dataset.ndel); toast('Noticia borrada'); });
    } else if (ptab === 'fechas') {
      const all = S.items.filter((i) => i.tipo === 'evento').sort((a, b) => String(b.inicio).localeCompare(String(a.inicio)));
      el.innerHTML = `<div class="note">Las fechas que agregues aquí también salen en Comunidad Wargames y en el calendario del launcher. El horario semanal de bandas se cambia en el <a href="https://comunidad-wargames.vercel.app/#admin-contenido-schedule" target="_blank" rel="noopener">launcher</a> y se actualiza solo en las tres webs.</div>
        <div class="fld"><label for="evT">Qué se hace</label><input id="evT" placeholder="Ej.: Halion 25 heroico"></div><div class="row2"><div class="fld"><label for="evI">Fecha y hora (Perú)</label><input id="evI" type="datetime-local"></div><div class="fld"><label for="evR">Detalle</label><input id="evR" placeholder="Opcional"></div></div>
        <button class="btn soul" id="evS"><i class="fa-solid fa-plus"></i>Agregar fecha</button><div class="list" style="margin-top:14px">${all.map((i) => `<div class="li"><div><b>${esc(i.titulo)}</b><br><small>${esc(String(i.inicio).replace('T', ' · '))}${i.deLauncher ? ' · viene de ' + esc(i.id.startsWith('lz-') ? 'el launcher' : i.origen) : ''}</small></div>${i.deLauncher ? '' : `<button class="btn sm danger" data-evd="${esc(i.id)}">Borrar</button>`}</div>`).join('') || '<div class="empty">No hay fechas.</div>'}</div>`;
      $('evS').onclick = async () => { const t = $('evT').value.trim(), ini = $('evI').value.slice(0, 16); if (!t || !ini) { toast('Escribe qué se hace y elige la fecha'); return; } try { await B.saveItem({ id: uid('ev'), tipo: 'evento', estado: 'publicado', titulo: t, resumen: $('evR').value.trim(), inicio: ini, fecha: ini.slice(0, 10), juego: 'World of Warcraft', lugar: 'Eternal Reapers', marca: 'wargames' }); toast('Fecha agregada'); } catch (e) { toast('No se pudo guardar: ' + (e.message || 'error')); } };
      el.querySelectorAll('[data-evd]').forEach((b) => b.onclick = async () => { if (!confirm('¿Borrar esta fecha?')) return; try { await B.deleteItem(b.dataset.evd); toast('Fecha borrada'); } catch (e) { toast('No se pudo borrar'); } });
    } else if (ptab === 'roster') {
      const r = ros();
      el.innerHTML = `<div class="note">Roster actual: <b>${(r.lista || []).length}</b> personajes de ${esc(r.gremio || '')} (${esc(r.reino || '')}), exportado el ${esc(fdate(r.ts))}.</div>
        <div class="fld"><label for="rTxt">Pega aquí lo que copia <code>/wgroster</code> en el juego</label><textarea id="rTxt" style="min-height:200px" placeholder="WGR1;Eternal Reapers;Bennu;..."></textarea><small id="rPrev">El texto empieza con WGR1.</small></div>
        <button class="btn soul" id="rUse" disabled><i class="fa-solid fa-file-import"></i>Usar este roster</button>`;
      let parsed = null;
      $('rTxt').oninput = () => { parsed = parseWGR($('rTxt').value); $('rPrev').textContent = parsed ? `${parsed.gremio} · ${parsed.reino} · ${parsed.lista.length} personajes` : 'No reconozco el formato. Debe empezar con WGR1.'; $('rUse').disabled = !parsed; };
      $('rUse').onclick = async () => { if (!parsed) return; try { await B.setDoc('datos', 'roster', parsed); S.roster = parsed; render(); drawPanel(); toast('Roster actualizado'); } catch (e) { toast('No se pudo guardar: ' + (e.message || 'error')); } };
    } else if (ptab === 'postulaciones') {
      const L = S.apps.slice().sort((a, b) => (b.ts || 0) - (a.ts || 0));
      el.innerHTML = L.length ? `<div class="list">${L.map((a) => `<div class="li" style="flex-direction:column;align-items:stretch"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><b>${esc(a.personaje)}</b> · ${esc(a.clase)} · ${esc(a.rol)}<br><small>${esc(a.nombre || '')} · ${esc(fdate(a.ts))} · ${esc(a.estado)}</small></div><div style="display:flex;gap:6px"><button class="btn sm" data-ap="${esc(a.id)}" data-st="aceptada">Aceptar</button><button class="btn sm danger" data-ap="${esc(a.id)}" data-st="rechazada">Rechazar</button></div></div><small style="color:var(--mute)">${esc([a.equipo, a.disponibilidad, a.contacto].filter(Boolean).join(' · '))}</small>${a.experiencia ? `<p style="margin:4px 0;color:var(--mute)">${esc(a.experiencia)}</p>` : ''}${a.mensaje ? `<p style="margin:4px 0">${esc(a.mensaje)}</p>` : ''}</div>`).join('')}</div>` : '<div class="empty">Todavía no hay postulaciones.</div>';
      el.querySelectorAll('[data-ap]').forEach((b) => b.onclick = async () => { const a = S.apps.find((x) => x.id === b.dataset.ap); const d = Object.assign({}, a); delete d.id; d.estado = b.dataset.st; try { await B.setDoc('postulaciones', a.id, d); toast('Postulación ' + d.estado); } catch (e) { toast('No se pudo cambiar'); } });
    }
  }
  function editPost(id) {
    const p = S.items.find((i) => i.id === id) || { tipo: 'post', estado: 'publicado', fecha: new Date().toISOString().slice(0, 10) };
    const el = $('pBody');
    el.innerHTML = `<div class="fld"><label for="nT">Título</label><input id="nT" value="${esc(p.titulo || '')}"></div><div class="fld"><label for="nR">Resumen</label><input id="nR" value="${esc(p.resumen || '')}"></div>
      <div class="row2"><div class="fld"><label for="nF">Fecha</label><input id="nF" type="date" value="${esc(p.fecha || '')}"></div><div class="fld"><label for="nE">Estado</label><select id="nE"><option value="publicado">Publicada</option><option value="borrador" ${p.estado === 'borrador' ? 'selected' : ''}>Borrador</option></select></div></div>
      <div class="fld"><label for="nI">Imagen</label><input id="nI" value="${esc(p.imagen || '')}" placeholder="Enlace https a una imagen"></div>
      <div class="fld"><label for="nC">Texto</label><textarea id="nC" style="min-height:200px">${esc(p.cuerpo || '')}</textarea></div>
      <div style="display:flex;gap:8px"><button class="btn soul" id="nS">Guardar noticia</button><button class="btn" id="nX">Volver</button></div>`;
    $('nX').onclick = drawPanel;
    $('nS').onclick = async () => { const v = (k) => $(k).value.trim(); if (!v('nT')) { toast('Escribe un título'); return; } try { await B.saveItem({ id: p.id || uid('nt'), tipo: 'post', titulo: v('nT'), resumen: v('nR'), fecha: v('nF'), estado: v('nE'), imagen: v('nI'), cuerpo: $('nC').value }); toast('Noticia guardada'); drawPanel(); } catch (e) { toast('No se pudo guardar: ' + (e.message || 'error')); } };
  }
  function parseWGR(txt) {
    const ls = String(txt || '').trim().split(/\r?\n/).map((x) => x.trim()).filter(Boolean); if (!ls.length || !/^WGR1;/.test(ls[0])) return null;
    const h = ls[0].split(';'); const lista = [];
    for (const l of ls.slice(1)) { const p = l.split(';'); if (p.length < 7 || !p[0]) continue; lista.push({ n: p[0].slice(0, 24), l: +p[1] || 0, c: p[2].slice(0, 30), r: p[3].slice(0, 30), ri: +p[4] || 0, o: p[5] === '1' ? 1 : 0, cf: p[6].slice(0, 16), rf: /^[A-Za-z]{2,16}$/.test(p[7] || '') ? p[7] : '', gs: /^\d{1,5}$/.test(p[8] || '') ? +p[8] : 0 }); if (lista.length >= 1000) break; }
    if (!lista.length) return null;
    const d = (h[3] || '').match(/(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})/);
    return { gremio: (h[1] || '').slice(0, 40), reino: (h[2] || '').slice(0, 40), ts: d ? Date.UTC(+d[1], +d[2] - 1, +d[3], +d[4] + 5, +d[5]) : Date.now(), lista };
  }

  /* ---------- Almas (canvas) ---------- */
  function souls() {
    const c = $('souls'); if (!c || !c.getContext || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const g = c.getContext('2d'); if (!g) return; let W, H, P = [];
    const size = () => { W = c.width = c.offsetWidth; H = c.height = c.offsetHeight; P = Array.from({ length: Math.min(70, Math.round(W / 18)) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2 + .6, v: Math.random() * .4 + .15, w: Math.random() * 6.28 })); };
    size(); addEventListener('resize', size);
    (function tick() { g.clearRect(0, 0, W, H); for (const p of P) { p.y -= p.v; p.w += .02; if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; } const x = p.x + Math.sin(p.w) * 8; g.beginPath(); g.fillStyle = `rgba(111,214,251,${.25 + .35 * Math.abs(Math.sin(p.w))})`; g.arc(x, p.y, p.r, 0, 6.28); g.fill(); } requestAnimationFrame(tick); })();
  }

  /* ---------- Eventos ---------- */
  document.addEventListener('click', (e) => {
    const pb = e.target.closest('[data-post]'); if (pb) openPost(pb.dataset.post);
  });
  ['applyTop', 'applyHero', 'applyRec'].forEach((k) => $(k).addEventListener('click', openApply));
  $('panelBtn').addEventListener('click', openPanel);
  $('burger').addEventListener('click', () => { const o = $('nav').classList.toggle('open'); $('burger').setAttribute('aria-expanded', String(o)); });
  $('nav').addEventListener('click', (e) => { if (e.target.closest('a')) { $('nav').classList.remove('open'); $('burger').setAttribute('aria-expanded', 'false'); } });
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { threshold: .08 }) : null;
  document.querySelectorAll('.band .wrap').forEach((x) => { if (io) { x.classList.add('reveal'); io.observe(x); } });
  const navIo = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + x.target.id)); }), { rootMargin: '-45% 0px -50% 0px' }) : null;
  if (navIo) document.querySelectorAll('main section[id]').forEach((s) => navIo.observe(s));

  /* ---------- Arranque ---------- */
  let appsOff = null;
  function watchApps() {
    if (appsOff) { appsOff(); appsOff = null; }
    if (!S.me) { S.apps = []; S.myApp = null; return; }
    // Los oficiales ven todas; el resto solo puede leer la suya (si la base lo permite)
    appsOff = B.watchCol('postulaciones', (rows) => { S.apps = isAdmin() ? rows : []; S.myApp = rows.find((r) => r.id === S.me.id) || S.myApp; render(); if (ptab === 'postulaciones') drawPanel(); });
  }
  (async function start() {
    render(); souls();
    try { await B.init(); } catch (e) { console.warn(e); }
    B.onAuth((m) => { S.me = m; render(); watchApps(); });
    B.watchSite((s) => { if (s && Object.keys(s).length) S.site = s; render(); });
    B.watchItems((it) => { if (Array.isArray(it)) S.items = it; render(); if (porAbrir) abrirEnlace(); if (ptab === 'noticias' && !$('nT') || ptab === 'fechas' && $('evT') && !$('evT').value) drawPanel(); });
    B.watchCol('datos', (rows) => { const r = rows.find((x) => x.id === 'roster'); if (r && Array.isArray(r.lista)) { S.roster = r; render(); } });
  })();
})();
