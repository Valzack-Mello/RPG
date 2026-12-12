// Cenas ilustradas do mapa (0.100): cada terreno preenche o hexágono inteiro e os locais ganham ilustrações
// (vila, cidade, castelo, caverna…). Tudo é desenho vetorial: cada peça é [caminho SVG, classe de cor, atributos?].
// As cores vêm das variáveis CSS --rv-* de cada estilo (as mesmas do relevo antigo).
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const NS = 'http://www.w3.org/2000/svg';
  const n1 = (v) => (Math.round(v * 10) / 10).toString();

  // ---------- números e formas ----------
  const hash = (c, r) => (((c * 73856093) ^ (r * 19349663)) >>> 0);
  const sorteio = (seed) => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const poly = (pts) => 'M' + pts.map((p) => n1(p[0]) + ' ' + n1(p[1])).join(' L') + ' Z';
  const ret = (x, y, w, h) => `M${n1(x)} ${n1(y)} h${n1(w)} v${n1(h)} h${n1(-w)} Z`;
  const elip = (cx, cy, rx, ry) => `M${n1(cx - rx)} ${n1(cy)} a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(2 * rx)} 0 a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-2 * rx)} 0 Z`;
  const circ = (cx, cy, r) => elip(cx, cy, r, r);
  const mover = (pecas, x, y, s = 1, extra = {}) => pecas.map(([d, c, a]) => [d, c, { ...(a || {}), transform: `translate(${n1(x)} ${n1(y)}) scale(${s})` + (extra.espelha ? ' scale(-1 1)' : '') }]);
  const HEX = (k) => poly([-90, -30, 30, 90, 150, 210].map((a) => [k * Math.cos((a * Math.PI) / 180), k * Math.sin((a * Math.PI) / 180)]));
  const dentro = (x, y, k = 0.9) => Math.abs(x) <= 34.6 * k && Math.abs(y) <= (40 - Math.abs(x) * 0.5774) * k;
  // pontos espalhados dentro do hexágono, sem ficarem colados (ordenados de cima para baixo)
  function espalhar(rnd, n, dist, k = 0.86, evita = []) {
    const pts = [];
    for (let t = 0; t < n * 40 && pts.length < n; t++) {
      const x = (rnd() * 2 - 1) * 34, y = (rnd() * 2 - 1) * 38;
      if (!dentro(x, y, k)) continue;
      if (pts.some((p) => Math.hypot(p[0] - x, p[1] - y) < dist)) continue;
      if (evita.some((e) => Math.hypot(e[0] - x, e[1] - y) < e[2])) continue;
      pts.push([x, y]);
    }
    return pts.sort((a, b) => a[1] - b[1]);
  }

  // ---------- peças reutilizáveis (origem no pé da peça) ----------
  const pinho = (larg = 6, alt = 5) => {
    const t = (y, w) => [`M0 ${y} L${-w} ${y + alt} L${w} ${y + alt} Z`, `M0 ${y} L${w} ${y + alt} L0 ${y + alt} Z`];
    const [a, ad] = t(-15, larg * 0.62), [b, bd] = t(-15 + alt * 0.55, larg * 0.85), [c, cd] = t(-15 + alt * 1.1, larg);
    return [[ret(-1.3, -3.6, 2.6, 3.6), 't'], [c, 'vd'], [cd, 'vd', { opacity: 0.55 }], [b, 'v'], [bd, 'vd'], [a, 'v'], [ad, 'vd']];
  };
  const carvalho = () => [[ret(-1.2, -6, 2.4, 6), 't'], [circ(0, -10, 6.5), 'v'], [circ(2.4, -7.6, 4.2), 'vd', { opacity: 0.55 }], [circ(-2.5, -12, 2.4), 'v', { opacity: 0.8 }]];
  const arbusto = () => [[elip(0, -2.5, 5, 3.4), 'vd'], [elip(-1, -3.4, 3.4, 2.4), 'v']];
  const toco = () => [[ret(-2.5, -3, 5, 3), 't'], [elip(0, -3, 2.5, 1), 'sd']];
  const pico = (w, h, neve = true) => {
    const cap = [[0, -h], [-w * 0.3, -h * 0.68], [-w * 0.12, -h * 0.74], [w * 0.05, -h * 0.64], [w * 0.2, -h * 0.72], [w * 0.3, -h * 0.68]];
    return [[poly([[0, -h], [-w, 0], [w * 0.15, 0]]), 'l'], [poly([[0, -h], [w * 0.15, 0], [w, 0]]), 'd'], ...(neve ? [[poly(cap), 'w']] : []), [`M${n1(-w * 0.35)} ${n1(-h * 0.35)} l${n1(w * 0.18)} ${n1(h * 0.16)}`, 'kd'], [`M${n1(w * 0.4)} ${n1(-h * 0.3)} l${n1(-w * 0.1)} ${n1(h * 0.2)}`, 'kd']];
  };
  const pedra = (s = 1) => [[poly([[-4 * s, 0], [-3 * s, -3.4 * s], [0.5 * s, -4.6 * s], [3.6 * s, -2.4 * s], [4.4 * s, 0]]), 'm'], [poly([[0.5 * s, -4.6 * s], [3.6 * s, -2.4 * s], [4.4 * s, 0], [0.5 * s, 0]]), 'd', { opacity: 0.6 }]];
  const capim = () => [['M-3 0 l-1.5 -4 M-1 0 l-0.5 -5 M1 0 l1 -4.5 M3 0 l2 -3.5', 'kv']];
  const flor = (cor) => [['M0 0 v-3', 'kv'], [circ(0, -4, 1.5), cor]];
  const junco = () => [['M-3 0 V-9 M0 0 V-12 M3 0 V-8', 'kv'], [elip(0, -12.4, 1.1, 2.2), 't'], [elip(-3, -9.4, 1, 1.9), 't']];
  const cacto = () => [[`M-1.6 0 V-12 a1.6 1.6 0 0 1 3.2 0 V0 Z`, 'v'], ['M1.6 -5 h3 a1.4 1.4 0 0 0 1.4 -1.4 V-9 a1.2 1.2 0 0 0 -2.4 0 V-7 H1.6 Z', 'v'], ['M-1.6 -3 h-3 a1.4 1.4 0 0 1 -1.4 -1.4 V-7 a1.2 1.2 0 0 1 2.4 0 V-5 h2 Z', 'v'], ['M0 0 V-12', 'kv']];
  const ondaLinha = (x, y, w) => `M${n1(x)} ${n1(y)} q${n1(w / 8)} -2 ${n1(w / 4)} 0 t${n1(w / 4)} 0 t${n1(w / 4)} 0 t${n1(w / 4)} 0`;
  const casa = (w = 10, h = 7, teto = 't', parede = 'w') => {
    const tx = poly([[-w / 2 - 1.4, -h], [0, -h - w * 0.5], [w / 2 + 1.4, -h]]);
    return [[ret(-w / 2, -h, w, h), parede], [ret(0, -h, w / 2, h), 'd', { opacity: 0.28 }], [tx, teto], [poly([[0, -h - w * 0.5], [w / 2 + 1.4, -h], [0.4, -h]]), 'd', { opacity: 0.3 }], [ret(-w * 0.12, -h * 0.55, w * 0.24, h * 0.55), 't'], [ret(-w * 0.38, -h * 0.75, w * 0.18, w * 0.18), 'y'], [ret(w * 0.2, -h * 0.75, w * 0.18, w * 0.18), 'y']];
  };
  const predio = (w = 8, h = 16, cor = 'l') => {
    const jan = [];
    for (let y = -h + 3; y < -3; y += 4.4) for (let x = -w / 2 + 1.6; x < w / 2 - 1.8; x += 3.4) jan.push([ret(x, y, 1.8, 2), 'y']);
    return [[ret(-w / 2, -h, w, h), cor], [ret(0, -h, w / 2, h), 'd', { opacity: 0.28 }], [ret(-w / 2 - 0.8, -h - 1.2, w + 1.6, 1.6), 'd'], ...jan];
  };
  const torreRedonda = (w = 8, h = 20, teto = 't') => {
    const ameias = [];
    for (let i = 0; i < 4; i++) ameias.push([ret(-w / 2 + i * (w / 4) + 0.2, -h - 2.4, w / 4 - 0.6, 2.6), 'l']);
    return [[ret(-w / 2, -h, w, h), 'l'], [ret(0, -h, w / 2, h), 'd', { opacity: 0.3 }], ...ameias, [ret(-0.7, -h * 0.6, 1.4, 4), 'd'], [ret(-0.7, -h * 0.3, 1.4, 4), 'd'], [poly([[-w / 2 - 1, -h - 2.4], [0, -h - 2.4 - w * 0.95], [w / 2 + 1, -h - 2.4]]), teto]];
  };
  const torreSimples = (w = 8, h = 20) => {
    const ameias = [];
    for (let i = 0; i < 3; i++) ameias.push([ret(-w / 2 + i * (w / 2.4) + 0.1, -h - 2.4, w / 3.6, 2.6), 'l']);
    return [[ret(-w / 2, -h, w, h), 'l'], [ret(0, -h, w / 2, h), 'd', { opacity: 0.3 }], ...ameias, [ret(-0.7, -h * 0.65, 1.4, 4), 'd'], [ret(-0.7, -h * 0.3, 1.4, 4), 'd']];
  };
  const bandeira = (cor = 'y') => [['M0 0 V-9', 'kd'], [poly([[0, -9], [6, -7], [0, -5]]), cor]];
  const barraca = (cor = 'w') => [[poly([[-7, 0], [0, -9], [7, 0]]), cor], [poly([[0, -9], [7, 0], [1.4, 0]]), 'd', { opacity: 0.3 }], [poly([[-1.8, 0], [0, -4.5], [1.8, 0]]), 'd'], ['M0 -9 V-11', 'kd']];
  const fogueira = () => [[ret(-4, -1.2, 8, 1.6), 't'], [poly([[-2.6, -1], [0, -7], [2.6, -1]]), 'y'], [poly([[-1.2, -1], [0, -4], [1.2, -1]]), 'w']];
  const caixote = () => [[ret(-3, -5, 6, 5), 't'], ['M-3 -5 L3 0 M3 -5 L-3 0', 'kd']];
  const tumulo = (cruz = false) => (cruz ? [['M0 0 V-9 M-3 -6.5 H3', 'kd'], [ret(-1.2, -9, 2.4, 9), 'l']] : [['M-3 0 V-6 a3 3 0 0 1 6 0 V0 Z', 'l'], ['M0 -7.5 V-3 M-1.8 -5.5 H1.8', 'kd']]);
  const colunaQuebrada = (h = 12) => [[ret(-2.4, -h, 4.8, h), 'l'], [ret(0, -h, 2.4, h), 'd', { opacity: 0.3 }], [poly([[-2.4, -h], [-1, -h - 2], [0.4, -h - 0.6], [2.4, -h - 1.6], [2.4, -h]]), 'l'], [ret(-3.4, -1.6, 6.8, 1.6), 'm']];
  const arco = () => [[`M-8 0 V-9 a8 8 0 0 1 16 0 V0 H5 V-9 a5 5 0 0 0 -10 0 V0 Z`, 'l'], [`M0 -17 l0 3`, 'kd']];
  const barco = () => [[poly([[-9, -3], [9, -3], [6, 2], [-6, 2]]), 't'], ['M0 -3 V-17', 'kd'], [poly([[0.8, -16], [8, -5], [0.8, -5]]), 'w'], [poly([[-0.8, -14], [-6, -5], [-0.8, -5]]), 'w', { opacity: 0.85 }]];
  const cerca = (n = 4) => {
    const s = [];
    for (let i = 0; i < n; i++) s.push([ret(i * 4, -5, 1.2, 5), 't']);
    s.push(['M0 -3.6 H' + (n * 4 - 2.8) + ' M0 -1.6 H' + (n * 4 - 2.8), 'kd']);
    return s;
  };
  const poste = () => [[ret(-0.8, -9, 1.6, 9), 't'], [circ(0, -10, 1.6), 'y']];

  const pinhoNeve = () => [[ret(-1.3, -3.6, 2.6, 3.6), 't'], [poly([[0, -16], [-6.4, -4.6], [6.4, -4.6]]), 'vd'], [poly([[0, -16], [-3.4, -10], [0, -11.4], [3.4, -10]]), 'w'], [poly([[-6.4, -4.6], [-3.4, -8], [0, -5.4], [3.4, -8], [6.4, -4.6]]), 'w']];
  const palmeira = () => [['M0 0 Q4 -8 1.4 -17', 't', { traco: ['t', 2.2] }], ['M1.4 -17 Q-8 -22 -13 -15 Q-6 -17 1.4 -17 Z', 'v'], ['M1.4 -17 Q9 -23 14 -15 Q7 -18 1.4 -17 Z', 'vd'], ['M1.4 -17 Q-2 -26 -8 -25 Q-1 -23 1.4 -17 Z', 'v'], ['M1.4 -17 Q5 -26 10 -24 Q4 -22 1.4 -17 Z', 'vd'], [circ(0.4, -15.4, 1.3), 't']];
  const arvoreSeca = () => [['M0 0 V-14 M0 -7 L-5 -12 M0 -10 L5 -15 M0 -13 L-2.6 -17', 't', { traco: ['t', 1.8] }]];
  const brasa = (x, y) => [circ(x, y, 1), 'y', { opacity: 0.9 }];

  // ---------- terrenos ----------
  const base = (cls, op = 0.5) => [[HEX(39.5), cls, { opacity: op }]];
  function cena(tid, rnd) {
    const out = [];
    const arv = (pts, f) => pts.forEach(([x, y]) => out.push(...mover(f(), x, y, 0.8 + rnd() * 0.45, { espelha: rnd() < 0.5 })));
    switch (tid) {
      case 'planicie': {
        out.push(...base('v', 0.42));
        out.push(['M-40 8 Q-24 -8 -6 6 T40 4 V44 H-40 Z', 'v'], ['M-40 22 Q-18 8 4 22 T40 18 V44 H-40 Z', 'vd', { opacity: 0.55 }], ['M-6 6 Q10 -6 40 4 V12 Q18 4 -6 6 Z', 'v', { opacity: 0.6 }]);
        const pts = espalhar(rnd, 9, 10.5, 0.82);
        pts.forEach(([x, y], i) => {
          const s = 0.75 + rnd() * 0.4;
          if (i % 4 === 0) out.push(...mover(carvalho(), x, y + 4, s));
          else if (i % 4 === 1) out.push(...mover(flor(['w', 'y', 'w', 'y'][i % 4]), x, y, 1));
          else if (i % 4 === 2) out.push(...mover(arbusto(), x, y + 2, s));
          else out.push(...mover(capim(), x, y, 1));
        });
        break;
      }
      case 'floresta': {
        out.push(...base('vd', 0.55), [ret(-40, 14, 80, 30), 'v', { opacity: 0.12 }]);
        const pts = espalhar(rnd, 13, 10.5, 0.86);
        pts.forEach(([x, y], i) => {
          const s = 0.85 + rnd() * 0.55;
          out.push(...mover(i % 5 === 4 ? carvalho() : pinho(6.4, 5.4), x, y + 7, s, { espelha: rnd() < 0.5 }));
        });
        break;
      }
      case 'montanha': {
        out.push(...base('m', 0.42), ['M-40 22 Q-20 6 0 18 T40 14 V44 H-40 Z', 'd', { opacity: 0.35 }]);
        out.push(...mover(pico(18, 24, true), -17, 14), ...mover(pico(17, 20, true), 19, 16), ...mover(pico(25, 38, true), 0, 11));
        out.push(...mover(pico(9, 11, false), -27, 26), ...mover(pico(9, 10, false), 27, 27), ...mover(pedra(1), -8, 29), ...mover(pedra(0.8), 9, 30), ...mover(pinho(4.4, 3.6), 22, 31, 0.6), ...mover(pinho(4.4, 3.6), -21, 30, 0.55));
        break;
      }
      case 'rio': {
        out.push(...base('a', 0.5));
        out.push(['M-40 -42 L-40 -6 Q-22 -12 -14 -24 Q-8 -34 -10 -42 Z', 'v', { opacity: 0.85 }], ['M40 44 L40 8 Q22 14 15 26 Q10 36 12 44 Z', 'v', { opacity: 0.85 }], ['M-40 -6 Q-22 -12 -14 -24', 'kd'], ['M40 8 Q22 14 15 26', 'kd']);
        for (let i = 0; i < 7; i++) out.push([ondaLinha(-26 + ((i * 17) % 22) - 6, -28 + i * 9.5, 22), 'kw']);
        out.push(...mover(pedra(0.8), 4, 4), ...mover(pedra(0.6), -9, 20), ...mover(carvalho(), -28, -14, 0.7), ...mover(carvalho(), 27, 25, 0.7), ...mover(junco(), 20, 36, 0.6), ...mover(junco(), -23, -2, 0.6));
        break;
      }
      case 'deserto': {
        out.push(...base('s', 0.55));
        out.push(['M-40 2 Q-24 -16 -4 2 Q10 -8 40 6 V44 H-40 Z', 's'], ['M-4 2 Q10 -8 40 6 V14 Q18 4 -4 2 Z', 'sd', { opacity: 0.8 }], ['M-40 20 Q-16 6 6 22 Q22 12 40 24 V44 H-40 Z', 'sd', { opacity: 0.7 }], ['M6 22 Q22 12 40 24 V30 Q22 20 6 22 Z', 'sd']);
        out.push(['M-26 -12 q4 -4 8 0 M12 -20 q5 -4 10 0 M-8 -24 q3 -3 6 0', 'kd'], ['M-30 14 q6 -2 10 1 M14 30 q6 -2 12 1', 'kd']);
        out.push(...mover(cacto(), -22, 20, 0.9), ...mover(cacto(), 18, 12, 0.7), ...mover(pedra(0.8), 6, 30), ...mover(pedra(0.6), -12, 33));
        out.push([circ(22, -26, 4.2), 'y']);
        break;
      }
      case 'pantano': {
        out.push(...base('vd', 0.6));
        out.push([elip(-12, 12, 17, 7), 'a'], [elip(14, -10, 15, 6), 'a'], [elip(18, 24, 11, 5), 'ad'], [elip(-18, -18, 9, 4), 'ad']);
        out.push([ondaLinha(-24, 12, 16), 'kw'], [ondaLinha(6, -10, 14), 'kw']);
        [[-26, 4], [-4, 22], [28, 4], [-8, -26], [20, 32], [-30, 26]].forEach(([x, y], i) => out.push(...mover(junco(), x, y, 0.8 + (i % 3) * 0.12)));
        out.push([elip(-8, 14, 3, 1.6), 'v'], [elip(10, -8, 3, 1.6), 'v'], [elip(22, 26, 2.4, 1.3), 'v'], ...mover(toco(), 24, -22), ...mover(arbusto(), -24, -10, 0.9), ['M26 -22 q-4 -6 -2 -13 M24 -28 l3 -4', 'kd']);
        break;
      }
      case 'ruinas': {
        out.push(...base('d', 0.4), ['M-40 16 Q-20 6 0 14 T40 12 V44 H-40 Z', 'm', { opacity: 0.5 }]);
        out.push(...mover(arco(), 0, 6, 1.1), ...mover(colunaQuebrada(14), -20, 14), ...mover(colunaQuebrada(8), 20, 18), ...mover(colunaQuebrada(18), 24, -2, 0.8), ...mover(pedra(1), -6, 27), ...mover(pedra(0.7), 10, 29), ...mover(pedra(0.8), -26, 26), ...mover(capim(), 6, 14), ...mover(capim(), -14, 24), ...mover(arbusto(), 30, 26, 0.8));
        out.push([ret(-30, -22, 12, 7), 'l'], [ret(-30, -22, 6, 7), 'd', { opacity: 0.3 }], ['M-30 -18 h12', 'kd']);
        break;
      }
      case 'radioativa': {
        out.push(...base('y', 0.32));
        out.push([circ(0, 0, 25), 'y', { opacity: 0.28 }], [circ(0, 0, 18), 'y', { opacity: 0.3 }]);
        const tv = (a) => [`M${n1(5 * Math.cos(((a - 30) * Math.PI) / 180))} ${n1(5 * Math.sin(((a - 30) * Math.PI) / 180))} L${n1(15 * Math.cos(((a - 30) * Math.PI) / 180))} ${n1(15 * Math.sin(((a - 30) * Math.PI) / 180))} A15 15 0 0 1 ${n1(15 * Math.cos(((a + 30) * Math.PI) / 180))} ${n1(15 * Math.sin(((a + 30) * Math.PI) / 180))} L${n1(5 * Math.cos(((a + 30) * Math.PI) / 180))} ${n1(5 * Math.sin(((a + 30) * Math.PI) / 180))} A5 5 0 0 0 ${n1(5 * Math.cos(((a - 30) * Math.PI) / 180))} ${n1(5 * Math.sin(((a - 30) * Math.PI) / 180))} Z`, 'y'];
        [-90, 30, 150].forEach((a) => out.push(tv(a)));
        out.push([circ(0, 0, 2.6), 'd'], [circ(0, 0, 21), 'kd', { fill: 'none' }]);
        out.push(['M-34 14 l9 -4 l5 6 l9 -2 M18 26 l8 -6 l7 4 M-20 -28 l8 5 l-1 8 M24 -22 l7 3', 'kd']);
        out.push([ret(-30, 22, 7, 9), 'd'], [ret(-30, 24, 7, 2), 'y'], [ret(22, -2, 6, 8), 'd'], [ret(22, 0, 6, 2), 'y'], [elip(-22, -8, 5, 2.4), 'y', { opacity: 0.6 }]);
        break;
      }
      case 'esgoto': {
        out.push(...base('d', 0.55));
        for (let y = -36; y < 40; y += 8) out.push([`M-40 ${y} H40`, 'kl', { opacity: 0.5 }]);
        for (let y = -36, i = 0; y < 40; y += 8, i++) for (let x = -40 + (i % 2) * 8; x < 40; x += 16) out.push([`M${x} ${y} v8`, 'kl', { opacity: 0.5 }]);
        out.push([ret(-40, -6, 80, 14), 'a'], [ret(-40, -6, 80, 3), 'ad'], [ondaLinha(-34, 2, 22), 'kw'], [ondaLinha(2, 4, 22), 'kw']);
        out.push([ret(-40, -20, 80, 5), 'm'], [ret(-40, -20, 80, 1.8), 'l'], [circ(-26, -17.5, 1.4), 'd'], [circ(0, -17.5, 1.4), 'd'], [circ(26, -17.5, 1.4), 'd']);
        out.push([ret(-6, 8, 12, 12), 'd'], ['M-6 12 h12 M-6 16 h12 M0 8 v12', 'kl'], [ret(-9, -20, 4, 14), 'm'], [ret(-9, -20, 2, 14), 'l'], [ret(20, 8, 8, 4), 'v', { opacity: 0.8 }]);
        break;
      }
      // ----- terrenos de cidade (1.11: cada um mostra UMA coisa só, para o mapa ficar limpo e fácil de ler) -----
      // ruas e muralhas correm de lado a lado do hexágono, então hexágonos vizinhos se emendam numa linha contínua
      case 'rua': {
        out.push(...base('l', 0.3), [ret(-40, -11, 80, 22), 'm'], [ret(-40, -11, 80, 2.4), 'd', { opacity: 0.85 }], [ret(-40, 8.6, 80, 2.4), 'd', { opacity: 0.85 }]);
        for (let i = 0; i < 4; i++) out.push([`M-40 ${-6 + i * 4.4} H40`, 'kd', { opacity: 0.4 }]);
        for (let i = 0; i < 4; i++) for (let x = -40 + (i % 2) * 5; x < 40; x += 10) out.push([`M${x} ${-6 + i * 4.4 - 4.4 + 4.4 * 0} v4.4`, 'kd', { opacity: 0.35 }]);
        break;
      }
      case 'praca': {
        out.push(...base('l', 0.3), [circ(0, 0, 33), 'm'], [circ(0, 0, 29), 'l', { opacity: 0.75 }]);
        for (let a = 0; a < 360; a += 30) out.push([`M${n1(Math.cos((a * Math.PI) / 180) * 11)} ${n1(Math.sin((a * Math.PI) / 180) * 11)} L${n1(Math.cos((a * Math.PI) / 180) * 29)} ${n1(Math.sin((a * Math.PI) / 180) * 29)}`, 'kd', { opacity: 0.3 }]);
        out.push([circ(0, 0, 13), 'm'], [circ(0, 0, 10.5), 'a'], [circ(0, 0, 4), 'l'], [circ(0, 0, 2.4), 'a'], ['M0 0 V-8 M0 -3 q-5 -6 -8 -2 M0 -3 q5 -6 8 -2', 'kw']);
        break;
      }
      case 'beco': {
        out.push(...base('d', 0.55), [ret(-40, -40, 80, 24), 'l'], [ret(-40, -19, 80, 3), 'd', { opacity: 0.6 }], [ret(-40, 16, 80, 24), 'm'], [ret(-40, 16, 80, 3), 'd', { opacity: 0.6 }]);
        for (let y = -36; y < -19; y += 6) out.push([`M-40 ${y} H40`, 'kd', { opacity: 0.3 }]);
        for (let y = 22; y < 40; y += 6) out.push([`M-40 ${y} H40`, 'kd', { opacity: 0.3 }]);
        out.push([ret(-40, -13, 80, 26), 'm', { opacity: 0.75 }]);
        for (let i = 0; i < 3; i++) out.push([`M-40 ${-6 + i * 6} H40`, 'kd', { opacity: 0.2 }]);
        break;
      }
      case 'portao': {
        out.push(...base('v', 0.4), [ret(-40, -2, 80, 30), 'l'], [ret(-40, -2, 80, 4), 'm']);
        for (let i = 0; i < 11; i++) out.push([ret(-39 + i * 7.2, -6, 4.2, 4.5), 'l']);
        out.push(['M-40 10 H40 M-40 18 H40 M-26 2 V10 M-10 10 V18 M24 2 V10 M10 10 V18', 'kd', { opacity: 0.35 }]);
        out.push([`M-11 28 V10 a11 11 0 0 1 22 0 V28 Z`, 'd'], ['M-11 10 a11 11 0 0 1 22 0', 'kd'], ['M-5 28 V6 M0 28 V4 M5 28 V6', 'kd', { opacity: 0.6 }], [ret(-14, 26, 28, 3), 'm']);
        break;
      }
      case 'muralha': {
        out.push(...base('v', 0.4), [ret(-40, -12, 80, 30), 'l'], [ret(-40, -12, 80, 4), 'm'], [ret(-40, 15, 80, 3), 'd', { opacity: 0.5 }]);
        for (let i = 0; i < 11; i++) out.push([ret(-39 + i * 7.2, -17, 4.2, 5), 'l']);
        for (let r = 0; r < 4; r++) out.push([`M-40 ${-4 + r * 6} H40`, 'kd', { opacity: 0.4 }]);
        for (let r = 0; r < 4; r++) for (let x = -40 + (r % 2) * 8; x < 40; x += 16) out.push([`M${x} ${-4 + r * 6 - 6 * 0} v-6`, 'kd', { opacity: 0.3 }]);
        break;
      }
      case 'ponte': {
        out.push(...base('a', 0.5));
        for (let i = 0; i < 3; i++) out.push([ondaLinha(-30 + i * 22, -26 + (i % 2) * 6, 16), 'kw'], [ondaLinha(-24 + i * 20, 24 + (i % 2) * 6, 16), 'kw']);
        out.push(['M-40 -4 H40 V10 H-40 Z', 'l'], [`M-40 10 H40 V14 H-40 Z`, 'd', { opacity: 0.5 }], [`M-30 10 a9 7 0 0 0 18 0 Z M-9 10 a9 7 0 0 0 18 0 Z M12 10 a9 7 0 0 0 18 0 Z`, 'ad']);
        out.push([ret(-40, -9, 80, 5), 'm'], ['M-34 -9 v5 M-20 -9 v5 M-6 -9 v5 M8 -9 v5 M22 -9 v5 M36 -9 v5', 'kd', { opacity: 0.5 }], ['M-40 3 H40', 'kd', { opacity: 0.35, 'stroke-dasharray': '3 3' }]);
        break;
      }
      case 'cais': {
        out.push(...base('a', 0.55), [ret(-40, -42, 80, 30), 'sd', { opacity: 0.8 }], [ret(-40, -14, 80, 4), 'd', { opacity: 0.5 }]);
        for (let i = 0; i < 4; i++) out.push([ondaLinha(-30 + (i % 2) * 14, 22 + i * 5, 22), 'kw']);
        out.push([ret(-8, -14, 16, 44), 't'], ['M-8 -8 h16 M-8 0 h16 M-8 8 h16 M-8 16 h16 M-8 24 h16', 'kd', { opacity: 0.5 }]);
        [-12, 4, 16, 28].forEach((y) => out.push([ret(-11, y, 3, 3), 'd'], [ret(8, y, 3, 3), 'd']));
        break;
      }
      case 'jardim': {
        out.push(...base('v', 0.5), [elip(0, 0, 34, 30), 'v', { opacity: 0.5 }]);
        for (let i = 0; i < 5; i++) out.push([`M-30 ${-18 + i * 9} H30`, 'kv', { opacity: 0.45 }]);
        const pts = espalhar(rnd, 14, 9, 0.8);
        pts.forEach(([x, y], i) => out.push(...mover(flor(['w', 'y', 'w', 'a'][i % 4]), x, y, 1.1)));
        break;
      }
      case 'casa': {
        out.push(...base('v', 0.45), [elip(0, 8, 36, 30), 'v', { opacity: 0.5 }], [ret(-4, 22, 8, 18), 'l', { opacity: 0.8 }]);
        out.push(...mover(casa(16, 11, 't', 'w'), 0, 24, 1.55));
        out.push(...mover(arbusto(), -26, 26, 0.9), ...mover(arbusto(), 26, 26, 0.9));
        break;
      }
      // ----- paisagens novas -----
      case 'lago': {
        out.push(...base('v', 0.5), ['M-40 22 Q-18 8 0 16 T40 12 V44 H-40 Z', 'vd', { opacity: 0.45 }]);
        out.push([elip(0, 2, 31, 22), 'sd'], [elip(0, 2, 28, 19), 'a'], [elip(5, 5, 20, 12), 'ad', { opacity: 0.55 }], [elip(-9, -4, 10, 4), 'a', { opacity: 0.9 }]);
        [[-16, -2], [4, 9], [12, -7]].forEach(([x, y]) => out.push([ondaLinha(x - 6, y, 12), 'kw']));
        out.push([elip(12, 12, 3, 1.4), 'v'], [elip(-3, 13, 2.6, 1.2), 'v'], [elip(-14, 10, 2.2, 1), 'v']);
        out.push(...mover(junco(), -29, 12, 0.9), ...mover(junco(), -25, -14, 0.8), ...mover(junco(), 28, 10, 0.9), ...mover(pedra(0.8), 25, -15), ...mover(carvalho(), -31, -24, 0.85), ...mover(pinho(5, 4.5), 29, -23, 0.85), ...mover(pedra(0.6), -6, 30));
        break;
      }
      case 'colina': {
        out.push(...base('v', 0.45), ['M-40 8 Q-24 -22 -2 2 L-2 44 H-40 Z', 'v'], ['M-2 2 Q-14 8 -40 24 V44 H-2 Z', 'vd', { opacity: 0.35 }]);
        out.push(['M-14 14 Q8 -28 40 8 V44 H-14 Z', 'v'], ['M12 -10 Q28 -3 40 8 V44 H20 Z', 'vd', { opacity: 0.35 }], ['M-30 40 Q-6 30 6 16 Q14 6 20 -6', 'kd', { opacity: 0.4, 'stroke-dasharray': '3 3' }]);
        out.push(...mover(carvalho(), -24, 10, 0.95), ...mover(carvalho(), 26, 4, 0.8), ...mover(arbusto(), 4, -2, 0.8), ...mover(pedra(0.8), -4, 33), ...mover(flor('w'), 10, 28), ...mover(flor('y'), 18, 34), ...mover(flor('w'), -14, 28), ...mover(capim(), 28, 30), ...mover(capim(), -26, 34));
        break;
      }
      case 'praia': {
        out.push(...base('a', 0.6), ['M-40 -20 Q-20 -28 0 -22 T40 -24 V-42 H-40 Z', 'ad', { opacity: 0.45 }]);
        out.push(['M-40 0 Q-20 -10 0 -2 T40 -6 V44 H-40 Z', 's'], ['M-40 0 Q-20 -10 0 -2 T40 -6 V1 Q20 6 0 3 T-40 9 Z', 'sd', { opacity: 0.55 }], ['M-40 -2 Q-20 -12 0 -4 T40 -8', 'kw']);
        out.push([ondaLinha(-30, -28, 22), 'kw'], [ondaLinha(4, -16, 24), 'kw'], [ondaLinha(-20, -12, 18), 'kw']);
        out.push(...mover(palmeira(), -23, 26, 1.1), ...mover(palmeira(), 26, 32, 0.9, { espelha: true }), ...mover(pedra(0.8), 8, 22), ...mover(pedra(0.6), -4, 34), [elip(-6, 18, 1.8, 1.2), 'w'], [elip(14, 14, 1.6, 1), 'y'], ...mover(capim(), 22, 18), ...mover(barco(), 24, -14, 0.7));
        break;
      }
      case 'neve': {
        out.push(...base('w', 0.6), ['M-40 8 Q-20 -4 0 8 T40 4 V44 H-40 Z', 'l', { opacity: 0.6 }], ['M-40 26 Q-16 16 8 28 T40 24 V44 H-40 Z', 'w']);
        out.push([elip(-14, 22, 9, 3), 'a', { opacity: 0.55 }], [elip(-16, 21.4, 4, 1), 'w', { opacity: 0.8 }]);
        const pts = espalhar(rnd, 8, 12, 0.82);
        pts.forEach(([x, y]) => out.push(...mover(pinhoNeve(), x, y + 8, 0.85 + rnd() * 0.5, { espelha: rnd() < 0.5 })));
        out.push(...mover(pedra(0.9), 22, 28), ...mover(pedra(0.6), -28, 32), ['M2 30 l2 0 M6 33 l2 0 M10 30 l2 0', 'kd', { opacity: 0.4 }]);
        break;
      }
      case 'vulcao': {
        out.push(...base('d', 0.55), ['M-40 24 Q-16 14 8 26 T40 22 V44 H-40 Z', 'm', { opacity: 0.8 }]);
        out.push([poly([[-34, 30], [-9, -14], [9, -14], [34, 30]]), 'm'], [poly([[0, -14], [9, -14], [34, 30], [4, 30]]), 'd', { opacity: 0.5 }], [elip(0, -14, 9.5, 3.2), 'd'], [elip(0, -14.4, 7, 2), 'y']);
        out.push(['M-2 -12 Q-6 0 -11 12 Q-14 22 -20 30', 'y', { traco: ['y', 2.6] }], ['M4 -12 Q8 -2 6 8 Q5 18 10 30', 'y', { traco: ['y', 1.8] }]);
        out.push([circ(2, -24, 5), 'l', { opacity: 0.65 }], [circ(-4, -31, 6.2), 'l', { opacity: 0.5 }], [circ(5, -38, 7), 'l', { opacity: 0.38 }]);
        out.push(brasa(-6, -20), brasa(7, -22), brasa(0, -28), ...mover(pedra(1), -24, 33), ...mover(pedra(0.8), 24, 34), ...mover(pedra(0.6), 6, 36));
        break;
      }
      // ----- lugares: o terreno é o próprio local ilustrado, preenchendo o hexágono -----
      case 'vila': case 'cidade': case 'castelo': case 'fazenda': case 'templo': case 'cemiterio': case 'abandonada': case 'caverna': case 'mina': case 'acampamento': case 'torre': {
        const fundo = { cidade: 'l', caverna: 'm', mina: 'm', cemiterio: 'vd', abandonada: 'vd' }[tid] || 'v';
        out.push(...base(fundo, 0.55), ['M-40 24 Q-16 14 8 26 T40 22 V44 H-40 Z', fundo === 'l' ? 'm' : 'vd', { opacity: 0.35 }]);
        out.push(...artelocal(tid, rnd));
        break;
      }
      default:
        return null;
    }
    return out;
  }

  // ---------- ilustrações de locais ----------
  const LOCAIS = [
    ['vila', 'Vila / povoado'], ['cidade', 'Cidade'], ['castelo', 'Castelo / fortaleza'], ['caverna', 'Caverna'], ['ruina', 'Ruínas'], ['porto', 'Porto'],
    ['templo', 'Templo'], ['torre', 'Torre'], ['mina', 'Mina'], ['acampamento', 'Acampamento'], ['cemiterio', 'Cemitério'], ['fazenda', 'Fazenda'], ['abandonada', 'Construção abandonada'],
  ];
  const PALAVRAS = [
    ['caverna', /caverna|gruta|toca|covil|abismo|furna/], ['castelo', /castelo|fortaleza|forte\b|cidadela|fortim/], ['cemiterio', /cemit|necr|tumba|cripta|sepult/], ['mina', /\bmina|garimpo|pedreira/],
    ['porto', /porto|cais|doca|estaleiro|enseada|baia|baía/], ['templo', /templo|santu|igreja|catedral|capela|mosteiro|altar|abadia/], ['torre', /torre|farol|obelisco|atalaia/],
    ['acampamento', /acampamento|campo\b|bivaque|barraca/], ['fazenda', /fazenda|sitio|sítio|granja|moinho|rancho|plantacao|plantação|estalagem|pousada/],
    ['abandonada', /assombrad|casar[aã]o/], ['ruina', /ruina|ruína|escombro|destro|abandonad/], ['cidade', /cidade|metropole|metrópole|capital|burgo|vila grande/], ['vila', /vila|vilarejo|aldeia|povoado|vilar|arraial/],
  ];
  const norm = (t) => String(t || '').toLowerCase();
  function localDe(entrada, tipo) {
    if (!entrada) return null;
    if (entrada.arte === 'nenhuma') return null;
    if (entrada.arte && LOCAIS.some((l) => l[0] === entrada.arte)) return entrada.arte;
    const txt = norm(entrada.nome);
    for (const [id, re] of PALAVRAS) if (re.test(txt)) return id;
    return tipo === 'lugar' ? 'vila' : tipo === 'bairro' ? 'cidade' : null;
  }
  function artelocal(id, rnd) {
    const o = [];
    const chao = (cls = 'v', rx = 31, ry = 23, y = 6) => o.push([elip(0, y, rx, ry), cls, { opacity: 0.85 }], [elip(0, y + 2, rx - 4, ry - 6), 'vd', { opacity: 0.35 }]);
    switch (id) {
      case 'vila': {
        chao();
        o.push(['M-30 22 Q-8 12 4 18 Q16 24 30 14', 's', { traco: ['s', 4] }]);
        [[-19, -4, 10, 7, 't', 1], [3, -9, 11, 8, 'd', 1], [20, -1, 9, 7, 't', 1], [-6, 6, 11, 8, 'd', 1.05], [14, 14, 10, 7, 't', 1.05], [-22, 14, 9, 6, 'd', 1]].forEach(([x, y, w, h, t, s]) => o.push(...mover(casa(w, h, t, y > 5 ? 'w' : 'l'), x, y + 8, s)));
        o.push(...mover(carvalho(), 28, 4, 0.8), ...mover(carvalho(), -30, 4, 0.75), ...mover(pinho(5, 4.5), 4, -17, 0.7));
        break;
      }
      case 'cidade': {
        o.push([elip(0, 12, 32, 20), 'm', { opacity: 0.75 }]);
        o.push(['M-32 14 V-4 H-28 V-8 H-24 V-4 H-20 V-8 H-16 V-4 H16 V-8 H20 V-4 H24 V-8 H28 V-4 H32 V14 Z', 'l', { opacity: 0.9 }]);
        o.push(...mover(predio(10, 22, 'm'), -20, 14), ...mover(predio(9, 18, 'l'), -8, 10), ...mover(predio(10, 26, 'l'), 20, 14));
        o.push(...mover(torreRedonda(10, 30, 'd'), 0, 14, 1), ...mover(casa(10, 8, 't', 'w'), -24, 28, 0.95), ...mover(casa(10, 9, 'd', 'w'), -10, 31, 1), ...mover(casa(11, 8, 't', 'w'), 8, 31, 1), ...mover(casa(10, 8, 'd', 'w'), 24, 28, 0.95));
        o.push(...mover(bandeira('y'), 0, -22), ['M-30 30 Q0 22 30 30', 'kd', { opacity: 0.3, fill: 'none' }]);
        break;
      }
      case 'castelo': {
        o.push([elip(0, 14, 33, 18), 'v', { opacity: 0.8 }], ['M-24 10 L-33 32 H33 L24 10 Z', 'v', { opacity: 0.55 }]);
        o.push([ret(-26, -2, 52, 28), 'l'], [ret(0, -2, 26, 28), 'd', { opacity: 0.25 }], [ret(-26, -2, 52, 3.4), 'm']);
        for (let i = 0; i < 9; i++) o.push([ret(-25.5 + i * 6, -6, 3.4, 4.6), 'l']);
        o.push(...mover(torreRedonda(12, 36, 'd'), -26, 26), ...mover(torreRedonda(12, 36, 'd'), 26, 26), ...mover(torreSimples(15, 42), 0, 14));
        o.push([`M-6 26 V16 a6 6 0 0 1 12 0 V26 Z`, 'd'], ['M-2 26 V14 M2 26 V14', 'kd', { opacity: 0.5 }], ...mover(bandeira('y'), 0, -32), ...mover(bandeira('a'), 26, -34), ...mover(bandeira('a'), -26, -34));
        break;
      }
      case 'caverna': {
        o.push([elip(0, 12, 33, 22), 'v', { opacity: 0.5 }]);
        o.push(['M-34 28 Q-34 -2 -14 -14 Q0 -24 14 -14 Q34 -2 34 28 Z', 'm'], ['M0 -22 Q14 -14 20 -2 Q32 4 34 28 H6 Z', 'd', { opacity: 0.5 }], ['M-34 28 Q-34 -2 -14 -14', 'kd']);
        o.push(['M-14 28 Q-16 6 0 2 Q16 6 14 28 Z', 'd'], ['M-14 28 Q-16 6 0 2 Q16 6 14 28', 'kd'], ['M-10 2 l2 6 l2 -4 l2 7 l2 -5 l2 6 l2 -7 l2 5 l2 -6', 'l', { fill: 'none' }]);
        o.push(...mover(pedra(1.5), -26, 30), ...mover(pedra(1.2), 26, 31), ...mover(pedra(0.8), 18, 32), [elip(0, 29, 8, 2.4), 'y', { opacity: 0.4 }], ...mover(pinho(5, 4.4), -30, 18, 0.7), ...mover(arbusto(), 22, 28, 0.9));
        o.push(['M-8 30 l2 -3 M4 30 l-1 -4', 'kw']);
        break;
      }
      case 'ruina': {
        o.push([elip(0, 10, 31, 22), 'v', { opacity: 0.6 }], ['M-30 18 Q0 8 30 18 V30 H-30 Z', 'd', { opacity: 0.25 }]);
        o.push(...mover(arco(), 0, 18, 1.35), ...mover(colunaQuebrada(18), -26, 22), ...mover(colunaQuebrada(9), 24, 24), ...mover(colunaQuebrada(14), 28, 6, 0.8));
        o.push([ret(-30, -12, 15, 9), 'l'], [ret(-30, -12, 7, 9), 'd', { opacity: 0.3 }], ['M-30 -8 h15', 'kd']);
        o.push(...mover(pedra(1.2), -10, 30), ...mover(pedra(0.9), 8, 31), ...mover(pedra(0.7), 18, 30), ...mover(capim(), -18, 26), ...mover(arbusto(), 12, 22, 0.9), ...mover(pinho(5, 4.4), 30, 28, 0.6));
        break;
      }
      case 'porto': {
        o.push([elip(0, 12, 33, 24), 'a', { opacity: 0.8 }], [ret(-33, -8, 66, 14), 'sd', { opacity: 0.0 }]);
        o.push(['M-34 -2 Q-12 -6 6 -2 Q22 2 34 0 V-14 H-34 Z', 'sd', { opacity: 0.85 }]);
        [0, 1, 2].forEach((i) => o.push([ondaLinha(-26 + i * 6, 22 + i * 4, 22), 'kw']));
        o.push([ret(-30, -2, 40, 5), 't'], ['M-30 0.5 h40', 'kd', { opacity: 0.4 }], [ret(-4, 3, 5, 18), 't'], [ret(-26, 3, 3, 4), 'd'], [ret(-14, 3, 3, 4), 'd'], [ret(2, 3, 3, 4), 'd']);
        o.push(...mover(barco(), 16, 22, 1.2), ...mover(casa(10, 8, 'd', 'l'), -22, -3, 1), ...mover(casa(9, 7, 't', 'w'), -8, -4, 0.95), ...mover(torreRedonda(6, 20, 'd'), 22, -4, 0.9), ...mover(caixote(), -2, 0, 0.8), ...mover(caixote(), 6, 0, 0.7));
        break;
      }
      case 'templo': {
        o.push([elip(0, 12, 33, 22), 'v', { opacity: 0.6 }]);
        o.push([ret(-30, 22, 60, 5), 'l'], [ret(-26, 18, 52, 5), 'm'], [ret(-22, 14, 44, 5), 'l']);
        for (let i = 0; i < 5; i++) o.push([ret(-19 + i * 9, -8, 4, 22), 'l'], [ret(-17 + i * 9, -8, 2, 22), 'd', { opacity: 0.3 }], [ret(-20 + i * 9, -10, 6, 2.4), 'm']);
        o.push([poly([[-24, -10], [0, -28], [24, -10]]), 'l'], [poly([[0, -28], [24, -10], [0, -10]]), 'd', { opacity: 0.3 }], [circ(0, -17, 3), 'y'], [ret(-24, -12, 48, 3), 'm'], ['M0 -28 V-34 M-2.4 -31.6 H2.4', 'kd']);
        o.push(...mover(pinho(5, 4.4), -32, 24, 0.7), ...mover(pinho(5, 4.4), 32, 24, 0.7));
        break;
      }
      case 'torre': {
        o.push([elip(0, 14, 31, 22), 'v', { opacity: 0.6 }], ['M-30 30 Q-14 8 0 12 Q14 8 30 30 Z', 'm', { opacity: 0.9 }], ['M0 12 Q14 8 30 30 H8 Z', 'd', { opacity: 0.4 }]);
        o.push(...mover(torreRedonda(13, 46, 'd'), 0, 20, 0.92), [ret(-2, -14, 4, 5), 'y'], [circ(0, -30, 2), 'y'], ...mover(bandeira('a'), 0, -48), ...mover(pedra(1), -22, 30), ...mover(pedra(0.8), 22, 31), ...mover(pinho(5, 4.4), -28, 26, 0.7));
        break;
      }
      case 'mina': {
        o.push([elip(0, 12, 33, 22), 'v', { opacity: 0.45 }]);
        o.push(['M-34 28 Q-30 -6 -8 -18 Q2 -24 12 -16 Q32 -4 34 28 Z', 'm'], ['M0 -22 Q16 -16 22 -2 Q32 6 34 28 H10 Z', 'd', { opacity: 0.45 }], ...mover(pico(8, 10, false), -22, -4));
        o.push(['M-11 28 V6 H11 V28 Z', 'd'], ['M-13 28 V4 H13 V28 H10 V7 H-10 V28 Z', 't'], ['M-13 4 H13', 'kd'], ['M-4 28 H4 M-10 24 H10', 'kl', { opacity: 0.7 }]);
        o.push(...mover([[ret(-4, -5, 8, 5), 'm'], [circ(-2.6, 0.4, 1.5), 'd'], [circ(2.6, 0.4, 1.5), 'd'], [poly([[-3, -5], [-1, -8], [1, -6], [3, -8], [4, -5]]), 'y']], 0, 34, 1), ...mover(pedra(1), -26, 30), ...mover(pedra(0.7), 26, 31), ['M-22 6 L-16 -2 M-18 8 l-4 -3', 'kd']);
        break;
      }
      case 'acampamento': {
        o.push([elip(0, 12, 32, 23), 'v', { opacity: 0.75 }], [elip(0, 18, 18, 8), 'sd', { opacity: 0.45 }]);
        o.push(...mover(barraca('w'), -16, 14, 1.25), ...mover(barraca('t'), 17, 12, 1.1), ...mover(fogueira(), 2, 27, 1.15), ...mover(caixote(), -6, 33, 0.8), ...mover(toco(), 26, 28, 0.9), ...mover(toco(), -30, 28, 0.8), ...mover(pinho(5, 4.4), 4, -8, 0.8), ...mover(pinho(5, 4.4), -30, 0, 0.7), ...mover(pinho(5, 4.4), 30, -2, 0.7));
        o.push([circ(2, 22, 6), 'y', { opacity: 0.18 }]);
        break;
      }
      case 'cemiterio': {
        o.push([elip(0, 12, 33, 23), 'vd', { opacity: 0.7 }], [elip(0, 12, 33, 23), 'd', { opacity: 0.22 }]);
        o.push(...mover(cerca(6), -14, 6, 1.1));
        [[-22, 8, false], [-8, 18, true], [8, 10, false], [20, 22, true], [-24, 28, true], [4, 32, false], [28, 8, true]].forEach(([x, y, c]) => o.push(...mover(tumulo(c), x, y, 0.95)));
        o.push(['M20 -4 q-1 -8 2 -16 M22 -14 l6 -6 M21 -10 l-6 -5', 'kd', { opacity: 0.9 }], [ret(19, -4, 3, 10), 'd'], [elip(-4, 36, 20, 3), 'w', { opacity: 0.35 }], [elip(14, 30, 12, 2.4), 'w', { opacity: 0.3 }], ...mover(capim(), -14, 36), ...mover(capim(), 24, 34));
        break;
      }
      case 'fazenda': {
        o.push([elip(0, 12, 33, 23), 'v', { opacity: 0.85 }]);
        for (let i = 0; i < 4; i++) o.push([`M${-30 + i * 3} ${14 + i * 5.5} Q0 ${8 + i * 5.5} ${30 - i * 3} ${14 + i * 5.5}`, i % 2 ? 'sd' : 's', { traco: [i % 2 ? 'sd' : 's', 3], opacity: 0.85 }]);
        o.push(...mover(casa(16, 11, 'd', 'd'), -12, 8, 1), [ret(-20, -2, 6, 5), 'w'], ...mover(torreSimples(6, 18), 12, 10, 0.7), ...mover(casa(9, 7, 't', 'w'), 20, 6, 0.9), ...mover(cerca(5), -28, 26, 1), ...mover(carvalho(), 28, 22, 0.85), ...mover(carvalho(), -30, 4, 0.8));
        break;
      }
      case 'abandonada': {
        chao('vd');
        o.push([ret(-14, 2, 24, 17), 'm'], [ret(-2, 2, 12, 17), 'd', { opacity: 0.3 }], [poly([[-17, 2], [-3, -12], [11, 2]]), 't'], [poly([[-7, -5], [-2, -9], [3, -4], [0, 0], [-4, -1]]), 'd'], [ret(4, -9, 4, 8), 'l']);
        o.push([ret(-8, 10, 5, 9), 'd'], ['M-8 12 l5 2 M-8 16 l5 -1', 'kd', { opacity: 0.6 }], [ret(2, 7, 5, 5), 'd'], ['M2 9.5 h5 M4.5 7 v5', 'kd'], ['M-14 8 l6 3 M-14 14 l5 -2', 'kd', { opacity: 0.55 }]);
        o.push([poly([[14, 19], [21, 11], [24, 14], [30, 19]]), 't'], ['M16 19 l9 -4 M20 19 l8 -3', 'kd', { opacity: 0.6 }]);
        o.push(...mover(arvoreSeca(), -25, 25, 1.15), ...mover(cerca(3), -32, 31, 0.9), ['M-14 8 q-2 4 0 8 M-12 6 q-3 3 -1 7', 'kv'], ...mover(capim(), 10, 28), ...mover(pedra(0.7), 12, 30), ['M18 -12 q2 -2 4 0 q2 -2 4 0', 'kd'], ['M26 -6 q1.6 -1.6 3 0 q1.6 -1.6 3 0', 'kd']);
        break;
      }
      default:
        return null;
    }
    return o;
  }

  // ---------- montagem em elementos SVG ----------
  function montar(pecas, cls) {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', cls);
    for (const [d, c, a] of pecas) {
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d);
      p.setAttribute('class', 'rv-' + c);
      if (a) {
        for (const k of Object.keys(a)) {
          if (k === 'traco') p.setAttribute('style', `fill:none;stroke:var(--rv-${a.traco[0]});stroke-width:${a.traco[1]};stroke-linecap:round`);
          else if (k === 'fill' || k === 'stroke-dasharray') p.style.setProperty(k, a[k]);
          else p.setAttribute(k, a[k]);
        }
      }
      g.append(p);
    }
    return g;
  }
  // cena de um terreno (preenche o hexágono; cada hexágono tem a sua variação)
  function relevo(tid, c, r) {
    const pecas = cena(tid, sorteio(hash(c, r) + 17));
    if (!pecas) return null;
    const g = montar(pecas, 'rv rv-cena');
    g.setAttribute('clip-path', 'url(#clip-hexc)');
    return g;
  }
  function local(id, c, r) {
    const pecas = artelocal(id, sorteio(hash(c, r) + 91));
    if (!pecas) return null;
    const g = montar(pecas, 'rv rv-local');
    g.setAttribute('clip-path', 'url(#clip-hexc)');
    return g;
  }
  const A = (RPG.mapaArte = RPG.mapaArte || {});
  A.relevo = relevo;
  A.local = local;
  A.localDe = localDe;
  A.LOCAIS = LOCAIS;
  A.TERRENOS_CENA = ['planicie', 'floresta', 'montanha', 'rio', 'deserto', 'pantano', 'ruinas', 'radioativa', 'esgoto', 'rua', 'praca', 'beco', 'portao', 'muralha', 'ponte', 'cais', 'jardim', 'casa', 'lago', 'colina', 'praia', 'neve', 'vulcao', 'vila', 'cidade', 'castelo', 'fazenda', 'templo', 'cemiterio', 'abandonada', 'caverna', 'mina', 'acampamento', 'torre'];
  A.hexClip = `<clipPath id="clip-hexc"><path d="${HEX(39)}"/></clipPath>`;
})();
