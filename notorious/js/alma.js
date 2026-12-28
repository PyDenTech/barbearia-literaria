/* A matrícula mostra a próxima hora livre do serviço escolhido; passar por um cartaz muda o serviço. */
{
  const m = document.querySelector('#matr'), b = m.querySelector('b');
  Casa.quando(x => { m.dataset.servico = x.servico; if (x.dado) m.dataset.hora = x.dado; else delete m.dataset.hora; if (!x.hora) { b.textContent = 'NOTORIOUS'; return; } const d = new Date(x.dia + 'T12:00:00Z'), s = new Intl.DateTimeFormat(Casa.L === 'pt' ? 'pt-PT' : 'en-GB', { weekday: 'short', timeZone: 'UTC' }).format(d).replace('.', ''); b.textContent = `${s.toUpperCase()} · ${x.hora}`; });
  document.querySelectorAll('[data-q]').forEach(a => { a.addEventListener('pointerenter', e => e.pointerType === 'mouse' && Casa.mostra(a.dataset.q)); a.addEventListener('focus', () => a.matches(':focus-visible') && Casa.mostra(a.dataset.q)); });
}
