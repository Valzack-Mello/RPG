// Sons ambiente do mapa (0.74): tudo sintetizado na hora com WebAudio — não usa nenhum arquivo de áudio.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  let ac = null;
  let mestre = null;
  let ruidoBuf = null;
  const cam = {}; // camadas contínuas: nome -> { gain }
  let timers = [];
  let alvo = {}; // volumes desejados por camada (para testes e para os timers)
  let ligado = false;
  let vol = 50;

  function iniciarCtx() {
    if (ac) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ac = new AC();
    } catch (e) {
      return false;
    }
    mestre = ac.createGain();
    mestre.gain.value = 0;
    mestre.connect(ac.destination);
    const n = ac.sampleRate * 2;
    ruidoBuf = ac.createBuffer(1, n, ac.sampleRate);
    const d = ruidoBuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const ruido = () => {
      const s = ac.createBufferSource();
      s.buffer = ruidoBuf;
      s.loop = true;
      s.start();
      return s;
    };
    const camada = (nome, tipo, freq, q, lfoHz, lfoProf) => {
      const f = ac.createBiquadFilter();
      f.type = tipo;
      f.frequency.value = freq;
      f.Q.value = q;
      const g = ac.createGain();
      g.gain.value = 0;
      ruido().connect(f);
      f.connect(g);
      g.connect(mestre);
      if (lfoHz) {
        const lfo = ac.createOscillator();
        lfo.frequency.value = lfoHz;
        const lg = ac.createGain();
        lg.gain.value = lfoProf;
        lfo.connect(lg);
        lg.connect(f.frequency);
        lfo.start();
      }
      cam[nome] = { gain: g };
    };
    camada('vento', 'lowpass', 420, 0.7, 0.13, 220);
    camada('chuva', 'highpass', 1800, 0.5, 0, 0);
    camada('agua', 'bandpass', 650, 0.9, 0.35, 180);
    camada('murmurio', 'bandpass', 360, 0.7, 0.4, 90); // 1.123 — burburinho de gente (cidade)
    // grilos: tom agudo ligado e desligado depressa
    const og = ac.createOscillator();
    og.frequency.value = 4300;
    const ogg = ac.createGain();
    ogg.gain.value = 0;
    const lf = ac.createOscillator();
    lf.type = 'square';
    lf.frequency.value = 9;
    const lfg = ac.createGain();
    lfg.gain.value = 0.5;
    lf.connect(lfg);
    const am = ac.createGain();
    am.gain.value = 0.5;
    lfg.connect(am.gain);
    og.connect(am);
    am.connect(ogg);
    ogg.connect(mestre);
    og.start();
    lf.start();
    cam.grilos = { gain: ogg };
    return true;
  }

  function estalo(vel, freq, dur) {
    if (!ac) return;
    const s = ac.createBufferSource();
    s.buffer = ruidoBuf;
    const f = ac.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    const g = ac.createGain();
    const t = ac.currentTime;
    g.gain.setValueAtTime(vel, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(mestre);
    s.start(t, Math.random(), dur + 0.05);
  }
  function piado() {
    if (!ac) return;
    const o = ac.createOscillator();
    const g = ac.createGain();
    const t = ac.currentTime;
    const f0 = 2200 + Math.random() * 1800;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.linearRampToValueAtTime(f0 * (1.2 + Math.random() * 0.5), t + 0.09);
    o.frequency.linearRampToValueAtTime(f0 * 0.9, t + 0.18);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.08 * (alvo.passaros || 0), t + 0.03);
    g.gain.linearRampToValueAtTime(0, t + 0.2);
    o.connect(g);
    g.connect(mestre);
    o.start(t);
    o.stop(t + 0.25);
  }
  function trovao() {
    if (!ac) return;
    const s = ac.createBufferSource();
    s.buffer = ruidoBuf;
    const f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 220;
    const g = ac.createGain();
    const t = ac.currentTime;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.9, t + 0.15);
    g.gain.exponentialRampToValueAtTime(0.001, t + 2.6);
    s.connect(f);
    f.connect(g);
    g.connect(mestre);
    s.start(t, 0, 2.7);
  }

  const limparTimers = () => {
    timers.forEach(clearInterval);
    timers = [];
  };
  function agendar() {
    limparTimers();
    if (!ligado || !ac) return;
    if (alvo.passaros > 0) timers.push(setInterval(() => Math.random() < 0.55 && (piado(), Math.random() < 0.4 && setTimeout(piado, 180)), 1700));
    if (alvo.fogo > 0) timers.push(setInterval(() => estalo(0.35 * alvo.fogo, 900 + Math.random() * 2600, 0.04 + Math.random() * 0.05), 230));
    if (alvo.geiger > 0) timers.push(setInterval(() => Math.random() < 0.6 && estalo(0.3 * alvo.geiger, 3200, 0.015), 260));
    if (alvo.trovao > 0) timers.push(setInterval(() => Math.random() < 0.3 && trovao(), 7000));
  }

  // o que toca em cada terreno / clima / hora
  const TERRENO = {
    planicie: { vento: 0.3, passaros: 0.5, grilos: 0.4 },
    floresta: { vento: 0.15, passaros: 0.9, grilos: 0.7 },
    montanha: { vento: 0.8 },
    rio: { agua: 0.8, passaros: 0.3 },
    deserto: { vento: 0.65 },
    pantano: { agua: 0.25, grilos: 0.9 },
    ruinas: { vento: 0.4 },
    radioativa: { vento: 0.2, geiger: 0.7 },
    esgoto: { agua: 0.6 },
    cidade: { vento: 0.12, murmurio: 0.7, passaros: 0.5, grilos: 0.5 },
  };
  function calcular(e) {
    const t = TERRENO[e.terreno] || TERRENO.planicie;
    const noite = e.periodo === 'noite';
    const dia = e.periodo === 'dia' || e.periodo === 'amanhecer';
    const a = { vento: t.vento || 0, chuva: 0, agua: t.agua || 0, murmurio: (t.murmurio || 0) * (noite ? 0.5 : 1), grilos: noite ? t.grilos || 0 : 0, passaros: dia ? t.passaros || 0 : 0, fogo: e.fogueira ? 0.8 : 0, geiger: t.geiger || 0, trovao: 0 };
    if (e.clima === 'chuva') a.chuva = 0.7;
    if (e.clima === 'acida') a.chuva = 0.6;
    if (e.clima === 'tempestade') (a.chuva = 1), (a.trovao = 1), (a.vento += 0.3);
    if (e.clima === 'neblina') a.vento += 0.2;
    if (e.clima === 'neve') a.vento += 0.4;
    if (a.chuva > 0.5) (a.passaros = 0), (a.grilos *= 0.3);
    return a;
  }
  // `e` = { ligado, vol, terreno, clima, periodo, fogueira }
  function definir(e) {
    ligado = !!e.ligado;
    vol = Math.max(0, Math.min(100, Number(e.vol) || 0));
    alvo = ligado ? calcular(e) : {};
    if (!ligado) {
      if (ac && mestre) mestre.gain.setTargetAtTime(0, ac.currentTime, 0.2);
      limparTimers();
      return;
    }
    if (!iniciarCtx()) return;
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    const t = ac.currentTime;
    mestre.gain.setTargetAtTime((vol / 100) * 0.5, t, 0.4);
    for (const [nome, c] of Object.entries(cam)) c.gain.gain.setTargetAtTime((alvo[nome] || 0) * (nome === 'chuva' ? 0.35 : nome === 'vento' ? 0.5 : nome === 'agua' ? 0.4 : nome === 'murmurio' ? 0.18 : 0.05), t, 0.8);
    agendar();
  }
  const parar = () => definir({ ligado: false });
  RPG.mapaSom = { definir, parar, calcular, estado: () => ({ ligado, vol, alvo: { ...alvo }, ctx: ac ? ac.state : 'nenhum', timers: timers.length }) };
})();
