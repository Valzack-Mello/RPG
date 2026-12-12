// Ferramentas pequenas usadas pelo programa todo.
(function () {
  const RPG = (window.RPG = window.RPG || {});

  RPG.uid = () => Math.random().toString(36).slice(2, 10);

  // Normaliza texto para comparar nomes sem ligar para acento/maiuscula/espaco
  RPG.norm = (s) =>
    String(s == null ? '' : s)
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .trim()
      .toLowerCase();

  // h('div', {class:'x'}, filhos...) cria um elemento HTML
  RPG.h = function (tag, attrs, ...filhos) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') {
        for (const [p, val] of Object.entries(v)) {
          if (p.includes('-')) el.style.setProperty(p, val);
          else el.style[p] = val;
        }
      } else if (k.startsWith('on') && typeof v === 'function') {
        el.addEventListener(k.slice(2).toLowerCase(), v);
      } else if (k === 'value' || k === 'checked' || k === 'disabled') {
        el[k] = v;
      } else el.setAttribute(k, v === true ? '' : v);
    }
    for (const f of filhos.flat(Infinity)) {
      if (f == null || f === false) continue;
      el.append(f.nodeType ? f : document.createTextNode(String(f)));
    }
    return el;
  };

  RPG.autosize = (el) => {
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + 2 + 'px';
  };

  RPG.toast = (msg) => {
    const t = RPG.h('div', { class: 'toast', role: 'status' }, msg);
    document.body.append(t);
    setTimeout(() => t.classList.add('some'), 2400);
    setTimeout(() => t.remove(), 3000);
  };

  // Notificação no canto da tela com a lista do que mudou: itens = [{ titulo, linhas: [...] }]
  RPG.notificar = (titulo, itens, ms = 12000) => {
    const { h } = RPG;
    let pilha = document.querySelector('.notifs');
    if (!pilha) {
      pilha = h('div', { class: 'notifs', 'aria-live': 'polite' });
      document.body.append(pilha);
    }
    let tempo;
    const fechar = () => {
      clearTimeout(tempo);
      card.classList.add('some');
      setTimeout(() => card.remove(), 250);
    };
    const card = h(
      'div',
      { class: 'notif', role: 'status' },
      h('div', { class: 'notif-cab' }, h('strong', {}, titulo), h('button', { type: 'button', class: 'notif-x', 'aria-label': 'Fechar notificação', onClick: fechar }, '✕')),
      h(
        'div',
        { class: 'notif-corpo' },
        itens.map((i) => h('div', { class: 'notif-item' }, h('div', { class: 'notif-t' }, i.titulo), (i.linhas || []).map((t) => h('div', { class: 'notif-l' }, t))))
      )
    );
    pilha.append(card);
    tempo = setTimeout(fechar, ms);
    card.addEventListener('mouseenter', () => clearTimeout(tempo));
    card.addEventListener('mouseleave', () => (tempo = setTimeout(fechar, 5000)));
    return fechar;
  };

  RPG.modal = function ({ titulo, corpo, botoes = [], aoFechar, classe }) {
    const { h } = RPG;
    const fechar = () => {
      fundo.remove();
      document.removeEventListener('keydown', tecla);
      if (aoFechar) aoFechar();
    };
    const tecla = (e) => {
      if (e.key === 'Escape') fechar();
    };
    const caixa = h(
      'div',
      { class: 'modal' + (classe ? ' ' + classe : ''), role: 'dialog', 'aria-modal': 'true' },
      h('h2', {}, titulo),
      h('div', { class: 'modal-corpo' }, corpo),
      botoes.length
        ? h(
            'div',
            { class: 'modal-botoes' },
            botoes.map((b) =>
              h(
                'button',
                {
                  class: 'btn ' + (b.tipo || ''),
                  type: 'button',
                  onClick: () => {
                    fechar();
                    if (b.onClick) b.onClick();
                  },
                },
                b.texto
              )
            )
          )
        : null
    );
    const fundo = h(
      'div',
      {
        class: 'modal-fundo',
        onMouseDown: (e) => {
          if (e.target === fundo) fechar();
        },
      },
      caixa
    );
    document.body.append(fundo);
    document.addEventListener('keydown', tecla);
    return fechar;
  };

  // moeda da campanha (nome e símbolo configuráveis): nome = "Ouro", nl = "ouro", s = "🪙"
  RPG.moeda = (cod) => {
    if (cod === 'mg') return { nome: 'Moedas da Guilda', nl: 'M.G.', s: '🏅', campo: 'mg' };
    const c = RPG.getCamp && RPG.getCamp();
    const m = (c && c.config && c.config.moeda) || {};
    const nome = m.nome || 'Ouro';
    return { nome, nl: nome.toLowerCase(), s: m.simbolo || '🪙', campo: 'ouro' };
  };
  // patentes de uma guilda (cada guilda tem a sua escada). Sobem pelas M.G. GANHAS em missões dela (ficha.guildas[id]); gastar não faz descer
  RPG.PATENTES_PADRAO = [['Recruta', 0], ['Sombra', 30], ['Lâmina', 100], ['Mestre', 250]];
  // 1.107 — personagens (NPCs): estados civis, níveis de afeto, presentes, fala por estado
  RPG.ESTADOS_CIVIS = ['Solteiro', 'Namorando', 'Noivo', 'Casado', 'Viúvo', 'Separado'];
  RPG.ESTADOS_PAR = ['Namorando', 'Noivo', 'Casado']; // estados que têm um parceiro
  RPG.AFETO_PADRAO = [['Desconhecido', 0], ['Conhecido', 10], ['Amigo', 30], ['Próximo', 60], ['Confidente', 100]];
  RPG.PRESENTES = [['ama', '💖 Ama', 20], ['gosta', '🙂 Gosta', 8], ['naogosta', '😒 Não gosta', -5], ['odeia', '🤢 Odeia', -15]];
  RPG.afetoNiveis = (ent) => (ent && Array.isArray(ent.niveisAfeto) && ent.niveisAfeto.length ? ent.niveisAfeto : RPG.AFETO_PADRAO.map(([nome, pts], i) => ({ id: 'a' + i, nome, pts })));
  RPG.falaNpc = (ent, rel) => {
    if (!ent) return '';
    const base = ent.falas ? ent.falas[rel] || '' : '';
    if (rel === 'Inimigo') return base;
    return (ent.falasEstado && ent.estadoCivil && ent.falasEstado[ent.estadoCivil]) || base;
  };
  RPG.guildaPatentes = (ent) => (ent && Array.isArray(ent.patentes) && ent.patentes.length ? ent.patentes : RPG.PATENTES_PADRAO.map(([nome, mg], i) => ({ id: 'p' + i, nome, mg })));
  RPG.guildaGanho = (f, id) => Math.max(0, Number(f && f.guildas && f.guildas[id]) || 0);
  RPG.guildaPatente = (ent, f) => {
    const l = RPG.guildaPatentes(ent).slice().sort((a, b) => a.mg - b.mg);
    const ganho = RPG.guildaGanho(f, ent && ent.id);
    let i = 0;
    l.forEach((p, k) => { if (ganho >= p.mg) i = k; });
    const prox = l[i + 1] || null;
    return { atual: l[i], ganho, prox, falta: prox ? prox.mg - ganho : 0 };
  };
  RPG.guildaAlcancou = (ent, f, idReq) => {
    if (!idReq) return true;
    const req = RPG.guildaPatentes(ent).find((p) => p.id === idReq);
    return !req || RPG.guildaGanho(f, ent && ent.id) >= req.mg;
  };
  // configuração da campanha: raças/origem, vocabulário e terrenos
  RPG.cfg = () => RPG.modelo.normalizarConfig((RPG.getCamp && RPG.getCamp() || {}).config);
  RPG.origem = () => RPG.cfg().origem;
  RPG.vocab = () => RPG.cfg().vocab;
  RPG.terrenos = () => RPG.cfg().terrenos;
  RPG.confirmar = (msg, textoOk = 'Confirmar') =>
    new Promise((res) => {
      RPG.modal({
        titulo: 'Tem certeza?',
        corpo: RPG.h('p', {}, msg),
        botoes: [
          { texto: 'Cancelar', onClick: () => res(false) },
          { texto: textoOk, tipo: 'perigo', onClick: () => res(true) },
        ],
      });
    });

  // ---------- imagens: duas versões, para nunca perder qualidade ----------
  // "imagem" = versão de exibição (até RPG.IMG_VIS px no lado maior): é a que aparece nos cards e na Batalha.
  // "imagemOrig" = o original em alta (até RPG.IMG_ORIG px): fica guardado só para recortar/editar de novo.
  // Encolher de uma vez só uma imagem grande dentro do card gera serrilhado/granulado; por isso a versão de exibição
  // tem tamanho próximo do que é mostrado e é reduzida por etapas (metade por vez) com suavização de alta qualidade.
  RPG.IMG_VIS = 1024;
  RPG.IMG_ORIG = 2400;
  RPG.carregarImg = (src) => new Promise((ok, erro) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => erro(new Error('imagem inválida')); im.src = src; });
  // Lanczos-3 (o mesmo filtro dos editores de imagem): reduz com nitidez e sem serrilhado. Devolve um canvas w×h.
  RPG.lanczos = (origem, w, h) => {
    const sw = origem.naturalWidth || origem.width, sh = origem.naturalHeight || origem.height;
    const cv = document.createElement('canvas'); cv.width = sw; cv.height = sh;
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.drawImage(origem, 0, 0);
    const src = g.getImageData(0, 0, sw, sh).data;
    const A = 3;
    const L = (x) => { if (x === 0) return 1; if (x <= -A || x >= A) return 0; const px = Math.PI * x; return (A * Math.sin(px) * Math.sin(px / A)) / (px * px); };
    const pesos = (n0, n1) => { // para cada pixel de saída: primeiro índice e lista de pesos
      const esc = n1 / n0, s = Math.max(1, 1 / esc), raio = A * s, out = new Array(n1);
      for (let o = 0; o < n1; o++) {
        const c = (o + 0.5) / esc - 0.5;
        const ini = Math.max(0, Math.ceil(c - raio)), fim = Math.min(n0 - 1, Math.floor(c + raio));
        const ws = new Float32Array(fim - ini + 1); let soma = 0;
        for (let i = ini; i <= fim; i++) { const v = L((i - c) / s); ws[i - ini] = v; soma += v; }
        if (soma) for (let k = 0; k < ws.length; k++) ws[k] /= soma;
        out[o] = { ini, ws };
      }
      return out;
    };
    const px = pesos(sw, w), py = pesos(sh, h);
    const tmp = new Float32Array(w * sh * 3);
    for (let y = 0; y < sh; y++) {
      const lin = y * sw * 4;
      for (let x = 0; x < w; x++) {
        const { ini, ws } = px[x]; let r = 0, gg = 0, b = 0;
        for (let k = 0; k < ws.length; k++) { const i = lin + (ini + k) * 4, wt = ws[k]; r += src[i] * wt; gg += src[i + 1] * wt; b += src[i + 2] * wt; }
        const t = (y * w + x) * 3; tmp[t] = r; tmp[t + 1] = gg; tmp[t + 2] = b;
      }
    }
    const out = document.createElement('canvas'); out.width = w; out.height = h;
    const og = out.getContext('2d'); const img = og.createImageData(w, h); const d = img.data;
    const cl = (v) => (v < 0 ? 0 : v > 255 ? 255 : v + 0.5);
    for (let y = 0; y < h; y++) {
      const { ini, ws } = py[y];
      for (let x = 0; x < w; x++) {
        let r = 0, gg = 0, b = 0;
        for (let k = 0; k < ws.length; k++) { const t = ((ini + k) * w + x) * 3, wt = ws[k]; r += tmp[t] * wt; gg += tmp[t + 1] * wt; b += tmp[t + 2] * wt; }
        const o = (y * w + x) * 4; d[o] = cl(r); d[o + 1] = cl(gg); d[o + 2] = cl(b); d[o + 3] = 255;
      }
    }
    og.putImageData(img, 0, 0);
    return out;
  };
  // devolve um canvas w×h; origem pode ser Image ou canvas. Reduções grandes: metade por vez até ficar perto, depois Lanczos.
  RPG.reduzirImagem = (origem, w, h) => {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    let atual = origem;
    let cw = origem.naturalWidth || origem.width, ch = origem.naturalHeight || origem.height;
    while (cw >= w * 3 && ch >= h * 3) {
      const nw = Math.round(cw / 2), nh = Math.round(ch / 2);
      const c = document.createElement('canvas'); c.width = nw; c.height = nh;
      const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(atual, 0, 0, nw, nh);
      atual = c; cw = nw; ch = nh;
    }
    if (cw > w || ch > h) return RPG.lanczos(atual, w, h);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(atual, 0, 0, w, h);
    return c;
  };
  RPG.imagemReduzidaDe = (im, max) => {
    const e = Math.min(1, max / Math.max(im.naturalWidth || im.width, im.naturalHeight || im.height));
    return RPG.reduzirImagem(im, (im.naturalWidth || im.width) * e, (im.naturalHeight || im.height) * e).toDataURL('image/jpeg', 0.95);
  };
  // arquivo -> { imagem (exibição), orig (alta, ou null se a imagem já é pequena) }
  RPG.importarImagem = async (file, maxVis = RPG.IMG_VIS, maxOrig = RPG.IMG_ORIG) => {
    const url = URL.createObjectURL(file);
    try {
      const im = await RPG.carregarImg(url);
      const lado = Math.max(im.naturalWidth, im.naturalHeight);
      return { imagem: RPG.imagemReduzidaDe(im, maxVis), orig: lado > maxVis * 1.15 ? RPG.imagemReduzidaDe(im, maxOrig) : null };
    } finally { URL.revokeObjectURL(url); }
  };
  // 1.87 — imagem do holograma: reduz mantendo o fundo transparente (WebP guarda o canal alfa; o JPEG não guarda)
  RPG.importarHolograma = async (file, max = 1100) => {
    const url = URL.createObjectURL(file);
    try {
      const im = await RPG.carregarImg(url);
      let cw = im.naturalWidth, ch = im.naturalHeight, atual = im;
      const e = Math.min(1, max / Math.max(cw, ch));
      const w = Math.max(1, Math.round(cw * e)), hh = Math.max(1, Math.round(ch * e));
      while (cw >= w * 2 && ch >= hh * 2) { // reduz de metade em metade (mais nítido)
        const nw = Math.round(cw / 2), nh = Math.round(ch / 2);
        const c = document.createElement('canvas'); c.width = nw; c.height = nh;
        const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(atual, 0, 0, nw, nh);
        atual = c; cw = nw; ch = nh;
      }
      const c = document.createElement('canvas'); c.width = w; c.height = hh;
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(atual, 0, 0, w, hh);
      return c.toDataURL('image/webp', 0.92);
    } finally { URL.revokeObjectURL(url); }
  };
  // compatível com o que já existia: só a versão de exibição
  RPG.imagemParaDataUrl = async (file, max = RPG.IMG_VIS) => (await RPG.importarImagem(file, max)).imagem;
  // guarda o resultado de importarImagem num objeto (entrada, criatura, ataque, ficha)
  RPG.aplicarImagem = (alvo, r) => { alvo.imagem = r.imagem; if (r.orig) alvo.imagemOrig = r.orig; else delete alvo.imagemOrig; };
  // ---------- afinador: cada imagem na tela vira uma miniatura Lanczos do tamanho EXATO em que aparece ----------
  // O navegador encolhe imagens de forma rápida e borrada. Aqui, depois que a tela é desenhada, medimos o espaço de cada imagem
  // (em pixels reais do monitor) e trocamos por uma miniatura feita com Lanczos. A imagem salva não é tocada.
  RPG.iniciarAfinador = () => {
    const orig = new WeakMap(); // elemento -> imagem (data:) original
    const imgs = new Map(); // data: -> Promise<Image>
    const thumbs = new Map(); // data: + '|' + lado -> Promise<blob: url>
    const URL_RE = /url\((["']?)(data:image\/[^"')]+)\1\)/;
    const carrega = (src) => { if (!imgs.has(src)) imgs.set(src, RPG.carregarImg(src)); return imgs.get(src); };
    // miniatura com as dimensões EXATAS em pixels do monitor (assim o navegador mostra 1 para 1, sem reamostrar de novo)
    // PNG/WebP com transparência (ex.: PNG do demônio, do dono da loja): reduz mantendo o canal alfa (o Lanczos não guarda alfa)
    const temAlfa = (im) => {
      const c = document.createElement('canvas'); c.width = c.height = 48;
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 48, 48);
      const d = g.getImageData(0, 0, 48, 48).data;
      for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return true;
      return false;
    };
    const reduzAlfa = (im, w, h) => {
      let atual = im, cw = im.naturalWidth || im.width, ch = im.naturalHeight || im.height;
      while (cw >= w * 2 && ch >= h * 2) {
        const nw = Math.round(cw / 2), nh = Math.round(ch / 2);
        const c = document.createElement('canvas'); c.width = nw; c.height = nh;
        const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(atual, 0, 0, nw, nh);
        atual = c; cw = nw; ch = nh;
      }
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(atual, 0, 0, w, h);
      return c;
    };
    const miniatura = (src, w, h) => {
      const k = src.length + '|' + src.slice(-64) + '|' + w + 'x' + h;
      if (!thumbs.has(k)) thumbs.set(k, carrega(src).then((im) => {
        const alfa = /^data:image\/(png|webp)/.test(src) && temAlfa(im);
        const cv = alfa ? reduzAlfa(im, w, h) : RPG.reduzirImagem(im, w, h);
        return new Promise((ok) => cv.toBlob((bl) => ok(URL.createObjectURL(bl)), alfa ? 'image/webp' : 'image/jpeg', 0.95));
      }));
      return thumbs.get(k);
    };
    const tenta = async (el, vez = 0) => {
      try {
        if (!el.isConnected) return;
        const dpr = window.devicePixelRatio || 1;
        const ehImg = el.tagName === 'IMG';
        const cs = getComputedStyle(el);
        let src = null;
        if (ehImg) { const a = el.getAttribute('src') || ''; src = a.startsWith('data:image/') ? a : orig.get(el) || null; }
        else { const m = URL_RE.exec(el.style.backgroundImage || ''); src = m ? m[2] : orig.get(el) || null; }
        if (!src) return;
        const bw = el.offsetWidth, bh = el.offsetHeight;
        if (!bw || !bh) { if (vez < 4) setTimeout(() => tenta(el, vez + 1), 350); return; }
        const im = await carrega(src);
        const iw = im.naturalWidth, ih = im.naturalHeight;
        let modo = ehImg ? cs.objectFit : cs.backgroundSize;
        let esc;
        if (modo === 'contain' || modo === 'scale-down') esc = Math.min(bw / iw, bh / ih);
        else if (modo === 'cover' || modo === 'fill' || modo === 'none' || ehImg) esc = Math.max(bw / iw, bh / ih);
        else return; // tamanhos especiais: deixa como está
        let tw = Math.max(16, Math.round(iw * esc * dpr)), th = Math.max(16, Math.round(ih * esc * dpr));
        // imagem centralizada na caixa: se a sobra for ímpar, cai em meio pixel e fica borrada; ajusta 1 px para a sobra ser par
        const BW = Math.round(bw * dpr), BH = Math.round(bh * dpr);
        if (Math.abs(tw - BW) % 2) tw += 1;
        if (Math.abs(th - BH) % 2) th += 1;
        const usar = tw >= iw * 0.9 ? src : await miniatura(src, tw, th);
        if (!el.isConnected) return;
        if (ehImg) {
          if (el.getAttribute('src') === src || orig.get(el) === src) { if (el.getAttribute('src') !== usar) { orig.set(el, src); el.setAttribute('src', usar); } }
        } else {
          const atual = el.style.backgroundImage || '';
          const alvo = atual.replace(/url\((["']?)(data:image\/[^"')]+|blob:[^"')]+)\1\)/, 'url("' + usar + '")');
          if (alvo !== atual) { orig.set(el, src); el.style.backgroundImage = alvo; }
        }
        el.dataset.fino = '1';
      } catch (e) { /* fica com a imagem normal */ }
    };
    let fila = new Set(), agendado = false;
    const agenda = (el) => { fila.add(el); if (!agendado) { agendado = true; requestAnimationFrame(() => requestAnimationFrame(() => { const l = [...fila]; fila = new Set(); agendado = false; l.forEach((x) => tenta(x)); })); } };
    const SEL = '[style*="data:image"], img[src^="data:image"], [data-fino]';
    const varre = (no) => { if (no.nodeType !== 1) return; if (no.matches(SEL)) agenda(no); no.querySelectorAll(SEL).forEach(agenda); };
    new MutationObserver((ms) => {
      for (const m of ms) {
        if (m.type === 'childList') m.addedNodes.forEach(varre);
        else if (m.target.nodeType === 1 && (m.attributeName === 'src' ? /^data:image\//.test(m.target.getAttribute('src') || '') : /data:image/.test(m.target.getAttribute('style') || ''))) agenda(m.target);
      }
    }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'src'] });
    let t = null;
    window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => varre(document.body), 250); });
    varre(document.body);
  };
  // Imagens guardadas grandes demais (versões antigas) viram: original em alta + versão de exibição do tamanho certo
  RPG.migrarImagens = async (raiz) => {
    let n = 0;
    const achados = [];
    const anda = (o, k) => {
      if (!o || typeof o !== 'object' || k === 'butim') return;
      if (Array.isArray(o)) { o.forEach((x) => anda(x, '')); return; }
      if (typeof o.imagem === 'string' && o.imagem.startsWith('data:image/')) achados.push(o);
      Object.keys(o).forEach((kk) => { if (kk !== 'imagem' && kk !== 'imagemOrig') anda(o[kk], kk); });
    };
    anda(raiz, '');
    for (const o of achados) {
      try {
        if (o.imagem.length < 90000) continue; // pequena: nem precisa carregar
        const im = await RPG.carregarImg(o.imagem);
        if (Math.max(im.naturalWidth, im.naturalHeight) <= RPG.IMG_VIS * 1.5) continue;
        if (!o.imagemOrig) o.imagemOrig = Math.max(im.naturalWidth, im.naturalHeight) > RPG.IMG_ORIG ? RPG.imagemReduzidaDe(im, RPG.IMG_ORIG) : o.imagem;
        o.imagem = RPG.imagemReduzidaDe(im, RPG.IMG_VIS);
        n++;
      } catch (e) { /* imagem que não abre fica como está */ }
    }
    return n;
  };

  // ---------- cor da ficha de cada personagem ----------
  const HEX = /^#[0-9a-f]{6}$/i;
  RPG.corFichaVars = (f) => {
    const c = (f && f.cor) || {};
    const v = [];
    if (HEX.test(c.a || '')) v.push(`--destaque:${c.a}`, `--destaque-fraco:color-mix(in srgb, ${c.a} 16%, transparent)`);
    if (HEX.test(c.t || '')) v.push(`--painel:color-mix(in srgb, #1c1f27 82%, ${c.t})`, `--painel-2:color-mix(in srgb, #232732 78%, ${c.t})`, `--borda:color-mix(in srgb, #2f3541 70%, ${c.t})`, `--fundo-ficha:color-mix(in srgb, #14161b 84%, ${c.t})`);
    return v.join(';');
  };
  // temas prontos (cor de destaque + tom dos quadros); valem para uma ficha ou para o programa todo
  RPG.TEMAS = [
    { id: 'ouro', nome: 'Ouro clássico', a: '#d6a24a', t: null },
    { id: 'azul', nome: 'Azul', a: '#3b9cff', t: '#1d4f7a' },
    { id: 'vermelho', nome: 'Vermelho', a: '#d8423f', t: '#7a1f2b' },
    { id: 'esmeralda', nome: 'Esmeralda', a: '#2fd3a0', t: '#14625a' },
    { id: 'violeta', nome: 'Violeta', a: '#9b6bff', t: '#55267a' },
    { id: 'fogo', nome: 'Âmbar', a: '#ff7a1c', t: '#8a3b12' },
    { id: 'ciano', nome: 'Ciano', a: '#3fe0ff', t: '#1d4f7a' },
    { id: 'prata', nome: 'Prata', a: '#c9c9d4', t: '#3a3f4a' },
  ];
  // tema do programa inteiro (as fichas com cor própria continuam com a delas)
  // Estilo BG3 (visual em pergaminho/ouro): ligado por padrão; dá para voltar ao clássico em 🎨 Tema
  RPG.estiloNome = () => { try { const v = localStorage.getItem('rpgsolo.estilo'); return v === 'classico' || v === 'bg3' ? v : 'sombrio'; } catch (e) { return 'sombrio'; } };
  RPG.estiloBG3 = () => RPG.estiloNome() !== 'classico';
  RPG.aplicarTemaGlobal = () => {
    let c = {};
    try { c = JSON.parse(localStorage.getItem('rpgsolo.tema') || '{}') || {}; } catch (e) { c = {}; }
    const raiz = document.documentElement;
    raiz.classList.toggle('estilo-bg3', RPG.estiloBG3());
    raiz.classList.toggle('estilo-sombrio', RPG.estiloNome() === 'sombrio');
    const css = RPG.corFichaVars({ cor: c });
    raiz.setAttribute('style', css);
    return c;
  };
  RPG.editarTemaGlobal = async () => {
    let atual = {};
    try { atual = JSON.parse(localStorage.getItem('rpgsolo.tema') || '{}') || {}; } catch (e) { atual = {}; }
    const { h } = RPG;
    const chk = h('label', { class: 'chk' }, 'Estilo visual: ', h('select', { class: 'sel', onChange: (e) => { try { localStorage.setItem('rpgsolo.estilo', e.target.value); } catch (x) { /* ok */ } RPG.aplicarTemaGlobal(); } },
      ...[['sombrio', 'Sombrio ornamentado'], ['bg3', 'BG3 (pergaminho e ouro)'], ['classico', 'Clássico']].map(([v, n]) => h('option', { value: v, selected: RPG.estiloNome() === v }, n))));
    const r = await RPG.editarCorFicha({ nome: 'Prévia', tituloModal: 'Tema do programa', extra: chk, dica: 'Vale para o programa todo. Cada ficha pode ter a sua própria cor (menu ⋯ da ficha), que prevalece sobre esta.', cor: atual }, (c) => document.documentElement.setAttribute('style', RPG.corFichaVars({ cor: c })));
    if (r === null) return RPG.aplicarTemaGlobal();
    try { localStorage.setItem('rpgsolo.tema', JSON.stringify(r)); } catch (e) { /* sem armazenamento */ }
    RPG.aplicarTemaGlobal();
  };
  RPG.PALETA_A = ['#d6a24a', '#e5484d', '#ff7a1c', '#e8c547', '#6fcf4a', '#2fd3a0', '#3fb7e8', '#4a7bff', '#9b6bff', '#e05cc4', '#c9c9d4', '#8b5a2b'];
  RPG.PALETA_T = ['#7a1f2b', '#8a3b12', '#7a6a12', '#1f5a2b', '#14625a', '#1d4f7a', '#2a2f7a', '#55267a', '#6a1f55', '#3a3f4a'];
  // abre o editor visual de cor; devolve {a, t} (cores) ou null se cancelar. Passar {} limpa.
  RPG.editarCorFicha = (f, aoVivo) =>
    new Promise((res) => {
      const { h } = RPG;
      const cor = { ...(f.cor || {}) };
      const previa = h('div', { class: 'cor-previa' },
        h('div', { class: 'cor-prev-nome' }, f.nome || 'Personagem'),
        h('div', { class: 'cor-prev-barra' }, ...[1, 1, 1, 0, 0].map((x) => h('i', { class: x ? 'on' : '' }))),
        h('div', { class: 'cor-prev-quadro' }, h('strong', {}, 'Quadro da ficha'), h('span', {}, 'Texto de exemplo')),
        h('button', { type: 'button', class: 'btn ativo' }, 'Botão de destaque'));
      const caixa = h('div', { class: 'cor-edit' });
      const ver = () => { previa.style.cssText = RPG.corFichaVars({ cor }); if (aoVivo) aoVivo(cor); };
      const sw = (lista, chave, vazio) => h('div', { class: 'cor-sw' },
        ...(vazio ? [h('button', { type: 'button', class: 'cor-bol vazio' + (!cor[chave] ? ' on' : ''), title: 'Padrão do programa', onClick: () => { delete cor[chave]; desenha(); } }, '∅')] : []),
        ...lista.map((c) => h('button', { type: 'button', class: 'cor-bol' + ((cor[chave] || '').toLowerCase() === c ? ' on' : ''), style: `background:${c}`, title: c, 'aria-label': c, onClick: () => { cor[chave] = c; desenha(); } })),
        h('input', { type: 'color', class: 'cor-pick', value: cor[chave] || lista[0], title: 'Escolher outra cor', onInput: (e) => { cor[chave] = e.target.value; ver(); } }));
      const desenha = () => { caixa.replaceChildren(
        h('div', { class: 'cor-t' }, 'Temas prontos'),
        h('div', { class: 'tema-prontos' }, ...RPG.TEMAS.map((t) => h('button', { type: 'button', class: 'tema-pronto' + ((cor.a || '').toLowerCase() === t.a ? ' on' : ''), onClick: () => { cor.a = t.a; if (t.t) cor.t = t.t; else delete cor.t; desenha(); } }, h('i', { style: `background:${t.a}` }), t.nome))),
        h('div', { class: 'cor-t' }, 'Cor de destaque ', h('small', {}, '(molduras, botões, números e títulos)')), sw(RPG.PALETA_A, 'a', true),
        h('div', { class: 'cor-t' }, 'Tom dos quadros ', h('small', {}, '(fundo dos quadros e da página da ficha)')), sw(RPG.PALETA_T, 't', true)); ver(); };
      desenha();
      RPG.modal({
        titulo: f.tituloModal || 'Cor da ficha de ' + (f.nome || 'personagem'),
        corpo: h('div', { class: 'cor-modal' }, previa, caixa, f.extra || null, h('p', { class: 'aj-dica' }, f.dica || 'Vale só para este personagem e é mostrado ao vivo atrás desta janela.')),
        botoes: [
          { texto: 'Cancelar', onClick: () => res(null) },
          { texto: 'Restaurar padrão', onClick: () => res({}) },
          { texto: 'Aplicar', tipo: 'primario', onClick: () => res({ ...cor }) },
        ],
        aoFechar: () => setTimeout(() => res(null), 0),
      });
    });

  // ---------- efeitos visuais de imagem (camadas animadas só de enfeite) ----------
  RPG.FX = [
    { k: 'chamas', n: '🔥 Chamas' }, { k: 'fumaca', n: '💨 Fumaça' }, { k: 'gelo', n: '❄️ Gelo' }, { k: 'raios', n: '⚡ Raios' }, { k: 'magia', n: '✨ Magia' },
    { k: 'veneno', n: '☣️ Veneno' }, { k: 'sangue', n: '🩸 Sangue' }, { k: 'sombra', n: '🌑 Sombras' }, { k: 'luz', n: '🌟 Luz sagrada' }, { k: 'chuva', n: '🌧️ Chuva' },
  ];
  RPG.fxLimpo = (l) => (Array.isArray(l) ? l : []).map((x) => ({ k: String((x && x.k) || ''), f: Math.max(1, Math.min(3, Math.round(Number(x && x.f) || 2))) })).filter((x, i, a) => RPG.FX.some((y) => y.k === x.k) && a.findIndex((z) => z.k === x.k) === i);
  // devolve as camadas (spans) para pôr dentro de um quadro com position:relative e overflow:hidden
  RPG.fxCamadas = (l) => RPG.fxLimpo(l).map((x) => RPG.h('span', { class: 'fxi fxi-' + x.k, style: `--f:${x.f}`, 'aria-hidden': 'true' }));

  // Ajustar o enquadramento de uma imagem: arrastar, zoom e giro. Devolve uma nova imagem já "cortada" (ou null se cancelar).
  RPG.ajustarImagem = (src, opc = {}) =>
    new Promise((res) => {
      const { h } = RPG;
      const max = opc.max || RPG.IMG_VIS;
      const ASP = { '3:4': [3, 4], '1:1': [1, 1], '4:3': [4, 3], '16:9': [16, 9], '9:16': [9, 16] };
      const img = new Image();
      img.onerror = () => { RPG.toast('Não consegui abrir essa imagem.'); res(null); };
      img.onload = () => {
        let asp = opc.aspecto && ASP[opc.aspecto] ? opc.aspecto : '3:4';
        const est = { z: 1, r: 0, x: 0, y: 0, fx: 1, fy: 1 };
        let fxs = RPG.fxLimpo(opc.fx);
        const VW = 320;
        const dim = () => { const [a, b] = ASP[asp]; return { W: a >= b ? VW : Math.round((VW * a) / b), H: a >= b ? Math.round((VW * b) / a) : VW }; };
        const base = () => { const { W, H } = dim(); const k = Math.max(W / img.naturalWidth, H / img.naturalHeight); return { k, w: img.naturalWidth * k, h: img.naturalHeight * k }; };
        const vista = h('div', { class: 'aj-vista' });
        const im = h('img', { class: 'aj-img', src, alt: '', draggable: 'false' });
        vista.append(im);
        const pos = () => {
          const { W, H } = dim(); const b = base();
          vista.style.width = W + 'px'; vista.style.height = H + 'px';
          im.style.width = b.w + 'px'; im.style.height = b.h + 'px';
          im.style.transform = `translate(calc(-50% + ${est.x}px), calc(-50% + ${est.y}px)) rotate(${est.r}deg) scale(${est.z * est.fx}, ${est.z * est.fy})`;
        };
        const zoom = h('input', { type: 'range', min: '0.2', max: '4', step: '0.01', value: '1', 'aria-label': 'Zoom', onInput: (e) => ((est.z = parseFloat(e.target.value)), pos()) });
        const giro = h('input', { type: 'range', min: '-180', max: '180', step: '1', value: '0', 'aria-label': 'Giro', onInput: (e) => ((est.r = parseInt(e.target.value, 10)), pos()) });
        const sync = () => { zoom.value = est.z; giro.value = est.r; pos(); };
        const gira90 = (d) => { est.r = ((((est.r + d + 180) % 360) + 360) % 360) - 180; sync(); };
        let arr = null;
        vista.addEventListener('pointerdown', (e) => { arr = { x: e.clientX, y: e.clientY, ox: est.x, oy: est.y }; vista.setPointerCapture(e.pointerId); vista.classList.add('arrastando'); });
        vista.addEventListener('pointermove', (e) => { if (!arr) return; est.x = arr.ox + (e.clientX - arr.x); est.y = arr.oy + (e.clientY - arr.y); pos(); });
        const solta = () => { arr = null; vista.classList.remove('arrastando'); };
        vista.addEventListener('pointerup', solta);
        vista.addEventListener('pointercancel', solta);
        vista.addEventListener('wheel', (e) => { e.preventDefault(); est.z = Math.max(0.2, Math.min(4, est.z * (e.deltaY < 0 ? 1.08 : 1 / 1.08))); sync(); }, { passive: false });
        const selAsp = h('select', { 'aria-label': 'Formato', onChange: (e) => { asp = e.target.value; pos(); } },
          ...Object.keys(ASP).map((k) => h('option', { value: k, selected: k === asp }, { '3:4': 'Retrato 3:4', '1:1': 'Quadrado', '4:3': 'Paisagem 4:3', '16:9': 'Panorâmico 16:9', '9:16': 'Vertical 9:16' }[k])));
        const reset = () => { est.z = 1; est.r = 0; est.x = 0; est.y = 0; est.fx = 1; est.fy = 1; sync(); };
        const exporta = () => {
          const { W, H } = dim(); const b = base();
          const esc = max / Math.max(W, H);
          const c = document.createElement('canvas');
          c.width = Math.round(W * esc); c.height = Math.round(H * esc);
          const g = c.getContext('2d');
          g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
          g.fillStyle = '#0f1115'; g.fillRect(0, 0, c.width, c.height);
          g.scale(esc, esc);
          g.translate(W / 2 + est.x, H / 2 + est.y);
          g.rotate((est.r * Math.PI) / 180);
          g.scale(est.z * est.fx, est.z * est.fy);
          // tamanho em que a imagem será desenhada na saída; se a origem for bem maior, reduz por etapas antes (sem serrilhado)
          const dw = b.w * esc * est.z * Math.abs(est.fx), dh = b.h * esc * est.z * Math.abs(est.fy);
          const fonte = img.naturalWidth > dw * 1.5 ? RPG.reduzirImagem(img, dw, dh) : img;
          g.drawImage(fonte, -b.w / 2, -b.h / 2, b.w, b.h);
          return c.toDataURL('image/jpeg', 0.95);
        };
        const camadasPrev = () => { vista.querySelectorAll('.fxi').forEach((e) => e.remove()); vista.append(...RPG.fxCamadas(fxs)); };
        const painelFx = opc.semFx ? null : (() => {
          const cx = h('div', { class: 'aj-fx' });
          const desenhaFx = () => {
            cx.replaceChildren(
              h('div', { class: 'aj-fx-t' }, '✨ Efeitos visuais ', h('small', {}, '(animados, só enfeite — a imagem em si não muda)')),
              h('div', { class: 'aj-fx-lista' }, ...RPG.FX.map((d) => { const on = fxs.find((x) => x.k === d.k); return h('button', { type: 'button', class: 'aj-fx-bt' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onClick: () => { if (on) fxs = fxs.filter((x) => x.k !== d.k); else fxs = [...fxs, { k: d.k, f: 2 }]; desenhaFx(); camadasPrev(); } }, d.n); })),
              fxs.length ? h('div', { class: 'aj-fx-forca' }, ...fxs.map((x) => h('label', { class: 'aj-linha' }, h('span', {}, 'Força: ' + RPG.FX.find((d) => d.k === x.k).n), h('input', { type: 'range', min: '1', max: '3', step: '1', value: String(x.f), onInput: (e) => { x.f = parseInt(e.target.value, 10); camadasPrev(); } })))) : null
            );
          };
          desenhaFx();
          return cx;
        })();
        camadasPrev();
        const linha = (rot, el) => h('label', { class: 'aj-linha' }, h('span', {}, rot), el);
        const corpo = h('div', { class: 'aj' },
          vista,
          h('p', { class: 'aj-dica' }, 'Arraste a imagem para mover. Use a roda do mouse ou o controle para dar zoom.'),
          linha('Formato', selAsp),
          linha('Zoom', zoom),
          linha('Giro', giro),
          h('div', { class: 'aj-btns' },
            h('button', { type: 'button', class: 'btn pequeno', onClick: () => gira90(-90) }, '⟲ 90°'),
            h('button', { type: 'button', class: 'btn pequeno', onClick: () => gira90(90) }, '⟳ 90°'),
            h('button', { type: 'button', class: 'btn pequeno', title: 'Espelhar na horizontal', onClick: () => { est.fx *= -1; pos(); } }, '↔ Espelhar'),
            h('button', { type: 'button', class: 'btn pequeno', title: 'Virar de cabeça para baixo', onClick: () => { est.fy *= -1; pos(); } }, '↕ Inverter'),
            h('button', { type: 'button', class: 'btn pequeno', onClick: reset }, 'Voltar ao início')),
          painelFx);
        pos();
        RPG.modal({
          titulo: opc.titulo || 'Ajustar imagem',
          corpo,
          botoes: [{ texto: 'Cancelar', onClick: () => res(null) }, { texto: 'Aplicar', tipo: 'primario', onClick: () => res(opc.objeto ? { img: exporta(), fx: RPG.fxLimpo(fxs) } : exporta()) }],
          aoFechar: () => setTimeout(() => res(null), 0), // 'Aplicar' resolve antes (o fechar roda primeiro)
        });
      };
      img.src = src;
    });
})();
