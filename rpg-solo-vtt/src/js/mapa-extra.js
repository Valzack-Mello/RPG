// Extras do mapa (0.74): ambiente e estações, fogueira, sons, mapas em camadas, imagem de fundo, diário de viagem e exportar imagem.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h } = RPG;

  const ESTACOES = {
    primavera: { nome: '🌸 Primavera', comida: 1.2, agua: 1.2, dica: 'Flores e chuva leve: mais comida e água para colher.' },
    verao: { nome: '☀️ Verão', comida: 1.3, agua: 0.7, dica: 'Muita comida, mas a água é mais rara.' },
    outono: { nome: '🍂 Outono', comida: 1.5, agua: 1, dica: 'Época de colheita: bem mais comida disponível.' },
    inverno: { nome: '❄️ Inverno', comida: 0.4, agua: 1, dica: 'Comida escassa: bem menos achados de comida.' },
  };
  const ORDEM = ['primavera', 'verao', 'outono', 'inverno'];
  // estação em vigor no mapa atual ('' = desligado)
  function estacaoDe(camp) {
    const mp = camp && camp.mapa;
    if (!mp || !mp.estacao) return '';
    if (mp.estacao !== 'auto') return mp.estacao;
    const dias = mp.estDias || 30;
    return ORDEM[Math.floor((Math.max(1, camp.relogio.dia) - 1) / dias) % 4];
  }
  const camAtual = () => (RPG.getCamp ? RPG.getCamp() : null);
  const fatorComida = () => { const e = ESTACOES[estacaoDe(camAtual())]; return e ? e.comida : 1; };
  const fatorAgua = () => { const e = ESTACOES[estacaoDe(camAtual())]; return e ? e.agua : 1; };

  // ----- diário automático da viagem -----
  const ST0 = () => ({ passos: 0, min: 0, comida: 0, agua: 0, gComida: 0, gAgua: 0, descansos: 0, horasDescanso: 0, encontros: 0, achados: 0, faltas: 0 });
  // `n` (opcional) soma números ao resumo do dia: { min, comida, agua, gComida, gAgua, horasDescanso, faltas }
  function reg(camp, k, t, n) {
    const mp = camp && camp.mapa;
    if (!mp || !camp.relogio) return;
    mp.vjLog = mp.vjLog || [];
    const dia = camp.relogio.dia;
    let d = mp.vjLog[mp.vjLog.length - 1];
    if (!d || d.dia !== dia) {
      d = { dia, linhas: [], st: ST0() };
      mp.vjLog.push(d);
      if (mp.vjLog.length > 60) mp.vjLog.shift();
    }
    d.st = { ...ST0(), ...(d.st || {}) };
    const base = { via: 'passos', camp: 'descansos', enc: 'encontros', achou: 'achados' }[k];
    if (base) d.st[base] += 1;
    for (const [c, v] of Object.entries(n || {})) if (c in d.st) d.st[c] += Math.max(0, Math.round(Number(v) || 0));
    d.linhas.push({ k, t: String(t).slice(0, 160), h: camp.relogio.min });
    if (d.linhas.length > 40) d.linhas.shift();
  }
  // o Diário comum também alimenta o resumo da viagem (só com o grupo no mapa)
  function deDiario(camp, texto) {
    const mp = camp && camp.mapa;
    if (!mp || !mp.grupo) return;
    const t = String(texto);
    if (/^O grupo chegou/.test(t)) return;
    let k = 'achou';
    if (/^O grupo se perdeu|^Travessia/.test(t)) k = 'via';
    else if (/^Encontro|^Patrulha|^⚠️|^🪤|^⏰/.test(t)) k = 'enc';
    else if (/^Mantimentos|^-\d/.test(t)) k = 'gasto';
    else if (/^\+\d|^Descoberto|^Exploraram|ajudou|^🌍/.test(t)) k = 'achou';
    else return;
    const g = { gComida: +((t.match(/\+(\d+) comida/) || [])[1] || 0), gAgua: +((t.match(/\+(\d+) água/) || [])[1] || 0) };
    if (/^Mantimentos/.test(t)) g.faltas = 1;
    reg(camp, k, t, g);
  }
  const ICONE_LOG = { via: '🚶', gasto: '🪙', achou: '🎁', enc: '⚔️', camp: '⛺' };
  const hhmm = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const dur = (min) => (RPG.relogio ? RPG.relogio.duracao(Math.round(min)) : min + 'min');
  const textoDia = (d) => `Dia ${d.dia}\n` + d.linhas.map((l) => `${l.h != null ? hhmm(l.h) + ' ' : ''}${ICONE_LOG[l.k] || '•'} ${l.t}`).join('\n');
  // nomes dos terrenos pelos quais o grupo passou no dia (texto "Floresta (1h)")
  const rotaDoDia = (d) => d.linhas.filter((l) => l.k === 'via').map((l) => l.t.replace(/\s*\(.*$/, '')).filter(Boolean);

  function montar(c) {
    const { camp, mp, locais, quadro, svg, vb, aplicar, o, el, centro, largura, altura, vis, salvarVis, painel, aplicarVis, recarregar, cols, linhas, vizinhos } = c;
    mp.camadas = mp.camadas || {};
    mp.vjLog = mp.vjLog || [];
    camp.pilhaMapa = camp.pilhaMapa || [];
    const salvaVis = () => salvarVis(vis);

    // ----- imagem de fundo (20) -----
    const fundoImg = el('image', { class: 'mapa-fundo', 'pointer-events': 'none', preserveAspectRatio: 'xMidYMid slice' });
    svg.insertBefore(fundoImg, svg.querySelector('defs') ? svg.querySelector('defs').nextSibling : svg.firstChild);
    function desenharFundo() {
      const f = mp.fundo;
      quadro.classList.toggle('mp-fundo', !!f);
      fundoImg.style.display = f ? '' : 'none';
      if (!f) return;
      fundoImg.setAttribute('href', f.src);
      const e = f.esc / 100;
      fundoImg.setAttribute('x', ((largura - largura * e) / 2 + f.dx).toFixed(0));
      fundoImg.setAttribute('y', ((altura - altura * e) / 2 + f.dy).toFixed(0));
      fundoImg.setAttribute('width', (largura * e).toFixed(0));
      fundoImg.setAttribute('height', (altura * e).toFixed(0));
      quadro.style.setProperty('--fh', String(f.op / 100));
    }
    // reduz a imagem para caber no armazenamento (até ~1,6 MB)
    function reduzir(arq) {
      return new Promise((res) => {
        const fr = new FileReader();
        fr.onload = () => {
          const im = new Image();
          im.onload = () => {
            let max = 1800;
            let q = 0.85;
            let out = '';
            for (let i = 0; i < 8; i++) {
              const k = Math.min(1, max / Math.max(im.width, im.height));
              const cv = document.createElement('canvas');
              cv.width = Math.max(1, Math.round(im.width * k));
              cv.height = Math.max(1, Math.round(im.height * k));
              cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
              out = cv.toDataURL('image/jpeg', q);
              if (out.length < 1600000) break;
              max = Math.round(max * 0.8);
              q = Math.max(0.6, q - 0.05);
            }
            res(out.length < 2400000 ? out : null);
          };
          im.onerror = () => res(null);
          im.src = fr.result;
        };
        fr.onerror = () => res(null);
        fr.readAsDataURL(arq);
      });
    }
    function abrirFundo() {
      const f = () => mp.fundo;
      const range = (rot, k, min, max, passo) => h('label', { class: 'vj-linha' }, h('span', {}, rot), h('input', { type: 'range', min, max, step: passo || 1, value: f()[k], onInput: (e) => { f()[k] = Number(e.target.value); desenharFundo(); o.mudou(); } }));
      const corpo = h('div', {});
      const desenhar = () => {
        corpo.replaceChildren(
          f()
            ? h('div', {},
                h('img', { class: 'fundo-prev', src: f().src, alt: 'Fundo atual' }),
                range('Intensidade da malha', 'op', 0, 100),
                range('Tamanho da imagem', 'esc', 50, 200),
                range('Mover ←→', 'dx', -600, 600),
                range('Mover ↑↓', 'dy', -400, 400),
                h('button', { type: 'button', class: 'btn pequeno', onClick: () => { mp.fundo = null; desenharFundo(); o.mudou(); desenhar(); } }, '🗑️ Remover a imagem'))
            : h('p', { class: 'dica' }, 'Nenhuma imagem de fundo.'));
      };
      desenhar();
      const arq = h('input', { type: 'file', accept: 'image/*', 'aria-label': 'Escolher imagem de mapa', onChange: async (e) => {
        const a = e.target.files && e.target.files[0];
        if (!a) return;
        const src = await reduzir(a);
        if (!src) return RPG.toast('Não consegui carregar essa imagem (ou ela é grande demais).');
        mp.fundo = { src, op: 30, esc: 100, dx: 0, dy: 0 };
        desenharFundo();
        o.mudou();
        desenhar();
      } });
      painel('mapa-fd', '🖼️ Imagem de fundo', h('p', { class: 'dica' }, 'Use o desenho do seu mapa como fundo: a malha de hexágonos fica por cima. A névoa de guerra continua escondendo o que o grupo ainda não viu.'), arq, corpo);
    }

    // ----- estações, ambiente e fogueira (14, 15, 18) -----
    const amb = h('div', { class: 'mapa-amb', 'aria-hidden': 'true' });
    let sd = 7;
    const rnd = () => ((sd = (sd * 9301 + 49297) % 233280) / 233280);
    const parte = (cls, txt, n) => {
      for (let i = 0; i < n; i++) {
        const s = h('span', { class: cls }, txt);
        s.style.left = (rnd() * 100).toFixed(1) + '%';
        s.style.top = (rnd() * 100).toFixed(1) + '%';
        s.style.animationDelay = (-rnd() * 8).toFixed(2) + 's';
        s.style.animationDuration = (6 + rnd() * 6).toFixed(1) + 's';
        amb.append(s);
      }
    };
    parte('amb-vg', '', 18);
    parte('amb-ave', '', 5);
    parte('amb-fl', '❄', 26);
    parte('amb-fo', '🍂', 12);
    parte('amb-pe', '🌸', 10);
    amb.querySelectorAll('.amb-ave').forEach((s) => (s.innerHTML = '<svg viewBox="0 0 20 8" width="20" height="8"><path d="M0 6 Q5 -1 10 5 Q15 -1 20 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'));
    quadro.append(amb);
    const fogueira = el('g', { class: 'fogueira', 'pointer-events': 'none' });
    svg.append(fogueira);
    function desenharFogueira() {
      fogueira.replaceChildren();
      if (!mp.grupo || mp.acampado !== mp.grupo) return;
      const [cc, rr] = mp.grupo.split(',').map(Number);
      const p = centro(cc, rr);
      const x = p.x + 19, y = p.y + 6;
      fogueira.append(
        el('circle', { class: 'fg-brilho', cx: x, cy: y, r: 30 }),
        el('path', { class: 'fg-lenha', d: `M${x - 9} ${y + 8} L${x + 9} ${y + 2} M${x - 9} ${y + 2} L${x + 9} ${y + 8}` }),
        el('path', { class: 'fg-chama fg1', d: `M${x} ${y + 4} C${x - 8} ${y - 1} ${x - 4} ${y - 9} ${x} ${y - 16} C${x + 4} ${y - 9} ${x + 8} ${y - 1} ${x} ${y + 4}Z` }),
        el('path', { class: 'fg-chama fg2', d: `M${x} ${y + 3} C${x - 4} ${y} ${x - 2} ${y - 5} ${x} ${y - 9} C${x + 2} ${y - 5} ${x + 4} ${y} ${x} ${y + 3}Z` }));
    }
    const chipEst = h('span', { class: 'mapa-prov mapa-est', hidden: true });
    // selo da estação no canto do mapa (ícone + nome), junto da moldura colorida
    const selo = h('div', { class: 'mapa-selo', 'aria-hidden': 'true', hidden: true });
    quadro.append(selo);
    function aplicarAmbiente() {
      const est = estacaoDe(camp);
      quadro.dataset.estacao = est;
      chipEst.hidden = !est;
      if (est) {
        chipEst.textContent = ESTACOES[est].nome;
        chipEst.title = `${ESTACOES[est].dica} Comida ×${ESTACOES[est].comida} · água ×${ESTACOES[est].agua} nos achados.`;
      }
      quadro.classList.toggle('mp-amb', !!vis.amb);
      quadro.classList.toggle('mp-emo', !!vis.emo && !!est);
      quadro.classList.toggle('mp-esc', !!vis.esc);
      quadro.classList.toggle('mp-estp', !!vis.estp);
      selo.hidden = !(vis.emo && est);
      if (est) { const [ic, ...nm] = ESTACOES[est].nome.split(' '); selo.replaceChildren(h('b', {}, ic), h('span', {}, nm.join(' '))); }
      desenharFogueira();
      quadro.dataset.fogo = mp.grupo && mp.acampado === mp.grupo ? '1' : '';
    }
    function definirSom() {
      if (!RPG.mapaSom) return;
      RPG.mapaExtra._dono = quadro;
      RPG.mapaSom.definir({ ligado: !!vis.som, vol: vis.vol, terreno: (mp.grupo && mp.terreno[mp.grupo]) || 'planicie', clima: mp.clima || '', periodo: quadro.dataset.periodo || 'dia', fogueira: !!(mp.grupo && mp.acampado === mp.grupo) });
    }
    function atualizar() {
      aplicarAmbiente();
      definirSom();
    }
    // quando sai da aba do mapa, o som para (só se o dono do som for este mapa)
    const vigia = setInterval(() => {
      if (quadro.isConnected) return;
      clearInterval(vigia);
      if (RPG.mapaExtra._dono === quadro && RPG.mapaSom) RPG.mapaSom.parar();
    }, 1500);
    function abrirAmbiente() {
      const sel = h('select', { class: 'sel', 'aria-label': 'Estação do ano', onChange: (e) => { mp.estacao = e.target.value; o.mudou(); atualizar(); abrirAmbiente(); abrirAmbiente(); } },
        h('option', { value: '', selected: !mp.estacao }, 'Desligada'),
        h('option', { value: 'auto', selected: mp.estacao === 'auto' }, 'Automática (pelo calendário)'),
        ...ORDEM.map((k) => h('option', { value: k, selected: mp.estacao === k }, ESTACOES[k].nome)));
      const atual = estacaoDe(camp);
      const chk = (rot, k, dica, fn) => h('label', { class: 'mapa-ap-linha', title: dica }, h('input', { type: 'checkbox', checked: !!vis[k], onChange: (e) => { vis[k] = e.target.checked ? 1 : 0; salvaVis(); fn && fn(); } }), h('span', {}, rot));
      painel('mapa-am', '🌿 Ambiente',
        h('div', { class: 'vj-sec' }, 'Estação do ano'),
        h('label', { class: 'vj-linha' }, h('span', {}, 'Estação'), sel),
        h('label', { class: 'vj-linha', title: 'Quantos dias dura cada estação no modo automático' }, h('span', {}, 'Dias por estação'), h('input', { type: 'number', min: 1, max: 365, value: mp.estDias, onInput: (e) => { mp.estDias = Math.max(1, Math.min(365, parseInt(e.target.value, 10) || 30)); o.mudou(); atualizar(); } })),
        h('p', { class: 'dica' }, atual ? `Agora: ${ESTACOES[atual].nome}. ${ESTACOES[atual].dica}` : 'Com a estação ligada, as cores do mapa mudam e a comida/água achadas variam.'),
        h('div', { class: 'vj-sec' }, 'Efeitos e sons'),
        chk('Moldura colorida da estação (com selo no canto)', 'emo', 'Uma margem do mapa na cor da estação: rosa/verde na primavera, dourado no verão, laranja no outono, azul gelo no inverno', atualizar),
        chk('Cores do terreno mudam com a estação (estilo Ilustrado)', 'esc', 'No estilo Ilustrado, a grama, a floresta e a água mudam de cor conforme a estação, sem alterar as suas artes PNG', atualizar),
        chk('Flores, folhas e neve caindo', 'estp', 'Pétalas na primavera, folhas no outono e flocos no inverno caindo sobre o mapa (desligado por padrão)', atualizar),
        chk('Efeitos de ambiente', 'amb', 'Vaga-lumes à noite, pássaros ao amanhecer e fogueira ao acampar (e a neve, quando o clima é neve)', atualizar),
        chk('Mapa vivo (árvores balançam, fumaça nas casas, ondas)', 'viva', 'No estilo Ilustrado, as suas artes PNG se mexem: árvores e arbustos balançam com o vento (mais forte na chuva e na tempestade), as construções soltam fumaça e os rios e lagos ondulam. Só o que está na tela se mexe', aplicarVis),
        chk('Nuvens e rajadas de vento', 'nuv', 'Sombras de nuvens deslizando sobre o mapa (mais escuras na chuva e na tempestade) e rajadas de vento quando o clima é de chuva', null),
        chk('Sons ambiente', 'som', 'Vento, chuva, água, pássaros, grilos e fogueira, de acordo com o terreno, o clima e a hora', atualizar),
        h('label', { class: 'vj-linha' }, h('span', {}, 'Volume'), h('input', { type: 'range', min: 0, max: 100, value: vis.vol, onInput: (e) => { vis.vol = Number(e.target.value); salvaVis(); definirSom(); } })),
        chk('Zoom animado ao entrar em locais', 'trz', 'A câmera se aproxima do hexágono antes de abrir a vila ou o local', null));
    }

    // ----- zoom animado (16) -----
    let vistaAntes = null;
    const anima = (alvo, ms) =>
      new Promise((res) => {
        const ini = { x: vb.x, y: vb.y, w: vb.w, h: vb.h };
        const t0 = performance.now();
        const passo = (t) => {
          const k = Math.min(1, (t - t0) / ms);
          const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          for (const p of ['x', 'y', 'w', 'h']) vb[p] = ini[p] + (alvo[p] - ini[p]) * e;
          aplicar();
          k < 1 ? requestAnimationFrame(passo) : res();
        };
        requestAnimationFrame(passo);
      });
    function zoomEntrar(chave) {
      const [cc, rr] = chave.split(',').map(Number);
      const p = centro(cc, rr);
      vistaAntes = { x: vb.x, y: vb.y, w: vb.w, h: vb.h };
      const w = Math.min(vb.w, 340);
      const hh = (w * vb.h) / vb.w;
      return anima({ x: p.x - w / 2, y: p.y - hh / 2, w, h: hh }, 450);
    }
    const voltarVista = () => { if (vistaAntes) { const v = vistaAntes; vistaAntes = null; return anima(v, 500); } return Promise.resolve(); };

    // ----- mapas em camadas (19) -----
    const pilha = camp.pilhaMapa;
    const sincronizar = (de, para) => {
      const a = de.viagem, b = para.viagem;
      if (a && b) ['comida', 'agua', 'ritmo', 'fadiga'].forEach((k) => (b[k] = a[k]));
      if (de.mundo) para.mundo = JSON.parse(JSON.stringify(de.mundo));
      para.clima = de.clima;
    };
    // mapa de local novo: pergunta se terá névoa (masmorras, terras devastadas, locais perigosos…)
    const perguntarNevoa = () =>
      new Promise((res) => {
        let r = null;
        RPG.modal({
          titulo: '🌫️ Névoa neste local?',
          corpo: h('div', {}, h('p', {}, 'O mapa deste local começa com 1 hexágono e você acrescenta os outros.'), h('p', { class: 'dica' }, 'Com névoa, o grupo só enxerga os hexágonos que estão ao seu lado (bom para masmorras, terras devastadas e lugares perigosos). Dá para mudar depois no botão 🌫️ Névoa.')),
          botoes: [{ texto: 'Sem névoa', onClick: () => (r = false) }, { texto: 'Com névoa', tipo: 'primario', onClick: () => (r = true) }],
          aoFechar: () => setTimeout(() => res(r)),
        });
      });
    async function entrar(chave) {
      if (pilha.length >= 2) return RPG.toast('Máximo de 3 níveis de mapa (mundo › região › local).');
      let nevoaNova = false;
      if (!mp.camadas[chave]) {
        const resp = await perguntarNevoa();
        if (resp === null) return;
        nevoaNova = resp;
      }
      const ent = locais[chave] ? RPG.wiki.achaEntrada(locais[chave]) : null;
      const nome = (ent && ent.nome) || 'Mapa do local ' + chave;
      const novo = !mp.camadas[chave];
      const sub = mp.camadas[chave] || RPG.modelo.normalizarMapa();
      delete mp.camadas[chave];
      RPG.viagem.cfg(sub);
      RPG.mundo.cfg(sub);
      sincronizar(mp, sub);
      if (novo) {
        // mapa de local novo: construção livre, só 1 hexágono
        sub.livre = true;
        sub.nevoa = nevoaNova;
        sub.hexes = { [Math.floor(cols / 2) + ',' + Math.floor(linhas / 2)]: 1 };
      }
      if (novo || !sub.grupo) {
        const k = Math.floor(cols / 2) + ',' + Math.floor(linhas / 2);
        sub.grupo = k;
        sub.visitadas[k] = 1;
        sub.trilha = [k];
        sub.reveladas[k] = 1;
        const [cc, rr] = k.split(',').map(Number);
        if (!sub.livre) vizinhos(cc, rr).forEach(([a, b]) => (sub.reveladas[a + ',' + b] = 1));
      }
      if (vis.trz) await zoomEntrar(chave);
      pilha.push({ chave, nome, mapa: mp });
      camp.mapa = sub;
      o.mudou();
      recarregar();
      RPG.toast(`🗺️ Você entrou em: ${nome}.`);
    }
    // volta `n` níveis (1 = o mapa de fora; mais = pular direto para um nível acima)
    function voltar(n = 1) {
      let atual = mp;
      for (let i = 0; i < n; i++) {
        const e = pilha.pop();
        if (!e) break;
        sincronizar(atual, e.mapa);
        e.mapa.camadas = e.mapa.camadas || {};
        e.mapa.camadas[e.chave] = atual;
        atual = e.mapa;
      }
      camp.mapa = atual;
      o.mudou();
      recarregar();
    }
    const btnVoltar = h('button', { type: 'button', class: 'btn pequeno primario', hidden: !pilha.length, title: 'Voltar ao mapa de fora', onClick: () => voltar() }, '‹ Voltar');
    // botões do mapa de local: névoa liga/desliga e conversão dos mapas antigos
    const btnNevoa = h('button', { type: 'button', class: 'btn pequeno', hidden: !mp.livre, title: 'Liga ou desliga a névoa de exploração deste local', onClick: () => {
      mp.nevoa = !mp.nevoa;
      if (mp.nevoa) {
        // ao ligar, só o que o grupo já pisou (e os vizinhos de lá) continua à vista
        const vistos = new Set([...Object.keys(mp.visitadas || {}), ...(mp.grupo ? [mp.grupo] : [])]);
        mp.reveladas = {};
        vistos.forEach((k) => { mp.reveladas[k] = 1; const [cc, rr] = k.split(',').map(Number); vizinhos(cc, rr).forEach(([a, b]) => (mp.reveladas[a + ',' + b] = 1)); });
      }
      o.mudou();
      recarregar();
    } }, mp.nevoa ? '🌫️ Névoa: ligada' : '🌫️ Névoa: desligada');
    const btnLivre = h('button', { type: 'button', class: 'btn pequeno', hidden: !(pilha.length && !mp.livre), title: 'Transforma este mapa antigo em construção livre: ficam só os hexágonos já descobertos e você acrescenta os outros', onClick: async () => {
      if (!(await RPG.confirmar('Converter este mapa para construção livre? Só os hexágonos já descobertos (e os que têm local) continuam; os outros somem. Os mapas de outros níveis não mudam.', 'Converter'))) return;
      const ks = new Set([...Object.keys(mp.reveladas || {}), ...Object.keys(mp.locais || {}), ...Object.keys(mp.visitadas || {}), ...(mp.grupo ? [mp.grupo] : [])]);
      mp.hexes = {};
      ks.forEach((k) => (mp.hexes[k] = 1));
      mp.livre = true;
      mp.nevoa = true;
      o.mudou();
      recarregar();
    } }, '✂️ Converter p/ construção livre');
    // migalhas clicáveis: clicar em um nível de cima volta direto para ele
    const migalha = (txt, n) => (n > 0 ? h('button', { type: 'button', class: 'migalha', title: 'Voltar para aqui', onClick: () => voltar(n) }, txt) : h('span', { class: 'migalha atual' }, txt));
    const trilhaNomes = pilha.length
      ? h('span', { class: 'mapa-prov mapa-caminho', title: 'Onde você está (clique para voltar)' }, ...['🌍 Mundo', ...pilha.map((e) => e.nome)].flatMap((t, i, a) => [i ? ' › ' : '', migalha(t, a.length - 1 - i)]))
      : null;
    if (pilha.length) quadro.append(h('button', { type: 'button', class: 'mapa-voltar-flut', title: 'Voltar ao mapa de fora', onClick: () => voltar() }, '⬆ Voltar a ' + (pilha.length > 1 ? pilha[pilha.length - 2].nome : 'Mundo')));
    if (mp.livre) quadro.classList.add('mapa-livre');

    // ----- diário de viagem (21) -----
    let filtroHist = 'tudo';
    function abrirDiario() {
      const dias = [...mp.vjLog].reverse();
      const T = { passos: 0, min: 0, comida: 0, agua: 0, gComida: 0, gAgua: 0, descansos: 0, horasDescanso: 0, encontros: 0, achados: 0, faltas: 0 };
      dias.forEach((d) => Object.keys(T).forEach((k) => (T[k] += (d.st && d.st[k]) || 0)));
      const vv = RPG.viagem ? RPG.viagem.cfg(mp) : { comida: 0, agua: 0 };
      const tile = (ico, valor, rot, tit) => h('div', { class: 'hv-tile', title: tit || rot }, h('span', { class: 'hv-ico' }, ico), h('strong', {}, valor), h('small', {}, rot));
      const resumo = h('div', { class: 'hv-resumo' },
        tile('📅', dias.length, 'dias de viagem'),
        tile('🚶', T.passos, 'hexágonos andados'),
        tile('⏱️', dur(T.min), 'andando'),
        tile('🍖', T.comida, 'comida gasta', T.gComida ? `Achada/ganha: ${T.gComida}` : 'Comida consumida pelo grupo'),
        tile('💧', T.agua, 'água gasta', T.gAgua ? `Achada/ganha: ${T.gAgua}` : 'Água consumida pelo grupo'),
        tile('⛺', T.descansos, 'descansos' + (T.horasDescanso ? ` (${T.horasDescanso}h)` : '')),
        tile('⚔️', T.encontros, 'encontros'),
        tile('🎁', T.achados, 'achados e eventos'));
      const alerta = [T.faltas ? `⚠️ O grupo ficou ${T.faltas} vez(es) sem mantimentos.` : '', (T.gComida || T.gAgua) ? `Ganhou ${T.gComida} comida e ${T.gAgua} água pelo caminho.` : ''].filter(Boolean);
      const FILTROS = [['tudo', 'Tudo'], ['via', '🚶 Viagem'], ['gasto', '🪙 Gastos'], ['achou', '🎁 Achados'], ['enc', '⚔️ Encontros'], ['camp', '⛺ Descanso']];
      const filtros = h('div', { class: 'hv-filtros' }, ...FILTROS.map(([id, t]) => h('button', { type: 'button', class: 'menu-ctx-chip' + (filtroHist === id ? ' ativo' : ''), onClick: () => { filtroHist = id; abrirDiario(); } }, t)));
      const chip = (ico, v, tit) => (v ? h('span', { class: 'hv-chip', title: tit }, `${ico} ${v}`) : null);
      const cartao = (d) => {
        const st = d.st || {};
        const rota = rotaDoDia(d);
        const linhas = d.linhas.filter((l) => filtroHist === 'tudo' || l.k === filtroHist);
        if (!linhas.length) return null;
        return h('div', { class: 'dv-dia hv-dia' },
          h('div', { class: 'hv-dia-topo' }, h('strong', {}, `Dia ${d.dia}`),
            h('span', { class: 'hv-chips' }, chip('🚶', st.passos, 'hexágonos andados'), chip('⏱️', st.min ? dur(st.min) : 0, 'tempo andando'), chip('🍖', st.comida, 'comida gasta'), chip('💧', st.agua, 'água gasta'), chip('⛺', st.descansos, 'descansos'), chip('⚔️', st.encontros, 'encontros'), chip('🎁', st.achados, 'achados'))),
          rota.length ? h('div', { class: 'hv-rota', title: 'Terrenos por onde o grupo passou' }, '🗺️ ' + rota.join(' → ')) : null,
          ...linhas.map((l) => h('div', { class: 'dv-linha dv-' + l.k }, l.h != null ? h('span', { class: 'hv-hora' }, hhmm(l.h)) : null, `${ICONE_LOG[l.k] || '•'} ${l.t}`)));
      };
      const cartoes = dias.map(cartao).filter(Boolean);
      painel('mapa-dv', '📖 Histórico de viagem',
        h('div', { class: 'hv-agora' }, `Mantimentos agora: 🍖 ${vv.comida} · 💧 ${vv.agua}`),
        resumo,
        ...alerta.map((t) => h('p', { class: 'hv-alerta' }, t)),
        dias.length ? filtros : null,
        ...(cartoes.length ? cartoes : [h('p', { class: 'dica' }, dias.length ? 'Nada neste filtro.' : 'Ainda não há nada. O histórico se escreve sozinho: por onde o grupo passou e em que horário, quanto tempo levou, a comida e a água gastas, os descansos, encontros e achados.')]),
        h('div', { class: 'mapa-ap-btns' },
          h('button', { type: 'button', class: 'btn pequeno', onClick: () => { const t = dias.map(textoDia).join('\n\n'); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => RPG.toast('📋 Resumo copiado.'), () => RPG.toast('Não deu para copiar neste computador.')); } }, '📋 Copiar tudo'),
          h('button', { type: 'button', class: 'btn pequeno', onClick: async () => { if (!(await RPG.confirmar('Apagar o histórico de viagem deste mapa?', 'Apagar'))) return; mp.vjLog = []; o.mudou(); abrirDiario(); } }, '🗑️ Apagar')));
    }

    // ----- exportar como imagem (22) -----
    async function exportar() {
      try {
        const clone = svg.cloneNode(true);
        const ori = svg.querySelectorAll('*');
        const cop = clone.querySelectorAll('*');
        const props = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'display', 'visibility', 'font-family', 'font-size', 'font-weight', 'font-style', 'letter-spacing', 'text-anchor', 'paint-order', 'filter'];
        ori.forEach((e, i) => {
          const cs = getComputedStyle(e);
          cop[i].setAttribute('style', props.map((p) => `${p}:${cs.getPropertyValue(p)}`).join(';'));
        });
        const esc = 1.6;
        const L = Math.round(largura * esc), A = Math.round(altura * esc);
        clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        clone.setAttribute('viewBox', `0 0 ${largura} ${altura}`);
        clone.setAttribute('width', L);
        clone.setAttribute('height', A);
        clone.removeAttribute('class');
        clone.removeAttribute('style');
        clone.querySelectorAll('.mapa-regua, .mapa-plano, .fogueira').forEach((e) => e.getAttribute('class') !== 'fogueira' && e.remove());
        const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone));
        const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
        const cv = document.createElement('canvas');
        cv.width = L;
        cv.height = A;
        const g = cv.getContext('2d');
        const bg = getComputedStyle(quadro).backgroundColor;
        g.fillStyle = bg && bg !== 'rgba(0, 0, 0, 0)' ? bg : '#1b1b22';
        g.fillRect(0, 0, L, A);
        const m = /url\(["']?(data:[^"')]+)/.exec(quadro.style.getPropertyValue('--papel') || '');
        if (vis.perg && m) {
          const pi = await new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = m[1]; });
          if (pi) (g.fillStyle = g.createPattern(pi, 'repeat')), g.fillRect(0, 0, L, A);
        }
        g.drawImage(im, 0, 0, L, A);
        const blob = await new Promise((res) => cv.toBlob(res, 'image/png'));
        if (!blob) throw new Error('vazio');
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'mapa-' + String(camp.nome || 'campanha').replace(/[^\w\-]+/g, '_').slice(0, 30) + '.png';
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        RPG.toast('🖼️ Imagem do mapa salva (PNG).');
        return blob;
      } catch (e) {
        RPG.toast('Não consegui exportar o mapa como imagem.');
        return null;
      }
    }

    // ----- ganchos chamados pelo mapa -----
    function aoMover(antes, destino, descr, minutos) {
      if (mp.acampado) mp.acampado = '';
      reg(camp, 'via', descr, { min: minutos });
      atualizar();
    }
    function aoAcampar(chave, horas, rac) {
      horas = horas || 8;
      mp.acampado = chave;
      reg(camp, 'camp', `Acampou e descansou ${horas}h` + (rac ? ` (gastou ${rac} de comida e ${rac} de água).` : '.'), { horasDescanso: horas, comida: rac || 0, agua: rac || 0 });
      atualizar();
    }
    function itensMenu(chave, item) {
      const tem = !!mp.camadas[chave];
      const lista = [h('div', { class: 'menu-ctx-sep' }), h('div', { class: 'menu-ctx-tit' }, 'Mapa do local')];
      if (pilha.length) lista.push(item('⬆ Voltar ao mapa de fora', () => voltar()));
      lista.push(item(tem ? '🗺️ Abrir mapa deste local' : '🗺️ Criar mapa deste local', () => entrar(chave)));
      if (tem) lista.push(item('🗑️ Apagar o mapa deste local', async () => { if (!(await RPG.confirmar('Apagar o mapa deste local e tudo o que há nele?', 'Apagar'))) return; delete mp.camadas[chave]; o.mudou(); c.redesenharTodos([chave]); }));
      return lista;
    }

    desenharFundo();
    atualizar();
    const botoes = [
      btnVoltar,
      trilhaNomes,
      btnNevoa,
      btnLivre,
      chipEst,
      h('button', { type: 'button', class: 'btn pequeno mapa-ap-bt', title: 'Estação do ano, efeitos de ambiente e sons', onClick: abrirAmbiente }, '🌿 Ambiente'),
      h('button', { type: 'button', class: 'btn pequeno mapa-ap-bt', title: 'Resumo automático de cada dia de viagem', onClick: abrirDiario }, '📖 Histórico de viagem'),
      h('button', { type: 'button', class: 'btn pequeno mapa-ap-bt', title: 'Usar uma imagem como fundo do mapa', onClick: abrirFundo }, '🖼️ Fundo'),
      h('button', { type: 'button', class: 'btn pequeno', title: 'Salvar o mapa como uma imagem PNG', onClick: exportar }, '📸 Exportar imagem'),
    ].filter(Boolean);
    return { botoes, abrirAmbiente, abrirDiario, abrirFundo, atualizar, aoMover, aoAcampar, itensMenu, zoomEntrar, voltarVista, entrar, voltar, exportar, desenharFundo };
  }

  RPG.mapaExtra = { montar, reg, deDiario, estacaoDe, fatorComida, fatorAgua, ESTACOES, _dono: null };
})();
