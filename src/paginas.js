// Só no modo proposta: troca de página sem navegar, para funcionar dentro da moldura onde o link é alojado.
{
  window.__pag ??= /(?:en\/)?(?:painel|privacidade|privacy|index)\.html$/.exec(location.pathname)?.[0] || (/\/en\//.test(location.pathname) ? 'en/index.html' : 'index.html');
  const real = window.__pagReal ??= new URL(window.__pag.startsWith('en/') ? '../' : './', location.href).href;
  const hist = (f, pag, url) => { try { history[f]({ pag }, '', url); } catch {} };
  const abre = async (destino, novo) => {
    const r = await fetch(real + destino); if (!r.ok) throw 0;
    const html = (await r.text()).replace(/(href|src|srcset)="(?:\.\.\/)?(css|js|img)\//g, `$1="${real}$2/`).replace(/"base":"[^"]*"/, `"base":"${real}"`);
    if (novo) hist('pushState', destino, location.pathname + location.search);
    window.__pag = destino; document.open(); document.write(html); document.close();
    const alvo = !novo && location.hash.length > 1 && document.getElementById(location.hash.slice(1)); alvo ? alvo.scrollIntoView() : scrollTo(0, 0);
  };
  const est = history.state?.pag;
  if (!est) hist('replaceState', window.__pag); else if (est !== window.__pag) abre(est).catch(() => {});
  addEventListener('popstate', e => { const p = e.state?.pag; if (!p) hist('replaceState', window.__pag); else if (p !== window.__pag) abre(p).catch(() => {}); });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'), h = a?.getAttribute('href');
    if (!h || /^([a-z]+:|#|\/\/)/i.test(h) || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    abre(new URL(h, 'http://x/' + window.__pag).pathname.slice(1), true).catch(() => { location.href = a.href; });
  });
}
