/* A cabeleira: cada fio é uma linha que ondula, afasta-se do título como numa risca e guarda por uns segundos o rasto do pente. */
{
  const cv = document.querySelector('#cabelo'), cx = cv.getContext('2d'), hr = cv.parentElement, ris = document.querySelector('#risca'), calmo = Casa.calmo;
  const TOM = ['#13222B', '#1B313C', '#0E1A21', '#27454F', '#1E4A5C', '#13222B', '#3C6170', '#1B313C'], PASSO = 16;
  let W, H, nl, nc, off, fios, ilha, vivo = false, u = 0, rato = null;
  const al = i => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); }, suave = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
  const mede = () => {
    const d = Math.min(devicePixelRatio || 1, 2), r = hr.getBoundingClientRect(), q = ris.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); cx.lineCap = 'round'; cx.lineJoin = 'round';
    const esp = W < 600 ? 6 : 7; nl = Math.ceil((H + 160) / esp); nc = Math.ceil(W / PASSO) + 3; off = new Float32Array(nl * nc);
    fios = Array.from({ length: nl }, (_, i) => ({ y: -80 + i * esp, w: 1.6 + al(i) * 4.4, c: al(i + 9) > .965 ? '#A6D53A' : TOM[al(i + 3) * TOM.length | 0], f: al(i + 5) }));
    const pad = W < 600 ? 18 : 40; ilha = { a: q.top - r.top - pad, b: q.bottom - r.top + pad, x: W < 900 ? W * 3 : q.right - r.left + 20 }; ilha.m = (ilha.a + ilha.b) / 2;
  };
  /* a risca: os fios que passariam pelo título apertam-se por cima e por baixo dele */
  const abre = y => { const { a, b, m } = ilha, g = Math.min(150, a * .8, (H - b) * .8) + 10; if (y <= a - g || y >= b + g) return y; return y < m ? a - g + (y - a + g) * g / (m - a + g) : b + g - (b + g - y) * g / (b + g - m); };
  const desenha = T => {
    cx.clearRect(0, 0, W, H); const s = T / 1000, larg = Math.min(420, W * .34);
    for (let i = 0; i < nl; i++) {
      const o = fios[i], ya = abre(o.y), pre = suave(Math.abs(ya - o.y) / 60); let px = 0, py = 0; cx.beginPath();
      for (let j = 0; j < nc; j++) {
        const x = (j - 1) * PASSO, k = suave((ilha.x + larg - x) / larg), amp = 1 - k * pre * .86, y0 = o.y + (ya - o.y) * k;
        const y = y0 + amp * (30 * Math.sin(x * .0062 + o.y * .0052 - s * .34) + 15 * Math.sin(x * .0135 - o.y * .011 + s * .23) + 2.5 * Math.sin(x * .03 + o.f * 6)) + off[i * nc + j];
        if (!j) cx.moveTo(x, y); else cx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2); px = x; py = y;
      }
      cx.lineWidth = o.w; cx.strokeStyle = o.c; cx.stroke();
    }
  };
  const volta = T => { if (!vivo || !cv.isConnected) return; if (T - u > 15) { u = T; for (let i = 0; i < off.length; i++) off[i] *= .985; desenha(T); } requestAnimationFrame(volta); };
  const penteia = (x, y, dx, dy) => { const R = 84, v = Math.min(26, Math.hypot(dx, dy)); for (let i = 0; i < nl; i++) { const d = fios[i].y - y; if (Math.abs(d) > R) continue; for (let j = Math.max(0, (x - R) / PASSO | 0); j < Math.min(nc, (x + R) / PASSO + 2); j++) { const e = (j - 1) * PASSO - x, q = Math.hypot(d, e) / R; if (q < 1) { const p = i * nc + j; off[p] = Math.max(-90, Math.min(90, off[p] + (1 - q) ** 2 * (dy * .9 + Math.sign(d || 1) * v * .35))); } } } if (calmo) desenha(0); };
  hr.addEventListener('pointermove', e => { const r = hr.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (rato) penteia(x, y, x - rato.x, y - rato.y); rato = { x, y }; }); hr.addEventListener('pointerleave', () => rato = null); hr.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') rato = null; });
  const arranca = () => { mede(); desenha(calmo ? 0 : performance.now()); }; arranca(); document.fonts?.ready.then(arranca); new ResizeObserver(arranca).observe(ris); addEventListener('resize', arranca);
  if (!calmo) new IntersectionObserver(([e]) => { const v = e.isIntersecting; if (v && !vivo) { vivo = true; requestAnimationFrame(volta); } else vivo = v; }).observe(cv);
}
