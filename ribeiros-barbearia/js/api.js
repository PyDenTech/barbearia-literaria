/* Um só ponto de contacto: no site oficial fala com o servidor, na proposta corre as mesmas regras neste aparelho. */
{
const Z = document.documentElement.dataset.casa ? '-' + document.documentElement.dataset.casa : ''; /* cada proposta guarda o seu */
const demo = document.documentElement.dataset.modo === 'demo';
const erro = (codigo, campo) => Object.assign(new Error(codigo), { codigo, campo });
const rede = async (cam, p) => {
  let r; try { r = await fetch('/api/' + cam, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(p || {}), credentials: 'same-origin' }); } catch { throw erro('rede'); }
  const o = await r.json().catch(() => ({ erro: 'interno' })); if (!r.ok) { if (r.status === 401 && o.erro === 'entrar') dispatchEvent(new Event('loja-sair')); throw erro(o.erro || 'interno', o.campo); } return o;
};
let local;
const loja = () => {
  if (local) return local; const N = globalThis.Nucleo, K = 'barbearia-demo-1' + Z; let mem = window.__demo;
  const ler = () => { try { const x = JSON.parse(localStorage.getItem(K)); if (x) return x; } catch {} return window.__demo || null; };
  const gravar = e => { window.__demo = e; try { localStorage.setItem(K, JSON.stringify(e)); } catch {} };
  const cfg0 = () => structuredClone(JSON.parse(document.getElementById('cfg-loja').textContent));
  const nova = antigo => { const e = globalThis.semente(cfg0(), N); if (antigo) { for (const x of Object.values(antigo.marcs)) if (!x.exemplo) { e.marcs[x.id] = x; const c = antigo.clientes[x.cliente]; if (c) e.clientes[c.id] = c; for (const [k, y] of Object.entries(e.marcs)) if (y.exemplo && y.dia === x.dia && y.barbeiro === x.barbeiro && y.min < x.min + x.dur && x.min < y.min + y.dur) delete e.marcs[k]; } for (const [i, x] of Object.entries(antigo.movs || {})) if (!x.exemplo) e.movs[i] = x; for (const [i, x] of Object.entries(antigo.produtos || {})) if (!i.startsWith('exp')) e.produtos[i] = x; } return e; }; /* o que a loja experimentou fica; os exemplos renovam-se todos os dias */
  let e = ler(); if (!e || e.dia !== N.lisboa().dia || !e.produtos) { e = nova(e); gravar(e); }
  const repo = N.repoMemoria({ ler, gravar }); local = N.criarAgenda({ repo }); local.repo = repo; local.limpa = () => repo.repoe(nova(null));
  addEventListener('storage', ev => { if (ev.key === K) { repo.recarrega(); dispatchEvent(new Event('loja-mudou')); } });
  return local;
};
const chama = zona => async (op, p) => { if (!demo) return rede(`${zona}/${op}`, p); const l = loja(); l.repo.recarrega(); return structuredClone(l[zona][op](p || {})); };
globalThis.API = { demo, publico: chama('publico'), painel: chama('painel'), entrar: codigo => rede('entrar', { codigo }), sair: () => rede('sair'), quem: () => rede('quem'), codigo: (atual, novo, papel) => rede('codigo', { atual, novo, papel }), focoDemo: t => { const x = loja().repo.porToken(t); return x && { id: x.id, dia: x.dia }; }, recomecar: () => loja().limpa(), limpa: () => { try { localStorage.removeItem('barbearia-demo-1' + Z); } catch {} delete window.__demo; local = null; } };
}
