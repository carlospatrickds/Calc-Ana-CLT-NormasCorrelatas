/* Ajusta caminhos locais para funcionar em domínio raiz e no GitHub Pages
   de projeto (/nome-do-repositorio/). A operação é idempotente: nunca duplica
   o prefixo quando o index.html já o aplicou ao CSS. */
(() => {
  const known = new Set([
    'calculadora-original',
    'calculadoras',
    'legislacao',
    'central-grt',
    'ferramentas',
    'assets',
    'legislacao-original'
  ]);

  const first = location.pathname.split('/').filter(Boolean)[0] || '';
  const prefix = first && !known.has(first) ? `/${first}` : '';
  if (!prefix) return;

  function adjustPath(value) {
    if (!value || !value.startsWith('/')) return value;
    // O caminho já contém o prefixo do repositório: não o acrescente de novo.
    if (value === prefix || value.startsWith(prefix + '/')) return value;
    return prefix + value;
  }

  document.querySelectorAll('a[href^="/"]').forEach(el => {
    el.setAttribute('href', adjustPath(el.getAttribute('href')));
  });
  document.querySelectorAll('link[href^="/"]').forEach(el => {
    el.setAttribute('href', adjustPath(el.getAttribute('href')));
  });
  document.querySelectorAll('script[src^="/"]').forEach(el => {
    el.setAttribute('src', adjustPath(el.getAttribute('src')));
  });
})();
