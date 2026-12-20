/* Ajusta links locais para funcionar tanto em domínio raiz quanto em
   GitHub Pages publicado em /nome-do-repositorio/. */
(() => {
  const known = new Set(['calculadora-original','calculadoras','legislacao','central-grt','ferramentas','assets','legislacao-original']);
  const first = location.pathname.split('/').filter(Boolean)[0] || '';
  const prefix = first && !known.has(first) ? `/${first}` : '';
  if (!prefix) return;
  document.querySelectorAll('a[href^="/"]').forEach(a => a.href = prefix + a.getAttribute('href'));
  document.querySelectorAll('link[href^="/"]').forEach(el => el.href = prefix + el.getAttribute('href'));
  document.querySelectorAll('script[src^="/"]').forEach(el => el.src = prefix + el.getAttribute('src'));
})();
