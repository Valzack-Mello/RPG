// Mapa ilustrado: artes PNG (árvores, pinheiros, montanhas, casas, vilas...) sobre hexágonos de cores lisas.
// - Biblioteca de artes: guardada na campanha (camp.arteBib), valendo para todos os mapas.
// - Dados de cada mapa: mp.arte = { auto, dens, esc, colocados:[{id,a,x,y,s,f}], semAuto:{chave:1}, locais:{chave:{a,e,dy}} }
// - Só aparece no estilo "Ilustrado" (🎨 Aparência). "Voltar ao clássico" desliga tudo sem apagar nada.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const NS = 'http://www.w3.org/2000/svg';
  const h = (t, a, ...c) => RPG.h(t, a, ...c.filter((x) => x !== null && x !== undefined && x !== false));
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const el = (tag, attrs) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v);
    return e;
  };

  // categorias: altura padrão (em raios do hexágono) e terrenos em que aparece sozinha
  const CATS = {
    arvore: { nome: '🌳 Árvore', alt: 0.95, terr: ['floresta', 'planicie', 'colina'] },
    pinheiro: { nome: '🌲 Pinheiro', alt: 1.05, terr: ['floresta', 'neve'] },
    montanha: { nome: '⛰️ Montanha', alt: 1.6, terr: ['montanha'] },
    arbusto: { nome: '🌿 Arbusto', alt: 0.42, terr: ['planicie', 'pantano', 'deserto'] },
    rocha: { nome: '🪨 Rocha', alt: 0.42, terr: ['colina', 'deserto'] },
    construcao: { nome: '🏰 Vila ou construção', alt: 1.0, terr: [] },
    outro: { nome: '✨ Outro', alt: 1, terr: [] },
  };
  // quantas artes por hexágono (antes do ajuste de densidade)
  const DENS = { floresta: 4, planicie: 0.9, colina: 1.4, montanha: 1.6, deserto: 0.7, pantano: 2, neve: 2, vulcao: 1.2, praia: 0.6 };
  const MAX_BIB = 30;
  const MAX_COL = 3000;
  const MAX_VIVOS = 700; // acima disso (mapa muito afastado) nada se mexe: não dá para ver e pesaria
  const MAX_ONDAS = 150;
  const LADO = 320; // lado maior guardado de cada arte (px)

  // deslizador com número (dá para digitar) e botão ↺ que volta ao valor padrão
  function deslizador(min, max, val, padrao, unid, aoMudar, passo) {
    const num = h('input', { type: 'number', class: 'ilus-num', min, max, step: passo || 1, value: val, 'aria-label': 'Valor' });
    const bar = h('input', { type: 'range', min, max, step: passo || 1, value: val });
    const fixa = (v) => { v = lim(Math.round(parseFloat(v)), min, max); if (!Number.isFinite(v)) v = padrao; bar.value = v; num.value = v; return v; };
    bar.addEventListener('input', () => { num.value = bar.value; });
    bar.addEventListener('change', () => aoMudar(fixa(bar.value)));
    num.addEventListener('change', () => aoMudar(fixa(num.value)));
    const voltar = h('button', { type: 'button', class: 'btn-mini', title: 'Voltar ao padrão (' + padrao + unid + ')', 'aria-label': 'Voltar ao padrão', onClick: () => aoMudar(fixa(padrao)) }, '↺');
    const caixa = h('span', { class: 'ilus-sl' }, bar, num, h('small', {}, unid), voltar);
    Object.defineProperty(caixa, 'valor', { get: () => parseInt(bar.value, 10) });
    return caixa;
  }

  // ---------- normalização ----------
  function normalizarBib(l) {
    return (Array.isArray(l) ? l : []).filter((a) => a && typeof a.img === 'string' && /^data:image\//.test(a.img) && a.img.length < 1500000).slice(0, MAX_BIB).map((a) => ({
      id: String(a.id || RPG.uid()),
      nome: String(a.nome || 'Arte').slice(0, 40),
      img: a.img,
      w: lim(parseInt(a.w, 10) || 100, 8, 2000),
      h: lim(parseInt(a.h, 10) || 100, 8, 2000),
      cat: CATS[a.cat] ? a.cat : 'outro',
      terrenos: (Array.isArray(a.terrenos) ? a.terrenos : []).map(String).filter((t) => /^[a-z_]{2,20}$/.test(t)).slice(0, 40),
      escala: lim(parseInt(a.escala, 10) || 100, 20, 400),
    }));
  }
  function normalizarArte(a) {
    a = a && typeof a === 'object' ? a : {};
    const chave = (k) => /^\d+,\d+$/.test(k);
    const colocados = (Array.isArray(a.colocados) ? a.colocados : []).filter((c) => c && Number.isFinite(Number(c.x)) && Number.isFinite(Number(c.y))).slice(0, MAX_COL).map((c) => ({ id: String(c.id || RPG.uid()), a: String(c.a || ''), x: Math.round(Number(c.x) * 10) / 10, y: Math.round(Number(c.y) * 10) / 10, s: lim(parseInt(c.s, 10) || 100, 20, 500), f: c.f ? 1 : 0 }));
    const semAuto = {};
    for (const k of Object.keys(a.semAuto || {})) if (chave(k)) semAuto[k] = 1;
    const locais = {};
    for (const [k, v] of Object.entries(a.locais || {})) if (chave(k) && v && v.a) locais[k] = { a: String(v.a), e: lim(parseInt(v.e, 10) || 100, 30, 400), dy: lim(parseInt(v.dy, 10) || 0, -80, 80) };
    return { auto: a.auto !== false, dens: lim(parseInt(a.dens, 10) || 100, 10, 300), esc: lim(parseInt(a.esc, 10) || 100, 40, 250), colocados, semAuto, locais };
  }

  // ---------- importar PNG: corta as bordas transparentes e reduz, SEM perder a transparência ----------
  async function lerArquivo(file) {
    const url = URL.createObjectURL(file);
    try {
      const im = await RPG.carregarImg(url);
      let cv = document.createElement('canvas');
      cv.width = im.naturalWidth; cv.height = im.naturalHeight;
      const g = cv.getContext('2d');
      g.drawImage(im, 0, 0);
      // caixa do que tem imagem de verdade
      let x0 = cv.width, y0 = cv.height, x1 = -1, y1 = -1;
      try {
        const d = g.getImageData(0, 0, cv.width, cv.height).data;
        for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      } catch (e) { x1 = -1; }
      if (x1 < 0) { x0 = 0; y0 = 0; x1 = cv.width - 1; y1 = cv.height - 1; }
      let w = x1 - x0 + 1, hh = y1 - y0 + 1;
      let atual = document.createElement('canvas'); atual.width = w; atual.height = hh;
      atual.getContext('2d').drawImage(cv, x0, y0, w, hh, 0, 0, w, hh);
      // reduz de metade em metade (qualidade) até o lado maior chegar em LADO
      const alvo = Math.min(1, LADO / Math.max(w, hh));
      let tw = Math.max(8, Math.round(w * alvo)), th = Math.max(8, Math.round(hh * alvo));
      while (atual.width >= tw * 2 && atual.height >= th * 2) {
        const c2 = document.createElement('canvas'); c2.width = Math.round(atual.width / 2); c2.height = Math.round(atual.height / 2);
        const g2 = c2.getContext('2d'); g2.imageSmoothingEnabled = true; g2.imageSmoothingQuality = 'high'; g2.drawImage(atual, 0, 0, c2.width, c2.height);
        atual = c2;
      }
      const fim = document.createElement('canvas'); fim.width = tw; fim.height = th;
      const gf = fim.getContext('2d'); gf.imageSmoothingEnabled = true; gf.imageSmoothingQuality = 'high'; gf.drawImage(atual, 0, 0, tw, th);
      return { img: fim.toDataURL('image/png'), w: tw, h: th };
    } finally { URL.revokeObjectURL(url); }
  }
  const nomeDeArquivo = (f) => String(f.name || 'Arte').replace(/\.[a-z0-9]+$/i, '').slice(0, 40) || 'Arte';
  // chute inicial da categoria pelo nome e pelo formato
  function chuteCat(nome, w, hh) {
    const n = RPG.norm(nome);
    if (/pinh|abeto|conifer/.test(n)) return 'pinheiro';
    if (/montanh|serra|pico/.test(n)) return 'montanha';
    if (/arbust|mato|moita/.test(n)) return 'arbusto';
    if (/rocha|pedra/.test(n)) return 'rocha';
    if (/vila|cidade|castelo|town|city|casa|torre|forte|templo/.test(n)) return 'construcao';
    if (/arvore|carvalho|oak|tree/.test(n)) return 'arvore';
    return w / hh > 1.25 ? 'construcao' : 'arvore';
  }

  // ---------- a "instância" do mapa aberto ----------
  let atual = null; // a última criada (a Biblioteca age sobre ela)
  const bibDe = (camp) => (camp.arteBib = Array.isArray(camp.arteBib) ? camp.arteBib : []);

  // ctx: { svg, defs, camp, mp, vis, locais, R, W, centro, colunas, linhas, editor:()=>editor|null, salvar, redesenharHex(chave), toast }
  function criar(ctx) {
    const { svg, defs, R, W, centro } = ctx;
    const g = el('g', { class: 'arte-g', 'pointer-events': 'none' });
    const gDefs = el('defs');
    const gOndas = el('g', { class: 'ondas-g' });
    const gSprites = el('g', { class: 'sprites-g' });
    g.append(gDefs, gOndas, gSprites);
    const nos = new Map(); // id colocado -> [nós]
    let quadro = 0;

    const ativo = () => ctx.vis().est === 'ilus';
    const arte = () => (ctx.mp.arte = normalizadoJa(ctx.mp.arte));
    function normalizadoJa(a) { return a && a.colocados && a.locais && a.semAuto ? a : normalizarArte(a); }
    const bib = () => bibDe(ctx.camp);
    const porId = (id) => bib().find((a) => a.id === id);
    const terrDe = (k) => ctx.mp.terreno[k] || 'planicie';
    // no editor também mostra os hexágonos já pintados (os não pintados ficam vazios)
    const hexVisivel = (k) => !!ctx.mp.reveladas[k] || (!!ctx.editor() && !!ctx.mp.terreno[k]);
    const ehLocal = (k) => !!ctx.locais[k];

    // true se este terreno está coberto por artes (então o desenho vetorial clássico sai do caminho)
    function cobre(tid) {
      if (!ativo()) return false;
      if (tid === 'rio' || tid === 'lago') return true;
      const a = arte();
      return a.auto && bib().some((x) => x.terrenos.includes(tid));
    }
    // o local deste hexágono é desenhado como ilustração solta?
    function solta(k) {
      if (!ativo() || !ehLocal(k)) return false;
      const l = arte().locais[k];
      return !!(l && porId(l.a));
    }

    // símbolos: cada arte é definida UMA vez e reutilizada (leve mesmo com milhares)
    function montarDefs() {
      gDefs.replaceChildren();
      for (const a of bib()) gDefs.append(el('image', { id: 'ia-' + a.id, href: a.img, x: -a.w / 2, y: -a.h, width: a.w, height: a.h, preserveAspectRatio: 'none' }));
    }
    function rng(sem) {
      let s = sem >>> 0 || 1;
      return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    }
    const hashChave = (k) => { let x = 2166136261; for (let i = 0; i < k.length; i++) x = Math.imul(x ^ k.charCodeAt(i), 16777619); return x >>> 0; };
    // altura (px) de uma arte no mapa
    const altura = (a, mult) => R * CATS[a.cat].alt * (a.escala / 100) * (arte().esc / 100) * mult;

    function distSeg(px, py, ax, ay, bx, by) {
      const dx = bx - ax, dy = by - ay;
      const t = lim(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
    }
    // segmentos de estrada (para não plantar árvore em cima do caminho)
    function segEstradas() {
      const out = [];
      const feitos = new Set();
      for (const k of Object.keys(ctx.mp.estradas || {})) {
        const [c, r] = k.split(',').map(Number);
        for (const [nc, nr] of ctx.vizinhos(c, r)) {
          const nk = nc + ',' + nr;
          if (!ctx.mp.estradas[nk]) continue;
          const id = [k, nk].sort().join('|');
          if (feitos.has(id)) continue;
          feitos.add(id);
          const A = centro(c, r), B = centro(nc, nr);
          out.push([A.x, A.y, B.x, B.y]);
        }
      }
      return out;
    }
    const chavesDoMapa = () => {
      if (ctx.mp.livre) return Object.keys(ctx.mp.hexes || {});
      const l = [];
      for (let r = 0; r < ctx.linhas; r++) for (let c = 0; c < ctx.colunas; c++) l.push(c + ',' + r);
      return l;
    };

    // só desenha o que está perto da câmera (mapa grande = milhares de artes); ao mexer a câmera, redesenha
    let area = null; // retângulo já desenhado
    let semSombra = false;
    let vistaDes = null; // câmera na última vez em que as artes vivas foram separadas
    function areaVista() {
      const v = svg.viewBox && svg.viewBox.baseVal;
      if (!v || !v.width) return null;
      const mx = v.width * 0.6, my = v.height * 0.6;
      return { x0: v.x - mx, y0: v.y - my, x1: v.x + v.width + mx, y1: v.y + v.height + my };
    }
    const dentro = (a, x, y, folga) => !a || (x >= a.x0 - folga && x <= a.x1 + folga && y >= a.y0 - folga && y <= a.y1 + folga);
    function desenhar() {
      cancelAnimationFrame(quadro);
      quadro = 0;
      gOndas.replaceChildren();
      gSprites.replaceChildren();
      nos.clear();
      svg.classList.toggle('ilus-on', ativo());
      if (!ativo()) { vivoParar(); return; }
      area = areaVista();
      semSombra = !!(svg.viewBox && svg.viewBox.baseVal.width > 1500); // câmera bem longe: sem sombras (mais leve)
      montarDefs();
      const A = arte();
      const lista = []; // { y, fn }
      const segs = A.auto ? segEstradas() : [];
      let grupoC = null;
      if (ctx.mp.grupo) { const [gc, gr] = ctx.mp.grupo.split(',').map(Number); grupoC = centro(gc, gr); }
      const ondas = document.createDocumentFragment();
      // "mapa vivo": as artes que estão na tela são desenhadas num canvas (leve) para poderem se mexer; o resto fica no SVG
      const vv = svg.viewBox && svg.viewBox.baseVal;
      const vivo = !!(vv && vv.width) && !!ctx.vis().viva && !ctx.editor();
      const naTela = (x, y) => vivo && x >= vv.x - vv.width * 0.25 && x <= vv.x + vv.width * 1.25 && y >= vv.y - vv.height * 0.25 && y <= vv.y + vv.height * 1.25 + R;
      const vOndas = [];
      vistaDes = vivo ? { x: vv.x, y: vv.y, w: vv.width, h: vv.height } : null;
      for (const k of chavesDoMapa()) {
        const [c, r] = k.split(',').map(Number);
        const { x, y } = centro(c, r);
        if (!dentro(area, x, y, R * 2.5) || !hexVisivel(k)) continue;
        const tid = terrDe(k);
        // ondinhas nos rios e lagos
        if (tid === 'rio' || tid === 'lago') {
          const rnd = rng(hashChave(k + 'o'));
          for (let i = 0; i < 3; i++) {
            const px = x + (rnd() - 0.5) * W * 0.62, py = y + (rnd() - 0.5) * R * 1.0;
            if (vOndas.length < MAX_ONDAS && naTela(px, py)) { vOndas.push({ x: px, y: py, d: rnd() }); continue; }
            ondas.append(el('path', { class: 'onda', d: `M${(px - 6).toFixed(1)} ${py.toFixed(1)} q3 -4 6 0 t6 0` }));
          }
        }
        if (!A.auto || A.semAuto[k] || ehLocal(k)) continue;
        const cand = bib().filter((a) => a.terrenos.includes(tid));
        if (!cand.length) continue;
        const rnd = rng(hashChave(k));
        const dens = (DENS[tid] != null ? DENS[tid] : 2) * (A.dens / 100) * (segs.length && ctx.mp.estradas[k] ? 0.5 : 1);
        let n = Math.floor(dens) + (rnd() < dens - Math.floor(dens) ? 1 : 0);
        const postos = [];
        for (let t = 0; t < n * 6 && postos.length < n; t++) {
          const dx = (rnd() * 2 - 1) * W * 0.46, dy = (rnd() * 2 - 1) * R * 0.92;
          if (Math.abs(dy) > R * 0.92 - Math.abs(dx) / Math.sqrt(3)) continue;
          const px = x + dx, py = y + dy + R * 0.12;
          if (postos.some((p) => Math.hypot(p[0] - px, (p[1] - py) * 1.6) < R * 0.36)) continue;
          if (grupoC && Math.hypot(px - grupoC.x, py - grupoC.y) < R * 0.55) continue;
          if (segs.some((s) => distSeg(px, py, s[0], s[1], s[2], s[3]) < R * 0.2)) continue;
          postos.push([px, py]);
        }
        for (const [px, py] of postos) {
          const a = cand[Math.floor(rnd() * cand.length)];
          const hh = altura(a, 0.85 + rnd() * 0.3);
          const espelha = rnd() < 0.5;
          lista.push({ x: px, y: py, a, hh, esp: espelha, fn: () => sprite(a, px, py, hh, espelha) });
        }
      }
      gOndas.append(ondas);
      // artes colocadas à mão
      for (const m of A.colocados) {
        const a = porId(m.a);
        if (!a) continue;
        if (!dentro(area, m.x, m.y, R * 2.5)) continue;
        if (!ctx.editor() && !ctx.mp.reveladas[hexDe(m.x, m.y)]) continue;
        const hh = altura(a, m.s / 100);
        lista.push({ x: m.x, y: m.y, a, hh, esp: !!m.f, fn: () => sprite(a, m.x, m.y, hh, !!m.f, m.id) });
      }
      // vilas e cidades ilustradas
      for (const [k, l] of Object.entries(A.locais)) {
        if (!solta(k) || !hexVisivel(k)) continue;
        const a = porId(l.a);
        const [c, r] = k.split(',').map(Number);
        const { x, y } = centro(c, r);
        if (!dentro(area, x, y, W * 3)) continue;
        const larg = W * 2 * (l.e / 100);
        const hh = larg * (a.h / a.w);
        const base = y + hh * 0.42 + l.dy;
        lista.push({ x, y: base, a, hh, esp: false, tipo: 'vila', fn: () => sprite(a, x, base, hh, false, null, 'vila') });
      }
      lista.sort((p, q) => p.y - q.y);
      const noCanvas = [];
      if (vivo) {
        const vis = lista.filter((it) => naTela(it.x, it.y));
        if (vis.length && vis.length <= MAX_VIVOS) vis.forEach((it) => { it.cv = true; });
      }
      const fr = document.createDocumentFragment();
      for (const it of lista) {
        if (it.cv) noCanvas.push(it);
        else fr.append(...it.fn());
      }
      gSprites.append(fr);
      vivoDefinir(noCanvas, vOndas);
    }
    const agendar = () => { if (!quadro) quadro = requestAnimationFrame(() => { quadro = 0; desenhar(); }); };

    // sombra + a arte, com o pé da arte em (px, py)
    function sprite(a, px, py, hh, espelha, idColocado, tipo) {
      const s = hh / a.h;
      const larg = a.w * s;
      const sombra = el('ellipse', { class: 'arte-sombra', cx: px.toFixed(1), cy: py.toFixed(1), rx: (larg * (tipo === 'vila' ? 0.42 : 0.3)).toFixed(1), ry: (larg * (tipo === 'vila' ? 0.1 : 0.08)).toFixed(1) });
      const u = el('use', { href: '#ia-' + a.id, transform: `translate(${px.toFixed(1)},${py.toFixed(1)}) scale(${espelha ? -s : s},${s})` });
      if (idColocado) nos.set(idColocado, [sombra, u]);
      return semSombra && !idColocado ? [u] : [sombra, u];
    }

    // ---------- camada viva: as artes da tela num canvas ----------
    // O SVG é redesenhado inteiro a cada mudança (pesado); o canvas só redesenha o que se mexe, na placa de vídeo.
    const viv = { cv: null, g: null, itens: [], ondas: [], raf: 0, ult: 0, imgs: new Map(), w: 0, h: 0, d: 1, ro: null, corOnda: 'rgba(255,255,255,.75)', larOnda: 1.6 };
    const CLIMA_V = { '': [1.4, 5], chuva: [2.6, 3], acida: [2.6, 3], tempestade: [5.5, 1.1], neblina: [0.8, 7], neve: [1.1, 5.5] }; // [graus de balanço, segundos por ida e volta]
    const AMP = { arvore: 1, pinheiro: 0.7, arbusto: 0.6 };
    const quadroEl = () => svg.parentNode;
    function imgDe(a) {
      let e = viv.imgs.get(a.id);
      if (!e || e.src !== a.img) { const im = new Image(); im.src = a.img; e = { src: a.img, im }; viv.imgs.set(a.id, e); }
      return e.im;
    }
    function vivoParar() {
      cancelAnimationFrame(viv.raf);
      viv.raf = 0;
      if (viv.ro) { viv.ro.disconnect(); viv.ro = null; }
      if (viv.cv) { viv.cv.remove(); viv.cv = null; viv.g = null; }
      viv.itens = []; viv.ondas = [];
    }
    function vivoDefinir(itens, ondas) {
      viv.itens = itens.map((it) => {
        const h = hashChave(it.x.toFixed(0) + ',' + it.y.toFixed(0));
        const fum = it.tipo === 'vila' || it.a.cat === 'construcao';
        return { a: it.a, x: it.x, y: it.y, hh: it.hh, esp: it.esp, vila: it.tipo === 'vila', amp: AMP[it.a.cat] || 0, d: (h % 1000) / 1000, v2: 0.8 + ((h >> 10) % 100) / 250, fum, sem: semSombra };
      });
      viv.ondas = ondas;
      if (!viv.itens.length && !viv.ondas.length) return vivoParar();
      if (!viv.cv || !viv.cv.isConnected) {
        const cv = document.createElement('canvas');
        cv.className = 'mapa-vivo-cv';
        cv.setAttribute('aria-hidden', 'true');
        svg.after(cv);
        viv.cv = cv; viv.g = cv.getContext('2d'); viv.w = 0;
        if (window.ResizeObserver) { viv.ro = new ResizeObserver(() => { viv.w = 0; }); viv.ro.observe(svg); }
        const probe = el('path', { class: 'onda', visibility: 'hidden' });
        gOndas.append(probe);
        const cs = getComputedStyle(probe);
        viv.corOnda = cs.stroke && cs.stroke !== 'none' ? cs.stroke : viv.corOnda;
        viv.larOnda = parseFloat(cs.strokeWidth) || viv.larOnda;
        probe.remove();
      }
      if (!viv.raf) viv.raf = requestAnimationFrame(vivoQuadro);
      vivoDesenhar(performance.now() / 1000);
    }
    function vivoQuadro(agora) {
      viv.raf = 0;
      if (!viv.cv || !viv.cv.isConnected || !svg.isConnected) return vivoParar();
      viv.raf = requestAnimationFrame(vivoQuadro);
      if (viv.pausa || agora - viv.ult < 30) return; // ~30 quadros por segundo bastam para um balanço suave
      viv.ult = agora;
      vivoDesenhar(agora / 1000);
    }
    function vivoDesenhar(t) {
      const cv = viv.cv, g = viv.g, v = svg.viewBox && svg.viewBox.baseVal;
      if (!cv || !g || !v || !v.width) return;
      const W = svg.clientWidth + 2 * svg.clientLeft, H = svg.clientHeight + 2 * svg.clientTop, dpr = Math.min(2, window.devicePixelRatio || 1);
      if (viv.w !== W || viv.h !== H || viv.d !== dpr) { viv.w = W; viv.h = H; viv.d = dpr; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      const cw = svg.clientWidth, ch = svg.clientHeight;
      const esc = Math.min(cw / v.width, ch / v.height);
      const tx = svg.clientLeft + (cw - v.width * esc) / 2 - v.x * esc, ty = svg.clientTop + (ch - v.height * esc) / 2 - v.y * esc;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, cv.width, cv.height);
      g.setTransform(dpr * esc, 0, 0, dpr * esc, dpr * tx, dpr * ty);
      const q = quadroEl();
      const clima = (q && q.dataset.clima) || '';
      const [vento, vt] = CLIMA_V[clima] || CLIMA_V[''];
      const noite = q && q.dataset.periodo === 'noite';
      // ondinhas dos rios e lagos
      g.lineWidth = viv.larOnda; g.lineCap = 'round'; g.strokeStyle = viv.corOnda;
      for (const o of viv.ondas) {
        const f = 0.5 + 0.5 * Math.sin((t / (vt * 0.7) + o.d) * 6.2832);
        const dx = (f - 0.5) * 3;
        g.globalAlpha = 0.45 + 0.55 * f;
        g.beginPath();
        g.moveTo(o.x - 6 + dx, o.y); g.quadraticCurveTo(o.x - 3 + dx, o.y - 4, o.x + dx, o.y); g.quadraticCurveTo(o.x + 3 + dx, o.y + 4, o.x + 6 + dx, o.y);
        g.stroke();
      }
      g.globalAlpha = 1;
      const tempest = clima === 'tempestade';
      for (const it of viv.itens) {
        const a = it.a, im = imgDe(a), s = it.hh / a.h, larg = a.w * s;
        if (!it.sem) {
          g.fillStyle = 'rgba(20,40,10,.28)';
          g.beginPath(); g.ellipse(it.x, it.y, larg * (it.vila ? 0.42 : 0.3), larg * (it.vila ? 0.1 : 0.08), 0, 0, 6.2832); g.fill();
        }
        if (im.complete && im.naturalWidth) {
          g.save();
          g.translate(it.x, it.y);
          if (it.amp) {
            const ph = (t / (vt * it.v2) + it.d) * 6.2832;
            const o = tempest ? Math.sin(ph) * 0.7 + Math.sin(ph * 2.7 + 1.3) * 0.3 : Math.sin(ph);
            g.transform(1, 0, Math.tan((vento * it.amp * o * Math.PI) / 180), 1, 0, 0); // inclina em torno do pé
          }
          g.scale(it.esp ? -s : s, s);
          g.drawImage(im, -a.w / 2, -a.h, a.w, a.h);
          g.restore();
        }
        if (it.fum) {
          const dir = it.esp ? -1 : 1, raio = Math.max(2.5, larg * 0.04);
          g.fillStyle = noite || clima === 'neve' ? '#f8f6f0' : '#ece8e0';
          for (let i = 0; i < 3; i++) {
            const ph = (t / 4.5 + it.d + i / 3) % 1;
            g.globalAlpha = Math.min(ph / 0.18, 1) * (1 - ph) * 0.55;
            g.beginPath();
            g.arc(it.x + dir * larg * 0.14 + it.hh * 0.1 * ph, it.y - it.hh * 0.6 - it.hh * 0.32 * ph, raio * (0.5 + 1.9 * ph), 0, 6.2832);
            g.fill();
          }
          g.globalAlpha = 1;
        }
      }
    }
    // o desenho é movido/escalado pela placa de vídeo durante o arrasto e o zoom; o canvas acompanha
    function camada(tf, origem) {
      if (!viv.cv) return;
      viv.pausa = !!tf;
      viv.cv.style.transform = tf || '';
      viv.cv.style.transformOrigin = origem || '';
      viv.cv.style.willChange = tf ? 'transform' : '';
    }
    const redesenharViva = () => { if (viv.cv) vivoDesenhar(performance.now() / 1000); };

    // hexágono mais próximo de um ponto do mapa
    function hexDe(x, y) {
      const r0 = Math.round((y - R) / (R * 1.5));
      let melhor = '', md = Infinity;
      for (let r = r0 - 1; r <= r0 + 1; r++) {
        const c0 = Math.round((x - W / 2 - R - (r % 2 ? W / 2 : 0)) / W);
        for (let c = c0 - 1; c <= c0 + 1; c++) {
          if (c < 0 || r < 0 || c >= ctx.colunas || r >= ctx.linhas) continue;
          const p = centro(c, r);
          const d = Math.hypot(p.x - x, p.y - y);
          if (d < md) { md = d; melhor = c + ',' + r; }
        }
      }
      return melhor;
    }
    const pontoDe = (e) => {
      const pt = svg.createSVGPoint();
      pt.x = e.clientX; pt.y = e.clientY;
      const p = pt.matrixTransform(svg.getScreenCTM().inverse());
      return { x: p.x, y: p.y };
    };

    // ---------- ferramentas do modo editor ----------
    // devolve a arte colocada à mão sob o ponto (a mais "na frente" primeiro)
    function achaColocada(x, y) {
      let melhor = null;
      for (const m of arte().colocados) {
        const a = porId(m.a);
        if (!a) continue;
        const hh = altura(a, m.s / 100), larg = hh * (a.w / a.h);
        if (x >= m.x - larg / 2 && x <= m.x + larg / 2 && y >= m.y - hh && y <= m.y + 4) if (!melhor || m.y >= melhor.y) melhor = m;
      }
      return melhor;
    }
    function colocar(ed, x, y) {
      const a = porId(ed.arteSel) || bib()[0];
      if (!a) return ctx.toast('A biblioteca está vazia. Abra 🖼 Biblioteca e adicione um PNG.');
      const A = arte();
      if (A.colocados.length >= MAX_COL) return ctx.toast('Limite de artes colocadas à mão neste mapa (' + MAX_COL + ').');
      const rnd = Math.random;
      const var1 = ed.arteVar !== false;
      const m = { id: RPG.uid(), a: a.id, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, s: lim(Math.round((ed.arteEsc || 100) * (var1 ? 0.88 + rnd() * 0.24 : 1)), 20, 500), f: var1 && rnd() < 0.5 ? 1 : 0 };
      A.colocados.push(m);
      // desenha só esta (rápido); a ordem certa de frente/trás volta ao soltar o mouse
      const hh = altura(a, m.s / 100);
      gSprites.append(...sprite(a, m.x, m.y, hh, !!m.f, m.id));
      ed.arteUlt = { x, y, larg: hh * (a.w / a.h) };
      ed.arteMudou = true;
    }
    // ----- desfazer / refazer (vale enquanto o editor estiver aberto) -----
    const foto = () => JSON.stringify({ c: arte().colocados, s: arte().semAuto, l: arte().locais });
    function restaurar(txt) {
      const A = arte();
      const antesL = JSON.stringify(A.locais);
      const o = JSON.parse(txt);
      A.colocados = o.c; A.semAuto = o.s; A.locais = o.l;
      ctx.salvar();
      if (antesL !== JSON.stringify(A.locais)) ctx.refazerHexes(); else desenhar();
    }
    function guardar(ed, antes) {
      ed.arteHist = ed.arteHist || [];
      ed.arteHist.push(antes);
      if (ed.arteHist.length > 60) ed.arteHist.shift();
      ed.arteRef = [];
      if (ed.arteBarra) ed.arteBarra();
    }
    function desfazer(ed) {
      if (!ed || !ed.arteHist || !ed.arteHist.length) return ctx.toast('Nada para desfazer.');
      (ed.arteRef = ed.arteRef || []).push(foto());
      restaurar(ed.arteHist.pop());
      if (ed.arteBarra) ed.arteBarra();
    }
    function refazerAcao(ed) {
      if (!ed || !ed.arteRef || !ed.arteRef.length) return ctx.toast('Nada para refazer.');
      (ed.arteHist = ed.arteHist || []).push(foto());
      restaurar(ed.arteRef.pop());
      if (ed.arteBarra) ed.arteBarra();
    }
    async function voltarAoInicio(ed) {
      if (!ed || !ed.arteHist || !ed.arteHist.length) return ctx.toast('Você ainda não mudou nada nesta edição.');
      if (!(await RPG.confirmar('Desfazer TODAS as mudanças de arte feitas desde que você abriu o editor?'))) return;
      (ed.arteRef = ed.arteRef || []).push(foto());
      restaurar(ed.arteHist[0]);
      ed.arteHist = [];
      if (ed.arteBarra) ed.arteBarra();
    }

    // remove uma arte colocada na hora (sem redesenhar tudo)
    function tirar(m) {
      const A = arte();
      A.colocados = A.colocados.filter((q) => q !== m);
      const ns = nos.get(m.id);
      if (ns) { ns.forEach((n) => n.remove()); nos.delete(m.id); }
    }
    function apagarEm(ed, x, y) {
      const raio = Math.max(0, (ed.arteBorr || 1) - 1) * R * 0.5;
      const alvos = arte().colocados.filter((m) => (raio > 0 && Math.hypot(m.x - x, m.y - y) <= raio + R * 0.2));
      const m = achaColocada(x, y);
      if (m && !alvos.includes(m)) alvos.push(m);
      for (const t of alvos) tirar(t);
      if (alvos.length) ed.arteMudou = true;
    }
    function hexLimpar(ed, k) {
      if (!k) return;
      const A = arte();
      let mudou = false;
      if (!A.semAuto[k]) { A.semAuto[k] = 1; mudou = true; }
      for (const m of A.colocados.filter((q) => hexDe(q.x, q.y) === k)) { tirar(m); mudou = true; }
      if (mudou) { ed.arteMudou = true; ed.arteRedesenha = true; }
    }
    function hexRestaurar(ed, k) {
      if (k && arte().semAuto[k]) { delete arte().semAuto[k]; ed.arteMudou = true; ed.arteRedesenha = true; }
    }

    function aoPressionar(ed, e) {
      if (!svg.getScreenCTM()) return;
      if (!ativo()) { ctx.ativarEstilo(); ctx.toast('Mudei o mapa para o estilo 🖼 Ilustrado, que é o que mostra suas artes.'); }
      const p = pontoDe(e);
      const f = ed.ferr;
      ed.arteAntes = foto();
      ed.arteDrag = { tipo: f };
      if (f === 'arte') colocar(ed, p.x, p.y);
      else if (f === 'arte-mov') {
        const m = achaColocada(p.x, p.y);
        if (m) ed.arteDrag.m = m, ed.arteDrag.dx = m.x - p.x, ed.arteDrag.dy = m.y - p.y;
        else ed.arteDrag = null;
      } else if (f === 'arte-apaga') apagarEm(ed, p.x, p.y);
      else if (f === 'arte-limpa') { ed.arteDrag.hex = hexDe(p.x, p.y); hexLimpar(ed, ed.arteDrag.hex); }
      else if (f === 'arte-restaura') { ed.arteDrag.hex = hexDe(p.x, p.y); hexRestaurar(ed, ed.arteDrag.hex); }
      else if (f === 'arte-vila') {
        ed.arteDrag = null;
        const k = hexDe(p.x, p.y);
        if (!ehLocal(k)) return ctx.toast('Este hexágono não tem um local. Botão direito > Adicionar local… e depois use esta ferramenta.');
        janelaLocal(k, ed);
      }
    }
    function aoMover(ed, e) {
      const d = ed.arteDrag;
      if (!d) return;
      const p = pontoDe(e);
      if (d.tipo === 'arte' && ed.arteUlt) {
        // arrastando: espalha artes, uma a cada pedacinho andado (pincel de floresta)
        if (Math.hypot(p.x - ed.arteUlt.x, p.y - ed.arteUlt.y) >= Math.max(R * 0.45, ed.arteUlt.larg * 0.6)) colocar(ed, p.x + (Math.random() - 0.5) * R * 0.25, p.y + (Math.random() - 0.5) * R * 0.25);
      } else if (d.tipo === 'arte-mov' && d.m) {
        d.m.x = Math.round((p.x + d.dx) * 10) / 10;
        d.m.y = Math.round((p.y + d.dy) * 10) / 10;
        const a = porId(d.m.a);
        const ns = nos.get(d.m.id);
        if (a && ns) {
          const s = altura(a, d.m.s / 100) / a.h;
          ns[0].setAttribute('cx', d.m.x); ns[0].setAttribute('cy', d.m.y);
          ns[1].setAttribute('transform', `translate(${d.m.x},${d.m.y}) scale(${d.m.f ? -s : s},${s})`);
        }
        ed.arteMudou = true; ed.arteRedesenha = true;
      } else if (d.tipo === 'arte-apaga') apagarEm(ed, p.x, p.y);
      else if (d.tipo === 'arte-limpa' || d.tipo === 'arte-restaura') {
        const k = hexDe(p.x, p.y);
        if (k && k !== d.hex) { d.hex = k; (d.tipo === 'arte-limpa' ? hexLimpar : hexRestaurar)(ed, k); }
      }
    }
    function aoSoltar(ed) {
      if (!ed || !ed.arteDrag) return;
      ed.arteDrag = null;
      ed.arteUlt = null;
      if (ed.arteMudou) {
        ed.arteMudou = false;
        ctx.salvar();
        if (ed.arteAntes) guardar(ed, ed.arteAntes);
        if (ed.arteRedesenha) { ed.arteRedesenha = false; desenhar(); } // põe de novo na ordem frente/trás
      }
      ed.arteAntes = null;
    }

    // ---------- janela: ilustrar um local (vila, cidade, castelo...) ----------
    function janelaLocal(k, ed) {
      const A = arte();
      const ent = RPG.wiki.achaEntrada(ctx.locais[k]);
      const bb = bib();
      if (!bb.length) return ctx.toast('A biblioteca está vazia. Abra 🖼 Biblioteca e adicione a ilustração do local.');
      const cur = A.locais[k] || { a: (bb.find((x) => x.cat === 'construcao') || bb[0]).id, e: 100, dy: 0 };
      let sel = cur.a;
      const esc = deslizador(40, 300, cur.e, 100, '%', () => {});
      const dy = deslizador(-60, 60, cur.dy, 0, '', () => {});
      const grade = h('div', { class: 'ilus-grade' });
      const pinta = () => grade.replaceChildren(...bb.map((a) => h('button', { type: 'button', class: 'ilus-cx' + (a.id === sel ? ' ativo' : ''), title: a.nome, onClick: () => { sel = a.id; pinta(); } }, h('img', { src: a.img, alt: a.nome }), h('small', {}, a.nome))));
      pinta();
      const aplicar = () => { const antes = foto(); A.locais[k] = { a: sel, e: esc.valor, dy: dy.valor }; ctx.salvar(); ctx.redesenharHex(k); desenhar(); if (ed) guardar(ed, antes); };
      RPG.modal({
        titulo: `🖼 Ilustrar “${(ent && ent.nome) || 'local'}” no mapa`,
        corpo: h('div', { class: 'ilus-form' },
          h('p', { class: 'dica' }, 'A ilustração aparece solta sobre o mapa, maior que o hexágono. O local continua abrindo ao clicar no hexágono.'),
          grade,
          h('label', {}, 'Tamanho ', esc),
          h('label', {}, 'Subir / descer ', dy, h('small', { class: 'dica' }, ' (negativo = sobe)'))),
        botoes: [
          A.locais[k] ? { texto: 'Remover ilustração', tipo: 'perigo', onClick: () => { const antes = foto(); delete A.locais[k]; ctx.salvar(); ctx.redesenharHex(k); desenhar(); if (ed) guardar(ed, antes); } } : { texto: 'Cancelar' },
          { texto: 'Aplicar', tipo: 'primario', onClick: aplicar },
        ],
      });
    }

    // ---------- aba "🖼 Arte" do modo editor ----------
    function abaEditor(ed, refazer, chip) {
      const bb = bib();
      const sel = bb.find((a) => a.id === ed.arteSel) || bb[0];
      if (sel) ed.arteSel = sel.id;
      const miniaturas = bb.length ? bb.map((a) => h('button', { type: 'button', class: 'ilus-mini' + (sel && a.id === sel.id ? ' ativo' : ''), title: a.nome + ' — ' + CATS[a.cat].nome, onClick: () => { ed.arteSel = a.id; if (!/^arte/.test(ed.ferr) || ed.ferr === 'arte-vila' || ed.ferr === 'arte-apaga' || ed.ferr === 'arte-limpa' || ed.ferr === 'arte-restaura') { ed.ferr = 'arte'; svg.classList.add('ed-pintando'); } refazer(); } }, h('img', { src: a.img, alt: a.nome }))) : [h('small', { class: 'ed-dica' }, 'A biblioteca está vazia — clique em 🖼 Biblioteca para adicionar seus PNGs.')];
      ed.arteBarra = refazer;
      const podeD = !!(ed.arteHist && ed.arteHist.length), podeR = !!(ed.arteRef && ed.arteRef.length);
      return [
        h('div', { class: 'ilus-ed' },
          h('div', { class: 'ed-grupo' }, ...miniaturas),
          h('div', { class: 'ed-grupo' },
            chip('arte', '🖌 Colocar', 'Clique para colocar a arte escolhida; arraste para espalhar várias'),
            chip('arte-mov', '✋ Mover', 'Arraste uma arte colocada para outro lugar'),
            chip('arte-apaga', '🧹 Apagar', 'Clique (ou arraste) sobre as artes colocadas à mão para apagar. Use o controle "Borracha" para apagar uma área maior'),
            chip('arte-limpa', '🚫 Limpar hexágono', 'Tira as artes automáticas e as colocadas à mão do hexágono (clique ou arraste)'),
            chip('arte-restaura', '♻ Restaurar', 'Devolve as artes automáticas a um hexágono'),
            chip('arte-vila', '🏰 Ilustrar local', 'Clique num hexágono que tem um local para desenhar a vila/cidade em cima do mapa')),
          h('div', { class: 'ed-grupo' },
            h('button', { type: 'button', class: 'btn pequeno', disabled: !podeD, title: 'Desfaz a última ação (Ctrl+Z)', onClick: () => desfazer(ed) }, '↶ Desfazer' + (podeD ? ' (' + ed.arteHist.length + ')' : '')),
            h('button', { type: 'button', class: 'btn pequeno', disabled: !podeR, title: 'Refaz o que você desfez (Ctrl+Y)', onClick: () => refazerAcao(ed) }, '↷ Refazer'),
            h('button', { type: 'button', class: 'btn pequeno', disabled: !podeD, title: 'Volta a arte do mapa para como estava quando você abriu o editor', onClick: () => voltarAoInicio(ed) }, '⏮ Cancelar tudo desta edição')),
          h('div', { class: 'ed-grupo' },
            h('label', { class: 'ed-pincel', title: 'Tamanho da arte que será colocada (100 = normal)' }, 'Tamanho ', deslizador(40, 250, ed.arteEsc || 100, 100, '%', (v) => { ed.arteEsc = v; })),
            h('label', { class: 'ed-pincel', title: 'Tamanho da área apagada pela borracha (1 = só a arte clicada)' }, 'Borracha ', deslizador(1, 8, ed.arteBorr || 1, 1, '', (v) => { ed.arteBorr = v; })),
            h('label', { class: 'ed-pincel' }, h('input', { type: 'checkbox', checked: ed.arteVar !== false, onChange: (e) => { ed.arteVar = e.target.checked; } }), ' variar tamanho e espelhar'),
            h('button', { type: 'button', class: 'btn pequeno', onClick: () => abrirBiblioteca() }, '🖼 Biblioteca…')),
          h('small', { class: 'ed-dica' }, '🧭 Para mover o mapa: segure a tecla Espaço e arraste (ou arraste com o botão do meio do mouse). A roda do mouse dá zoom.')),
      ];
    }

    // câmera mexeu: se saiu da área desenhada, redesenha (com um pequeno atraso)
    let espera = 0;
    const vigia = new MutationObserver(() => {
      if (!ativo() || !area) return;
      const v = svg.viewBox.baseVal;
      const d = vistaDes;
      const vivoMudou = ctx.vis().viva && !ctx.editor() && (!d || Math.abs(v.x - d.x) > d.w * 0.15 || Math.abs(v.y - d.y) > d.h * 0.15 || v.width > d.w * 1.2 || v.width < d.w * 0.8);
      const ok = !vivoMudou && v.x >= area.x0 + v.width * 0.1 && v.y >= area.y0 + v.height * 0.1 && v.x + v.width <= area.x1 - v.width * 0.1 && v.y + v.height <= area.y1 - v.height * 0.1;
      const grande = v.width > (area.x1 - area.x0) / 1.2 * 1.05; // deu zoom para fora
      if (ok && !grande) return;
      clearTimeout(espera);
      espera = setTimeout(() => { if (svg.isConnected) desenhar(); }, 90);
    });
    vigia.observe(svg, { attributes: true, attributeFilter: ['viewBox'] });
    const inst = { g, desenhar, agendar, camada, redesenharViva, parar: vivoParar, cobre, solta, aoPressionar, aoMover, aoSoltar, abaEditor, janelaLocal, desfazer, refazerAcao, mp: ctx.mp, camp: ctx.camp, ativo, arte, salvar: () => ctx.salvar(), refazer: () => ctx.refazerHexes(), ativarEstilo: () => ctx.ativarEstilo() };
    atual = inst;
    return inst;
  }

  // ---------- janela da Biblioteca de artes ----------
  async function abrirBiblioteca() {
    const I = atual;
    if (!I) return;
    const camp = I.camp;
    const lista = bibDe(camp);
    const A = I.arte();
    const TERR_RAPIDOS = ['planicie', 'floresta', 'colina', 'montanha', 'deserto', 'pantano', 'neve', 'vulcao', 'praia'];
    const corpo = h('div', { class: 'ilus-bib' });
    const muda = () => { I.salvar(); I.refazer(); };
    const arq = h('input', { type: 'file', accept: 'image/png,image/webp,image/*', multiple: true, hidden: true });
    arq.addEventListener('change', async () => {
      const fs = [...arq.files];
      arq.value = '';
      let ok = 0;
      for (const f of fs) {
        if (lista.length >= MAX_BIB) { RPG.toast('A biblioteca já está cheia (' + MAX_BIB + ' artes).'); break; }
        try {
          const r = await lerArquivo(f);
          const nome = nomeDeArquivo(f);
          const cat = chuteCat(nome, r.w, r.h);
          lista.push({ id: RPG.uid(), nome, img: r.img, w: r.w, h: r.h, cat, terrenos: [...CATS[cat].terr], escala: 100 });
          ok++;
        } catch (e) { RPG.toast('Não consegui abrir “' + f.name + '”.'); }
      }
      if (ok) {
        if (!I.ativo()) { I.ativarEstilo(); RPG.toast('Mapa mudado para o estilo 🖼 Ilustrado para mostrar suas artes.'); }
        muda(); desenhar();
      }
    });
    function desenhar() {
      const tt = RPG.terrenos();
      corpo.replaceChildren(
        !I.ativo() ? h('div', { class: 'ilus-aviso' }, '⚠ O mapa está num estilo que não mostra artes. ', h('button', { type: 'button', class: 'btn pequeno', onClick: () => { I.ativarEstilo(); desenhar(); } }, 'Ativar o estilo Ilustrado')) : null,
        h('p', { class: 'dica' }, 'Use PNGs com fundo transparente (árvores, pinheiros, montanhas, vilas). Cada arte aparece sozinha nos terrenos marcados e você também pode colocá-la à mão no 🛠 Modo editor > 🖼 Arte.'),
        h('div', { class: 'ilus-topo' },
          h('button', { type: 'button', class: 'btn pequeno primario', onClick: () => arq.click() }, '➕ Adicionar PNG(s)'),
          h('label', { title: 'Liga/desliga o espalhamento automático neste mapa' }, h('input', { type: 'checkbox', checked: A.auto, onChange: (e) => { A.auto = e.target.checked; muda(); } }), ' espalhar sozinhas neste mapa'),
          h('label', {}, 'Densidade ', deslizador(10, 300, A.dens, 100, '%', (v) => { A.dens = v; muda(); })),
          h('label', {}, 'Tamanho geral ', deslizador(40, 250, A.esc, 100, '%', (v) => { A.esc = v; muda(); }))),
        ...(lista.length ? lista.map((a) => h('div', { class: 'ilus-card' },
          h('div', { class: 'ilus-prev' }, h('img', { src: a.img, alt: a.nome })),
          h('div', { class: 'ilus-info' },
            h('div', { class: 'ilus-lin' },
              h('input', { type: 'text', value: a.nome, maxlength: 40, 'aria-label': 'Nome da arte', onChange: (e) => { a.nome = e.target.value.trim().slice(0, 40) || 'Arte'; muda(); } }),
              h('select', { class: 'sel', 'aria-label': 'Categoria', onChange: (e) => { a.cat = e.target.value; a.terrenos = [...CATS[a.cat].terr]; muda(); desenhar(); } }, ...Object.entries(CATS).map(([v, c]) => h('option', { value: v, selected: a.cat === v }, c.nome))),
              h('button', { type: 'button', class: 'btn-mini', title: 'Excluir esta arte (as colocadas à mão somem junto)', 'aria-label': 'Excluir', onClick: async () => {
                if (!(await RPG.confirmar(`Excluir “${a.nome}” da biblioteca? As artes colocadas à mão com ela somem do mapa.`))) return;
                lista.splice(lista.indexOf(a), 1);
                for (const mp of [camp.mapa, ...(camp.pilhaMapa || []).map((x) => x.mapa)]) if (mp && mp.arte) { mp.arte.colocados = (mp.arte.colocados || []).filter((c) => c.a !== a.id); for (const [k, l] of Object.entries(mp.arte.locais || {})) if (l.a === a.id) delete mp.arte.locais[k]; }
                muda(); desenhar();
              } }, '✕')),
            h('label', { class: 'ilus-lin' }, 'Tamanho desta arte ', deslizador(30, 300, a.escala, 100, '%', (v) => { a.escala = v; muda(); })),
            h('div', { class: 'ilus-terr' }, h('small', {}, 'Aparece sozinha em:'), ...TERR_RAPIDOS.filter((t) => tt[t]).map((t) => h('button', { type: 'button', class: 'menu-ctx-chip' + (a.terrenos.includes(t) ? ' ativo' : ''), onClick: () => { a.terrenos = a.terrenos.includes(t) ? a.terrenos.filter((x) => x !== t) : [...a.terrenos, t]; muda(); desenhar(); } }, (a.terrenos.includes(t) ? '✓ ' : '') + tt[t].nome)),
              h('details', {}, h('summary', {}, 'outros terrenos'), h('div', { class: 'ilus-terr' }, ...Object.entries(tt).filter(([t]) => !TERR_RAPIDOS.includes(t)).map(([t, v]) => h('button', { type: 'button', class: 'menu-ctx-chip' + (a.terrenos.includes(t) ? ' ativo' : ''), onClick: () => { a.terrenos = a.terrenos.includes(t) ? a.terrenos.filter((x) => x !== t) : [...a.terrenos, t]; muda(); desenhar(); } }, (a.terrenos.includes(t) ? '✓ ' : '') + v.nome))))))))
          : [h('p', { class: 'vazio' }, 'Nenhuma arte ainda. Clique em “Adicionar PNG(s)”.')]),
        arq);
    }
    desenhar();
    RPG.modal({ titulo: '🖼 Biblioteca de artes do mapa', corpo, botoes: [{ texto: 'Fechar', tipo: 'primario', onClick: () => { I.refazer(); } }] });
  }

  RPG.mapaIlus = { deslizador, criar, normalizarBib, normalizarArte, abrirBiblioteca, CATS, DENS };
})();
