// Chuva do mapa (1.28): gotas em três profundidades com vento, respingos no chão, névoa baixa e relâmpagos na tempestade.
// Desenhada num <canvas> sobre o mapa; só roda enquanto o clima for chuva, tempestade ou chuva ácida.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const COR = { chuva: [205, 225, 255], tempestade: [195, 212, 240], acida: [170, 255, 110] };
  const estado = new WeakMap(); // quadro -> { cv, raf, ... }

  // caixaExt (opcional, IA2 1.147): outro elemento para receber o canvas (usado pela cena do acampamento)
  function aplicar(quadro, caixaExt, forca) {
    const clima = quadro.dataset.clima || '';
    const caixa = caixaExt || quadro.querySelector('.mapa-clima');
    let st = estado.get(quadro);
    if (!COR[clima] || !caixa) {
      if (st) { cancelAnimationFrame(st.raf); st.ro.disconnect(); st.cv.remove(); estado.delete(quadro); }
      return;
    }
    if (!st) {
      const cv = document.createElement('canvas');
      cv.className = 'mapa-chuva-cv';
      caixa.append(cv);
      st = { cv, raf: 0, gotas: [], pingos: [], w: 0, h: 0, t0: 0, raio: 0, proxRaio: 4 };
      estado.set(quadro, st);
      const ro = new ResizeObserver(() => ajustar(st));
      ro.observe(caixa);
      st.ro = ro;
    }
    st.tipo = clima;
    st.forca = forca || 1; // 1 = igual ao Mapa; maior = mais gotas e mais visíveis (fundos claros)
    ajustar(st);
    cancelAnimationFrame(st.raf);
    st.t0 = 0;
    st.raf = requestAnimationFrame((t) => quadro_(quadro, st, t));
  }

  function ajustar(st) {
    if (!st.cv.parentElement) return;
    const r = st.cv.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    st.w = Math.max(1, r.width); st.h = Math.max(1, r.height); st.dpr = dpr;
    st.cv.width = Math.round(st.w * dpr); st.cv.height = Math.round(st.h * dpr);
    const reduzido = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const forte = (st.tipo === 'tempestade' ? 1.5 : 1) * (st.forca || 1);
    const n = Math.round(Math.min(900, (st.w * st.h) / 1600) * forte * (reduzido ? 0.4 : 1));
    st.gotas = Array.from({ length: n }, () => nova(st, true));
    st.pingos = [];
  }

  // camadas: 0 longe (fina e lenta), 1 meio, 2 perto (comprida, rápida e mais clara)
  function nova(st, inicio) {
    const c = Math.random() < 0.5 ? 0 : Math.random() < 0.65 ? 1 : 2;
    const v = [520, 820, 1250][c] * (0.85 + Math.random() * 0.3) * (st.tipo === 'tempestade' ? 1.15 : 1);
    const vento = st.tipo === 'tempestade' ? 0.42 : 0.2;
    const g = {
      c, v, dx: v * vento, len: [9, 17, 30][c] * (0.8 + Math.random() * 0.5), a: [0.24, 0.4, 0.62][c], l: [0.7, 1, 1.5][c],
      x: Math.random() * (st.w + st.h * vento * 2) - st.h * vento,
      y: inicio ? Math.random() * st.h : -Math.random() * 80,
      chao: st.h * (c === 0 ? 1.05 : 0.3 + Math.random() * 0.75),
    };
    return g;
  }

  function quadro_(quadro, st, t) {
    if (!quadro.isConnected || estado.get(quadro) !== st) return;
    if (document.hidden) { st.raf = requestAnimationFrame((x) => quadro_(quadro, st, x)); st.t0 = 0; return; }
    const dt = st.t0 ? Math.min(0.05, (t - st.t0) / 1000) : 0.016;
    st.t0 = t;
    const ctx = st.cv.getContext('2d');
    const [r, g, b] = COR[st.tipo] || COR.chuva;
    ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
    ctx.clearRect(0, 0, st.w, st.h);
    ctx.lineCap = 'round';
    // gotas, uma camada por vez (um traçado só por camada)
    for (let c = 0; c < 3; c++) {
      ctx.beginPath();
      ctx.strokeStyle = `rgba(${r},${g},${b},${Math.min(1, [0.24, 0.4, 0.62][c] * (st.forca || 1))})`;
      ctx.lineWidth = [0.7, 1, 1.5][c];
      for (const d of st.gotas) {
        if (d.c !== c) continue;
        d.y += d.v * dt; d.x -= d.dx * dt;
        const k = d.len / d.v;
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + d.dx * k, d.y - d.len);
        if (d.y >= d.chao) {
          if (c > 0 && st.pingos.length < 70 && d.chao < st.h) st.pingos.push({ x: d.x, y: d.y, t: 0, m: c === 2 ? 1 : 0.6 });
          Object.assign(d, nova(st, false));
        }
      }
      ctx.stroke();
    }
    // respingos: pequenos anéis que se abrem e somem
    ctx.lineWidth = 1;
    st.pingos = st.pingos.filter((p) => (p.t += dt) < 0.38);
    for (const p of st.pingos) {
      const k = p.t / 0.38;
      ctx.strokeStyle = `rgba(${r},${g},${b},${(1 - k) * 0.5 * p.m})`;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 2 + k * 9 * p.m, (2 + k * 9 * p.m) * 0.35, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // névoa baixa de umidade
    const nv = ctx.createLinearGradient(0, st.h * 0.7, 0, st.h);
    nv.addColorStop(0, `rgba(${r},${g},${b},0)`);
    nv.addColorStop(1, `rgba(${r},${g},${b},${st.tipo === 'tempestade' ? 0.16 : 0.1})`);
    ctx.fillStyle = nv;
    ctx.fillRect(0, st.h * 0.7, st.w, st.h * 0.3);
    // relâmpago (tempestade): dois clarões seguidos, mais fortes no alto
    if (st.tipo === 'tempestade') {
      st.proxRaio -= dt;
      if (st.proxRaio <= 0) { st.raio = 1; st.proxRaio = 5 + Math.random() * 9; }
      if (st.raio > 0) {
        const f = st.raio > 0.55 ? st.raio : st.raio > 0.4 ? 0.1 : st.raio * 0.9; // pisca, some e volta
        const cl = ctx.createLinearGradient(0, 0, 0, st.h);
        cl.addColorStop(0, `rgba(235,242,255,${Math.min(0.55, f * 0.55)})`);
        cl.addColorStop(1, `rgba(235,242,255,${Math.min(0.2, f * 0.2)})`);
        ctx.fillStyle = cl;
        ctx.fillRect(0, 0, st.w, st.h);
        st.raio -= dt * 1.6;
      }
    }
    st.raf = requestAnimationFrame((x) => quadro_(quadro, st, x));
  }

  RPG.mapaChuva = { aplicar };
})();
