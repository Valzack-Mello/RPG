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
  const modMoral = () => 0; // moral na Gaveta: não influencia dados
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
      fazer: (f, r, o) => { const v = mant(); if (v) v.comida -= 1; if (r >= 12) { saciarGrupo(3); mexerGeral(1); return `${f.nome} preparou um banquete! O grupo matou a fome (+3).`; } if (r >= 7) { saciarGrupo(2); return `${f.nome} cozinhou uma refeição quente (fome +2).`; } saciarGrupo(1); return `${f.nome} queimou o jantar… mas deu pra comer (fome +1).`; } },
    { id: 'cacar', ic: '🏹', rot: 'Caçar', dica: 'Traz comida; pode se ferir.', ok: () => '',
      fazer: (f, r) => { const v = mant(); if (r >= 14) { if (v) v.comida += 3; return `${f.nome} abateu uma boa presa (+3 de comida).`; } if (r >= 7) { if (v) v.comida += 1; return `${f.nome} caçou um animalzinho (+1 de comida).`; } if (r <= 3) { const b = vidaBloco(f); if (b) b.marcados = Math.max(1, (b.marcados || 0) - 1); return `${f.nome} voltou de mãos vazias e ferido (−1 de vida).`; } return `${f.nome} não achou nada.`; } },
    { id: 'pescar', ic: '🎣', rot: 'Pescar', dica: 'Só funciona perto de água.', ok: () => (!camp().mapa || !camp().mapa.grupo || AGUA.test(terrenoNome()) ? '' : 'Não há água por perto (' + (terrenoNome() || 'terreno desconhecido') + ').'),
      fazer: (f, r) => { if (r >= 12) { RPG.fauna.entregarGenerico(3); return `${f.nome} pescou bastante (+3 de carne de peixe).`; } if (r >= 6) { RPG.fauna.entregarGenerico(1); return `${f.nome} fisgou um peixe (+1 de carne de peixe).`; } return `${f.nome} não pegou nada.`; } },
    { id: 'vigiar', ic: '👁️', rot: 'Vigiar', dica: 'Protege o sono do grupo.', ok: () => '',
      fazer: (f, r) => { if (r >= 8) return `${f.nome} vigiou a noite toda: o acampamento está seguro.`; if (r <= 3) { mexerGeral(-1); return `${f.nome} cochilou no posto… a noite foi tensa.`; } return `${f.nome} vigiou, mas com sono. Noite sem sustos.`; } },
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
    const escolha = {}; // personagem → par escolhido (para "Conversar")
    let sel = null; // card escolhido

    function nota(txt) { M.log.unshift({ id: RPG.uid(), dia: camp().relogio.dia, texto: String(txt).slice(0, 300) }); M.log.length = Math.min(M.log.length, 60); RPG.diario.registrar('🔥 ' + txt); }
    const temAgua = () => !ATIVS.find((a) => a.id === 'pescar').ok();

    function pescarNaTela(f, a) {
      RPG.pesca.abrir({
        ficha: f, terreno: terrenoNome(),
        aoDados: () => fazer(f, a, true),
        aoFim: (r) => {
          // a pesca não dá comida direta: dá carne de peixe (ingrediente) e partes do peixe
          const itens = (r.capturas || []).map((x) => { const e = RPG.fauna.entregar(x); return `${x.nome} (${x.peso.toLocaleString('pt-BR')} kg) → ${e.carne.qtd}× ${e.carne.nome}${e.partes.length ? ' + ' + e.partes.join(', ') : ''}`; });
          const txt = itens.length ? `${f.nome} pescou: ${itens.join('; ')}.` : `${f.nome} não pegou nada.`;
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
      nota((achou.length ? `Briga no acampamento: ${achou.join('; ')} (laço −1).` : 'A noite passou em paz.') + (doentes.length ? ' ' + doentes.join('; ') + '.' : ''));
      salvar();
      desenharTudo();
    }

    const botao = (rot, fn, extra) => h('button', { type: 'button', class: 'btn pequeno', onClick: fn, ...extra }, rot);
    const diversao = (f) => RPG.pesca.abrir({ ficha: f, terreno: terrenoNome(), diversao: true, aoFim: () => salvar() });
    const cozinha = () => RPG.cozinha.abrir({ salvar, aoFim: () => desenharTudo() });

    // balão do personagem escolhido
    function balao(f) {
      const g = camp().grupo || [];
      const feito = F.feito[f.id];
      if (feito) return h('div', { class: 'ca-balao' }, h('b', {}, f.nome), h('p', {}, feito.res),
        temAgua() && RPG.pesca ? botao('🎣 Pescar por diversão', () => diversao(f)) : null);
      const com = h('select', { class: 'sel', 'aria-label': 'Com quem conversar', onChange: (e) => (escolha[f.id] = e.target.value) },
        h('option', { value: '' }, 'com quem…'), ...g.filter((x) => x.id !== f.id).map((x) => h('option', { value: x.id, selected: escolha[f.id] === x.id }, x.nome)));
      return h('div', { class: 'ca-balao' }, h('b', {}, f.nome + ': o que fazer?'),
        h('div', { class: 'ca-ativs' },
          ...ATIVS.filter((a) => a.id !== 'pescar' || temAgua()).map((a) => botao(`${a.ic} ${a.rot}`, () => fazer(f, a), { title: a.ok() || a.dica, disabled: !!a.ok() })),
          g.length > 1 ? com : null));
    }

    // objetos clicáveis da cena (artes em img/acampamento)
    const arte = (n, classe) => h('img', { class: classe, src: `img/acampamento/${n}.webp`, alt: '', draggable: 'false' });
    const objeto = (classe, img, rot, fn, extra) => h('button', { type: 'button', class: 'ca-obj ' + classe, onClick: fn, ...extra }, arte(img), h('span', {}, rot));

    function cena() {
      const g = camp().grupo || [];
      const min = camp().relogio.min;
      const ceu = min < 300 || min >= 1140 ? 'noite' : min < 420 || min >= 1020 ? 'tarde' : 'dia';
      const clima = String((camp().mapa || {}).clima || '');
      const chuva = /chuva|tempestade/.test(clima);
      const neve = /neve/.test(clima);
      const agua = temAgua();
      if (!g.some((f) => f.id === sel)) sel = (g.find((f) => !F.feito[f.id]) || g[0] || {}).id;
      const quem = g.find((f) => f.id === sel);
      const card = (f) => {
        const feito = F.feito[f.id];
        const a = feito && ATIVS.find((x) => x.id === feito.ativ);
        return h('button', { type: 'button', class: 'ca-card' + (f.id === sel ? ' sel' : '') + (feito ? ' feito' : ''), 'aria-pressed': String(f.id === sel), onClick: () => ((sel = f.id), desenharTudo()) },
          h('span', { class: 'ca-arte' }, f.imagem ? h('img', { src: f.imagem, alt: '' }) : h('span', {}, String(f.nome || '?').charAt(0).toUpperCase())),
          a ? h('span', { class: 'ca-selo', title: a.rot }, a.ic) : null,
          h('span', { class: 'ca-nome' }, f.nome));
      };
      const meio = Math.ceil(g.length / 2); // metade de cada lado do fogo
      const hora = ceu === 'noite' ? 'A noite cerca o acampamento' : ceu === 'tarde' ? 'O sol está baixo sobre o acampamento' : 'O dia corre tranquilo no acampamento';
      const el = h('div', { class: `ca-cena ${ceu}${chuva ? ' chuva' : ''}${neve ? ' neve' : ''}${g.length > 2 ? ' cheio' : ''}` },
        h('i', { class: 'ca-fundo', 'aria-hidden': 'true' }),
        h('i', { class: 'ca-luz', 'aria-hidden': 'true' }),
        h('i', { class: 'ca-luz tenda', 'aria-hidden': 'true' }),
        h('div', { class: 'ca-lado esq' }, ...g.slice(0, meio).map(card)),
        h('div', { class: 'ca-lado dir' }, ...g.slice(meio).map(card)),
        objeto('ca-tenda', 'barraca', F.noite ? 'Noite encerrada' : 'Dormir', encerrarNoite, { disabled: F.noite, title: 'Encerrar a noite (pares com laço 2 ou menos podem brigar)' }),
        RPG.cozinha ? objeto('ca-panela', 'fogueira', 'Cozinhar', cozinha, { title: 'Combine ingredientes e cozinhe' }) : null,
        agua && quem ? objeto('ca-vara', 'vara', 'Pescar', () => (F.feito[quem.id] ? diversao(quem) : fazer(quem, ATIVS.find((a) => a.id === 'pescar'))), { title: 'Pescar com ' + quem.nome }) : null,
        h('div', { class: 'ca-faixa' },
          h('small', {}, `${hora}${chuva ? ', sob a chuva' : neve ? ', sob a neve' : ''}.`),
          quem ? balao(quem) : h('p', {}, 'Nenhum personagem no grupo.')));
      // a mesma chuva do Mapa (gotas em 3 profundidades, respingos, névoa e relâmpagos)
      if (RPG.mapaChuva && ['chuva', 'tempestade', 'acida'].includes(clima)) { el.dataset.clima = clima; RPG.mapaChuva.aplicar(el, el, 1.6); }
      return el;
    }

    // painéis sob a cena (1.146): Grupo, Viagem e Diário, sempre visíveis
    function conteudoGrupo() {
      const g = camp().grupo || [];
      const pares = [];
      for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) pares.push([g[i], g[j]]);
      return [
        h('h4', {}, '🤝 Laços'),
        ...(pares.length ? pares.map(([a, b]) => {
          const v = laco(a.id, b.id);
          const n = nivelLaco(v);
          return h('div', { class: 'ac-laco' + (v <= 2 ? ' mau' : v >= 9 ? ' bom' : '') },
            h('span', { class: 'ac-laco-nomes' }, `${a.nome} ↔ ${b.nome}`),
            h('span', { class: 'ac-laco-nivel' }, `${n[1]} ${n[0]}`),
            botao('−', () => (mexerLaco(a.id, b.id, -1), salvar(), desenharTudo()), { 'aria-label': 'Piorar laço' }),
            h('b', { class: 'ac-laco-v' }, String(v)),
            botao('+', () => (mexerLaco(a.id, b.id, 1), salvar(), desenharTudo()), { 'aria-label': 'Melhorar laço' }));
        }) : [h('p', { class: 'vazio' }, 'Com dois ou mais personagens, os laços aparecem aqui.')]),
        RPG.males ? RPG.males.card(salvar, desenharTudo) : null];
    }
    const conteudoViagem = () => [
      RPG.transporte ? RPG.transporte.card(salvar, desenharTudo) : null,
      RPG.clima ? RPG.clima.card(salvar, desenharTudo) : null,
      cardReputacao(salvar, desenharTudo)];
    const conteudoDiario = () => M.log.length
      ? M.log.slice(0, 12).map((x) => h('div', { class: 'or-item' }, h('div', { class: 'or-item-txt' }, h('small', {}, 'Dia ' + x.dia), h('span', {}, x.texto))))
      : [h('p', { class: 'vazio' }, 'Nada ainda. As atividades do fogo aparecem aqui e no Diário.')];
    const painel = (cls, titulo, filhos) => h('section', { class: 'ca-painel ' + cls }, h('h3', {}, titulo), h('div', { class: 'ca-painel-corpo' }, ...filhos));

    function desenharTudo() {
      container.replaceChildren(h('div', { class: 'ca-tela' },
        h('div', { class: 'ca-col' },
          h('header', { class: 'ca-cab' },
            h('h2', { class: 'ca-titulo' }, `🔥 Acampamento · Dia ${camp().relogio.dia}`,
              h('span', { class: 'dica', title: 'Cada personagem faz uma atividade por dia: clique no card e escolha. Os efeitos (comida, vida, medidores e laços) entram sozinhos.' }, ' ?')),
            botao('← Desmontar acampamento', () => RPG.irPara('mapa'))),
          cena(),
          h('div', { class: 'ca-paineis' },
            painel('grupo', '🤝 Grupo', conteudoGrupo()),
            painel('viagem', '🧭 Viagem', conteudoViagem()),
            painel('diario', '📜 Diário do acampamento', conteudoDiario())))));
    }
    desenharTudo();
  }

  RPG.acampamento = { montar, impedimento, temKit, render, db, fogoDb, nivelGeral, nivelLaco, mexerGeral, mexerLaco, laco, modMoral, ATIVS };
})();
