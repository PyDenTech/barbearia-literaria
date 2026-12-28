/* O espelho está embaciado: a próxima hora vem escrita a dedo, e passar a mão limpa o vapor, que volta devagar. */
{
  const v = document.querySelector('#vidro'), cv = v.querySelector('canvas'), cx = cv.getContext('2d'), a = document.querySelector('#vapor'), [dia, hora] = [a.querySelector('span'), a.querySelector('b')];
  let W, H, ult = null, t = 0, molhado = 0;
  const vapor = al => { cx.globalCompositeOperation = 'source-over'; const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgba(226,235,250,${al})`); g.addColorStop(1, `rgba(203,217,243,${al})`); cx.fillStyle = g; cx.fillRect(0, 0, W, H); };
  const mede = () => { const d = Math.min(devicePixelRatio || 1, 2); W = v.clientWidth * d; H = v.clientHeight * d; cv.width = W; cv.height = H; vapor(.78); };
  const volta = () => { if (!molhado) return; if (performance.now() - t > 1600) { cx.save(); vapor(.035); cx.restore(); if (--molhado <= 0) { molhado = 0; cx.clearRect(0, 0, W, H); vapor(.78); return; } } requestAnimationFrame(volta); };
  const limpa = e => { const r = cv.getBoundingClientRect(), k = W / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k; if (ult) { cx.globalCompositeOperation = 'destination-out'; cx.lineCap = 'round'; cx.lineWidth = W * .15; cx.strokeStyle = '#000b'; cx.beginPath(); cx.moveTo(...ult); cx.lineTo(x, y); cx.stroke(); t = performance.now(); if (!Casa.calmo) { const p = !molhado; molhado = 90; if (p) requestAnimationFrame(volta); } } ult = [x, y]; };
  cv.addEventListener('pointermove', limpa); cv.addEventListener('pointerleave', () => ult = null); cv.addEventListener('click', () => a.click()); mede(); new ResizeObserver(mede).observe(v);
  Casa.quando(x => { a.dataset.servico = x.servico; if (x.dado) a.dataset.hora = x.dado; else delete a.dataset.hora; const p = x.quando.split(/ (?:às|at) /); dia.textContent = x.hora ? p[0] : ''; hora.textContent = x.hora; a.hidden = !x.hora; });
}
