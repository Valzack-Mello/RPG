// Mundo: facções e território, eventos de mundo, perigos de terreno, armadilhas e prazos de missão.
// Os dados ficam em camp.mapa (faccoes, territorio, armadilhas, mundo) e nas missões (prazo, alvo).
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h } = RPG;
  const lim = (n, a, b) => Math.max(a, Math.min(b, n));
  const DIA = 1440;
  const REL_NOME = { '-2': 'Inimiga', '-1': 'Hostil', '0': 'Neutra', '1': 'Amiga', '2': 'Aliada' };
  const FAT_ENC = { '-2': 1.6, '-1': 1.3, '0': 1, '1': 0.7, '2': 0.4 };
  const FAT_PRECO = { '-2': 1.5, '-1': 1.25, '0': 1, '1': 0.9, '2': 0.8 };
  const CORES = ['#c0392b', '#2e86c1', '#27ae60', '#8e44ad', '#d68910', '#16a085', '#7f8c8d', '#e84393'];
  const sorteio = (n) => 1 + Math.floor(Math.random() * n);
  const rolarExpr = (e) => (RPG.dados && RPG.dados.rolar(e) ? RPG.dados.rolar(e).total : 1);
  const esperar = () => (RPG.dados3d ? RPG.dados3d.esperar() : Promise.resolve());
  const d100 = () => RPG.dados.rolar('1d100').total;

  function cfg(mp) {
    mp.faccoes = Array.isArray(mp.faccoes) ? mp.faccoes : [];
    mp.territorio = mp.territorio && typeof mp.territorio === 'object' ? mp.territorio : {};
    mp.armadilhas = mp.armadilhas && typeof mp.armadilhas === 'object' ? mp.armadilhas : {};
    const m = (mp.mundo = mp.mundo && typeof mp.mundo === 'object' ? mp.mundo : {});
    m.ligado = m.ligado !== false;
    m.chance = m.chance == null ? 20 : lim(parseInt(m.chance, 10) || 0, 0, 100);
    m.ativos = Array.isArray(m.ativos) ? m.ativos : [];
    const v = RPG.viagem.cfg(mp);
    v.hazard = v.hazard && typeof v.hazard === 'object' ? v.hazard : {};
    v.perigosT = v.perigosT !== false;
    return m;
  }

  // ---------- facções e território ----------
  const faccaoEm = (mp, chave) => {
    cfg(mp);
    const id = mp.territorio[chave];
    const f = id ? mp.faccoes.find((x) => x.id === id) : null;
    return f ? { f, rel: lim(parseInt(f.rel, 10) || 0, -2, 2) } : null;
  };
  const fatorEnc = (mp, chave) => {
    const t = faccaoEm(mp, chave);
    return t ? FAT_ENC[t.rel] : 1;
  };
  // o preço muda com a facção do território onde o grupo está e com eventos de mundo
  function fatorPreco(camp) {
    const mp = camp && camp.mapa;
    if (!mp) return 1;
    let f = 1;
    const t = mp.grupo ? faccaoEm(mp, mp.grupo) : null;
    if (t) f *= FAT_PRECO[t.rel];
    return f * mod(mp, 'preco');
  }
  function mudarRel(mp, f, delta) {
    f.rel = lim((parseInt(f.rel, 10) || 0) + delta, -2, 2);
    f.rep = [-8, -4, 0, 4, 8][f.rel + 2];
  }
  // reputação (−10 a +10) → relação (−2 a +2), que já define preços e patrulhas
  const relDeRep = (r) => (r <= -7 ? -2 : r <= -3 ? -1 : r >= 7 ? 2 : r >= 3 ? 1 : 0);
  function mudarRep(mp, f, delta) {
    if (relDeRep(f.rep || 0) !== (f.rel || 0)) f.rep = [-8, -4, 0, 4, 8][(f.rel || 0) + 2];
    f.rep = lim((parseInt(f.rep, 10) || 0) + delta, -10, 10);
    f.rel = relDeRep(f.rep);
  }
  // ao entrar num território de facção: patrulha (hostil) ou ajuda (amiga)
  async function faccaoAoEntrar(camp, mp, chave, tid, ctx) {
    const t = faccaoEm(mp, chave);
    if (!t) return false;
    const { f, rel } = t;
    if (rel < 0) {
      const chance = rel === -2 ? 35 : 20;
      if (Math.random() * 100 >= chance) return false;
      const taxa = rel === -2 ? 10 : 5;
      const quem = RPG.diario.ativa();
      const enc = RPG.viagem.sortearEncontro(tid, RPG.viagem.nivelPerigo(mp, chave));
      return new Promise((ok) => {
        const corpo = h('div', { class: 'evento' }, h('p', { class: 'dialogo-texto' }, `Uma patrulha de ${f.nome} (${REL_NOME[rel].toLowerCase()}) barra o caminho e exige passagem.`));
        let escolheu = false;
        const botoes = [
          { texto: `Pagar pedágio (${taxa} ${RPG.moeda().nl})`, onClick: () => { escolheu = true; if (quem && quem.ouro >= taxa) { RPG.diario.darOuro(quem, -taxa, `pedágio à facção ${f.nome}`); RPG.toast('Passagem comprada.'); } else { RPG.toast('Sem moedas suficientes: a patrulha revista o grupo (−1 Vida).'); RPG.viagem.machucarGrupo(camp, 1); } ctx.mudou(); } },
          { texto: 'Enganar a patrulha (d100 ≤ 50)', onClick: async () => { escolheu = true; const d = d100(); await esperar(); if (d <= 50) RPG.toast(`🎲 ${d}: o grupo engana a patrulha e segue.`); else { RPG.toast(`🎲 ${d}: a patrulha percebe a farsa! (−1 Vida)`); RPG.viagem.machucarGrupo(camp, 1); } ctx.mudou(); } },
        ];
        if (enc) botoes.push({ texto: '⚔ Lutar', tipo: 'primario', onClick: () => { escolheu = true; RPG.viagem.mostrarEncontro(enc, `Patrulha de ${f.nome}: o grupo parte para a briga`); } });
        RPG.modal({ titulo: `🏴 Patrulha — ${f.nome}`, corpo, botoes, aoFechar: () => setTimeout(() => { if (!escolheu) ctx.mudou(); ok(true); }, 0) });
        RPG.diario.registrar(`Patrulha de ${f.nome} no caminho.`);
      });
    }
    if (rel > 0 && Math.random() * 100 < (rel === 2 ? 25 : 15)) {
      const v = RPG.viagem.cfg(mp);
      const c = 1 + Math.floor(Math.random() * 2), a = 1 + Math.floor(Math.random() * 2);
      v.comida += c;
      v.agua += a;
      RPG.diario.registrar(`${f.nome} ajudou o grupo: +${c} comida, +${a} água.`);
      RPG.modal({ titulo: `🏴 ${f.nome}`, corpo: h('div', { class: 'evento' }, h('p', { class: 'dialogo-texto' }, `Batedores de ${f.nome} reconhecem o grupo e dividem mantimentos: +${c} comida, +${a} água.`)), botoes: [{ texto: 'Obrigado', tipo: 'primario' }] });
      ctx.mudou();
      return true;
    }
    return false;
  }

  // ---------- eventos de mundo ----------
  // dez eventos: o d10 escolhe qual
  const EVENTOS = [
    { id: 'festival', dias: 2, preco: 0.9, enc: 0.7 },
    { id: 'feira', dias: 3, preco: 0.8 },
    { id: 'escassez', dias: 4, preco: 1.3, consumo: 1.5 },
    { id: 'praga', dias: 3, consumo: 1.5, vida: 1 },
    { id: 'tempestade', dias: 2, clima: 'tempestade', perder: 10, enc: 1.2 },
    { id: 'neblina', dias: 2, clima: 'neblina', perder: 15, enc: 0.8 },
    { id: 'caravana', dias: 1, ganha: true },
    { id: 'guerra', dias: 4, enc: 1.4, rel: -1 },
    { id: 'tregua', dias: 3, enc: 0.6, rel: 1 },
    { id: 'apagao', dias: 1, perder: 10, enc: 1.3 },
  ];
  const TEXTO_EV = {
    fantasia: {
      festival: ['Festival nas vilas', 'Há festa pelas vilas: preços 10% menores e estradas mais tranquilas.'],
      feira: ['Feira de comerciantes', 'Uma grande feira itinerante: preços 20% menores.'],
      escassez: ['Escassez', 'A comida anda rara: preços 30% maiores e o grupo gasta mais mantimentos.'],
      praga: ['Praga na região', 'Uma doença se espalha: mantimentos acabam mais rápido e cada personagem perde 1 de Vida.'],
      tempestade: ['Tempestade', 'O céu fecha: o clima vira tempestade, é mais fácil se perder e há mais encontros.'],
      neblina: ['Neblina densa', 'Neblina cobre tudo: muito mais fácil se perder, mas poucos enxergam o grupo.'],
      caravana: ['Caravana amiga', 'Uma caravana cruza o grupo e divide mantimentos.'],
      guerra: ['Guerra entre facções', 'Há combates por território: mais encontros e uma facção fica mais hostil.'],
      tregua: ['Trégua', 'Uma trégua acalma a região: menos encontros e uma facção fica mais amistosa.'],
      apagao: ['Eclipse', 'O dia escurece de repente: mais fácil se perder e mais encontros.'],
    },
    cyberpunk: {
      festival: ['Mercado clandestino', 'Um mercado clandestino abriu: preços 10% menores e menos patrulhas.'],
      feira: ['Feira de sucata', 'Uma feira de sucata e peças: preços 20% menores.'],
      escassez: ['Escassez', 'Suprimentos raros: preços 30% maiores e o grupo gasta mais mantimentos.'],
      praga: ['Surto de contaminação', 'Um surto se espalha: mantimentos acabam mais rápido e cada personagem perde 1 de Vida.'],
      tempestade: ['Tempestade de poeira', 'Uma tempestade de poeira: mais fácil se perder e mais encontros.'],
      neblina: ['Névoa tóxica', 'Névoa cobre a região: muito mais fácil se perder.'],
      caravana: ['Comboio amigo', 'Um comboio cruza o grupo e divide suprimentos.'],
      guerra: ['Guerra de gangues', 'Gangues disputam território: mais encontros e uma facção fica mais hostil.'],
      tregua: ['Cessar-fogo', 'Um cessar-fogo acalma a região: menos encontros e uma facção fica mais amistosa.'],
      apagao: ['Apagão', 'A cidade apaga: mais fácil se perder e mais encontros.'],
    },
  };
  const textoEv = (id) => TEXTO_EV[(RPG.cfg() && RPG.cfg().tema) === 'cyberpunk' ? 'cyberpunk' : 'fantasia'][id];
  const evDe = (id) => EVENTOS.find((e) => e.id === id);
  function mod(mp, chave) {
    if (!mp || !mp.mundo || !Array.isArray(mp.mundo.ativos)) return chave === 'perder' ? 0 : 1;
    let r = chave === 'perder' ? 0 : 1;
    for (const a of mp.mundo.ativos) {
      const e = evDe(a.tipo);
      if (e && e[chave] != null) r = chave === 'perder' ? r + e[chave] : r * e[chave];
    }
    return r;
  }
  function iniciar(camp, id) {
    const mp = camp.mapa;
    const m = cfg(mp);
    const e = evDe(id);
    if (!e) return;
    const dia = camp.relogio.dia;
    const ja = m.ativos.find((a) => a.tipo === id);
    if (ja) ja.ate = dia + e.dias;
    else m.ativos.push({ tipo: id, ate: dia + e.dias, clima0: e.clima ? mp.clima || '' : '' });
    if (e.clima) mp.clima = e.clima;
    const extra = [];
    if (e.vida) (RPG.viagem.machucarGrupo(camp, e.vida), extra.push('−1 Vida cada'));
    if (e.ganha) {
      const v = RPG.viagem.cfg(mp);
      const c = 1 + sorteio(4) - 1, a = sorteio(3);
      v.comida += c;
      v.agua += a;
      extra.push(`+${c} comida, +${a} água`);
    }
    if (e.rel && mp.faccoes.length) {
      const cand = mp.faccoes.filter((f) => (e.rel < 0 ? f.rel > -2 : f.rel < 2));
      if (cand.length) {
        const f = cand[sorteio(cand.length) - 1];
        mudarRel(mp, f, e.rel);
        extra.push(`${f.nome}: agora ${REL_NOME[f.rel].toLowerCase()}`);
      }
    }
    const [nome, texto] = textoEv(id);
    RPG.diario.registrar(`🌍 ${nome}${e.dias > 1 ? ` (${e.dias} dias)` : ''}${extra.length ? ' — ' + extra.join(', ') : ''}`);
    RPG.toast(`🌍 ${nome}: ${texto}`);
    if (RPG.mapaMundo) RPG.mapaMundo();
  }
  function expirar(camp) {
    const mp = camp.mapa;
    const m = cfg(mp);
    const dia = camp.relogio.dia;
    const fim = m.ativos.filter((a) => a.ate <= dia);
    if (!fim.length) return;
    m.ativos = m.ativos.filter((a) => a.ate > dia);
    for (const a of fim) {
      const e = evDe(a.tipo);
      if (e && e.clima && mp.clima === e.clima) mp.clima = a.clima0 || '';
      RPG.diario.registrar(`🌍 Terminou: ${textoEv(a.tipo)[0]}.`);
    }
    if (RPG.mapaMundo) RPG.mapaMundo();
  }
  function aoPassarDias(camp, dias) {
    const mp = camp.mapa;
    if (!mp) return;
    const m = cfg(mp);
    expirar(camp);
    if (!m.ligado || m.chance <= 0) return;
    for (let i = 0; i < Math.min(dias, 3); i++) {
      if (Math.random() * 100 >= m.chance) continue;
      const livres = EVENTOS.filter((e) => !m.ativos.some((a) => a.tipo === e.id));
      if (!livres.length) break;
      iniciar(camp, livres[sorteio(livres.length) - 1].id);
    }
  }
  const sortearAgora = (camp) => {
    const m = cfg(camp.mapa);
    const livres = EVENTOS.filter((e) => !m.ativos.some((a) => a.tipo === e.id));
    if (livres.length) iniciar(camp, livres[sorteio(livres.length) - 1].id);
  };

  // ---------- perigos de terreno ----------
  const HAZ = {
    montanha: { chance: 15, nome: 'Queda de pedras', texto: 'Pedras soltas despencam sobre o grupo.', vida: 1 },
    deserto: { chance: 20, nome: 'Calor e sede', texto: 'O calor castiga: o grupo bebe mais água do que devia.', agua: 1 },
    pantano: { chance: 15, nome: 'Lamaçal traiçoeiro', texto: 'O grupo atola na lama e perde 1h para sair.', tempo: 60 },
    floresta: { chance: 8, nome: 'Espinhos e tocas', texto: 'O mato fechado fere os viajantes.', vida: 1 },
    ruinas: { chance: 15, nome: 'Estrutura desabando', texto: 'Uma parede cede e atinge o grupo.', vida: 1 },
    radioativa: { chance: 25, nome: 'Radiação intensa', texto: 'Um bolsão de radiação queima o grupo.', vida: 1 },
    esgoto: { chance: 20, nome: 'Gás tóxico', texto: 'O ar do túnel intoxica o grupo.', vida: 1 },
  };
  const HAZ_NEVE = { chance: 15, nome: 'Gelo fino', texto: 'O gelo racha sob os pés do grupo.', vida: 1 };
  const hazardDe = (mp, tid) => (mp.clima === 'neve' && !HAZ[tid] ? HAZ_NEVE : HAZ[tid] || null);
  // chance (%) de um perigo de terreno ao entrar em `chave`
  function chanceHazard(mp, chave, tid) {
    const v = RPG.viagem.cfg(mp);
    cfg(mp);
    const hz = hazardDe(mp, tid);
    if (!hz || !v.perigosT || mp.estradas[chave]) return 0;
    const base = v.hazard[tid] != null ? lim(parseInt(v.hazard[tid], 10) || 0, 0, 100) : hz.chance;
    const rit = v.ritmo === 'cauteloso' ? 0.6 : v.ritmo === 'forcado' ? 1.3 : 1;
    return lim(Math.round(base * RPG.viagem.MULT_PERIGO[RPG.viagem.nivelPerigo(mp, chave)] * rit), 0, 95);
  }
  function aplicarHazard(camp, mp, tid, ctx) {
    const hz = hazardDe(mp, tid);
    const v = RPG.viagem.cfg(mp);
    const extra = [];
    if (hz.vida) (RPG.viagem.machucarGrupo(camp, hz.vida), extra.push(`cada personagem perde ${hz.vida} de Vida`));
    if (hz.agua) {
      const n = Math.min(v.agua, hz.agua);
      v.agua -= n;
      extra.push(n ? `−${n} água` : 'sem água para perder!');
    }
    if (hz.tempo) (RPG.relogio.avancar(camp, hz.tempo), extra.push('+1h'));
    RPG.diario.registrar(`⚠️ ${hz.nome}: ${extra.join(', ')}.`);
    RPG.modal({ titulo: `⚠️ ${hz.nome}`, corpo: h('div', { class: 'evento' }, h('p', { class: 'dialogo-texto' }, hz.texto), h('p', { class: 'dica' }, extra.join(' · ') + '. Ritmo cauteloso, estradas e níveis menores de perigo reduzem esse risco.')), botoes: [{ texto: 'Continuar', tipo: 'primario' }] });
    ctx.mudou();
  }

  // ---------- armadilhas marcadas à mão ----------
  function armadilhaAoEntrar(camp, mp, chave, dT, ctx) {
    cfg(mp);
    const a = mp.armadilhas[chave];
    if (!a) return false;
    const jaVista = !!a.vista;
    const v = RPG.viagem.cfg(mp);
    const bonus = v.ritmo === 'cauteloso' ? 20 : v.ritmo === 'forcado' ? -15 : 0;
    const chance = lim((a.detectar || 0) + bonus, 5, 95);
    const dispara = () => {
      RPG.viagem.machucarGrupo(camp, a.dano);
      a.vista = true;
      RPG.diario.registrar(`🪤 ${a.nome}: cada personagem perde ${a.dano} de Vida.`);
      ctx.redesenhar(chave);
      ctx.mudou();
      RPG.modal({ titulo: `🪤 ${a.nome}!`, corpo: h('div', { class: 'evento' }, h('p', { class: 'dialogo-texto' }, `O grupo cai na armadilha: cada personagem perde ${a.dano} de Vida.`)), botoes: [{ texto: 'Continuar', tipo: 'primario' }] });
    };
    if (!jaVista && dT > chance) return (dispara(), true);
    // percebida: contornar ou desarmar
    a.vista = true;
    ctx.redesenhar(chave);
    let escolheu = false;
    RPG.modal({
      titulo: `🪤 ${a.nome} à vista`,
      corpo: h('div', { class: 'evento' }, h('p', { class: 'dialogo-texto' }, jaVista ? 'O grupo já conhece esta armadilha.' : `O grupo percebe uma armadilha (${chance}% de chance de notar).`), h('p', { class: 'dica' }, `Dano se disparar: ${a.dano} de Vida por personagem.`)),
      botoes: [
        { texto: 'Contornar (+30min)', onClick: () => { escolheu = true; RPG.relogio.avancar(camp, 30); RPG.toast('O grupo contorna a armadilha.'); ctx.mudou(); } },
        { texto: 'Desarmar (d100 ≤ 50)', tipo: 'primario', onClick: async () => { escolheu = true; const d = d100(); await esperar(); if (d <= 50) { delete mp.armadilhas[chave]; ctx.redesenhar(chave); RPG.diario.registrar(`🪤 ${a.nome} foi desarmada.`); RPG.toast(`🎲 ${d}: armadilha desarmada!`); ctx.mudou(); } else { RPG.toast(`🎲 ${d}: falhou!`); dispara(); } } },
      ],
      aoFechar: () => setTimeout(() => !escolheu && ctx.mudou(), 0),
    });
    return true;
  }

  // chamado depois que o grupo chega a `chave`; devolve true se abriu alguma janela
  async function aoEntrar(camp, mp, chave, tid, dados, ctx) {
    cfg(mp);
    if (armadilhaAoEntrar(camp, mp, chave, dados.armadilha || 100, ctx)) return true;
    const ch = chanceHazard(mp, chave, tid);
    if (ch > 0 && (dados.hazard || 100) <= ch) return (aplicarHazard(camp, mp, tid, ctx), true);
    return faccaoAoEntrar(camp, mp, chave, tid, ctx);
  }

  // ---------- prazos de missão ----------
  const agora = (camp) => (camp.relogio.dia - 1) * DIA + camp.relogio.min;
  const restante = (camp, m) => (m.prazo > 0 ? m.prazo - agora(camp) : null);
  function textoPrazo(min) {
    if (min == null) return '';
    if (min <= 0) return 'prazo esgotado';
    const d = Math.floor(min / DIA), hh = Math.floor((min % DIA) / 60);
    return `restam ${d ? d + 'd ' : ''}${hh}h`;
  }
  function definirPrazo(camp, m, dias, horas) {
    const t = Math.max(0, dias) * DIA + Math.max(0, horas) * 60;
    m.prazo = t > 0 ? agora(camp) + t : 0;
    m.alertas = {};
  }
  function verificarPrazos(camp) {
    for (const m of camp.missoes || []) {
      if (m.status !== 'ativa' || !(m.prazo > 0)) continue;
      const r = restante(camp, m);
      const al = (m.alertas = m.alertas || {});
      if (r <= 0 && !al.fim) {
        al.fim = al.a6 = al.a24 = true;
        RPG.toast(`⏰ O prazo da missão "${m.titulo}" esgotou!`);
        RPG.diario.registrar(`⏰ Prazo esgotado: ${m.titulo}`);
      } else if (r > 0 && r <= 360 && !al.a6) {
        al.a6 = al.a24 = true;
        RPG.toast(`⏳ Missão "${m.titulo}": ${textoPrazo(r)}!`);
      } else if (r > 360 && r <= DIA && !al.a24) {
        al.a24 = true;
        RPG.toast(`⏳ Missão "${m.titulo}": ${textoPrazo(r)}.`);
      }
    }
  }
  // o hexágono onde fica o objetivo da missão: o marcado à mão ou o local que contém o ponto da missão
  function alvoDe(camp, m) {
    if (m.alvo) return m.alvo;
    if (!m.pontoId) return '';
    const contem = (ent, n) => {
      if (!ent || n > 3) return false;
      if (ent.id === m.pontoId) return true;
      return (ent.pontos || []).some((x) => x.ref && (x.ref === m.pontoId || contem(RPG.wiki.achaEntrada(x.ref), n + 1)));
    };
    for (const [k, id] of Object.entries(camp.mapa.locais || {})) if (contem(RPG.wiki.achaEntrada(id), 0)) return k;
    return '';
  }

  function aoAvancar(camp, dias) {
    if (dias > 0) aoPassarDias(camp, dias);
    verificarPrazos(camp);
  }

  RPG.mundo = { cfg, REL_NOME, FAT_ENC, FAT_PRECO, CORES, faccaoEm, fatorEnc, fatorPreco, mudarRel, mudarRep, relDeRep, EVENTOS, textoEv, mod, iniciar, aoPassarDias, sortearAgora, HAZ, chanceHazard, aoEntrar, textoPrazo, restante, definirPrazo, verificarPrazos, alvoDe, aoAvancar, agora };
})();
