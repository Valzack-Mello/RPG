// Viagem: mantimentos (comida e água por dia), estradas, travessia de rios, encontros aleatórios e acampamento.
// Tudo é guardado em camp.mapa.viagem e controlado pelo painel "🧭 Viagem" do Mapa.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h } = RPG;
  const ENC_PADRAO = { planicie: 8, floresta: 18, rio: 12, montanha: 15, deserto: 15, pantano: 20, ruinas: 18, radioativa: 20, esgoto: 20, rua: 4, praca: 4, beco: 14, portao: 4, muralha: 2, ponte: 8, cais: 10, jardim: 6, casa: 3, lago: 8, colina: 10, praia: 8, neve: 16, vulcao: 25, vila: 4, cidade: 4, castelo: 6, fazenda: 5, templo: 5, cemiterio: 18, abandonada: 18, caverna: 22, mina: 20, acampamento: 6, torre: 10 };
  // ---------- ritmo de viagem ----------
  const RITMOS = {
    cauteloso: { nome: '🐢 Cauteloso', tempo: 1.5, enc: 0.6, perder: -10, achar: 20, dica: 'Mais lento (×1,5), bem menos emboscadas, menos chance de se perder e acha mais coisas.' },
    normal: { nome: '🚶 Normal', tempo: 1, enc: 1, perder: 0, achar: 0, dica: 'Ritmo padrão.' },
    forcado: { nome: '🏃 Forçado', tempo: 0.75, enc: 1.4, perder: 10, achar: -20, dica: 'Mais rápido (×0,75), mas mais encontros, mais risco de se perder, gasta o dobro de mantimentos e acumula fadiga.' },
  };
  // ---------- perigo por região (0 = seguro … 5 = mortal; 2 = normal) ----------
  const NIVEIS = ['Seguro', 'Baixo', 'Normal', 'Alto', 'Muito alto', 'Mortal'];
  const MULT_PERIGO = [0, 0.5, 1, 1.5, 2, 3];
  // ---------- perdido ----------
  const PERDER_PADRAO = { floresta: 20, pantano: 25, deserto: 25, montanha: 15, ruinas: 10, radioativa: 15, esgoto: 25 };
  const NAV_PADRAO = 'bússola, mapa, guia, gps, astrolábio';
  const CLIMA_PERDER = { neblina: 15, tempestade: 10, neve: 10, chuva: 5, acida: 5 };
  const lim = (n, a, b) => Math.max(a, Math.min(b, n));

  function cfg(mp) {
    const v = (mp.viagem = mp.viagem || {});
    v.comida = lim(parseInt(v.comida, 10) || 0, 0, 999);
    v.agua = lim(parseInt(v.agua, 10) || 0, 0, 999);
    v.consumo = v.consumo == null ? 1 : lim(parseInt(v.consumo, 10) || 0, 0, 10);
    v.penalidade = v.penalidade === 'vida' ? 'vida' : 'aviso';
    v.rio = v.rio == null ? 25 : lim(parseInt(v.rio, 10) || 0, 0, 100);
    v.acampar = v.acampar == null ? 20 : lim(parseInt(v.acampar, 10) || 0, 0, 100);
    v.enc = v.enc && typeof v.enc === 'object' ? v.enc : {};
    v.ritmo = RITMOS[v.ritmo] ? v.ritmo : 'normal';
    v.fadiga = lim(parseInt(v.fadiga, 10) || 0, 0, 9);
    v.perder = v.perder && typeof v.perder === 'object' ? v.perder : {};
    v.navItens = typeof v.navItens === 'string' ? v.navItens : NAV_PADRAO;
    return v;
  }
  const chanceEnc = (mp, t) => {
    const v = cfg(mp);
    return v.enc[t] != null ? lim(parseInt(v.enc[t], 10) || 0, 0, 100) : ENC_PADRAO[t] != null ? ENC_PADRAO[t] : 10;
  };
  const rolar = (p) => Math.random() * 100 < p;

  // "2", "1d3", "2d4+1" -> quantidade (1 a 8)
  function qtdDe(txt) {
    const m = /^\s*(\d+)\s*d\s*(\d+)\s*([+-]\s*\d+)?\s*$/i.exec(String(txt || ''));
    if (m) {
      let n = 0;
      for (let i = 0; i < Math.min(20, +m[1]); i++) n += 1 + Math.floor(Math.random() * Math.max(1, +m[2]));
      if (m[3]) n += parseInt(m[3].replace(/\s/g, ''), 10);
      return lim(n, 1, 8);
    }
    return lim(parseInt(txt, 10) || 1, 1, 8);
  }

  // criaturas da Wiki que aparecem neste terreno ("Aparece em" na ficha da criatura)
  function candidatos(terreno) {
    const sec = RPG.wiki.achaSecao('perigos');
    if (!sec) return [];
    return sec.categorias.flatMap((c) => c.entradas).filter((e) => e.criatura && Array.isArray(e.criatura.habitat) && e.criatura.habitat.includes(terreno));
  }
  // nível de perigo do hexágono: o marcado à mão; sem marca, um hexágono com local (vila etc.) é seguro e o resto é normal
  function nivelPerigo(mp, chave) {
    const n = mp.perigo && mp.perigo[chave];
    if (n != null) return lim(parseInt(n, 10) || 0, 0, 5);
    return mp.locais && mp.locais[chave] ? 0 : 2;
  }
  // quanto maior o perigo, mais as criaturas fortes (mais Vida) aparecem e em maior número
  function sortearEncontro(terreno, nivel) {
    const l = candidatos(terreno);
    if (!l.length) return null;
    nivel = nivel == null ? 2 : nivel;
    const vidas = l.map((e) => Number(e.criatura.vida) || 1);
    const mn = Math.min(...vidas), mx = Math.max(...vidas);
    const pesos = l.map((e, i) => {
      const rank = mx > mn ? (vidas[i] - mn) / (mx - mn) : 0.5;
      return Math.max(0.15, 1 + (nivel - 2) * (rank - 0.5) * 1.6);
    });
    let t = Math.random() * pesos.reduce((a, b) => a + b, 0), idx = 0;
    for (; idx < l.length - 1; idx++) {
      if ((t -= pesos[idx]) < 0) break;
    }
    const ent = l[idx];
    let qtd = qtdDe(ent.criatura.encQtd);
    if (nivel >= 4) qtd += nivel - 3;
    else if (nivel <= 1) qtd -= 1;
    return { ent, qtd: lim(qtd, 1, 8) };
  }

  // janela do encontro: lutar (monta a Batalha) ou evitar
  function mostrarEncontro(enc, contexto, aoEvitar) {
    const { ent, qtd } = enc;
    const img = ent.criatura.imagem || ent.imagem || '';
    const corpo = h('div', { class: 'evento encontro' },
      img ? h('img', { class: 'enc-img', src: img, alt: '' }) : null,
      h('p', { class: 'dialogo-texto' }, `${contexto || 'No caminho'}, o grupo dá de cara com ${qtd > 1 ? qtd + '× ' : ''}${ent.nome}.`),
      ent.descricao ? h('p', { class: 'dica' }, ent.descricao) : null);
    let escolheu = false;
    RPG.modal({
      titulo: '⚠️ Encontro!',
      corpo,
      botoes: [
        { texto: 'Evitar', onClick: () => ((escolheu = true), aoEvitar && aoEvitar()) },
        {
          texto: '⚔ Lutar',
          tipo: 'primario',
          onClick: () => {
            escolheu = true;
            const r = RPG.eventos.aplicar({ criaturaRef: ent.id, criaturaQtd: qtd }, 'Encontro');
            RPG.diario.registrar(`Encontro: ${qtd > 1 ? qtd + '× ' : ''}${ent.nome}`);
            RPG.aoMudarRelogio && RPG.aoMudarRelogio();
            if (r.batalha && RPG.irPara) RPG.irPara('batalha');
          },
        },
      ],
      aoFechar: () => {
        if (!escolheu && aoEvitar) setTimeout(aoEvitar, 0);
      },
    });
  }
  // sorteia o encontro do terreno; devolve true se abriu a janela
  // `chave` (opcional) liga o perigo da região e o ritmo da viagem à chance
  function rolarEncontro(mp, terreno, chance, contexto, aoEvitar, chave) {
    let c = chance != null ? chance : chanceEnc(mp, terreno);
    let nivel = 2;
    if (chave) {
      nivel = nivelPerigo(mp, chave);
      c = c * MULT_PERIGO[nivel] * RITMOS[cfg(mp).ritmo].enc;
      if (RPG.mundo) c = c * RPG.mundo.fatorEnc(mp, chave) * RPG.mundo.mod(mp, 'enc');
    }
    if (!rolar(Math.min(95, c))) return false;
    const enc = sortearEncontro(terreno, nivel);
    if (!enc) return false;
    if (chave && RPG.eventos && RPG.eventos.registrarDescoberta) RPG.eventos.registrarDescoberta(mp, chave, 'fauna', enc.ent.nome, 'Avistado em um encontro');
    mostrarEncontro(enc, contexto, aoEvitar);
    return true;
  }

  // ao entrar num hexágono: estrada nos dois lados corta o tempo; rio sem ponte tem risco
  // o ritmo de forçar só rende enquanto o grupo não está exausto (fadiga 4+)
  // exausto = fadiga do ritmo forçado alta OU alguém do grupo com o medidor de cansaço quase no fim (≤2)
  function exausto(camp, mp) {
    if (cfg(mp).fadiga >= 4) return true;
    if (!camp || !RPG.medidores) return false;
    return (camp.grupo || []).some((f) => { const m = RPG.medidores.cansaco(f); return m && m.v <= 2; });
  }
  function fatorTempo(mp) {
    const v = cfg(mp);
    return v.ritmo === 'forcado' && exausto(RPG.getCamp && RPG.getCamp(), mp) ? 1 : RITMOS[v.ritmo].tempo;
  }
  function custoMin(mp, origem, destino, horas) {
    const base = Math.round(horas * 60);
    const comEstrada = mp.estradas && mp.estradas[origem] && mp.estradas[destino] ? Math.max(30, Math.round(base / 2)) : base;
    return Math.max(15, Math.round((comEstrada * fatorTempo(mp) * (RPG.transporte ? RPG.transporte.fator(mp, destino) : 1)) / 5) * 5);
  }
  // depois de cada passo: o ritmo forçado cansa o grupo
  function aoAndar(mp) {
    const v = cfg(mp);
    if (v.ritmo === 'forcado') {
      v.fadiga = Math.min(9, v.fadiga + 1);
      if (v.fadiga === 4) RPG.toast('🥵 O grupo está exausto: o ritmo forçado já não rende e o risco de se perder aumenta. Acampe para recuperar.');
    }
  }

  // ---------- perdido e navegação ----------
  function bonusNavegacao(camp, mp) {
    const palavras = cfg(mp).navItens.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
    if (!palavras.length || !RPG.blocos || !RPG.blocos.itensDoInventario) return { bonus: 0, itens: [] };
    const achados = new Set();
    for (const f of camp.grupo || [])
      for (const { it } of RPG.blocos.itensDoInventario(f)) {
        const n = String(it.nome || '').toLowerCase();
        const p = palavras.find((w) => n.includes(w));
        if (p) achados.add(it.nome || p);
      }
    return { bonus: Math.min(30, achados.size * 15), itens: [...achados] };
  }
  // chance (%) de o grupo se perder ao entrar em `destino`
  function chancePerder(camp, mp, terreno, destino) {
    if (mp.estradas && mp.estradas[destino]) return { chance: 0, detalhe: [] };
    const v = cfg(mp);
    const base = v.perder[terreno] != null ? lim(parseInt(v.perder[terreno], 10) || 0, 0, 100) : PERDER_PADRAO[terreno] || 0;
    if (base <= 0) return { chance: 0, detalhe: [] };
    const det = [];
    let c = base;
    const rit = RITMOS[v.ritmo].perder;
    if (rit) (c += rit, det.push(`ritmo ${rit > 0 ? '+' : ''}${rit}`));
    if (v.ritmo === 'forcado' && exausto(camp, mp)) (c += 10, det.push('exaustão +10'));
    const ev = RPG.mundo ? RPG.mundo.mod(mp, 'perder') : 0;
    if (ev) (c += ev, det.push(`evento +${ev}`));
    const cl = CLIMA_PERDER[mp.clima];
    if (cl) (c += cl, det.push(`clima +${cl}`));
    const nav = bonusNavegacao(camp, mp);
    if (nav.bonus) (c -= nav.bonus, det.push(`${nav.itens.join(', ')} −${nav.bonus}`));
    return { chance: lim(c, 0, 90), detalhe: det, base };
  }

  // ---------- explorar região: tabela de achados por terreno ----------
  const TEXTOS = {
    fantasia: {
      nada: ['Nada de especial', 'O grupo vasculhou a região e não achou nada que valha a pena.'],
      agua: ['Fonte de água limpa', 'Uma nascente escondida: o grupo enche os cantis.'],
      comida: ['Caça e frutos', 'O grupo encontra o que comer: caça pequena e frutos silvestres.'],
      ruina: ['Ruínas esquecidas', 'Entre o mato aparecem ruínas antigas, com algumas moedas esquecidas.'],
      corpo: ['Viajante morto', 'Um viajante morto à beira do caminho; os pertences ainda estão com ele.'],
      hostil: ['Rastros recentes!', 'O grupo descobre um acampamento hostil — e eles perceberam vocês.'],
      armadilha: ['Armadilha!', 'O terreno trai o grupo: uma armadilha ou queda machuca todo mundo.'],
    },
    cyberpunk: {
      nada: ['Nada de especial', 'Só sucata e poeira. Nada de útil por aqui.'],
      agua: ['Cano de água limpa', 'Um cano intacto com água filtrada. Dá para encher os recipientes.'],
      comida: ['Ração esquecida', 'Latas e rações ainda lacradas num esconderijo.'],
      ruina: ['Esconderijo abandonado', 'Um esconderijo de saqueadores, com algumas moedas cripto.'],
      corpo: ['Corpo de saqueador', 'Um corpo recente. Os bolsos ainda têm algo.'],
      hostil: ['Rastros recentes!', 'O grupo cai num posto de uma gangue — e eles viram vocês.'],
      armadilha: ['Armadilha / radiação!', 'Uma armadilha improvisada ou um bolsão de radiação fere todo o grupo.'],
    },
  };
  const AGUA = { rio: 30, floresta: 14, pantano: 10, planicie: 10, montanha: 8, deserto: 2 };
  const COMIDA = { floresta: 22, planicie: 16, pantano: 12, rio: 14, montanha: 6, deserto: 3 };
  // pesos dos achados (somam o que somarem; o d100 é escalado)
  function tabelaAchados(terreno, nivel, vezes, ritmo) {
    const bonus = 1 + RITMOS[ritmo].achar / 100;
    const bom = (x) => Math.max(0, x * bonus);
    return [
      ['nada', 30 + vezes * 12],
      ['agua', bom(AGUA[terreno] != null ? AGUA[terreno] : 6) * (RPG.mapaExtra ? RPG.mapaExtra.fatorAgua() : 1) / (1 + vezes * 0.4)],
      ['comida', bom(COMIDA[terreno] != null ? COMIDA[terreno] : 6) * (RPG.mapaExtra ? RPG.mapaExtra.fatorComida() : 1) / (1 + vezes * 0.4)],
      ['ruina', bom(terreno === 'ruinas' ? 25 : 10) / (1 + vezes * 0.5)],
      ['corpo', bom(8 + nivel * 2) / (1 + vezes * 0.4)],
      ['hostil', nivel > 0 && candidatos(terreno).length ? 4 + nivel * 5 : 0],
      ['armadilha', nivel > 0 ? 3 + nivel * 3 : 0],
    ].filter((x) => x[1] > 0);
  }
  // `d100` = resultado do dado (1 a 100); devolve a chave do achado
  function escolherAchado(tab, d100) {
    const soma = tab.reduce((a, b) => a + b[1], 0);
    let acc = 0;
    for (const [k, p] of tab) {
      acc += (p / soma) * 100;
      if (d100 <= acc + 1e-9) return k;
    }
    return tab[tab.length - 1][0];
  }
  const textosDoTema = () => TEXTOS[(RPG.cfg() && RPG.cfg().tema) === 'cyberpunk' ? 'cyberpunk' : 'fantasia'];

  function travessiaRio(mp, destino, terreno) {
    if (terreno !== 'rio' || (mp.estradas && mp.estradas[destino])) return null;
    const v = cfg(mp);
    if (!rolar(v.rio)) return { ok: true };
    const perdeu = v.comida > 0;
    if (perdeu) v.comida -= 1;
    return { ok: false, extraMin: 60, perdeu };
  }

  const perderVida = (f, n) => {
    const b = (f.blocos || []).find((x) => x.auto === 'vida');
    if (b) b.marcados = Math.max(1, (b.marcados || 0) - n);
  };
  const machucarGrupo = (camp, n) => (camp.grupo || []).forEach((f) => perderVida(f, n));
  // chamado pelo relógio quando passam dias (o grupo precisa estar no mapa)
  // prévia de uma viagem: caminho = lista de chaves (começa onde o grupo está); minutos = tempo total
  function previa(camp, mp, caminho, minutos) {
    const v = cfg(mp);
    const dias = Math.floor((camp.relogio.min + minutos) / 1440);
    const forc = v.ritmo === 'forcado' ? 2 : 1;
    const mod = RPG.mundo ? RPG.mundo.mod(mp, 'consumo') : 1;
    const precisa = v.consumo > 0 && dias > 0 ? Math.ceil(v.consumo * dias * forc * mod) : 0;
    const dest = caminho.slice(1);
    let livre = 1;
    for (const k of dest) livre *= 1 - Math.min(100, chancePerder(camp, mp, mp.terreno[k] || 'planicie', k).chance) / 100;
    const cans = (camp.grupo || []).map((f) => {
      const m = RPG.medidores && RPG.medidores.cansaco(f);
      const perda = m ? RPG.medidores.perdaAndar(m, minutos, v.ritmo) : 0;
      return { nome: f.nome, de: m ? m.v : null, para: m ? Math.max(0, Math.round((m.v - perda - (m.acc || 0) * 0) * 10) / 10) : null };
    });
    return { min: minutos, passos: dest.length, dias, comida: precisa, agua: precisa, sobraComida: v.comida - precisa, sobraAgua: v.agua - precisa, perder: Math.round((1 - livre) * 100), cans, falta: precisa > v.comida || precisa > v.agua };
  }
  function aoPassarDias(camp, dias) {
    const mp = camp.mapa;
    if (!mp || !mp.grupo || dias <= 0) return;
    const v = cfg(mp);
    if (v.consumo <= 0) return;
    let precisa = Math.ceil(v.consumo * dias * (v.ritmo === 'forcado' ? 2 : 1) * (RPG.mundo ? RPG.mundo.mod(mp, 'consumo') : 1));
    // mantimentos já pagos ao descansar (veja acampar) abatem o gasto do dia
    const credC = Math.min(precisa, v.credComida || 0), credA = Math.min(precisa, v.credAgua || 0);
    v.credComida = (v.credComida || 0) - credC;
    v.credAgua = (v.credAgua || 0) - credA;
    // mantimentos por raça: só consome quem tem um Estado de comida (ou de água); se ninguém precisa, não gasta
    const Q = RPG.medidores ? RPG.medidores.quemConsome : null;
    const parte = (tipo, x) => { if (!Q) return x; const q = Q(camp, tipo); return q.total ? Math.ceil((x * q.n) / q.total) : x; };
    const precC = parte('comida', precisa - credC), precA = parte('agua', precisa - credA);
    precisa = Math.max(precC, precA);
    const falta = [];
    RPG.mapaExtra && RPG.mapaExtra.reg(camp, 'gasto', `Consumiu ${precC} de comida e ${precA} de água (${dias} dia(s)).`, { comida: precC, agua: precA });
    for (const [k, nome, pc] of [['comida', 'comida', precC], ['agua', 'água', precA]]) {
      if (v[k] >= pc) v[k] -= pc;
      else {
        v[k] = 0;
        falta.push(nome);
      }
    }
    RPG.medidores && RPG.medidores.aoPassarDia(camp, dias, falta);
    if (falta.length && RPG.eventos) RPG.eventos.disparar('sem_mantimento', RPG.eventos.ctxBase({ falta: falta.map((x) => (x === 'água' ? 'agua' : x)) }));
    if (falta.length) {
      const txt = `Sem ${falta.join(' e ')}!`;
      RPG.toast('⚠️ ' + txt + (v.penalidade === 'vida' ? ' Cada personagem perde Vida.' : ''));
      RPG.diario && RPG.diario.registrar('Mantimentos: ' + txt);
      if (v.penalidade === 'vida') (camp.grupo || []).forEach((f) => perderVida(f, dias));
    } else if (v.comida <= v.consumo * 2 || v.agua <= v.consumo * 2) {
      RPG.toast(`🍖 ${v.comida} comida · 💧 ${v.agua} água: está acabando.`);
    }
    if (RPG.mapaProv) RPG.mapaProv();
  }

  RPG.viagem = { exausto, previa, machucarGrupo, RITMOS, NIVEIS, MULT_PERIGO, PERDER_PADRAO, NAV_PADRAO, nivelPerigo, fatorTempo, aoAndar, bonusNavegacao, chancePerder, tabelaAchados, escolherAchado, textosDoTema, cfg, chanceEnc, rolar, qtdDe, candidatos, sortearEncontro, mostrarEncontro, rolarEncontro, custoMin, travessiaRio, aoPassarDias, ENC_PADRAO };
})();
