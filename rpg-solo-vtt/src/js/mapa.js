// Mapa: hexágonos desconhecidos (sem cor, linhas pontilhadas). Botão direito num hexágono: adicionar um local
// do Registro de Viagens da Wiki. Arraste para mover e use a roda do mouse para dar zoom.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h } = RPG;
  const NS = 'http://www.w3.org/2000/svg';
  const COLS = 40;
  const LINHAS = 28;
  const R = 40; // raio do hexágono (centro até a ponta)
  const W = Math.sqrt(3) * R;

  // terrenos: vêm da configuração da campanha (nome e horas para ENTRAR no hexágono)
  const IDS_CIDADE = ['rua', 'praca', 'beco', 'portao', 'muralha', 'ponte', 'cais', 'jardim', 'casa'];
  const IDS_LUGARES = ['vila', 'cidade', 'castelo', 'fazenda', 'templo', 'cemiterio', 'abandonada', 'caverna', 'mina', 'acampamento', 'torre'];
  const IDS_ESPECIAIS = [...IDS_CIDADE, ...IDS_LUGARES];
  const terrenos = () => RPG.terrenos();
  const terrenoDe = (id) => terrenos()[id] || terrenos().planicie;
  // vizinhos da grade (sem filtro) e vizinhos "de verdade": num mapa em construção livre só contam os hexágonos que existem
  let filtroHex = null;
  const vizinhosGrade = (c, r) =>
    (r % 2 ? [[0, -1], [1, -1], [-1, 0], [1, 0], [0, 1], [1, 1]] : [[-1, -1], [0, -1], [-1, 0], [1, 0], [-1, 1], [0, 1]])
      .map(([dc, dr]) => [c + dc, r + dr])
      .filter(([a, b]) => a >= 0 && a < COLS && b >= 0 && b < LINHAS);
  const vizinhos = (c, r) => vizinhosGrade(c, r).filter(([a, b]) => !filtroHex || filtroHex(a + ',' + b));

  const el = (tag, attrs) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v);
    return e;
  };
  const centro = (c, r) => ({ x: c * W + (r % 2 ? W / 2 : 0) + W / 2 + R, y: r * R * 1.5 + R });
  const pontos = (cx, cy, raio) =>
    [0, 1, 2, 3, 4, 5].map((k) => {
      const a = (Math.PI / 180) * (60 * k - 30);
      return [cx + raio * Math.cos(a), cy + raio * Math.sin(a)].map((n) => n.toFixed(1)).join(',');
    });
  const caminho = (cx, cy) => 'M' + pontos(cx, cy, R).join('L') + 'Z';

  // efeitos feitos de vários pedacinhos (chuva ácida, Geiger, neblina), recortados no formato do hexágono
  function efeitoGrupo(tipo, c, r, x, y, defs) {
    const id = 'fxc-' + c + '-' + r;
    const cp = el('clipPath', { id });
    cp.append(el('path', { d: caminho(x, y) }));
    defs.append(cp);
    const g = el('g', { class: 'hex-fx2 fx2-' + tipo, 'clip-path': `url(#${id})`, 'pointer-events': 'none' });
    let seed = (c * 73 + r * 151 + 11) % 997;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    if (tipo === 'chuva') {
      for (let k = 0; k < 9; k++) {
        const px = x - W / 2 + (W * (k + 0.5)) / 9;
        const ln = el('line', { class: 'fx-p', x1: px, y1: y - R, x2: px - 2, y2: y - R + 11 });
        ln.style.animationDelay = (rnd() * 0.6).toFixed(2) + 's';
        ln.style.animationDuration = (0.45 + rnd() * 0.3).toFixed(2) + 's';
        g.append(ln);
      }
    } else if (tipo === 'cinzas' || tipo === 'esporos' || tipo === 'neve' || tipo === 'brasas') {
      // partículas: cinzas e neve caem; esporos e brasas sobem
      for (let k = 0; k < 10; k++) {
        const cc = el('circle', { class: 'fx-p', cx: x - W / 2 + (W * (k + 0.5)) / 10 + (rnd() - 0.5) * 6, cy: y + (tipo === 'esporos' || tipo === 'brasas' ? R * 0.9 : -R * 0.9), r: (tipo === 'neve' ? 1.6 : 1.3) + rnd() * 1.6 });
        cc.style.animationDelay = (rnd() * 2.4).toFixed(2) + 's';
        cc.style.animationDuration = (2.2 + rnd() * 1.8).toFixed(2) + 's';
        cc.style.setProperty('--dx', ((rnd() - 0.5) * 16).toFixed(1) + 'px');
        g.append(cc);
      }
    } else if (tipo === 'geiger') {
      for (let k = 0; k < 9; k++) {
        const cc = el('circle', { class: 'fx-p', cx: x + (rnd() - 0.5) * W * 0.8, cy: y + (rnd() - 0.5) * R * 1.6, r: 1.6 + rnd() * 1.6 });
        cc.style.animationDelay = (rnd() * 0.8).toFixed(2) + 's';
        cc.style.animationDuration = (0.5 + rnd() * 0.6).toFixed(2) + 's';
        g.append(cc);
      }
    } else {
      for (let k = 0; k < 3; k++) {
        const ee = el('ellipse', { class: 'fx-p', cx: x + (rnd() - 0.5) * 14, cy: y - R * 0.5 + k * R * 0.5, rx: W * 0.45, ry: 9 + rnd() * 4 });
        ee.style.animationDelay = (k * 0.35).toFixed(2) + 's';
        g.append(ee);
      }
    }
    return g;
  }


  // ---------- aparência (pode ser desligada: "Voltar ao clássico" no botão 🎨 Aparência) ----------
  const VIS_KEY = 'rpgsolo.mapaVisual';
  const VIS_PADRAO = { perg: 1, ico: 1, dn: 1, grp: 1, rel: 1, nev: 1, rot: 1, pin: 1, nom: 'hover', amb: 1, viva: 1, nuv: 1, emo: 1, esc: 1, estp: 0, trz: 1, som: 0, vol: 50, est: '', pers: 'mini' };
  const lerVis = () => {
    try {
      const v = JSON.parse(localStorage.getItem(VIS_KEY) || 'null');
      const r = v && typeof v === 'object' ? { ...VIS_PADRAO, ...v } : { ...VIS_PADRAO };
      if (!r.nv2) (r.nom = 'hover'), (r.nv2 = 1); // 0.99: nomes só ao passar o mouse por padrão
      return r;
    } catch (e) {
      return { ...VIS_PADRAO };
    }
  };
  const salvarVis = (v) => {
    try {
      localStorage.setItem(VIS_KEY, JSON.stringify(v));
    } catch (e) { /* sem armazenamento: vale só nesta sessão */ }
  };
  const CLIMAS = [['', 'Limpo'], ['chuva', '🌧️ Chuva'], ['tempestade', '⛈️ Tempestade'], ['neblina', '🌫️ Neblina'], ['neve', '❄️ Neve'], ['acida', '☣️ Chuva ácida']];

  // textura de papel (gerada uma vez, 200x200, repete)
  let papelCache = '';
  function papel() {
    if (papelCache) return papelCache;
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 200;
      const g = c.getContext('2d');
      g.fillStyle = 'rgba(0,0,0,0)';
      let seed = 12345;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 2600; i++) {
        const claro = rnd() > 0.5;
        g.fillStyle = claro ? `rgba(255,240,200,${0.05 + rnd() * 0.1})` : `rgba(90,60,20,${0.04 + rnd() * 0.09})`;
        g.fillRect(rnd() * 200, rnd() * 200, 1 + rnd() * 2, 1 + rnd() * 2);
      }
      g.lineWidth = 0.6;
      for (let i = 0; i < 40; i++) {
        g.strokeStyle = `rgba(100,70,30,${0.05 + rnd() * 0.07})`;
        g.beginPath();
        const x = rnd() * 200, y = rnd() * 200;
        g.moveTo(x, y);
        g.quadraticCurveTo(x + rnd() * 30 - 15, y + rnd() * 30 - 15, x + rnd() * 40 - 20, y + rnd() * 40 - 20);
        g.stroke();
      }
      papelCache = `url(${c.toDataURL('image/png')})`;
    } catch (e) {
      papelCache = 'none';
    }
    return papelCache;
  }

  // ícones desenhados à mão (traço de tinta), por tema e terreno; coordenadas de -20 a 20
  const trifolio = () => {
    const pol = (r, a) => `${(r * Math.cos((a * Math.PI) / 180)).toFixed(1)} ${(r * Math.sin((a * Math.PI) / 180)).toFixed(1)}`;
    return [-90, 30, 150].map((a) => `M${pol(5, a - 30)} L${pol(14, a - 30)} A14 14 0 0 1 ${pol(14, a + 30)} L${pol(5, a + 30)} A5 5 0 0 0 ${pol(5, a - 30)} Z`).join(' ') + ' M-2.5 0 a2.5 2.5 0 1 0 5 0 a2.5 2.5 0 1 0 -5 0';
  };
  const ONDAS = 'M-18 -6 q4.5 -5 9 0 t9 0 t9 0 M-18 2 q4.5 -5 9 0 t9 0 t9 0 M-18 10 q4.5 -5 9 0 t9 0 t9 0';
  const ICONES = {
    fantasia: {
      planicie: 'M-14 8 l3 -8 M-11 8 l-1 -6 M-11 8 l5 -6 M6 0 l2 -7 M8 0 l-1 -5 M8 0 l4 -5 M-2 12 h10',
      floresta: 'M-18 6 L-11 -8 L-4 6 Z M-11 6 V11 M-6 8 L3 -14 L12 8 Z M3 8 V13 M8 6 L14 -4 L20 6 Z M14 6 V10',
      montanha: 'M-20 12 L-6 -10 L2 2 L8 -6 L20 12 Z M-9 -4 L-6 -10 L-3 -4 M5 -2 L8 -6 L11 0',
      rio: ONDAS,
      deserto: 'M-20 8 q8 -14 16 0 q8 -10 16 0 q4 -5 8 0 M-12 -8 m-3 0 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0 M10 -4 v-10 M10 -10 h-4 v-3 M10 -8 h4 v-4',
      pantano: 'M-12 10 V-8 M-12 -8 l-3 -3 M-4 10 V-4 M-4 -4 l3 -4 M5 10 V-10 M5 -10 l-2 -4 M13 10 V-2 M-18 13 h30',
      rua: 'M-20 6 H20 M-20 -6 H20 M-14 0 h5 M-3 0 h6 M9 0 h5',
      praca: 'M-14 -2 a14 6 0 1 0 28 0 a14 6 0 1 0 -28 0 M0 -2 m-3 0 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0 M0 -5 V-12 M-4 -9 h8',
      beco: 'M-16 12 V-10 H-6 V12 M16 12 V-10 H6 V12 M-2 12 V-8 M2 12 V-8',
      portao: 'M-16 12 V-6 H-10 V-10 H-6 V-6 H-2 M16 12 V-6 H10 V-10 H6 V-6 H2 M-6 12 V2 a6 6 0 0 1 12 0 V12',
      muralha: 'M-20 12 V-2 H-14 V-6 H-8 V-2 H-2 V-6 H4 V-2 H10 V-6 H16 V-2 H20 V12 M-20 5 H20 M-8 -2 V5 M4 5 V12',
      ponte: 'M-20 4 H20 M-16 4 a8 9 0 0 1 16 0 M0 4 a8 9 0 0 1 16 0 M-20 -4 H20 M-14 -4 V4 M0 -4 V4 M14 -4 V4',
      cais: 'M-20 2 H20 M-12 2 V12 M0 2 V12 M12 2 V12 M-17 12 q3 -3 6 0 t6 0 t6 0 t6 0 M0 -12 V-2 M-6 -6 H6 M-6 -6 a6 6 0 0 0 6 8',
      jardim: 'M-10 10 V0 M-10 0 m-6 -4 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 M8 10 V2 M8 2 m-5 -3 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 M-18 12 H18',
      casa: 'M-14 12 V-2 L0 -12 L14 -2 V12 Z M-3 12 V4 H3 V12 M6 -1 h4 v4 h-4 Z',
    },
    cyberpunk: {
      planicie: 'M-16 -6 L-6 0 L-10 8 M-6 0 L6 -4 L12 6 M6 -4 L10 -12 M-14 12 L-4 10',
      ruinas: 'M-16 12 V-6 L-10 -10 V12 M-4 12 V-14 H4 V-4 L8 -6 V12 M12 12 V0 H18 V12 M-16 12 H18 M-1 -8 h2 M-1 -2 h2',
      floresta: 'M0 12 V0 M0 0 q-10 -4 -12 -14 M0 -2 q9 -3 11 -12 M0 6 q-7 -2 -9 -8 M-6 12 h12',
      rio: ONDAS,
      radioativa: trifolio(),
      esgoto: 'M-14 -10 H14 V10 H-14 Z M-14 -3 H14 M-14 4 H14 M-6 -10 V10 M2 -10 V10 M10 -10 V10',
      montanha: 'M-20 12 L-12 -2 L-6 4 L0 -10 L8 2 L14 -4 L20 12 Z M-2 6 l4 0',
      rua: 'M-20 6 H20 M-20 -6 H20 M-14 0 h5 M-3 0 h6 M9 0 h5',
      praca: 'M-14 -2 a14 6 0 1 0 28 0 a14 6 0 1 0 -28 0 M0 -2 m-3 0 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0 M0 -5 V-12 M-4 -9 h8',
      beco: 'M-16 12 V-10 H-6 V12 M16 12 V-10 H6 V12 M-2 12 V-8 M2 12 V-8',
      portao: 'M-16 12 V-6 H-10 V-10 H-6 V-6 H-2 M16 12 V-6 H10 V-10 H6 V-6 H2 M-6 12 V2 a6 6 0 0 1 12 0 V12',
      muralha: 'M-20 12 V-2 H-14 V-6 H-8 V-2 H-2 V-6 H4 V-2 H10 V-6 H16 V-2 H20 V12 M-20 5 H20 M-8 -2 V5 M4 5 V12',
      ponte: 'M-20 4 H20 M-16 4 a8 9 0 0 1 16 0 M0 4 a8 9 0 0 1 16 0 M-20 -4 H20 M-14 -4 V4 M0 -4 V4 M14 -4 V4',
      cais: 'M-20 2 H20 M-12 2 V12 M0 2 V12 M12 2 V12 M-17 12 q3 -3 6 0 t6 0 t6 0 t6 0 M0 -12 V-2 M-6 -6 H6 M-6 -6 a6 6 0 0 0 6 8',
      jardim: 'M-10 10 V0 M-10 0 m-6 -4 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 M8 10 V2 M8 2 m-5 -3 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 M-18 12 H18',
      casa: 'M-14 12 V-2 L0 -12 L14 -2 V12 Z M-3 12 V4 H3 V12 M6 -1 h4 v4 h-4 Z',
    },
  };

  function render(container, camp, o) {
    // 1.11: ouvintes do documento ficam registrados aqui e saem juntos quando o mapa é fechado (antes ficavam presos e acumulavam memória)
    const ouvintesDoc = [];
    const ouvirDoc = (tipo, fn, cap) => (document.addEventListener(tipo, fn, cap), ouvintesDoc.push([tipo, fn, cap]));
    camp.mapa = camp.mapa || { locais: {} };
    const mp = camp.mapa;
    mp.reveladas = mp.reveladas || {};
    mp.terreno = mp.terreno || {};
    mp.hexes = mp.hexes || {};
    filtroHex = mp.livre ? (k) => !!mp.hexes[k] : null;
    // sem névoa: tudo o que existe já está à vista
    if (mp.livre && !mp.nevoa) Object.keys(mp.hexes).forEach((k) => (mp.reveladas[k] = 1));
    const locais = mp.locais;
    let X = null; // extras 0.74 (mapa-extra.js)
    mp.escondidos = mp.escondidos || {};
    mp.estradas = mp.estradas || {};
    mp.marcas = mp.marcas || [];
    mp.perigo = mp.perigo || {};
    mp.visitadas = mp.visitadas || {};
    if (!Object.keys(mp.visitadas).length) ((mp.trilha || []).forEach((k) => (mp.visitadas[k] = 1)), mp.grupo && (mp.visitadas[mp.grupo] = 1));
    mp.explorou = mp.explorou || {};
    RPG.viagem.cfg(mp);
    RPG.mundo.cfg(mp);
    const ativasMissoes = () => (camp.missoes || []).filter((m) => m.status === 'ativa');
    let objetivos = {};
    const calcObjetivos = () => {
      objetivos = {};
      for (const m of ativasMissoes()) {
        const k = RPG.mundo.alvoDe(camp, m);
        if (k) (objetivos[k] = objetivos[k] || []).push(m);
      }
    };
    calcObjetivos();
    const largura = COLS * W + W + 2 * R;
    const altura = LINHAS * R * 1.5 + R * 2;
    let miniEl = null, miniBase = null; // mini-mapa do editor (IA2 1.158)
    let escalaEl = null; // barra de escala do mapa (IA2 1.167)
    const vb = { x: 0, y: 0, w: Math.min(largura, 1400), h: 0 };
    vb.h = vb.w * 0.62;
    vb.x = (largura - vb.w) / 2;
    vb.y = (altura - vb.h) / 2;
    if (mp.livre) {
      // mapa de local: a câmera já começa em cima dos hexágonos que existem
      const ks = Object.keys(mp.hexes).map((k) => k.split(',').map(Number)).map(([c, r]) => centro(c, r));
      if (ks.length) {
        const mx = ks.reduce((s, p) => s + p.x, 0) / ks.length, my = ks.reduce((s, p) => s + p.y, 0) / ks.length;
        vb.w = 460;
        vb.h = vb.w * 0.62;
        vb.x = mx - vb.w / 2;
        vb.y = my - vb.h / 2;
      }
    }

    // abre o mapa com a câmera mais perto, centrada no grupo (se ele já estiver no mapa)
    const w0 = vb.w; // referência de zoom para o "longe/perto"
    if (mp.grupo && !mp.livre) {
      const [gc, gr] = mp.grupo.split(',').map(Number);
      const pg = centro(gc, gr);
      vb.w = Math.min(560, vb.w);
      vb.h = vb.w * 0.62;
      vb.x = pg.x - vb.w / 2;
      vb.y = pg.y - vb.h / 2;
    } else if (mp.grupo && mp.livre) {
      const [gc, gr] = mp.grupo.split(',').map(Number);
      const pg = centro(gc, gr);
      vb.x = pg.x - vb.w / 2;
      vb.y = pg.y - vb.h / 2;
    }

    const vis = lerVis();
    const tema = (RPG.cfg() && RPG.cfg().tema) || 'fantasia';
    // estilo do mapa: sem escolha salva, o tema da campanha decide (cyberpunk = neon)
    const estiloPadrao = () => (tema === 'cyberpunk' ? 'neon' : 'perg');
    if (!['perg', 'classico', 'pixel', 'nanquim', 'neon', 'ilus'].includes(vis.est)) vis.est = vis.perg ? estiloPadrao() : 'classico';
    let pularEm = '';
    let editor = null; // modo editor: { ferr: 'nav' | 'rev' | 'oc' | idDoTerreno, vista, pintando }
    const svg = el('svg', { class: 'mapa-svg', role: 'img', 'aria-label': 'Mapa de hexágonos' });
    const defs = el('defs');
    const grade = el('g');
    // mapa ilustrado: artes PNG por cima dos hexágonos (só no estilo "Ilustrado")
    const ilus = RPG.mapaIlus.criar({ svg, defs, camp, mp, vis: () => vis, locais, R, W, centro, vizinhos, colunas: COLS, linhas: LINHAS, editor: () => editor, salvar: () => o.mudou(), redesenharHex: (k) => redesenhar(k), refazerHexes: () => redesenharTudo(), ativarEstilo: () => { vis.est = 'ilus'; salvarVis(vis); aplicarVis(); redesenharTudo(); }, toast: (m) => RPG.toast(m) });
    // nomes dos locais: camada própria, por cima de todos os hexágonos (assim um hexágono vizinho não esconde o nome)
    const nomesG = el('g', { class: 'nomes-g', 'pointer-events': 'none' });
    let listaEl = null; // lista de locais ao lado do mapa (preenchida em desenharLista)
    // filtros/recortes compartilhados pelos efeitos dos hexágonos
    defs.innerHTML = `${RPG.mapaArte.hexClip}<clipPath id="clip-hex" clipPathUnits="objectBoundingBox"><path d="M0.5 0 L1 0.25 L1 0.75 L0.5 1 L0 0.75 L0 0.25 Z"/></clipPath>
      <filter id="fx-ruido" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.85 0.35" numOctaves="1" seed="7"/><feColorMatrix type="matrix" values="3 0 0 0 -0.5  0 0 1.4 0 -0.15  0 3 0 0 -0.4  0 0 0 2 -0.5"/></filter>`;
    // hachura: a "terra desconhecida" desenhada a lápis (só aparece no estilo Pergaminho)
    defs.innerHTML += `<pattern id="hachura" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><line x1="0" y1="0" x2="0" y2="9" stroke="rgba(90,62,30,.35)" stroke-width="1.1"/></pattern>`;
    defs.innerHTML += `<pattern id="hachura-nq" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><line x1="0" y1="0" x2="0" y2="7" stroke="rgba(20,17,13,.45)" stroke-width="1"/></pattern>`;
    // névoa: uma imagem pequena e suave por cima do mapa, refeita só quando algo é revelado
    const nevoa = el('image', { class: 'nevoa-img', x: 0, y: 0, width: largura, height: altura, preserveAspectRatio: 'none', 'pointer-events': 'none' });
    const trilha = el('g', { class: 'mapa-trilha-g', 'pointer-events': 'none' });
    function desenharNevoa() {
      if ((mp.livre && !mp.nevoa) || editor) return nevoa.setAttribute('href', '');
      try {
        const esc = 0.25;
        const cv = document.createElement('canvas');
        cv.width = Math.ceil(largura * esc);
        cv.height = Math.ceil(altura * esc);
        const g = cv.getContext('2d');
        g.fillStyle = RPG.mapaArte.FOG[vis.est] || RPG.mapaArte.FOG.perg;
        g.fillRect(0, 0, cv.width, cv.height);
        g.globalCompositeOperation = 'destination-out';
        for (const k of Object.keys(mp.reveladas)) {
          const [c, r] = k.split(',').map(Number);
          const { x, y } = centro(c, r);
          g.globalAlpha = vis.nev && !mp.visitadas[k] ? 0.5 : 1; // só visto de longe: a névoa não some por completo
          const gr = g.createRadialGradient(x * esc, y * esc, R * 0.85 * esc, x * esc, y * esc, R * 1.6 * esc);
          gr.addColorStop(0, 'rgba(0,0,0,1)');
          gr.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = gr;
          g.beginPath();
          g.arc(x * esc, y * esc, R * 1.6 * esc, 0, Math.PI * 2);
          g.fill();
        }
        g.globalAlpha = 1;
        nevoa.setAttribute('href', cv.toDataURL('image/png'));
      } catch (e) { /* sem névoa suave: o mapa continua funcionando */ }
    }
    function desenharTrilha() {
      // as pegadas somem com o tempo do jogo: inteiras por 2 h, depois apagam aos poucos até sumir em 6 h
      const lista = mp.trilha || [];
      const agora = RPG.relogio.absoluto(camp);
      let T = mp.trilhaT || [];
      if (T.length < lista.length) T = mp.trilhaT = [...Array(lista.length - T.length).fill(agora), ...T];
      else if (T.length > lista.length) T = mp.trilhaT = T.slice(T.length - lista.length);
      const pts = lista.map((k) => k.split(',').map(Number));
      const segs = [];
      // pegada de bota (frente para cima): sola da frente + salto, em polígonos simples (leve de desenhar)
      const FRENTE = [[-1.6, -9], [0, -9.6], [1.6, -9], [2.6, -7], [3, -4.5], [2.4, -2.5], [1.3, -1], [-1.3, -1], [-2.4, -2.5], [-3, -4.5], [-2.6, -7]];
      const SALTO = [[-1.7, 1.2], [1.7, 1.2], [2, 3.2], [1.6, 5.6], [0, 6.2], [-1.6, 5.6], [-2, 3.2]];
      let passo = 0; // alterna pé esquerdo e direito ao longo de todo o caminho
      // só os últimos 3 hexágonos do caminho (o mapa não fica poluído)
      for (let i = Math.max(1, pts.length - 3); i < pts.length; i++) {
        const [c0, r0] = pts[i - 1], [c1, r1] = pts[i];
        if (![c0, r0, c1, r1].every(Number.isFinite)) continue;
        const idade = Math.max(0, agora - T[i]);
        const op = idade <= 120 ? 1 : Math.max(0, 1 - (idade - 120) / 240);
        const a = centro(c0, r0), b = centro(c1, r1);
        const dx = b.x - a.x, dy = b.y - a.y, comp = Math.hypot(dx, dy);
        if (op < 0.04 || comp < 1) { passo++; continue; }
        const fx = dx / comp, fy = dy / comp; // para onde o grupo andou
        const px = -fy, py = fx; // lado
        const n = Math.max(1, Math.round(comp / 22));
        const E = 1.5; // tamanho da pegada
        let d = '';
        const gl = vis.pers !== 'holo' && vis.grp && mp.grupo ? mp.grupo.split(',').map(Number) : null; // 1.106.1: sem pegadas por cima da miniatura
        const gc = gl && gl.every(Number.isFinite) ? centro(gl[0], gl[1]) : null;
        const sobre = (ox, oy) => gc && Math.hypot(ox - gc.x, oy - gc.y) < R * 0.78; // 1.115: token redondo
        for (let j = 0; j < n; j++) {
          const t = ((j + 0.5) / n) * comp, lado = (passo++ % 2 ? 1 : -1) * 4.6;
          const ox = a.x + fx * t + px * lado, oy = a.y + fy * t + py * lado;
          if (sobre(ox, oy)) continue;
          for (const poli of [FRENTE, SALTO]) {
            d += poli.map(([x, y], k) => (k ? 'L' : 'M') + (ox + (x * px - y * fx) * E).toFixed(1) + ',' + (oy + (x * py - y * fy) * E).toFixed(1)).join('') + 'Z';
          }
        }
        segs.push(el('path', { class: 'mapa-trilha', 'fill-opacity': op.toFixed(2), d, 'pointer-events': 'none' }));
      }
      trilha.replaceChildren(...segs);
    }
    const estradaG = el('g', { class: 'estradas-g', 'pointer-events': 'none' });
    const reguaG = el('g', { class: 'regua-g', 'pointer-events': 'none' });
    const marcasG = el('g', { class: 'marcas-g', 'pointer-events': 'none' });
    function desenharEstradas() {
      estradaG.replaceChildren();
      const feitos = new Set();
      for (const k of Object.keys(mp.estradas)) {
        const [c, r] = k.split(',').map(Number);
        const a = centro(c, r);
        let ligou = false;
        for (const [nc, nr] of vizinhos(c, r)) {
          const nk = nc + ',' + nr;
          if (!mp.estradas[nk]) continue;
          ligou = true;
          const id = [k, nk].sort().join('|');
          if (feitos.has(id)) continue;
          feitos.add(id);
          const b = centro(nc, nr);
          estradaG.append(el('line', { class: 'estrada-base', x1: a.x, y1: a.y, x2: b.x, y2: b.y }), el('line', { class: 'estrada-meio', x1: a.x, y1: a.y, x2: b.x, y2: b.y }));
        }
        if (!ligou) estradaG.append(el('circle', { class: 'estrada-base', cx: a.x, cy: a.y, r: 4 }));
      }
    }
    function desenharMarcas() {
      marcasG.replaceChildren();
      setTimeout(desenharClusters, 0);
      const por = {};
      mp.marcas.forEach((m) => (por[m.chave] = por[m.chave] || []).push(m));
      for (const [k, lista] of Object.entries(por)) {
        const [c, r] = k.split(',').map(Number);
        const { x, y } = centro(c, r);
        const ver = lista.slice(0, 3);
        ver.forEach((m, i) => {
          const t = el('text', { class: 'marca-pin', x: x + (i - (ver.length - 1) / 2) * 15, y: y - R * 0.5, 'text-anchor': 'middle' });
          t.textContent = m.icone;
          marcasG.append(t);
        });
        if (lista.length > 3) {
          const t = el('text', { class: 'marca-mais', x: x + 26, y: y - R * 0.5, 'text-anchor': 'middle' });
          t.textContent = '+' + (lista.length - 3);
          marcasG.append(t);
        }
      }
    }
    // agrupamento: com o mapa afastado, locais e marcadores próximos viram um número só
    function desenharClusters() {
      marcasG.querySelectorAll('.marca-cluster').forEach((n) => n.remove());
      const cel = {};
      const add = (k) => {
        const [c, r] = k.split(',').map(Number);
        const { x, y } = centro(c, r);
        const id = Math.floor(c / 4) + ',' + Math.floor(r / 4);
        const e = (cel[id] = cel[id] || { n: 0, x: 0, y: 0 });
        e.n++;
        e.x += x;
        e.y += y;
      };
      mp.marcas.forEach((m) => add(m.chave));
      Object.keys(locais).forEach((k) => mp.reveladas[k] && add(k));
      for (const e of Object.values(cel)) {
        if (e.n < 2) continue;
        const gg = el('g', { class: 'marca-cluster', 'pointer-events': 'none' });
        gg.append(el('circle', { cx: e.x / e.n, cy: e.y / e.n, r: 17 }));
        const tt = el('text', { x: e.x / e.n, y: e.y / e.n + 5, 'text-anchor': 'middle' });
        tt.textContent = e.n;
        gg.append(tt);
        marcasG.append(gg);
      }
    }
    const planoG = el('g', { 'pointer-events': 'none' });
    svg.append(defs, grade, ilus.g, nomesG, estradaG, nevoa, trilha, reguaG, planoG, marcasG);
    // o viewBox só é gravado uma vez por quadro (vários movimentos do mouse viram um único redesenho)
    let zoomAtual = '';
    const aplicarJa = () => {
      svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
      const z = vb.w > w0 * 1.3 ? 'longe' : vb.w < w0 * 0.55 ? 'perto' : 'medio';
      if (z !== zoomAtual) { zoomAtual = z; svg.dataset.zoom = z; }
      if (editor) agendarArte();
      if (editor && miniEl) miniRect();
      atualizarEscala();
      ilus.redesenharViva();
    };
    let quadroVB = 0;
    const aplicar = () => {
      if (quadroVB) return;
      quadroVB = requestAnimationFrame(() => { quadroVB = 0; aplicarJa(); });
    };
    aplicarJa();

    function desenharHex(c, r) {
      const { x, y } = centro(c, r);
      const chave = c + ',' + r;
      const entrada = locais[chave] ? RPG.wiki.achaEntrada(locais[chave]) : null;
      const revelada = !!mp.reveladas[chave] || !!editor;
      const bairro = entrada && entrada.bairroRef ? RPG.wiki.achaEntrada(entrada.bairroRef) : null;
      const cor = entrada ? entrada.corBorda || (bairro && bairro.corBorda) || '' : '';
      const efeito = entrada ? entrada.efeito || (bairro && bairro.efeito) || '' : '';
      const sempre = entrada ? !!(entrada.efeito ? entrada.efeitoSempre : bairro && bairro.efeitoSempre) : false;
      const soltaIlus = !!entrada && ilus.solta(chave);
      const g = el('g', { class: 'hex' + (entrada ? ' com-local' : '') + (revelada ? ' revelada t-' + (mp.terreno[chave] || 'planicie') + (mp.visitadas[chave] || (mp.livre && !mp.nevoa) ? '' : ' longe') : '') + (mp.grupo === chave || (objetivos[chave] || []).length ? ' sempre-rot' : '') + (efeito ? ' fx-' + efeito + (sempre ? ' fx-sempre' : '') : ''), 'data-chave': chave });
      if (editor && !mp.reveladas[chave]) g.classList.add('ed-oculta');
      if (cor) g.style.setProperty('--borda', cor);
      const marcasAqui = mp.marcas.filter((m) => m.chave === chave);
      const pg = mp.perigo[chave];
      const pgVisivel = pg != null && revelada;
      const terr = revelada ? RPG.mundo.faccaoEm(mp, chave) : null;
      const arm = mp.armadilhas[chave];
      const objs = objetivos[chave] || [];
      if (entrada || marcasAqui.length || pgVisivel || terr || objs.length || (arm && arm.vista)) {
        const tt = el('title');
        tt.textContent = [pgVisivel ? '☠ Perigo: ' + RPG.viagem.NIVEIS[pg] : '', terr ? `🏴 ${terr.f.nome} (${RPG.mundo.REL_NOME[terr.rel]})` : '', ...objs.map((m) => '🎯 ' + m.titulo), arm && arm.vista ? '🪤 ' + arm.nome : '', entrada ? (entrada.nome || '') + (bairro ? ' — ' + (bairro.nome || '') : '') : '', ...marcasAqui.map((m) => `${m.icone} ${m.texto}`)].filter(Boolean).join('\n');
        g.append(tt);
      }
      g.append(el('path', { class: 'hex-forma', d: caminho(x, y) }));
      if (editor && editor.verPerigo) {
        // mapa de calor do perigo: cor forte = marcado à mão; cor fraca = automático
        const nv = RPG.viagem.nivelPerigo(mp, chave);
        g.append(el('path', { class: 'hex-perigo pg-' + nv + (mp.perigo[chave] == null ? ' pg-auto' : ''), d: caminho(x, y), 'pointer-events': 'none' }));
      }
      if (terr) g.append(el('path', { class: 'hex-terr', d: caminho(x, y), style: `fill:${terr.f.cor};stroke:${terr.f.cor}`, 'pointer-events': 'none' }));
      if (pgVisivel && pg !== 2) {
        g.append(el('path', { class: 'hex-pg n' + pg, d: caminho(x, y), 'pointer-events': 'none' }));
        if (pg >= 4) {
          const sk = el('text', { class: 'hex-pg-ico', x, y: y - R * 0.5, 'text-anchor': 'middle', 'pointer-events': 'none' });
          sk.textContent = pg === 5 ? '☠☠' : '☠';
          g.append(sk);
        }
      }
      if (entrada) {
        if (entrada.imagem && !soltaIlus) {
          const id = 'clip-' + c + '-' + r;
          const cp = el('clipPath', { id });
          cp.append(el('path', { d: caminho(x, y) }));
          defs.append(cp);
          g.append(el('image', { href: entrada.imagem, x: x - W / 2, y: y - R, width: W, height: R * 2, preserveAspectRatio: 'xMidYMid slice', 'clip-path': `url(#${id})`, 'pointer-events': 'none' }));
          g.append(el('path', { class: 'hex-borda', d: caminho(x, y), 'pointer-events': 'none' }));
        }
        const tp = RPG.mapaArte.TIPO_PIN[RPG.wiki.tipoLocalDe(entrada)];
        if (tp) {
          const pin = el('g', { class: 'hex-pin', 'pointer-events': 'none' });
          pin.append(el('circle', { cx: x - W * 0.3, cy: y - R * 0.58, r: 9.5 }));
          const te = el('text', { x: x - W * 0.3, y: y - R * 0.58 + 4.5, 'text-anchor': 'middle' });
          te.textContent = tp[tema === 'cyberpunk' ? 1 : 0];
          pin.append(te);
          g.append(pin);
        }
      }
      if (efeito) {
        const fx = el('path', { class: 'hex-fx', d: caminho(x, y), 'pointer-events': 'none' });
        if (efeito === 'estatica') (fx.setAttribute('filter', 'url(#fx-ruido)'), fx.setAttribute('clip-path', 'url(#clip-hex)'), fx.setAttribute('fill', '#fff'));
        g.append(fx);
      }
      if (['chuva', 'geiger', 'neblina', 'cinzas', 'esporos', 'neve', 'brasas'].includes(efeito)) g.append(efeitoGrupo(efeito, c, r, x, y, defs));
      if (revelada && !(entrada && entrada.imagem && !soltaIlus)) {
        const tid = mp.terreno[chave] || 'planicie';
        const coberto = soltaIlus || ilus.cobre(tid);
        if (coberto) g.classList.add('ilus-cobre');
        const d = (ICONES[tema] && ICONES[tema][tid]) || ICONES.fantasia[tid];
        let ic = null;
        if (d) {
          ic = el('g', { class: 'hex-ico hex-ico-l', transform: `translate(${x.toFixed(1)},${(y - 3).toFixed(1)}) scale(.82)`, 'pointer-events': 'none' });
          ic.append(el('path', { d }));
          g.append(ic);
        }
        // no modo editor a arte só é desenhada nos hexágonos que aparecem na tela (deixa tudo bem mais leve)
        const semArte = (editor && !editor.prontos.has(chave)) || coberto;
        const rv = semArte ? null : RPG.mapaArte.relevo(tid, c, r);
        const arteId = entrada && !semArte && !soltaIlus ? RPG.mapaArte.localDe(entrada, RPG.wiki.tipoLocalDe(entrada)) : null;
        const arte = arteId && !soltaIlus ? RPG.mapaArte.local(arteId, c, r) : null;
        if (rv) {
          const wrap = el('g', { class: 'hex-ico hex-ico-r', transform: `translate(${x.toFixed(1)},${y.toFixed(1)})`, 'pointer-events': 'none' });
          if (arte) wrap.style.opacity = '.4'; // com ilustração de local por cima, o terreno fica de fundo
          wrap.append(rv);
          g.append(wrap);
        } else ic && ic.classList.add('sem-rv');
        if (arte) {
          const wa = el('g', { class: 'hex-ico hex-arte', transform: `translate(${x.toFixed(1)},${y.toFixed(1)})`, 'pointer-events': 'none' });
          wa.append(arte);
          g.append(wa);
          const pin = g.querySelector('.hex-pin');
          if (pin) g.append(pin); // o alfinete fica por cima da ilustração
        }
      }
      if (mp.grupo === chave) {
        const lider = (camp.grupo || []).find((f) => f.id === camp.ativo) || (camp.grupo || [])[0];
        const tok = el('g', { class: 'grupo-token' + (pularEm === chave ? ' pula' : ''), 'pointer-events': 'none' });
        const corpo = el('g', { class: 'grupo-corpo' });
        const raioT = R * 0.8;
        corpo.append(el('path', { class: 'grupo-ficha', d: 'M' + pontos(x, y, raioT).join('L') + 'Z' }));
        const t = el('text', { class: 'grupo-letra' + (lider && (lider.imagem || lider.imagemHolo) ? ' com-foto' : ''), x, y: y + 6, 'text-anchor': 'middle' });
        t.textContent = '⚑';
        corpo.append(t);
        if (lider && (lider.imagem || lider.imagemHolo)) {
          corpo.querySelector('.grupo-ficha').classList.add('com-foto');
          tok.append(vis.pers === 'holo' ? holograma(lider, x, y, c, r) : tokenGrupo(lider, x, y));
        }
        tok.append(corpo);
        g.append(tok);
      }
      if (objs.length) {
        const pin = el('text', { class: 'hex-obj', x: x + R * 0.45, y: y - R * 0.4, 'text-anchor': 'middle', 'pointer-events': 'none' });
        pin.textContent = '🎯';
        g.append(pin);
      }
      if (revelada && mp.camadas && mp.camadas[chave]) {
        // selo dourado: este hexágono tem um mapa dentro
        const sx = x + W * 0.3, sy = y + R * 0.62;
        const sb = el('g', { class: 'hex-sub', 'pointer-events': 'none' });
        sb.append(el('circle', { cx: sx, cy: sy, r: 7.5 }), el('path', { d: `M${sx - 3.2} ${sy - 1.6} L${sx} ${sy + 2.4} L${sx + 3.2} ${sy - 1.6}` }));
        g.append(sb);
      }
      if (arm && arm.vista) {
        const tp = el('text', { class: 'hex-obj', x: x - R * 0.45, y: y - R * 0.4, 'text-anchor': 'middle', 'pointer-events': 'none' });
        tp.textContent = '🪤';
        g.append(tp);
      }
      return g;
    }
    // construção livre: hexágonos "fantasma" (tracejados) nos vizinhos livres, para clicar e acrescentar
    function desenharFantasma(c, r) {
      const { x, y } = centro(c, r);
      const g = el('g', { class: 'hex hex-fantasma', 'data-chave': c + ',' + r });
      const t = el('title');
      t.textContent = 'Clique para adicionar um hexágono aqui';
      g.append(t, el('path', { class: 'hex-forma fantasma-forma', d: caminho(x, y) }));
      const mais = el('text', { class: 'fantasma-mais', x, y: y + 7, 'text-anchor': 'middle', 'pointer-events': 'none' });
      mais.textContent = '+';
      g.append(mais);
      return g;
    }
    function sincronizarFantasmas() {
      if (!mp.livre) return;
      grade.querySelectorAll('.hex-fantasma').forEach((n) => n.remove());
      const vistos = new Set();
      for (const k of Object.keys(mp.hexes)) {
        const [c, r] = k.split(',').map(Number);
        for (const [a, b] of vizinhosGrade(c, r)) {
          const nk = a + ',' + b;
          if (mp.hexes[nk] || vistos.has(nk)) continue;
          vistos.add(nk);
          grade.prepend(desenharFantasma(a, b));
        }
      }
    }
    if (mp.livre) {
      Object.keys(mp.hexes).forEach((k) => { const [c, r] = k.split(',').map(Number); grade.append(desenharHex(c, r)); });
      sincronizarFantasmas();
    } else for (let r = 0; r < LINHAS; r++) for (let c = 0; c < COLS; c++) grade.append(desenharHex(c, r));
    subirGrupo();
    desenharNomes();
    desenharNevoa();
    desenharTrilha();
    RPG.mapaTrilha = () => { if (trilha.isConnected) desenharTrilha(); };
    desenharEstradas();
    desenharMarcas();

    // 1.115 — o personagem principal é um token redondo; a imagem pode ser ajustada (zoom e posição) em Aparência
    function ajusteDe(f) { return { z: 1, x: 0, y: 0, ...((f && f.tokenAj) || {}) }; }
    // desenha a imagem recortada em círculo (também usada na prévia do ajuste)
    function imagemToken(pai, img, x, y, rt, aj, idc) {
      const cp = el('clipPath', { id: idc }); cp.append(el('circle', { cx: x, cy: y, r: rt }));
      const lado = rt * 2 * aj.z, dx = (aj.x / 100) * rt * 2, dy = (aj.y / 100) * rt * 2;
      pai.append(cp, el('image', { href: img, x: x - lado / 2 + dx, y: y - lado / 2 + dy, width: lado, height: lado, preserveAspectRatio: 'xMidYMin slice', 'clip-path': `url(#${idc})` }));
    }
    function tokenGrupo(lider, x, y) {
      const cor = lider.cor && /^#[0-9a-f]{6}$/i.test(lider.cor.a || '') ? lider.cor.a : '#e0a43a';
      const img = lider.imagem || lider.imagemHolo;
      const gr = el('g', { class: 'grupo-mini', style: `--mini:${cor}` });
      const tk = el('g', { class: 'grupo-tk' });
      const rt = R * 0.7;
      tk.append(el('circle', { class: 'tk-fundo', cx: x, cy: y, r: rt }));
      imagemToken(tk, img, x, y, rt, ajusteDe(lider), 'tkc-' + String(lider.id || 'x').replace(/[^a-z0-9]/gi, ''));
      tk.append(el('circle', { class: 'tk-anel', cx: x, cy: y, r: rt }));
      gr.append(tk);
      return gr;
    }
    // janela para ajustar a imagem do token do personagem principal
    function ajustarToken() {
      const lider = (camp.grupo || []).find((f) => f.id === camp.ativo) || (camp.grupo || [])[0];
      const img = lider && (lider.imagem || lider.imagemHolo);
      if (!img) { RPG.toast('O personagem principal precisa de uma imagem.'); return; }
      const aj = (lider.tokenAj = { ...ajusteDe(lider) });
      const NS = 'http://www.w3.org/2000/svg';
      const prev = document.createElementNS(NS, 'svg');
      prev.setAttribute('viewBox', '0 0 200 200'); prev.setAttribute('class', 'tk-prev'); prev.style.cssText = 'width:220px;height:220px;touch-action:none;cursor:grab;background:#161a20;border-radius:10px;display:block;margin:0 auto';
      const sliders = {};
      const desenhar = () => {
        prev.replaceChildren();
        const g = el('g', { style: `--mini:${lider.cor && /^#[0-9a-f]{6}$/i.test(lider.cor.a || '') ? lider.cor.a : '#e0a43a'}` });
        g.append(el('circle', { class: 'tk-fundo', cx: 100, cy: 100, r: 80 }));
        imagemToken(g, img, 100, 100, 80, aj, 'tkc-prev');
        g.append(el('circle', { class: 'tk-anel', cx: 100, cy: 100, r: 80 }));
        g.classList.add('grupo-tk');
        prev.append(g);
        for (const k of Object.keys(sliders)) { sliders[k].inp.value = aj[k]; sliders[k].val.textContent = k === 'z' ? Math.round(aj.z * 100) + '%' : Math.round(aj[k]); }
      };
      let arrasto = null;
      prev.addEventListener('pointerdown', (e) => { arrasto = { px: e.clientX, py: e.clientY, x: aj.x, y: aj.y }; prev.setPointerCapture(e.pointerId); prev.style.cursor = 'grabbing'; });
      prev.addEventListener('pointermove', (e) => {
        if (!arrasto) return;
        const k = 200 / prev.getBoundingClientRect().width; // pixels da tela -> unidades da prévia (o token tem 160 de diâmetro)
        aj.x = Math.max(-100, Math.min(100, arrasto.x + ((e.clientX - arrasto.px) * k) / 1.6));
        aj.y = Math.max(-100, Math.min(100, arrasto.y + ((e.clientY - arrasto.py) * k) / 1.6));
        desenhar();
      });
      const solta = () => { if (!arrasto) return; arrasto = null; prev.style.cursor = 'grab'; guardar(); };
      prev.addEventListener('pointerup', solta); prev.addEventListener('pointercancel', solta);
      const guardar = () => { camp.grupo && RPG.aoMudarRelogio && RPG.aoMudarRelogio(); redesenharTudo(); };
      const slider = (k, rot, min, max, passo) => {
        const inp = h('input', { type: 'range', min, max, step: passo, value: aj[k], 'aria-label': rot, style: 'flex:1' });
        const val = h('b', { style: 'min-width:48px;text-align:right' });
        sliders[k] = { inp, val };
        inp.addEventListener('input', () => { aj[k] = Number(inp.value); desenhar(); });
        inp.addEventListener('change', guardar);
        return h('label', { style: 'display:flex;gap:8px;align-items:center;margin:8px 0' }, h('span', { style: 'min-width:80px' }, rot), inp, val);
      };
      const corpo = h('div', {}, h('p', { class: 'dica' }, `Ajuste a imagem de ${lider.nome || 'o personagem'} dentro do token. Arraste a imagem ou use os controles.`), prev,
        slider('z', 'Zoom', 1, 4, 0.05), slider('x', 'Horizontal', -100, 100, 1), slider('y', 'Vertical', -100, 100, 1));
      desenhar();
      corpo.append(h('button', { type: 'button', class: 'btn pequeno', onClick: () => { Object.assign(aj, { z: 1, x: 0, y: 0 }); desenhar(); guardar(); } }, '↩ Voltar ao padrão'));
      RPG.modal({ titulo: '🖼 Imagem do token', corpo, botoes: [{ texto: 'Pronto', tipo: 'primario' }] });
    }

    // 1.86 — o personagem aparece como uma figura mágica, translúcida, que "sai" da base do hexágono e sobe um pouco acima do topo
    function holograma(lider, x, y, c, r) {
      const cor = lider.cor && /^#[0-9a-f]{6}$/i.test(lider.cor.a || '') ? lider.cor.a : '#e0a43a'; // a cor de cada personagem
      if (!defs.querySelector('#holo-fade')) {
        const g1 = el('linearGradient', { id: 'holo-fade', x1: 0, y1: 1, x2: 0, y2: 0 });
        g1.append(el('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': 1 }), el('stop', { offset: 0.82, 'stop-color': '#fff', 'stop-opacity': 1 }), el('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': 0.45 }));
        const g4 = el('linearGradient', { id: 'holo-fade-h', x1: 0, y1: 0, x2: 1, y2: 0 });
        g4.append(el('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': 0 }), el('stop', { offset: 0.1, 'stop-color': '#fff', 'stop-opacity': 1 }), el('stop', { offset: 0.9, 'stop-color': '#fff', 'stop-opacity': 1 }), el('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': 0 }));
        defs.append(g1, g4);
      }
      const idg = 'holo-cor-' + cor.slice(1); // brilho e tinta na cor do personagem (um par de gradientes por cor)
      if (!defs.querySelector('#' + idg + '-a')) {
        const g2 = el('radialGradient', { id: idg + '-a' });
        g2.append(el('stop', { offset: 0, 'stop-color': cor, 'stop-opacity': 1 }), el('stop', { offset: 0.55, 'stop-color': cor, 'stop-opacity': 0.45 }), el('stop', { offset: 1, 'stop-color': cor, 'stop-opacity': 0 }));
        const g3 = el('linearGradient', { id: idg + '-t', x1: 0, y1: 1, x2: 0, y2: 0 });
        g3.append(el('stop', { offset: 0, 'stop-color': cor, 'stop-opacity': 0.7 }), el('stop', { offset: 0.5, 'stop-color': cor, 'stop-opacity': 0.12 }), el('stop', { offset: 1, 'stop-color': cor, 'stop-opacity': 0 }));
        defs.append(g2, g3);
      }
      if (lider.imagemHolo) return hologramaSemFundo(lider, x, y, c, r, cor, idg);
      const larg = W, meia = larg / 2, topo = y - R * 1.75, base = y + R; // cobre a largura do hexágono e passa do topo
      const laterais = y + R * 0.5; // onde os cantos de baixo encostam nas bordas do hexágono
      const forma = `M${x - meia},${laterais}L${x},${base}L${x + meia},${laterais}L${x + meia},${y - R * 1.3}L${x + meia * 0.6},${topo}L${x - meia * 0.6},${topo}L${x - meia},${y - R * 1.3}Z`;
      const idc = 'holo-clip-' + c + '-' + r, idm = 'holo-mask-' + c + '-' + r;
      defs.querySelector('#' + idc)?.remove();
      defs.querySelector('#' + idm)?.remove();
      const cp = el('clipPath', { id: idc });
      cp.append(el('path', { d: forma }));
      const mk = el('mask', { id: idm, maskUnits: 'userSpaceOnUse', x: x - meia, y: topo, width: larg, height: base - topo });
      mk.append(el('rect', { x: x - meia, y: topo, width: larg, height: base - topo, fill: 'url(#holo-fade)' }));
      const idh = 'holo-maskh-' + c + '-' + r;
      defs.querySelector('#' + idh)?.remove();
      const mh = el('mask', { id: idh, maskUnits: 'userSpaceOnUse', x: x - meia, y: topo, width: larg, height: base - topo });
      mh.append(el('rect', { x: x - meia, y: topo, width: larg, height: base - topo, fill: 'url(#holo-fade-h)' }));
      defs.append(cp, mk, mh);
      const hg = el('g', { class: 'grupo-holo grupo-foto', style: `--holo:${cor}` });
      hg.append(el('ellipse', { class: 'holo-aura', cx: x, cy: y + R * 0.55, rx: R * 1.15, ry: R * 1.6, fill: `url(#${idg}-a)` }));
      const fig = el('g', { 'clip-path': `url(#${idc})` });
      const fh = el('g', { mask: `url(#${idh})` });
      const fm = el('g', { mask: `url(#${idm})` });
      fm.append(
        el('image', { class: 'holo-img', href: lider.imagem, x: x - meia, y: topo, width: larg, height: base - topo, preserveAspectRatio: 'xMidYMin slice' }),
        el('rect', { class: 'holo-tinta', x: x - meia, y: topo, width: larg, height: base - topo, fill: `url(#${idg}-t)` }));
      fh.append(fm);
      fig.append(fh);
      hg.append(fig);
      hg.append(el('path', { class: 'holo-borda', d: `M${x - meia},${laterais}L${x},${base}L${x + meia},${laterais}` }));
      return hg;
    }

    // 1.87 — figura sem fundo: o brilho acompanha o contorno do personagem e os pés ficam encaixados na base do hexágono
    function hologramaSemFundo(lider, x, y, c, r, cor, idg) {
      const e = (lider.holo && lider.holo.e) || 1, dy = ((lider.holo && lider.holo.y) || 0) / 100 * R;
      const larg = W * e, altMax = R * 3.4 * e, base = y + R * 0.95 + dy, topo = base - altMax;
      const idc = 'holo-clip-' + c + '-' + r;
      defs.querySelector('#' + idc)?.remove();
      const lado = larg / 2 + 14, vx = W * 0.7;
      const cp = el('clipPath', { id: idc });
      cp.append(el('path', { d: `M${x - vx},${y + R * 0.3}L${x},${y + R}L${x + vx},${y + R * 0.3}L${x + vx + lado},${topo - 20}L${x - vx - lado},${topo - 20}Z` })); // corta os pés na base em V do hexágono
      defs.append(cp);
      const hg = el('g', { class: 'grupo-holo grupo-foto', style: `--holo:${cor}` });
      hg.append(el('ellipse', { class: 'holo-aura', cx: x, cy: y + R * 0.4, rx: R * 1.1, ry: R * 1.5, fill: `url(#${idg}-a)` }));
      const fig = el('g', { 'clip-path': `url(#${idc})` });
      fig.append(el('image', { class: 'holo-sem-fundo', href: lider.imagemHolo, x: x - larg / 2, y: topo, width: larg, height: altMax, preserveAspectRatio: 'xMidYMax meet' }));
      hg.append(fig);
      hg.append(el('path', { class: 'holo-borda', d: `M${x - W / 2},${y + R * 0.5}L${x},${y + R}L${x + W / 2},${y + R * 0.5}` }));
      return hg;
    }

    function desenharNomes() {
      nomesG.replaceChildren();
      const lista = [];
      for (const [chave, id] of Object.entries(locais)) {
        if (mp.livre && !mp.hexes[chave]) continue;
        const entrada = id ? RPG.wiki.achaEntrada(id) : null;
        if (!entrada || !entrada.nome) continue;
        const [c, r] = chave.split(',').map(Number);
        if (!Number.isFinite(c) || !Number.isFinite(r)) continue;
        const { x, y } = centro(c, r);
        const sempre = mp.grupo === chave || (objetivos[chave] || []).length;
        const yn = y + R * (ilus.solta(chave) ? 1.3 : 0.78);
        let t;
        if (ilus.ativo()) {
          // estilo Ilustrado: o nome vai numa fita (banner) de pergaminho
          t = el('g', { class: 'hex-nome hex-fita' + (sempre ? ' sempre-rot' : ''), 'data-chave': chave });
          const w = Math.max(34, Math.min(190, entrada.nome.length * 6.4 + 20)), a = x - w / 2, b = x + w / 2, f = (n) => n.toFixed(1);
          t.append(
            el('path', { class: 'fita-cauda', d: `M${f(a + 3)} ${f(yn - 3)} L${f(a - 9)} ${f(yn - 3)} L${f(a - 4.5)} ${f(yn + 3.5)} L${f(a - 9)} ${f(yn + 10)} L${f(a + 3)} ${f(yn + 10)} Z` }),
            el('path', { class: 'fita-cauda', d: `M${f(b - 3)} ${f(yn - 3)} L${f(b + 9)} ${f(yn - 3)} L${f(b + 4.5)} ${f(yn + 3.5)} L${f(b + 9)} ${f(yn + 10)} L${f(b - 3)} ${f(yn + 10)} Z` }),
            el('rect', { class: 'fita-fundo', x: f(a), y: f(yn - 9), width: f(w), height: 17, rx: 3 }));
          const tx = el('text', { class: 'fita-texto', x, y: yn + 3.5, 'text-anchor': 'middle' });
          tx.textContent = entrada.nome;
          t.append(tx);
        } else {
          t = el('text', { class: 'hex-nome' + (sempre ? ' sempre-rot' : ''), x, y: yn, 'text-anchor': 'middle', 'data-chave': chave });
          t.textContent = entrada.nome;
        }
        lista.push([sempre ? 1 : 0, r, t]);
      }
      lista.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      lista.forEach((l) => nomesG.append(l[2]));
      desenharLista();
    }
    const nomeDe = (alvo) => {
      const hx = alvo && alvo.closest && alvo.closest('.hex');
      return hx ? nomesG.querySelector(`[data-chave="${hx.getAttribute('data-chave')}"]`) : null;
    };
    grade.addEventListener('pointerover', (e) => {
      const n = nomeDe(e.target);
      if (!n) return;
      nomesG.querySelectorAll('.hover').forEach((x) => x.classList.remove('hover'));
      n.classList.add('hover');
      nomesG.append(n); // traz para a frente
    });
    grade.addEventListener('pointerleave', () => nomesG.querySelectorAll('.hover').forEach((x) => x.classList.remove('hover')));
    function subirGrupo() { // a miniatura do grupo fica por cima dos hexágonos vizinhos (para o mouse alcançar)
      const gg = mp.grupo && grade.querySelector(`[data-chave="${mp.grupo}"]`);
      if (gg && gg !== grade.lastChild) grade.append(gg);
    }
    function redesenhar(chave) {
      const [c, r] = chave.split(',').map(Number);
      const velho = grade.querySelector(`[data-chave="${chave}"]`);
      const novo = desenharHex(c, r);
      if (velho) velho.replaceWith(novo);
      else grade.append(novo);
      subirGrupo();
      desenharNomes();
      if (marcasG.isConnected) setTimeout(desenharClusters, 0);
      ilus.agendar();
    }

    function adicionarHex(chave) {
      if (!mp.livre || mp.hexes[chave]) return;
      const [c, r] = chave.split(',').map(Number);
      if (!vizinhosGrade(c, r).some(([a, b]) => mp.hexes[a + ',' + b])) return RPG.toast('O hexágono novo precisa encostar em um que já existe.');
      mp.hexes[chave] = 1;
      if (!mp.nevoa) mp.reveladas[chave] = 1;
      redesenhar(chave);
      sincronizarFantasmas();
      desenharNevoa();
      o.mudou();
    }
    async function removerHex(chave) {
      const restantes = Object.keys(mp.hexes).filter((k) => k !== chave);
      if (!restantes.length) return RPG.toast('O mapa precisa ter pelo menos 1 hexágono.');
      if (mp.grupo === chave) return RPG.toast('O grupo está neste hexágono. Mova o grupo antes de remover.');
      // o mapa não pode quebrar em pedaços soltos
      const vistos = new Set([restantes[0]]);
      const fila = [restantes[0]];
      while (fila.length) {
        const [c, r] = fila.pop().split(',').map(Number);
        for (const [a, b] of vizinhosGrade(c, r)) {
          const k = a + ',' + b;
          if (k !== chave && mp.hexes[k] && !vistos.has(k)) (vistos.add(k), fila.push(k));
        }
      }
      if (vistos.size !== restantes.length) return RPG.toast('Remover este hexágono deixaria o mapa em pedaços separados.');
      if (!(await RPG.confirmar('Remover este hexágono e tudo o que há nele (local, terreno, marcadores)?', 'Remover'))) return;
      delete mp.hexes[chave];
      for (const m of [locais, mp.terreno, mp.perigo, mp.estradas, mp.escondidos, mp.armadilhas, mp.reveladas, mp.visitadas, mp.explorou]) m && delete m[chave];
      mp.marcas = mp.marcas.filter((m) => m.chave !== chave);
      { const T0 = mp.trilhaT || []; const L0 = mp.trilha || []; const off = L0.length - T0.length; mp.trilhaT = T0.filter((_, i) => L0[i + off] !== chave); }
      mp.trilha = (mp.trilha || []).filter((k) => k !== chave);
      const velho = grade.querySelector(`[data-chave="${chave}"]`);
      if (velho) velho.remove();
      sincronizarFantasmas();
      desenharEstradas();
      desenharMarcas();
      desenharTrilha();
      desenharNevoa();
      o.mudou();
    }

    // o hexágono sob o mouse vai para frente, para o zoom leve não ficar escondido pelos vizinhos
    svg.addEventListener('pointerover', (e) => {
      const g = e.target.closest && e.target.closest('.hex');
      if (g && g !== grade.lastChild) grade.append(g);
    });

    // ----- menu do botão direito -----
    let menu = null;
    const fecharMenu = () => {
      if (menu) menu.remove();
      menu = null;
    };
    ouvirDoc('pointerdown', (e) => menu && !menu.contains(e.target) && fecharMenu(), true);
    ouvirDoc('keydown', (e) => e.key === 'Escape' && fecharMenu());
    svg.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      fecharMenu();
      const g = e.target.closest && e.target.closest('.hex');
      if (!g) return;
      const chave = g.getAttribute('data-chave');
      if (g.classList.contains('hex-fantasma')) {
        const it = (txt, fn) => h('button', { type: 'button', class: 'menu-ctx-item', onClick: () => (fecharMenu(), fn()) }, txt);
        menu = h('div', { class: 'menu-ctx', role: 'menu' }, it('➕ Adicionar hexágono aqui', () => adicionarHex(chave)));
        menu.style.left = Math.min(e.clientX, window.innerWidth - 240) + 'px';
        menu.style.top = Math.min(e.clientY, window.innerHeight - 60) + 'px';
        document.body.append(menu);
        return;
      }
      const tem = !!locais[chave];
      const item = (txt, fn) => h('button', { type: 'button', class: 'menu-ctx-item', onClick: () => (fecharMenu(), fn()) }, txt);
      menu = h(
        'div',
        { class: 'menu-ctx', role: 'menu' },
        item(tem ? 'Trocar local…' : 'Adicionar local…', async () => {
          if (!RPG.wiki.temEntradas('viagens') && !RPG.wiki.temEntradas('guildas')) return RPG.toast('Cadastre um local em Wikis > Registro de Viagens (ou uma Guilda) primeiro.');
          const ent = await RPG.wiki.escolher({ titulo: (camp.pilhaMapa || []).length ? 'Adicionar local neste hexágono (externo, interno, comércio ou guilda)' : 'Adicionar local externo ou guilda neste hexágono', secao: ['viagens', 'guildas'], tiposLocal: (camp.pilhaMapa || []).length ? ['lugar', 'bairro', 'interno', 'ponto', 'guilda'] : ['lugar', 'bairro', 'guilda'] });
          if (!ent) return;
          locais[chave] = ent.id;
          o.mudou();
          redesenhar(chave);
        }),
        tem
          ? item('Remover local', () => {
              delete locais[chave];
              o.mudou();
              redesenhar(chave);
            })
          : null,
        tem && vis.est === 'ilus' ? item('🖼 Ilustrar este local no mapa…', () => ilus.janelaLocal(chave)) : null,
        mp.livre ? item('➖ Remover este hexágono', () => removerHex(chave)) : null,
        h('div', { class: 'menu-ctx-sep' }),
        grupoItem(chave, item),
        ...itensViagem(chave, item, tem),
        ...(X ? X.itensMenu(chave, item) : []),
        h('div', { class: 'menu-ctx-sep' }),
        h('div', { class: 'menu-ctx-tit' }, 'Terreno deste hexágono'),
        h(
          'div',
          { class: 'menu-ctx-terr' },
          ...Object.entries(terrenos()).filter(([id]) => !IDS_ESPECIAIS.includes(id)).map(([id, t]) =>
            h('button', { type: 'button', class: 'menu-ctx-chip' + ((mp.terreno[chave] || 'planicie') === id ? ' ativo' : ''), onClick: () => (fecharMenu(), id === 'planicie' ? delete mp.terreno[chave] : (mp.terreno[chave] = id), o.mudou(), redesenhar(chave)) }, ((mp.terreno[chave] || 'planicie') === id ? '✓ ' : '') + t.nome),
          ),
          h('div', { class: 'menu-ctx-sub' }, '🏙 Cidade'),
          ...Object.entries(terrenos()).filter(([id]) => IDS_CIDADE.includes(id)).map(([id, t]) =>
            h('button', { type: 'button', class: 'menu-ctx-chip' + ((mp.terreno[chave] || 'planicie') === id ? ' ativo' : ''), onClick: () => (fecharMenu(), id === 'planicie' ? delete mp.terreno[chave] : (mp.terreno[chave] = id), o.mudou(), redesenhar(chave)) }, ((mp.terreno[chave] || 'planicie') === id ? '✓ ' : '') + t.nome)
          ),
          h('div', { class: 'menu-ctx-sub' }, '🏘 Lugares'),
          ...Object.entries(terrenos()).filter(([id]) => IDS_LUGARES.includes(id)).map(([id, t]) =>
            h('button', { type: 'button', class: 'menu-ctx-chip' + ((mp.terreno[chave] || 'planicie') === id ? ' ativo' : ''), onClick: () => (fecharMenu(), id === 'planicie' ? delete mp.terreno[chave] : (mp.terreno[chave] = id), o.mudou(), redesenhar(chave)) }, ((mp.terreno[chave] || 'planicie') === id ? '✓ ' : '') + t.nome)
          )
        )
      );
      menu.style.left = Math.min(e.clientX, window.innerWidth - 300) + 'px';
      menu.style.top = '4px';
      document.body.append(menu);
      // cabe na tela: começa onde o mouse clicou e sobe só o necessário
      menu.style.top = Math.max(4, Math.min(e.clientY, window.innerHeight - menu.offsetHeight - 4)) + 'px';
    });

    // ----- grupo: colocar / mover (só para hexágonos vizinhos; o tempo passa conforme o terreno) -----
    function revelar(chave) {
      const [c, r] = chave.split(',').map(Number);
      const lista = [chave, ...vizinhos(c, r).map(([a, b]) => a + ',' + b)];
      lista.forEach((k) => (mp.reveladas[k] = 1));
      return lista;
    }
    // o marcador do grupo desliza do hexágono de saída até o de chegada (com um pulinho no meio)
    async function animarToken(de, para) {
      const tok = grade.querySelector('.grupo-token');
      if (!tok || !tok.animate || de === para || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
      const [c0, r0] = de.split(',').map(Number);
      const [c1, r1] = para.split(',').map(Number);
      const p0 = centro(c0, r0), p1 = centro(c1, r1);
      const dx = p0.x - p1.x, dy = p0.y - p1.y;
      grade.append(tok); // fica por cima dos hexágonos vizinhos durante o trajeto
      const anim = tok.animate(
        [{ transform: `translate(${dx}px, ${dy}px) scale(1)` }, { transform: `translate(${dx / 2}px, ${dy / 2 - 14}px) scale(1.18)`, offset: 0.5 }, { transform: 'translate(0px, 0px) scale(1)' }],
        { duration: 650, easing: 'ease-in-out' });
      await anim.finished.catch(() => {});
      tok.remove();
      redesenhar(para); // devolve o marcador ao seu hexágono
    }
    // o grupo anda para um hexágono vizinho (usado pelo menu e pela rota planejada); `parou` = algo interrompeu a viagem
    async function moverGrupo(chave) {
      if (RPG.emBatalha && RPG.emBatalha(camp)) { RPG.avisoBatalha(); return { parou: true, destino: mp.grupo }; }
        const antes = mp.grupo;
        const [gc, gr] = antes.split(',').map(Number);
        const tid = mp.terreno[chave] || 'planicie';
        const V = RPG.viagem;
        const risco = V.chancePerder(camp, mp, tid, chave).chance;
        let parou = false;
        // 1) os dados rolam primeiro (perdido, perigo de terreno e armadilhas) e o grupo pode se perder
        const M = RPG.mundo;
        const temDado = risco > 0 || M.chanceHazard(mp, chave, tid) > 0 || Object.keys(mp.armadilhas).length > 0;
        const dP = risco > 0 ? RPG.dados.rolar('1d100').total : 100;
        const dH = risco > 0 || M.chanceHazard(mp, chave, tid) > 0 ? RPG.dados.rolar('1d100').total : 100;
        const dA = Object.keys(mp.armadilhas).length ? RPG.dados.rolar('1d100').total : 100;
        if (temDado && RPG.dados3d) await RPG.dados3d.esperar();
        let destino = chave;
        let perdido = false;
        if (risco > 0 && dP <= risco) {
          const opcoes = vizinhos(gc, gr).map(([x, y]) => x + ',' + y).filter((k) => k !== chave);
          if (opcoes.length) {
            destino = opcoes[Math.floor(Math.random() * opcoes.length)];
            perdido = true;
          }
        }
        const tidD = mp.terreno[destino] || 'planicie';
        const tD = terrenoDe(tidD);
        const minD = V.custoMin(mp, antes, destino, tD.horas);
        const rio = V.travessiaRio(mp, destino, tidD);
        const minutos = minD + (perdido ? 60 : 0) + (rio && !rio.ok ? rio.extraMin : 0);
        mp.grupo = destino;
        mp.visitadas[destino] = 1;
        { const t0 = RPG.relogio.absoluto(camp); const velha = mp.trilha && mp.trilha.length ? mp.trilha : [antes]; const T = (mp.trilhaT || []).slice(-velha.length); while (T.length < velha.length) T.unshift(t0); mp.trilha = [...velha, destino].slice(-80); mp.trilhaT = [...T, t0 + minutos].slice(-80); }
        V.aoAndar(mp);
        RPG.medidores && RPG.medidores.andar(camp, minutos, V.cfg(mp).ritmo);
        X && X.aoMover(antes, destino, `${tD.nome} (${RPG.relogio.duracao(minutos)})`, minutos);
        const lista = revelar(destino);
        redesenharTodos([antes, ...lista]);
        const animando = animarToken(antes, destino); // roda enquanto o resto acontece; os eventos esperam ela terminar
        desenharNevoa();
        desenharTrilha();
        const ent = locais[destino] ? RPG.wiki.achaEntrada(locais[destino]) : null;
        if (ent) RPG.diario.registrar('O grupo chegou a ' + ent.nome);
        RPG.relogio.avancar(camp, minutos); // também salva
        RPG.toast(`${tD.nome}: +${RPG.relogio.duracao(minutos)} de viagem.`);
        await animando;
        if (perdido) {
          parou = true;
          RPG.diario.registrar(`O grupo se perdeu e foi parar em: ${tD.nome} (+1h).`);
          RPG.modal({
            titulo: '🧭 Perdidos!',
            corpo: h('div', { class: 'evento' }, h('p', { class: 'dialogo-texto' }, `O grupo errou o caminho (${risco}% de risco) e foi parar em outro lugar: ${tD.nome}. Perderam 1h.`), h('p', { class: 'dica' }, 'Itens como bússola, mapa ou guia no Inventário reduzem esse risco; estradas o eliminam.')),
            botoes: [{ texto: 'Continuar', tipo: 'primario' }],
          });
        }
        if (rio && !rio.ok) {
          RPG.toast('🌊 A correnteza atrasou o grupo (+1h)' + (rio.perdeu ? ' e levou 1 de comida.' : '.'));
          RPG.diario.registrar('Travessia difícil de rio' + (rio.perdeu ? ': perderam 1 de comida.' : '.'));
        }
        atualizarProv();
        // eventos: primeiro os do local; se nenhum acontecer, os do terreno; por fim, um encontro aleatório (mais forte onde o perigo é maior)
        const ectx = ctxEv(destino, tidD);
        const mostrou = (locais[destino] && RPG.eventos.disparar('chegar', { ...ectx, localId: locais[destino] })) || RPG.eventos.disparar('terreno', ectx) || RPG.eventos.disparar('viagem', ectx);
        if (mostrou) parou = true;
        if (!mostrou && !perdido) {
          const abriu = await M.aoEntrar(camp, mp, destino, tidD, { hazard: dH, armadilha: dA }, { redesenhar, mudou: () => (o.mudou(), atualizarProv()) });
          if (abriu) parou = true;
          else if (V.rolarEncontro(mp, tidD, null, 'Ao chegar a ' + tD.nome.toLowerCase(), null, destino)) parou = true;
        }
        if (rio && !rio.ok) parou = true;
        return { parou, destino };
    }
    function grupoItem(chave, item) {
      if (!mp.grupo) return item('Colocar o grupo aqui', () => (mp.grupo = chave, (mp.trilha = [chave]), (mp.trilhaT = [RPG.relogio.absoluto(camp)]), (mp.visitadas[chave] = 1), redesenharTodos(revelar(chave)), desenharNevoa(), desenharTrilha(), RPG.aoMudarRelogio ? RPG.aoMudarRelogio() : o.mudou()));
      if (mp.grupo === chave) return h('div', { class: 'menu-ctx-tit' }, '⚑ O grupo está aqui');
      const [gc, gr] = mp.grupo.split(',').map(Number);
      const perto = vizinhos(gc, gr).some(([a, b]) => a + ',' + b === chave);
      const tid = mp.terreno[chave] || 'planicie';
      const t = terrenoDe(tid);
      if (!perto) return item('Mover grupo para cá (muito longe)', () => RPG.toast('O grupo só anda para um hexágono vizinho de cada vez.'));
      const V = RPG.viagem;
      const minBase = V.custoMin(mp, mp.grupo, chave, t.horas);
      const estrada = !!(mp.estradas[mp.grupo] && mp.estradas[chave]);
      const riscoRio = tid === 'rio' && !mp.estradas[chave] && V.cfg(mp).rio > 0;
      const risco = V.chancePerder(camp, mp, tid, chave).chance;
      return item(`Mover grupo para cá (${RPG.relogio.duracao(minBase)} · ${t.nome}${estrada ? ' · estrada' : ''}${riscoRio ? ' · travessia arriscada' : ''}${risco ? ` · ${risco}% de se perder` : ''}${RPG.mundo.faccaoEm(mp, chave) ? ' · 🏴 ' + RPG.mundo.faccaoEm(mp, chave).f.nome : ''})`, () => moverGrupo(chave));
    }
    // ----- viagem: explorar, acampar, estrada, locais escondidos, marcadores -----
    const pedir = (titulo, corpo, textoOk, ler) =>
      new Promise((res) => {
        let ok = false;
        RPG.modal({ titulo, corpo, botoes: [{ texto: 'Cancelar' }, { texto: textoOk, tipo: 'primario', onClick: () => ((ok = true), res(ler())) }], aoFechar: () => setTimeout(() => !ok && res(null), 0) });
      });
    function descobrir(chave) {
      const esc = mp.escondidos[chave];
      if (!esc) return;
      locais[chave] = esc.ref;
      delete mp.escondidos[chave];
      redesenhar(chave);
      const ent = RPG.wiki.achaEntrada(esc.ref);
      RPG.diario.registrar('Descoberto: ' + (ent ? ent.nome : 'um local escondido'));
      o.mudou();
      if (ent)
        RPG.modal({
          titulo: '🔍 Descoberta!',
          corpo: h('div', { class: 'evento' }, ent.imagem ? h('img', { class: 'enc-img', src: ent.imagem, alt: '' }) : null, h('p', { class: 'dialogo-texto' }, `O grupo descobriu ${ent.nome}.`), ent.descricao ? h('p', { class: 'dica' }, ent.descricao) : null),
          botoes: [{ texto: 'Continuar', tipo: 'primario' }],
        });
    }
    // contexto passado aos eventos (onde o grupo está e como atualizar o mapa depois)
    const ctxEv = (chave, tid, extra) => ({ chave, terreno: tid || mp.terreno[chave] || 'planicie', mp, mapaId: mp.id || 'raiz', aoMapa: () => { redesenhar(chave); desenharMarcas(); o.mudou(); desenharInfo(); }, ...(extra || {}) });
    function explorar(chave) {
      if (mp.grupo !== chave) return RPG.toast('O grupo precisa estar neste hexágono para explorar.');
      const esc = mp.escondidos[chave];
      RPG.relogio.avancar(camp, 60);
      RPG.eventos.disparar('explorar', ctxEv(chave, null, { modo: 'aqui' }));
      if (!esc) return RPG.toast('🔍 O grupo explorou o lugar por 1h e não achou nada de especial.');
      if (RPG.viagem.rolar(Math.min(100, esc.chance + (esc.bonus || 0) + Math.max(0, RPG.viagem.RITMOS[RPG.viagem.cfg(mp).ritmo].achar / 2)))) return descobrir(chave);
      esc.bonus = Math.min(100, (esc.bonus || 0) + 10);
      o.mudou();
      RPG.toast('🔍 Nada por enquanto… continue explorando (cada tentativa ajuda).');
    }
    async function acampar(chave) {
      if (mp.grupo !== chave) return RPG.toast('O grupo precisa estar neste hexágono para acampar.');
      const tid = mp.terreno[chave] || 'planicie';
      const v0 = RPG.viagem.cfg(mp);
      const opcoes = [2, 4, 6, 8, 10, 12, 16];
      let horas = 8;
      const prev = h('div', { class: 'desc-prev' });
      const chips = h('div', { class: 'desc-chips' });
      const custoDe = (hh) => {
        const n = Math.round((hh * v0.consumo) / 8);
        return { n, c: Math.min(n, v0.comida), a: Math.min(n, v0.agua), ok: v0.comida >= n && v0.agua >= n };
      };
      const desenhar = () => {
        chips.replaceChildren(...opcoes.map((o2) => h('button', { type: 'button', class: 'btn pequeno' + (o2 === horas ? ' primario' : ''), onClick: () => ((horas = o2), desenhar()) }, o2 + 'h')));
        const k = custoDe(horas);
        const pago = { comida: v0.consumo <= 0 || v0.comida >= k.n, agua: v0.consumo <= 0 || v0.agua >= k.n };
        const lin = [
          h('p', {}, `🍖 Comida: ${k.n} (tem ${v0.comida}) · 💧 Água: ${k.n} (tem ${v0.agua})` + (k.ok ? '' : ' — faltam mantimentos: o descanso rende só metade.')),
          h('p', {}, `🎲 Chance de encontro durante o descanso: ${v0.acampar}%`),
          horas >= 8 ? h('p', { class: 'dica' }, '🌙 Descanso longo: recursos de classe e itens se recuperam e a fadiga zera.') : h('p', { class: 'dica' }, `Descanso curto: a fadiga cai ${Math.floor(horas / 2)} ponto(s).`),
        ];
        const fs = (camp.grupo || []).slice(0, 1);
        for (const f of fs)
          for (const m of RPG.medidores.lista(f)) {
            const g = RPG.medidores.previa(f, m, horas, pago);
            if (g) lin.push(h('div', { class: 'desc-med' }, h('span', {}, `${m.mau} ┃ ${m.bom}`), h('b', {}, `+${g}`)));
          }
        prev.replaceChildren(...lin);
      };
      desenhar();
      const r = await pedir('⛺ Acampar e descansar', h('div', { class: 'marca-form' }, h('p', { class: 'dica' }, 'Quanto mais tempo, mais mantimentos o grupo gasta e mais as condições (Estresse, Cansaço…) melhoram.'), chips, prev), 'Descansar', () => true);
      if (!r) return;
      const k = custoDe(horas);
      const dorme = () => {
        const vv = RPG.viagem.cfg(mp);
        const tinha = vv.fadiga;
        const pagoC = vv.consumo <= 0 || vv.comida >= k.n, pagoA = vv.consumo <= 0 || vv.agua >= k.n;
        if (vv.consumo > 0 && k.n > 0) {
          vv.comida -= pagoC ? k.n : vv.comida;
          vv.agua -= pagoA ? k.n : vv.agua;
          vv.credComida = (vv.credComida || 0) + (pagoC ? k.n : 0);
          vv.credAgua = (vv.credAgua || 0) + (pagoA ? k.n : 0);
        }
        vv.fadiga = horas >= 8 ? 0 : Math.max(0, vv.fadiga - Math.floor(horas / 2));
        X && X.aoAcampar(chave, horas, k.n);
        RPG.relogio.avancar(camp, horas * 60);
        RPG.medidores.descansar(camp, horas, { comida: pagoC, agua: pagoA });
        RPG.eventos.disparar('acampar', ctxEv(chave, tid));
        RPG.toast(`⛺ O grupo acampou e descansou por ${horas}h.` + (tinha && vv.fadiga < tinha ? ' A fadiga diminuiu.' : ''));
        atualizarProv();
        RPG.mapaProv && RPG.mapaProv();
        o.mudou();
      };
      if (!RPG.viagem.rolarEncontro(mp, tid, RPG.viagem.cfg(mp).acampar, 'Durante o descanso no acampamento', dorme, chave)) dorme();
    }
    // ----- facções, armadilhas e objetivos de missão -----
    async function definirTerritorio(chave) {
      if (!mp.faccoes.length) return RPG.toast('Crie uma facção primeiro, no botão 🏴 Facções.');
      const atual = mp.territorio[chave] || '';
      const sel = h('select', { class: 'sel' }, h('option', { value: '' }, 'Sem facção (território livre)'), ...mp.faccoes.map((f) => h('option', { value: f.id, selected: atual === f.id }, `${f.nome} — ${RPG.mundo.REL_NOME[f.rel]}`)));
      const raio = h('select', { class: 'sel' }, [[0, 'Só este hexágono'], [1, 'Este e os vizinhos (raio 1)'], [2, 'Raio 2'], [3, 'Raio 3']].map(([v, t]) => h('option', { value: String(v) }, t)));
      const r = await pedir('🏴 Território', h('div', { class: 'marca-form' }, h('p', { class: 'dica' }, 'Em território de facção hostil há patrulhas, mais encontros e preços maiores; em território amigo há ajuda, menos encontros e preços menores. Só aparece nos hexágonos já descobertos.'), h('label', {}, 'Facção dona', sel), h('label', {}, 'Aplicar em', raio)), 'Aplicar', () => ({ f: sel.value, raio: parseInt(raio.value, 10) || 0 }));
      if (!r) return;
      const lista = hexRaio(chave, r.raio);
      lista.forEach((k) => (r.f ? (mp.territorio[k] = r.f) : delete mp.territorio[k]));
      o.mudou();
      redesenharTodos(lista);
    }
    async function colocarArmadilha(chave) {
      const nome = h('input', { type: 'text', value: 'Armadilha', maxlength: 40 });
      const dano = h('input', { type: 'number', min: 1, max: 5, value: 1, class: 'we-peso' });
      const det = h('input', { type: 'number', min: 0, max: 100, value: 50, class: 'we-peso' });
      const r = await pedir('🪤 Armadilha escondida', h('div', { class: 'marca-form' }, h('p', { class: 'dica' }, 'Fica invisível até o grupo entrar no hexágono. Um d100 decide se o grupo a percebe (ritmo cauteloso ajuda); se não perceber, dispara e cada personagem perde Vida.'), h('label', {}, 'Nome', nome), h('label', {}, 'Dano (Vida por personagem)', dano), h('label', {}, 'Chance de perceber (%)', det)), 'Colocar', () => ({ nome: nome.value.trim() || 'Armadilha', dano: Math.max(1, Math.min(5, parseInt(dano.value, 10) || 1)), detectar: Math.max(0, Math.min(100, parseInt(det.value, 10) || 0)), vista: false }));
      if (!r) return;
      mp.armadilhas[chave] = r;
      o.mudou();
      RPG.toast(`🪤 ${r.nome} escondida neste hexágono.`);
    }
    async function definirObjetivo(chave) {
      const ms = ativasMissoes();
      if (!ms.length) return RPG.toast('Não há missões ativas no Diário.');
      const sel = h('select', { class: 'sel' }, ms.map((m) => h('option', { value: m.id }, m.titulo)));
      const r = await pedir('🎯 Objetivo de missão', h('div', { class: 'marca-form' }, h('p', { class: 'dica' }, 'Marca este hexágono como o destino de uma missão. Missões ligadas a um local do mapa já aparecem sozinhas.'), h('label', {}, 'Missão', sel)), 'Marcar aqui', () => sel.value);
      if (!r) return;
      const m = ms.find((x) => x.id === r);
      const antes = RPG.mundo.alvoDe(camp, m);
      m.alvo = chave;
      o.mudou();
      calcObjetivos();
      redesenharTodos([antes, chave].filter(Boolean));
    }
    // ----- perigo por região -----
    function hexRaio(chave, n) {
      const vis = new Set([chave]);
      let borda = [chave];
      for (let i = 0; i < n; i++) {
        const nova = [];
        for (const k of borda) {
          const [c, r] = k.split(',').map(Number);
          for (const [a, b] of vizinhos(c, r)) {
            const kk = a + ',' + b;
            if (!vis.has(kk)) (vis.add(kk), nova.push(kk));
          }
        }
        borda = nova;
      }
      return [...vis];
    }
    async function definirPerigo(chave) {
      const V = RPG.viagem;
      const atual = mp.perigo[chave];
      const sel = h('select', { class: 'sel' }, h('option', { value: '' }, 'Automático (vila = seguro, resto = normal)'), ...V.NIVEIS.map((n, i) => h('option', { value: String(i), selected: atual === i }, `${i} — ${n}`)));
      const raio = h('select', { class: 'sel' }, [[0, 'Só este hexágono'], [1, 'Este e os vizinhos (raio 1)'], [2, 'Raio 2'], [3, 'Raio 3']].map(([v, t]) => h('option', { value: String(v) }, t)));
      const corpo = h('div', { class: 'marca-form' },
        h('p', { class: 'dica' }, 'O perigo muda a chance de encontro (Seguro = nenhum, Mortal = ×3) e quais criaturas aparecem: quanto maior, mais fortes e mais numerosas. Também influencia o que se acha ao explorar a região.'),
        h('label', {}, 'Nível de perigo', sel), h('label', {}, 'Aplicar em', raio));
      const r = await pedir('☠ Perigo da região', corpo, 'Aplicar', () => ({ n: sel.value, raio: parseInt(raio.value, 10) || 0 }));
      if (!r) return;
      const lista = hexRaio(chave, r.raio);
      lista.forEach((k) => (r.n === '' ? delete mp.perigo[k] : (mp.perigo[k] = parseInt(r.n, 10))));
      o.mudou();
      redesenharTodos(lista);
      RPG.toast(r.n === '' ? 'Perigo automático.' : `☠ Perigo ${V.NIVEIS[parseInt(r.n, 10)].toLowerCase()} em ${lista.length} hexágono${lista.length > 1 ? 's' : ''}.`);
    }
    // ----- explorar a região: o d100 decide o achado (tabela por terreno, perigo e ritmo) -----
    async function explorarRegiao(chave) {
      if (mp.grupo !== chave) return RPG.toast('O grupo precisa estar neste hexágono para explorar a região.');
      const V = RPG.viagem;
      const v = V.cfg(mp);
      const tid = mp.terreno[chave] || 'planicie';
      const nivel = V.nivelPerigo(mp, chave);
      const vezes = mp.explorou[chave] || 0;
      const d = RPG.dados.rolar('1d100').total;
      if (RPG.dados3d) await RPG.dados3d.esperar();
      mp.explorou[chave] = Math.min(20, vezes + 1);
      RPG.eventos.disparar('explorar', ctxEv(chave, tid, { modo: 'regiao' }));
      const minutos = Math.round((120 * V.RITMOS[v.ritmo].tempo) / 5) * 5;
      const esc = mp.escondidos[chave];
      if (esc && V.rolar(Math.min(100, esc.chance + (esc.bonus || 0) + 25))) {
        RPG.relogio.avancar(camp, minutos);
        return descobrir(chave);
      }
      if (esc) esc.bonus = Math.min(100, (esc.bonus || 0) + 10);
      const k = V.escolherAchado(V.tabelaAchados(tid, nivel, vezes, v.ritmo), d);
      const [titulo, texto] = V.textosDoTema()[k];
      const extra = [];
      const quem = RPG.diario.ativa();
      const moeda = RPG.moeda().nl;
      const ouro = (expr, motivo) => {
        const n = RPG.dados.rolar(expr).total + (k === 'ruina' ? Math.max(0, nivel - 1) : 0);
        if (quem) (RPG.diario.darOuro(quem, n, motivo), extra.push(`+${n} ${moeda}`));
        return n;
      };
      if (k === 'agua' || k === 'comida') {
        const n = RPG.dados.rolar('1d3').total;
        v[k] += n;
        extra.push(`+${n} ${k === 'agua' ? 'água' : 'comida'}`);
      } else if (k === 'ruina') {
        ouro('1d6', 'achado ao explorar a região');
        mp.marcas.push({ id: RPG.uid(), chave, icone: '🏚️', texto: titulo });
        extra.push('📍 marcador criado no mapa');
      } else if (k === 'corpo') ouro('1d4', 'pertences encontrados');
      else if (k === 'armadilha') {
        V.machucarGrupo(camp, 1);
        extra.push('cada personagem perde 1 de Vida');
      }
      RPG.relogio.avancar(camp, minutos);
      RPG.diario.registrar(`Exploraram a região (${RPG.relogio.duracao(minutos)}): ${titulo}${extra.length ? ' — ' + extra.join(', ') : ''}`);
      if (k === 'ruina') (redesenhar(chave), desenharMarcas());
      atualizarProv();
      o.mudou();
      if (k === 'hostil') {
        const enc = V.sortearEncontro(tid, nivel);
        if (enc) return V.mostrarEncontro(enc, titulo + ' — ' + texto.toLowerCase());
        return RPG.toast(`👣 ${titulo} Mas não há ninguém à vista.`);
      }
      RPG.modal({
        titulo: `🗺️ ${titulo}`,
        corpo: h('div', { class: 'evento' }, h('p', { class: 'dialogo-texto' }, texto), extra.length ? h('p', { class: 'dica' }, extra.join(' · ')) : null, h('p', { class: 'dica' }, `Exploraram por ${RPG.relogio.duracao(minutos)} (d100: ${d}).${vezes ? ' Quanto mais se explora o mesmo lugar, menos se acha.' : ''}`)),
        botoes: [{ texto: 'Continuar', tipo: 'primario' }],
      });
    }
    function editarMarca(chave, m) {
      const ICONES_M = ['📍', '⚠️', '💀', '💰', '🏕️', '⭐', '❓', '🚪', '🐉', '⚔️'];
      let icone = m ? m.icone : '📍';
      let evento = m ? m.evento || '' : '';
      const selEv = h('select', { class: 'sel', onChange: (e) => (evento = e.target.value) }, h('option', { value: '' }, '— nenhum —'), ...RPG.eventos.lista().map((x) => h('option', { value: x.id, selected: x.id === evento }, x.nome)));
      const campo = h('input', { type: 'text', class: 'sel', value: m ? m.texto : '', placeholder: 'ex.: aqui vi um dragão', maxlength: 200 });
      const linha = h('div', { class: 'marca-icones' });
      const pinta = () => linha.replaceChildren(...ICONES_M.map((i) => h('button', { type: 'button', class: 'btn pequeno' + (i === icone ? ' ativo' : ''), onClick: () => ((icone = i), pinta()) }, i)));
      pinta();
      const corpo = h('div', { class: 'marca-form' }, h('label', {}, 'Anotação', campo), linha, h('label', {}, 'Evento ao interagir (aba Eventos)', selEv), m ? h('button', { type: 'button', class: 'btn pequeno', onClick: () => { mp.marcas.splice(mp.marcas.indexOf(m), 1); o.mudou(); redesenhar(chave); desenharMarcas(); document.querySelector('.modal-fundo') && document.querySelector('.modal-fundo').remove(); } }, '🗑 Remover marcador') : null);
      pedir(m ? 'Editar marcador' : 'Novo marcador', corpo, 'Salvar', () => ({ icone, texto: campo.value.trim(), evento })).then((v) => {
        if (!v) return;
        if (m) Object.assign(m, v);
        else mp.marcas.push({ id: RPG.uid(), chave, ...v });
        o.mudou();
        redesenhar(chave);
        desenharMarcas();
      });
    }
    function itensViagem(chave, item, tem) {
      const aqui = mp.grupo === chave;
      const esc = mp.escondidos[chave];
      const escEnt = esc ? RPG.wiki.achaEntrada(esc.ref) : null;
      const lista = [h('div', { class: 'menu-ctx-sep' }), h('div', { class: 'menu-ctx-tit' }, 'Viagem')];
      if (aqui) lista.push(item('🔍 Explorar este hexágono (1h)', () => explorar(chave)), item('🗺️ Explorar a região', () => explorarRegiao(chave)), item('😴 Descansar aqui (8h)', () => acampar(chave)), item('⛺ Montar acampamento' + (RPG.acampamento.impedimento() ? ' (falta o kit)' : ''), () => RPG.acampamento.montar()));
      lista.push(item('☠ Perigo deste hexágono…' + (mp.perigo[chave] != null ? ` (${RPG.viagem.NIVEIS[mp.perigo[chave]]})` : ''), () => definirPerigo(chave)));
      lista.push(item(mp.estradas[chave] ? '🛤️ Remover estrada/ponte' : '🛤️ Marcar estrada/ponte', () => {
        mp.estradas[chave] ? delete mp.estradas[chave] : (mp.estradas[chave] = 1);
        o.mudou();
        desenharEstradas();
      }));
      if (esc) {
        lista.push(item(`🙈 Escondido: ${escEnt ? escEnt.nome : '?'} (${esc.chance}%) — revelar agora`, () => descobrir(chave)));
        lista.push(item('Remover o local escondido', () => { delete mp.escondidos[chave]; o.mudou(); }));
      } else if (!tem) {
        lista.push(item('🙈 Esconder um local aqui…', async () => {
          if (!RPG.wiki.temEntradas('viagens')) return RPG.toast('Cadastre um local em Wikis > Registro de Viagens primeiro.');
          const ent = await RPG.wiki.escolher({ titulo: 'Qual local fica escondido neste hexágono?', secao: 'viagens', tiposLocal: ['lugar', 'bairro'] });
          if (!ent) return;
          const cp = h('input', { type: 'number', min: 1, max: 100, class: 'we-peso', value: 50 });
          const v = await pedir('Chance de descobrir', h('div', { class: 'marca-form' }, h('p', { class: 'dica' }, `"${ent.nome}" só aparece no mapa quando o grupo o descobrir, explorando este hexágono (1h por tentativa; cada falha aumenta um pouco a chance).`), h('label', {}, 'Chance por tentativa (%)', cp)), 'Esconder', () => Math.max(1, Math.min(100, parseInt(cp.value, 10) || 50)));
          if (!v) return;
          mp.escondidos[chave] = { ref: ent.id, chance: v, bonus: 0 };
          o.mudou();
          RPG.toast(`🙈 ${ent.nome} está escondido neste hexágono.`);
        }));
      }
      lista.push(item('🏴 Território deste hexágono…' + (RPG.mundo.faccaoEm(mp, chave) ? ` (${RPG.mundo.faccaoEm(mp, chave).f.nome})` : ''), () => definirTerritorio(chave)));
      const armAqui = mp.armadilhas[chave];
      lista.push(armAqui ? item(`🪤 Remover armadilha: ${armAqui.nome}`, () => { delete mp.armadilhas[chave]; o.mudou(); redesenhar(chave); }) : item('🪤 Colocar armadilha aqui…', () => colocarArmadilha(chave)));
      lista.push(item('🎯 Objetivo de missão aqui…', () => definirObjetivo(chave)));
      mp.marcas.filter((m2) => m2.chave === chave && m2.evento).forEach((m2) => lista.unshift(item(`▶ Interagir: ${m2.icone} ${m2.texto || 'evento'}`, () => RPG.eventos.interagir(m2, ctxEv(chave)))));
      lista.push(item('📋 Informações do hexágono', () => { selInfo = chave; desenharInfo(); }));
      lista.push(item('📍 Adicionar marcador…', () => editarMarca(chave)));
      mp.marcas.filter((m) => m.chave === chave).forEach((m) => lista.push(item(`${m.icone} ${m.texto || '(sem texto)'} — editar`, () => editarMarca(chave, m))));
      return lista;
    }

    // ----- régua: escolha dois hexágonos; mostra a distância e a rota mais rápida em horas -----
    const regua = { ativa: false, a: null, b: null };
    const cubo = (c, r) => ({ x: c - (r - (r & 1)) / 2, z: r, y: -(c - (r - (r & 1)) / 2) - r });
    const distHex = (a, b) => {
      const p = cubo(...a), q = cubo(...b);
      return Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y), Math.abs(p.z - q.z));
    };
    function melhorRota(ka, kb) {
      const custo = new Map([[ka, 0]]);
      const veio = new Map();
      const aberto = new Set([ka]);
      while (aberto.size) {
        let cur = null;
        for (const k of aberto) if (cur === null || custo.get(k) < custo.get(cur)) cur = k;
        if (cur === kb) break;
        aberto.delete(cur);
        const [c, r] = cur.split(',').map(Number);
        for (const [nc, nr] of vizinhos(c, r)) {
          const nk = nc + ',' + nr;
          const novo = custo.get(cur) + RPG.viagem.custoMin(mp, cur, nk, terrenoDe(mp.terreno[nk] || 'planicie').horas);
          if (!custo.has(nk) || novo < custo.get(nk)) (custo.set(nk, novo), veio.set(nk, cur), aberto.add(nk));
        }
      }
      const rota = [kb];
      while (rota[0] !== ka && veio.has(rota[0])) rota.unshift(veio.get(rota[0]));
      return { rota, min: custo.get(kb) || 0 };
    }
    const reguaInfo = h('span', { class: 'mapa-regua-info' });
    function desenharRegua() {
      reguaG.replaceChildren();
      if (previaAtual && previaAtual.titulo.startsWith('📏')) (previaAtual = null), atualizarHud();
      reguaInfo.textContent = regua.ativa ? (regua.a && !regua.b ? '📏 Clique no hexágono de destino…' : regua.a ? '' : '📏 Clique no hexágono de origem…') : '';
      if (!regua.a) return;
      const pa = regua.a.split(',').map(Number);
      const ponto = (k, cl) => { const [c, r] = k.split(',').map(Number); const { x, y } = centro(c, r); reguaG.append(el('circle', { class: 'regua-ponto ' + cl, cx: x, cy: y, r: 7 })); };
      ponto(regua.a, 'a');
      if (!regua.b) return;
      const pb = regua.b.split(',').map(Number);
      const { rota, min } = melhorRota(regua.a, regua.b);
      reguaG.append(el('polyline', { class: 'regua-linha', points: rota.map((k) => { const [c, r] = k.split(',').map(Number); const p = centro(c, r); return `${p.x.toFixed(1)},${p.y.toFixed(1)}`; }).join(' ') }));
      ponto(regua.b, 'b');
      if (regua.a === mp.grupo) atualizarPrevia('📏 Prévia da régua', rota, min);
      reguaInfo.textContent = `📏 ${distHex(pa, pb)} hexágonos em linha reta · rota mais rápida: ${rota.length - 1} passos, ~${RPG.relogio.duracao(min)}`;
    }
    const limparRegua = () => { regua.a = regua.b = null; desenharRegua(); };
    svg.addEventListener('click', (e) => {
      if (!regua.ativa || moveu) return;
      const g = e.target.closest && e.target.closest('.hex');
      if (!g) return;
      e.stopPropagation();
      const k = g.getAttribute('data-chave');
      if (!regua.a || regua.b) (regua.a = k), (regua.b = null);
      else regua.b = k;
      desenharRegua();
    }, true);
    ouvirDoc('keydown', function esc(e) {
      if (!quadro.isConnected) return document.removeEventListener('keydown', esc);
      if (e.key === 'Escape' && regua.ativa) (regua.ativa = false), limparRegua(), btnRegua.classList.remove('ativo');
    });

    // ----- 🧭 rota planejada: clique nos destinos, na ordem; o grupo segue passo a passo e para se algo acontecer -----
    const plano = { ativo: false, pontos: [], caminho: [], min: 0, seguindo: false };
    const planoInfo = h('span', { class: 'mapa-regua-info' });
    const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
    function recalcPlano() {
      plano.caminho = [];
      plano.min = 0;
      if (!mp.grupo) return;
      let ini = mp.grupo;
      plano.caminho = [ini];
      for (const k of plano.pontos) {
        const { rota, min } = melhorRota(ini, k);
        plano.caminho.push(...rota.slice(1));
        plano.min += min;
        ini = k;
      }
    }
    function desenharPlano() {
      planoG.replaceChildren();
      if (plano.caminho.length > 1) {
        const pts = plano.caminho.map((k) => { const [c, r] = k.split(',').map(Number); const p = centro(c, r); return `${p.x.toFixed(1)},${p.y.toFixed(1)}`; });
        planoG.append(el('polyline', { class: 'plano-linha', points: pts.join(' ') }));
      }
      plano.pontos.forEach((k, i) => {
        const [c, r] = k.split(',').map(Number);
        const { x, y } = centro(c, r);
        planoG.append(el('circle', { class: 'plano-ponto', cx: x, cy: y, r: 9 }));
        const t = el('text', { class: 'plano-num', x, y: y + 4, 'text-anchor': 'middle' });
        t.textContent = i + 1;
        planoG.append(t);
      });
      planoInfo.textContent = plano.seguindo ? `🧭 Seguindo a rota… ${Math.max(0, plano.caminho.length - 1)} passos restantes` : plano.pontos.length ? `🧭 Rota: ${plano.caminho.length - 1} passos · ~${RPG.relogio.duracao(plano.min)} · ${plano.pontos.length} parada${plano.pontos.length > 1 ? 's' : ''}` : plano.ativo ? '🧭 Clique nos hexágonos de destino, na ordem…' : '';
      atualizarPrevia('🧭 Prévia da rota planejada', plano.pontos.length && !plano.seguindo ? plano.caminho : null, plano.min);
      btnPlano.classList.toggle('ativo', plano.ativo);
      btnSeguir.hidden = !plano.pontos.length || plano.seguindo;
      btnParar.hidden = !plano.seguindo;
      btnDesf.hidden = !plano.pontos.length || plano.seguindo;
      btnLimparRota.hidden = (!plano.pontos.length && !plano.ativo) || plano.seguindo;
    }
    const limparPlano = () => { plano.pontos = []; plano.ativo = false; recalcPlano(); desenharPlano(); };
    async function seguirRota() {
      if (plano.seguindo || !plano.pontos.length) return;
      if (!mp.grupo) return RPG.toast('O grupo ainda não está no mapa.');
      plano.seguindo = true;
      plano.ativo = false;
      recalcPlano();
      desenharPlano();
      let aviso = '';
      while (plano.seguindo && plano.pontos.length) {
        if (plano.caminho[0] !== mp.grupo) recalcPlano();
        const prox = plano.caminho[1];
        if (!prox) break;
        const r = await moverGrupo(prox);
        while (plano.pontos.length && plano.pontos[0] === mp.grupo) plano.pontos.shift();
        recalcPlano();
        desenharPlano();
        if (mp.grupo !== prox) { aviso = '🧭 O grupo saiu da rota (se perdeu). Escolha se quer continuar.'; break; }
        if (r.parou) { aviso = plano.pontos.length ? '🧭 Rota pausada: algo aconteceu no caminho. Use ▶ Seguir rota para continuar.' : ''; break; }
        await dormir(550);
      }
      const fim = !plano.pontos.length;
      plano.seguindo = false;
      recalcPlano();
      desenharPlano();
      if (aviso) RPG.toast(aviso);
      else if (fim) RPG.toast('🧭 O grupo chegou ao destino da rota.');
    }
    svg.addEventListener('click', (e) => {
      if (!plano.ativo || moveu) return;
      const g = e.target.closest && e.target.closest('.hex');
      if (!g) return;
      e.stopPropagation();
      if (!mp.grupo) return RPG.toast('Coloque o grupo no mapa primeiro.');
      const k = g.getAttribute('data-chave');
      if (k === (plano.pontos[plano.pontos.length - 1] || mp.grupo)) return;
      plano.pontos.push(k);
      recalcPlano();
      desenharPlano();
    }, true);
    ouvirDoc('keydown', function escP(e) {
      if (!quadro.isConnected) return document.removeEventListener('keydown', escP);
      if (e.key !== 'Escape') return;
      if (plano.seguindo) plano.seguindo = false;
      else if (plano.ativo) (plano.ativo = false), desenharPlano();
    });

    function redesenharTodos(chaves) {
      [...new Set(chaves)].forEach(redesenhar);
    }

    // clique esquerdo numa vila: mostra os pontos de interesse dela
    svg.addEventListener('click', (e) => {
      if (moveu) return (moveu = false);
      const fan = e.target.closest && e.target.closest('.hex-fantasma');
      if (fan) return adicionarHex(fan.getAttribute('data-chave'));
      if (editor && editor.ferr !== 'nav') return;
      const g = e.target.closest && e.target.closest('.hex.com-local');
      if (!g) return;
      abrirLocalChave(g.getAttribute('data-chave'));
    });
    // abre o local (clique no hexágono ou na lista ao lado)
    function abrirLocalChave(chaveAqui) {
      const ent = RPG.wiki.achaEntrada(locais[chaveAqui]);
      if (!ent) return;
      o.aqui = { chave: chaveAqui, grupoAqui: mp.grupo === chaveAqui, acampar: () => acampar(chaveAqui), podeMapa: !!X && (camp.pilhaMapa || []).length < 2, temMapa: !!(mp.camadas && mp.camadas[chaveAqui]), entrar: () => X && X.entrar(chaveAqui) };
      const abrir = () => (RPG.wiki.tipoLocalDe(ent) === 'ponto' ? RPG.local.janelaLocal(ent, o) : RPG.wiki.tipoLocalDe(ent) === 'interno' ? RPG.local.janelaInterno(ent, o) : RPG.local.abrirVila(ent, o));
      if (X && vis.trz) X.zoomEntrar(chaveAqui).then(() => (abrir(), setTimeout(() => X.voltarVista(), 500)));
      else abrir();
    }
    // ----- 📋 lista de locais da região (lado direito) -----
    let filtroLista = '';
    function destacar(chave, on) {
      const n = nomesG.querySelector(`[data-chave="${chave}"]`);
      const hx = grade.querySelector(`.hex[data-chave="${chave}"]`);
      if (n) {
        n.classList.toggle('hover', on);
        if (on) nomesG.append(n);
      }
      if (hx) hx.classList.toggle('lista-hover', on);
    }
    function desenharLista() {
      if (!listaEl) return;
      const itens = [];
      for (const [chave, id] of Object.entries(locais)) {
        if (mp.livre && !mp.hexes[chave]) continue;
        const ent = id ? RPG.wiki.achaEntrada(id) : null;
        if (ent && ent.nome) itens.push({ chave, nome: ent.nome, aqui: mp.grupo === chave });
      }
      itens.sort((a, b) => a.nome.localeCompare(b.nome, 'pt', { sensitivity: 'base' }));
      const f = filtroLista.trim().toLowerCase();
      const vis2 = itens.filter((x) => !f || x.nome.toLowerCase().includes(f));
      const corpo = h('div', { class: 'ml-itens' },
        ...vis2.map((x) => h('button', { type: 'button', class: 'ml-item' + (x.aqui ? ' aqui' : ''), title: 'Abrir ' + x.nome, onPointerenter: () => destacar(x.chave, true), onPointerleave: () => destacar(x.chave, false), onFocus: () => destacar(x.chave, true), onBlur: () => destacar(x.chave, false), onClick: () => (destacar(x.chave, false), abrirLocalChave(x.chave)) }, x.aqui ? h('span', { class: 'ml-aqui', title: 'O grupo está aqui' }, '📍') : null, h('span', { class: 'ml-nome' }, x.nome))),
        vis2.length ? null : h('div', { class: 'ml-vazio' }, itens.length ? 'Nenhum local com esse nome.' : 'Nenhum local nesta região ainda.'));
      const busca = h('input', { type: 'search', class: 'ml-busca', placeholder: 'Buscar local…', 'aria-label': 'Buscar local', value: filtroLista, onInput: (ev) => { filtroLista = ev.target.value; const pos = ev.target.selectionStart; desenharLista(); const novo = listaEl.querySelector('.ml-busca'); novo.focus(); novo.setSelectionRange(pos, pos); } });
      listaEl.replaceChildren(h('h3', { class: 'ml-titulo' }, '📋 Locais ', h('small', {}, `(${itens.length})`)), ...(itens.length > 6 || f ? [busca] : []), corpo);
    }

    // ----- 🛠 modo editor: vê o mapa inteiro (sem névoa) e pinta terrenos / revela / esconde -----
    function redesenharTudo() {
      grade.replaceChildren();
      if (mp.livre) {
        Object.keys(mp.hexes).forEach((k) => { const [c, r] = k.split(',').map(Number); grade.append(desenharHex(c, r)); });
        sincronizarFantasmas();
      } else for (let r = 0; r < LINHAS; r++) for (let c = 0; c < COLS; c++) grade.append(desenharHex(c, r));
      subirGrupo();
      desenharNomes();
      desenharNevoa();
      desenharTrilha();
      desenharEstradas();
      desenharMarcas();
      ilus.agendar();
    }
    // soConteudo (IA2 1.148): enquadra só o que já foi pintado, revelado ou onde está o grupo
    const enquadrarTudo = (soConteudo) => {
      let x0 = 0, y0 = 0, x1 = largura, y1 = altura;
      const chaves = mp.livre ? Object.keys(mp.hexes) : soConteudo === true ? [...new Set([...Object.keys(mp.terreno || {}), ...Object.keys(mp.reveladas || {}), ...(mp.grupo ? [mp.grupo] : [])])] : [];
      const ps = chaves.map((k) => k.split(',').map(Number)).filter((p) => p.length === 2 && !p.some(Number.isNaN)).map(([c, r]) => centro(c, r));
      if (ps.length) {
        const folga = mp.livre ? 1 : 3; // sem grade livre, deixa uns hexágonos de respiro para continuar pintando
        x0 = Math.min(...ps.map((p) => p.x)) - W * folga; x1 = Math.max(...ps.map((p) => p.x)) + W * folga;
        y0 = Math.min(...ps.map((p) => p.y)) - R * 1.5 * folga; y1 = Math.max(...ps.map((p) => p.y)) + R * 1.5 * folga;
      }
      const prop = (svg.clientHeight && svg.clientWidth) ? svg.clientHeight / svg.clientWidth : 0.62;
      let w = x1 - x0, hh = y1 - y0;
      if (hh / w < prop) hh = w * prop; else w = hh / prop;
      vb.w = w; vb.h = hh;
      vb.x = (x0 + x1) / 2 - w / 2;
      vb.y = (y0 + y1) / 2 - hh / 2;
      aplicar();
    };
    // desenha a arte completa dos hexágonos visíveis (e só se o mapa não estiver muito afastado)
    function completarArte() {
      if (!editor) return;
      editor.quadro = 0;
      if (vb.w > 1100) return;
      const m = R * 2;
      let n = 0;
      for (const g of Array.from(grade.children)) {
        const k = g.getAttribute && g.getAttribute('data-chave');
        if (!k || editor.prontos.has(k)) continue;
        const [c, r] = k.split(',').map(Number);
        const p = centro(c, r);
        if (p.x < vb.x - m || p.x > vb.x + vb.w + m || p.y < vb.y - m || p.y > vb.y + vb.h + m) continue;
        editor.prontos.add(k);
        g.replaceWith(desenharHex(c, r));
        if (++n >= 140) { agendarArte(); break; } // em lotes, para não travar
      }
    }
    function agendarArte() {
      if (!editor || editor.quadro) return;
      editor.quadro = requestAnimationFrame(completarArte);
    }
    let barraEd = null;
    const btnEditor = h('button', { type: 'button', class: 'btn pequeno autor', title: 'Vê o mapa inteiro, sem névoa, e permite pintar terrenos, revelar e esconder hexágonos', onClick: () => alternarEditor() }, '🛠 Modo editor');
    // liga/desliga o mapa de calor do perigo e redesenha a barra
    function trocarPerigo() {
      redesenharTudo();
      atualizarBarraEd();
      agendarArte();
    }
    function atualizarBarraEd() {
      if (!barraEd) return;
      const tt = terrenos();
      const chip = (id, rot, tit) => h('button', { type: 'button', class: 'menu-ctx-chip' + (editor.ferr === id ? ' ativo' : ''), title: tit || '', onClick: () => { editor.ferr = id; svg.classList.toggle('ed-pintando', id !== 'nav'); atualizarBarraEd(); } }, (editor.ferr === id ? '✓ ' : '') + rot);
      const NV = RPG.viagem.NIVEIS;
      const chipPg = (n) => h('button', { type: 'button', class: 'menu-ctx-chip ed-pg pg-chip-' + n + (editor.ferr === 'pg' + n ? ' ativo' : ''), title: 'Pintar perigo: ' + NV[n], onClick: () => { editor.ferr = 'pg' + n; editor.verPerigo = true; svg.classList.add('ed-pintando'); trocarPerigo(); } }, (editor.ferr === 'pg' + n ? '✓ ' : '') + n + ' ' + NV[n]);
      const pgAtivo = /^pg/.test(editor.ferr);
      if (!editor.aba) editor.aba = pgAtivo ? 'perigo' : /^arte/.test(editor.ferr) ? 'arte' : 'terreno';
      // miniatura = o próprio relevo do mapa dentro de um hexágono, nas cores do estilo escolhido (IA2 1.149)
      const miniatura = (id) => {
        const NS = 'http://www.w3.org/2000/svg';
        const s = document.createElementNS(NS, 'svg');
        s.setAttribute('viewBox', '-22 -20 44 40'); s.setAttribute('width', '46'); s.setAttribute('height', '42'); s.setAttribute('aria-hidden', 'true');
        const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'hex revelada t-' + id);
        const p = document.createElementNS(NS, 'polygon'); p.setAttribute('class', 'hex-forma'); p.setAttribute('points', '21,0 10.5,18.2 -10.5,18.2 -21,0 -10.5,-18.2 10.5,-18.2');
        g.append(p);
        const rv = RPG.mapaArte && RPG.mapaArte.relevo(id, 0, 0);
        if (rv) { const ic = document.createElementNS(NS, 'g'); ic.setAttribute('class', 'hex-ico hex-ico-r'); ic.append(rv); g.append(ic); }
        s.append(g);
        return h('span', { class: 'mapa-quadro ed-mini-q ' + [...quadro.classList].filter((x) => /^(est-|mp-(ico|rel|perg)$)/.test(x)).join(' ') }, s);
      };
      const peca = (id, t) => h('button', { type: 'button', class: 'ed-peca' + (editor.ferr === id ? ' ativo' : ''), title: 'Pintar terreno: ' + t.nome, 'aria-pressed': editor.ferr === id ? 'true' : 'false',
        onClick: () => { editor.ferr = id; editor.recentes = [id, ...editor.recentes.filter((x) => x !== id)].slice(0, 6); svg.classList.toggle('ed-pintando', id !== 'nav'); atualizarBarraEd(); } }, miniatura(id), h('span', {}, t.nome));
      const lista = (ids) => {
        const rec = editor.recentes.filter((id) => tt[id] && ids(id));
        return [...(rec.length ? [h('div', { class: 'ed-recentes' }, h('small', {}, 'Recentes'), ...rec.map((id) => peca(id, tt[id])))] : []),
          h('div', { class: 'ed-pecas' }, ...Object.entries(tt).filter(([id]) => ids(id)).map(([id, t]) => peca(id, t)))];
      };
      const ABAS = [['terreno', '🌲 Terrenos'], ['lugares', '🏘 Lugares'], ['cidade', '🏙 Cidade'], ['perigo', '☠ Perigo'], ['arte', '🖼 Arte']];
      const conteudo = {
        terreno: () => lista((id) => !IDS_ESPECIAIS.includes(id) && !IDS_LUGARES.includes(id) && !IDS_CIDADE.includes(id)),
        lugares: () => lista((id) => IDS_LUGARES.includes(id)),
        cidade: () => lista((id) => IDS_CIDADE.includes(id)),
        arte: () => ilus.abaEditor(editor, atualizarBarraEd, chip),
        perigo: () => [...[0, 1, 2, 3, 4, 5].map(chipPg),
          h('button', { type: 'button', class: 'menu-ctx-chip' + (editor.ferr === 'pgauto' ? ' ativo' : ''), title: 'Apaga a marca e volta ao automático (vila = seguro, resto = normal)', onClick: () => { editor.ferr = 'pgauto'; editor.verPerigo = true; svg.classList.add('ed-pintando'); trocarPerigo(); } }, (editor.ferr === 'pgauto' ? '✓ ' : '') + '🧽 Automático')],
      };
      const painelHex = () => {
        const k = editor.selHex;
        if (!k) return null;
        const tid = mp.terreno[k] || 'planicie';
        const selT = h('select', { class: 'sel', 'aria-label': 'Terreno do hexágono', onChange: (e) => comitarHex(k, () => { if (e.target.value === 'planicie') delete mp.terreno[k]; else mp.terreno[k] = e.target.value; }) },
          ...Object.entries(tt).map(([id, t]) => h('option', { value: id, selected: id === tid }, t.nome)));
        const selP = h('select', { class: 'sel', 'aria-label': 'Perigo do hexágono', onChange: (e) => comitarHex(k, () => { if (e.target.value === 'auto') delete mp.perigo[k]; else mp.perigo[k] = parseInt(e.target.value, 10); }) },
          h('option', { value: 'auto', selected: mp.perigo[k] == null }, 'Automático'), ...[0, 1, 2, 3, 4, 5].map((n) => h('option', { value: String(n), selected: mp.perigo[k] === n }, NV[n])));
        const rev = h('input', { type: 'checkbox', checked: !!mp.reveladas[k], disabled: mp.grupo === k, onChange: (e) => comitarHex(k, () => { if (e.target.checked) mp.reveladas[k] = 1; else { delete mp.reveladas[k]; delete mp.visitadas[k]; } }) });
        return h('div', { class: 'ed-hexsel' },
          h('b', {}, `📍 Hexágono ${k}`),
          h('label', {}, 'Terreno ', selT), h('label', {}, 'Perigo ', selP),
          h('label', { title: mp.grupo === k ? 'O grupo está aqui' : 'Mostra ou esconde este hexágono para os jogadores' }, rev, mp.grupo === k ? ' revelado (grupo aqui)' : ' revelado'),
          mp.visitadas[k] ? h('span', { class: 'tag-chip' }, 'Visitado') : null,
          h('button', { type: 'button', class: 'btn-mini', 'aria-label': 'Fechar painel do hexágono', onClick: () => { editor.selHex = null; atualizarBarraEd(); } }, '✕'));
      };
      barraEd.replaceChildren(
        h('div', { class: 'ed-linha' },
          h('div', { class: 'ed-tit' }, '🛠 Modo editor'),
          h('div', { class: 'ed-grupo ed-nav' },
            chip('nav', '🖐 Navegar', 'Arrastar o mapa e abrir locais'),
            chip('rev', '👁 Revelar', 'Tira a névoa do hexágono'),
            chip('oc', '🌫 Esconder', 'Devolve a névoa ao hexágono')),
          h('label', { class: 'ed-pincel', title: 'Atalhos: N navegar · R revelar · E esconder · P pincel · L linha · Q retângulo · B balde · M mini-mapa · [ ] tamanho do pincel · Ctrl+Z / Ctrl+Y' }, 'Forma ',
            h('select', { class: 'sel', 'aria-label': 'Forma de pintar', onChange: (e) => { editor.forma = e.target.value; editor.formaIni = null; limparPrevia(); } },
              ...[['pincel', '🖌 Pincel'], ['linha', '／ Linha'], ['retangulo', '▭ Retângulo'], ['balde', '🪣 Balde']].map(([v, t]) => h('option', { value: v, selected: editor.forma === v }, t)))),
          h('label', { class: 'ed-pincel', title: 'Tamanho do pincel (vale para terreno, névoa e perigo)' }, 'Pincel ',
            h('select', { class: 'sel', onChange: (e) => (editor.raio = parseInt(e.target.value, 10) || 0) }, ...[[0, '1 hexágono'], [1, '7 hexágonos'], [2, '19 hexágonos'], [3, '37 hexágonos']].map(([v, t]) => h('option', { value: String(v), selected: editor.raio === v }, t)))),
          h('label', { class: 'ed-pincel' }, h('input', { type: 'checkbox', checked: editor.verPerigo, onChange: (e) => { editor.verPerigo = e.target.checked; trocarPerigo(); } }), ' ver perigo'),
          h('label', { class: 'ed-pincel', title: 'No editor o clima, a noite, as nuvens e os vaga-lumes ficam desligados para você ver as cores dos terrenos' }, h('input', { type: 'checkbox', checked: editor.ambiente, onChange: (e) => { editor.ambiente = e.target.checked; quadro.classList.toggle('ed-ambiente', editor.ambiente); } }), ' ver com ambiente'),
          h('details', { class: 'ed-camadas', open: editor.camadasAbertas, onToggle: (e) => (editor.camadasAbertas = e.target.open) },
            h('summary', {}, '🗂 Camadas'),
            h('div', { class: 'ed-camadas-lista' }, ...CAMADAS_ED.map(([k, rot]) => h('label', {}, h('input', { type: 'checkbox', checked: !editor.ocultas.has(k), onChange: (e) => { if (e.target.checked) editor.ocultas.delete(k); else editor.ocultas.add(k); aplicarCamadas(); } }), ' ' + rot)))),
          h('label', { class: 'ed-pincel', title: 'Mostra o mapa inteiro em miniatura; clique ou arraste nele para ir a outro lugar (atalho M)' }, h('input', { type: 'checkbox', checked: editor.mini, onChange: (e) => { editor.mini = e.target.checked; atualizarBarraEd(); } }), ' mini-mapa'),
          h('div', { class: 'ed-grupo' },
            h('button', { type: 'button', class: 'btn pequeno', disabled: !editor.hist.length && !/^arte/.test(editor.ferr), title: 'Desfazer (Ctrl+Z)', onClick: () => desfazerEd() }, '↶ Desfazer'),
            h('button', { type: 'button', class: 'btn pequeno', disabled: !editor.refaz.length && !/^arte/.test(editor.ferr), title: 'Refazer (Ctrl+Y)', onClick: () => refazerEd() }, '↷ Refazer'),
            h('button', { type: 'button', class: 'btn pequeno', title: 'Aproxima da área já pintada ou revelada', onClick: () => enquadrarTudo(true) }, '⤢ Enquadrar conteúdo'),
            h('button', { type: 'button', class: 'btn pequeno', title: 'Mostra a grade inteira', onClick: () => enquadrarTudo(false) }, '🗺 Ver tudo')),
          h('button', { type: 'button', class: 'btn pequeno primario ed-sair', onClick: () => alternarEditor() }, '✔ Sair do modo editor')),
        h('div', { class: 'ed-abas', role: 'tablist' }, ...ABAS.map(([id, rot]) => h('button', { type: 'button', role: 'tab', class: 'ed-aba' + (editor.aba === id ? ' ativo' : ''), onClick: () => { editor.aba = id; atualizarBarraEd(); } }, rot)),
          h('small', { class: 'ed-dica' }, 'Escolha uma ferramenta e clique ou arraste sobre o mapa')),
        h('div', { class: 'ed-grupo ed-chips' }, ...conteudo[editor.aba]()),
        ...[painelHex()].filter(Boolean));
      grade.querySelectorAll('.hex.sel-ed').forEach((n) => n.classList.remove('sel-ed'));
      if (editor.selHex) { const hx = grade.querySelector(`.hex[data-chave="${editor.selHex}"]`); if (hx) hx.classList.add('sel-ed'); }
      aplicarCamadas();
      if (editor.mini) miniDesenhar(); else miniRemover();
    }
    // ----- camadas e mini-mapa do editor (IA2 1.158) -----
    const CAMADAS_ED = [['relevo', 'Relevo dos terrenos'], ['artes', 'Artes desenhadas'], ['nomes', 'Nomes'], ['estradas', 'Estradas'], ['marcas', 'Marcadores'], ['nevoa', 'Névoa']];
    function aplicarCamadas() { for (const [k] of CAMADAS_ED) quadro.classList.toggle('ed-sem-' + k, !!editor && editor.ocultas.has(k)); }
    const MINI_COR = { planicie: '#a8b86a', floresta: '#3f7a45', rio: '#4f8fc4', montanha: '#8d8478', deserto: '#d9c07a', pantano: '#6c7a52', lago: '#3d7fb8', colina: '#7fa24f', praia: '#e6d29c', neve: '#e8f0f4', vulcao: '#b5482c' };
    const MINI_L = 230;
    function miniRemover() { if (miniEl) { miniEl.remove(); miniEl = null; miniBase = null; } }
    function miniDesenhar() { // refaz o fundo (terrenos, locais, grupo) e depois a moldura da vista
      if (!editor) return;
      if (!miniEl) {
        miniEl = h('canvas', { class: 'ed-mini', width: MINI_L, height: Math.round((MINI_L * altura) / largura), 'aria-label': 'Mini-mapa: clique para ir a outro lugar', title: 'Clique ou arraste para mover a vista' });
        const ir = (e) => { const b = miniEl.getBoundingClientRect(); vb.x = ((e.clientX - b.left) / b.width) * largura - vb.w / 2; vb.y = ((e.clientY - b.top) / b.height) * altura - vb.h / 2; aplicar(); };
        miniEl.addEventListener('pointerdown', (e) => { e.stopPropagation(); miniEl.setPointerCapture(e.pointerId); miniEl._arrasta = true; ir(e); });
        miniEl.addEventListener('pointermove', (e) => { if (miniEl._arrasta) ir(e); });
        miniEl.addEventListener('pointerup', () => { if (miniEl) miniEl._arrasta = false; });
        quadro.append(miniEl);
      }
      const k = miniEl.width / largura, lado = W * k * 1.08;
      const fundo = document.createElement('canvas'); fundo.width = miniEl.width; fundo.height = miniEl.height;
      const cx = fundo.getContext('2d');
      cx.fillStyle = '#14171c'; cx.fillRect(0, 0, fundo.width, fundo.height);
      for (let r = 0; r < LINHAS; r++) for (let c = 0; c < COLS; c++) {
        const ch = c + ',' + r;
        if (!noMapa(ch)) continue;
        const p = centro(c, r);
        cx.globalAlpha = mp.reveladas[ch] ? 1 : 0.4;
        cx.fillStyle = MINI_COR[mp.terreno[ch] || 'planicie'] || '#8a8a8a';
        cx.fillRect(p.x * k - lado / 2, p.y * k - lado / 2, lado, lado);
      }
      cx.globalAlpha = 1;
      cx.fillStyle = '#ffffff';
      for (const ch of Object.keys(locais)) { const [c, r] = par(ch); const p = centro(c, r); cx.fillRect(p.x * k - 1.5, p.y * k - 1.5, 3, 3); }
      if (mp.grupo) { const [c, r] = par(mp.grupo); const p = centro(c, r); cx.fillStyle = '#ffd24a'; cx.beginPath(); cx.arc(p.x * k, p.y * k, 3.5, 0, 7); cx.fill(); }
      miniBase = fundo;
      miniRect();
    }
    function miniRect() {
      if (!miniEl || !miniBase) return;
      const cx = miniEl.getContext('2d'), k = miniEl.width / largura;
      cx.clearRect(0, 0, miniEl.width, miniEl.height);
      cx.drawImage(miniBase, 0, 0);
      cx.strokeStyle = '#ffe28a'; cx.lineWidth = 2;
      cx.strokeRect(vb.x * k, vb.y * k, vb.w * k, vb.h * k);
    }
    // aplica uma mudança num hexágono com histórico (desfazer/refazer) e redesenho
    function comitarHex(k, mutar) {
      const antes = instantaneo(k);
      mutar();
      const depois = instantaneo(k);
      if (JSON.stringify(antes) === JSON.stringify(depois)) return;
      editor.hist.push({ antes: { [k]: antes }, depois: { [k]: depois } });
      if (editor.hist.length > 60) editor.hist.shift();
      editor.refaz = [];
      redesenharHex(k);
      o.mudou(); calcObjetivos(); desenharNomes(); ilus.agendar();
      if (marcasG.isConnected) setTimeout(desenharClusters, 0);
      atualizarBarraEd();
    }
    function alternarEditor() {
      if (!editor) {
        if (painelAp) fecharAp();
        editor = { ferr: 'nav', vista: { ...vb }, pintando: false, mudou: false, prontos: new Set(), quadro: 0, raio: 0, verPerigo: false, hist: [], refaz: [], traco: {}, ambiente: false, selHex: null, forma: 'pincel', formaIni: null, formaFim: null, recentes: [], mini: true, ocultas: new Set(), camadasAbertas: false };
        quadro.classList.add('modo-editor');
        btnEditor.classList.add('ativo');
        barraEd = h('div', { class: 'mapa-edbar', role: 'toolbar', 'aria-label': 'Modo editor do mapa' });
        const corpoMapa = quadro.closest('.mapa-corpo');
        if (corpoMapa) corpoMapa.before(barraEd); else quadro.before(barraEd);
        atualizarBarraEd();
        redesenharTudo();
        enquadrarTudo(true);
        agendarArte();
      } else {
        const vista = editor.vista;
        editor = null;
        quadro.classList.remove('modo-editor', 'ed-ambiente', ...CAMADAS_ED.map(([k]) => 'ed-sem-' + k));
        miniRemover();
        svg.classList.remove('ed-pintando');
        btnEditor.classList.remove('ativo');
        if (barraEd) barraEd.remove();
        barraEd = null;
        redesenharTudo();
        Object.assign(vb, vista);
        aplicar();
      }
    }
    // aplica a ferramenta em UM hexágono; devolve true se mudou algo
    function pintarUm(chave, f) {
      if (f === 'rev') { if (mp.reveladas[chave]) return false; mp.reveladas[chave] = 1; }
      else if (f === 'oc') { if (!mp.reveladas[chave] || mp.grupo === chave) return false; delete mp.reveladas[chave]; delete mp.visitadas[chave]; }
      else if (f === 'pgauto') { if (mp.perigo[chave] == null) return false; delete mp.perigo[chave]; }
      else if (/^pg[0-5]$/.test(f)) { const n = parseInt(f.slice(2), 10); if (mp.perigo[chave] === n) return false; mp.perigo[chave] = n; }
      else {
        if ((mp.terreno[chave] || 'planicie') === f) return false;
        if (f === 'planicie') delete mp.terreno[chave]; else mp.terreno[chave] = f;
      }
      return true;
    }
    // histórico do editor (IA2 1.148): cada pincelada guarda o estado antes e depois de cada hexágono
    const instantaneo = (k) => ({ t: mp.terreno[k], r: mp.reveladas[k], v: mp.visitadas[k], p: mp.perigo[k] });
    const aplicarInst = (k, s) => { for (const [campo, obj] of [['t', mp.terreno], ['r', mp.reveladas], ['v', mp.visitadas], ['p', mp.perigo]]) { if (s[campo] === undefined) delete obj[k]; else obj[k] = s[campo]; } };
    function redesenharHex(k) {
      const [c, r] = k.split(',').map(Number);
      const velho = grade.querySelector(`[data-chave="${k}"]`);
      if (!velho && mp.livre) return;
      const novo = desenharHex(c, r);
      if (velho) velho.replaceWith(novo); else grade.append(novo);
    }
    function restaurarEd(par) {
      for (const [k, s] of Object.entries(par)) { aplicarInst(k, s); redesenharHex(k); }
      o.mudou(); calcObjetivos(); desenharNomes(); ilus.agendar();
      if (marcasG.isConnected) setTimeout(desenharClusters, 0);
      atualizarBarraEd();
    }
    function desfazerEd() {
      if (!editor) return;
      if (/^arte/.test(editor.ferr)) return ilus.desfazer(editor);
      const a = editor.hist.pop();
      if (!a) return RPG.toast('Nada para desfazer.');
      editor.refaz.push(a);
      restaurarEd(a.antes);
    }
    function refazerEd() {
      if (!editor) return;
      if (/^arte/.test(editor.ferr)) return ilus.refazerAcao(editor);
      const a = editor.refaz.pop();
      if (!a) return RPG.toast('Nada para refazer.');
      editor.hist.push(a);
      restaurarEd(a.depois);
    }
    function pintarHex(chave, listaFixa) {
      if (!editor || editor.ferr === 'nav') return;
      const lista = listaFixa || (editor.raio ? hexRaio(chave, editor.raio) : [chave]); // pincel: 1, 7 ou 19 hexágonos
      for (const k of lista) {
        if (!(k in editor.traco)) editor.traco[k] = instantaneo(k);
        if (!pintarUm(k, editor.ferr)) continue;
        editor.mudou = true;
        editor.prontos.add(k);
        // troca só este hexágono; nomes e agrupamentos são refeitos ao soltar o mouse
        const [c, r] = k.split(',').map(Number);
        const velho = grade.querySelector(`[data-chave="${k}"]`);
        if (!velho && mp.livre) continue;
        const novo = desenharHex(c, r);
        if (velho) velho.replaceWith(novo); else grade.append(novo);
      }
    }
    // ----- formas (IA2 1.156): linha, retângulo e balde -----
    const noMapa = (k) => !!k && (!mp.livre || !!mp.hexes[k]);
    const hexNo = (x, y) => { // hexágono da grade mais perto de um ponto
      const r0 = Math.round((y - R) / (R * 1.5));
      let melhor = null, dm = Infinity;
      for (let r = r0 - 1; r <= r0 + 1; r++) {
        if (r < 0 || r >= LINHAS) continue;
        const c0 = Math.round((x - W / 2 - R - (r % 2 ? W / 2 : 0)) / W);
        for (let c = c0 - 1; c <= c0 + 1; c++) {
          if (c < 0 || c >= COLS) continue;
          const p = centro(c, r); const d = (p.x - x) ** 2 + (p.y - y) ** 2;
          if (d < dm) { dm = d; melhor = c + ',' + r; }
        }
      }
      return melhor;
    };
    const par = (k) => k.split(',').map(Number);
    const hexesLinha = (a, b) => {
      const p = centro(...par(a)), q = centro(...par(b));
      const n = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / (R * 0.5)));
      const out = new Set();
      for (let i = 0; i <= n; i++) { const k = hexNo(p.x + ((q.x - p.x) * i) / n, p.y + ((q.y - p.y) * i) / n); if (noMapa(k)) out.add(k); }
      return [...out];
    };
    const hexesRetangulo = (a, b) => {
      const p = centro(...par(a)), q = centro(...par(b));
      const x0 = Math.min(p.x, q.x) - W / 4, x1 = Math.max(p.x, q.x) + W / 4, y0 = Math.min(p.y, q.y) - R / 2, y1 = Math.max(p.y, q.y) + R / 2;
      const out = [];
      for (let r = 0; r < LINHAS; r++) for (let c = 0; c < COLS; c++) { const z = centro(c, r); const k = c + ',' + r; if (z.x >= x0 && z.x <= x1 && z.y >= y0 && z.y <= y1 && noMapa(k)) out.push(k); }
      return out;
    };
    const valorEd = (k, f) => (f === 'rev' || f === 'oc' ? !!mp.reveladas[k] : f === 'pgauto' || /^pg[0-5]$/.test(f) ? mp.perigo[k] : mp.terreno[k] || 'planicie');
    const hexesBalde = (k0, f) => { // a região ligada de hexágonos com o mesmo valor do clicado
      const v0 = valorEd(k0, f), vis = new Set([k0]), fila = [k0];
      while (fila.length && vis.size < 4000) {
        const k = fila.pop();
        for (const [a, b] of vizinhos(...par(k))) { const kk = a + ',' + b; if (!vis.has(kk) && noMapa(kk) && valorEd(kk, f) === v0) { vis.add(kk); fila.push(kk); } }
      }
      return [...vis];
    };
    const formaOk = () => {
      const f = editor.ferr;
      if (terrenos()[f] || f === 'rev' || f === 'oc' || f === 'pgauto' || /^pg[0-5]$/.test(f)) return true;
      RPG.toast('Linha, retângulo e balde funcionam com terrenos, névoa e perigo.');
      return false;
    };
    const listaForma = (a, b) => (editor.forma === 'linha' ? hexesLinha(a, b) : hexesRetangulo(a, b));
    let previaForma = [];
    function limparPrevia() { previaForma.forEach((n) => n.classList.remove('ed-previa')); previaForma = []; }
    function mostrarPrevia(lista) {
      limparPrevia();
      for (const k of lista) { const n = grade.querySelector(`.hex[data-chave="${k}"]`); if (n) { n.classList.add('ed-previa'); previaForma.push(n); } }
    }
    function aplicarForma(lista) { // entra no histórico como uma única pincelada
      if (!lista.length) return;
      editor.pintando = true; editor.traco = {};
      pintarHex(null, lista);
      fimPintura();
    }
    function fimForma(confirma) {
      if (!editor || !editor.formaIni) return;
      const lista = listaForma(editor.formaIni, editor.formaFim || editor.formaIni);
      editor.formaIni = null; editor.formaFim = null; limparPrevia();
      if (confirma) aplicarForma(lista);
    }
    const hexSob = (e) => { const g = e.target.closest && e.target.closest('.hex'); return g ? g.getAttribute('data-chave') : null; };
    svg.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !editor || editor.ferr === 'nav' || editor.espaco) return;
      if (/^arte/.test(editor.ferr)) return ilus.aoPressionar(editor, e);
      const k = hexSob(e);
      if (!k) return;
      if (editor.forma === 'balde') { if (formaOk()) aplicarForma(hexesBalde(k, editor.ferr)); return; }
      if (editor.forma === 'linha' || editor.forma === 'retangulo') { if (!formaOk()) return; editor.formaIni = k; editor.formaFim = k; mostrarPrevia(listaForma(k, k)); return; }
      editor.pintando = true;
      editor.traco = {};
      pintarHex(k);
    });
    svg.addEventListener('pointermove', (e) => {
      if (editor && editor.arteDrag) return ilus.aoMover(editor, e);
      if (editor && editor.formaIni) { const kf = hexSob(e); if (kf && kf !== editor.formaFim) { editor.formaFim = kf; mostrarPrevia(listaForma(editor.formaIni, kf)); } return; }
      if (!editor || !editor.pintando) return;
      const k = hexSob(e);
      if (k) pintarHex(k);
    });
    const fimPintura = () => { if (editor && editor.pintando) { editor.pintando = false; if (editor.mudou) { editor.mudou = false;
      const antes = {}, depois = {};
      for (const [k, s] of Object.entries(editor.traco)) { const d = instantaneo(k); if (JSON.stringify(s) !== JSON.stringify(d)) { antes[k] = s; depois[k] = d; } }
      if (Object.keys(antes).length) { editor.hist.push({ antes, depois }); if (editor.hist.length > 60) editor.hist.shift(); editor.refaz = []; atualizarBarraEd(); }
      editor.traco = {}; o.mudou(); calcObjetivos(); desenharNomes(); ilus.agendar(); if (marcasG.isConnected) setTimeout(desenharClusters, 0); } } };
    const fimArte = () => ilus.aoSoltar(editor);
    svg.addEventListener('pointerup', () => { fimForma(true); fimPintura(); fimArte(); });
    svg.addEventListener('pointercancel', () => { fimForma(false); fimPintura(); fimArte(); });
    svg.addEventListener('pointerleave', () => { fimForma(false); fimPintura(); fimArte(); });

    // no editor: Espaço + arrastar move o mapa; Ctrl+Z / Ctrl+Y desfazem e refazem a arte
    const emCampo = (e) => /^(TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '') || (!!e.target && e.target.tagName === 'INPUT' && !/^(checkbox|radio|button)$/.test(e.target.type)); // caixinhas de marcar não bloqueiam os atalhos
    ouvirDoc('keydown', (e) => {
      if (!editor || !quadro.isConnected || emCampo(e) || (e.code === 'Space' && e.target.tagName === 'BUTTON')) return;
      if (e.code === 'Space') { editor.espaco = true; svg.classList.add('ed-espaco'); e.preventDefault(); return; }
      if ((e.ctrlKey || e.metaKey) && /^arte/.test(editor.ferr)) {
        const t = e.key.toLowerCase();
        if (t === 'z' && !e.shiftKey) { e.preventDefault(); ilus.desfazer(editor); }
        else if (t === 'y' || (t === 'z' && e.shiftKey)) { e.preventDefault(); ilus.refazerAcao(editor); }
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        const t = e.key.toLowerCase();
        let ok = true;
        if (t === 'n') editor.ferr = 'nav'; else if (t === 'r') editor.ferr = 'rev'; else if (t === 'e') editor.ferr = 'oc';
        else if (t === 'p') editor.forma = 'pincel'; else if (t === 'l') editor.forma = 'linha'; else if (t === 'q') editor.forma = 'retangulo'; else if (t === 'b') editor.forma = 'balde';
        else if (t === 'm') editor.mini = !editor.mini; else if (e.key === '[') editor.raio = Math.max(0, editor.raio - 1); else if (e.key === ']') editor.raio = Math.min(3, editor.raio + 1);
        else if (e.key === 'Escape') { editor.formaIni = null; limparPrevia(); ok = false; } else ok = false;
        if (ok) { editor.formaIni = null; limparPrevia(); svg.classList.toggle('ed-pintando', editor.ferr !== 'nav'); atualizarBarraEd(); }
      } else if (e.ctrlKey || e.metaKey) {
        const t = e.key.toLowerCase();
        if (t === 'z' && !e.shiftKey) { e.preventDefault(); desfazerEd(); }
        else if (t === 'y' || (t === 'z' && e.shiftKey)) { e.preventDefault(); refazerEd(); }
      }
    });
    ouvirDoc('keyup', (e) => { if (e.code === 'Space' && editor) { editor.espaco = false; svg.classList.remove('ed-espaco'); } });

    // ----- mover e zoom -----
    let arrasto = null;
    let largSvg = 0;
    let moveu = false;
    svg.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.button !== 1) return;
      if (e.button === 1) e.preventDefault();
      moveu = false;
      if (editor && editor.ferr !== 'nav' && e.button === 0 && !editor.espaco && hexSob(e)) return;
      fimZoom();
      arrasto = { x: e.clientX, y: e.clientY, vx: vb.x, vy: vb.y, ativo: false, id: e.pointerId };
    });
    // Arrastar o mapa: o desenho é rasterizado uma vez e deslizado pela placa de vídeo (transform).
    // O viewBox só é gravado ao soltar, então o arrasto não redesenha os ~1000 hexágonos a cada movimento.
    let moveQuadro = 0;
    // camada rápida: o desenho vira uma "foto" que a placa de vídeo move/escala; o fundo do quadro fica atrás
    let camada = null;
    const abreCamada = () => {
      if (camada) return;
      const q = svg.parentNode;
      const cs = getComputedStyle(svg);
      camada = { salvo: { fundo: svg.style.background, borda: svg.style.borderColor, ov: svg.style.overflow }, q: null };
      if (q && q.classList && q.classList.contains('mapa-quadro')) {
        camada.q = q;
        camada.qFundo = { c: q.style.backgroundColor, i: q.style.backgroundImage, s: q.style.backgroundSize, p: q.style.backgroundPosition, r: q.style.backgroundRepeat };
        q.style.backgroundColor = cs.backgroundColor;
        q.style.backgroundImage = cs.backgroundImage;
        q.style.backgroundSize = cs.backgroundSize;
        q.style.backgroundPosition = cs.backgroundPosition;
        q.style.backgroundRepeat = cs.backgroundRepeat;
        svg.style.background = 'transparent';
        svg.style.borderColor = 'transparent';
      }
      svg.style.overflow = 'visible';
      svg.style.willChange = 'transform';
      svg.classList.add('em-camada');
    };
    const fechaCamada = () => {
      if (!camada) return;
      svg.classList.remove('em-camada');
      svg.style.transform = '';
      svg.style.transformOrigin = '';
      ilus.camada('');
      svg.style.willChange = '';
      svg.style.overflow = camada.salvo.ov;
      svg.style.background = camada.salvo.fundo;
      svg.style.borderColor = camada.salvo.borda;
      if (camada.q) {
        const f = camada.qFundo, q = camada.q;
        q.style.backgroundColor = f.c; q.style.backgroundImage = f.i; q.style.backgroundSize = f.s; q.style.backgroundPosition = f.p; q.style.backgroundRepeat = f.r;
      }
      camada = null;
    };
    const iniciaArrasto = () => { abreCamada(); };
    const fimArrasto = () => {
      if (moveQuadro) { cancelAnimationFrame(moveQuadro); moveQuadro = 0; }
      if (!arrasto || !arrasto.ativo) return;
      const esc = vb.w / (largSvg || svg.clientWidth || 1);
      vb.x = arrasto.vx - (arrasto.dx || 0) * esc;
      vb.y = arrasto.vy - (arrasto.dy || 0) * esc;
      fechaCamada();
      if (quadroVB) { cancelAnimationFrame(quadroVB); quadroVB = 0; }
      aplicarJa();
    };
    svg.addEventListener('pointermove', (e) => {
      if (!arrasto) return;
      if (!arrasto.ativo) {
        if (Math.hypot(e.clientX - arrasto.x, e.clientY - arrasto.y) < 4) return;
        arrasto.ativo = true;
        largSvg = svg.clientWidth;
        svg.setPointerCapture(arrasto.id);
        svg.classList.add('arrastando');
        iniciaArrasto();
      }
      arrasto.dx = e.clientX - arrasto.x;
      arrasto.dy = e.clientY - arrasto.y;
      if (!moveQuadro) {
        moveQuadro = requestAnimationFrame(() => {
          moveQuadro = 0;
          if (arrasto && arrasto.ativo) { const tf = `translate3d(${arrasto.dx}px, ${arrasto.dy}px, 0)`; svg.style.transform = tf; ilus.camada(tf); }
        });
      }
    });
    const solta = () => {
      fimArrasto();
      moveu = !!(arrasto && arrasto.ativo);
      arrasto = null;
      svg.classList.remove('arrastando');
    };
    svg.addEventListener('pointerup', solta);
    svg.addEventListener('pointercancel', solta);
    const zoom = (f, cx, cy) => {
      fimZoom();
      const nw = Math.max(300, Math.min(largura * 1.2, vb.w * f));
      const k = nw / vb.w;
      vb.x = cx - (cx - vb.x) * k;
      vb.y = cy - (cy - vb.y) * k;
      vb.w = nw;
      vb.h *= k;
      aplicar();
    };
    // zoom pela roda: a imagem é escalada pela placa de vídeo e o mapa só é recalculado quando a roda para
    let zm = null;
    let zmTimer = 0;
    function fimZoom() {
      clearTimeout(zmTimer);
      if (!zm) return;
      const z = zm;
      zm = null;
      fechaCamada();
      if (quadroVB) { cancelAnimationFrame(quadroVB); quadroVB = 0; }
      vb.x = z.cx - (z.cx - z.vb0.x) * z.k;
      vb.y = z.cy - (z.cy - z.vb0.y) * z.k;
      vb.w = z.vb0.w * z.k;
      vb.h = z.vb0.h * z.k;
      aplicarJa();
    }
    svg.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        if (arrasto && arrasto.ativo) return;
        const r = svg.getBoundingClientRect();
        const px = e.clientX - r.left, py = e.clientY - r.top;
        if (zm && Math.hypot(px - zm.px, py - zm.py) > 8) fimZoom(); // o mouse andou: fecha o zoom anterior e começa outro
        if (!zm) {
          abreCamada();
          // ponto do desenho sob o mouse (pela matriz real do SVG, que considera as faixas laterais quando a proporção é diferente)
          let cx = vb.x + (px / r.width) * vb.w, cy = vb.y + (py / r.height) * vb.h;
          try { const m = svg.getScreenCTM(); if (m) { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const u = pt.matrixTransform(m.inverse()); cx = u.x; cy = u.y; } } catch (err) { /* usa a conta simples */ }
          zm = { vb0: { x: vb.x, y: vb.y, w: vb.w, h: vb.h }, k: 1, px, py, cx, cy };
        }
        const nw = Math.max(300, Math.min(largura * 1.2, zm.vb0.w * zm.k * (e.deltaY > 0 ? 1.15 : 1 / 1.15)));
        zm.k = nw / zm.vb0.w;
        svg.style.transformOrigin = `${zm.px}px ${zm.py}px`;
        svg.style.transform = `scale(${1 / zm.k})`;
        ilus.camada(`scale(${1 / zm.k})`, `${zm.px}px ${zm.py}px`);
        clearTimeout(zmTimer);
        zmTimer = setTimeout(fimZoom, 140);
      },
      { passive: false }
    );
    const irAoGrupo = () => {
      fimZoom();
      if (!mp.grupo) return RPG.toast('O grupo ainda não está no mapa. Botão direito > Colocar o grupo aqui.');
      const [c, r] = mp.grupo.split(',').map(Number);
      const { x, y } = centro(c, r);
      vb.x = x - vb.w / 2;
      vb.y = y - vb.h / 2;
      aplicar();
    };
    // legenda: zonas (bairros) que aparecem no mapa
    const legenda = () => {
      const sv = RPG.wiki.achaSecao('viagens');
      const ehBairro = (e) => RPG.wiki.ehZona(e);
      const vistos = new Map();
      for (const id of Object.values(locais)) {
        const ent = RPG.wiki.achaEntrada(id);
        if (!ent) continue;
        const z = ehBairro(ent) ? ent : ent.bairroRef ? RPG.wiki.achaEntrada(ent.bairroRef) : null;
        const cor = z && (z.corBorda || ent.corBorda);
        if (z && cor) vistos.set(z.id, { nome: z.nome, cor });
      }
      return vistos.size ? h('div', { class: 'mapa-legenda' }, [...vistos.values()].map((z) => h('span', { class: 'leg-item' }, h('i', { class: 'leg-cor', style: `background:${z.cor}` }), z.nome))) : null;
    };
    const botao = (t, f) => h('button', { type: 'button', class: 'btn pequeno', 'aria-label': f > 1 ? 'Afastar' : 'Aproximar', onClick: () => zoom(f, vb.x + vb.w / 2, vb.y + vb.h / 2) }, t);

    // ----- camadas por cima do mapa: bordas queimadas, rosa dos ventos, noite e clima -----
    const rosa = h('div', { class: 'mapa-rosa', 'aria-hidden': 'true' });
    rosa.innerHTML = `<svg viewBox="-60 -60 120 120" width="110" height="110"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><circle r="34"/><circle r="28" stroke-width=".8"/><path d="M0 -54 L7 -7 L54 0 L7 7 L0 54 L-7 7 L-54 0 L-7 -7 Z" fill="currentColor" fill-opacity=".18"/><path d="M0 -34 L4 -4 L34 0 L4 4 L0 34 L-4 4 L-34 0 L-4 -4 Z" stroke-width="1"/></g><text x="0" y="-57" text-anchor="middle" font-size="15" font-family="serif" font-weight="700" fill="currentColor">N</text></svg>`;
    const vinheta = h('div', { class: 'mapa-vinheta', 'aria-hidden': 'true' });
    const noite = h('div', { class: 'mapa-noite', 'aria-hidden': 'true' });
    const clima = h('div', { class: 'mapa-clima', 'aria-hidden': 'true' });
    const moldura = h('div', { class: 'mapa-moldura', 'aria-hidden': 'true' });
    // nuvens (sombras que deslizam) e rajadas de vento: camadas leves por cima do mapa, movidas pela placa de vídeo
    const nuvens = h('div', { class: 'mapa-nuvens', 'aria-hidden': 'true' }, [0, 1, 2, 3].map((i) => h('i', { class: 'nuv-' + i })));
    const vento = h('div', { class: 'mapa-vento', 'aria-hidden': 'true' }, [0, 1, 2, 3, 4, 5, 6].map((i) => h('i', { class: 'raj-' + i })));
    const quadro = h('div', { class: 'mapa-quadro' }, svg, nuvens, vento, vinheta, rosa, noite, clima, moldura);
    // 1.117 — a janela de informações do hexágono fica sobre o mapa (na coluna do lado ela ia parar fora da tela quando a prévia da viagem crescia)
    const faxina = setInterval(() => {
      if (quadro.isConnected) return;
      clearInterval(faxina);
      ouvintesDoc.splice(0).forEach(([t, f, c]) => document.removeEventListener(t, f, c));
    }, 1000);
    quadro.style.setProperty('--papel', papel());
    let btNomes = null;
    const aplicarVis = () => {
      vis.perg = vis.est === 'perg' ? 1 : 0;
      ['perg', 'ico', 'dn', 'grp', 'rel', 'nev', 'rot', 'pin', 'viva', 'nuv'].forEach((k) => quadro.classList.toggle('mp-' + k, !!vis[k]));
      ['pixel', 'nanquim', 'neon', 'ilus'].forEach((k) => quadro.classList.toggle('est-' + k, vis.est === k));
      if (!['todos', 'hover', 'off'].includes(vis.nom)) vis.nom = 'todos';
      quadro.classList.toggle('mp-nom-hover', vis.nom === 'hover');
      quadro.classList.toggle('mp-nom-off', vis.nom === 'off');
      if (btNomes) btNomes.textContent = '🏷 Nomes: ' + { todos: 'todos', hover: 'só ao passar o mouse', off: 'ocultos' }[vis.nom];
      desenharNevoa();
      desenharNomes();
      ilus.desenhar();
    };
    const atualizarTempo = () => {
      const nome = RPG.relogio.periodo(camp.relogio.min).nome;
      quadro.dataset.periodo = { Amanhecer: 'amanhecer', Entardecer: 'entardecer', Noite: 'noite' }[nome] || 'dia';
    };
    RPG.mapaHora = () => quadro.isConnected && (atualizarTempo(), X && X.atualizar());
    const aplicarClima = () => { quadro.dataset.clima = mp.clima || ''; if (RPG.mapaChuva) RPG.mapaChuva.aplicar(quadro); };
    aplicarVis();
    btNomes = h('button', { type: 'button', class: 'btn pequeno', title: 'Nomes dos locais no mapa: todos / só ao passar o mouse / ocultos', onClick: () => ((vis.nom = { todos: 'hover', hover: 'off', off: 'todos' }[vis.nom] || 'todos'), salvarVis(vis), aplicarVis()) });
    aplicarVis();
    atualizarTempo();
    aplicarClima();

    const caixa = (k, rot, dica) =>
      h('label', { class: 'mapa-ap-linha', title: dica }, h('input', { type: 'checkbox', checked: !!vis[k], onChange: (e) => ((vis[k] = e.target.checked ? 1 : 0), salvarVis(vis), aplicarVis()) }), h('span', {}, rot));
    let painelAp = null;
    const fecharAp = () => {
      if (painelAp) painelAp.remove();
      painelAp = null;
    };
    const abrirAp = (ev) => {
      if (painelAp) {
        const era = painelAp.classList.contains('mapa-ap-ap');
        fecharAp();
        if (era) return;
      }
      painelAp = h('div', { class: 'mapa-ap mapa-ap-ap', role: 'dialog', 'aria-label': 'Aparência do mapa' },
        h('div', { class: 'mapa-ap-tit' }, '🎨 Aparência do mapa'),
        caixa('perg', 'Pergaminho, bordas queimadas e rosa dos ventos', 'Fundo de papel antigo, névoa suave e terra desconhecida desenhada a lápis'),
        h('label', { class: 'mapa-ap-linha', title: 'Muda o desenho do mapa inteiro' }, h('span', {}, 'Estilo do mapa'),
          h('select', { class: 'sel', 'aria-label': 'Estilo do mapa', onChange: (e) => { const antes = vis.est; vis.est = e.target.value; salvarVis(vis); aplicarVis(); if (antes === 'ilus' || vis.est === 'ilus') redesenharTudo(); } },
            ...RPG.mapaArte.ESTILOS.map(([v, t]) => h('option', { value: v, selected: vis.est === v }, t)))),
        vis.est === 'ilus' ? h('button', { type: 'button', class: 'btn pequeno', title: 'Seus PNGs (árvores, montanhas, vilas) e o espalhamento automático', onClick: () => RPG.mapaIlus.abrirBiblioteca() }, '🖼 Biblioteca de artes (PNG)…') : null,
        caixa('ico', 'Ícones nos terrenos', 'Árvores, montanhas, ondas… em cada hexágono explorado'),
        caixa('rel', 'Relevo e ilustrações', 'Montanhas com sombra, florestas, ondas e dunas desenhadas (em vez de só traços)'),
        caixa('nev', 'Névoa de guerra em camadas', 'Onde o grupo já esteve fica nítido; o que só foi visto de longe fica esmaecido; o resto, coberto'),
        caixa('rot', 'Rótulos só com zoom', 'Os nomes dos locais somem quando você afasta o mapa (o do grupo e os objetivos ficam)'),
        caixa('pin', 'Ícones por tipo de local e agrupamento', 'Vila, bairro, ponto e interno ganham ícones; com o mapa afastado, locais e marcadores próximos se juntam num número'),
        caixa('dn', 'Dia e noite', 'O mapa escurece e esfria conforme o relógio'),
        caixa('grp', 'Retrato do grupo e trilha do caminho', 'O líder aparece no mapa e o caminho deixa pegadas de bota'),
        h('label', { class: 'mapa-ap-linha', title: 'Como o líder aparece no hexágono do grupo' }, h('span', {}, 'Personagem no mapa'),
          h('select', { class: 'sel', 'aria-label': 'Personagem no mapa', onChange: (e) => { vis.pers = e.target.value; salvarVis(vis); redesenharTudo(); desenharTrilha(); } },
            h('option', { value: 'mini', selected: vis.pers !== 'holo' }, 'Token'), h('option', { value: 'holo', selected: vis.pers === 'holo' }, 'Holograma'))),
        h('button', { type: 'button', class: 'btn pequeno', title: 'Zoom e posição da imagem dentro do token', onClick: ajustarToken }, '🖼 Ajustar imagem do token…'),
        h('div', { class: 'mapa-ap-btns' },
          h('button', { type: 'button', class: 'btn pequeno', onClick: () => ((vis.perg = vis.ico = vis.dn = vis.grp = vis.rel = vis.nev = vis.rot = vis.pin = 0), (vis.est = 'classico'), salvarVis(vis), aplicarVis(), fecharAp()) }, '↩ Voltar ao clássico'),
          h('button', { type: 'button', class: 'btn pequeno', onClick: () => (Object.assign(vis, VIS_PADRAO, { est: estiloPadrao() }), salvarVis(vis), aplicarVis(), fecharAp()) }, '✨ Tudo ligado')));
      quadro.append(painelAp);
    };
    ouvirDoc('pointerdown', function fora(e) {
      if (!quadro.isConnected) return document.removeEventListener('pointerdown', fora, true);
      if (painelAp && !painelAp.contains(e.target) && !(e.target.closest && e.target.closest('.mapa-ap-bt'))) fecharAp();
    }, true);
    const horaPainel = h('span', { class: 'tempo-hora' });
    const painelTempo = h('div', { class: 'mapa-tempo', role: 'group', 'aria-label': 'Hora e clima' }, horaPainel);
    const selClima = h('select', { class: 'mapa-clima-sel', 'aria-label': 'Clima do mapa', title: 'Clima sobre o mapa', onChange: (e) => ((mp.clima = e.target.value), o.mudou(), aplicarClima()) },
      ...CLIMAS.map(([v, t]) => h('option', { value: v, selected: (mp.clima || '') === v }, t)));

    painelTempo.prepend(selClima); // o seletor de clima mora agora dentro do mapa
    quadro.append(painelTempo);
    // barra de escala: quantos hexágonos cabem e quanto tempo levam a pé (planície, no ritmo e transporte atuais, sem estrada)
    escalaEl = h('div', { class: 'mapa-escala', 'aria-hidden': 'true' }, h('span', { class: 'esc-txt' }), h('i', { class: 'esc-barra' }));
    quadro.append(escalaEl);
    function atualizarEscala() {
      if (!escalaEl || !quadro.isConnected) return;
      const rect = svg.getBoundingClientRect();
      if (!rect.width || !vb.w) return;
      const px = rect.width / vb.w; // pixels da tela por unidade do mapa
      const alvo = 110 / (px * W); // hexágonos que cabem em ~110 px
      const N = [1, 2, 3, 5, 10, 20, 50].reduce((a, n) => (Math.abs(n - alvo) < Math.abs(a - alvo) ? n : a), 1);
      const min = RPG.viagem.custoMin(mp, '-', mp.grupo || '0,0', terrenoDe('planicie').horas) * N;
      escalaEl.querySelector('.esc-txt').textContent = `${N} hex ≈ ${RPG.relogio.duracao(min)}`;
      escalaEl.querySelector('.esc-barra').style.width = Math.round(N * W * px) + 'px';
      escalaEl.title = `${N} hexágono(s) em linha reta, em terreno de planície, sem estrada, no ritmo ${RPG.viagem.RITMOS[RPG.viagem.cfg(mp).ritmo].nome}. Montanha, pântano e outros terrenos levam mais.`;
    }
    requestAnimationFrame(atualizarEscala);
    addEventListener('resize', () => { if (quadro.isConnected) atualizarEscala(); });
    function atualizarPainelTempo() {
      const rel = camp.relogio, pe = RPG.relogio.periodo(rel.min);
      horaPainel.textContent = `${pe.icone || '🕐'} ${pe.nome} · Dia ${rel.dia} · ${String(Math.floor(rel.min / 60)).padStart(2, '0')}:${String(rel.min % 60).padStart(2, '0')}`;
    }
    atualizarPainelTempo();
    // ----- 🧭 Viagem: mantimentos, encontros e travessias -----
    let hudOk = false;
    const chipProv = h('span', { class: 'mapa-prov', title: 'Mantimentos do grupo (🧭 Viagem para mudar)' });
    function atualizarProv() {
      const v = RPG.viagem.cfg(mp);
      chipProv.textContent = `🍖 ${v.comida}   💧 ${v.agua}`;
      chipProv.title = RPG.viagem.RITMOS[v.ritmo].dica;
      chipProv.textContent += v.ritmo === 'forcado' ? `   🥵 ${v.fadiga}` : '';
      chipProv.classList.toggle('baixo', v.consumo > 0 && (v.comida <= v.consumo || v.agua <= v.consumo));
      if (hudOk) atualizarHud();
    }
    RPG.mapaProv = () => quadro.isConnected && atualizarProv();
    atualizarProv();
    const abrirVj = () => {
      if (painelAp) {
        const era = painelAp.classList.contains('mapa-vj');
        fecharAp();
        if (era) return;
      }
      const v = RPG.viagem.cfg(mp);
      const salva = () => (o.mudou(), atualizarProv());
      const num = (rot, obj, k, min, max, dica) =>
        h('label', { class: 'vj-linha', title: dica || '' }, h('span', {}, rot), h('input', { type: 'number', min, max, value: obj[k], onInput: (e) => { obj[k] = Math.max(min, Math.min(max, parseInt(e.target.value, 10) || 0)); salva(); } }));
      painelAp = h('div', { class: 'mapa-ap mapa-vj', role: 'dialog', 'aria-label': 'Viagem' },
        h('div', { class: 'mapa-ap-tit' }, '🧭 Viagem'),
        h('div', { class: 'vj-sec' }, 'Mantimentos'),
        num('🍖 Comida', v, 'comida', 0, 999),
        num('💧 Água', v, 'agua', 0, 999),
        num('Gasto por dia (0 = desligado)', v, 'consumo', 0, 10, 'Cada comida e água gasta por dia que passa no relógio, com o grupo no mapa'),
        h('label', { class: 'vj-linha' }, h('span', {}, 'Se faltar'), h('select', { class: 'sel', onChange: (e) => ((v.penalidade = e.target.value), salva()) }, h('option', { value: 'aviso', selected: v.penalidade === 'aviso' }, 'Só avisar'), h('option', { value: 'vida', selected: v.penalidade === 'vida' }, '−1 Vida por dia (cada um)'))),
        h('div', { class: 'vj-sec' }, 'Riscos (%)'),
        num('Travessia de rio sem ponte', v, 'rio', 0, 100, 'Chance de a correnteza atrasar 1h e levar 1 de comida'),
        num('Encontro ao acampar', v, 'acampar', 0, 100),
        h('div', { class: 'vj-sec' }, 'Perdido e navegação'),
        h('label', { class: 'vj-linha', title: 'Cada item do Inventário do grupo cujo nome contém uma destas palavras reduz 15% o risco de se perder (máx. 30%)' }, h('span', {}, 'Itens de navegação'), h('input', { type: 'text', value: v.navItens, onInput: (e) => { v.navItens = e.target.value.slice(0, 200); o.mudou(); } })),
        ...Object.entries(terrenos()).map(([id, t]) => h('label', { class: 'vj-linha', title: 'Chance base de se perder ao entrar neste terreno' }, h('span', {}, 'Perder-se: ' + t.nome), h('input', { type: 'number', min: 0, max: 100, value: v.perder[id] != null ? v.perder[id] : (RPG.viagem.PERDER_PADRAO[id] || 0), onInput: (e) => { v.perder[id] = Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0)); o.mudou(); } }))),
        h('p', { class: 'dica' }, 'O risco sobe com neblina/tempestade e com o ritmo forçado, e cai com o cauteloso e com itens de navegação. Estradas eliminam o risco.'),
        h('div', { class: 'vj-sec' }, 'Perigos de terreno'),
        h('label', { class: 'vj-linha' }, h('span', {}, 'Ligados'), h('input', { type: 'checkbox', checked: v.perigosT, onChange: (e) => ((v.perigosT = e.target.checked), o.mudou()) })),
        ...Object.entries(terrenos()).filter(([id]) => RPG.mundo.HAZ[id]).map(([id, t]) => h('label', { class: 'vj-linha', title: RPG.mundo.HAZ[id].nome + ': ' + RPG.mundo.HAZ[id].texto }, h('span', {}, t.nome + ' — ' + RPG.mundo.HAZ[id].nome), h('input', { type: 'number', min: 0, max: 100, value: v.hazard[id] != null ? v.hazard[id] : RPG.mundo.HAZ[id].chance, onInput: (e) => { v.hazard[id] = Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0)); o.mudou(); } }))),
        h('p', { class: 'dica' }, 'Ao entrar no hexágono (sem estrada), um d100 decide se o perigo acontece. Sobe com o perigo da região e cai com o ritmo cauteloso.'),
        h('div', { class: 'vj-sec' }, 'Eventos de mundo'),
        h('label', { class: 'vj-linha' }, h('span', {}, 'Ligados'), h('input', { type: 'checkbox', checked: mp.mundo.ligado, onChange: (e) => ((mp.mundo.ligado = e.target.checked), o.mudou()) })),
        num('Chance por dia que passa (%)', mp.mundo, 'chance', 0, 100, 'A cada dia que passa no relógio pode começar um evento (festival, praga, tempestade, guerra…)'),
        h('button', { type: 'button', class: 'btn pequeno', onClick: () => { RPG.mundo.sortearAgora(camp); o.mudou(); atualizarMundo(); atualizarProv(); } }, '🎲 Sortear um evento agora'),
        h('div', { class: 'vj-sec' }, 'Encontro ao chegar em cada terreno (%)'),
        ...Object.entries(terrenos()).map(([id, t]) => h('label', { class: 'vj-linha' }, h('span', {}, t.nome), h('input', { type: 'number', min: 0, max: 100, value: RPG.viagem.chanceEnc(mp, id), onInput: (e) => { v.enc[id] = Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0)); o.mudou(); } }))),
        h('p', { class: 'dica' }, 'Só sorteia criaturas da Wiki que tenham "Aparece em" marcado para o terreno (Wikis › Perigos › criatura › 🧭 Encontros no Mapa). Estradas (botão direito num hexágono) cortam o tempo pela metade. O Perigo da região (botão direito › ☠ Perigo) multiplica essas chances.'));
      painelAp.classList.add('mapa-vj');
      quadro.append(painelAp);
    };
    const selRitmo = h('select', { class: 'sel mapa-ritmo', 'aria-label': 'Ritmo de viagem', title: 'Ritmo de viagem', onChange: (e) => { RPG.viagem.cfg(mp).ritmo = e.target.value; o.mudou(); atualizarProv(); } },
      ...Object.entries(RPG.viagem.RITMOS).map(([id, r]) => h('option', { value: id, title: r.dica, selected: RPG.viagem.cfg(mp).ritmo === id }, r.nome)));
    // ----- 🏴 Facções -----
    const abrirFc = () => {
      if (painelAp) {
        const era = painelAp.classList.contains('mapa-fc');
        fecharAp();
        if (era) return;
      }
      const lista = h('div', {});
      const mudou = () => (o.mudou(), redesenharTodos(Object.keys(mp.territorio)));
      const desenhar = () => {
        lista.replaceChildren(
          ...mp.faccoes.map((f) =>
            h('div', { class: 'fc-linha' },
              h('input', { type: 'color', value: f.cor, 'aria-label': 'Cor', onInput: (e) => ((f.cor = e.target.value), mudou()) }),
              h('input', { type: 'text', value: f.nome, maxlength: 40, 'aria-label': 'Nome', onInput: (e) => ((f.nome = e.target.value), o.mudou()) }),
              h('select', { class: 'sel', 'aria-label': 'Relação', onChange: (e) => ((f.rel = parseInt(e.target.value, 10)), mudou()) }, ...[-2, -1, 0, 1, 2].map((n) => h('option', { value: String(n), selected: f.rel === n }, RPG.mundo.REL_NOME[n]))),
              h('button', { type: 'button', class: 'btn pequeno', title: 'Excluir facção', onClick: async () => { if (!(await RPG.confirmar(`Excluir a facção "${f.nome}" e o território dela?`, 'Excluir'))) return; const ks = Object.keys(mp.territorio).filter((k) => mp.territorio[k] === f.id); ks.forEach((k) => delete mp.territorio[k]); mp.faccoes.splice(mp.faccoes.indexOf(f), 1); o.mudou(); redesenharTodos(ks); desenhar(); } }, '🗑'))),
          mp.faccoes.length ? null : h('p', { class: 'dica' }, 'Nenhuma facção ainda.'));
      };
      desenhar();
      painelAp = h('div', { class: 'mapa-ap mapa-vj mapa-fc', role: 'dialog', 'aria-label': 'Facções' },
        h('div', { class: 'mapa-ap-tit' }, '🏴 Facções e território'),
        lista,
        h('button', { type: 'button', class: 'btn pequeno', onClick: () => { if (mp.faccoes.length >= 12) return RPG.toast('Máximo de 12 facções.'); mp.faccoes.push({ id: RPG.uid(), nome: 'Nova facção', cor: RPG.mundo.CORES[mp.faccoes.length % RPG.mundo.CORES.length], rel: 0 }); o.mudou(); desenhar(); } }, '＋ Nova facção'),
        h('p', { class: 'dica' }, 'Depois, botão direito num hexágono › 🏴 Território. Relação: Inimiga (encontros ×1,6, preços ×1,5, patrulhas) · Hostil (×1,3 · ×1,25) · Neutra · Amiga (×0,7 · ×0,9) · Aliada (×0,4 · ×0,8, ajuda com mantimentos). Eventos de mundo como guerra e trégua mudam a relação.'));
      quadro.append(painelAp);
    };
    // ----- 🎯 Missões no mapa -----
    const abrirMs = () => {
      if (painelAp) {
        const era = painelAp.classList.contains('mapa-ms');
        fecharAp();
        if (era) return;
      }
      calcObjetivos();
      const ms = ativasMissoes();
      const linhas = ms.map((m) => {
        const k = RPG.mundo.alvoDe(camp, m);
        const rest = RPG.mundo.restante(camp, m);
        const rota = k && mp.grupo ? melhorRota(mp.grupo, k) : null;
        const aviso = rota && rest != null && rota.min > rest ? '⚠️ não dá tempo!' : '';
        return h('div', { class: 'ms-linha' },
          h('strong', {}, m.titulo),
          h('div', { class: 'dica' }, k ? `🎯 Objetivo marcado no mapa${rota ? ` · rota: ${RPG.relogio.duracao(rota.min)}` : ''}` : '🎯 Sem objetivo no mapa (botão direito num hexágono › 🎯 Objetivo de missão)'),
          rest != null ? h('div', { class: 'dica' + (rest <= 360 ? ' ms-urg' : '') }, `⏳ ${RPG.mundo.textoPrazo(rest)}${aviso ? ' · ' + aviso : ''}`) : null,
          h('div', { class: 'ms-acoes' },
            k ? h('button', { type: 'button', class: 'btn pequeno', onClick: () => { const [c, r] = k.split(',').map(Number); const p = centro(c, r); vb.x = p.x - vb.w / 2; vb.y = p.y - vb.h / 2; aplicar(); } }, '🎯 Ver no mapa') : null,
            k && mp.grupo ? h('button', { type: 'button', class: 'btn pequeno', onClick: () => { regua.a = mp.grupo; regua.b = k; desenharRegua(); } }, '🧭 Traçar rota') : null,
            m.alvo ? h('button', { type: 'button', class: 'btn pequeno', onClick: () => { const ant = m.alvo; m.alvo = ''; o.mudou(); calcObjetivos(); redesenharTodos([ant]); fecharAp(); abrirMs(); } }, 'Limpar objetivo') : null));
      });
      painelAp = h('div', { class: 'mapa-ap mapa-vj mapa-ms', role: 'dialog', 'aria-label': 'Missões no mapa' },
        h('div', { class: 'mapa-ap-tit' }, '🎯 Missões no mapa'),
        ...(linhas.length ? linhas : [h('p', { class: 'dica' }, 'Nenhuma missão ativa. Aceite missões nos locais ou no Diário.')]),
        h('p', { class: 'dica' }, 'Prazos se definem no Diário (⏳ Prazo). O jogo avisa quando faltar 1 dia, 6h e quando esgotar.'));
      quadro.append(painelAp);
    };
    // ----- 🌍 eventos de mundo (chip) -----
    const chipMundo = h('span', { class: 'mapa-prov mapa-mundo', title: 'Eventos de mundo ativos' });
    function atualizarMundo() {
      const ev = mp.mundo.ativos;
      chipMundo.hidden = !ev.length;
      chipMundo.textContent = ev.map((a) => { const e = RPG.mundo.textoEv(a.tipo); const dias = Math.max(0, a.ate - camp.relogio.dia); return `🌍 ${e[0]} (${dias}d)`; }).join(' · ');
      chipMundo.title = ev.map((a) => RPG.mundo.textoEv(a.tipo).join(': ')).join('\n');
    }
    RPG.mapaMundo = () => {
      if (!quadro.isConnected) return;
      aplicarClima();
      X && X.atualizar();
      selClima.value = mp.clima || '';
      atualizarProv();
      atualizarMundo();
      calcObjetivos();
    };
    atualizarMundo();
    const btnPlano = h('button', { type: 'button', class: 'btn pequeno', title: 'Planejar uma rota: clique nos hexágonos de destino, na ordem, e depois mande o grupo seguir', onClick: () => { if (!mp.grupo) return RPG.toast('Coloque o grupo no mapa primeiro.'); plano.ativo = !plano.ativo; if (plano.ativo) { regua.ativa = false; limparRegua(); } desenharPlano(); } }, '🧭 Planejar rota');
    const btnSeguir = h('button', { type: 'button', class: 'btn pequeno primario', hidden: true, onClick: seguirRota }, '▶ Seguir rota');
    const btnParar = h('button', { type: 'button', class: 'btn pequeno', hidden: true, onClick: () => (plano.seguindo = false) }, '⏸ Parar');
    const btnDesf = h('button', { type: 'button', class: 'btn pequeno', hidden: true, title: 'Remove a última parada', onClick: () => { plano.pontos.pop(); recalcPlano(); desenharPlano(); } }, '↶');
    const btnLimparRota = h('button', { type: 'button', class: 'btn pequeno', hidden: true, onClick: limparPlano }, '✖ Limpar rota');
    const btnRegua = h('button', { type: 'button', class: 'btn pequeno', title: 'Medir distância e tempo entre dois hexágonos', onClick: () => { regua.ativa = !regua.ativa; if (regua.ativa) plano.ativo = false, desenharPlano(); btnRegua.classList.toggle('ativo', regua.ativa); limparRegua(); } }, '📏 Régua');
    const pintarPainel = (cls, titulo, ...filhos) => {
      if (painelAp) {
        const era = painelAp.classList.contains(cls);
        fecharAp();
        if (era) return;
      }
      painelAp = h('div', { class: 'mapa-ap mapa-vj ' + cls, role: 'dialog', 'aria-label': titulo }, h('div', { class: 'mapa-ap-tit' }, titulo), ...filhos);
      quadro.append(painelAp);
    };
    X = RPG.mapaExtra.montar({ camp, mp, locais, quadro, svg, vb, aplicar, o, el, centro, largura, altura, vis, salvarVis, painel: pintarPainel, aplicarVis, recarregar: () => render(container, camp, o), cols: COLS, linhas: LINHAS, vizinhos, redesenharTodos });
    // ----- menus (Viagem / Registros / Mapa) -----
    const semGrupo = () => RPG.toast('O grupo ainda não está no mapa.');
    const menuSusp = (rot, itens, tit) => {
      const pop = h('div', { class: 'mapa-menu-pop', hidden: true });
      const bt = h('button', { type: 'button', class: 'btn pequeno mapa-ap-bt mapa-menu-bt', title: tit || '', 'aria-haspopup': 'true' }, rot + ' ▾');
      const wrap = h('div', { class: 'mapa-menu' }, bt, pop);
      const fechar = () => { pop.hidden = true; bt.classList.remove('ativo'); };
      bt.addEventListener('click', () => {
        const ia = pop.hidden;
        document.querySelectorAll('.mapa-menu-pop').forEach((p) => (p.hidden = true));
        document.querySelectorAll('.mapa-menu-bt').forEach((b) => b.classList.remove('ativo'));
        if (!ia) return;
        pop.replaceChildren(...itens().map((i) => (i === '-' ? h('div', { class: 'mapa-menu-sep' }) : i.no ? i.no : h('button', { type: 'button', class: 'mapa-menu-it mapa-ap-bt', title: i.tit || '', onClick: () => { fechar(); i.f(); } }, i.t))));
        pop.hidden = false;
        bt.classList.add('ativo');
      });
      ouvirDoc('click', function f(e) {
        if (!quadro.isConnected) return document.removeEventListener('click', f);
        if (!wrap.contains(e.target)) fechar();
      });
      return wrap;
    };
    const nomesRot = () => ({ todos: 'todos', hover: 'só ao passar o mouse', off: 'ocultos' }[vis.nom]);
    const menuViagem = menuSusp('🧭 Viagem', () => [
      { t: '⛺ Montar acampamento', tit: 'Precisa do Kit de acampamento', f: () => RPG.acampamento.montar() },
      { t: '😴 Descansar…', tit: 'Escolher por quantas horas descansar', f: () => (mp.grupo ? acampar(mp.grupo) : semGrupo()) },
      { t: '🔍 Explorar aqui (1h)', tit: 'Procura locais escondidos no hexágono', f: () => (mp.grupo ? explorar(mp.grupo) : semGrupo()) },
      { t: '🗺️ Explorar região (2h)', tit: 'Pode achar água, comida, ruínas… ou perigo', f: () => (mp.grupo ? explorarRegiao(mp.grupo) : semGrupo()) },
      '-',
      { t: '🧭 Planejar rota', tit: 'Clique nos destinos, na ordem, e depois mande o grupo seguir', f: () => btnPlano.click() },
      { t: '📏 Régua', tit: 'Medir distância e tempo entre dois hexágonos', f: () => btnRegua.click() },
      '-',
      { t: '⚙ Configurar viagem…', tit: 'Mantimentos, consumo, encontros, perigos', f: abrirVj },
    ], 'Descanso, exploração e planejamento');
    const menuRegistros = menuSusp('📖 Registros', () => [
      { t: '📖 Histórico de viagem', f: X.abrirDiario },
      { t: '🎯 Missões', f: abrirMs },
      { t: '🏴 Facções e território', f: abrirFc },
    ], 'Histórico, missões e facções');
    const menuMapa = menuSusp('🎨 Mapa', () => [
      { t: '🎨 Aparência…', f: () => abrirAp() },
      { t: '🖼 Biblioteca de artes (PNG)…', tit: 'Suas árvores, montanhas e vilas para o estilo Ilustrado', f: () => RPG.mapaIlus.abrirBiblioteca() },
      { t: '🌿 Ambiente (estação, efeitos, sons)…', f: X.abrirAmbiente },
      { t: '🖼️ Fundo (imagem)…', f: X.abrirFundo },
      { t: '🏷 Nomes dos locais: ' + nomesRot(), f: () => btNomes.click() },
      '-',
      ...X.botoes.slice(1, 4).map((no) => ({ no })),
      '-',
      { t: '📸 Exportar imagem', f: X.exportar },
    ], 'Aparência, fundo, ambiente e exportação');

    // ----- painel do grupo (mantimentos, estados e prévia da viagem) -----
    const hudEl = h('section', { class: 'mapa-hud', 'aria-label': 'Estado do grupo' });
    let previaAtual = null; // { titulo, dados } da rota planejada ou da régua
    const hudAbertos = (RPG.mapaHudAbertos = RPG.mapaHudAbertos || new Set()); // personagens com os medidores abertos no painel do grupo (IA2 1.159); sobrevive a trocar de tela
    const barraHud = (v, max, cor) => h('span', { class: 'hud-barra' }, h('i', { style: `width:${Math.max(0, Math.min(100, (v / max) * 100))}%;background:${cor}` }));
    // 1.115 — barra que alterna (só com CSS) entre o valor de agora e o valor depois da viagem
    const duplo = (tag, a, b) => h(tag, { class: 'hud-duplo' }, h('span', { class: 'hud-alt-a' }, a), h('span', { class: 'hud-alt-b' }, b));
    const barraAlt = (a, b, max, ca, cb) => h('span', { class: 'hud-barra' }, h('i', { class: 'hud-alt', style: `--wa:${Math.max(0, Math.min(100, (a / max) * 100))}%;--wb:${Math.max(0, Math.min(100, (b / max) * 100))}%;--ca:${ca};--cb:${cb}` }));
    function atualizarHud() {
      atualizarEscala(); // o ritmo e o transporte mudam o tempo por hexágono
      if (!hudEl.isConnected && !hudEl.dataset.pronto) hudEl.dataset.pronto = '1';
      const V = RPG.viagem;
      const v = V.cfg(mp);
      const cons = v.consumo * (v.ritmo === 'forcado' ? 2 : 1);
      const pv = previaAtual && previaAtual.dados;
      const sup = (ic, nome, n, fim) => {
        const baixo = cons > 0 && n <= cons * 2;
        if (pv && pv.dias > 0 && fim != null && fim !== n) {
          const f2 = Math.max(0, fim), baixo2 = cons > 0 && f2 <= cons * 2;
          return h('div', { class: 'hud-sup com-previa' + (baixo2 ? ' baixo' : '') },
            h('span', { class: 'hud-rot' }, ic + ' ' + nome),
            barraAlt(n, f2, Math.max(10, n), baixo ? '#e5484d' : '#6bbf59', baixo2 ? '#e5484d' : '#6bbf59'),
            duplo('b', String(n), String(f2)),
            h('small', {}, cons > 0 ? `≈ ${Math.floor(n / cons)} dia(s)` : 'sem consumo'));
        }
        return h('div', { class: 'hud-sup' + (baixo ? ' baixo' : '') },
          h('span', { class: 'hud-rot' }, ic + ' ' + nome),
          barraHud(n, Math.max(10, n), baixo ? '#e5484d' : '#6bbf59'),
          h('b', {}, String(n)),
          h('small', {}, cons > 0 ? `≈ ${Math.floor(n / cons)} dia(s)` : 'sem consumo'));
      };
      const exausto = V.exausto(camp, mp);
      const per = RPG.relogio.periodo(camp.relogio.min).nome;
      const proj = previaAtual && previaAtual.dados && RPG.medidores.projetar ? RPG.medidores.projetar(camp, previaAtual.dados, v.ritmo) : {};
      const membros = (camp.grupo || []).map((f) => {
        const vida = (f.blocos || []).find((x) => x.auto === 'vida');
        const ms = RPG.medidores ? RPG.medidores.lista(f) : [];
        const idm = f.id || f.nome || '';
        const critico = ms.length ? ms.reduce((a, x) => (x.v < a.v ? x : a)) : null; // o medidor mais baixo aparece sempre
        return h('details', { class: 'hud-membro', open: !!pv || hudAbertos.has(idm), onToggle: (e) => { if (previaAtual && previaAtual.dados) return; if (e.target.open) hudAbertos.add(idm); else hudAbertos.delete(idm); } },
          h('summary', { class: 'hud-nome' },
            f.imagem ? h('img', { class: 'hud-retrato', src: f.imagem, alt: '' }) : h('span', { class: 'hud-retrato ini', 'aria-hidden': 'true' }, String(f.nome || '?').charAt(0).toUpperCase()),
            h('b', {}, f.nome || 'Personagem'),
            vida ? h('span', { class: 'hud-vida' }, `❤ ${vida.marcados}/${vida.total}`) : null,
            critico ? h('span', { class: 'hud-crit' + (critico.v <= 4 ? ' baixo' : ''), title: `${critico.mau} ┃ ${critico.bom}: ${critico.v}/10` }, `${critico.v <= 4 ? critico.mau : critico.bom} ${critico.v}`) : null),
          ...ms.map((m) => {
            const ef = RPG.medidores.efeito(f, m);
            const barra = barraHud(m.v, 10, RPG.medidores.cor(m.v));
            if (ef) { barra.classList.add('pisca-' + ef.dir); barra.style.animationDelay = ef.atraso + 'ms'; }
            const fim = proj[(f.id || f.nome || '') + '|' + m.id];
            if (fim != null && fim !== m.v) {
              const alt = barraAlt(m.v, fim, 10, RPG.medidores.cor(m.v), RPG.medidores.cor(fim));
              return h('div', { class: 'hud-med com-previa', title: `${m.mau} ┃ ${m.bom}: ${m.v}/10 → ${fim}/10 depois da viagem` },
                duplo('span', m.v <= 4 ? m.mau : m.bom, fim <= 4 ? m.mau : m.bom),
                alt,
                duplo('b', String(m.v), String(fim)));
            }
            return h('div', { class: 'hud-med', title: `${m.mau} ┃ ${m.bom}: ${m.v}/10` },
              h('span', {}, m.v <= 4 ? m.mau : m.bom),
              barra,
              h('b', {}, String(m.v)));
          }));
      });
      const p = previaAtual && previaAtual.dados;
      const cardPrev = p ? h('div', { class: 'hud-previa' },
        h('div', { class: 'hud-tit' }, previaAtual.titulo),
        h('div', { class: 'hud-lin' }, h('span', {}, '⏱ Tempo'), h('b', {}, `${RPG.relogio.duracao(p.min)} · ${p.passos} passo(s)`)),
        h('div', { class: 'hud-lin' + (p.falta ? ' baixo' : '') }, h('span', {}, '🍖 Comida'), h('b', {}, p.dias ? `−${p.comida} (sobram ${Math.max(0, p.sobraComida)})` : 'nenhuma até virar o dia')),
        h('div', { class: 'hud-lin' + (p.falta ? ' baixo' : '') }, h('span', {}, '💧 Água'), h('b', {}, p.dias ? `−${p.agua} (sobram ${Math.max(0, p.sobraAgua)})` : 'nenhuma até virar o dia')),
        ...p.cans.filter((c) => c.de != null).map((c) => h('div', { class: 'hud-lin' + (c.para <= 2 ? ' baixo' : '') }, h('span', {}, '🥵 ' + c.nome), h('b', {}, `Cansaço ${c.de} → ${c.para}`))),
        h('div', { class: 'hud-lin' }, h('span', {}, '🧭 Risco de se perder'), h('b', {}, p.perder + '%')),
        p.falta ? h('div', { class: 'hud-alerta' }, '⚠ Mantimentos insuficientes para esta viagem.') : null,
        h('small', { class: 'dica' }, 'O consumo é cobrado ao virar cada dia. Ritmo e estradas já estão incluídos.')) : null;
      hudEl.replaceChildren(...[
        h('div', { class: 'hud-cab' }, h('b', {}, '⚑ Grupo'), h('span', { class: 'dica' }, `Dia ${camp.relogio.dia} · ${per}`), selRitmo),
        chipMundo,
        sup('🍖', 'Comida', v.comida, pv ? pv.sobraComida : null),
        sup('💧', 'Água', v.agua, pv ? pv.sobraAgua : null),
        exausto || v.fadiga > 0 ? h('div', { class: 'hud-fad' + (exausto ? ' baixo' : ''), title: 'Fadiga do ritmo forçado; chega a 4 = exausto. Acampar recupera.' }, exausto ? '🥵 Exausto: o ritmo forçado não rende e é mais fácil se perder' : `😮‍💨 Fadiga do ritmo forçado: ${v.fadiga}/4`) : null,
        cardPrev,
        ...membros].filter(Boolean));
    }
    // prévia da viagem (rota planejada ou régua)
    function atualizarPrevia(titulo, caminho, min) {
      previaAtual = caminho && caminho.length > 1 && mp.grupo ? { titulo, dados: RPG.viagem.previa(camp, mp, caminho, min) } : null;
      atualizarHud();
    }
    RPG.mapaProv = () => quadro.isConnected && (atualizarProv(), atualizarHud());
    {
      const velho = RPG.mapaHora;
      RPG.mapaHora = () => { if (!quadro.isConnected) return false; velho && velho(); atualizarHud(); atualizarPainelTempo(); atualizarEscala(); return true; };
    }
    hudOk = true;
    atualizarHud();

    // ----- 📋 painel do hexágono (clique): terreno, perigo, marcadores e o que já foi descoberto -----
    let selInfo = null;
    const infoEl = h('section', { class: 'mapa-info', hidden: true, 'aria-label': 'Informações do hexágono' });
    quadro.append(infoEl); // 1.117: janela flutuante sobre o mapa
    const TIPOS_D = [['flora', '🌿 Flora'], ['fauna', '🐾 Fauna'], ['recurso', '⛏ Recursos'], ['outro', '✦ Outros']];
    // faixa com o relevo do terreno no topo do card do hexágono (IA2 1.160)
    function bannerTerreno(tid) {
      const NS = 'http://www.w3.org/2000/svg';
      const s = document.createElementNS(NS, 'svg');
      s.setAttribute('viewBox', '-56 -30 112 60'); s.setAttribute('class', 'info-banner'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('preserveAspectRatio', 'xMidYMid slice');
      [[-31.5, 9], [0, -9], [31.5, 9], [-63, -9], [63, -9]].forEach(([x, y], i) => {
        // o deslocamento fica num <g> de fora: a classe .hex tem CSS próprio (zoom no hover) que sobrescreveria o transform
        const pos = document.createElementNS(NS, 'g'); pos.setAttribute('transform', `translate(${x},${y})`);
        const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'hex revelada t-' + tid);
        const p = document.createElementNS(NS, 'polygon'); p.setAttribute('class', 'hex-forma'); p.setAttribute('points', '21,0 10.5,18.2 -10.5,18.2 -21,0 -10.5,-18.2 10.5,-18.2');
        g.append(p);
        const rv = RPG.mapaArte && RPG.mapaArte.relevo(tid, i, 0);
        if (rv) { const ic = document.createElementNS(NS, 'g'); ic.setAttribute('class', 'hex-ico hex-ico-r'); ic.append(rv); g.append(ic); }
        pos.append(g);
        s.append(pos);
      });
      return s;
    }
    function desenharInfo() {
      const chave = selInfo;
      // 1.115 — ao clicar num hexágono, o painel do grupo mostra quanto a viagem até ele custaria
      if (previaAtual && previaAtual.titulo.startsWith('📍')) previaAtual = null;
      if (chave && mp.grupo && chave !== mp.grupo && mp.reveladas[chave] && !regua.a && !plano.pontos.length) {
        const { rota, min } = melhorRota(mp.grupo, chave);
        if (rota.length > 1 && rota[0] === mp.grupo) previaAtual = { titulo: '📍 Viagem até o hexágono selecionado', dados: RPG.viagem.previa(camp, mp, rota, min) };
      }
      atualizarHud();
      if (!chave || !mp.reveladas[chave]) { infoEl.hidden = true; infoEl.replaceChildren(); return; }
      infoEl.hidden = false;
      grade.querySelectorAll('.hex.sel-info').forEach((n) => n.classList.remove('sel-info'));
      const hx = grade.querySelector(`.hex[data-chave="${chave}"]`);
      hx && hx.classList.add('sel-info');
      const tid = mp.terreno[chave] || 'planicie';
      const T = terrenos()[tid];
      const nivel = RPG.viagem.nivelPerigo(mp, chave);
      const des = (mp.descobertas && mp.descobertas[chave]) || [];
      const marcas = mp.marcas.filter((x) => x.chave === chave);
      const nome = h('input', { type: 'text', class: 'sel', placeholder: 'ex.: Cogumelos azuis', maxlength: 60 });
      const tipoSel = h('select', { class: 'sel' }, ...TIPOS_D.map(([v, t]) => h('option', { value: v }, t)));
      const secoes = TIPOS_D.map(([tp, rot]) => {
        const l = des.filter((d) => d.tipo === tp);
        if (!l.length) return null;
        return h('div', { class: 'info-sec' }, h('b', {}, rot),
          ...l.map((d) => h('div', { class: 'info-item' }, h('span', {}, h('strong', {}, d.nome), d.nota ? h('small', {}, ' — ' + d.nota) : null, h('small', { class: 'info-dia' }, d.dia ? ` · dia ${d.dia}` : '')), h('button', { type: 'button', class: 'btn-mini perigo', title: 'Esquecer esta descoberta', onClick: () => { mp.descobertas[chave].splice(mp.descobertas[chave].indexOf(d), 1); o.mudou(); desenharInfo(); } }, '✕'))));
      }).filter(Boolean);
      infoEl.replaceChildren(
        bannerTerreno(tid),
        h('div', { class: 'info-cab' }, h('b', {}, `📍 ${T ? T.nome : tid}`), h('small', { class: 'dica' }, chave), h('button', { type: 'button', class: 'btn-mini', 'aria-label': 'Fechar', onClick: () => ((selInfo = null), desenharInfo()) }, '✕')),
        h('div', { class: 'info-chips' }, h('span', { class: 'tag-chip' }, '☠ ' + RPG.viagem.NIVEIS[nivel]), mp.grupo === chave ? h('span', { class: 'tag-chip' }, '⚑ Grupo aqui') : null, mp.visitadas[chave] ? h('span', { class: 'tag-chip' }, 'Visitado') : null, locais[chave] ? h('span', { class: 'tag-chip' }, '🏘 ' + ((RPG.wiki.achaEntrada(locais[chave]) || {}).nome || 'Local')) : null),
        ...marcas.map((x) => h('div', { class: 'info-item' }, h('span', {}, `${x.icone} ${x.texto || '(marcador)'}`), x.evento ? h('button', { type: 'button', class: 'btn pequeno', onClick: () => RPG.eventos.interagir(x, ctxEv(chave)) }, '▶ Interagir') : null)),
        ...(secoes.length ? secoes : [h('p', { class: 'dica' }, 'Nada descoberto aqui ainda. Flora, fauna e recursos aparecem conforme os eventos e encontros acontecem neste hexágono.')]),
        h('div', { class: 'info-add' }, tipoSel, nome, h('button', { type: 'button', class: 'btn pequeno', title: 'Anotar uma descoberta à mão', onClick: () => { const n = nome.value.trim(); if (!n) return; RPG.eventos.registrarDescoberta(mp, chave, tipoSel.value, n, ''); o.mudou(); desenharInfo(); } }, '+ Anotar')));
    }
    svg.addEventListener('click', (e) => {
      if (moveu || regua.ativa || plano.ativo) return;
      if (editor && editor.ferr !== 'nav') return;
      if (editor) { // no editor, Navegar seleciona qualquer hexágono (também os escondidos)
        const ge = e.target.closest && e.target.closest('.hex');
        if (!ge || e.target.closest('.hex-fantasma')) return;
        const ke = ge.getAttribute('data-chave');
        editor.selHex = editor.selHex === ke ? null : ke;
        atualizarBarraEd();
        return;
      }
      const g = e.target.closest && e.target.closest('.hex');
      if (!g || e.target.closest('.hex-fantasma')) return;
      const k = g.getAttribute('data-chave');
      if (!mp.reveladas[k]) return;
      selInfo = selInfo === k ? null : k;
      desenharInfo();
    });

    const ferr = h('div', { class: 'mapa-ferr' },
      // ações principais em destaque, depois os menus (IA2 1.159)
      h('div', { class: 'mapa-ferr-acoes' },
        h('button', { type: 'button', class: 'btn pequeno mapa-destaque' + (RPG.acampamento.impedimento() ? ' apagado' : ''), title: RPG.acampamento.impedimento() || 'Acampar aqui: atividades, cozinha, laços e viagem', onClick: () => RPG.acampamento.montar() }, '⛺ Montar acampamento'),
        h('button', { type: 'button', class: 'btn pequeno mapa-destaque', title: 'Escolher por quantas horas descansar; pode atrair um encontro', onClick: () => (mp.grupo ? acampar(mp.grupo) : semGrupo()) }, '😴 Descansar')),
      h('div', { class: 'mapa-ferr-menus' },
        menuViagem,
        menuRegistros,
        menuMapa),
      X.botoes[0],
      X.botoes[4],
      h('span', { class: 'mapa-ferr-fim' }, btnEditor));
    const faixaCtx = h('div', { class: 'mapa-ctx' }, btnSeguir, btnParar, btnDesf, btnLimparRota, planoInfo, reguaInfo);

    container.replaceChildren(
      h(
        'div',
        { class: 'mapa' },
        h('header', { class: 'mapa-cab' }, h('h2', { class: 'wiki-titulo-fixo' }, 'Mapa'), h('span', { class: 'dica' }, 'Botão direito: local, grupo e terreno · arraste para mover · roda para o zoom'), h('span', { class: 'mapa-zoom' }, h('button', { type: 'button', class: 'btn pequeno', onClick: irAoGrupo }, '⚑ Ir ao grupo'), botao('−', 1.25), botao('+', 1 / 1.25))),
        ferr,
        faixaCtx,
        legenda(),
        h('div', { class: 'mapa-corpo' }, quadro, h('div', { class: 'mapa-lateral' }, hudEl, (listaEl = h('aside', { class: 'mapa-lista', 'aria-label': 'Locais da região' }))))
      )
    );
    desenharLista();
  }
  RPG.mapa = { render };
})();
