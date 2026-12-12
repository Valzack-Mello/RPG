// Arte do mapa: relevo ilustrado dos terrenos (montanhas com sombra, árvores, ondas…) e dados dos estilos visuais.
// Cada forma é [caminho SVG, classe de cor]; as cores vêm das variáveis CSS --rv-* de cada estilo.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const NS = 'http://www.w3.org/2000/svg';
  const pol = (r, a) => `${(r * Math.cos((a * Math.PI) / 180)).toFixed(1)} ${(r * Math.sin((a * Math.PI) / 180)).toFixed(1)}`;
  const TREVO = [-90, 30, 150].map((a) => `M${pol(5, a - 30)} L${pol(14, a - 30)} A14 14 0 0 1 ${pol(14, a + 30)} L${pol(5, a + 30)} A5 5 0 0 0 ${pol(5, a - 30)} Z`).join(' ') + ' M-2.5 0 a2.5 2.5 0 1 0 5 0 a2.5 2.5 0 1 0 -5 0';
  const ONDA = (y) => `M-20 ${y} q5 -5 10 0 t10 0 t10 0 v4 q-5 -5 -10 0 t-10 0 t-10 0 Z`;
  const PINHO = (cx, topo, larg, alt) => {
    const t = (y, w) => [`M${cx} ${y} L${cx - w} ${y + alt} L${cx + w} ${y + alt} Z`, `M${cx} ${y} L${cx + w} ${y + alt} L${cx} ${y + alt} Z`];
    const [a, ad] = t(topo, larg * 0.62), [b, bd] = t(topo + alt * 0.55, larg * 0.85), [c, cd] = t(topo + alt * 1.1, larg);
    return [[c, 'v'], [cd, 'vd'], [b, 'v'], [bd, 'vd'], [a, 'v'], [ad, 'vd'], [`M${cx - 1.4} ${topo + alt * 2.1} H${cx + 1.4} V${topo + alt * 2.1 + 4} H${cx - 1.4} Z`, 't']];
  };
  const RELEVO = {
    planicie: [['M-20 13 Q-9 -3 4 13 Z', 'v'], ['M-2 13 Q9 1 20 13 Z', 'vd'], ['M-14 8 l-1.5 -5 M-14 8 l1 -4 M-14 8 l3 -3 M8 9 l-1 -4 M8 9 l2 -3', 'kd'], ['M-6 3 m-1.6 0 a1.6 1.6 0 1 0 3.2 0 a1.6 1.6 0 1 0 -3.2 0', 'w'], ['M13 6 m-1.6 0 a1.6 1.6 0 1 0 3.2 0 a1.6 1.6 0 1 0 -3.2 0', 'y']],
    floresta: [...PINHO(-11, -12, 6, 5), ...PINHO(5, -15, 7.5, 6), ...PINHO(15, -6, 5, 4)],
    montanha: [['M-4 -12 L-20 13 L-2 13 Z', 'l'], ['M-4 -12 L-2 13 L10 13 Z', 'd'], ['M-4 -12 L-8.6 -4.4 L-6.2 -5.6 L-4 -3.4 L-1.8 -5.8 L-0.2 -4.4 Z', 'w'], ['M9 -4 L0 13 L10 13 Z', 'm'], ['M9 -4 L10 13 L20 13 Z', 'd'], ['M9 -4 L6.5 0.5 L8.5 -0.5 L9.8 0.8 L11.4 -0.4 Z', 'w']],
    rio: [[ONDA(-8), 'a'], [ONDA(1), 'a'], [ONDA(10), 'ad'], ['M-16 -7 q3 -3 6 0 M2 2 q3 -3 6 0 M-10 11 q3 -3 6 0', 'kw']],
    deserto: [['M-20 13 Q-8 -7 5 13 Z', 's'], ['M-5 13 Q8 -3 20 13 Z', 'sd'], ['M-8 -1 Q-4 3 -2 9', 'kd'], ['M13 5 V-7 M13 -2 H9 V-6 M13 0 H17 V-4', 'kv']],
    pantano: [['M-19 10 Q-19 5 -4 5 Q10 5 10 10 Q10 15 -4 15 Q-19 15 -19 10 Z', 'a'], ['M-12 9 V-8 M-12 -8 l-2 -3 M-5 9 V-3 M-5 -3 l2 -4 M3 9 V-10 M3 -10 l-1 -3 M15 11 V0', 'kd'], ['M14 12 m-3.2 0 a3.2 3.2 0 1 0 6.4 0 a3.2 3.2 0 1 0 -6.4 0', 'v']],
    ruinas: [['M-16 13 V-4 L-10 -8 V13 Z', 'm'], ['M-4 13 V-12 H4 V-2 L8 -4 V13 Z', 'l'], ['M12 13 V2 H18 V13 Z', 'd'], ['M-1 -8 h2 v4 h-2 Z M-13 0 h2 v3 h-2 Z', 'd'], ['M-18 13 H20', 'kd']],
    radioativa: [[TREVO, 'y'], ['M0 0 m-9 0 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0', 'kd']],
    esgoto: [['M-14 -10 H14 V10 H-14 Z', 'd'], ['M-14 -3 H14 M-14 4 H14 M-6 -10 V10 M2 -10 V10 M10 -10 V10', 'kl']],
  };
  // cor da névoa por estilo
  const FOG = { perg: 'rgba(38,24,10,.58)', classico: 'rgba(8,10,16,.55)', pixel: 'rgba(14,12,27,.72)', nanquim: 'rgba(232,225,205,.78)', neon: 'rgba(2,4,12,.82)', ilus: 'rgba(18,30,38,.72)' };
  const ESTILOS = [['perg', '📜 Pergaminho'], ['classico', '🧭 Clássico'], ['pixel', '👾 Pixel art'], ['nanquim', '🖋️ Nanquim'], ['neon', '🌃 Neon cyberpunk'], ['ilus', '🖼 Ilustrado (seus PNGs)']];
  const TIPO_PIN = { lugar: ['🏘️', '🏙️'], bairro: ['🏛️', '🏢'], ponto: ['📍', '📍'], interno: ['🚪', '🚪'] };
  const hash = (c, r) => (((c * 73856093) ^ (r * 19349663)) >>> 0);

  // elemento <g> do relevo de um terreno, com variação por hexágono (espelhamento e escala)
  function relevo(tid, c, r) {
    const forma = RELEVO[tid];
    if (!forma) return null;
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'rv');
    const hs = hash(c, r);
    const esc = 0.86 + ((hs >> 3) % 4) * 0.05;
    g.setAttribute('transform', `scale(${hs & 1 ? -esc : esc} ${esc})`);
    for (const [d, cl] of forma) {
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d);
      p.setAttribute('class', 'rv-' + cl);
      g.append(p);
    }
    return g;
  }
  RPG.mapaArte = { relevo, FOG, ESTILOS, TIPO_PIN, RELEVO };
})();
