// Estilo BG3, parte 3: sons sintetizados da interface, atalhos 1-4 / 5-8 (hotbar), transição entre abas e brasas flutuantes.
// Tudo é gerado na hora (sem arquivos de áudio) e pode ser desligado em ⚙️ Ajustes.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const CHAVE = 'rpgsolo.efeitos';
  let P = { som: true, brasas: true, drama: true, leve: false, abertura: true };
  try { const r = JSON.parse(localStorage.getItem(CHAVE) || 'null'); if (r && typeof r === 'object') P = { som: r.som !== false, brasas: r.brasas !== false, drama: r.drama !== false, leve: r.leve === true, abertura: r.abertura !== false }; } catch (e) { /* ok */ }
  const gravar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(P)); } catch (e) { /* ok */ } };

  // ---------- sons ----------
  let ac = null, ruido = null;
  function ctx() {
    if (!P.som) return null;
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ac = new AC(); } catch (e) { return null; }
      ruido = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = ruido.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }
  function tom(a, f0, f1, dur, tipo, vol, atraso = 0) {
    const t = a.currentTime + atraso;
    const o = a.createOscillator(), g = a.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  function sopro(a, tipo, f0, f1, dur, vol, atraso = 0) {
    const t = a.currentTime + atraso;
    const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
    s.buffer = ruido; fl.type = tipo; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur); fl.Q.value = 0.9;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl).connect(g).connect(a.destination); s.start(t); s.stop(t + dur + 0.05);
  }
  const SONS = {
    clique: (a) => tom(a, 560, 380, 0.05, 'sine', 0.05),
    pagina: (a) => sopro(a, 'bandpass', 2200, 500, 0.24, 0.07),
    moeda: (a) => { tom(a, 1318, 1318, 0.09, 'triangle', 0.06); tom(a, 1760, 1760, 0.18, 'triangle', 0.06, 0.08); },
    golpe: (a) => { sopro(a, 'lowpass', 1400, 200, 0.16, 0.16); tom(a, 150, 55, 0.18, 'sine', 0.16); },
    caiu: (a) => tom(a, 220, 45, 0.5, 'sawtooth', 0.07),
    vitoria: (a) => [392, 494, 587, 784].forEach((f, i) => tom(a, f, f, 0.28, 'triangle', 0.07, i * 0.11)),
    derrota: (a) => [147, 123, 98].forEach((f, i) => tom(a, f, f * 0.97, 0.5, 'sawtooth', 0.05, i * 0.3)),
    crit: (a) => { [523, 659, 784, 1047].forEach((f, i) => tom(a, f, f, 0.4, 'triangle', 0.08, i * 0.07)); sopro(a, 'highpass', 3000, 6000, 0.5, 0.05); },
    falha: (a) => { tom(a, 180, 40, 0.7, 'sawtooth', 0.09); sopro(a, 'lowpass', 800, 60, 0.6, 0.1); },
    revela: (a) => tom(a, 90, 70, 0.35, 'sine', 0.12),
    morte: (a) => { tom(a, 58, 40, 2.6, 'sine', 0.2); sopro(a, 'lowpass', 500, 80, 2.4, 0.08); },
  };
  const LOG = { dano: 'golpe', caiu: 'caiu', vitoria: 'vitoria', derrota: 'derrota' };
  RPG.som = {
    tocar(nome) { try { const a = ctx(); if (a && SONS[nome]) SONS[nome](a); } catch (e) { /* sem áudio */ } },
    log(k) { if (LOG[k]) RPG.som.tocar(LOG[k]); },
    ligado: () => P.som,
  };
  // cliques de botões, abas e cartões do grupo
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('.btn, .rail-item')) RPG.som.tocar('clique'); }, true);

  // ---------- rolagens dramáticas: a tela escurece, o dado cai, o resultado surge em letras douradas ----------
  let dramaTimer = null;
  RPG.drama = {
    async mostrar(expr, r) {
      if (!P.drama || !RPG.estiloBG3() || !r) return;
      document.querySelectorAll('.drama').forEach((x) => x.remove());
      clearTimeout(dramaTimer);
      const unico = r.anim && r.anim.length === 1 ? r.anim[0] : null;
      const crit = !!unico && unico.lados === 20 && unico.valor === 20;
      const falha = !!unico && unico.lados === 20 && unico.valor === 1;
      const el = RPG.h('div', { class: 'drama' + (crit ? ' crit' : falha ? ' falha' : ''), role: 'status' },
        RPG.h('div', { class: 'drama-num' }, String(r.total)),
        RPG.h('div', { class: 'drama-tit' }, crit ? 'Sucesso crítico!' : falha ? 'Falha crítica…' : ''),
        RPG.h('div', { class: 'drama-sub' }, `${expr} → ${r.detalhe}`));
      const fechar = () => { clearTimeout(dramaTimer); el.classList.remove('on'); setTimeout(() => el.remove(), 400); document.removeEventListener('keydown', tecla, true); };
      const tecla = () => fechar();
      el.addEventListener('click', fechar);
      document.body.append(el);
      requestAnimationFrame(() => el.classList.add('escuro'));
      try { if (RPG.dados3d && RPG.dados3d.modo() !== 'off') await RPG.dados3d.esperar(); } catch (e) { /* segue */ }
      if (!el.isConnected) return;
      el.classList.add('on');
      RPG.som.tocar(crit ? 'crit' : falha ? 'falha' : 'revela');
      document.addEventListener('keydown', tecla, true);
      dramaTimer = setTimeout(fechar, crit || falha ? 3200 : 2200);
    },
  };

  // ---------- faixa "Rodada N" no começo de cada rodada da batalha ----------
  RPG.faixaRodada = (texto) => {
    if (!RPG.estiloBG3() || document.hidden) return;
    const n = String(texto || '').replace(/[—-]/g, '').trim();
    document.querySelectorAll('.faixa-rodada').forEach((x) => x.remove());
    const f = RPG.h('div', { class: 'faixa-rodada', 'aria-hidden': 'true' }, RPG.h('span', {}, n || 'Nova rodada'));
    document.body.append(f);
    setTimeout(() => f.remove(), 1700);
  };

  // ---------- tela de abertura (ao abrir o programa e ao trocar de campanha ou de modo) ----------
  let ultimaCamp = null;
  RPG.abertura = () => {
    const c = RPG.getCamp && RPG.getCamp();
    if (!c) return;
    const chave = (RPG.store && RPG.store.id) || c.nome;
    if (ultimaCamp === chave) return;
    ultimaCamp = chave;
    if (!P.abertura || P.leve || !RPG.estiloBG3()) return;
    const campanha = !!(c.jogo && c.jogo.ativo);
    const el = RPG.h('div', { class: 'abertura', role: 'presentation' },
      RPG.h('div', { class: 'abertura-caixa' },
        RPG.h('div', { class: 'abertura-orn' }, '◆'),
        RPG.h('div', { class: 'abertura-t' }, 'Nivillan'),
        RPG.h('div', { class: 'abertura-n' }, c.jogo && c.jogo.origem ? c.jogo.origem : c.nome),
        RPG.h('div', { class: 'abertura-f' }, campanha ? 'Modo Campanha · a morte cobra o seu preço' : 'Modo VTT · a história é sua')));
    const sair = () => { el.classList.add('sai'); setTimeout(() => el.remove(), 700); };
    el.addEventListener('click', sair);
    document.body.append(el);
    setTimeout(sair, 2000);
  };

  // ---------- atalhos de hotbar: 1-4 = Habilidades de Combate (Batalha); 5-8 = acesso rápido ----------
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || !/^[1-8]$/.test(e.key)) return;
    const t = e.target;
    if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
    if (document.querySelector('.modal-fundo, .jogo-preta')) return;
    const n = Number(e.key);
    const lista = n <= 4
      ? (RPG.viewAtual && RPG.viewAtual() === 'batalha' ? [...document.querySelectorAll('button.acao')] : [])
      : [...document.querySelectorAll('.rapido.cheio')].map((x) => x.querySelector('.rapido-usar'));
    const alvo = lista[(n - 1) % 4];
    if (alvo && !alvo.disabled) { e.preventDefault(); alvo.click(); }
  });

  // ---------- transição entre abas ----------
  RPG.transicao = () => {
    const m = document.querySelector('main.conteudo');
    if (!m || !RPG.estiloBG3()) return;
    m.classList.remove('vira'); void m.offsetWidth; m.classList.add('vira');
  };

  // ---------- brasas flutuantes ----------
  function brasas() {
    let el = document.getElementById('brasas');
    if (!el) {
      el = document.createElement('div');
      el.id = 'brasas'; el.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 14; i++) {
        const s = document.createElement('i');
        s.style.cssText = `left:${Math.round(Math.random() * 100)}%;--d:${(10 + Math.random() * 10).toFixed(1)}s;--a:${(-Math.random() * 18).toFixed(1)}s;--t:${(2 + Math.random() * 3).toFixed(1)}px;--x:${Math.round(Math.random() * 90 - 45)}px`;
        el.append(s);
      }
      document.body.append(el);
    }
    document.body.classList.toggle('sem-brasas', !P.brasas);
    document.documentElement.classList.toggle('leve', P.leve);
  }
  RPG.efeitosPrefs = {
    get: () => ({ ...P }),
    set(k, v) { P[k] = !!v; gravar(); brasas(); },
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', brasas); else brasas();
})();
