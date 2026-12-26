/*
  Capa de datos de la web. Elige sola dónde guardar:
   1) "claude"   -> cuando la web se abre como página de Claude (base de datos y sala en vivo de Claude)
   2) "supabase" -> cuando js/config.js tiene SUPABASE_URL y SUPABASE_ANON_KEY (tu web publicada)
   3) "local"    -> modo demo: todo se guarda solo en este navegador
  Todas exponen la misma interfaz, así app.js no cambia.
*/
(function () {
  const CFG = window.WG_CONFIG || {};
  /* Las dos webs comparten un proyecto de Supabase: 'wg' = Comunidad Wargames, 'er' = Eternal Reapers. */
  const SITE = CFG.SITE === 'er' ? 'er' : 'wg';
  const VIS = SITE === 'er' ? 'visitas-er' : 'visitas';
  const SEED = window.WG_SEED || { site: {}, items: [] };
  const uid = (p) => (p || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const clean = (o) => { const c = {}; for (const k in o) if (k !== 'id' && o[k] !== undefined) c[k] = o[k]; return c; };
  const subsList = () => { const s = new Set(); return { add(f) { s.add(f); return () => s.delete(f); }, emit(v) { s.forEach((f) => { try { f(v); } catch (e) { console.error(e); } }); } }; };

  /* ---------- Modo demo (localStorage + pestañas del mismo navegador) ---------- */
  function localBackend() {
    const K = { items: 'er-items', site: 'er-site', chat: 'er-chat', me: 'er-me' };
    const read = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
    const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { console.warn(e); } };
    let bc = null; try { bc = new BroadcastChannel('er-canal'); } catch (e) {}
    const itemsS = subsList(), siteS = subsList(), chatS = subsList(), authS = subsList(), peersS = subsList(), visS = subsList();
    const colSubs = {}; const colS = (c) => (colSubs[c] = colSubs[c] || subsList());
    let items = read(K.items, null), site = read(K.site, null), me = read(K.me, null), canal = 'general';
    if (!items) { items = SEED.items.slice(); write(K.items, items); }
    if (!site) { site = Object.assign({}, SEED.site); write(K.site, site); }
    const chatFor = (c) => read(K.chat, []).filter((m) => m.canal === c).slice(-150);
    const refresh = (what) => {
      if (what === 'items') itemsS.emit(read(K.items, []));
      if (what === 'site') siteS.emit(read(K.site, {}));
      if (what === 'chat') chatS.emit(chatFor(canal));
    };
    if (bc) bc.onmessage = (e) => { if (String(e.data).startsWith('col:')) { const c = e.data.slice(4); colSubs[c] && colSubs[c].emit(); } else refresh(e.data); };
    window.addEventListener('storage', (e) => { if (e.key === K.items) refresh('items'); if (e.key === K.site) refresh('site'); if (e.key === K.chat) refresh('chat'); });
    const meOut = () => me ? { id: me.id, name: me.name, isAdmin: true, canChat: true } : null;
    return {
      kind: 'local', embeds: true, canLogin: true,
      async init() {},
      me: meOut,
      onAuth(f) { const u = authS.add(f); setTimeout(() => f(meOut()), 0); return u; },
      async signIn(email, pass, name) { me = { id: me?.id || uid('u'), name: name || (email || 'Jugador').split('@')[0] }; write(K.me, me); authS.emit(meOut()); peersS.emit([{ id: me.id, name: me.name, isMe: true, canal }]); },
      async signUp(email, pass, name) { return this.signIn(email, pass, name); },
      async signOut() { me = null; try { localStorage.removeItem(K.me); } catch (e) {} authS.emit(null); peersS.emit([]); },
      watchItems(f) { const u = itemsS.add(f); setTimeout(() => f(items), 0); return u; },
      watchSite(f) { const u = siteS.add(f); setTimeout(() => f(site), 0); return u; },
      async saveItem(it) { items = read(K.items, []); const id = it.id || uid(it.tipo); const i = items.findIndex((x) => x.id === id); const row = Object.assign(clean(it), { id }); if (i >= 0) items[i] = row; else items.push(row); write(K.items, items); refresh('items'); bc && bc.postMessage('items'); return id; },
      async deleteItem(id) { items = read(K.items, []).filter((x) => x.id !== id); write(K.items, items); refresh('items'); bc && bc.postMessage('items'); },
      async saveSite(s) { site = clean(s); write(K.site, site); refresh('site'); bc && bc.postMessage('site'); },
      watchChat(c, f) { canal = c; const u = chatS.add(f); setTimeout(() => f(chatFor(c)), 0); return u; },
      async send(c, texto) { if (!me) throw new Error('Ingresa para escribir'); const all = read(K.chat, []); all.push({ id: uid('m'), canal: c, uid: me.id, nombre: me.name, texto, ts: Date.now() }); write(K.chat, all.slice(-1000)); refresh('chat'); bc && bc.postMessage('chat'); },
      async deleteMsg(id) { write(K.chat, read(K.chat, []).filter((m) => m.id !== id)); refresh('chat'); bc && bc.postMessage('chat'); },
      async clearChat(c) { write(K.chat, read(K.chat, []).filter((m) => m.canal !== c)); refresh('chat'); bc && bc.postMessage('chat'); },
      setPresence() {},
      onPeers(f) { const u = peersS.add(f); setTimeout(() => f(me ? [{ id: me.id, name: me.name, isMe: true, canal }] : []), 0); return u; },
      async names(ids) { const m = {}; read(K.chat, []).forEach((x) => { m[x.uid] = x.nombre; }); if (me) m[me.id] = me.name; ids.forEach((i) => { m[i] = m[i] || 'Jugador'; }); return m; },
      async upload(file) { return await shrinkToDataUrl(file, 900); },
      canFetch: true,
      // Colecciones genéricas (votos, asistencia, perfiles, comentarios, galería…)
      watchCol(col, f) { const k = 'er-col-' + col; const run = () => f(Object.entries(read(k, {})).map(([id, d]) => Object.assign({ id }, d))); const u = colS(col).add(run); setTimeout(run, 0); return u; },
      async setDoc(col, id, data) { const k = 'er-col-' + col; const all = read(k, {}); all[id] = clean(data); write(k, all); colS(col).emit(); bc && bc.postMessage('col:' + col); },
      async delDoc(col, id) { const k = 'er-col-' + col; const all = read(k, {}); delete all[id]; write(k, all); colS(col).emit(); bc && bc.postMessage('col:' + col); },
      async countVisit() { write('er-visitas', (read('er-visitas', 0) || 0) + 1); visS.emit(read('er-visitas', 0)); },
      watchVisits(f) { const u = visS.add(f); setTimeout(() => f(read('er-visitas', 0)), 0); return u; }
    };
  }

  /* ---------- Página de Claude (db + room + user + assets) ---------- */
  function claudeBackend() {
    let db = null, user = null, room = null, assets = null, meV = null;
    const authS = subsList(), peersS = subsList();
    const onErr = (cb) => (e) => { console.warn('db', e); cb && cb(e); };
    const api = {
      kind: 'claude', embeds: false, canLogin: false,
      async init() {
        const use = (n) => window.claude.use(n).catch(() => null);
        [db, user] = await Promise.all([use('db'), use('user')]);
        if (user) {
          const [id, prof, admin, canW] = await Promise.all([user.id().catch(() => null), user.me().catch(() => null), user.canEdit().catch(() => false), user.can ? user.can('data.write').catch(() => null) : null]);
          meV = id ? { id, name: (prof && prof.name) || 'Tú', isAdmin: !!admin, canChat: canW !== false } : null;
          authS.emit(meV);
        }
        use('room').then((r) => {
          room = r; if (!room) return;
          room.onPeers((ch) => peersS.emit(ch.peers.filter((p) => p.kind === 'viewer').map((p) => ({ id: p.by || (p.presence && p.presence.uid) || p.peer, isMe: p.isMe, canal: p.presence && p.presence.canal, escribiendo: !!(p.presence && p.presence.escribiendo) }))), () => {});
          if (meV) room.presence({ uid: meV.id }).catch(() => {});
        });
        use('assets').then((a) => { assets = a; });
        return !!db;
      },
      me: () => meV,
      onAuth(f) { const u = authS.add(f); setTimeout(() => f(meV), 0); return u; },
      ready: () => !!db,
      watchItems(f, err) { if (!db) { f(null); return () => {}; } return db.collection('items').onSnapshot((s) => f(s.docs.map((d) => Object.assign({ id: d.id }, d.data())), s.metadata), onErr(err)); },
      watchSite(f, err) { if (!db) { f(null); return () => {}; } return db.doc('config/site').onSnapshot((s) => f(s.exists ? s.data() : {}, s.metadata), onErr(err)); },
      async saveItem(it) { const id = it.id || uid(it.tipo); await db.doc('items/' + id).set(clean(it)); return id; },
      async deleteItem(id) { await db.doc('items/' + id).delete(); },
      async saveSite(s) { await db.doc('config/site').set(clean(s)); },
      watchChat(c, f, err) { if (!db) { f([]); return () => {}; } return db.collection('chat').where('canal', '==', c).orderBy('ts', 'desc').limit(120).onSnapshot((s) => f(s.docs.map((d) => Object.assign({ id: d.id }, d.data())).reverse()), onErr(err)); },
      async send(c, texto) { if (!meV) throw new Error('No se pudo identificar tu cuenta'); await db.collection('chat').doc(uid('m')).set({ canal: c, uid: meV.id, texto, ts: Date.now() }); },
      async deleteMsg(id) { await db.doc('chat/' + id).delete(); },
      async clearChat(c) { const s = await db.collection('chat').where('canal', '==', c).limit(500).get(); for (const d of s.docs) await db.doc('chat/' + d.id).delete(); },
      setPresence(p) { if (room) room.presence(p).catch(() => {}); },
      onPeers(f) { return peersS.add(f); },
      async names(ids) { const m = {}; if (!user || !ids.length) return m; try { const ps = await user.profiles(ids); ids.forEach((i) => { m[i] = (ps[i] && ps[i].name) || 'Alguien'; }); } catch (e) {} return m; },
      async upload(file) { if (!assets) throw new Error('Tu acceso no permite subir archivos aquí. Pega un enlace https.'); const r = await assets.upload(file); return r.url; },
      canFetch: false,
      watchCol(col, f, opt) {
        if (!db) { setTimeout(() => f([]), 0); return () => {}; }
        let q = db.collection(col); const o = opt || {};
        if (o.limit) q = q.orderBy('ts', 'desc').limit(o.limit);
        return q.onSnapshot((sn) => f(sn.docs.map((d) => Object.assign({ id: d.id }, d.data()))), (e) => { console.warn(col, e); f([]); });
      },
      async setDoc(col, id, data) { await db.doc(col + '/' + id).set(clean(data)); },
      async delDoc(col, id) { await db.doc(col + '/' + id).delete(); },
      async countVisit() {
        if (!db || !meV) return;
        const ref = db.doc('visitas/' + meV.id); const sn = await ref.get();
        const n = (sn.exists && +sn.data().n) || 0; await ref.set({ n: n + 1, ts: Date.now() });
      },
      watchVisits(f) { return api.watchCol('visitas', (rows) => f(rows.reduce((a, r) => a + (+r.n || 0), 0))); }
    };
    return api;
  }

  /* Publicaciones hechas en el launcher: se leen de app_state y se muestran aquí según su comunidad. */
  const LAUNCHER = 'https://comunidad-wargames.vercel.app/';
  function textoDe(html) {
    const d = new DOMParser().parseFromString(String(html || ''), 'text/html'); const fuera = (s) => /^https:\/\//i.test(s || '') ? s : '';
    const w = (n) => { if (n.nodeType === 3) return n.nodeValue.replace(/\s+/g, ' '); if (n.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(n.tagName)) return ''; const t = [...n.childNodes].map(w).join('');
      switch (n.tagName) { case 'H1': case 'H2': case 'H3': case 'H4': return '\n\n## ' + t.trim() + '\n'; case 'P': case 'DIV': return '\n\n' + t.trim() + '\n'; case 'LI': return '\n- ' + t.trim(); case 'BR': return '\n'; case 'B': case 'STRONG': return t.trim() ? '**' + t.trim() + '**' : ''; case 'A': return fuera(n.getAttribute('href')) ? '[' + t.trim() + '](' + n.getAttribute('href') + ')' : t; default: return t; } };
    return w(d.body).replace(/\n{3,}/g, '\n\n').trim();
  }
  const img7 = (u) => (/^https:\/\//i.test(u || '') ? u : /^img\/[\w\/.-]+$/.test(u || '') ? LAUNCHER + u : '');
  async function postsDelLauncher(sb) {
    {
      const { data, error } = await sb.from('app_state').select('blog:state->c->blog').eq('id', 'global').maybeSingle(); if (error) throw error;
      const quiero = SITE === 'er' ? ['all', 'eternal'] : ['all', 'eternal', 'wargames', 'soulreapers', 'pathwatch', 'arequipa'];
      return ((data && data.blog) || []).filter((p) => p && p._id && p.title && !p.draft && !p.hidden && quiero.includes(p.com || 'all')).map((p) => ({
        id: 'lz-' + p._id, verEn: LAUNCHER + '#' + (p.com === 'eternal' ? 'eternal-noticias-' : 'wargames-novedades-') + p._id, origen: 'el launcher', tipo: 'post', estado: 'publicado', titulo: p.title, resumen: p.excerpt || '', categoria: p.tag || 'Noticias', imagen: img7(p.cover), fecha: String(p.date || '').slice(0, 10), destacado: false, marca: p.com === 'pathwatch' ? 'pathwatch' : 'wargames', deLauncher: true,
        cuerpo: textoDe(p.html) + (p.video && /^[\w-]{11}$/.test(p.video) ? '\n\n[Ver el video en YouTube](https://www.youtube.com/watch?v=' + p.video + ')' : '') }));
    }
  }

  /* Lo que se publica en las otras webs: noticias y fechas del launcher (app_state) y de la web hermana (contenido). */
  async function compartidos(sb) {
    const otro = SITE === 'er' ? 'wg' : 'er', nomOtro = otro === 'er' ? 'Eternal Reapers' : 'Comunidad Wargames';
    /* Las imágenes con ruta corta (img/…) viven en la web de origen */
    const casa = otro === 'er' ? 'https://eternalguild.netlify.app/' : 'https://cwargames.netlify.app/', imgDe = (u) => (/^(\.?\/)?img\//.test(u || '') ? casa + u.replace(/^\.?\//, '') : u || '');
    const [posts, est, web] = await Promise.all([
      postsDelLauncher(sb),
      sb.from('app_state').select('sch:state->c->schedule,ag:state->>activeGuild,ce:state->customEvents,ee:state->g->eternal->customEvents,ea:state->g->arequipa->customEvents').eq('id', 'global').maybeSingle().then((r) => { if (r.error) throw r.error; return r.data || {}; }),
      sb.from('contenido').select('*').eq('sitio', otro).eq('estado', 'publicado').in('tipo', ['post', 'evento']).then((r) => { if (r.error) throw r.error; return r.data || []; })
    ]);
    const out = posts.concat(web.map((r) => Object.assign({}, r.datos || {}, { tipo: r.tipo, estado: r.estado, id: r.id })).map((i) => Object.assign(i, { verEn: casa + '#ver-' + i.id, id: otro + '-' + i.id, imagen: imgDe(i.imagen), deLauncher: true, origen: nomOtro, destacado: false })));
    const P2 = (n) => String(n).padStart(2, '0');
    const fechas = (L, quien) => (Array.isArray(L) ? L : []).forEach((e) => { if (e && e.name && /^\d{4}-\d{2}-\d{2}$/.test(e.date || '')) out.push({ id: 'lz-' + e.id, tipo: 'evento', estado: 'publicado', titulo: e.name, resumen: quien, inicio: e.date + 'T' + (/^\d{2}:\d{2}$/.test(e.time || '') ? e.time : '21:00'), juego: 'World of Warcraft', lugar: quien, fecha: e.date, marca: 'wargames', origen: quien, deLauncher: true }); });
    fechas(est.ag === 'arequipa' ? est.ee : est.ce || est.ee, 'Eternal Reapers');
    if (SITE === 'wg') fechas(est.ag === 'arequipa' ? est.ce : est.ea, 'Comunidad Arequipa');
    /* Horario semanal del launcher: hora del servidor, 5 horas por delante de Perú; el día ya es el de Perú */
    const sch = (Array.isArray(est.sch) ? est.sch : []).filter((s) => s && s.raid && Array.isArray(s.runs));
    const aPeru = (h) => { const m = /^(\d{1,2}):(\d{2})$/.exec(h); if (!m) return null; const t = (+m[1] * 60 + +m[2] - 300 + 1440) % 1440; return P2(Math.floor(t / 60)) + ':' + P2(t % 60); };
    if (SITE === 'er' && sch.length) out.push({ id: 'lz-horario', tipo: 'horario', estado: 'publicado', deLauncher: true, texto: sch.flatMap((s) => s.runs.map(aPeru).filter(Boolean).sort().map((h) => [s.day, h, s.raid].map((x) => String(x || '').replace(/[|\n]/g, ' ')).join(' | '))).join('\n') });
    if (SITE === 'wg') {
      const R = []; for (let k = 0; k < 8; k++) { const d = new Date(Date.now() - 5 * 3600e3 + k * 864e5), dia = d.toISOString().slice(0, 10); sch.filter((s) => +s.d === d.getUTCDay()).forEach((s) => s.runs.map(aPeru).filter(Boolean).forEach((h) => { if (Date.parse(dia + 'T' + h + ':00-05:00') > Date.now()) R.push({ id: 'raid-' + dia + '-' + h.replace(':', ''), tipo: 'evento', estado: 'publicado', titulo: s.raid, resumen: 'Banda de Eternal Reapers', inicio: dia + 'T' + h, juego: 'World of Warcraft', lugar: 'Eternal Reapers', enlace: 'https://eternalguild.netlify.app/#bandas', fecha: dia, marca: 'wargames', origen: 'Eternal Reapers', deLauncher: true }); })); }
      out.push(...R.sort((a, b) => a.inicio.localeCompare(b.inicio)).slice(0, 4));
    }
    return out;
  }

  /* ---------- Supabase (tu web publicada) ---------- */
  function supabaseBackend() {
    let sb = null, meV = null, presenceCh = null, presenceState = {};
    const authS = subsList(), peersS = subsList();
    const loadScript = (src) => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
    const row2item = (r) => Object.assign({}, r.datos || {}, { id: r.id, tipo: r.tipo, estado: r.estado });
    async function loadMe(session) {
      if (!session) { meV = null; authS.emit(null); return; }
      const { data } = await sb.from('perfiles').select('nombre, rol').eq('id', session.user.id).maybeSingle();
      meV = { id: session.user.id, name: (data && data.nombre) || ((session.user.user_metadata || {}).full_name) || ((session.user.user_metadata || {}).name) || String(session.user.email || 'Jugador').split('@')[0], isAdmin: !!data && data.rol === 'admin', canChat: true };
      authS.emit(meV); joinPresence();
    }
    function joinPresence() {
      if (presenceCh || !sb) return;
      presenceCh = sb.channel('taberna-presencia', { config: { presence: { key: meV ? meV.id : uid('anon') } } });
      presenceCh.on('presence', { event: 'sync' }, () => {
        presenceState = presenceCh.presenceState();
        const list = Object.entries(presenceState).map(([k, v]) => { const p = v[0] || {}; return { id: k, name: p.nombre, isMe: meV && k === meV.id, canal: p.canal, escribiendo: !!p.escribiendo }; });
        peersS.emit(list);
      }).subscribe((st) => { if (st === 'SUBSCRIBED' && meV) presenceCh.track({ nombre: meV.name, canal: 'general' }); });
    }
    return {
      kind: 'supabase', embeds: true, canLogin: true,
      async init() {
        await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js');
        sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
        const { data } = await sb.auth.getSession();
        await loadMe(data.session);
        sb.auth.onAuthStateChange((_e, s) => { setTimeout(() => loadMe(s), 0); });
        return true;
      },
      me: () => meV,
      onAuth(f) { const u = authS.add(f); setTimeout(() => f(meV), 0); return u; },
      async signIn(email, pass) { const { error } = await sb.auth.signInWithPassword({ email, password: pass }); if (error) throw error; },
      async signUp(email, pass, name) { const { data, error } = await sb.auth.signUp({ email, password: pass, options: { data: { nombre: name } } }); if (error) throw error; return data.session ? 'ok' : 'confirmar'; },
      async signOut() { await sb.auth.signOut(); },
      canDiscord: true,
      async signInDiscord() { const back = location.origin + location.pathname; const { error } = await sb.auth.signInWithOAuth({ provider: 'discord', options: { redirectTo: back, scopes: 'identify email' } }); if (error) throw error; },
      watchItems(f, err) {
        let fuera = [], otra = 0, fallos = 0;
        const load = async () => { const { data, error } = await sb.from('contenido').select('*').eq('sitio', SITE); if (error) { err && err(error); return; } const propios = data.map(row2item); f(propios.concat(fuera)); try { fuera = await compartidos(sb); fallos = 0; f(propios.concat(fuera)); } catch (e) { /* se conserva lo último que se leyó y se reintenta enseguida */ clearTimeout(otra); if (fallos++ < 8) otra = setTimeout(load, 3000 * fallos); } };
        load(); const reloj = setInterval(() => { if (!document.hidden) load(); }, 120000);
        const ch = sb.channel('contenido-cambios').on('postgres_changes', { event: '*', schema: 'public', table: 'contenido' }, load).subscribe();
        const off = authS.add(load);
        return () => { clearInterval(reloj); clearTimeout(otra); sb.removeChannel(ch); off(); };
      },
      watchSite(f) {
        const load = async () => { const { data } = await sb.from('ajustes').select('datos').eq('sitio', SITE).eq('clave', 'sitio').maybeSingle(); f((data && data.datos) || {}); };
        load();
        const ch = sb.channel('ajustes-cambios').on('postgres_changes', { event: '*', schema: 'public', table: 'ajustes' }, load).subscribe();
        return () => sb.removeChannel(ch);
      },
      async saveItem(it) { const id = it.id || uid(it.tipo); const d = clean(it); const { tipo, estado } = d; delete d.tipo; delete d.estado; const { error } = await sb.from('contenido').upsert({ sitio: SITE, id, tipo, estado: estado || 'borrador', datos: d, actualizado: new Date().toISOString() }, { onConflict: 'sitio,id' }); if (error) throw error; return id; },
      async deleteItem(id) { const { error } = await sb.from('contenido').delete().eq('sitio', SITE).eq('id', id); if (error) throw error; },
      async saveSite(s) { const { error } = await sb.from('ajustes').upsert({ sitio: SITE, clave: 'sitio', datos: clean(s) }, { onConflict: 'sitio,clave' }); if (error) throw error; },
      watchChat(c, f) {
        let list = [];
        const map = (r) => ({ id: r.id, canal: r.canal, uid: r.user_id, nombre: r.nombre, texto: r.texto, ts: new Date(r.creado).getTime() });
        sb.from('mensajes').select('*').eq('canal', c).order('creado', { ascending: false }).limit(120).then(({ data }) => { list = (data || []).map(map).reverse(); f(list); });
        const ch = sb.channel('mensajes-' + c)
          .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mensajes', filter: 'canal=eq.' + c }, (p) => { list = list.concat(map(p.new)).slice(-150); f(list); })
          .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'mensajes' }, (p) => { list = list.filter((m) => m.id !== p.old.id); f(list); })
          .subscribe();
        return () => sb.removeChannel(ch);
      },
      async send(c, texto) { if (!meV) throw new Error('Ingresa para escribir'); const { error } = await sb.from('mensajes').insert({ canal: c, texto, nombre: meV.name, user_id: meV.id }); if (error) throw error; },
      async deleteMsg(id) { const { error } = await sb.from('mensajes').delete().eq('id', id); if (error) throw error; },
      async clearChat(c) { const { error } = await sb.from('mensajes').delete().eq('canal', c); if (error) throw error; },
      setPresence(p) { if (presenceCh && meV) presenceCh.track(Object.assign({ nombre: meV.name }, p)); },
      onPeers(f) { if (!presenceCh) joinPresence(); return peersS.add(f); },
      async listUsers() { const { data, error } = await sb.from('perfiles').select('id, nombre, rol, creado').order('creado', { ascending: true }); if (error) throw error; return data || []; },
      async setRole(id, rol) { const { error } = await sb.from('perfiles').update({ rol }).eq('id', id); if (error) throw error; },
      async names(ids) { const m = {}; if (!ids.length) return m; const { data } = await sb.from('perfiles').select('id, nombre').in('id', ids); (data || []).forEach((r) => { m[r.id] = r.nombre; }); return m; },
      canFetch: true,
      watchCol(col, f, opt) {
        const o = opt || {};
        const load = async () => { let q = sb.from('registros').select('id, owner, datos, creado').eq('sitio', SITE).eq('col', col).order('creado', { ascending: false }).limit(o.limit || 1000); const { data } = await q; f((data || []).map((r) => Object.assign({}, r.datos, { id: r.id, _owner: r.owner }))); };
        load();
        const ch = sb.channel('reg-' + col + '-' + Math.random().toString(36).slice(2, 7)).on('postgres_changes', { event: '*', schema: 'public', table: 'registros', filter: 'col=eq.' + col }, load).subscribe();
        const off = authS.add(load);
        return () => { sb.removeChannel(ch); off(); };
      },
      async setDoc(col, id, data) { const { error } = await sb.from('registros').upsert({ sitio: SITE, col, id, datos: clean(data) }, { onConflict: 'sitio,col,id' }); if (error) throw error; },
      async delDoc(col, id) { const { error } = await sb.from('registros').delete().eq('sitio', SITE).eq('col', col).eq('id', id); if (error) throw error; },
      async countVisit() { await sb.rpc('registrar_visita', { p_clave: VIS }); },
      watchVisits(f) {
        const load = async () => { const { data } = await sb.from('contador').select('valor').eq('clave', VIS).maybeSingle(); f((data && +data.valor) || 0); };
        load(); const t = setInterval(load, 60000); return () => clearInterval(t);
      },
      async upload(file, folder) { const path = (folder ? folder + '/' : '') + Date.now() + '-' + file.name.replace(/[^a-zA-Z0-9._-]/g, '_'); const { error } = await sb.storage.from('media').upload(path, file, { upsert: false }); if (error) throw error; return sb.storage.from('media').getPublicUrl(path).data.publicUrl; }
    };
  }

  /* Reduce una imagen y la devuelve como data URL (solo para el modo demo). */
  function shrinkToDataUrl(file, max) {
    return new Promise((ok, ko) => {
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.82)); };
      img.onerror = ko; img.src = url;
    });
  }

  const inClaude = !!(window.claude && typeof window.claude.use === 'function');
  window.WG_BACKEND = inClaude ? claudeBackend() : (CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY ? supabaseBackend() : localBackend());
})();
