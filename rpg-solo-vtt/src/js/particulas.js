// Catálogo de efeitos visuais com partículas (faíscas, sangue, fogo, gelo, impacto, contra-ataque…).
// Uso: RPG.particulas.tocar(elemento, 'faiscas', { dir: 1 }). Cada partícula é um pontinho animado e some sozinha.
(function () {
  const RPG = (window.RPG = window.RPG || {});

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (l) => l[Math.floor(Math.random() * l.length)];

  // n = quantidade; cor = lista de cores; forma = 'ponto' | 'risco' | 'gota'; dist = alcance (px); dur = ms; grav = queda (px); sobe = sobe em vez de cair; tam = [mín, máx]
  const TIPOS = {
    faiscas: { nome: 'Faíscas', ic: '✨', n: 14, cor: ['#fff6c0', '#ffd45a', '#ffffff'], forma: 'risco', dist: [40, 95], dur: 520, grav: 10, tam: [2, 4] },
    sangue: { nome: 'Sangue', ic: '🩸', n: 14, cor: ['#c0242b', '#8f1219', '#e5484d'], forma: 'gota', dist: [30, 80], dur: 750, grav: 55, tam: [3, 6] },
    fogo: { nome: 'Fogo', ic: '🔥', n: 16, cor: ['#ff7a1a', '#ffb43a', '#ffe08a'], forma: 'ponto', dist: [20, 60], dur: 800, sobe: true, tam: [4, 9] },
    gelo: { nome: 'Gelo', ic: '❄️', n: 12, cor: ['#cfefff', '#8ed0ff', '#ffffff'], forma: 'risco', dist: [35, 85], dur: 700, grav: 16, tam: [3, 6] },
    veneno: { nome: 'Veneno', ic: '☠️', n: 12, cor: ['#7ddc4a', '#a4f06a', '#4aa02a'], forma: 'ponto', dist: [15, 50], dur: 900, sobe: true, tam: [4, 8] },
    impacto: { nome: 'Impacto', ic: '💥', n: 10, cor: ['#ffffff', '#e8e8e8', '#c9d4e0'], forma: 'ponto', dist: [30, 75], dur: 450, grav: 0, tam: [3, 5], onda: '#ffffff' },
    raio: { nome: 'Raio', ic: '⚡', n: 12, cor: ['#e8f3ff', '#9fd0ff', '#ffffff'], forma: 'risco', dist: [40, 100], dur: 380, grav: 0, tam: [2, 3], onda: '#9fd0ff' },
    // contra-ataque: arco giratório ciano voltando contra o atacante + faíscas azuis
    contra: { nome: 'Contra-ataque', ic: '↩️', n: 14, cor: ['#7fe3ff', '#3fb8ff', '#ffffff'], forma: 'risco', dist: [45, 105], dur: 560, grav: 0, tam: [2, 4], onda: '#5ad1ff', arco: true },
  };

  function leve() {
    try { return !!(RPG.efeitosPrefs && RPG.efeitosPrefs.get().leve); } catch (e) { return false; }
  }
  function semMovimento() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  // opc.dir: 1 = para a direita, -1 = para a esquerda (as partículas se espalham mais para esse lado)
  function tocar(el, tipo, opc) {
    const t = TIPOS[tipo];
    if (!t || !el || !el.isConnected || semMovimento() || !el.animate) return;
    opc = opc || {};
    const dir = opc.dir || 0;
    const camada = document.createElement('span');
    camada.className = 'part-camada';
    el.append(camada);
    const limpar = () => camada.remove();
    const quantidade = leve() ? Math.ceil(t.n / 3) : t.n;
    let maior = 0;
    const anima = (e, de, para, dur, atraso) => {
      const a = e.animate([de, para], { duration: dur, delay: atraso || 0, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' });
      maior = Math.max(maior, dur + (atraso || 0));
      return a;
    };
    if (t.onda) {
      const o = document.createElement('i');
      o.className = 'part-onda';
      o.style.borderColor = t.onda;
      camada.append(o);
      anima(o, { transform: 'translate(-50%,-50%) scale(.2)', opacity: 0.95 }, { transform: 'translate(-50%,-50%) scale(1.6)', opacity: 0 }, 420);
    }
    if (t.arco) {
      const a = document.createElement('i');
      a.className = 'part-arco';
      a.style.setProperty('--d', dir || 1);
      camada.append(a);
      anima(a, { transform: `translate(-50%,-50%) rotate(${dir >= 0 ? 0 : 180}deg) scale(1.5)`, opacity: 1 }, { transform: `translate(-50%,-50%) rotate(${(dir >= 0 ? 0 : 180) - 220}deg) scale(.5)`, opacity: 0 }, 480);
    }
    for (let i = 0; i < quantidade; i++) {
      const p = document.createElement('i');
      p.className = 'part part-' + t.forma;
      const tam = rnd(t.tam[0], t.tam[1]);
      const cor = pick(t.cor);
      p.style.cssText = `width:${t.forma === 'risco' ? tam * 3 : tam}px;height:${tam}px;background:${cor};box-shadow:0 0 6px ${cor}`;
      const ang = dir ? rnd(-1.15, 1.15) + (dir < 0 ? Math.PI : 0) : rnd(0, Math.PI * 2);
      const d = rnd(t.dist[0], t.dist[1]);
      const dx = Math.cos(ang) * d;
      const dy = (t.sobe ? -Math.abs(Math.sin(ang)) * d - rnd(10, 30) : Math.sin(ang) * d) + (t.grav || 0);
      const rot = (Math.atan2(dy, dx) * 180) / Math.PI;
      camada.append(p);
      anima(p, { transform: `translate(-50%,-50%) rotate(${rot}deg) translate(0,0) scale(1)`, opacity: 1 }, { transform: `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px)) rotate(${rot}deg) scale(.2)`, opacity: 0 }, t.dur * rnd(0.8, 1.1), rnd(0, 60));
    }
    setTimeout(limpar, maior + 150);
  }

  RPG.particulas = { tocar, TIPOS };
})();
