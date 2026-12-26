/* Herramientas dentro de la web de Eternal Reapers: mismo encabezado y menú que la web. */
(function () {
  document.body.classList.add('er-tema');
  document.title = 'Herramientas · Eternal Reapers';
  const top = document.querySelector('.topbar');
  if (!top) return;
  const brand = document.createElement('a');
  brand.className = 'er-brand'; brand.href = '../index.html#inicio';
  brand.innerHTML = '<img src="img/escudo.png" alt=""><span><b>ETERNAL REAPERS</b><small>Herramientas de la hermandad</small></span>';
  const nav = document.createElement('nav');
  nav.className = 'er-nav'; nav.setAttribute('aria-label', 'Secciones de la web');
  nav.innerHTML = [['bandas', 'Bandas'], ['liderazgo', 'Liderazgo'], ['roster', 'Roster'], ['reclutamiento', 'Reclutamiento'], ['noticias', 'Noticias'], ['codigo', 'Código']]
    .map(([h, t]) => `<a href="../index.html#${h}">${t}</a>`).join('') + '<a class="on" href="index.html">Herramientas</a>';
  top.insertBefore(nav, top.firstChild);
  top.insertBefore(brand, top.firstChild);
  const fix = () => { const c = document.querySelector('#sideHead .crest'); if (c && !c.querySelector('img')) c.innerHTML = '<img src="img/escudo.png" alt="">'; };
  new MutationObserver(fix).observe(document.getElementById('sideHead'), { childList: true, subtree: true });
  fix();
})();
