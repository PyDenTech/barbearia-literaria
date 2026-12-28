{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const C = JSON.parse($('#cfg').textContent), t = C.t, B = document.body;
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const guarda = { ler: k => { try { const v = localStorage.getItem(k); if (v) return JSON.parse(v); } catch {} return window.__guarda?.[k] ?? null; }, por: (k, v) => { (window.__guarda ??= {})[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const { m, hh, mais, sem, lisboa: relogio } = globalThis.Nucleo, P = API.publico;
const h = (t, p, ...f) => { const [tag, ...cl] = t.split('.'), e = document.createElement(tag); if (cl.length) e.className = cl.join(' '); for (const [k, v] of Object.entries(p || {})) { if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (['value', 'checked', 'disabled'].includes(k)) e[k] = v; else e.setAttribute(k, v === true ? '' : v); } e.append(...f.flat(9).filter(x => x !== null && x !== undefined && x !== false)); return e; };
const eur = c => new Intl.NumberFormat(C.L === 'pt' ? document.documentElement.lang : 'en-IE', { style: 'currency', currency: C.pais === 'BR' ? 'BRL' : 'EUR', minimumFractionDigits: c % 100 ? 2 : 0 }).format(c / 100);

/* ---------- Relógio de Lisboa ---------- */
let INFO = null; const lisboa = () => { const r = relogio(); return { iso: r.dia, min: r.min }; }, horas = iso => iso in INFO.excecoes ? INFO.excecoes[iso] : INFO.horario[sem(iso)];
const fmt = (iso, o) => new Intl.DateTimeFormat(document.documentElement.lang, { timeZone: 'UTC', ...o }).format(new Date(iso + 'T12:00:00Z'));
let agora = lisboa(); const linhaH = h => globalThis.Nucleo.turnos(h).map(([a, f]) => `${hh(a)} – ${hh(f)}`).join('\n');
const poeEstado = () => {
  if (!INFO) return; const h = horas(agora.iso), e = $('#estado'); e.classList.remove('sim'); $('.visitar tr.hoje')?.classList.remove('hoje');
  const T = globalThis.Nucleo.turnos(h), ja = T.find(([a, f]) => agora.min >= a && agora.min < f);
  if (ja) { e.textContent = t.aberto.replace('{h}', hh(ja[1])); e.classList.add('sim'); }
  else for (let i = 0; i < 14; i++) { const d = mais(agora.iso, i), x = globalThis.Nucleo.turnos(horas(d)).find(([a]) => i || agora.min < a); if (x) { e.textContent = t.abre.replace('{d}', i === 0 ? t.hojeAs : i === 1 ? t.amanhaAs : (C.L === 'pt' ? '' : 'on ') + fmt(d, { weekday: 'long' })).replace('{h}', hh(x[0])); break; } }
  $(`.visitar tr[data-d="${sem(agora.iso)}"]`)?.classList.add('hoje');
  const ex = Object.keys(INFO.excecoes).sort().filter(d => d >= agora.iso && d <= mais(agora.iso, 45));
  const b = $('#excecoes'); b.hidden = !ex.length; $('tbody', b).replaceChildren(...ex.map(d => { const r = document.createElement('tr'), a = document.createElement('th'), c = document.createElement('td'); a.scope = 'row'; a.textContent = fmt(d, { day: 'numeric', month: 'long' }); c.textContent = INFO.excecoes[d] ? linhaH(INFO.excecoes[d]) : t.enc; r.append(a, c); return r; }));
  for (let d = 0; d < 7; d++) { const c = $(`.visitar tr[data-d="${d}"] td`); if (c) c.textContent = INFO.horario[d] ? linhaH(INFO.horario[d]) : t.enc; }
};

/* ---------- Topo, menu e barra ---------- */
const topo = $('.topo'), bm = $('.men');
$$('#menu li').forEach((l, i) => l.style.setProperty('--i', Math.min(i, 6)));
const menu = on => { document.documentElement.classList.toggle('aberto', on); bm.setAttribute('aria-expanded', on); bm.setAttribute('aria-label', on ? bm.dataset.f : t.menu || 'Menu'); if (on) topo.classList.add('cheio'); else marcaTopo(); $$('main,.rodape,#barra').forEach(x => x.inert = on); };
bm.onclick = () => menu(bm.getAttribute('aria-expanded') !== 'true');
$('#menu').addEventListener('click', e => e.target.closest('a') && menu(false));
addEventListener('keydown', e => { if (e.key === 'Escape' && bm.getAttribute('aria-expanded') === 'true') { menu(false); bm.focus(); } });
let noHeroi = true, naFicha = false; const barra = $('#barra');
const marcaTopo = () => { topo.classList.toggle('cheio', scrollY > 8 || bm.getAttribute('aria-expanded') === 'true'); barra.classList.toggle('on', !noHeroi && !naFicha); };
addEventListener('scroll', marcaTopo, { passive: true });
matchMedia('(min-width:901px)').addEventListener('change', e => e.matches && topo.isConnected && menu(false));
new IntersectionObserver(([e]) => { noHeroi = e.isIntersecting; marcaTopo(); }, { root: document, rootMargin: '-120px 0px 0px' }).observe($('.heroi'));
new IntersectionObserver(([e]) => { naFicha = e.isIntersecting; marcaTopo(); }).observe($('#marcar'));
const ligs = Object.fromEntries($$('#menu a').map(a => [a.hash.slice(1), a]));
const osec = new IntersectionObserver(es => es.forEach(e => ligs[e.target.id]?.[e.isIntersecting ? 'setAttribute' : 'removeAttribute']('aria-current', 'true')), { root: document, rootMargin: '-45% 0px -50%' });
$$('main section[id]').forEach(s => osec.observe(s));
if (!calmo) { const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); o.unobserve(e.target); } }), { root: document, rootMargin: '99999px 0px -8%' }); $$('.cab,.indice li,.proposta li').forEach(x => { if (x.getBoundingClientRect().top > innerHeight) { x.classList.add('rev'); o.observe(x); } }); }

/* ---------- Frase que acende palavra a palavra ---------- */
if ($('#frase')) { const w = $$('#frase span'); if (calmo) w.forEach(x => x.classList.add('on')); else { let p = false; const f = () => { p = false; const l = innerHeight * .74; w.forEach(x => { const r = x.getBoundingClientRect(); if (r.top + r.left / innerWidth * 60 < l) x.classList.add('on'); }); }; const q = () => { if (!p) { p = true; requestAnimationFrame(f); } }; new IntersectionObserver(([e]) => e.isIntersecting ? (addEventListener('scroll', q, { passive: true }), q()) : removeEventListener('scroll', q), { root: document, rootMargin: '20% 0px' }).observe($('#frase')); } }

/* ---------- Prateleira: cada frasco é um serviço ---------- */
const mq = matchMedia('(max-aspect-ratio:1/1)'), cena = $('#cena'), NF = 14, CO = 7;
let vols = {}, ativo = null, lay, tocou = false;
const lead = $('#lead'), cta = $('#cta'), outras = $('#outras'), base0 = [lead.textContent];
const mostra = id => {
  if (id === ativo) return; if (ativo && vols[ativo]) vols[ativo].alvo = 0; ativo = id;
  if (id) { tocou = true; if (vols[id]) vols[id].alvo = NF; } if (cena) anima();
  const s = C.serv[id]; lead.textContent = id ? s.d : base0[0]; poeCta();
};
let rodando = false;
const anima = () => { if (rodando) return; rodando = true; const passo = () => { let vivo = false; for (const v of Object.values(vols)) { const d = v.alvo - v.f; if (Math.abs(d) > .05) { v.f += calmo ? d : Math.sign(d) * Math.min(Math.abs(d), Math.max(.35, Math.abs(d) * .17)); vivo = true; } else v.f = v.alvo; desenha(v); } vivo ? requestAnimationFrame(passo) : rodando = false; }; requestAnimationFrame(passo); };
const desenha = v => { const n = Math.round(v.f); if (n === v.n || !v.img?.complete || !v.img.naturalWidth) return; v.n = n; if (!n) { v.cv.style.opacity = 0; return; } const w = v.img.naturalWidth / CO, h = v.img.naturalHeight / 2, i = n - 1; if (v.cv.width !== w) { v.cv.width = w; v.cv.height = h; } v.cx.clearRect(0, 0, w, h); v.cx.drawImage(v.img, (i % CO) * w, (i / CO | 0) * h, w, h, 0, 0, w, h); v.cv.style.opacity = 1; };
const carrega = v => { if (!v.img && C.crops[lay][v.id]) { v.img = new Image(); v.img.onload = () => { v.n = -1; anima(); desenha(v); }; v.img.src = `${C.base}img/frasco-${lay}-${v.id}.webp`; } };
const monta = () => {
  lay = mq.matches ? 'm' : 'd'; const M = C.meta[lay], box = $('#frascos-3d'); box.replaceChildren(); vols = {}; ativo = null; if (!M.serv) return;
  for (const [id, r] of Object.entries(M.serv)) {
    const cv = document.createElement('canvas'), k = C.crops[lay][id], b = document.createElement('button'), pc = v => v * 100 + '%';
    cv.className = 'pux'; cv.setAttribute('aria-hidden', 'true'); if (k) Object.assign(cv.style, { left: pc(k[0] / M.w), top: pc(k[1] / M.h), width: pc(k[2] / M.w), height: pc(k[3] / M.h) });
    b.type = 'button'; b.className = 'vol'; b.setAttribute('aria-label', b.dataset.n = $(`[data-servico="${id}"] .n`)?.textContent || id); Object.assign(b.style, { left: pc(r[0]), top: pc(r[1]), width: pc(r[2] - r[0]), height: pc(r[3] - r[1]) });
    const v = vols[id] = { id, cv, cx: cv.getContext('2d'), f: 0, alvo: 0, n: 0 };
    b.addEventListener('pointerenter', e => { carrega(v); if (e.pointerType === 'mouse') mostra(id); });
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) { carrega(v); mostra(id); } });
    b.addEventListener('click', e => { carrega(v); if (ativo === id && (e.pointerType === 'mouse' || e.detail === 0)) cta.click(); else mostra(id); });
    box.append(cv, b);
  }
};
/* sem prateleira (a casa tem desenho próprio) nada disto corre */
if ($('#frascos-3d')) {
const troca = () => cena.isConnected ? monta() : mq.removeEventListener('change', troca);
monta(); mq.addEventListener('change', troca);
$('#frascos-3d').addEventListener('keydown', e => { const l = $$('.vol'); if (e.key === 'Tab' && e.target === (e.shiftKey ? l[0] : l.at(-1))) mostra(null); });
let sai; const heroi = $('.heroi');
heroi.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; clearTimeout(sai); if (!e.target.closest('.vol,.acoes')) sai = setTimeout(() => mostra(null), 450); });
heroi.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { clearTimeout(sai); sai = setTimeout(() => mostra(null), 450); } });
heroi.addEventListener('click', e => { if (!e.target.closest('.vol,.acoes')) mostra(null); });
addEventListener('load', () => setTimeout(() => {
  Object.values(vols).forEach(carrega);
  const v = vols.ritual; if (tocou || !v) return;
  
  if (!calmo) { v.alvo = lay === 'm' ? 6 : 9; anima(); setTimeout(() => { if (ativo !== 'ritual') { v.alvo = 0; anima(); } }, 1100); }
}, 700));
}
/* poste a rodar */
if (C.poste && !calmo && $('#poste')) addEventListener('load', () => { if (mq.matches) return; const [x, y, w, h] = C.poste, M = C.meta.d, cv = $('#poste'), i = new Image(); Object.assign(cv.style, { left: x / M.w * 100 + '%', top: y / M.h * 100 + '%', width: w / M.w * 100 + '%', height: h / M.h * 100 + '%' }); i.onload = () => { const fw = i.naturalWidth / 12, fh = i.naturalHeight / 2, cx = cv.getContext('2d'); cv.width = fw; cv.height = fh; let n = 0, u = 0, ve = true; new IntersectionObserver(([e]) => { ve = e.isIntersecting; if (ve) requestAnimationFrame(f); }).observe(cv); const f = T => { if (!ve) return; if (T - u > 110) { u = T; cx.drawImage(i, (n % 12) * fw, (n / 12 | 0) * fh, fw, fh, 0, 0, fw, fh); n = (n + 1) % 24; } requestAnimationFrame(f); }; }; i.src = C.base + 'img/poste.webp'; });

/* ---------- Marcar ---------- */
const F = $('#ficha'), feito = $('#feito'), vai = (e, b = 'start') => e?.scrollIntoView({ block: b, behavior: calmo ? 'auto' : 'smooth' });
const E = { servico: '', barbeiro: '', dia: null, min: null, mudar: null }; let V = null, prox = {}, passo = 1, pede = 0;
const Z = document.documentElement.dataset.casa ? '-' + document.documentElement.dataset.casa : '', NS = 'barbearia-marcacoes' + Z, serv = i => INFO?.servicos.find(s => s.id === i), barb = i => INFO?.equipa.find(e => e.id === i), nomeS = s => s.nome[C.L];
const quandoT = (d, n) => `${d === agora.iso ? t.hoje.toLowerCase() : d === mais(agora.iso, 1) ? t.amanha.toLowerCase() : fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })} ${t.as} ${hh(n)}`, curto = x => `${x.dia === agora.iso ? t.hoje.toLowerCase() : x.dia === mais(agora.iso, 1) ? t.amanha.toLowerCase() : fmt(x.dia, globalThis.Nucleo.dias(agora.iso, x.dia) > 6 ? { weekday: 'long', day: 'numeric', month: 'long' } : { weekday: 'long' }).replace('-feira', '')} ${t.as} ${hh(x.min)}`;
const chip = (n, v, on, f, dis) => h('label.chip', {}, h('input', { type: 'radio', name: n, value: v, checked: on, disabled: dis }), h('span', {}, f));
const nEr = (k, x) => { $(`[data-e=${k}]`).textContent = x || ''; $('#' + k)?.setAttribute('aria-invalid', !!x); };

/* no topo: a próxima hora livre do serviço que estiver escolhido */
const poeCta = async () => {
  const id = C.serv[ativo] && serv(ativo) ? ativo : INFO && (serv('corte') || INFO.servicos[0])?.id; cta.href = '#marcar'; outras.hidden = false; if (!id) return; cta.dataset.servico = outras.dataset.servico = id;
  if (!prox[id]) { cta.textContent = t.marcar; delete cta.dataset.hora; try { prox[id] = await P('proximas', { servico: id, n: 1 }); } catch { return; } if (cta.dataset.servico !== id) return; }
  const x = prox[id][0]; cta.textContent = x ? `${t.enviar} ${nomeS(serv(id)).toLowerCase()}, ${curto(x)}` : t.marcar; if (x) cta.dataset.hora = `${x.dia} ${x.min}`; else delete cta.dataset.hora;
  const det = Casa.ultima = { servico: id, nome: nomeS(serv(id)), dia: x?.dia, min: x?.min, quando: x ? curto(x) : '', hora: x ? hh(x.min) : '', dado: cta.dataset.hora || '' }; dispatchEvent(new CustomEvent('proxima', { detail: det }));
};
/* para o desenho próprio de cada casa (alma.js): escolher o serviço do topo e pedir a próxima hora de um barbeiro */
globalThis.Casa = { t, L: C.L, calmo, hh, mostra: id => mostra(id), quando: f => { addEventListener('proxima', e => f(e.detail)); if (Casa.ultima) f(Casa.ultima); }, proxima: async (barbeiro, servico = (serv('corte') || INFO?.servicos[0])?.id || 'corte') => { const x = (await P('proximas', { servico, barbeiro, n: 1 }))[0]; return x ? { ...x, quando: curto(x) } : null; } };

const abre = (n, foco) => { passo = n; $$('.passo', F).forEach(p => { const k = +p.dataset.p, on = k === n; p.classList.toggle('on', on); $('.passo-t', p).setAttribute('aria-expanded', on); $('.passo-c', p).hidden = !on; $('.passo-t', p).disabled = k > 1 && !E.servico || k === 3 && E.min === null; }); resumo(); if (foco) { const p = $(`.passo[data-p="${n}"]`, F); $('.passo-t', p).focus({ preventScroll: true }); vai(n === 1 ? F : p); } };
const resumo = () => {
  const s = serv(E.servico); $('#r1').textContent = s ? [nomeS(s), `${s.dur} min`, s.preco !== null && eur(s.preco)].filter(Boolean).join(', ') : ''; $('#r2').textContent = E.min !== null ? `${quandoT(E.dia, E.min)}${E.barbeiro ? ` ${t.com} ${barb(E.barbeiro)?.nome}` : ''}` : '';
  $('#resumo').textContent = s && E.min !== null ? `${nomeS(s)}, ${quandoT(E.dia, E.min)}, ${E.barbeiro ? `${t.com} ${barb(E.barbeiro)?.nome}` : t.livreR}.` : '';
  const c = $('#passar'); c.hidden = !(E.mudar && E.min !== null); if (E.mudar && E.min !== null) c.textContent = t.passar.replace('{q}', quandoT(E.dia, E.min));
};
const poeServicos = () => $('#servicos-c').replaceChildren(...INFO.servicos.map(s => h('label.op', { style: `--c:${C.serv[s.id]?.cor || '#1C5870'}` }, h('input', { type: 'radio', name: 'servico', value: s.id, checked: s.id === E.servico }), h('span', {}, h('b', {}, nomeS(s)), h('small', {}, `${s.dur} min`), h('em', {}, s.preco !== null ? eur(s.preco) : '')))));
const poeBarbeiros = () => $('#barbeiros-c').replaceChildren(chip('barbeiro', '', !E.barbeiro, t.livre), ...INFO.equipa.map(e => chip('barbeiro', e.id, E.barbeiro === e.id, e.nome)));
const poeDias = () => {
  const l = V.filter(d => d.aberto && (d.dia !== agora.iso || d.horas.length)); $('#dias').replaceChildren(...l.map(d => chip('dia', d.dia, d.dia === E.dia, [h('small', {}, d.dia === agora.iso ? t.hoje : d.dia === mais(agora.iso, 1) ? t.amanha : t.dias[sem(d.dia)]), h('b', {}, String(+d.dia.slice(8))), h('small', {}, d.horas.length ? fmt(d.dia, { month: 'short' }).replace('.', '') : t.cheioD)], !d.horas.length)));
};
const poeHoras = () => {
  const box = $('#horas'), d = V.find(x => x.dia === E.dia); if (!d) { box.replaceChildren(h('p.vazio', {}, E.barbeiro ? t.semBarb.replace('{b}', barb(E.barbeiro)?.nome) : t.semHoras), E.barbeiro ? h('button.lig', { type: 'button', onclick: () => { E.barbeiro = ''; poeBarbeiros(); carregaV(); } }, t.verTodos) : h('a.lig', { href: 'tel:' + C.tel }, t.ligar)); return; }
  const g = [[t.manha, x => x < 780], [t.tarde, x => x >= 780 && x < 1080], [t.fim, x => x >= 1080]]; box.replaceChildren(...g.map(([n, f]) => { const l = d.horas.filter(x => f(x.min)); return l.length ? h('div.per', { role: 'group', 'aria-label': n }, h('p', {}, n), h('div.chips', {}, l.map(x => chip('hora', x.min, x.min === E.min, hh(x.min))))) : null; }).filter(Boolean));
};
const avisaPausa = () => { const e = $('[data-e=geral]'); if (INFO.regras.pausado) nEr('geral', t.er.pausado); else if (e.textContent === t.er.pausado) nEr('geral'); };
/* a hora foi-se: diz porquê e mostra as três mais próximas */
const avisaOcupada = (d0, alvo) => {
  const l = (V || []).flatMap(d => d.horas.map(z => ({ dia: d.dia, min: z.min, k: Math.abs(globalThis.Nucleo.dias(d0, d.dia)) * 1440 + Math.abs(z.min - alvo) }))).sort((a, c) => a.k - c.k).slice(0, 3), e = $('[data-e=hora]');
  abre(2); if (!l.length) { const p = INFO.regras.pausado, x = p ? $('[data-e=geral]') : e; nEr('hora', p ? '' : t.er.ocupada2); x.tabIndex = -1; x.focus({ preventScroll: true }); return vai(x, 'center'); }
  e.replaceChildren(t.er.ocupada, h('span.chips', {}, l.map(z => h('button.bt.bt-s', { type: 'button', onclick: () => { nEr('hora'); if (!V?.some(d => d.dia === z.dia && d.horas.some(y => y.min === z.min))) return carregaV(); E.dia = z.dia; E.min = z.min; poeDias(); poeHoras(); abre(3, true); } }, curto(z))))); e.tabIndex = -1; e.focus({ preventScroll: true }); vai(e, 'center');
};
const carregaV = async () => {
  const k = ++pede, box = $('#horas'); box.setAttribute('aria-busy', 'true'); let v; try { v = E.mudar ? await P('vagasDe', { token: E.mudar, barbeiro: E.barbeiro }) : await P('vagas', { servico: E.servico, barbeiro: E.barbeiro }); } catch (e) { if (k !== pede) return; box.removeAttribute('aria-busy'); $('#dias').replaceChildren(); box.replaceChildren(h('p.vazio', {}, t.er[e.codigo] || t.er.rede), h('button.lig', { type: 'button', onclick: carregaV }, t.tentar)); return; }
  if (k !== pede) return; const d0 = E.dia, m0 = E.min, foco = document.activeElement, fn = foco?.type === 'radio' && F.contains(foco) && [foco.name, foco.value]; V = v; box.removeAttribute('aria-busy'); const d = V.find(x => x.dia === E.dia); if (!d?.horas.length) { E.dia = V.find(x => x.horas.length)?.dia ?? null; E.min = null; } else if (!d.horas.some(x => x.min === E.min)) E.min = null; poeDias(); poeHoras(); resumo(); $('#dias input:checked')?.closest('.chip').scrollIntoView({ block: 'nearest', inline: 'nearest' }); if (fn && !foco.isConnected) $$('input[type=radio]', F).find(i => i.name === fn[0] && i.value === fn[1])?.focus({ preventScroll: true });
  if (E.min === null && passo === 3) m0 !== null ? avisaOcupada(d0, m0) : abre(2);
};
const novaFicha = () => { const viaFeito = !feito.hidden; feito.hidden = true; if (viaFeito) minhas(); F.hidden = false; F.classList.remove('mudar'); E.mudar = null; $('#ficha-t').textContent = t.titulo; nEr('hora'); nEr('geral'); avisaPausa(); };
const limpaHoras = () => { V = null; nEr('hora'); $('#dias').replaceChildren(); $('#horas').replaceChildren(); }; /* as horas antigas não ficam à mão enquanto chegam as novas */
const comeca = async ({ servico, barbeiro = '', dia = null, min = null } = {}) => { novaFicha(); Object.assign(E, { servico: serv(servico) ? servico : '', barbeiro: barb(barbeiro) ? barbeiro : '', dia, min }); limpaHoras(); poeServicos(); poeBarbeiros(); if (!E.servico) return abre(1, true); if (min === null) { abre(2, true); return carregaV(); } abre(3, true); await carregaV(); };
F.addEventListener('change', e => { const n = e.target.name, v = e.target.value; if (n === 'servico') { if (E.servico !== v) { E.servico = v; E.min = null; limpaHoras(); } if (e.isTrusted && !teclas) { abre(2, true); } else abre(1); carregaV(); } if (n === 'barbeiro') { nEr('hora'); E.barbeiro = v; carregaV(); } if (n === 'dia') { nEr('hora'); E.dia = v; E.min = null; poeHoras(); abre(2); } if (n === 'hora') { E.min = +v; nEr('hora'); if (E.mudar) { resumo(); vai($('#passar'), 'nearest'); } else if (!teclas) abre(3, true); else abre(2); } });
/* com o teclado, as setas passam por cada opção: só avança com Enter ou no passo seguinte */
let teclas = false; F.addEventListener('keydown', e => { teclas = true; if (e.key === 'Enter' && e.target.type === 'radio') { e.preventDefault(); if (e.target.name === 'servico' && E.servico) abre(2, true); else if (e.target.name === 'hora' && E.min !== null && !E.mudar) abre(3, true); } }); F.addEventListener('pointerdown', () => { teclas = false; });
F.addEventListener('click', e => { const b = e.target.closest('.passo-t'); if (b) abre(+b.closest('.passo').dataset.p, true); });
['nome', 'tel'].forEach(k => $('#' + k).addEventListener('input', () => nEr(k)));
const uuid = () => globalThis.Nucleo.id(16); let pedido = null, ocupado = false;
const ocupa = (b, on) => { ocupado = on; b.disabled = on; b.setAttribute('aria-busy', on); };
F.addEventListener('submit', async e => {
  e.preventDefault(); if (ocupado) return; if (E.mudar) return; const nome = $('#nome').value.trim(), tel = $('#tel').value; nEr('geral');
  if (!E.servico) return abre(1, true); if (E.min === null) { nEr('hora', t.er.hora); return abre(2, true); }
  nEr('nome', nome.length < 2 && t.er.nome); nEr('tel', !globalThis.Nucleo.telefone(tel) && t.er.tel); const mau = $('[aria-invalid=true]', F); if (mau) return mau.focus();
  const corpo = { servico: E.servico, barbeiro: E.barbeiro, dia: E.dia, min: E.min, nome, tel, avisos: $('#x-avisos').checked, site: $('#site').value, ...($('#det') && { det: $('#det').value.trim() }) }, ass = JSON.stringify(corpo); if (pedido?.ass !== ass) pedido = { ass, id: uuid() }; const b = $('#enviar'); ocupa(b, true);
  try { const x = await P('marcar', { ...corpo, pedido: pedido.id }); pedido = null; guarda.por(NS, [x.token, ...lista().filter(y => y !== x.token)].slice(0, 6)); guarda.por('barbearia-ultima' + Z, { servico: E.servico, barbeiro: E.barbeiro, nome, tel }); prox = {}; mostra1(x, true); poeCta(); minhas(); }
  catch (x) { if (x.codigo === 'ocupada') { const alvo = E.min, d0 = E.dia; E.min = null; await carregaV(); avisaOcupada(d0, alvo); } else if (x.codigo === 'dados' && ['nome', 'tel'].includes(x.campo)) { nEr(x.campo, t.er[x.campo]); $('#' + x.campo).focus(); } else nEr('geral', t.er[x.codigo] || t.er.rede); }
  finally { ocupa(b, false); }
});

/* ---------- A marcação do cliente: ver, mudar, cancelar ---------- */
const lista = () => (Array.isArray(guarda.ler(NS)) ? guarda.ler(NS) : []).filter(x => /^[0-9a-f]{32}$/.test(x));
const ligacao = x => (C.site || location.origin) + (C.L === 'en' ? '/en/' : '/') + '#m=' + x.token;
const google = x => `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`${C.nome}: ${x.servicoNome[C.L]}`)}&dates=${x.dia.replace(/-/g, '')}T${hh(x.min).replace(':', '')}00/${x.dia.replace(/-/g, '')}T${hh(x.min + x.dur).replace(':', '')}00&ctz=${document.documentElement.dataset.fuso || (C.pais === 'BR' ? 'America/Sao_Paulo' : 'Europe/Lisbon')}&location=${encodeURIComponent(C.nome + ', ' + C.morada)}${C.prop ? '' : `&details=${encodeURIComponent(t.muda + ' ' + ligacao(x))}`}`;
const mostra1 = (x, nova) => {
  const viva = x.estado === 'marcada' && x.futura, est = nova ? t.okH.replace('{n}', x.nome.split(' ')[0]) : viva ? t.suaH : t.est[x.estado] || t.est.passou, av = h('p.erro', { role: 'alert' });
  const pag = h('div.bts', {}); const base = () => pag.replaceChildren(...(x.podeCancelar ? [x.pode ? h('button.lig', { type: 'button', onclick: () => mudaHora(x) }, t.mudar) : '', h('button.lig', { type: 'button', onclick: () => { pag.replaceChildren(h('p', {}, t.certeza), h('button.bt.bt-s.mau', { type: 'button', onclick: async ev => { const b = ev.currentTarget; ocupa(b, true); try { const y = await P('cancelar', { token: x.token }); prox = {}; mostra1(y); minhas(); poeCta(); } catch (e) { base(); av.textContent = t.er[e.codigo] || t.er.rede; } finally { ocupa(b, false); } } }, t.simC), h('button.lig', { type: 'button', onclick: () => { base(); $('button', pag).focus(); } }, t.naoC)); $('button', pag).focus(); } }, t.cancelar)] : [])); base();
  const cop = h('button.bt.bt-l.bt-s', { type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(ligacao(x)); cop.textContent = t.copiado; } catch { cop.replaceWith(h('p.mini', {}, ligacao(x))); } } }, t.copiar);
  feito.replaceChildren(viva ? h('p.carimbo', { 'aria-hidden': 'true' }, h('b', {}, t.carimbo), h('span', {}, `${fmt(x.dia, { day: '2-digit', month: 'short' }).replace('.', '')} ${hh(x.min)}`)) : '', h('h3', { tabindex: '-1' }, est), C.prop && viva ? h('p.demo', {}, t.demo) : '', h('dl.det', {}, [[t.quando, quandoT(x.dia, x.min)], [t.s, x.servicoNome[C.L]], [t.b, x.barbeiroNome], [t.onde, C.morada]].map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, b)))),
    viva ? h('div.bts', {}, C.prop ? '' : h('a.bt.bt-s', { href: `/api/calendario/${x.token}.ics` }, t.cal), h('a.bt.bt-s' + (C.prop ? '' : '.bt-l'), { href: google(x), target: '_blank', rel: 'noopener' }, 'Google Calendar'), C.prop ? '' : cop, C.prop ? '' : h('a.bt.bt-l.bt-s', { href: `https://wa.me/?text=${encodeURIComponent(`${C.nome}: ${x.servicoNome[C.L]}, ${quandoT(x.dia, x.min)}. ${t.muda} ${ligacao(x)}`)}`, target: '_blank', rel: 'noopener' }, t.guardaW)) : '',
    x.estado === 'feita' && C.avaliar ? h('div.bts', {}, h('a.bt.bt-s', { href: C.avaliar, target: '_blank', rel: 'noopener' }, t.avaliar)) : '', x.carimbos ? h('p', {}, t.temCar.replace('{n}', x.carimbos.tem).replace('{t}', x.carimbos.de)) : '', av, pag, viva ? h('p.mini', {}, x.pode ? (globalThis.Nucleo.dias(agora.iso, x.dia) * 1440 + x.min - agora.min < INFO.regras.limiteAlterar ? t.ateJa : t.ate.replace('{h}', limite())) : t.tarde1, ' ', x.pode ? '' : h('a', { href: 'tel:' + C.tel }, C.telV)) : '', x.avisos ? h('button.lig', { type: 'button', onclick: async ev => { const b = ev.currentTarget; try { await P('pararAvisos', { token: x.token }); b.replaceWith(h('p.mini', {}, t.parou)); } catch { av.textContent = t.er.rede; } } }, t.parar) : '',
    C.prop && viva ? h('div.outro', {}, h('p', {}, h('b', {}, t.ladoH), ' ', t.ladoP), h('a.bt', { href: C.base + 'painel.html', 'data-foco': x.token, onclick: () => { const f = API.focoDemo(x.token); if (f) { window.__foco = f; try { sessionStorage.setItem('foco', JSON.stringify(f)); } catch {} } } }, t.ladoB)) : '', h('button.lig', { type: 'button', onclick: () => comeca() }, t.nova));
  F.hidden = true; $('#minha').hidden = true; feito.hidden = false; feito.className = 'feito ' + (viva ? '' : 'velha'); $('h3', feito).focus({ preventScroll: true }); vai(feito);
};
const limite = () => { const n = INFO.regras.limiteAlterar, p = (a, b, k) => k === 1 ? t[a] : t[b].replace('{n}', k); return !n ? t.ate0 : n < 60 ? t.ateM.replace('{n}', n) : n % 1440 ? p('ateH1', 'ateH', Math.round(n / 6) / 10) : p('ateD1', 'ateD', n / 1440); };
const mudaHora = x => { novaFicha(); F.classList.add('mudar'); $('#ficha-t').textContent = t.mudarT; Object.assign(E, { mudar: x.token, servico: x.servico, barbeiro: barb(x.barbeiro) ? x.barbeiro : '', dia: x.dia, min: null }); limpaHoras(); poeBarbeiros(); abre(2, true); carregaV(); };
$('#passar').onclick = async e => { const b = e.currentTarget; if (ocupado) return; ocupa(b, true); try { const x = await P('alterar', { token: E.mudar, dia: E.dia, min: E.min, barbeiro: E.barbeiro }); prox = {}; mostra1(x); minhas(); poeCta(); } catch (x) { nEr('hora', x.codigo === 'ocupada' ? t.er.ocupada2 : t.er[x.codigo] || t.er.rede); E.min = null; await carregaV(); } finally { ocupa(b, false); } };
const poeCartao = c => { const s = $('#cartao'); if (!s) return; s.hidden = !INFO.cartao.ativo; const N = INFO.cartao.carimbos, n = Math.min(c || 0, N); $('#cart-p').textContent = t.cart.p.replace('{n}', N).replace('{o}', INFO.cartao.oferta || t.cart.casa); $('#carimbos').replaceChildren(...Array.from({ length: N }, (_, i) => { const l = h('li', {}, i < n ? h('em', { style: `--r:${[-12, 7, -5, 14, 9, -8, 4, -14][i % 8]}deg` }, t.cart.selo) : ''); return l; })); $('#cart-e').textContent = c === null ? t.cart.vazio : n >= N ? t.cart.cheio : t.cart.tem.replace('{n}', n).replace('{t}', N); };
const minhas = async () => {
  const ok = [], l = lista(); let tirou = false; for (const k of l) try { ok.push(await P('ver', { token: k })); } catch (e) { if (e.codigo === 'nao-existe') tirou = true; else ok.push({ token: k }); } if (tirou) guarda.por(NS, ok.map(x => x.token));
  const f = ok.filter(x => x.estado === 'marcada' && x.futura).sort((a, b) => a.dia.localeCompare(b.dia) || a.min - b.min), b = $('#minha'); b.hidden = !f.length || !feito.hidden;
  b.replaceChildren(...f.flatMap(x => { const q = `${x.servicoNome[C.L]}, ${quandoT(x.dia, x.min)}`; return [h('p', {}, h('b', {}, t.suaH), ' ', q + '.'), h('button.bt.bt-s', { type: 'button', 'aria-label': `${t.verMudar}: ${q}`, onclick: () => mostra1(x) }, t.verMudar)]; }));
  const u = guarda.ler('barbearia-ultima' + Z), r = $('#repetir'); r.hidden = !!f.length || !u || !serv(u.servico); if (!r.hidden) { $('span', r).textContent = `${t.repetir}: ${nomeS(serv(u.servico))}${barb(u.barbeiro) ? ` ${t.com} ${barb(u.barbeiro).nome}` : ''}`; r.onclick = () => comeca({ servico: u.servico, barbeiro: u.barbeiro }); }
  if (u) { $('#nome').value ||= u.nome || ''; $('#tel').value ||= u.tel || ''; } const c = ok.filter(x => x.carimbos).sort((a, b) => b.dia.localeCompare(a.dia))[0]; poeCartao(c ? c.carimbos.tem : null);
};
document.addEventListener('click', e => { const a = e.target.closest('a[data-servico],a[data-barbeiro],[data-marcar]'); if (!a || !INFO) return; e.preventDefault(); if (!a.dataset.servico && !a.dataset.barbeiro && E.servico && !E.mudar && !F.hidden) return abre(passo, true); const [d, n] = (a.dataset.hora || '').split(' '); if (a.dataset.barbeiro) comeca({ servico: E.servico || (serv('corte') || INFO.servicos[0]).id, barbeiro: a.dataset.barbeiro }); else comeca({ servico: a.dataset.servico, ...(n && { dia: d, min: +n }) }); });

/* o separador pode ficar aberto dias: o relógio, os dias e as horas acompanham */
let visto = Date.now(); const refresca = async forte => { agora = lisboa(); poeEstado(); if (!INFO) return arranca(); if (!forte && Date.now() - visto < 45000) return; visto = Date.now(); const s0 = JSON.stringify(INFO.servicos); try { INFO = await P('info'); } catch { return; } prox = {}; avisaPausa(); poeEstado(); poeCta(); poePrecos(); if (!F.hidden && !E.mudar) { if (JSON.stringify(INFO.servicos) !== s0) poeServicos(); if (!serv(E.servico)) E.servico = ''; } if (E.servico && !F.hidden && !ocupado) carregaV(); };
document.addEventListener('visibilitychange', () => document.hidden || refresca()); addEventListener('pageshow', () => refresca()); addEventListener('loja-mudou', () => F.isConnected && refresca(true).then(minhas)); const tique = setInterval(() => F.isConnected ? document.hidden || refresca() : clearInterval(tique), 60000);
const poePrecos = () => $$('.indice a[data-servico]').forEach(a => { const s = serv(a.dataset.servico); a.parentElement.hidden = !s; if (s) $('.v', a).textContent = s.preco !== null ? eur(s.preco) : t.semP; });
const abreLigacao = async () => { const k = /^#m=([0-9a-f]{32})$/.exec(location.hash)?.[1]; if (!k || !INFO || !F.isConnected) return; try { const x = await P('ver', { token: k }); if (!lista().includes(k)) guarda.por(NS, [k, ...lista()].slice(0, 6)); mostra1(x); minhas(); } catch (e) { if (F.hidden || E.mudar) comeca(); nEr('geral', t.er[e.codigo] || t.er.rede); vai($('[data-e=geral]'), 'center'); } };
addEventListener('hashchange', abreLigacao);
let aArrancar = false; const arranca = async () => {
  if (INFO || aArrancar || !F.isConnected) return; aArrancar = true;
  try { INFO = await P('info'); } catch { $('[data-e=geral]').replaceChildren(t.er.rede, ' ', h('button.lig', { type: 'button', onclick: arranca }, t.tentar), ' ', h('a.lig', { href: 'tel:' + C.tel }, t.ligar)); return; } finally { aArrancar = false; }
  nEr('geral'); poeEstado(); poePrecos(); poeServicos(); poeBarbeiros(); abre(1); poeCta(); avisaPausa(); await minhas(); await abreLigacao();
};
arranca();
/* ---------- Fotografias de outros serviços: no site oficial só entram quando a pessoa pede ---------- */
document.addEventListener('click', e => { const b = e.target.closest('[data-quadro]'); if (b) b.closest('.quadro-p').outerHTML = b.closest('.quadro-p').querySelector('template').innerHTML; });
}
