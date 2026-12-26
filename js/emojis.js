/* Iconos para los mensajes: escribe :nombre: (por ejemplo :tank:) y sale el icono. Un botón junto al campo abre el selector.
   Para añadir uno: guarda img/emojis/nombre.webp y agrega su nombre a la lista. */
(function () {
  const L = ["arena", "agonia", "blizz", "brujo", "calaca", "cazador", "chaman", "colmillo", "consuelo", "dbm", "dk", "dps", "draco", "druida", "escamacaster", "escamaheal", "escamamelee", "escamatank", "festin", "filacteria", "fragagonia", "fragvalanyr", "frascoira", "frascomojo", "frascosangre", "frascovermis", "grid2", "guerrero", "guild", "heal", "arequipa", "icc", "icc2", "collar_bronce", "cofre_aniversario", "aniversario", "globos_azul", "globos_rojo", "invencible", "lfm", "lk", "loot", "mago", "moneda", "objeto", "oro", "paladin", "picaro", "pocionindestructible", "pocionmagia", "pocionvelo", "reino", "reloj1", "sacerdote", "santihero", "saronita", "scroll", "sr", "tank", "tanketoc", "tarro", "testa", "toc", "puesto_comercial", "piedra_hogar", "ulduar", "ulduar2", "valanyr", "varian", "varian2", "wa", "tienda", "ficha_wow2", "ficha_wow"];
  const BASE = 'img/emojis/', S = new Set(L), RE = /:([a-z0-9_]{2,32}):/g;
  const NO = 'script,style,textarea,input,select,code,pre,[contenteditable="true"],.emo-panel';
  function icono(n) { const i = new Image(); i.src = BASE + n + '.webp'; i.alt = ':' + n + ':'; i.title = i.alt; i.className = 'emo'; return i; }
  function texto(t) {
    const s = t.nodeValue; if (!s || s.indexOf(':') < 0) return; RE.lastIndex = 0; let m, k = 0, f = null;
    while ((m = RE.exec(s))) { if (!S.has(m[1])) { RE.lastIndex--; continue; } f = f || document.createDocumentFragment(); f.append(s.slice(k, m.index), icono(m[1])); k = RE.lastIndex; }
    if (!f || !t.parentElement || t.parentElement.closest(NO)) return; f.append(s.slice(k)); t.replaceWith(f);
  }
  function pintar(n) {
    if (n.nodeType === 3) return texto(n); if (n.nodeType !== 1 || n.closest(NO) || n.textContent.indexOf(':') < 0) return;
    const w = document.createTreeWalker(n, 4), T = []; while (w.nextNode()) T.push(w.currentNode); T.forEach(texto);
  }
  new MutationObserver((ms) => ms.forEach((m) => m.type === 'characterData' ? texto(m.target) : m.addedNodes.forEach(pintar))).observe(document.body, { childList: true, subtree: true, characterData: true });
  pintar(document.body);

  /* Selector */
  const css = document.createElement('style');
  css.textContent = '.emo{display:inline-block!important;width:1.45em!important;height:1.45em!important;min-width:0!important;margin:0 .1em!important;vertical-align:-.32em;border-radius:4px;object-fit:cover}.emo-b{position:absolute;z-index:99998;width:30px;height:30px;padding:3px;border:1px solid rgba(255,255,255,.22);border-radius:7px;background:#161a22;cursor:pointer}.emo-b img{width:100%;height:100%;border-radius:4px;display:block}.emo-panel{position:absolute;z-index:99999;width:308px;max-width:calc(100vw - 16px);padding:10px;border:1px solid rgba(255,255,255,.18);border-radius:10px;background:#12161d;box-shadow:0 14px 40px rgba(0,0,0,.6)}.emo-panel input{width:100%;box-sizing:border-box;padding:8px 10px;margin-bottom:8px;border-radius:7px;border:1px solid rgba(255,255,255,.18);background:#0b0e13;color:#fff;font:inherit;font-size:14px}.emo-g{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;max-height:210px;overflow:hidden auto}.emo-g button{padding:3px;border:1px solid transparent;border-radius:6px;background:none;cursor:pointer;line-height:0}.emo-g button:hover,.emo-g button:focus-visible{border-color:#e8c15a;background:rgba(255,255,255,.08)}.emo-g img{width:32px;height:32px;border-radius:4px}';
  document.head.append(css);
  const CAMPOS = '#chIn,#chatIn,#cmtT,#mComIn,#edA,textarea:not(.mono):not(.code)';
  let campo = null, rango = null, btn = null, panel = null;
  const quitar = () => { if (btn) btn.remove(); if (panel) panel.remove(); btn = panel = null; };
  function colocar(el, der) { const r = campo.getBoundingClientRect(); const w = el.offsetWidth; el.style.left = Math.max(8, Math.min(r.right - w - der, innerWidth - w - 8)) + scrollX + 'px'; return r; }
  function poner(n) {
    const t = ':' + n + ': '; campo.focus();
    if (campo.isContentEditable) { if (rango) { const s = getSelection(); s.removeAllRanges(); s.addRange(rango); } document.execCommand('insertText', false, t); rango = getSelection().rangeCount ? getSelection().getRangeAt(0).cloneRange() : null; return; }
    const a = campo.selectionStart, max = campo.maxLength; if (max > 0 && campo.value.length + t.length > max) return;
    campo.setRangeText(t, a, campo.selectionEnd, 'end'); campo.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function abrir() {
    if (panel) { panel.remove(); panel = null; return; }
    panel = document.createElement('div'); panel.className = 'emo-panel'; panel.innerHTML = '<input type="search" placeholder="Buscar icono" aria-label="Buscar icono"><div class="emo-g"></div>';
    const g = panel.lastChild, q = panel.firstChild;
    const ver = () => { g.textContent = ''; L.filter((n) => n.includes(q.value.trim().toLowerCase())).forEach((n) => { const b = document.createElement('button'); b.type = 'button'; b.title = ':' + n + ':'; b.setAttribute('aria-label', n); const i = icono(n); i.className = ''; b.append(i); b.onclick = () => poner(n); g.append(b); }); };
    q.oninput = ver; ver(); document.body.append(panel);
    const r = colocar(panel, 0), h = panel.offsetHeight; panel.style.top = (r.top > h + 8 ? r.top - h - 6 : r.bottom + 6) + scrollY + 'px';
  }
  document.addEventListener('focusin', (e) => {
    const c = e.target.closest && e.target.closest(CAMPOS); if (!c) { if (!e.target.closest('.emo-panel,.emo-b')) quitar(); return; }
    if (c === campo && btn) return; quitar(); campo = c;
    btn = document.createElement('button'); btn.type = 'button'; btn.className = 'emo-b'; btn.title = 'Iconos'; btn.setAttribute('aria-label', 'Abrir iconos'); btn.append(icono('moneda')); btn.firstChild.className = '';
    btn.onmousedown = (x) => { x.preventDefault(); const s = getSelection(); if (campo.isContentEditable && s.rangeCount) rango = s.getRangeAt(0).cloneRange(); }; btn.onclick = abrir;
    document.body.append(btn); const r = colocar(btn, 5); btn.style.top = r.top + 5 + scrollY + 'px';
  });
  document.addEventListener('mousedown', (e) => { if (btn && !e.target.closest('.emo-panel,.emo-b') && !(campo && campo.contains(e.target))) quitar(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel) { e.stopPropagation(); panel.remove(); panel = null; } }, true);
  addEventListener('scroll', (e) => { if (panel && e.target.nodeType === 1 && panel.contains(e.target)) return; quitar(); }, true); addEventListener('resize', quitar);
})();
