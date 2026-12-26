/* Só na proposta: clientes, telemóveis e valores INVENTADOS para o painel não aparecer vazio.
   Os números começam por 900, gama que não é atribuída a telemóveis em Portugal. */
globalThis.semente = (cfg, N) => {
  let s = 20261226; const al = () => ((s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0, ((s ^ s >>> 14) >>> 0) / 4294967296)), um = l => l[al() * l.length | 0];
  const P = 'Rui André Tiago Miguel João Nuno Bruno Diogo Hugo Duarte Gonçalo Ricardo Luís Paulo Filipe Vasco Tomás Simão Rafael Daniel Marco Sérgio Henrique Afonso Martim David Ivo Carlos Artur Leonor'.split(' '), U = 'Almeida Bastos Correia Dias Esteves Faria Guerra Henriques Lopes Matos Neves Oliveira Pinto Ramos Santos Teles Vaz Xavier Moura Reis'.split(' ');
  const n = N.lisboa(), E = { dia: n.dia, cfg, marcs: {}, bloqs: {}, clientes: {} }, C = [], V = { corte: 1500, barba: 1000, ritual: 2500, 'corte-barba': 2200, miudos: 1200 }, notas = ['Pente 2 dos lados, tesoura em cima.', 'Prefere silêncio. Levou o Julian Barnes.', 'Risco à esquerda, não usar gel.', 'Vem sempre com o filho.'];
  let q = 0; const usados = new Set(); while (C.length < 110) { const nome = `${um(P)} ${um(U)}`; if (usados.has(nome)) continue; usados.add(nome); const i = C.length, c = { id: 'ex' + String(i).padStart(14, '0'), nome, tel: '+351900000' + String(100 + i), nota: i % 9 === 0 ? notas[(i / 9 | 0) % 4] : '', avisos: al() < .6, criado: N.mais(n.dia, -70) }; C.push({ c, ritmo: 21 + (al() * 21 | 0), b: cfg.equipa[i % cfg.equipa.length].id, s: al() < .55 ? 'corte' : um(['corte-barba', 'barba', 'ritual', 'miudos', 'corte-barba']), prox: N.mais(n.dia, -63 + (al() * 40 | 0)), para: al() < .16 }); E.clientes[c.id] = c; }
  const horas = d => d in cfg.excecoes ? cfg.excecoes[d] : cfg.horario[N.sem(d)];
  for (let k = -63; k <= 12; k++) {
    const d = N.mais(n.dia, k), h = horas(d); if (!h) continue; const a = N.m(h[0]), f = N.m(h[1]), oc = [];
    const poe = (x, extra = {}) => { const sv = cfg.servicos.find(y => y.id === x.s) || cfg.servicos[0]; for (let t = 0; t < 14; t++) { const min = a + (al() * ((f - a - sv.dur) / 30 + 1) | 0) * 30, b = t < 8 ? x.b : um(cfg.equipa).id; if (oc.some(y => y.b === b && y.min < min + sv.dur && min < y.min + y.dur)) continue; oc.push({ b, min, dur: sv.dur });
      const passou = d < n.dia || (d === n.dia && min + sv.dur <= n.min), agora = d === n.dia && min <= n.min && !passou, falta = passou && al() < .045, i = 'ex' + String(q++).padStart(14, '0');
      E.marcs[i] = { id: i, token: N.id(16), pedido: null, dia: d, min, dur: sv.dur, servico: sv.id, barbeiro: b, aEscolha: al() < .3, cliente: x.c.id, nome: x.c.nome, estado: falta ? 'faltou' : passou ? 'feita' : agora ? 'chegou' : 'marcada', valor: passou && !falta ? V[sv.id] ?? 1500 : null, pag: passou && !falta ? um(['mbway', 'mbway', 'mbway', 'cartao', 'cartao', 'dinheiro']) : null, origem: al() < .7 ? 'site' : 'balcao', nota: '', troca: al() < .12, lembrada: false, criada: N.mais(n.dia, -9) + ' 12:00', exemplo: true, ...extra }; return true; } };
    for (const x of C) if (x.prox <= d && !(x.para && k > -38)) { if (k > 0 && al() < .35) { x.prox = N.mais(d, 7 + (al() * 20 | 0)); continue; } poe(x); x.prox = N.mais(d, x.ritmo); }
    for (let j = 0, m = k > 6 ? 3 : k > 0 ? 18 - 2 * k : 11; j < m; j++) poe(C[al() * C.length | 0]);
  }
  Object.values(E.marcs).filter(x => x.estado === 'marcada' && x.dia > n.dia && x.origem === 'site').slice(0, 3).forEach((x, i) => { x.criada = `${n.dia} 0${7 + i}:1${i}`; x.evento = i === 2 ? { t: 'mudou', em: Date.now() - 9e5 } : { t: 'nova', em: Date.now() - 36e5 * (i + 1) }; });
  const am = Array.from({ length: 9 }, (_, i) => N.mais(n.dia, i)).find(horas); if (am) E.bloqs.ex1 = { id: 'ex1', dia: am, min: 780, dur: 60, barbeiro: cfg.equipa[0].id, motivo: 'Almoço', exemplo: true };
  if (am) for (const x of Object.values(E.marcs)) if (x.dia === am && x.barbeiro === cfg.equipa[0].id && x.min < 840 && x.min + x.dur > 780) delete E.marcs[x.id];
  return E;
};
