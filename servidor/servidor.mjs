// Site oficial + agenda. Uso: node servidor/servidor.mjs   (ver LEIA-ME.md)
import { createServer } from 'node:http';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { randomInt, createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join, dirname, extname, relative, sep } from 'node:path';
import '../src/nucleo.js';
import { abreBase } from './base.mjs';
import { gera } from '../build.mjs';

const N = globalThis.Nucleo, RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const TIPO = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.webmanifest': 'application/manifest+json' };
const SEG = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'permissions-policy': 'camera=(), microphone=(), geolocation=()', 'content-security-policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.bunny.net; font-src https://fonts.bunny.net; frame-src https://www.google.com; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'" };

const SO_DONO = new Set(['contas', 'guardarLoja', 'exportar', 'apagarCliente']);

export function cria({ ficheiro = join(RAIZ, 'dados/agenda.db'), pasta = join(RAIZ, 'oficial'), agora, codigo, proxy = false, seguro = false, copias = true } = {}) {
  const D = JSON.parse(readFileSync(join(RAIZ, 'src/dados.json'), 'utf8')), inicial = N.cfgInicial(D); inicial.cartao.ativo = false; /* o cartão só liga quando a loja decidir a oferta */ const B = abreBase(ficheiro, inicial), A = N.criarAgenda({ repo: B.repo, ...(agora && { agora }) });
  let F = {};
  const publica = () => { gera({ modo: 'oficial', pasta, cfg: B.repo.cfg() }); const n = {}; for (const f of readdirSync(pasta, { recursive: true, withFileTypes: true })) if (f.isFile()) { const p = join(f.parentPath, f.name), c = readFileSync(p); n['/' + relative(pasta, p).split(sep).join('/')] = { c, t: TIPO[extname(p)] || 'application/octet-stream', e: '"' + createHash('sha1').update(c).digest('base64url') + '"' }; } F = n; };
  publica();
  let novo = null; if (codigo) B.acesso.poe(codigo); else if (!B.acesso.existe()) { novo = Array.from({ length: 12 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[randomInt(31)]).join('').replace(/(.{4})(?!$)/g, '$1-'); B.acesso.poe(novo); }
  const manut = () => { try { if (copias && ficheiro !== ':memory:') B.copia(join(dirname(ficheiro), 'copias')); A.manutencao.limparAntigos(); B.limpaWal(); } catch (e) { console.error('manutenção:', e.message); } }; manut(); const tM = setInterval(manut, 6 * 36e5); tM.unref();

  /* travões simples por endereço */
  const conta = new Map(), trava = (k, max, ms) => { const t = Date.now(), x = conta.get(k); if (!x || x.ate < t) { if (conta.size > 5e4) for (const [a, b] of conta) if (b.ate < t) conta.delete(a); conta.set(k, { n: 1, ate: t + ms }); return true; } return ++x.n <= max; };
  const cheio = (k, max) => { const x = conta.get(k); return !!x && x.ate >= Date.now() && x.n >= max; };
  /* em IPv6 uma pessoa tem milhões de endereços: conta a rede /64 */
  const rede = (ip, n = 4) => { if (!ip?.includes(':') || /^::ffff:\d+\./i.test(ip)) return ip; const [a, b] = ip.split('::'), e = a ? a.split(':') : [], d = b ? b.split(':') : [], g = b === undefined ? e : [...e, ...Array(Math.max(0, 8 - e.length - d.length)).fill('0'), ...d]; return g.slice(0, n).map(x => parseInt(x || '0', 16).toString(16)).join(':') + '::/' + n * 16; };
  const ipDe = q => rede(ipCru(q)), ipCru = q => proxy ? String(q.headers['x-forwarded-for'] || '').split(',').pop().trim() || q.socket.remoteAddress : q.socket.remoteAddress;
  const bolacha = q => /(?:^|;\s*)loja=([0-9a-f]{64})/.exec(q.headers.cookie || '')?.[1];
  const responde = (r, s, o, h = {}) => { const b = JSON.stringify(o); r.writeHead(s, { ...SEG, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...h }); r.end(b); };
  const corpo = q => new Promise((ok, mal) => { let n = 0; const l = []; q.on('data', d => { if ((n += d.length) > 64e3) { mal(new N.Falha('grande')); q.destroy(); } else l.push(d); }); q.on('end', () => { try { const o = JSON.parse(Buffer.concat(l).toString('utf8') || '{}'); ok(o && typeof o === 'object' && !Array.isArray(o) ? o : {}); } catch { mal(new N.Falha('dados')); } }); q.on('error', mal); });
  const cookie = (t, s) => `loja=${t}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${s}${seguro ? '; Secure' : ''}`;

  const api = async (q, r, cam) => {
    const ip = ipDe(q); if (q.method !== 'POST') return responde(r, 405, { erro: 'metodo' });
    if (!/^application\/json/.test(q.headers['content-type'] || '')) return responde(r, 415, { erro: 'tipo' });
    if (q.headers.origin) { let h; try { h = new URL(q.headers.origin).host; } catch {} if (h !== q.headers.host) return responde(r, 403, { erro: 'origem' }); }
    const p = await corpo(q), [, , zona, op] = cam.split('/');
    if (zona === 'publico' && Object.hasOwn(A.publico, op)) {
      if (!trava('g' + ip, 240, 6e4) || (op === 'marcar' && !trava('m' + ip, 12, 36e5)) || (['ver', 'alterar', 'cancelar', 'vagasDe', 'pararAvisos'].includes(op) && !trava('v' + ip, 60, 6e4))) return responde(r, 429, { erro: 'devagar' });
      if (op === 'marcar' && cheio('m*', 120)) return responde(r, 429, { erro: 'devagar' });
      if (op === 'marcar' && p.site) return responde(r, 400, { erro: 'dados' });
      const x = A.publico[op](p); if (op === 'marcar') trava('m*', 120, 36e5); return responde(r, 200, x);
    }
    if (zona === 'entrar') { if (!trava('e' + ip, 8, 9e5) || !trava('E' + rede(ipCru(q), 3), 24, 9e5) || !trava('e*', 60, 9e5)) return responde(r, 429, { erro: 'devagar' }); const papel = ['dono', 'equipa'].find(x => B.acesso.confere(p.codigo, x)); if (!papel) return responde(r, 401, { erro: 'codigo' }); conta.delete('e' + ip); return responde(r, 200, { papel }, { 'set-cookie': cookie(B.acesso.entra(papel, 90), 90 * 86400) }); }
    const papel = B.acesso.papel(bolacha(q)); if (!papel) return responde(r, 401, { erro: 'entrar' }); if (zona === 'quem') return responde(r, 200, { papel });
    if (zona === 'sair') { B.acesso.sai(bolacha(q)); return responde(r, 200, {}, { 'set-cookie': cookie('', 0) }); }
    const dono = papel === 'dono'; if (zona === 'codigo') { if (!dono) return responde(r, 403, { erro: 'dono' }); if (!trava('c' + ip, 8, 9e5)) return responde(r, 429, { erro: 'devagar' }); if (!B.acesso.confere(p.atual, 'dono')) return responde(r, 400, { erro: 'codigo' }); if (typeof p.novo !== 'string' || p.novo.length < 8 || p.novo.length > 200) return responde(r, 400, { erro: 'curto' }); const alvo = p.papel === 'equipa' ? 'equipa' : 'dono'; if (B.acesso.confere(p.novo, alvo === 'dono' ? 'equipa' : 'dono')) return responde(r, 400, { erro: 'igual' }); B.acesso.poe(p.novo, alvo); return alvo === 'equipa' ? responde(r, 200, {}) : responde(r, 200, {}, { 'set-cookie': cookie(B.acesso.entra('dono', 90), 90 * 86400) }); }
    if (zona === 'painel' && Object.hasOwn(A.painel, op)) { if (!dono && SO_DONO.has(op)) return responde(r, 403, { erro: 'dono' }); const x = A.painel[op](p); if (op === 'guardarLoja') publica(); if (op === 'apagarCliente') B.limpaWal(); if (!dono) for (const c of [x, ...(x.lista || [])]) delete c.gasto; return responde(r, 200, x); }
    responde(r, 404, { erro: 'nao-existe' });
  };
  const s = createServer(async (q, r) => {
    try {
      const cam = decodeURIComponent(new URL(q.url, 'http://x').pathname);
      const ics = /^\/api\/calendario\/([0-9a-f]{32})\.ics$/.exec(cam)?.[1]; if (ics && q.method === 'GET') { if (!trava('v' + ipDe(q), 60, 6e4)) return responde(r, 429, { erro: 'devagar' }); const x = A.publico.ver({ token: ics }); r.writeHead(200, { ...SEG, 'content-type': 'text/calendar; charset=utf-8', 'content-disposition': 'attachment; filename="barbairos.ics"', 'cache-control': 'no-store' }); return r.end(calendario(x, D)); }
      if (cam.startsWith('/api/')) return await api(q, r, cam);
      if (q.method !== 'GET' && q.method !== 'HEAD') { r.writeHead(405, SEG); return r.end(); }
      let k = cam.endsWith('/') ? cam + 'index.html' : cam; if (!F[k] && F[k + '.html']) k += '.html'; const f = F[k] || F['/404.html'], ok = !!F[k];
      const h = { ...SEG, 'content-type': f.t, etag: f.e, 'cache-control': /^\/img\//.test(k) ? 'public, max-age=86400' : 'no-cache', ...(k.startsWith('/painel') && { 'x-robots-tag': 'noindex' }), ...(seguro && { 'strict-transport-security': 'max-age=31536000' }) };
      if (ok && q.headers['if-none-match'] === f.e) { r.writeHead(304, h); return r.end(); }
      r.writeHead(ok ? 200 : 404, { ...h, 'content-length': f.c.length }); r.end(q.method === 'HEAD' ? undefined : f.c);
    } catch (e) {
      if (r.headersSent) return r.destroy();
      if (e instanceof N.Falha) return responde(r, { ocupada: 409, fora: 409, tarde: 409, repetido: 409, mudou: 409, pausado: 409, limite: 429, 'nao-existe': 404 }[e.codigo] || 400, { erro: e.codigo, campo: e.campo });
      if (e instanceof URIError) return responde(r, 400, { erro: 'dados' });
      console.error(e); responde(r, 500, { erro: 'interno' });
    }
  });
  s.requestTimeout = 15e3; s.headersTimeout = 1e4;
  return { s, B, A, novo, fecha: () => new Promise(f => { clearInterval(tM); s.close(() => { B.fecha(); f(); }); s.closeAllConnections(); }) };
}

/* hora de Lisboa para UTC, com a mudança de hora incluída */
export const utc = (dia, min) => { const alvo = Date.parse(`${dia}T00:00:00Z`) + min * 6e4; let t = alvo; for (let i = 0; i < 2; i++) { const l = N.lisboa(new Date(t)); t += alvo - (Date.parse(`${l.dia}T00:00:00Z`) + l.min * 6e4); } return new Date(t); };
export const calendario = (x, D) => { const f = d => d.toISOString().replace(/[-:]|\.\d{3}/g, ''), e = s => String(s).replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n'), u = (D.siteUrl || '').replace(/\/$/, ''), dobra = l => { const r = []; let a = ''; for (const c of l) { if (Buffer.byteLength(a + c) > 73) { r.push(a); a = ' '; } a += c; } return [...r, a].join('\r\n'); };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Barbairos//Agenda//PT', 'METHOD:PUBLISH', 'BEGIN:VEVENT', `UID:${x.token}@barbairos`, `DTSTAMP:${f(new Date())}`, `SEQUENCE:${x.v || 0}`, `DTSTART:${f(utc(x.dia, x.min))}`, `DTEND:${f(utc(x.dia, x.min + x.dur))}`, `SUMMARY:${e('Barbairos: ' + x.servicoNome.pt)}`, `LOCATION:${e(`Barbairos, ${D.morada.rua}, ${D.morada.cp} ${D.morada.local}`)}`, `DESCRIPTION:${e(`Com ${x.barbeiroNome}.${u ? `\nMudar ou cancelar: ${u}/#m=${x.token}` : ''}`)}`, ...(x.estado === 'cancelada' ? ['STATUS:CANCELLED'] : ['STATUS:CONFIRMED']), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Barbairos', 'TRIGGER:-PT2H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].map(dobra).join('\r\n'); };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.env.HOST && !['127.0.0.1', 'localhost', '::1'].includes(process.env.HOST) && process.env.HTTPS !== '1') { console.error('Para abrir ao público é preciso HTTPS à frente (ver LEIA-ME.md). Depois arranque com HTTPS=1 PROXY=1.'); process.exit(1); }
  const e = process.env, x = cria({ ...(e.BASE && { ficheiro: e.BASE }), codigo: undefined, proxy: e.PROXY === '1', seguro: e.HTTPS === '1' }), porta = +e.PORT || 8080;
  if (x.novo && existsSync(join(dirname(e.BASE || join(RAIZ, 'dados/agenda.db')), 'copias')) && readdirSync(join(dirname(e.BASE || join(RAIZ, 'dados/agenda.db')), 'copias')).length > 1) console.log('Atenção: a agenda começou vazia, mas há cópias em copias/. Se queria repor uma, pare já o servidor e siga o LEIA-ME.md.\n');
  if (x.novo) console.log(`Código de acesso da loja (só aparece esta vez): ${x.novo}\n`);
  x.s.on('error', er => { console.error(er.code === 'EADDRINUSE' ? `A porta ${porta} já está ocupada. Arranque com outra: PORT=${porta + 1} node servidor/servidor.mjs` : er.message); process.exit(1); });
  x.s.listen(porta, e.HOST || '127.0.0.1', () => { console.log(`Site:   http://localhost:${porta}/\nPainel: http://localhost:${porta}/painel.html`); });
  for (const g of ['SIGINT', 'SIGTERM']) process.on(g, () => x.fecha().then(() => process.exit(0)));
}
