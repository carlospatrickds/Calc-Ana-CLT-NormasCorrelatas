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

    // Não acrescenta novamente o prefixo já existente.
    if (value === prefix || value.startsWith(prefix + '/')) {
      return value;
    }

    return prefix + value;
  }

  document.querySelectorAll('a[href^="/"]').forEach(a => {
    a.href = adjustPath(a.getAttribute('href'));
  });

  document.querySelectorAll('link[href^="/"]').forEach(el => {
    el.href = adjustPath(el.getAttribute('href'));
  });

  document.querySelectorAll('script[src^="/"]').forEach(el => {
    el.src = adjustPath(el.getAttribute('src'));
  });
})();
