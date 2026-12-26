// Esqueceram-se do código da loja? Pára-se o servidor e corre-se: node servidor/codigo.mjs
import { createInterface } from 'node:readline/promises';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import '../src/nucleo.js';
import { abreBase } from './base.mjs';
const r = fileURLToPath(new URL('..', import.meta.url)), inicial = globalThis.Nucleo.cfgInicial(JSON.parse(readFileSync(r + 'src/dados.json', 'utf8'))); inicial.cartao.ativo = false;
const B = abreBase(process.env.BASE || r + 'dados/agenda.db', inicial);
const l = createInterface({ input: process.stdin, output: process.stdout }), c = await l.question('Novo código (8 ou mais caracteres): '); l.close();
if (c.length < 8) console.log('Muito curto. Nada mudou.'); else { B.acesso.poe(c); console.log('Código mudado. Todos os aparelhos têm de voltar a entrar.'); } B.fecha();
