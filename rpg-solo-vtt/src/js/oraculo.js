// Aba "Oráculo": perguntas Sim/Não (estilo Mythic simplificado), cenas, eventos aleatórios, geradores e tabelas próprias.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (t, a, ...c) => RPG.h(t, a, ...c.filter((x) => x !== null && x !== undefined && x !== false));

  // ---------- palavras ----------
  const ACOES = ['Abandonar', 'Aliar-se', 'Atacar', 'Proteger', 'Trair', 'Revelar', 'Esconder', 'Buscar', 'Perder', 'Criar', 'Destruir', 'Curar', 'Ferir', 'Libertar', 'Prender', 'Perseguir', 'Fugir', 'Negociar', 'Roubar', 'Consertar', 'Enganar', 'Ajudar', 'Ameaçar', 'Convocar', 'Exigir', 'Prometer', 'Vingar', 'Descobrir', 'Ignorar', 'Invadir', 'Oferecer', 'Retornar', 'Sacrificar', 'Testar', 'Transformar', 'Unir', 'Vigiar', 'Corromper', 'Purificar', 'Dominar'];
  const TEMAS = ['Fome', 'Segredo', 'Dívida', 'Floresta', 'Ruínas', 'Máquina', 'Magia', 'Família', 'Honra', 'Medo', 'Esperança', 'Tesouro', 'Doença', 'Guerra', 'Paz', 'Viagem', 'Mensageiro', 'Tempestade', 'Sombra', 'Fogo', 'Água', 'Ouro', 'Lenda', 'Profecia', 'Ladrão', 'Soldado', 'Sacerdote', 'Criança', 'Lobo', 'Ponte', 'Chave', 'Porta', 'Veneno', 'Sangue', 'Memória', 'Sonho', 'Armadilha', 'Aliado', 'Inimigo', 'Mapa'];
  const FOCOS = [[7, 'Evento remoto (algo acontece longe, e o grupo fica sabendo)'], [28, 'Um NPC conhecido age'], [35, 'Surge um NPC novo'], [45, 'A trama muda de rumo'], [52, 'Uma ameaça ou trama termina'], [55, 'A trama avança'], [67, 'Algo ruim acontece a um NPC'], [75, 'Algo bom acontece a um NPC'], [83, 'Uma situação ambígua'], [92, 'Algo ruim acontece com o grupo'], [100, 'Algo bom acontece com o grupo']];
  const OCUPACOES = ['ferreiro', 'estalajadeiro', 'caçador', 'mercador viajante', 'curandeira', 'guarda', 'sacerdote', 'bardo', 'contrabandista', 'mapeador', 'mecânico', 'ladrão arrependido', 'viúva', 'soldado veterano', 'alquimista', 'pescador', 'mensageiro', 'cartógrafo', 'eremita', 'nobre falido'];
  const TRACOS = ['desconfiado', 'falante demais', 'generoso', 'ganancioso', 'corajoso', 'medroso', 'curioso', 'rancoroso', 'bem-humorado', 'supersticioso', 'orgulhoso', 'melancólico', 'astuto', 'ingênuo', 'leal', 'impaciente'];
  const DESEJOS = ['quer recuperar algo perdido', 'procura alguém desaparecido', 'quer pagar uma dívida', 'sonha em sair da região', 'busca vingança', 'quer proteger a família', 'deseja ficar rico', 'quer esconder um erro do passado', 'busca conhecimento proibido', 'quer paz acima de tudo'];
  const SEGREDOS = ['trabalha para um inimigo do grupo', 'sabe onde há um tesouro', 'está doente e esconde isso', 'já foi alguém muito importante', 'testemunhou um crime', 'guarda um objeto perigoso', 'é procurado em outra região', 'tem um laço secreto com uma criatura', 'deve favores a gente perigosa', 'não é quem diz ser'];
  const SILABAS_A = ['Al', 'Bre', 'Cor', 'Dar', 'El', 'Fen', 'Gar', 'Hal', 'Il', 'Jor', 'Kel', 'Lun', 'Mar', 'Nor', 'Os', 'Per', 'Quin', 'Ria', 'Sel', 'Tor', 'Ul', 'Vel', 'Wen', 'Yra', 'Zan'];
  const SILABAS_B = ['a', 'e', 'i', 'o', 'u', 'ar', 'en', 'or', 'an', 'el', 'is', 'um'];
  const SILABAS_C = ['dric', 'lan', 'mir', 'ton', 'wyn', 'via', 'ssa', 'rek', 'nia', 'dor', 'lis', 'bard', 'ric', 'vos', 'ka', 'th'];
  const RUMORES = ['dizem que {a} {t} foi visto perto da estrada', 'um viajante jura ter encontrado {t} perdido na mata', 'ninguém fala em voz alta sobre {t}', 'alguém está pagando bem por informação sobre {t}', 'as crianças cantam uma cantiga sobre {t}', 'uma carta misteriosa trouxe notícias sobre {t}', 'a guarda proibiu qualquer conversa sobre {t}', 'dizem que {t} traz má sorte a quem o procura'];
  const ODDS = [['Impossível', 5], ['Muito improvável', 15], ['Improvável', 35], ['50 / 50', 50], ['Provável', 65], ['Muito provável', 85], ['Quase certo', 95]];
  const sorteia = (l) => l[Math.floor(Math.random() * l.length)];
  const d = (n) => 1 + Math.floor(Math.random() * n);
  const esperaDados = () => (RPG.dados3d && RPG.dados3d.esperar ? RPG.dados3d.esperar() : Promise.resolve());
  async function rolar(expr) {
    const r = RPG.dados.rolar(expr);
    if (!r) return d(100);
    await esperaDados();
    return r.total;
  }
  const camp = () => RPG.getCamp();
  const dbo = () => { const c = camp(); const o = (c.oraculo = c.oraculo || {}); o.caos = o.caos || 5; o.hist = o.hist || []; o.tabelas = o.tabelas || []; o.fios = o.fios || []; o.pers = o.pers || []; if (o.auto === undefined) o.auto = true; return o; };

  // ---------- regras ----------
  function chanceDe(baseOdd, caos) {
    return Math.max(2, Math.min(98, baseOdd + (caos - 5) * 4));
  }
  // resposta ao Sim/Não: devolve { rolou, chance, resposta, extremo, evento }
  function perguntar(baseOdd, caos, rolou) {
    const chance = chanceDe(baseOdd, caos);
    const sim = rolou <= chance;
    const extremo = sim ? rolou <= Math.floor(chance / 5) : rolou >= 100 - Math.floor((100 - chance) / 5);
    const dupla = rolou % 11 === 0 && rolou < 100;
    const evento = dupla && Math.floor(rolou / 11) <= caos;
    return { rolou, chance, sim, extremo, evento, resposta: (extremo ? 'EXCEPCIONAL — ' : '') + (sim ? 'SIM' : 'NÃO') };
  }
  function eventoAleatorio(rolouFoco) {
    const f = rolouFoco || d(100);
    let foco = (FOCOS.find(([max]) => f <= max) || FOCOS[FOCOS.length - 1])[1];
    // com listas preenchidas, o foco aponta para um personagem ou fio de verdade
    const O = dbo();
    const pers = O.pers.filter((p) => !p.fora);
    const fios = O.fios.filter((x) => !x.feito);
    if (/NPC conhecido|a um NPC/.test(foco) && pers.length) foco += ` → ${sorteia(pers).nome}`;
    else if (/trama|ameaça/i.test(foco) && fios.length) foco += ` → ${sorteia(fios).texto}`;
    return { foco, acao: sorteia(ACOES), tema: sorteia(TEMAS), rolou: f };
  }
  const nome = () => sorteia(SILABAS_A) + (Math.random() < 0.5 ? sorteia(SILABAS_B) + sorteia(SILABAS_C) : sorteia(SILABAS_C));
  const npc = () => `${nome()} — ${sorteia(OCUPACOES)}, ${sorteia(TRACOS)}; ${sorteia(DESEJOS)}. Segredo: ${sorteia(SEGREDOS)}.`;
  const rumor = () => sorteia(RUMORES).replace('{a}', sorteia(['um velho', 'um forasteiro', 'um mercador', 'uma sombra'])).replace(/\{t\}/g, sorteia(TEMAS).toLowerCase());
  const sementes = () => [1, 2, 3].map(() => `${sorteia(ACOES)} + ${sorteia(TEMAS)}`).join('  ·  ');
  // "1-5: texto" por linha → faixas
  function parseLinhas(texto) {
    const out = [];
    for (const l of String(texto || '').split('\n')) {
      const m = /^\s*(\d+)\s*(?:[-–a]\s*(\d+))?\s*[:=.)-]\s*(.+)$/.exec(l);
      if (m) out.push({ de: +m[1], ate: +(m[2] || m[1]), rot: m[3].trim() });
    }
    return out;
  }

  function render(container, camp0, o) {
    const O = dbo();
    const salvar = () => o.mudou();
    const ICONE = { pergunta: '❓', cena: '🎬', evento: '⚡', gerador: '🎲', tabela: '📋' };
    const histEl = h('div', { class: 'or-hist' });
    const caosEl = h('div', { class: 'or-caos' });
    let probabilidade = 3; // 50/50
    let ultima = null;

    function registrar(tipo, texto) {
      O.hist.unshift({ id: RPG.uid(), tipo, texto: String(texto).slice(0, 500), dia: camp().relogio.dia });
      O.hist.length = Math.min(O.hist.length, 150);
      if (O.auto) RPG.diario.registrar(`🔮 ${texto}`);
      salvar();
      desenharHist();
    }
    function desenharHist() {
      histEl.replaceChildren(
        h('div', { class: 'or-hist-topo' }, h('h3', {}, '📜 Histórico do oráculo'), O.hist.length ? h('button', { type: 'button', class: 'btn-mini perigo', onClick: async () => { if (await RPG.confirmar('Apagar o histórico do oráculo?', 'Apagar')) { O.hist.length = 0; salvar(); desenharHist(); } } }, 'Limpar') : null),
        ...(O.hist.length ? O.hist.map((x) => h('div', { class: 'or-item' }, h('span', { class: 'or-ic' }, ICONE[x.tipo] || '🔮'), h('div', { class: 'or-item-txt' }, h('small', {}, 'Dia ' + x.dia), h('span', {}, x.texto)), O.auto ? null : h('button', { type: 'button', class: 'btn-mini', title: 'Anotar no Diário', onClick: () => (RPG.diario.registrar('🔮 ' + x.texto), RPG.toast('Anotado no Diário.')) }, '📖'))) : [h('p', { class: 'vazio' }, 'Faça uma pergunta ou gere algo: tudo fica registrado aqui.')])
      );
    }
    function desenharCaos() {
      caosEl.replaceChildren(
        h('span', { class: 'esp-rot' }, 'Fator de Caos'),
        h('button', { type: 'button', class: 'btn-mini', disabled: O.caos <= 1, 'aria-label': 'Diminuir o caos', onClick: () => ((O.caos = Math.max(1, O.caos - 1)), salvar(), desenharCaos(), atualizarPergunta()) }, '−'),
        h('b', { class: 'or-caos-n' }, String(O.caos)),
        h('button', { type: 'button', class: 'btn-mini', disabled: O.caos >= 9, 'aria-label': 'Aumentar o caos', onClick: () => ((O.caos = Math.min(9, O.caos + 1)), salvar(), desenharCaos(), atualizarPergunta()) }, '+'),
        h('small', { class: 'dica' }, O.caos <= 3 ? 'Mundo calmo: o esperado costuma acontecer.' : O.caos >= 7 ? 'Mundo instável: reviravoltas são mais comuns.' : 'Equilibrado.'),
        h('label', { class: 'or-auto' }, h('input', { type: 'checkbox', checked: !!O.auto, onChange: (e) => ((O.auto = e.target.checked), salvar(), desenharHist()) }), ' Anotar tudo no Diário automaticamente'));
    }

    // ---------- pergunta ----------
    const perguntaIn = h('input', { type: 'text', class: 'or-pergunta', placeholder: 'Pergunta de sim ou não (ex.: A porta está trancada?)', 'aria-label': 'Pergunta' });
    const chanceEl = h('small', { class: 'dica' });
    const atualizarPergunta = () => (chanceEl.textContent = `Chance de SIM: ${chanceDe(ODDS[probabilidade][1], O.caos)}%`);
    const resEl = h('div', { class: 'or-res' });
    const selProb = h('select', { class: 'sel', 'aria-label': 'Probabilidade', onChange: (e) => ((probabilidade = +e.target.value), atualizarPergunta()) }, ...ODDS.map(([n], i) => h('option', { value: i, selected: i === probabilidade }, n)));
    async function fazerPergunta() {
      const rolou = await rolar('1d100');
      const r = perguntar(ODDS[probabilidade][1], O.caos, rolou);
      let txt = `${perguntaIn.value.trim() || 'Pergunta'} (${ODDS[probabilidade][0]}, caos ${O.caos}) → ${r.resposta} [d100 = ${rolou}, chance ${r.chance}%]`;
      let ev = null;
      if (r.evento) { ev = eventoAleatorio(); txt += ` ⚡ EVENTO ALEATÓRIO: ${ev.foco} — ${ev.acao} + ${ev.tema}`; }
      ultima = r;
      resEl.replaceChildren(h('div', { class: 'or-resp or-' + (r.sim ? 'sim' : 'nao') + (r.extremo ? ' or-ext' : '') }, r.resposta), h('small', {}, `d100 = ${rolou} · chance de sim ${r.chance}%`), ev ? h('div', { class: 'or-evento' }, h('b', {}, '⚡ Evento aleatório!'), h('div', {}, ev.foco), h('div', {}, `${ev.acao} + ${ev.tema}`)) : null);
      registrar(ev ? 'evento' : 'pergunta', txt);
    }

    // ---------- cena ----------
    const cenaEl = h('div', { class: 'or-res' });
    async function testarCena() {
      const x = await rolar('1d10');
      let res = 'Cena como esperada';
      let ev = null;
      if (x <= O.caos) { if (x % 2) res = 'Cena ALTERADA: mude algo importante no que você esperava'; else { res = 'Cena INTERROMPIDA: acontece um evento aleatório'; ev = eventoAleatorio(); } }
      cenaEl.replaceChildren(h('div', { class: 'or-resp ' + (x <= O.caos ? 'or-nao' : 'or-sim') }, res.split(':')[0]), h('small', {}, `d10 = ${x} (caos ${O.caos})` + (res.includes(':') ? ' — ' + res.split(': ')[1] : '')), ev ? h('div', { class: 'or-evento' }, h('div', {}, ev.foco), h('div', {}, `${ev.acao} + ${ev.tema}`)) : null);
      registrar('cena', `Cena: ${res} [d10 = ${x}, caos ${O.caos}]` + (ev ? ` ⚡ ${ev.foco} — ${ev.acao} + ${ev.tema}` : ''));
    }

    // ---------- geradores ----------
    const genEl = h('div', { class: 'or-res' });
    const gera = (rot, fn) => h('button', { type: 'button', class: 'btn pequeno', onClick: () => { const t = fn(); genEl.replaceChildren(h('div', { class: 'or-gen' }, t)); registrar('gerador', `${rot}: ${t}`); } }, rot);

    // ---------- tabelas próprias ----------
    const tabsEl = h('div', { class: 'or-tabs' });
    function desenharTabs() {
      tabsEl.replaceChildren(
        ...O.tabelas.map((t) => {
          const res = h('div', { class: 'or-tab-res' });
          const ln = () => parseLinhas(t.texto);
          return h('div', { class: 'or-tab' },
            h('div', { class: 'or-tab-cab' },
              h('input', { type: 'text', class: 'or-tab-nome', value: t.nome, 'aria-label': 'Nome da tabela', onInput: (e) => ((t.nome = e.target.value), salvar()) }),
              h('input', { type: 'text', class: 'we-peso', value: t.dado, 'aria-label': 'Dado', title: 'Dado (1d20, 2d6, 1d100…)', onInput: (e) => ((t.dado = e.target.value.trim()), salvar()) }),
              h('button', { type: 'button', class: 'btn pequeno primario', onClick: async () => {
                const r = RPG.dados.rolar(t.dado || '1d20');
                if (!r) return RPG.toast('Dado inválido.');
                await esperaDados();
                const l = ln().find((x) => r.total >= x.de && r.total <= x.ate);
                const txt = `${t.nome}: ${r.total} — ${l ? l.rot : 'nenhuma faixa para esse número'}`;
                res.textContent = txt;
                registrar('tabela', txt);
              } }, '🎲 Rolar'),
              h('button', { type: 'button', class: 'btn-mini perigo', 'aria-label': 'Excluir tabela', onClick: async () => { if (await RPG.confirmar('Excluir a tabela "' + t.nome + '"?', 'Excluir')) { O.tabelas.splice(O.tabelas.indexOf(t), 1); salvar(); desenharTabs(); } } }, '✕')),
            h('textarea', { rows: 5, class: 'or-tab-txt', value: t.texto || '', placeholder: '1-5: Resultado\n6-10: Outro resultado\n11: Um só número', 'aria-label': 'Linhas da tabela', onInput: (e) => ((t.texto = e.target.value), salvar()) }),
            res);
        }),
        h('button', { type: 'button', class: 'btn pequeno', onClick: () => { O.tabelas.push({ id: RPG.uid(), nome: 'Nova tabela', dado: '1d20', texto: '' }); salvar(); desenharTabs(); } }, '+ Nova tabela'));
    }

    // ---------- fios da trama e personagens ----------
    const listasEl = h('div', { class: 'or-listas' });
    function lista(tit, dica, itens, campo, feitoRot) {
      const inp = h('input', { type: 'text', placeholder: dica, 'aria-label': tit, maxlength: 80 });
      const add = () => { const t = inp.value.trim(); if (!t || itens.length >= 40) return; itens.push({ id: RPG.uid(), [campo]: t, [feitoRot[0]]: false }); salvar(); desenharListas(); };
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
      return h('div', { class: 'or-lista' }, h('h4', {}, tit),
        h('div', { class: 'or-linha' }, inp, h('button', { type: 'button', class: 'btn pequeno', onClick: add }, '+')),
        ...(itens.length ? itens.map((x) => h('div', { class: 'or-fio' + (x[feitoRot[0]] ? ' feito' : '') },
          h('label', { class: 'chk', title: feitoRot[1] }, h('input', { type: 'checkbox', checked: !!x[feitoRot[0]], onChange: (e) => { x[feitoRot[0]] = e.target.checked; if (x[feitoRot[0]]) RPG.diario.registrar(`🔮 ${tit === '🧵 Fios da trama' ? 'Fio resolvido' : 'Fora de cena'}: ${x[campo]}`); salvar(); desenharListas(); } }), ' ', x[campo]),
          h('button', { type: 'button', class: 'btn-mini perigo', 'aria-label': 'Remover', onClick: () => { itens.splice(itens.indexOf(x), 1); salvar(); desenharListas(); } }, '✕'))) : [h('p', { class: 'vazio' }, 'Vazio.')]));
    }
    function desenharListas() {
      listasEl.replaceChildren(
        lista('🧵 Fios da trama', 'Ex.: Descobrir quem envenenou o poço', O.fios, 'texto', ['feito', 'Marcar como resolvido']),
        lista('👥 Personagens', 'Ex.: Mara, a estalajadeira', O.pers, 'nome', ['fora', 'Marcar como fora de cena']),
        h('div', { class: 'or-linha' },
          h('button', { type: 'button', class: 'btn pequeno', onClick: () => { const l = O.fios.filter((x) => !x.feito); if (!l.length) return RPG.toast('Nenhum fio ativo.'); const t = sorteia(l).texto; genEl.replaceChildren(h('div', { class: 'or-gen' }, '🧵 ' + t)); registrar('gerador', 'Fio sorteado: ' + t); } }, '🎲 Sortear fio'),
          h('button', { type: 'button', class: 'btn pequeno', onClick: () => { const l = O.pers.filter((x) => !x.fora); if (!l.length) return RPG.toast('Nenhum personagem em cena.'); const t = sorteia(l).nome; genEl.replaceChildren(h('div', { class: 'or-gen' }, '👥 ' + t)); registrar('gerador', 'Personagem sorteado: ' + t); } }, '🎲 Sortear personagem')),
        h('p', { class: 'dica' }, 'Os eventos aleatórios usam estas listas: "Um NPC conhecido age" aponta para um personagem seu, e "A trama avança" aponta para um fio ativo.'));
    }
    const cartao = (tit, ...c) => h('section', { class: 'or-card' }, h('h3', {}, tit), ...c);
    container.replaceChildren(h('div', { class: 'or-pagina' },
      h('header', { class: 'mapa-cab' }, h('h2', { class: 'wiki-titulo-fixo' }, '🔮 Oráculo'), h('span', { class: 'dica' }, 'Responda perguntas, decida cenas e invente o inesperado')),
      caosEl,
      h('div', { class: 'or-grade' },
        h('div', { class: 'or-col' },
          cartao('❓ Pergunta Sim / Não', perguntaIn, h('div', { class: 'or-linha' }, selProb, chanceEl, h('button', { type: 'button', class: 'btn primario', onClick: fazerPergunta }, '🎲 Perguntar')), resEl,
            h('p', { class: 'dica' }, 'Se o d100 sair em número duplo (11, 22, 33…) e o primeiro dígito for menor ou igual ao Caos, acontece um evento aleatório.')),
          cartao('🎬 Nova cena', h('p', { class: 'dica' }, 'Descreva o que você espera da cena e teste: ela pode seguir como esperado, ser alterada ou interrompida.'), h('div', { class: 'or-linha' }, h('button', { type: 'button', class: 'btn primario', onClick: testarCena }, '🎲 Testar cena'),
            h('button', { type: 'button', class: 'btn pequeno', title: 'A cena foi controlada pelo grupo: o mundo se acalma', onClick: () => ((O.caos = Math.max(1, O.caos - 1)), salvar(), desenharCaos(), atualizarPergunta()) }, 'Cena sob controle (caos −1)'),
            h('button', { type: 'button', class: 'btn pequeno', title: 'A cena saiu do controle: o mundo se agita', onClick: () => ((O.caos = Math.min(9, O.caos + 1)), salvar(), desenharCaos(), atualizarPergunta()) }, 'Fora de controle (caos +1)')), cenaEl),
          cartao('⚡ Evento aleatório', h('div', { class: 'or-linha' }, h('button', { type: 'button', class: 'btn', onClick: () => { const ev = eventoAleatorio(); genEl.replaceChildren(h('div', { class: 'or-evento' }, h('b', {}, '⚡ Evento aleatório'), h('div', {}, ev.foco), h('div', {}, `${ev.acao} + ${ev.tema}`))); registrar('evento', `Evento aleatório: ${ev.foco} — ${ev.acao} + ${ev.tema}`); } }, 'Gerar evento'))),
          cartao('🎲 Geradores', h('div', { class: 'or-linha' }, gera('Nome', nome), gera('NPC', npc), gera('Rumor', rumor), gera('Palavras-semente', sementes)), genEl)),
        h('div', { class: 'or-col' },
          cartao('🧵 Fios e personagens', listasEl),
          cartao('📋 Minhas tabelas', h('p', { class: 'dica' }, 'Cadastre suas próprias tabelas, uma linha por faixa: "1-5: texto".'), tabsEl),
          h('section', { class: 'or-card' }, histEl)))));
    desenharCaos();
    atualizarPergunta();
    desenharTabs();
    desenharListas();
    desenharHist();
  }

  RPG.oraculo = { render, perguntar, chanceDe, eventoAleatorio, parseLinhas, nome, npc, rumor, sementes, ODDS, db: dbo };
})();
