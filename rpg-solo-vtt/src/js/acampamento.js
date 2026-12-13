// Aba "Acampamento": Moral do grupo (geral + laços entre pares) e Fogo de acampamento (uma atividade por personagem, por dia).
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (t, a, ...c) => RPG.h(t, a, ...c.filter((x) => x !== null && x !== undefined && x !== false));
  const camp = () => RPG.getCamp();
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const d = (n) => 1 + Math.floor(Math.random() * n);

  // ---------- dados ----------
  const GERAL = [[0, 'Desmoralizado', '😞', 'O grupo está no limite: −1 nas atividades do fogo.'], [2, 'Abatido', '😟', '−1 nas atividades do fogo.'], [4, 'Cansado', '😐', 'Sem efeitos.'], [6, 'Firme', '🙂', 'Sem efeitos.'], [8, 'Inspirado', '😄', '+1 nas atividades do fogo.'], [10, 'Invencível', '🤩', '+1 nas atividades do fogo.']];
  const nivelGeral = (v) => { let r = GERAL[0]; for (const g of GERAL) if (v >= g[0]) r = g; return r; };
  const nivelLaco = (v) => (v <= 2 ? ['Rivais', '⚔️'] : v <= 4 ? ['Tensos', '😠'] : v === 5 ? ['Neutros', '😶'] : v <= 8 ? ['Amigos', '🤝'] : ['Inseparáveis', '💞']);
  const chave = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
  const modMoral = (m) => (m.geral >= 8 ? 1 : m.geral <= 3 ? -1 : 0);
  const modExtra = (f) => (RPG.clima ? RPG.clima.modFogo(camp()) : 0) + (RPG.males && f ? RPG.males.modFogo(f) : 0);

  function db() {
    const c = camp();
    const m = (c.moral = c.moral && typeof c.moral === 'object' ? c.moral : {});
    m.geral = lim(Math.round(Number(m.geral)), 0, 10); if (Number.isNaN(m.geral)) m.geral = 5;
    m.lacos = m.lacos && typeof m.lacos === 'object' ? m.lacos : {};
    m.log = Array.isArray(m.log) ? m.log : [];
    return m;
  }
  function fogoDb() {
    const c = camp();
    const f = (c.fogo = c.fogo && typeof c.fogo === 'object' ? c.fogo : {});
    const dia = c.relogio ? c.relogio.dia : 1;
    if (f.dia !== dia) { f.dia = dia; f.feito = {}; f.noite = false; }
    f.feito = f.feito || {};
    return f;
  }
  const laco = (a, b) => { const v = db().lacos[chave(a, b)]; return v === undefined ? 5 : v; };
  function mexerGeral(n) { const m = db(); m.geral = lim(m.geral + n, 0, 10); return m.geral; }
  function mexerLaco(a, b, n) { const m = db(); const k = chave(a, b); m.lacos[k] = lim(laco(a, b) + n, 0, 10); return m.lacos[k]; }
  const nomeDe = (id) => ((camp().grupo || []).find((f) => f.id === id) || {}).nome || '?';

  // ---------- atividades ----------
  const AGUA = /(^|[^\p{L}])(água|rio|lago|mar|oceano|pântano|costa|praia|ilha|cais)($|[^\p{L}])/iu;
  function terrenoNome() {
    const mp = camp().mapa;
    if (!mp || !mp.grupo) return '';
    const t = (mp.terreno || {})[mp.grupo];
    const x = RPG.terrenos ? RPG.terrenos()[t] : null;
    return (x && x.nome) || String(t || '');
  }
  const mant = () => { const mp = camp().mapa; return mp && RPG.viagem ? RPG.viagem.cfg(mp) : null; };
  const vidaBloco = (f) => (f.blocos || []).find((b) => b.auto === 'vida');
  function saciarGrupo(n) {
    for (const p of camp().grupo || []) for (const m of RPG.medidores.lista(p)) if (m.tipo === 'comida') m.v = lim(m.v + n, 0, 10);
  }
  const ATIVS = [
    { id: 'cozinhar', ic: '🍲', rot: 'Cozinhar', dica: 'Gasta 1 de comida; o grupo come bem.', ok: () => { const v = mant(); return !v || v.comida >= 1 ? '' : 'Sem comida nos mantimentos.'; },
      fazer: (f, r, o) => { const v = mant(); if (v) v.comida -= 1; if (r >= 12) { saciarGrupo(3); mexerGeral(1); return `${f.nome} preparou um banquete! O grupo matou a fome (+3) e a moral subiu.`; } if (r >= 7) { saciarGrupo(2); return `${f.nome} cozinhou uma refeição quente (fome +2).`; } saciarGrupo(1); return `${f.nome} queimou o jantar… mas deu pra comer (fome +1).`; } },
    { id: 'cacar', ic: '🏹', rot: 'Caçar', dica: 'Traz comida; pode se ferir.', ok: () => '',
      fazer: (f, r) => { const v = mant(); if (r >= 14) { if (v) v.comida += 3; return `${f.nome} abateu uma boa presa (+3 de comida).`; } if (r >= 7) { if (v) v.comida += 1; return `${f.nome} caçou um animalzinho (+1 de comida).`; } if (r <= 3) { const b = vidaBloco(f); if (b) b.marcados = Math.max(1, (b.marcados || 0) - 1); return `${f.nome} voltou de mãos vazias e ferido (−1 de vida).`; } return `${f.nome} não achou nada.`; } },
    { id: 'pescar', ic: '🎣', rot: 'Pescar', dica: 'Só funciona perto de água.', ok: () => (!camp().mapa || !camp().mapa.grupo || AGUA.test(terrenoNome()) ? '' : 'Não há água por perto (' + (terrenoNome() || 'terreno desconhecido') + ').'),
      fazer: (f, r) => { const v = mant(); if (r >= 12) { if (v) v.comida += 3; return `${f.nome} pescou bastante (+3 de comida).`; } if (r >= 6) { if (v) v.comida += 1; return `${f.nome} fisgou um peixe (+1 de comida).`; } return `${f.nome} não pegou nada.`; } },
    { id: 'vigiar', ic: '👁️', rot: 'Vigiar', dica: 'Protege o sono do grupo.', ok: () => '',
      fazer: (f, r) => { if (r >= 8) return `${f.nome} vigiou a noite toda: o acampamento está seguro.`; if (r <= 3) { mexerGeral(-1); return `${f.nome} cochilou no posto… a noite foi tensa (moral −1).`; } return `${f.nome} vigiou, mas com sono. Noite sem sustos.`; } },
    { id: 'consertar', ic: '🔧', rot: 'Consertar / afiar', dica: 'Deixa as armas melhores por um tempo.', ok: () => '',
      fazer: (f, r) => { if (r >= 8) { RPG.blocos.aplicarCondicao(f.efeitos = f.efeitos || [], { tipo: 'Aumento de dano', valor: 1, rodadas: 3 }); return `${f.nome} afiou as armas: +1 de dano por golpe na próxima batalha.`; } return `${f.nome} tentou consertar, mas sem resultado.`; } },
    { id: 'conversar', ic: '🗣️', rot: 'Conversar', dica: 'Escolha com quem; melhora (ou piora) o laço.', par: true, ok: () => ((camp().grupo || []).length > 1 ? '' : 'Precisa de mais alguém no grupo.'),
      fazer: (f, r, o) => { if (!o.par) return `${f.nome} ficou sozinho com os pensamentos.`; const outro = nomeDe(o.par); if (r >= 8) { const n = mexerLaco(f.id, o.par, 1); if (r >= 16) mexerGeral(1); return `${f.nome} e ${outro} conversaram até tarde. Laço: ${nivelLaco(n)[0]}.`; } if (r <= 3) { const n = mexerLaco(f.id, o.par, -1); return `${f.nome} e ${outro} discutiram. Laço: ${nivelLaco(n)[0]}.`; } return `${f.nome} e ${outro} trocaram algumas palavras.`; } },
    { id: 'descansar', ic: '🛌', rot: 'Descansar', dica: 'Recupera 1 de vida.', ok: () => '',
      fazer: (f) => { const b = vidaBloco(f); if (b && b.total) { const antes = b.marcados || 0; b.marcados = Math.min(b.total, antes + 1); return `${f.nome} descansou (${b.marcados > antes ? '+1 de vida' : 'já estava inteiro'}).`; } return `${f.nome} descansou.`; } },
  ];

  function cardReputacao(salvar, redesenhar) {
    const mp = camp().mapa;
    const fs = (mp && mp.faccoes) || [];
    const W = RPG.mundo;
    return h('section', { class: 'or-card' }, h('h3', {}, '🏴 Reputação'),
      h('p', { class: 'dica' }, 'Quanto cada facção gosta do grupo (−10 a +10). A reputação define a relação: preços, patrulhas e ajuda dentro do território dela.'),
      ...(fs.length ? fs.map((f) => {
        if (W.relDeRep(f.rep || 0) !== (f.rel || 0)) f.rep = [-8, -4, 0, 4, 8][(f.rel || 0) + 2];
        const rep = f.rep || 0;
        return h('div', { class: 'rp-fac' },
          h('i', { class: 'rp-cor', style: `background:${f.cor}` }),
          h('div', { class: 'rp-txt' }, h('b', {}, f.nome), h('small', { class: 'dica' }, `${W.REL_NOME[f.rel]} · preços ×${W.FAT_PRECO[f.rel]} · encontros ×${W.FAT_ENC[f.rel]}`),
            h('div', { class: 'ac-barra', role: 'img', 'aria-label': `Reputação ${rep}` }, h('i', { style: `width:${(rep + 10) * 5}%` }))),
          h('button', { type: 'button', class: 'btn-mini', 'aria-label': 'Piorar reputação', onClick: () => { W.mudarRep(mp, f, -1); salvar(); redesenhar(); } }, '−'),
          h('b', { class: 'ac-laco-v' }, (rep > 0 ? '+' : '') + rep),
          h('button', { type: 'button', class: 'btn-mini', 'aria-label': 'Melhorar reputação', onClick: () => { W.mudarRep(mp, f, 1); salvar(); redesenhar(); } }, '+'));
      }) : [h('p', { class: 'vazio' }, 'Nenhuma facção ainda. Crie no Mapa, botão 🏴 Facções.')]));
  }

  // Kit de acampamento: qualquer item com a tag "Acampamento" na mochila de alguém do grupo (não é gasto)
  const ehKit = (it) => {
    const e = it.wikiId && RPG.wiki.achaEntrada(it.wikiId);
    return RPG.norm(String((e && e.tag) || it.tag || '')).trim() === 'acampamento';
  };
  const temKit = () => (camp().grupo || []).some((f) => (f.blocos || []).some((b) => Array.isArray(b.itens) && b.itens.some(ehKit)));
  // '' = pode montar; senão, o motivo
  function impedimento() {
    if (!camp().mapa || !camp().mapa.grupo) return 'O grupo ainda não está no mapa.';
    return temKit() ? '' : 'Falta o Kit de acampamento na mochila de alguém do grupo.';
  }
  function montar() {
    const motivo = impedimento();
    if (motivo) return RPG.toast(motivo);
    RPG.app.abrirAcampamento();
  }

  function render(container, c0, o) {
    const M = db();
    const F = fogoDb();
    const salvar = () => o.mudou();
    const geralEl = h('div', { class: 'ac-geral' });
    const lacosEl = h('div', { class: 'ac-lacos' });
    const fogoEl = h('div', { class: 'ac-fogo' });
    const logEl = h('div', { class: 'ac-log' });
    const escolha = {}; // personagem → par escolhido (para "Conversar")

    function nota(txt) { M.log.unshift({ id: RPG.uid(), dia: camp().relogio.dia, texto: String(txt).slice(0, 300) }); M.log.length = Math.min(M.log.length, 60); RPG.diario.registrar('🔥 ' + txt); }

    function desenharGeral() {
      const g = nivelGeral(M.geral);
      geralEl.replaceChildren(
        h('div', { class: 'ac-geral-topo' },
          h('span', { class: 'ac-face' }, g[2]),
          h('div', {}, h('b', {}, g[1]), h('small', { class: 'dica' }, g[3])),
          h('div', { class: 'ac-botoes' },
            h('button', { type: 'button', class: 'btn-mini', 'aria-label': 'Diminuir moral', onClick: () => (mexerGeral(-1), salvar(), desenharTudo()) }, '−'),
            h('button', { type: 'button', class: 'btn-mini', 'aria-label': 'Aumentar moral', onClick: () => (mexerGeral(1), salvar(), desenharTudo()) }, '+'))),
        h('div', { class: 'ac-barra', role: 'img', 'aria-label': `Moral ${M.geral} de 10` }, h('i', { style: `width:${M.geral * 10}%` })),
        h('small', { class: 'dica' }, `Moral ${M.geral}/10`));
    }
    function desenharLacos() {
      const g = camp().grupo || [];
      const pares = [];
      for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) pares.push([g[i], g[j]]);
      lacosEl.replaceChildren(...(pares.length ? pares.map(([a, b]) => {
        const v = laco(a.id, b.id);
        const n = nivelLaco(v);
        return h('div', { class: 'ac-laco' + (v <= 2 ? ' mau' : v >= 9 ? ' bom' : '') },
          h('span', { class: 'ac-laco-nomes' }, `${a.nome} ↔ ${b.nome}`),
          h('span', { class: 'ac-laco-nivel' }, `${n[1]} ${n[0]}`),
          h('button', { type: 'button', class: 'btn-mini', 'aria-label': 'Piorar laço', onClick: () => (mexerLaco(a.id, b.id, -1), salvar(), desenharLacos()) }, '−'),
          h('b', { class: 'ac-laco-v' }, String(v)),
          h('button', { type: 'button', class: 'btn-mini', 'aria-label': 'Melhorar laço', onClick: () => (mexerLaco(a.id, b.id, 1), salvar(), desenharLacos()) }, '+'));
      }) : [h('p', { class: 'vazio' }, 'Com dois ou mais personagens no grupo, os laços aparecem aqui.')]));
    }
    function pescarNaTela(f, a) {
      RPG.pesca.abrir({
        ficha: f, terreno: terrenoNome(),
        aoDados: () => fazer(f, a, true),
        aoFim: (r) => {
          const v = mant();
          if (v) v.comida += r.comida;
          if (RPG.cozinha) r.peixes.forEach((x) => RPG.cozinha.peixeNovo(x));
          const txt = r.peixes.length ? `${f.nome} pescou ${r.peixes.join(', ')} (+${r.comida} de comida).` : `${f.nome} não pegou nada.`;
          if (RPG.medidores) RPG.medidores.gatilho('atividade', a.rot, [f]);
          F.feito[f.id] = { ativ: a.id, res: txt, d: 0 };
          nota(txt);
          salvar();
          desenharTudo();
        },
      });
    }
    function fazer(f, a, nosDados) {
      if (a.id === 'pescar' && !nosDados && RPG.pesca) return pescarNaTela(f, a);
      const o2 = { par: escolha[f.id] };
      if (a.par && !o2.par) return RPG.toast('Escolha com quem conversar.');
      const mm = a.id === 'pescar' ? 0 : modMoral(M) + modExtra(f); // moral não influencia a pesca
      const r = d(20) + mm;
      const txt = a.fazer(f, r, o2);
      if (RPG.medidores) RPG.medidores.gatilho('atividade', a.rot, [f]);
      F.feito[f.id] = { ativ: a.id, res: txt, d: r };
      nota(txt + ` [d20 ${r - mm}${mm ? (mm > 0 ? ' +' + mm : ' −' + Math.abs(mm)) : ''}]`);
      salvar();
      desenharTudo();
    }
    function desenharFogo() {
      const g = camp().grupo || [];
      fogoEl.replaceChildren(...(g.length ? g.map((f) => {
        const feito = F.feito[f.id];
        const sel = h('select', { class: 'sel', 'aria-label': 'Com quem conversar', onChange: (e) => (escolha[f.id] = e.target.value) }, h('option', { value: '' }, 'com quem…'), ...g.filter((x) => x.id !== f.id).map((x) => h('option', { value: x.id, selected: escolha[f.id] === x.id }, x.nome)));
        return h('div', { class: 'ac-membro' + (feito ? ' feito' : '') },
          h('div', { class: 'ac-membro-nome' }, h('b', {}, f.nome), feito ? h('small', { class: 'dica' }, 'já agiu hoje') : h('small', { class: 'dica' }, 'escolha uma atividade')),
          feito ? h('div', {}, h('p', { class: 'ac-res' }, feito.res),
            RPG.pesca && !ATIVS.find((a) => a.id === 'pescar').ok() ? h('button', { type: 'button', class: 'btn pequeno', title: 'Sem gastar a atividade do dia e sem ganhar comida', onClick: () => RPG.pesca.abrir({ ficha: f, terreno: terrenoNome(), diversao: true, aoFim: () => salvar() }) }, '🎣 Pescar por diversão') : null) : h('div', { class: 'ac-ativs' }, ...ATIVS.map((a) => {
            const bloq = a.ok();
            return h('button', { type: 'button', class: 'btn pequeno', title: bloq || a.dica, disabled: !!bloq, onClick: () => fazer(f, a) }, `${a.ic} ${a.rot}`);
          }), h('span', { class: 'ac-conv' }, sel)));
      }) : [h('p', { class: 'vazio' }, 'Nenhum personagem no grupo.')]),
      h('div', { class: 'ac-noite' },
        h('button', { type: 'button', class: 'btn', title: 'Combine ingredientes, escolha o método e cuide do ponto', onClick: () => RPG.cozinha.abrir({ salvar, aoFim: () => desenharTudo() }) }, '🍲 Cozinha'),
        h('button', { type: 'button', class: 'btn', disabled: F.noite, onClick: encerrarNoite }, F.noite ? '🌙 Noite encerrada' : '🌙 Encerrar a noite (checar brigas)'),
        h('small', { class: 'dica' }, 'Pares com laço 2 ou menos podem brigar durante a noite (1 em 6).')));
    }
    function encerrarNoite() {
      const g = camp().grupo || [];
      const achou = [];
      for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
        if (laco(g[i].id, g[j].id) <= 2 && d(6) === 1) { mexerLaco(g[i].id, g[j].id, -1); mexerGeral(-1); achou.push(`${g[i].nome} e ${g[j].nome}`); }
      }
      const doentes = [];
      // noites duras: frio na neve, febre no pântano
      const mp = camp().mapa;
      if (mp && RPG.males) for (const f of g) {
        const pantano = /pântano/i.test(terrenoNome());
        if (mp.clima === 'neve' && d(6) === 1) { RPG.males.dar(f, RPG.males.preset('Frio profundo')); doentes.push(`${f.nome} pegou Frio profundo`); }
        else if (pantano && d(8) === 1) { RPG.males.dar(f, RPG.males.preset('Febre do pântano')); doentes.push(`${f.nome} pegou Febre do pântano`); }
      }
      F.noite = true;
      nota((achou.length ? `Briga no acampamento: ${achou.join('; ')} (laço −1, moral −1).` : 'A noite passou em paz.') + (doentes.length ? ' ' + doentes.join('; ') + '.' : ''));
      salvar();
      desenharTudo();
    }
    function desenharLog() {
      logEl.replaceChildren(h('h3', {}, '📜 Últimas do acampamento'), ...(M.log.length ? M.log.slice(0, 12).map((x) => h('div', { class: 'or-item' }, h('div', { class: 'or-item-txt' }, h('small', {}, 'Dia ' + x.dia), h('span', {}, x.texto)))) : [h('p', { class: 'vazio' }, 'Nada ainda. As atividades do fogo aparecem aqui e no Diário.')]));
    }
    function desenharTudo() { desenharGeral(); desenharLacos(); desenharFogo(); desenharLog(); }

    container.replaceChildren(h('div', { class: 'or-pagina' },
      h('header', { class: 'mapa-cab' }, h('h2', { class: 'wiki-titulo-fixo' }, '🏕️ Acampamento'), h('button', { type: 'button', class: 'btn pequeno', onClick: () => RPG.irPara('mapa') }, '← Desmontar e voltar ao mapa'), h('span', { class: 'dica' }, `Dia ${camp().relogio.dia} · cada personagem faz uma atividade por dia`)),
      h('div', { class: 'or-grade' },
        h('div', { class: 'or-col' },
          h('section', { class: 'or-card' }, h('h3', {}, '💪 Moral do grupo'), geralEl, h('h4', {}, 'Laços'), lacosEl),
          h('section', { class: 'or-card' }, logEl),
          cardReputacao(salvar, () => render(container, c0, o))),
        h('div', { class: 'or-col' },
          h('section', { class: 'or-card' }, h('h3', {}, '🔥 Fogo de acampamento'), h('p', { class: 'dica' }, 'Cada um rola um d20 (moral alta dá +1, baixa dá −1). Os efeitos entram sozinhos: comida, vida, medidores e laços.'), fogoEl)),
          RPG.males ? RPG.males.card(salvar, () => render(container, c0, o)) : null,
          RPG.transporte ? RPG.transporte.card(salvar, () => render(container, c0, o)) : null,
          RPG.clima ? RPG.clima.card(salvar, () => render(container, c0, o)) : null)));
    desenharTudo();
  }

  RPG.acampamento = { montar, impedimento, temKit, render, db, fogoDb, nivelGeral, nivelLaco, mexerGeral, mexerLaco, laco, modMoral, ATIVS };
})();
