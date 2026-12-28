/* Regras da agenda. O mesmo ficheiro corre no servidor (base de dados) e no navegador (demonstração).
   As horas são sempre as da parede da loja: dia "AAAA-MM-DD" + minutos desde a meia-noite, em Lisboa. */
{
const m = h => { const [a, b] = String(h).split(':'); return a * 60 + +b; };
const hh = n => `${String(n / 60 | 0).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
const mais = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/* horário de um dia: [abre, fecha] ou, com pausa para almoço, [abre, fecha, reabre, fecha] */
const turnos = h => !h ? [] : Array.from({ length: h.length / 2 }, (_, i) => [m(h[i * 2]), m(h[i * 2 + 1])]);
const dentro = (h, min, dur = 0) => turnos(h).some(([a, f]) => min >= a && min + dur <= f);
const sem = iso => new Date(iso + 'T12:00:00Z').getUTCDay();
const dias = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
const BR = () => (globalThis.document?.documentElement.dataset.pais || globalThis.PAIS) === 'BR', fuso = () => globalThis.document?.documentElement.dataset.fuso || globalThis.FUSO || (BR() ? 'America/Sao_Paulo' : 'Europe/Lisbon');
const lisboa = (t = new Date()) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: fuso(), year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(t).map(x => [x.type, x.value])); return { dia: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute }; };
const id = (n = 16) => [...globalThis.crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join('');

class Falha extends Error { constructor(codigo, campo) { super(codigo); this.codigo = codigo; this.campo = campo; } }
const falha = (c, k) => { throw new Falha(c, k); };
const ehDia = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d + 'T12:00:00Z')) && mais(d, 0) === d;
const ehHora = h => typeof h === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(h);
const inteiro = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
const texto = (x, n) => String(x ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n);
const telefone = x => { let t = String(x ?? '').replace(/[\s().\-]/g, '').replace(/^00/, '+'); if (BR()) { t = t.replace(/^0(?=[1-9]\d{9,10}$)/, ''); if (/^[1-9]\d(9\d{8}|[2-5]\d{7})$/.test(t)) t = '+55' + t; else if (/^55[1-9]\d(9\d{8}|[2-5]\d{7})$/.test(t)) t = '+' + t; if (/^\+55/.test(t)) return /^\+55[1-9]\d(9\d{8}|[2-5]\d{7})$/.test(t) ? t : null; return /^\+[1-9]\d{7,14}$/.test(t) ? t : null; } if (/^[29]\d{8}$/.test(t)) t = '+351' + t; if (/^351[29]\d{8}$/.test(t)) t = '+' + t; return /^\+351/.test(t) ? (/^\+351[29]\d{8}$/.test(t) ? t : null) : /^\+[1-9]\d{7,14}$/.test(t) ? t : null; };

const OCUPA = new Set(['marcada', 'chegou', 'feita']), ESTADOS = new Set(['marcada', 'chegou', 'feita', 'faltou', 'cancelada']);
const PAGS = new Set(['dinheiro', 'mbway', 'cartao', 'oferta']);
const cruza = (a, d, b, e) => a < b + e && b < a + d;

/* repo: { tx, cfg, marcs, marc, porToken, porPedido, poeMarc, doCliente, bloqs, bloq, poeBloq, tiraBloq, cliente, porTel, poeCliente, tiraCliente, clientes } */
function criarAgenda({ repo, agora = lisboa }) {
  const horasDe = (c, d) => d in c.excecoes ? c.excecoes[d] : c.horario[sem(d)] ?? null;
  const serv = (c, i) => c.servicos.find(s => s.id === i);
  const barb = (c, i) => c.equipa.find(e => e.id === i);
  const trabalha = (e, d) => e.ativo !== false && !(e.folgas || []).includes(sem(d));
  /* livre? não olha para horário, só para o que já lá está */
  const vago = (marcs, bloqs, b, min, dur, menos) => !marcs.some(x => x.id !== menos && x.barbeiro === b && OCUPA.has(x.estado) && cruza(min, dur, x.min, x.dur)) && !bloqs.some(x => (!x.barbeiro || x.barbeiro === b) && cruza(min, dur, x.min, x.dur));
  const pausa = (e, min, dur) => (!!e.pausa && cruza(min, dur, m(e.pausa[0]), m(e.pausa[1]) - m(e.pausa[0]))) || (!!e.turno && (min < m(e.turno[0]) || min + dur > m(e.turno[1])));
  const doDia = (c, d, marcs, bloqs, { dur, barbeiro, menos, interno }) => {
    const h = horasDe(c, d), n = agora(); if (!h || d < n.dia || (!interno && c.regras.pausado)) return [];
    const eq = c.equipa.filter(e => trabalha(e, d) && (!barbeiro || e.id === barbeiro)), r = [];
    const minimo = d === n.dia ? n.min + (interno ? -c.regras.intervalo : c.regras.antecedencia) : -1;
    for (const [a, f] of turnos(h)) for (let x = a; x + dur <= f; x += c.regras.intervalo) { if (x < minimo) continue; const l = eq.filter(e => !pausa(e, x, dur) && vago(marcs, bloqs, e.id, x, dur, menos)).map(e => e.id); if (l.length) r.push({ min: x, barbeiros: l }); }
    return r;
  };
  const vagas = ({ servico, barbeiro = '', de, dias: nd, menos, dur, interno, jaMarcada } = {}) => {
    const c = repo.cfg(), s = serv(c, servico), n = agora(); if (!s || (!interno && !jaMarcada && s.ativo === false)) falha('dados', 'servico'); if (barbeiro && !barb(c, barbeiro)) falha('dados', 'barbeiro');
    const ini = ehDia(de) && de > n.dia ? de : n.dia, max = interno ? mais(ini, 366) : mais(n.dia, c.regras.diasVisiveis - 1), q = Math.min(Math.max(1, nd | 0 || c.regras.diasVisiveis), 62), fim = mais(ini, q - 1) < max ? mais(ini, q - 1) : max;
    if (ini > fim) return [];
    const M = agrupa(repo.marcs(ini, fim)), B = agrupa(repo.bloqs(ini, fim)), r = [];
    for (let d = ini; d <= fim; d = mais(d, 1)) r.push({ dia: d, aberto: !!horasDe(c, d), horas: doDia(c, d, M[d] || [], B[d] || [], { dur: dur || s.dur, barbeiro, menos, interno }) });
    return r;
  };
  const agrupa = l => l.reduce((o, x) => ((o[x.dia] ??= []).push(x), o), {});
  const proximas = ({ servico, barbeiro = '', n = 3 } = {}) => { const r = []; for (const d of vagas({ servico, barbeiro })) for (const h of d.horas) { r.push({ dia: d.dia, min: h.min }); if (r.length >= Math.min(n, 12)) return r; } return r; };
  /* quem estiver livre: fica com quem tem menos marcações nesse dia */
  const escolhe = (marcs, l) => l.map((b, i) => [marcs.filter(x => x.barbeiro === b && OCUPA.has(x.estado)).length, i, b]).sort((x, y) => x[0] - y[0] || x[1] - y[1])[0][2];

  const poeCliente = ({ nome, tel, avisos }) => {
    const n = agora(); let c = tel && repo.porTel(tel);
    if (!c) c = { id: id(8), nome, tel: tel || '', nota: '', avisos: false, criado: n.dia };
    if (avisos) c = { ...c, avisos: true, avisosDia: n.dia };
    repo.poeCliente(c); return c;
  };
  const publica = (x, c = repo.cfg()) => { const n = agora(), s = serv(c, x.servico), futura = x.dia > n.dia || (x.dia === n.dia && x.min > n.min); return { token: x.token, v: x.v || 0, dia: x.dia, min: x.min, dur: x.dur, servico: x.servico, servicoNome: s?.nome, barbeiro: x.barbeiro, barbeiroNome: barb(c, x.barbeiro)?.nome || '', nome: x.nome, estado: x.estado, futura, avisos: !!x.cliente && !x.semAvisos, /* não diz se estão ligados: só deixa desligar */ podeCancelar: x.estado === 'marcada' && futura, pode: x.estado === 'marcada' && futura && ((x.origem === 'site' && Date.now() - (x.feitaEm || 0) < 9e5) || (x.dia > n.dia ? (dias(n.dia, x.dia) * 1440 + x.min - n.min) : x.min - n.min) >= c.regras.limiteAlterar),
    /* o número de carimbos só é mostrado a quem já cá esteve com esta marcação: ter o telemóvel de alguém não chega para saber as visitas dessa pessoa */
    carimbos: x.estado === 'feita' && c.cartao.ativo ? { tem: carimbos(x.cliente).atuais, de: c.cartao.carimbos } : null }; };
  const carimbos = cl => { const c = repo.cfg(), l = repo.doCliente(cl), v = l.filter(x => x.estado === 'feita').length, of = l.filter(x => x.estado === 'feita' && x.pag === 'oferta'), gastos = of.reduce((s, x) => s + (x.custo ?? c.cartao.carimbos), 0); return { visitas: v, atuais: Math.max(0, v - of.length - gastos) }; };

  const marcar = p => repo.tx(() => {
    const c = repo.cfg(), n = agora(), pedido = /^[0-9a-f]{16,64}$/.test(p.pedido || '') ? p.pedido : null;
    if (pedido) { const j = repo.porPedido(pedido); if (j) return publica(j, c); }
    const s = serv(c, p.servico), nome = texto(p.nome, 60), tel = telefone(p.tel);
    if (!s || s.ativo === false) falha('dados', 'servico'); if (nome.length < 2) falha('dados', 'nome'); if (!tel) falha('dados', 'tel');
    if (!ehDia(p.dia) || !inteiro(p.min, 0, 1439)) falha('dados', 'hora'); if (p.barbeiro && !barb(c, p.barbeiro)) falha('dados', 'barbeiro');
    if (c.regras.pausado) falha('pausado'); if (p.dia < n.dia || p.dia > mais(n.dia, c.regras.diasVisiveis - 1)) falha('ocupada', 'hora');
    const M = repo.marcs(p.dia, p.dia), v = doDia(c, p.dia, M, repo.bloqs(p.dia, p.dia), { dur: s.dur, barbeiro: p.barbeiro || '' }).find(x => x.min === p.min); if (!v) falha('ocupada', 'hora');
    const ja = repo.porTel(tel); if (ja && repo.doCliente(ja.id).filter(x => x.estado === 'marcada' && (x.dia > n.dia || (x.dia === n.dia && x.min >= n.min))).length >= c.regras.maxPorCliente) falha('limite', 'tel');
    const cl = poeCliente({ nome, tel, avisos: p.avisos === true });
    const x = { id: id(8), token: id(16), pedido, dia: p.dia, min: p.min, dur: s.dur, servico: s.id, barbeiro: escolhe(M, v.barbeiros), aEscolha: !p.barbeiro, cliente: cl.id, nome, estado: 'marcada', valor: null, pag: null, origem: 'site', nota: texto(p.det, 160), lembrada: false, criada: `${n.dia} ${hh(n.min)}`, evento: { t: 'nova', em: Date.now() }, feitaEm: Date.now(), avisos: p.avisos === true, v: 0 };
    repo.poeMarc(x); return publica(x, c);
  });
  const daLigacao = t => { const x = /^[0-9a-f]{32}$/.test(t || '') && repo.porToken(t); return x || falha('nao-existe'); };
  const ver = ({ token }) => publica(daLigacao(token));
  const vagasDe = ({ token, barbeiro }) => { const x = daLigacao(token); return vagas({ servico: x.servico, barbeiro: barbeiro ?? (x.aEscolha ? '' : x.barbeiro), menos: x.id, dur: x.dur, jaMarcada: true }); };
  const alterar = ({ token, dia, min, barbeiro }) => repo.tx(() => {
    const c = repo.cfg(), n = agora(), x = daLigacao(token); if (!publica(x, c).pode) falha('tarde');
    if (!ehDia(dia) || !inteiro(min, 0, 1439) || dia < n.dia || dia > mais(n.dia, c.regras.diasVisiveis - 1)) falha('ocupada', 'hora');
    const M = repo.marcs(dia, dia).filter(y => y.id !== x.id), v = doDia(c, dia, M, repo.bloqs(dia, dia), { dur: x.dur, barbeiro: barbeiro ?? (x.aEscolha ? '' : x.barbeiro) }).find(y => y.min === min); if (!v) falha('ocupada', 'hora');
    const y = { ...x, dia, min, barbeiro: v.barbeiros.includes(x.barbeiro) ? x.barbeiro : escolhe(M, v.barbeiros), lembrada: false, v: (x.v || 0) + 1, evento: { t: 'mudou', em: Date.now(), de: `${x.dia} ${hh(x.min)}` } }; repo.poeMarc(y); return publica(y, c);
  });
  const cancelar = ({ token }) => repo.tx(() => { const x = daLigacao(token); if (x.estado === 'cancelada') return publica(x); if (!publica(x).podeCancelar) falha('tarde'); const y = { ...x, v: (x.v || 0) + 1, emCima: !publica(x).pode, estado: 'cancelada', canceladaPor: 'cliente', evento: { t: 'cancelou', em: Date.now() } }; repo.poeMarc(y); return publica(y); });
  const pararAvisos = ({ token }) => repo.tx(() => { const x = daLigacao(token), c = repo.cliente(x.cliente); if (c) repo.poeCliente({ ...c, avisos: false, avisosDia: agora().dia }); const y = { ...x, avisos: false, semAvisos: true }; repo.poeMarc(y); return publica(y); });
  const info = () => { const c = repo.cfg(), n = agora(); return { hoje: n.dia, horario: c.horario, excecoes: Object.fromEntries(Object.entries(c.excecoes).filter(([d]) => d >= n.dia)), servicos: c.servicos.filter(s => s.ativo !== false).map(({ id, nome, dur, preco }) => ({ id, nome, dur, preco })), equipa: c.equipa.filter(e => e.ativo !== false).map(({ id, nome }) => ({ id, nome })), regras: { diasVisiveis: c.regras.diasVisiveis, limiteAlterar: c.regras.limiteAlterar, pausado: c.regras.pausado === true }, cartao: c.cartao }; };

  /* ---------- Lado da loja ---------- */
  const comCliente = x => { const c = repo.cliente(x.cliente); const l = c ? repo.doCliente(c.id) : []; return { ...x, pedido: undefined, tel: c?.tel || '', visitas: l.filter(y => y.estado === 'feita').length, faltas: l.filter(y => y.estado === 'faltou').length, notaCliente: c?.nota || '', carimbos: c ? carimbos(c.id).atuais : 0 }; };
  const agendaDia = ({ dia } = {}) => {
    const c = repo.cfg(), n = agora(), d = ehDia(dia) ? dia : n.dia, seg = mais(d, -((sem(d) + 6) % 7)), S = agrupa(repo.marcs(seg, mais(seg, 6)));
    let am = mais(n.dia, 1); for (let i = 0; i < 14 && !horasDe(c, am); i++) am = mais(am, 1);
    return { agora: n, dia: d, horas: horasDe(c, d), equipa: c.equipa.filter(e => e.ativo !== false || (S[d] || []).some(x => x.barbeiro === e.id && x.estado !== 'cancelada')).map(e => ({ id: e.id, nome: e.nome, cor: e.cor, trabalha: trabalha(e, d), pausa: e.pausa || null, turno: e.turno || null })),
      marcs: (S[d] || []).map(comCliente).sort((a, b) => a.min - b.min), bloqs: repo.bloqs(d, d),
      semana: Array.from({ length: 7 }, (_, i) => { const k = mais(seg, i); return { dia: k, aberto: !!horasDe(c, k), n: (S[k] || []).filter(x => x.estado !== 'cancelada').length }; }),
      lembrar: { dia: am, marcs: repo.marcs(am, am).filter(x => x.estado === 'marcada').map(comCliente).sort((a, b) => a.min - b.min) },
      porFechar: repo.marcs(mais(n.dia, -14), mais(n.dia, -1)).filter(x => x.estado === 'marcada' || x.estado === 'chegou').map(comCliente).sort((a, b) => (a.dia + hh(a.min)).localeCompare(b.dia + hh(b.min))),
      novas: repo.marcs(n.dia, mais(n.dia, 366)).filter(x => x.evento && (x.estado === 'marcada' || (x.estado === 'cancelada' && x.evento.t === 'cancelou'))).map(x => ({ id: x.id, dia: x.dia, min: x.min, nome: x.nome, barbeiro: x.barbeiro, t: x.evento.t, em: x.evento.em })) };
  };
  const cabe = (c, y, forcar) => {
    const h = horasDe(c, y.dia), e = barb(c, y.barbeiro) || falha('dados', 'barbeiro'); if (y.min + y.dur > 1440) falha('dados', 'hora');
    if (forcar) return;
    if (!vago(repo.marcs(y.dia, y.dia), repo.bloqs(y.dia, y.dia), y.barbeiro, y.min, y.dur, y.id)) falha('ocupada', 'hora');
    if (!dentro(h, y.min, y.dur) || !trabalha(e, y.dia) || pausa(e, y.min, y.dur)) falha('fora', 'hora');
  };
  const criar = p => repo.tx(() => {
    const c = repo.cfg(), n = agora(), s = serv(c, p.servico) || falha('dados', 'servico'), nome = texto(p.nome, 60) || 'Sem nome', tel = p.tel ? telefone(p.tel) || falha('dados', 'tel') : '';
    if (!ehDia(p.dia) || !inteiro(p.min, 0, 1439)) falha('dados', 'hora');
    const x = { id: id(8), token: id(16), pedido: null, dia: p.dia, min: p.min, dur: inteiro(p.dur, 5, 480) ? p.dur : s.dur, servico: s.id, barbeiro: p.barbeiro, aEscolha: false, cliente: null, nome, estado: p.chegou === true ? 'chegou' : 'marcada', valor: null, pag: null, origem: 'balcao', nota: texto(p.nota, 300), lembrada: false, criada: `${n.dia} ${hh(n.min)}` };
    cabe(c, x, p.forcar === true);
    x.cliente = (p.cliente && repo.cliente(p.cliente) || (tel ? poeCliente({ nome, tel }) : null))?.id ?? null;
    repo.poeMarc(x); return comCliente(x);
  });
  const mudar = p => repo.tx(() => {
    const c = repo.cfg(), x = repo.marc(p.id) || falha('nao-existe'); if (p.v !== undefined && p.v !== (x.v || 0)) falha('mudou'); const y = { ...x, v: (x.v || 0) + (p.v !== undefined || Object.keys(p).some(k => !['id', 'forcar', 'nota', 'lembrada'].includes(k)) ? 1 : 0) };
    if (p.estado !== undefined) { if (!ESTADOS.has(p.estado)) falha('dados', 'estado'); y.estado = p.estado; if (p.estado !== 'feita') { y.valor = null; y.pag = null; } if (p.estado === 'cancelada') y.canceladaPor = 'loja'; else if (x.estado === 'cancelada') { delete y.canceladaPor; delete y.emCima; if (y.evento?.t === 'cancelou') delete y.evento; } }
    if (p.servico !== undefined) { const s = serv(c, p.servico) || falha('dados', 'servico'); y.servico = s.id; y.dur = s.dur; }
    if (p.dia !== undefined) y.dia = ehDia(p.dia) ? p.dia : falha('dados', 'hora'); if (p.min !== undefined) y.min = inteiro(p.min, 0, 1439) ? p.min : falha('dados', 'hora');
    if (p.dur !== undefined) y.dur = inteiro(p.dur, 5, 480) ? p.dur : falha('dados', 'dur'); if (p.barbeiro !== undefined) { y.barbeiro = p.barbeiro; if (p.barbeiro !== x.barbeiro) y.aEscolha = false; }
    if (p.valor !== undefined && y.estado === 'feita') y.valor = p.valor === null ? null : inteiro(p.valor, 0, 1e6) ? p.valor : falha('dados', 'valor'); if (p.pag !== undefined && y.estado === 'feita') y.pag = p.pag === null ? null : PAGS.has(p.pag) ? p.pag : falha('dados', 'pag');
    if (y.pag === 'oferta') { y.valor = 0; if (x.pag !== 'oferta' && (!y.cliente || carimbos(y.cliente).atuais < c.cartao.carimbos)) falha('carimbos', 'pag'); if (x.pag !== 'oferta') y.custo = c.cartao.carimbos; } else delete y.custo;
    if (p.nota !== undefined) y.nota = texto(p.nota, 300); if (p.lembrada !== undefined) y.lembrada = !!p.lembrada;
    const mexe = y.dia !== x.dia || y.min !== x.min || y.dur !== x.dur || y.barbeiro !== x.barbeiro || (OCUPA.has(y.estado) && !OCUPA.has(x.estado));
    if (mexe && OCUPA.has(y.estado)) cabe(c, y, p.forcar === true); if (y.dia !== x.dia || y.min !== x.min) y.lembrada = false;
    repo.poeMarc(y); return comCliente(y);
  });
  const bloquear = p => repo.tx(() => {
    const c = repo.cfg(); if (p.barbeiro && !barb(c, p.barbeiro)) falha('dados', 'barbeiro'); if (!ehDia(p.dia)) falha('dados', 'dia'); const ate = ehDia(p.ate) && p.ate > p.dia ? p.ate : p.dia; if (dias(p.dia, ate) > 60) falha('dados', 'ate');
    const r = [], conf = []; for (let d = p.dia; d <= ate; d = mais(d, 1)) {
      const h = horasDe(c, d); if (!h && p.diaInteiro) continue; const min = p.diaInteiro ? 0 : p.min, dur = p.diaInteiro ? 1440 : p.dur; if (!inteiro(min, 0, 1439) || !inteiro(dur, 5, 1440) || min + dur > 1440) falha('dados', 'hora');
      conf.push(...repo.marcs(d, d).filter(x => (!p.barbeiro || x.barbeiro === p.barbeiro) && (x.estado === 'marcada' || x.estado === 'chegou') && cruza(min, dur, x.min, x.dur)));
      r.push({ id: id(8), dia: d, min, dur, barbeiro: p.barbeiro || null, motivo: texto(p.motivo, 60) || 'Reservado' });
    }
    if (conf.length && p.forcar !== true) falha('ocupada', 'hora'); r.forEach(b => repo.poeBloq(b)); return { criados: r.length, ids: r.map(b => b.id), marcs: conf.map(comCliente) };
  });
  /* barbeiro doente: cada cliente passa para quem estiver livre à mesma hora */
  const passar = ({ ids }) => repo.tx(() => { const c = repo.cfg(), foi = [], ficou = []; for (const i of (Array.isArray(ids) ? ids : []).slice(0, 200)) { const x = repo.marc(i); if (!x || (x.estado !== 'marcada' && x.estado !== 'chegou')) continue; const h = horasDe(c, x.dia), M = repo.marcs(x.dia, x.dia), B = repo.bloqs(x.dia, x.dia), l = !dentro(h, x.min, x.dur) ? [] : c.equipa.filter(e => e.id !== x.barbeiro && trabalha(e, x.dia) && !pausa(e, x.min, x.dur) && vago(M, B, e.id, x.min, x.dur, x.id)).map(e => e.id); if (!l.length) { ficou.push(comCliente(x)); continue; } const y = { ...x, barbeiro: escolhe(M, l), v: (x.v || 0) + 1 }; repo.poeMarc(y); foi.push(comCliente(y)); } return { foi, ficou }; });
  const desbloquear = p => repo.tx(() => { (Array.isArray(p.ids) ? p.ids.slice(0, 80) : [p.id]).forEach(i => repo.tiraBloq(String(i))); return {}; });

  const resumoCliente = (c, l = repo.doCliente(c.id)) => { const n = agora(), feitas = l.filter(x => x.estado === 'feita').sort((a, b) => b.dia.localeCompare(a.dia)), prox = l.filter(x => x.estado === 'marcada' && x.dia >= n.dia).sort((a, b) => a.dia.localeCompare(b.dia) || a.min - b.min)[0]; const conta = k => { const o = {}; feitas.forEach(x => o[x[k]] = (o[x[k]] || 0) + 1); return Object.entries(o).sort((a, b) => b[1] - a[1])[0]?.[0] || null; };
    return { ...c, visitas: feitas.length, faltas: l.filter(x => x.estado === 'faltou').length, ultima: feitas[0]?.dia || null, haDias: feitas[0] ? dias(feitas[0].dia, n.dia) : null, proxima: prox ? { dia: prox.dia, min: prox.min } : null, gasto: feitas.reduce((s, x) => s + (x.valor || 0), 0), servico: conta('servico'), barbeiro: conta('barbeiro'), carimbos: carimbos(c.id).atuais }; };
  const clientes = ({ q = '', filtro = 'todos' } = {}) => {
    const c = repo.cfg(), limpo = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), t = limpo(q).trim(), dig = t.replace(/\D/g, ''); let l = repo.clientes().filter(x => !t || limpo(x.nome).includes(t) || (dig.length >= 3 && x.tel.includes(dig))).map(x => resumoCliente(x));
    const voltar = x => x.haDias !== null && x.haDias >= c.regras.semanasRegresso * 7 && !x.proxima; const nVoltar = l.filter(voltar).length; if (filtro === 'voltar') l = l.filter(voltar).sort((a, b) => a.haDias - b.haDias); else l.sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
    return { total: l.length, voltar: nVoltar, lista: l.slice(0, 300) };
  };
  const cliente = ({ id: i }) => { const c = repo.cliente(i) || falha('nao-existe'), l = repo.doCliente(i); return { ...resumoCliente(c, l), historico: l.sort((a, b) => b.dia.localeCompare(a.dia) || b.min - a.min).slice(0, 60).map(({ id, dia, min, servico, barbeiro, estado, valor, pag }) => ({ id, dia, min, servico, barbeiro, estado, valor, pag })) }; };
  const guardarCliente = p => repo.tx(() => { const c = repo.cliente(p.id) || falha('nao-existe'), y = { ...c }; if (p.nome !== undefined) y.nome = texto(p.nome, 60) || falha('dados', 'nome'); if (p.nota !== undefined) y.nota = texto(p.nota, 500); if (p.tel !== undefined) { y.tel = p.tel ? telefone(p.tel) || falha('dados', 'tel') : ''; const o = y.tel && repo.porTel(y.tel); if (o && o.id !== y.id) falha('repetido', 'tel'); } if (p.avisos !== undefined) { y.avisos = p.avisos === true; y.avisosDia = agora().dia; } if (p.avisado) y.avisadoDia = agora().dia; repo.poeCliente(y); return cliente({ id: y.id }); });
  /* direito ao apagamento: sai o nome, o telemóvel e as notas; ficam só os números para as contas baterem certo */
  const esquece = i => { for (const x of repo.doCliente(i)) repo.poeMarc({ ...x, cliente: null, nome: 'Cliente apagado', nota: '', token: id(16), pedido: null, ...(x.estado === 'marcada' ? { estado: 'cancelada', canceladaPor: 'loja' } : {}) }); repo.tiraCliente(i); };
  const apagarCliente = ({ id: i }) => repo.tx(() => { repo.cliente(i) || falha('nao-existe'); esquece(i); return {}; });
  const limparAntigos = () => repo.tx(() => { const c = repo.cfg(), lim = mais(agora().dia, -Math.round(c.regras.mesesGuardar * 30.5)); let n = 0; for (const x of repo.clientes()) { const u = repo.doCliente(x.id).reduce((a, y) => y.dia > a ? y.dia : a, x.criado || ''); if (u < lim) { esquece(x.id); n++; } } for (const x of repo.marcs('0000-01-01', lim)) if (!x.cliente && x.nome !== 'Cliente apagado') repo.poeMarc({ ...x, nome: 'Cliente apagado', nota: '' }); return { apagados: n }; });

  const contas = ({ de, ate }) => {
    if (!ehDia(de) || !ehDia(ate) || de > ate || dias(de, ate) > 400) falha('dados', 'dia'); const c = repo.cfg(), l = repo.marcs(de, ate), f = l.filter(x => x.estado === 'feita'), soma = a => a.reduce((s, x) => s + (x.valor || 0), 0);
    const por = (k, nomes) => { const o = {}; f.forEach(x => { const y = o[x[k] ?? ''] ??= { id: x[k] ?? '', n: 0, valor: 0 }; y.n++; y.valor += x.valor || 0; }); return Object.values(o).map(x => ({ ...x, nome: nomes(x.id) })).sort((a, b) => b.valor - a.valor || b.n - a.n); };
    const porDia = []; for (let d = de; d <= ate; d = mais(d, 1)) { const x = f.filter(y => y.dia === d); porDia.push({ dia: d, n: x.length, valor: soma(x), aberto: !!horasDe(c, d) }); }
    return { de, ate, recebido: soma(f), visitas: f.length, porVir: l.filter(x => x.estado === 'marcada' || x.estado === 'chegou').length, faltas: l.filter(x => x.estado === 'faltou').length, canceladas: l.filter(x => x.estado === 'cancelada').length, semValor: f.filter(x => x.valor === null).length, online: l.filter(x => x.origem === 'site' && x.estado !== 'cancelada').length, total: l.filter(x => x.estado !== 'cancelada').length, porDia, pag: por('pag', x => x), equipa: por('barbeiro', x => barb(c, x)?.nome || 'Outro'), servicos: por('servico', x => serv(c, x)?.nome.pt || 'Outro') };
  };
  /* ---------- Gestão: o que entra, o que sai, o que fica, e o stock. Dinheiro em cêntimos, contado no dia em que se move ---------- */
  const SAIDAS = ['stock', 'renda', 'pessoal', 'contas', 'material', 'impostos', 'publicidade', 'outra'], ENTRADAS = ['venda', 'outra'];
  const gestao = ({ de, ate }) => {
    if (!ehDia(de) || !ehDia(ate) || de > ate || dias(de, ate) > 400) falha('dados', 'dia'); const f = repo.marcs(de, ate).filter(x => x.estado === 'feita'), mv = repo.movs(de, ate), s = a => a.reduce((t, x) => t + (x.valor || 0), 0);
    const ent = mv.filter(x => x.tipo === 'entrada'), sai = mv.filter(x => x.tipo === 'saida'), servicos = s(f), produtos = s(ent.filter(x => x.cat === 'venda')), outras = s(ent) - produtos, saidas = s(sai), entradas = servicos + produtos + outras;
    const cat = {}; for (const x of sai) cat[x.cat] = (cat[x.cat] || 0) + x.valor; const porDia = []; for (let d = de; d <= ate; d = mais(d, 1)) porDia.push({ dia: d, entrou: s(f.filter(x => x.dia === d)) + s(ent.filter(x => x.dia === d)), saiu: s(sai.filter(x => x.dia === d)) });
    return { de, ate, entradas, saidas, lucro: entradas - saidas, servicos, produtos, outras, cats: Object.entries(cat).map(([id, valor]) => ({ id, valor })).sort((a, b) => b.valor - a.valor), porDia, movs: mv.sort((a, b) => b.dia.localeCompare(a.dia) || (b.em || 0) - (a.em || 0)) };
  };
  const lancar = p => repo.tx(() => { const saida = p.tipo === 'saida'; if (!saida && p.tipo !== 'entrada') falha('dados', 'tipo'); if (!inteiro(p.valor, 1, 1e8)) falha('dados', 'valor'); if (!ehDia(p.dia)) falha('dados', 'dia'); const x = { id: id(8), tipo: p.tipo, cat: (saida ? SAIDAS : ENTRADAS).includes(p.cat) ? p.cat : 'outra', desc: texto(p.desc, 80), valor: p.valor, dia: p.dia, pag: PAGS.has(p.pag) && p.pag !== 'oferta' ? p.pag : null, em: Date.now() }; repo.poeMov(x); return x; });
  /* apagar uma compra ou venda de produto devolve a quantidade ao que estava */
  const apagarMov = ({ id: i }) => repo.tx(() => { const x = repo.mov(i) || falha('nao-existe'); if (x.produto) { const p = repo.produto(x.produto); if (p) repo.poeProduto({ ...p, qtd: Math.max(0, p.qtd - x.qtd) }); } repo.tiraMov(x.id); return {}; });
  const estoque = () => repo.produtos().filter(x => x.ativo !== false).sort((a, b) => (b.qtd <= b.min) - (a.qtd <= a.min) || a.nome.localeCompare(b.nome, 'pt'));
  const guardarProduto = p => repo.tx(() => { const a = p.id ? repo.produto(p.id) || falha('nao-existe') : { id: id(8), qtd: inteiro(p.qtd ?? 0, 0, 1e5) ? p.qtd ?? 0 : falha('dados', 'qtd') }, din = (v, k) => v === null || v === undefined ? null : inteiro(v, 0, 1e7) ? v : falha('dados', k); const x = { ...a, nome: texto(p.nome ?? a.nome, 60) || falha('dados', 'nome'), min: inteiro(p.min ?? a.min ?? 0, 0, 1e5) ? p.min ?? a.min ?? 0 : falha('dados', 'min'), custo: p.custo === undefined ? a.custo ?? null : din(p.custo, 'custo'), preco: p.preco === undefined ? a.preco ?? null : din(p.preco, 'preco'), ativo: p.ativo !== false }; repo.poeProduto(x); return x; });
  /* compra soma e regista a saída; venda tira e regista a entrada; uso só tira; acerto diz quantos há de verdade */
  const mexerProduto = p => repo.tx(() => {
    const x = repo.produto(p.id) || falha('nao-existe'), n = p.qtd; if (!inteiro(n, p.tipo === 'acerto' ? 0 : 1, 1e5)) falha('dados', 'qtd'); if (!['compra', 'venda', 'uso', 'acerto'].includes(p.tipo)) falha('dados', 'tipo');
    const tira = p.tipo === 'venda' || p.tipo === 'uso'; if (tira && n > x.qtd) falha('stock', 'qtd'); const y = { ...x, qtd: p.tipo === 'acerto' ? n : tira ? x.qtd - n : x.qtd + n };
    if (p.tipo === 'compra' || p.tipo === 'venda') { if (!inteiro(p.valor, 0, 1e8)) falha('dados', 'valor'); if (p.valor) repo.poeMov({ id: id(8), tipo: p.tipo === 'compra' ? 'saida' : 'entrada', cat: p.tipo === 'compra' ? 'stock' : 'venda', desc: `${n} x ${x.nome}`, valor: p.valor, dia: agora().dia, pag: PAGS.has(p.pag) && p.pag !== 'oferta' ? p.pag : null, produto: x.id, qtd: p.tipo === 'compra' ? n : -n, em: Date.now() }); if (p.tipo === 'compra') y.custo = Math.round(p.valor / n) || x.custo; }
    repo.poeProduto(y); return y;
  });
  const loja = () => repo.cfg();
  const valida = c => {
    const par = h => h === null || (Array.isArray(h) && (h.length === 2 || h.length === 4) && h.every(ehHora) && h.every((x, i) => !i || m(h[i - 1]) < m(x))), r = {}; const usa = new Set();
    r.horario = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(d => [d, par(c.horario?.[d] ?? null) ? c.horario[d] ?? null : falha('dados', 'horario')]));
    r.excecoes = Object.fromEntries(Object.entries(c.excecoes || {}).slice(0, 400).map(([d, h]) => [ehDia(d) ? d : falha('dados', 'excecoes'), par(h) ? h : falha('dados', 'excecoes')]));
    const ident = x => { const i = /^[a-z0-9-]{1,40}$/.test(x || '') && !['__proto__', 'constructor'].includes(x) ? x : falha('dados', 'id'); if (usa.has(i)) falha('dados', 'id'); usa.add(i); return i; };
    r.servicos = (c.servicos || []).slice(0, 30).map(s => ({ id: ident(s.id), nome: { pt: texto(s.nome?.pt, 40) || falha('dados', 'servicos'), en: texto(s.nome?.en, 40) || texto(s.nome?.pt, 40) }, dur: inteiro(s.dur, 5, 480) ? s.dur : falha('dados', 'servicos'), preco: s.preco === null || s.preco === undefined ? null : inteiro(s.preco, 0, 1e6) ? s.preco : falha('dados', 'servicos'), ativo: s.ativo !== false })); usa.clear();
    r.equipa = (c.equipa || []).slice(0, 30).map(e => ({ id: ident(e.id), nome: texto(e.nome, 40) || falha('dados', 'equipa'), cor: /^#[0-9a-f]{6}$/i.test(e.cor || '') ? e.cor : '#1F6B4C', folgas: [...new Set((e.folgas || []).filter(x => inteiro(x, 0, 6)))], pausa: e.pausa ? (par(e.pausa) ? e.pausa : falha('dados', 'equipa')) : null, turno: e.turno ? (par(e.turno) ? e.turno : falha('dados', 'equipa')) : null, ativo: e.ativo !== false }));
    if (!r.servicos.some(s => s.ativo)) falha('dados', 'servicos'); if (!r.equipa.some(e => e.ativo)) falha('dados', 'equipa');
    const g = c.regras || {}, lim = (k, a, b) => inteiro(g[k], a, b) ? g[k] : falha('dados', k); r.regras = { intervalo: lim('intervalo', 5, 120), antecedencia: lim('antecedencia', 0, 10080), diasVisiveis: lim('diasVisiveis', 1, 60), limiteAlterar: lim('limiteAlterar', 0, 10080), maxPorCliente: lim('maxPorCliente', 1, 20), semanasRegresso: lim('semanasRegresso', 1, 52), mesesGuardar: lim('mesesGuardar', 3, 60), pausado: g.pausado === true };
    r.cartao = { ativo: c.cartao?.ativo === true, carimbos: inteiro(c.cartao?.carimbos, 2, 20) ? c.cartao.carimbos : falha('dados', 'cartao'), oferta: texto(c.cartao?.oferta, 80) };
    return r;
  };
  const guardarLoja = ({ cfg }) => repo.tx(() => {
    const velho = repo.cfg(), n = agora(); if ((cfg?.v || 0) !== (velho.v || 0)) falha('mudou'); const c = valida(cfg || {}); c.v = (velho.v || 0) + 1;
    for (const [k, l] of [['servicos', velho.servicos], ['equipa', velho.equipa]]) for (const x of l) if (!c[k].some(y => y.id === x.id)) c[k].push({ ...x, ativo: false });
    repo.cfg(c);
    const fora = repo.marcs(n.dia, mais(n.dia, 366)).filter(x => { if (x.estado !== 'marcada' || (x.dia === n.dia && x.min < n.min)) return false; const h = horasDe(c, x.dia), e = barb(c, x.barbeiro); return !dentro(h, x.min, x.dur) || !e || !trabalha(e, x.dia) || pausa(e, x.min, x.dur); });
    return { cfg: c, fora: fora.map(comCliente) };
  });
  const exportar = () => { const c = repo.cfg(), q = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }; const l = [['Dia', 'Hora', 'Barbeiro', 'Serviço', 'Cliente', 'Telemóvel', 'Estado', 'Valor (€)', 'Pagamento', 'Origem']]; for (const x of repo.marcs('0000-01-01', '9999-12-31').sort((a, b) => a.dia.localeCompare(b.dia) || a.min - b.min)) l.push([x.dia, hh(x.min), barb(c, x.barbeiro)?.nome, serv(c, x.servico)?.nome.pt, x.nome, repo.cliente(x.cliente)?.tel, x.estado, x.valor === null ? '' : (x.valor / 100).toFixed(2).replace('.', ','), x.pag, x.origem]); return { csv: '\ufeff' + l.map(r => r.map(q).join(';')).join('\r\n') }; };

  return { publico: { info, vagas: ({ servico, barbeiro, de, dias } = {}) => vagas({ servico, barbeiro, de, dias }), proximas, marcar, ver, vagasDe, alterar, cancelar, pararAvisos }, painel: { agenda: agendaDia, vagasLoja: ({ servico, barbeiro, de, dias, menos, dur }) => vagas({ servico, barbeiro, de, dias, menos, dur: inteiro(dur, 5, 480) ? dur : undefined, interno: true }), criar, mudar, passar, bloquear, desbloquear, clientes, cliente, guardarCliente, apagarCliente, contas, gestao, lancar, apagarMov, estoque, guardarProduto, mexerProduto, loja, guardarLoja, exportar }, manutencao: { limparAntigos, valida } };
}

/* Primeira configuração da loja, a partir de dados.json */
const cfgInicial = D => ({ horario: D.horario, excecoes: D.excecoes, servicos: D.servicos.map(s => ({ id: s.id, nome: { pt: s.pt[0], en: s.en[0] }, dur: s.dur || 30, preco: s.preco ?? null, ativo: true })), equipa: D.equipa.map(e => ({ id: e.id, nome: e.nome, cor: e.cor, folgas: e.folgas || [], pausa: e.pausa || null, ativo: true })), regras: { ...D.regras }, cartao: { ...D.cartao } });

/* Repositório em memória, com cópia no navegador quando ele deixa. Serve a demonstração e os testes. */
function repoMemoria({ ler = () => null, gravar = () => {}, cfg }) {
  let E = ler() || { cfg, marcs: {}, bloqs: {}, clientes: {} }, em = 0; const caixa = k => E[k] ??= {}; const V = o => Object.values(o), cop = x => x && structuredClone(x), g = () => { if (!em) gravar(E); };
  return { estado: () => E, repoe: e => { E = e; gravar(E); }, recarrega: () => { E = ler() || E; },
    tx: f => { if (em) return f(); const antes = structuredClone(E); em++; try { const r = f(); em--; gravar(E); return r; } catch (e) { em = 0; E = antes; throw e; } },
    cfg: v => { if (v) { E.cfg = cop(v); g(); } return cop(E.cfg); },
    marcs: (a, b) => V(E.marcs).filter(x => x.dia >= a && x.dia <= b).map(cop), marc: i => cop(E.marcs[i]), porToken: t => cop(V(E.marcs).find(x => x.token === t)), porPedido: p => cop(V(E.marcs).find(x => x.pedido === p)), poeMarc: x => { E.marcs[x.id] = cop(x); g(); }, doCliente: c => c ? V(E.marcs).filter(x => x.cliente === c).map(cop) : [],
    bloqs: (a, b) => V(E.bloqs).filter(x => x.dia >= a && x.dia <= b).map(cop), poeBloq: x => { E.bloqs[x.id] = cop(x); g(); }, tiraBloq: i => { delete E.bloqs[i]; g(); },
    cliente: i => i ? cop(E.clientes[i]) : undefined, porTel: t => cop(V(E.clientes).find(x => x.tel === t)), poeCliente: x => { E.clientes[x.id] = cop(x); g(); }, tiraCliente: i => { delete E.clientes[i]; g(); }, clientes: () => V(E.clientes).map(cop),
    movs: (a, b) => V(caixa('movs')).filter(x => x.dia >= a && x.dia <= b).map(cop), mov: i => cop(caixa('movs')[i]), poeMov: x => { caixa('movs')[x.id] = cop(x); g(); }, tiraMov: i => { delete caixa('movs')[i]; g(); }, produtos: () => V(caixa('produtos')).map(cop), produto: i => cop(caixa('produtos')[i]), poeProduto: x => { caixa('produtos')[x.id] = cop(x); g(); } };
}
globalThis.Nucleo = { turnos, dentro, criarAgenda, repoMemoria, cfgInicial, Falha, telefone, lisboa, m, hh, mais, sem, dias, id, ehDia };
}
