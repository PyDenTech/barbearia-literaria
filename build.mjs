// Uso: node build.mjs  -> gera ./site (proposta, corre sem servidor). O site oficial é gerado pelo servidor em ./oficial.
import { readFileSync as R, writeFileSync as W, mkdirSync as M, readdirSync, copyFileSync as C, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { T } from './src/textos.mjs';
import './src/nucleo.js';
const AQUI = dirname(fileURLToPath(import.meta.url)), P = f => join(AQUI, f);
let D, PROP, DEMO = '';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const J = f => JSON.parse(R(P(f), 'utf8')), X = f => existsSync(P(f));
const eur = (c, L) => new Intl.NumberFormat(L === 'pt' ? 'pt-PT' : 'en-IE', { style: 'currency', currency: 'EUR', minimumFractionDigits: c % 100 ? 2 : 0 }).format(c / 100);
const FONTE = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Courier+Prime:wght@400;700&family=Grenze:wght@400;500;600&display=swap">';
const FONTEB = '<link rel="preconnect" href="https://fonts.bunny.net"><link rel="stylesheet" href="https://fonts.bunny.net/css?family=courier-prime:400,700|grenze:400,500,600&display=swap">';
const ic = {
  tel: '<path d="M6 3h3l2 5-2.5 1.6a11 11 0 0 0 5.9 5.9L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3Z"/>',
  pin: '<path d="M12 21s7-6.3 7-11.5A7 7 0 0 0 5 9.500C5 14.700 12 21 12 21Z"/><circle cx="12" cy="9.500" r="2.500"/>',
  seta: '<path d="M4 12h15M13 6l6 6-6 6"/>', ok: '<path d="m4 12.500 5 5L20 6.500"/>',
  men: '<path class="l1" d="M4 8h16"/><path class="l2" d="M4 16h16"/>', rep: '<path d="M4 12a8 8 0 1 0 2.600-5.900L4 8.500M4 3.500v5h5"/>'
};
const I = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ic[k]}</svg>`;
const xad = '<div class="xadrez" aria-hidden="true"></div>';

const capa = b => ({
  porta: '<rect x="62" y="70" width="76" height="130" fill="currentColor"/><path d="M62 70l52 18v124l-52-12z" fill="var(--c)" stroke="currentColor" stroke-width="3"/><circle cx="104" cy="150" r="4" fill="currentColor"/>',
  duas: '<circle cx="78" cy="130" r="46" fill="none" stroke="currentColor" stroke-width="12"/><circle cx="122" cy="130" r="46" fill="currentColor"/>',
  fim: '<path d="M30 80h140M30 104h140M30 128h140M30 152h92M30 176h40" stroke="currentColor" stroke-width="9"/><circle cx="88" cy="176" r="8" fill="#B3231B"/>',
  mitra: '<path d="M100 58c34 28 46 58 40 96H60c-6-38 6-68 40-96Z" fill="currentColor"/><path d="M100 84v52M80 106h40" stroke="var(--c)" stroke-width="9"/><rect x="56" y="164" width="88" height="16" fill="currentColor"/>'
}[b.arte]);

const perguntas = t => t.faq.l.map(([q, a]) => [q, Array.isArray(a) ? a[D.servicos.every(s => s.preco !== null) ? 0 : 1] : a]);
const cfgLoja = () => PROP ? `<script type="application/json" id="cfg-loja">${JSON.stringify(globalThis.Nucleo.cfgInicial(J('src/dados.json'))).replace(/</g, '\\u003c')}</script>` : '';
function cabeca(t, { titulo, desc, base, home, alt }) {
  const url = PROP ? DEMO : D.siteUrl.replace(/\/$/, ''), og = PROP && home ? t.proposta.og : [titulo, desc]; /* o cartão do WhatsApp precisa do endereço completo da imagem */
  const ld = { '@context': 'https://schema.org', '@type': 'HairSalon', name: 'Barbairos, Barbearia Literária', telephone: D.telefone, email: D.email, address: { '@type': 'PostalAddress', streetAddress: D.morada.rua, postalCode: D.morada.cp, addressLocality: D.morada.local, addressCountry: 'PT' }, geo: { '@type': 'GeoCoordinates', latitude: D.morada.lat, longitude: D.morada.lon }, hasMap: D.mapsUrl, sameAs: [D.instagram, D.facebook], openingHoursSpecification: Object.entries(D.horario).filter(([, h]) => h).map(([d, h]) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d], opens: h[0], closes: h[1] })), ...(url && { url, image: url + '/img/partilha.jpg' }) };
  const faq = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: perguntas(t).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
  return `<!DOCTYPE html>
<html lang="${t.lang}" data-modo="${PROP ? 'demo' : 'oficial'}"><head><meta charset="utf-8"><title>${esc(titulo)}</title>
<meta name="claude:search" content="${esc(PROP ? 'Website proposal for a literary barbershop near Lisbon: live free slots, online booking in three steps, and a demo of the barber panel with day agenda, clients and takings. Sample data only. Marked as a proposal, not the official site.' : desc)}">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${esc(desc)}"><meta name="theme-color" content="#0B3527"><meta name="color-scheme" content="light">
${PROP ? '<meta name="robots" content="noindex,nofollow">' : ''}
<link rel="icon" href="${base}img/icone.svg" type="image/svg+xml">
<meta property="og:title" content="${esc(og[0])}"><meta property="og:description" content="${esc(og[1])}"><meta property="og:type" content="website"><meta property="og:image" content="${url ? url + '/' : base}img/partilha.jpg"><meta name="twitter:card" content="summary_large_image">
${url && home && !PROP ? `<link rel="canonical" href="${url}/${t.lang === 'en' ? 'en/' : ''}"><link rel="alternate" hreflang="pt-PT" href="${url}/"><link rel="alternate" hreflang="en" href="${url}/en/">` : ''}
${PROP ? '<link rel="artifact-thumbnail" href="' + base + 'img/partilha.jpg">' : ''}
${PROP ? FONTE : FONTEB}<link rel="stylesheet" href="${base}css/estilo.css">
${home && !PROP ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script><script type="application/ld+json">${JSON.stringify(faq).replace(/</g, '\\u003c')}</script>` : ''}
</head>`;
}
const marca = (t, href) => `<a class="marca" href="${href}" aria-label="Barbairos, ${t.sub}"><span>Barba<i aria-hidden="true"></i>ros</span><small>${t.sub}</small></a>`;
const rodape = (t, L, raiz) => `<footer class="rodape"><div class="larg"><p class="rod-f">${t.rodape}</p><div class="rod-c">
<address>${D.morada.rua}<br>${D.morada.cp} ${D.morada.local}</address>
<p><a href="tel:${D.telefone}">${D.telefoneVisivel}</a><br><a href="mailto:${D.email}">${D.email}</a></p>
<p><a href="${D.instagram}">Instagram</a><br><a href="${D.facebook}">Facebook</a><br><a href="${D.mapsUrl}">Google Maps</a></p>
<p><a href="${raiz}${t.privHref}">${t.priv}</a><br><a href="${raiz}${t.outroHref}${PROP ? 'index.html' : ''}" lang="${L === 'pt' ? 'en' : 'pt'}">${t.outroNome}</a></p></div>
${PROP ? `<p class="rod-p">${t.proposta.faixa}</p>` : ''}</div></footer>`;

function pagina(L) {
  const t = T[L], b = t.base, G = D.google, F = t.ficha, S = D.servicos, fotos = X('src/fotos') ? readdirSync(P('src/fotos')).filter(f => /\.(jpe?g|png|webp)$/i.test(f)) : [];
  const cfg = { L, prop: PROP, site: D.siteUrl.replace(/\/$/, ''), wa: D.whatsapp, tel: D.telefone, telV: D.telefoneVisivel, morada: `${D.morada.rua}, ${D.morada.cp} ${D.morada.local}`, serv: Object.fromEntries(S.map(s => [s.id, { d: s[L][1], cor: s.cor }])), base: b, meta: { d: META.d, m: META.m }, crops: CROPS, poste: POSTE,
    t: { ...t.ficha, demo: PROP ? t.proposta.bolhaP : '', semP: t.serv.cta, cart: t.cartao, dias: t.visitar.dias, enc: t.visitar.enc, livroNome: t.livroNome, livroDesc: t.livroDesc, marcarCurto: t.marcarCurto, verLivros: t.verLivros, casa: t.casa.pontos, aberto: t.aberto('{h}'), abre: t.abre('{d}', '{h}'), hojeAs: t.hojeAs, amanhaAs: t.amanhaAs } };
  return cabeca(t, { titulo: (PROP ? (L === 'pt' ? 'Proposta de site: ' : 'Website proposal: ') : '') + t.titulo, desc: t.desc, base: b, home: true }) + `
<body class="${PROP ? 'prop' : ''}"><a class="saltar" href="#conteudo">${t.saltar}</a>
${PROP ? `<p class="faixa">${t.proposta.faixa} <a href="${b}painel.html">${t.proposta.lig}</a></p>` : ''}
<header class="topo"><div class="larg">${marca(t, '#inicio')}
<nav id="menu" aria-label="${t.menu}"><ul>${t.nav.map(([h, n]) => `<li><a href="#${h}">${n}</a></li>`).join('')}<li class="so-m"><a data-marcar href="#marcar">${t.marcar}</a></li></ul></nav>
<div class="topo-d"><a class="lang" href="${t.outroHref}${PROP ? 'index.html' : ''}" lang="${L === 'pt' ? 'en' : 'pt'}" aria-label="${t.outroNome}">${t.outro}</a><a class="bt bt-s" data-marcar href="#marcar">${t.marcarCurto}</a>
<button class="men" type="button" aria-expanded="false" aria-controls="menu" aria-label="${t.menu}" data-f="${t.fechar}">${I('men')}</button></div></div></header>
<main id="conteudo">
<section class="heroi" id="inicio"><div class="cena" id="cena"><picture><source media="(max-aspect-ratio:1/1)" srcset="${b}img/estante-m.webp" width="1080" height="2160"><img src="${b}img/estante-d.webp" width="2560" height="1640" alt="" fetchpriority="high"></picture><canvas id="poste" aria-hidden="true"></canvas><div id="livros-3d"></div></div>
<div class="larg heroi-t"><h1><span>${t.h1[0]} <i>${t.h1[1]}</i></span> <span>${t.h1[2]}</span></h1><p class="lead" id="lead" aria-live="polite">${t.lead}</p>
<div class="acoes"><a class="bt" id="cta" data-marcar href="#marcar">${t.marcar}</a><a class="lig" id="outras" data-marcar href="#marcar">${t.outras}</a><p class="prova"><a href="#criticas">${t.prova(L === 'pt' ? G.nota : G.notaEn, G.total, G.mes[L])}</a><span id="estado" class="estado"></span></p></div></div>
<div class="etiqueta" id="etiqueta"><p class="dica">${t.dica}</p></div></section>

<section class="criticas" id="criticas"><div class="larg cr-g"><div class="cr-e"><p class="nota5">${L === 'pt' ? G.nota : G.notaEn}</p><p class="cr-t">${G.total} ${t.crit.aval}</p><blockquote><p lang="pt">${t.crit.q}</p><footer>${t.crit.qa}</footer></blockquote></div>
<div><h2>${t.crit.h}</h2><p class="cr-p">${t.crit.p}</p><dl class="remissivo">${[...G.temas].sort((x, y) => x[L === 'pt' ? 0 : 1].localeCompare(y[L === 'pt' ? 0 : 1], L)).map(x => `<div><dt>${x[L === 'pt' ? 0 : 1]}</dt><dd>${x[2]}</dd></div>`).join('')}</dl><p class="mini">${t.crit.dados(G.mes[L])} <a href="${D.mapsUrl}">${t.crit.ler}</a></p><a class="bt" data-marcar href="#marcar">${t.crit.cta}</a></div></div></section>

<section class="servicos" id="servicos"><div class="larg"><div class="cab"><h2>${t.serv.h}</h2><p>${t.serv.p}</p></div>
<ol class="indice">${S.map(s => `<li><a href="#marcar" data-servico="${s.id}" style="--c:${s.cor}"><span class="lomb" aria-hidden="true"></span><span class="n">${esc(s[L][0])}</span><span class="pt" aria-hidden="true"></span><span class="v">${s.preco !== null ? eur(s.preco, L) : t.serv.cta}</span><span class="d">${s[L][1]}</span></a></li>`).join('')}</ol>
<p class="nota">${t.serv.nota} <a href="tel:${D.telefone}">${D.telefoneVisivel}</a></p></div></section>

<section class="marcar" id="marcar"><div class="larg mc-g"><div class="mc-e"><h2>${F.h}</h2><p>${F.p}</p><div class="minha" id="minha" hidden></div><button type="button" class="bt bt-c" id="repetir" hidden>${I('rep')}<span></span></button></div>
<div class="mc-d"><form class="ficha" id="ficha" novalidate><div class="ficha-c"><p class="fm">Barbairos</p><p id="ficha-t">${F.titulo}</p></div>
<noscript><p>${F.semJs} <a href="tel:${D.telefone}">${D.telefoneVisivel}</a></p></noscript>
<section class="passo" data-p="1"><h3><button type="button" class="passo-t" aria-expanded="false"><b>1</b><span>${F.s}</span><em id="r1"></em></button></h3><div class="passo-c" hidden><div class="ops" id="servicos-c" role="radiogroup" aria-label="${F.s}"></div></div></section>
<section class="passo" data-p="2"><h3><button type="button" class="passo-t" aria-expanded="false"><b>2</b><span>${F.dh}</span><em id="r2"></em></button></h3><div class="passo-c" hidden><p class="rot">${F.b}</p><div class="chips" id="barbeiros-c" role="radiogroup" aria-label="${F.b}"></div><div class="dias" id="dias" role="radiogroup" aria-label="${F.d}"></div><div class="horas" id="horas" role="radiogroup" aria-label="${F.hr}" aria-live="polite"></div><div class="erro" id="e-hora" data-e="hora" role="alert"></div></div></section>
<section class="passo" data-p="3"><h3><button type="button" class="passo-t" aria-expanded="false"><b>3</b><span>${F.quem}</span><em id="r3"></em></button></h3><div class="passo-c" hidden><div class="campo"><label for="nome">${F.n}</label><input id="nome" name="nome" autocomplete="name" maxlength="60" aria-describedby="e-nome"><p class="erro" id="e-nome" data-e="nome"></p></div>
<div class="campo"><label for="tel">${F.tel}</label><input id="tel" name="tel" type="tel" inputmode="tel" autocomplete="tel" maxlength="24" aria-describedby="d-tel e-tel"><p class="mini" id="d-tel">${F.telP}</p><p class="erro" id="e-tel" data-e="tel"></p></div>
<div class="mel" aria-hidden="true"><label>Site<input id="site" name="site" tabindex="-1" autocomplete="off"></label></div>
<label class="sim"><input type="checkbox" id="x-troca"><span>${F.troca}</span></label><label class="sim"><input type="checkbox" id="x-avisos"><span>${F.avisos}</span></label>
<div class="fecho"><p id="resumo" aria-live="polite"></p><button class="bt" type="submit" id="enviar">${F.enviar}</button><p class="mini">${PROP ? `${t.proposta.bolhaP} ` : ''}${F.nota} <a href="${t.privHref}">${t.priv}</a></p></div></div></section>
<div class="erro" id="e-geral" data-e="geral" role="alert"></div><button type="button" class="bt" id="passar" hidden></button></form>
<div class="feito" id="feito" hidden></div></div></div></section>

<section class="equipa" id="equipa"><div class="larg eq-g"><div class="cab"><h2>${t.equipa.h}</h2><p>${t.equipa.p}</p></div>
<ul class="lombadas">${D.equipa.map(e => `<li style="--c:${e.cor};--t:${e.tinta};--h:${e.h}%"><a href="#marcar" data-barbeiro="${e.id}" aria-label="${esc(t.equipa.com(e.nome))}"><b>${esc(e.nome)}</b><small>${e[L]}</small></a></li>`).join('')}</ul></div></section>

${xad}<section class="frase"><p class="larg" id="frase">${t.frase.split(' ').map(w => `<span>${w}</span>`).join(' ')}</p></section>${xad}

<section class="casa" id="casa"><div class="larg cab"><h2>${t.casa.h}</h2><p>${t.casa.p}</p></div>
<div class="planta" tabindex="0" role="group" aria-label="${t.casa.h}"><div class="planta-i"><img src="${b}img/casa.webp" width="2560" height="1440" loading="lazy" alt="${t.casa.leg}">${Object.entries(CASA).filter(([k, [x, y]]) => t.casa.pontos[k] && Math.min(x, y) > .02 && Math.max(x, y) < .98).map(([k, [x, y]]) => `<button type="button" class="ponto" data-p="${k}" aria-pressed="false" style="left:${x * 100}%;top:${y * 100}%"><span class="sr">${t.casa.pontos[k][0]}</span></button>`).join('')}</div></div>
<div class="larg legenda"><div id="legenda" aria-live="polite"><h3>${t.casa.pontos.xadrez[0]}</h3><p>${t.casa.pontos.xadrez[1]}</p></div><p class="mini">${t.casa.leg} <a href="${D.mapsUrl}">${t.casa.fotos(G.fotos)}</a></p></div>
${fotos.length ? `<ul class="fotos">${fotos.map(f => `<li><img src="${b}img/fotos/${encodeURIComponent(f)}" loading="lazy" alt="Barbairos"></li>`).join('')}</ul>` : ''}</section>

<section class="livros" id="livros"><div class="larg"><div class="cab"><h2>${t.livros.h}</h2><p>${t.livros.p}</p></div>
<ol class="passos">${t.livros.passos.map(([h, p]) => `<li><h3>${h}</h3><p>${p}</p></li>`).join('')}</ol>
<h3 class="sub">${t.livros.estante}</h3><ul class="capas">${D.livros.map(l => `<li><div class="capa" style="--c:${l.cor};color:${l.tinta}"><svg viewBox="0 0 200 240" aria-hidden="true">${capa(l)}</svg><p class="ct">${l.t}</p><p class="ca">${l.a}</p></div><p class="cn">${l[L]}</p>${PROP ? '' : `<a href="https://wa.me/${D.whatsapp}?text=${encodeURIComponent(t.livros.msg(l.t))}">${t.livros.perguntar}</a>`}</li>`).join('')}</ul></div></section>

<section class="cartao" id="cartao"${D.cartao.ativo ? '' : ' hidden'}><div class="larg ct-g"><div class="cab"><h2>${t.cartao.h}</h2><p id="cart-p"></p>${PROP ? `<p class="mini">${t.cartao.regra}</p>` : ''}</div>
<div class="leitor"><p class="fm">Barbairos</p><p class="ln">${t.cartao.leitor}</p><ol id="carimbos"></ol><p id="cart-e"></p></div></div></section>

<section class="visitar" id="visitar"><div class="larg"><h2>${t.visitar.h}</h2><div class="vs-g"><div><address>${D.morada.rua}<br>${D.morada.cp} ${D.morada.local}</address><p class="vs-l"><a class="bt" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent('Barbairos Barbearia Literária, ' + D.morada.rua + ', ' + D.morada.cp + ' ' + D.morada.local)}">${I('pin')}${t.visitar.dir}</a><a class="bt bt-l" href="tel:${D.telefone}">${I('tel')}${D.telefoneVisivel}</a></p>
<h3>${t.visitar.ac}</h3><ul class="saber">${t.visitar.acl.map(x => `<li>${I('ok')}${x}</li>`).join('')}</ul></div>
<div><h3>${t.visitar.hor}</h3><table><tbody>${[1, 2, 3, 4, 5, 6, 0].map(d => `<tr data-d="${d}"><th scope="row">${t.visitar.dias[d]}</th><td>${D.horario[d] ? D.horario[d].join(' – ') : t.visitar.enc}</td></tr>`).join('')}</tbody></table><div id="excecoes" hidden><h3>${t.visitar.exc}</h3><table><tbody></tbody></table></div></div></div>
${PROP ? '' : `<div class="mapa" id="mapa"><button type="button" class="bt bt-l">${t.visitar.mapa}</button><p class="mini">${t.visitar.mapaP}</p></div>`}</div></section>

<section class="faq" id="faq"><div class="larg fq-g"><h2>${t.faq.h}</h2><div>${perguntas(t).map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div></section>

${PROP ? `${xad}<section class="proposta" id="proposta"><div class="larg"><div class="cab"><h2>${t.proposta.h}</h2><p>${t.proposta.p}</p><p><a class="bt" href="${b}painel.html">${t.proposta.abrir}</a></p></div><ul>${t.proposta.l.map(([h, p, e]) => `<li><h3>${h}</h3><p>${p}</p><p class="est">${e}</p></li>`).join('')}</ul></div></section>` : ''}
</main>${rodape(t, L, '')}
<div class="barra" id="barra"><a class="bt" data-marcar href="#marcar">${t.marcar}</a><a class="q" href="tel:${D.telefone}" aria-label="${t.visitar.ligar}">${I('tel')}</a><a class="q" href="#visitar" aria-label="${t.visitar.h}">${I('pin')}</a></div>
<script type="application/json" id="cfg">${JSON.stringify(cfg).replace(/</g, '\\u003c')}</script>${cfgLoja()}<script src="${b}js/nucleo.js"></script>${PROP ? `<script src="${b}js/semente.js"></script>` : ''}<script src="${b}js/api.js"></script><script src="${b}js/app.js"></script>${PROP ? `<script src="${b}js/paginas.js"></script>` : ''}</body></html>`;
}
const simples = (L, corpo, titulo, base, raiz = '') => cabeca(T[L], { titulo: titulo + ' | Barbairos', desc: titulo, base, home: false }) + `<body class="simples">${PROP ? `<p class="faixa">${T[L].proposta.faixa}</p>` : ''}<header class="topo cheio"><div class="larg">${marca(T[L], raiz || 'index.html')}</div></header><main id="conteudo" class="larg texto">${corpo}</main>${rodape(T[L], L, raiz)}${PROP ? `<script src="${base}js/paginas.js"></script>` : ''}</body></html>`;
const priv = L => { const p = T[L].privacidade, meses = D.regras.mesesGuardar; return simples(L, `<h1>${p.t}</h1>${PROP ? `<p>${p.prop}</p>` : ''}${p.c.map(([h, x]) => `<h2>${h}</h2><p>${x.replace('{m}', meses).replace('{email}', `<a href="mailto:${D.email}">${D.email}</a>`).replace('{tel}', `<a href="tel:${D.telefone}">${D.telefoneVisivel}</a>`).replace('{fonte}', PROP ? 'Google Fonts' : 'Bunny Fonts')}</p>`).join('')}<div class="acoes"><button class="bt" id="apagar" type="button" data-ok="${esc(PROP ? p.apagadoDemo : p.apagado)}">${p.apagar}</button><a class="lig" href="index.html">${p.voltar}</a></div><p id="apagado" aria-live="polite"></p><script src="${T[L].base}js/privacidade.js"></script>`, p.t, T[L].base); };
/* o painel do barbeiro: na proposta com dados inventados, no site oficial atrás de código */
const painel = base => `<!DOCTYPE html>
<html lang="pt-PT" data-modo="${PROP ? 'demo' : 'oficial'}"><head><meta charset="utf-8"><title>Agenda | Barbairos</title><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#0B3527"><link rel="icon" href="img/icone.svg" type="image/svg+xml">${PROP ? '' : '<link rel="manifest" href="painel.webmanifest"><link rel="apple-touch-icon" href="img/icone-180.png"><meta name="apple-mobile-web-app-title" content="Agenda">'}${PROP ? FONTE : FONTEB}<link rel="stylesheet" href="css/painel.css"></head>
<body>${PROP ? '<p class="faixa"><span>Demonstração do painel. Clientes, telemóveis e valores são inventados.</span><a href="index.html">Voltar ao site</a></p>' : ''}
<div id="entrar" hidden><form id="f-entrar"><h1>Agenda da casa</h1><label for="codigo">Código da loja</label><input id="codigo" type="password" autocomplete="current-password" required aria-describedby="e-codigo"><p class="erro" id="e-codigo" role="alert"></p><button class="bt" type="submit">Entrar</button><p class="mini">Este aparelho fica com a sessão aberta 90 dias.</p></form></div>
<div id="app" hidden><main id="ecra"></main><nav id="nav" aria-label="Painel"></nav><button type="button" id="mais"></button><p id="rede" role="status" hidden>Sem ligação. A agenda pode não estar atualizada.</p></div><div id="aviso" role="status" aria-live="polite"></div>
<script type="application/json" id="cfg">${JSON.stringify({ site: PROP ? '' : D.siteUrl.replace(/\/$/, ''), morada: `${D.morada.rua}, ${D.morada.local}`, cores: Object.fromEntries(base.servicos.map(s => [s.id, [s.cor, s.tinta]])) }).replace(/</g, '\\u003c')}</script>${cfgLoja()}
<script src="js/nucleo.js"></script>${PROP ? '<script src="js/semente.js"></script>' : ''}<script src="js/api.js"></script><script src="js/painel.js"></script>${PROP ? '<script src="js/paginas.js"></script>' : ''}</body></html>`;

const o = 'render/out/', ler = (f, d) => X(f) ? J(f) : d;
const META = { d: ler(o + 'meta_desktop.json', {}), m: ler(o + 'meta_mobile.json', {}) };
const CROPS = { d: ler(o + 'crops_desktop.json', {}), m: ler(o + 'crops_mobile.json', {}) }, POSTE = ler(o + 'crop_poste.json', null), CASA = ler(o + 'meta_casa.json', {});
const CORES = [['#7A4A24', '#FFFFFF'], ['#173F8A', '#FFFFFF'], ['#E3A11E', '#121413'], ['#B3231B', '#FFFFFF'], ['#1F6B4C', '#FFFFFF']];
/* o que a loja muda no painel manda sobre dados.json */
const junta = (base, cfg) => !cfg ? base : { ...base, horario: cfg.horario, excecoes: cfg.excecoes, cartao: cfg.cartao, regras: cfg.regras,
  servicos: cfg.servicos.filter(s => s.ativo !== false).map(s => { const x = base.servicos.find(y => y.id === s.id); return { cor: '#1A5C42', tinta: '#FFFFFF', ...x, id: s.id, dur: s.dur, preco: s.preco, pt: [s.nome.pt, x?.pt[1] || ''], en: [s.nome.en, x?.en[1] || ''] }; }),
  equipa: cfg.equipa.filter(e => e.ativo !== false).map((e, i) => { const x = base.equipa.find(y => y.id === e.id), c = CORES[i % 5]; return { cor: c[0], tinta: c[1], pt: 'Barbeiro', en: 'Barber', h: 86 + i * 7 % 13, ...x, id: e.id, nome: e.nome }; }) };

export function gera({ modo = 'proposta', pasta = P(modo === 'proposta' ? 'site' : 'oficial'), cfg, url = '' } = {}) {
  DEMO = url.replace(/\/$/, '');
  const base = J('src/dados.json'); D = junta(base, cfg); PROP = modo === 'proposta'; const S = f => join(pasta, f), cop = (a, b) => C(P(a), S(b));
  for (const d of ['en', 'css', 'js', 'img/fotos']) M(S(d), { recursive: true });
  W(S('index.html'), pagina('pt')); W(S('en/index.html'), pagina('en')); W(S('painel.html'), painel(base));
  W(S('privacidade.html'), priv('pt')); W(S('en/privacy.html'), priv('en'));
  const r = PROP && !(DEMO && new URL(DEMO).pathname === '/') ? '' : '/'; /* num domínio próprio, o 404 aparece em qualquer profundidade */ W(S('404.html'), simples('pt', `<h1>${T.pt.e404.t}</h1><p>${T.pt.e404.p}</p><p lang="en">${T.en.e404.t}. ${T.en.e404.p}</p><p><a class="bt" href="${r || 'index.html'}">${T.pt.privacidade.voltar}</a></p>`, T.pt.e404.t, r, r));
  for (const f of ['estilo.css', 'painel.css']) cop('src/' + f, 'css/' + f); for (const f of ['nucleo.js', 'api.js', 'app.js', 'painel.js', 'privacidade.js', ...(PROP ? ['semente.js', 'paginas.js'] : [])]) cop('src/' + f, 'js/' + f);
  if (!PROP) { for (const f of ['semente.js', 'paginas.js']) rmSync(S('js/' + f), { force: true }); for (const f of readdirSync(P('site/img'), { withFileTypes: true })) if (f.isFile()) C(P('site/img/' + f.name), S('img/' + f.name)); cop('src/painel.webmanifest', 'painel.webmanifest'); }
  cop('src/icone.svg', 'img/icone.svg'); if (X('src/icone-180.png')) cop('src/icone-180.png', 'img/icone-180.png'); if (X('src/icone-512.png')) cop('src/icone-512.png', 'img/icone-512.png');
  if (X('src/fotos')) for (const f of readdirSync(P('src/fotos'))) if (/\.(jpe?g|png|webp)$/i.test(f)) cop('src/fotos/' + f, 'img/fotos/' + f);
  const u = D.siteUrl.replace(/\/$/, ''); W(S('robots.txt'), PROP ? 'User-agent: *\nAllow: /\n' /* é o noindex que tira as páginas do Google; bloquear aqui podia tirar a imagem do cartão */ : `User-agent: *\nAllow: /\nDisallow: /painel\nDisallow: /api/\n${u ? `Sitemap: ${u}/sitemap.xml\n` : ''}`);
  if (u && !PROP) W(S('sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', 'en/'].map(p => `<url><loc>${u}/${p}</loc></url>`).join('')}</urlset>`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const url = process.argv[2] || ''; if (url && !/^https:\/\/\S+$/.test(url)) { console.error('O endereço tem de começar por https://'); process.exit(1); } gera({ url }); console.log('proposta gerada em site/' + (url ? ' para ' + url : '')); }
