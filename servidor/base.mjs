// Base de dados SQLite (incluída no Node 22.13 ou mais recente). Um só ficheiro, sem instalar nada.
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { mkdirSync, readdirSync, rmSync, chmodSync, existsSync, openSync, closeSync } from 'node:fs';
import { dirname, join } from 'node:path';

export function abreBase(ficheiro, cfgInicial) {
  if (ficheiro !== ':memory:') mkdirSync(dirname(ficheiro), { recursive: true, mode: 0o700 });
  if (ficheiro !== ':memory:') { closeSync(openSync(ficheiro, 'a', 0o600)); for (const x of ['', '-wal', '-shm']) try { chmodSync(ficheiro + x, 0o600); } catch {} } /* o -wal e o -shm herdam as permissões */
  const db = new DatabaseSync(ficheiro);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=4000; PRAGMA secure_delete=ON;
    CREATE TABLE IF NOT EXISTS geral(k TEXT PRIMARY KEY, v TEXT NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS marcacao(id TEXT PRIMARY KEY, token TEXT UNIQUE NOT NULL, pedido TEXT UNIQUE, dia TEXT NOT NULL, cliente TEXT, j TEXT NOT NULL) STRICT;
    CREATE INDEX IF NOT EXISTS i_dia ON marcacao(dia); CREATE INDEX IF NOT EXISTS i_cliente ON marcacao(cliente);
    CREATE TABLE IF NOT EXISTS bloqueio(id TEXT PRIMARY KEY, dia TEXT NOT NULL, j TEXT NOT NULL) STRICT; CREATE INDEX IF NOT EXISTS i_bdia ON bloqueio(dia);
    CREATE TABLE IF NOT EXISTS cliente(id TEXT PRIMARY KEY, tel TEXT, j TEXT NOT NULL) STRICT; CREATE UNIQUE INDEX IF NOT EXISTS i_tel ON cliente(tel) WHERE tel <> '';
    CREATE TABLE IF NOT EXISTS sessao(h TEXT PRIMARY KEY, ate INTEGER NOT NULL, papel TEXT NOT NULL) STRICT;`);
  const q = {}, p = s => q[s] ??= db.prepare(s), J = r => r ? JSON.parse(r.j) : undefined, L = r => r.map(J);
  const geral = (k, v) => v === undefined ? p('SELECT v FROM geral WHERE k=?').get(k)?.v : void p('INSERT INTO geral VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k, v);
  if (!geral('cfg')) geral('cfg', JSON.stringify(cfgInicial));
  let em = 0;
  const repo = {
    tx: f => { if (em) return f(); db.exec('BEGIN IMMEDIATE'); em = 1; try { const r = f(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } finally { em = 0; } },
    cfg: v => v ? (geral('cfg', JSON.stringify(v)), v) : JSON.parse(geral('cfg')),
    marcs: (a, b) => L(p('SELECT j FROM marcacao WHERE dia BETWEEN ? AND ?').all(a, b)), marc: i => J(p('SELECT j FROM marcacao WHERE id=?').get(String(i))),
    porToken: t => J(p('SELECT j FROM marcacao WHERE token=?').get(t)), porPedido: t => J(p('SELECT j FROM marcacao WHERE pedido=?').get(t)),
    poeMarc: x => void p('INSERT INTO marcacao VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET token=excluded.token,pedido=excluded.pedido,dia=excluded.dia,cliente=excluded.cliente,j=excluded.j').run(x.id, x.token, x.pedido ?? null, x.dia, x.cliente ?? null, JSON.stringify(x)),
    doCliente: c => c ? L(p('SELECT j FROM marcacao WHERE cliente=?').all(c)) : [],
    bloqs: (a, b) => L(p('SELECT j FROM bloqueio WHERE dia BETWEEN ? AND ?').all(a, b)), poeBloq: x => void p('INSERT INTO bloqueio VALUES(?,?,?)').run(x.id, x.dia, JSON.stringify(x)), tiraBloq: i => void p('DELETE FROM bloqueio WHERE id=?').run(i),
    cliente: i => i ? J(p('SELECT j FROM cliente WHERE id=?').get(String(i))) : undefined, porTel: t => J(p('SELECT j FROM cliente WHERE tel=?').get(t)), clientes: () => L(p('SELECT j FROM cliente').all()),
    poeCliente: x => void p('INSERT INTO cliente VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET tel=excluded.tel,j=excluded.j').run(x.id, x.tel || '', JSON.stringify(x)), tiraCliente: i => void p('DELETE FROM cliente WHERE id=?').run(i)
  };
  /* acesso da loja: o código nunca fica guardado, só o resultado do scrypt */
  const hash = (c, s) => scryptSync(c.normalize('NFKC'), s, 32), sha = t => createHash('sha256').update(t).digest('hex');
  const acesso = {
    existe: () => !!geral('acesso-dono'),
    poe: (c, papel = 'dono') => { const s = randomBytes(16); geral('acesso-' + papel, JSON.stringify({ s: s.toString('hex'), h: hash(c, s).toString('hex') })); p(papel === 'dono' ? 'DELETE FROM sessao' : "DELETE FROM sessao WHERE papel='equipa'").run(); },
    confere: (c, papel) => { const a = JSON.parse(geral('acesso-' + papel) || 'null'); return !!a && typeof c === 'string' && c.length <= 200 && timingSafeEqual(hash(c, Buffer.from(a.s, 'hex')), Buffer.from(a.h, 'hex')); },
    entra: (papel, dias) => { const t = randomBytes(32).toString('hex'); p('DELETE FROM sessao WHERE ate<?').run(Date.now()); p('INSERT INTO sessao VALUES(?,?,?)').run(sha(t), Date.now() + dias * 864e5, papel); return t; },
    papel: t => t ? p('SELECT papel FROM sessao WHERE h=? AND ate>?').get(sha(t), Date.now())?.papel : undefined, sai: t => void p('DELETE FROM sessao WHERE h=?').run(sha(t || ''))
  };
  const copia = (pasta, guarda = 14) => { mkdirSync(pasta, { recursive: true, mode: 0o700 }); const f = join(pasta, `agenda-${new Date().toISOString().slice(0, 10)}.db`); if (existsSync(f)) return f; p('VACUUM INTO ?').run(f); try { chmodSync(f, 0o600); } catch {} /* base vazia: pode ser um arranque antes de repor, não apagar as cópias boas */ if (!p('SELECT 1 FROM marcacao LIMIT 1').get() && !p('SELECT 1 FROM cliente LIMIT 1').get()) return f; readdirSync(pasta).filter(x => /^agenda-\d{4}-\d\d-\d\d\.db$/.test(x)).sort().filter((x, i, l) => i < l.length - guarda || x.slice(7, 17) < new Date(Date.now() - guarda * 864e5).toISOString().slice(0, 10)).forEach(x => rmSync(join(pasta, x))); return f; };
  return { repo, acesso, copia, limpaWal: () => void db.exec('PRAGMA wal_checkpoint(TRUNCATE)'), fecha: () => db.close() };
}
