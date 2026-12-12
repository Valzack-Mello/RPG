// Janela grande para escolher e configurar efeitos personalizados (0.76).
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h } = RPG;

  const TEMAS = [
    ['todos', '✨ Todos'],
    ['combate', '⚔️ Combate'],
    ['defesa', '🛡️ Defesa'],
    ['sangue', '🧛 Vida e sangue'],
    ['condicoes', '☠️ Condições'],
    ['recursos', '🎒 Recursos'],
    ['alquimia', '⚗️ Alquimia'],
    ['bombas', '💣 Bombas'],
  ];
  // catálogo: o desenho (ícone/nome) vem de RPG.blocos.CONDICOES; aqui ficam o tema e a descrição
  const CAT = [
    ['Roubo de Vida', ['combate', 'sangue'], 'Uma parte do dano que você causa volta para você como Vida.'],
    ['Aumento de dano', ['combate'], 'Cada golpe causa dano a mais enquanto durar.'],
    ['Redução de dano', ['defesa', 'combate'], 'Reduz o dano sofrido em cada golpe.'],
    ['Reflexo de dano', ['defesa', 'combate'], 'Devolve uma parte do dano recebido ao atacante.'],
    ['Armadura temporária', ['defesa'], 'Ganha caixas de Armadura por um tempo.'],
    ['Barreira', ['defesa'], 'Absorve dano antes da Armadura e da Vida; some ao esgotar.'],
    ['Ressurreição', ['defesa', 'sangue'], 'Ao cair, volta uma única vez com um pouco de Vida.'],
    ['Cura por rodada', ['sangue'], 'Regenera Vida no fim de cada rodada.'],
    ['Dano por rodada', ['sangue', 'condicoes'], 'Tira Vida a cada rodada (ignora a Armadura).'],
    ['Sangramento', ['sangue', 'condicoes'], 'O alvo sangra: perde Vida a cada rodada.'],
    ['Veneno', ['condicoes'], 'Tira Vida a cada rodada e ignora a Armadura.'],
    ['Queimadura', ['condicoes'], 'O alvo queima: perde Vida a cada rodada.'],
    ['Lentidão', ['condicoes'], 'Reduz a Iniciativa do alvo.'],
    ['Paralisia', ['condicoes'], 'Chance de o alvo perder a vez.'],
    ['Sono', ['condicoes'], 'O alvo perde a vez até sofrer dano.'],
    ['Sangria vampírica', ['sangue', 'combate'], 'Tira Vida do alvo (ignora a Armadura) e dá a mesma Vida a quem usou.'],
    ['Dano imediato', ['bombas', 'combate'], 'Causa dano na hora. Em todos os inimigos, vira dano em área; em quem usa, vira risco.'],
    ['Cura imediata', ['sangue', 'alquimia'], 'Recupera Vida na hora (ex.: 1d6).'],
    ['Antídoto', ['alquimia', 'condicoes'], 'Remove Veneno, Sangramento, Sono e outras condições ruins.'],
    ['Corroer armadura', ['alquimia', 'combate'], 'Destrói pontos de Armadura do alvo (ácido).'],
    ['Atordoamento', ['condicoes', 'combate'], 'O alvo perde a vez e não acorda com dano. Use 2 rodadas para valer.'],
    ['Armadilha', ['bombas', 'combate'], 'O alvo cai na armadilha ao atacar e leva dano (uma vez).'],
    ['Contra-ataque', ['defesa', 'combate'], 'Ao receber dano, devolve um golpe de dano próprio ao atacante.'],
    ['Confusão', ['condicoes', 'combate'], 'Chance de o alvo acertar a si mesmo em vez do inimigo.'],
    ['Escudo regenerante', ['defesa'], 'Uma barreira que se renova no fim de cada rodada (escudo de vapor).'],
    ['Torre', ['bombas', 'combate'], 'Uma torre ou drone que dispara sozinho no inimigo a cada rodada.'],
    ['Resistir até o fim', ['defesa'], 'Não cai a 0 de Vida enquanto durar: fica com 1.'],
    ['Segunda chance', ['combate'], 'Rola o dano duas vezes e fica com o melhor resultado.'],
    ['Imunidade', ['defesa', 'condicoes'], 'Bloqueia uma condição ruim (ou todas) enquanto durar.'],
    ['Drenar armadura', ['sangue', 'combate'], 'Tira Armadura do alvo e dá a quem usou.'],
    ['Drenar iniciativa', ['sangue', 'combate'], 'Tira Iniciativa do alvo e dá a quem usou por algumas rodadas.'],
    ['Roubar ouro', ['recursos'], 'Rouba parte do ouro que a criatura carrega (vai para o personagem).'],
    ['Roubar item', ['recursos'], 'Rouba um dos itens que a criatura derrubaria ao cair.'],
    ['Esquiva', ['defesa'], 'Chance de evitar completamente o dano (forma etérea, fumaça).'],
    ['Bônus de Iniciativa', ['recursos'], 'Soma (ou tira) Iniciativa por um tempo.'],
    ['Veneno cumulativo', ['condicoes'], 'Veneno que soma mais dano por rodada a cada novo golpe que acerta (máx. 10).'],
    ['Agarrado', ['condicoes', 'combate'], 'O alvo não pode trocar de lugar e só se solta por sorte a cada rodada.'],
    ['Controle', ['condicoes', 'combate'], 'O jogador comanda o inimigo: escolhe a ação dele (e em quem ele bate) enquanto durar.'],
    ['Elo de dano', ['condicoes', 'combate'], 'Vodu: parte do dano que o alvo sofrer também atinge os outros inimigos em campo.'],
    ['Aliado invocado', ['combate'], 'Chama uma criatura da Wiki para lutar do seu lado: ataca no fim da rodada e pode tomar golpes no seu lugar.'],
    ['Marcado', ['condicoes', 'combate'], 'O alvo vira presa: todos os golpes que sofrer causam dano a mais.'],
    ['Drenar recurso', ['recursos', 'combate'], 'Tira pontos de um recurso do alvo (bateria, munição…) e dá a quem usou.'],
    ['Ganhar recurso', ['recursos'], 'Dá pontos de um recurso: Armadura, Fúria, o que a raça tiver.'],
  ];
  const PADRAO = { Controle: 1, 'Aliado invocado': 0, 'Elo de dano': 50, 'Veneno cumulativo': 1, Agarrado: 50, Marcado: 2, 'Drenar recurso': 1, Veneno: '1', Sangramento: '1', Queimadura: '1', Lentidão: '2', Paralisia: 50, Sono: 1, 'Aumento de dano': 2, 'Redução de dano': 1, 'Cura por rodada': '1d4', 'Dano por rodada': '1', 'Armadura temporária': 2, 'Bônus de Iniciativa': 2, 'Reflexo de dano': 50, Barreira: 5, Ressurreição: 3, 'Roubo de Vida': 50 };
  const EM_MIM = ['Aumento de dano', 'Redução de dano', 'Cura por rodada', 'Armadura temporária', 'Bônus de Iniciativa', 'Reflexo de dano', 'Barreira', 'Ressurreição', 'Roubo de Vida', 'Ganhar recurso', 'Contra-ataque', 'Esquiva', 'Escudo regenerante', 'Resistir até o fim', 'Imunidade', 'Segunda chance'];
  const ALVOS = [['alvo', 'No alvo'], ['eu', 'Em quem usa'], ['inimigos', 'Em todos os inimigos'], ['aliados', 'Em todo o seu lado']];
  const QUANDO = [['usar', 'Ao usar'], ['eliminar', 'Ao eliminar um inimigo'], ['inicio', 'No início da rodada'], ['fim', 'No fim da rodada']];

  // predefinidos: já vêm montados e você ajusta os números
  const PRE = [
    { id: 'furia', nome: 'Fúria', ic: '😡', temas: ['combate', 'recursos'], desc: 'Entra em Fúria: causa mais dano, mas também recebe mais dano.', fazer: () => ({ tipo: 'Ganhar recurso', recurso: 'Fúria', valor: 2, alvo: 'eu', chance: 100, rodadas: 0 }) },
    { id: 'sede', nome: 'Sede de sangue', ic: '🩸', temas: ['sangue', 'combate'], desc: 'Ao eliminar um inimigo, recupera Vida.', fazer: () => ({ tipo: 'Cura imediata', valor: '2', alvo: 'eu', quando: 'eliminar', chance: 100, rodadas: 0 }) },
    { id: 'bomba', nome: 'Bomba com pavio', ic: '💣', temas: ['bombas'], desc: 'Arma a bomba ao usar: explode depois de N rodadas, ferindo todos os inimigos.', fazer: () => ({ tipo: 'Dano imediato', valor: '2d6', alvo: 'inimigos', chance: 100, rodadas: 0, contador: { n: 3, sobe: 'rodada', depois: 'acabar' }, quadro: true }) },
    { id: 'area', nome: 'Dano em área', ic: '🌋', temas: ['bombas', 'combate'], desc: 'Fere todos os inimigos de uma vez.', fazer: () => ({ tipo: 'Dano imediato', valor: '1d6', alvo: 'inimigos', chance: 100, rodadas: 0 }) },
    { id: 'superaq', nome: 'Superaquecimento', ic: '🔥', temas: ['bombas'], desc: 'A cada uso o contador sobe; ao encher, quem usa leva dano.', fazer: () => ({ tipo: 'Dano imediato', valor: '2', alvo: 'eu', chance: 100, rodadas: 0, contador: { n: 3, sobe: 'usar', depois: 'zerar' } }) },
    { id: 'pocao-cura', nome: 'Poção de cura', ic: '🧪', temas: ['alquimia'], desc: 'Regenera Vida por algumas rodadas.', fazer: () => ({ tipo: 'Cura por rodada', valor: '1d4', alvo: 'eu', chance: 100, rodadas: 3 }) },
    { id: 'pocao-prot', nome: 'Poção de proteção', ic: '⚗️', temas: ['alquimia', 'defesa'], desc: 'Armadura extra por algumas rodadas.', fazer: () => ({ tipo: 'Armadura temporária', valor: 2, alvo: 'eu', chance: 100, rodadas: 3 }) },
    { id: 'pocao-forca', nome: 'Poção de força', ic: '💪', temas: ['alquimia', 'combate'], desc: 'Mais dano por golpe por algumas rodadas.', fazer: () => ({ tipo: 'Aumento de dano', valor: 2, alvo: 'eu', chance: 100, rodadas: 3 }) },
    { id: 'gas', nome: 'Gás tóxico', ic: '☁️', temas: ['alquimia', 'bombas'], desc: 'Envenena todos os inimigos por algumas rodadas.', fazer: () => ({ tipo: 'Veneno', valor: '1', alvo: 'inimigos', chance: 80, rodadas: 3 }) },
    { id: 'armadilha', nome: 'Armadilha', ic: '🪤', temas: ['bombas', 'combate'], desc: 'Prepara uma armadilha: o alvo leva dano na próxima vez que atacar.', fazer: () => ({ tipo: 'Armadilha', valor: '2d6', alvo: 'alvo', chance: 100, rodadas: 3 }) },
    { id: 'contra', nome: 'Contra-ataque', ic: '↩️', temas: ['defesa', 'combate'], desc: 'Sempre que for ferido, devolve um golpe.', fazer: () => ({ tipo: 'Contra-ataque', valor: '1d6', alvo: 'eu', chance: 100, rodadas: 3 }) },
    { id: 'possessao', nome: 'Possessão', ic: '👁️', temas: ['condicoes', 'combate'], desc: 'O alvo perde o controle: muitas vezes acerta a si mesmo.', fazer: () => ({ tipo: 'Confusão', valor: 60, alvo: 'alvo', chance: 100, rodadas: 2 }) },
    { id: 'marca', nome: 'Marca da presa', ic: '🎯', temas: ['combate'], desc: 'O alvo marcado recebe mais dano de todos os golpes.', fazer: () => ({ tipo: 'Redução de dano', valor: -2, alvo: 'alvo', chance: 100, rodadas: 3 }) },
    { id: 'escudo-vapor', nome: 'Escudo de vapor', ic: '♨️', temas: ['defesa', 'bombas'], desc: 'Barreira que se renova sozinha a cada rodada.', fazer: () => ({ tipo: 'Escudo regenerante', valor: 4, alvo: 'eu', chance: 100, rodadas: 4 }) },
    { id: 'drone', nome: 'Torre / drone', ic: '🗼', temas: ['bombas', 'combate'], desc: 'Dispara sozinha no inimigo no fim de cada rodada.', fazer: () => ({ tipo: 'Torre', valor: '1d6', alvo: 'eu', chance: 100, rodadas: 3 }) },
    { id: 'resistir', nome: 'Resistir até o fim', ic: '🗿', temas: ['defesa', 'combate'], desc: 'Você não cai: fica com 1 de Vida por algumas rodadas.', fazer: () => ({ tipo: 'Resistir até o fim', valor: 0, alvo: 'eu', chance: 100, rodadas: 2 }) },
    { id: 'fumaca', nome: 'Cortina de fumaça', ic: '🌫️', temas: ['bombas', 'defesa'], desc: 'Fica mais difícil de acertar.', fazer: () => ({ tipo: 'Esquiva', valor: 40, alvo: 'eu', chance: 100, rodadas: 3 }) },
    { id: 'imune', nome: 'Imunidade a veneno', ic: '🧿', temas: ['defesa', 'alquimia'], desc: 'Bloqueia uma condição ruim.', fazer: () => ({ tipo: 'Imunidade', valor: 0, contra: 'Veneno', alvo: 'eu', chance: 100, rodadas: 3 }) },
    { id: 'cura-grupo', nome: 'Cura em grupo', ic: '💞', temas: ['sangue', 'defesa'], desc: 'Cura todo o seu lado de uma vez.', fazer: () => ({ tipo: 'Cura imediata', valor: '1d4', alvo: 'aliados', chance: 100, rodadas: 0 }) },
    { id: 'prot-grupo', nome: 'Proteção em grupo', ic: '🛡️', temas: ['defesa'], desc: 'Dá Armadura extra a todo o seu lado.', fazer: () => ({ tipo: 'Armadura temporária', valor: 1, alvo: 'aliados', chance: 100, rodadas: 3 }) },
    { id: 'ladrao', nome: 'Gatuno', ic: '🪙', temas: ['recursos'], desc: 'Ao acertar, 50% de chance de roubar um pouco de ouro.', fazer: () => ({ tipo: 'Roubar ouro', valor: '1d6', chance: 50, rodadas: 0 }) },
    { id: 'etereo', nome: 'Forma etérea', ic: '👻', temas: ['defesa'], desc: 'Metade dos golpes passa direto por você.', fazer: () => ({ tipo: 'Esquiva', valor: 50, alvo: 'eu', chance: 100, rodadas: 3 }) },
  ];
  const camp = () => RPG.getCamp();
  const info = (tipo) => RPG.blocos.infoCond(tipo) || { ic: '❔', nome: String(tipo) };
  const ehDado = (v) => typeof v === 'string' && /d/i.test(v);

  // uma frase que descreve o efeito
  function resumo(x, opc) {
    const C = RPG.blocos.CONDICOES[x.tipo];
    const i = info(x.tipo);
    let efeito = i.nome;
    if (x.tipo === 'Ganhar recurso') efeito = `${Number(x.valor) >= 0 || ehDado(x.valor) ? '+' : ''}${x.valor} de ${x.recurso || 'recurso'}`;
    else if (C) efeito = `${i.nome}: ${C.txt({ valor: ehDado(x.valor) ? 1 : Number(x.valor) || 0, expr: ehDado(x.valor) ? x.valor : undefined, max: x.valor, contra: x.contra, recurso: x.recurso })}`;
    const partes = [opc && opc.semNome && x.tipo !== 'Ganhar recurso' && C ? efeito.slice(i.nome.length + 2) : efeito];
    if (x.contador) partes.push(`dispara com ${x.contador.n} contadores (${{ usar: 'sobem ao usar', acertar: 'sobem ao acertar', rodada: 'sobem a cada rodada' }[x.contador.sobe]})`);
    else if (x.tipo !== 'Ganhar recurso' && !(C && C.inst && !C.rodadas)) partes.push(x.rodadas ? `por ${x.rodadas} rodada${x.rodadas === 1 ? '' : 's'}` : 'até o fim da batalha');
    partes.push({ eu: 'em quem usa', inimigos: 'em todos os inimigos', aliados: 'em todo o seu lado' }[x.alvo] || 'no alvo');
    if (!x.contador && x.quando) partes.push({ eliminar: 'ao eliminar um inimigo', inicio: 'no início da rodada', fim: 'no fim da rodada' }[x.quando]);
    if (x.chance < 100) partes.push(`${x.chance}% de chance`);
    return partes.join(' · ');
  }

  // cartão pequeno que mostra um efeito já escolhido
  function cartao(x, { editar, remover }) {
    const i = info(x.tipo);
    return h('div', { class: 'ef-card' },
      h('div', { class: 'ef-card-ic' }, i.ic),
      h('div', { class: 'ef-card-tx' }, h('strong', {}, i.nome + (x.quadro ? ' · no quadro' : '')), h('small', {}, resumo(x, { semNome: true }))),
      h('button', { type: 'button', class: 'btn-mini', title: 'Editar efeito', 'aria-label': 'Editar efeito', onClick: editar }, '✏️'),
      h('button', { type: 'button', class: 'btn-mini perigo', title: 'Remover efeito', 'aria-label': 'Remover efeito', onClick: remover }, '✕'));
  }

  const novoEfeito = (tipo) => {
    const ganho = tipo === 'Ganhar recurso';
    const x = { tipo, chance: 100, rodadas: ganho ? 0 : 3, valor: ganho ? 2 : PADRAO[tipo] == null ? 1 : PADRAO[tipo] };
    if (ganho) x.recurso = 'Armadura';
    if (tipo === 'Drenar recurso') x.recurso = 'Armadura';
    if (EM_MIM.includes(tipo)) x.alvo = 'eu';
    return x;
  };

  // abre a janela; devolve o efeito pronto (ou null se cancelar). `inicial` = efeito a editar.
  function escolher(inicial, opc) {
    opc = opc || {};
    return new Promise((res) => {
      let tema = 'todos';
      let busca = '';
      let x = inicial ? JSON.parse(JSON.stringify(inicial)) : null;
      const cartas = () => [
        ...PRE.map((p) => ({ tipo: p.id, preset: p, temas: p.temas, desc: p.desc, nome: p.nome, ic: p.ic })),
        ...CAT.filter(([t]) => RPG.blocos.CONDICOES[t] || t === 'Ganhar recurso').map(([tipo, temas, desc]) => ({ tipo, temas, desc })),
        ...(camp().condicoes || []).map((p) => ({ tipo: 'pacote:' + p.id, temas: ['condicoes'], desc: p.descricao || 'Sua condição personalizada.' })),
      ];
      let cartaSel = x ? (cartas().find((c) => c.tipo === x.tipo && !c.preset) || null) : null;
      const grade = h('div', { class: 'ej-grade' });
      const lateral = h('div', { class: 'ej-lateral' });
      const abas = h('div', { class: 'ej-abas' });
      const btnOk = h('button', { type: 'button', class: 'btn primario', disabled: !x, onClick: () => fechar(clean(x)) }, inicial ? 'Salvar' : 'Adicionar');
      const clean = (e) => {
        const r = { ...e };
        if (r.alvo === 'alvo' || !r.alvo) delete r.alvo;
        if (!r.quando || r.quando === 'usar' || r.contador) delete r.quando;
        if (!r.quadro) delete r.quadro;
        return r;
      };
      let fechado = false;
      const fechar = (v) => {
        if (fechado) return;
        fechado = true;
        document.removeEventListener('keydown', tecla, true);
        fundo.remove();
        res(v || null);
      };
      const tecla = (e) => {
        if (e.key === 'Escape') (e.stopPropagation(), fechar(null));
      };

      function pintarGrade() {
        const q = busca.trim().toLowerCase();
        const lista = cartas().filter((c) => (tema === 'todos' || c.temas.includes(tema)) && (!q || ((c.nome || info(c.tipo).nome) + ' ' + c.desc).toLowerCase().includes(q)));
        grade.replaceChildren(...(lista.length ? lista.map((c) => {
          const i = info(c.tipo);
          return h('button', { type: 'button', class: 'ej-carta tema-' + c.temas[0] + (cartaSel === c || (cartaSel && cartaSel.tipo === c.tipo && !c.preset && !cartaSel.preset) ? ' ativa' : ''), onClick: () => { cartaSel = c; x = c.preset ? { ...c.preset.fazer() } : novoEfeito(c.tipo); btnOk.disabled = false; pintarGrade(); pintarLateral(); } },
            h('span', { class: 'ej-ic' }, c.ic || i.ic), h('strong', {}, c.nome || i.nome), h('small', {}, c.desc), c.preset ? h('span', { class: 'ej-sel-pre' }, 'predefinido') : null);
        }) : [h('p', { class: 'dica' }, 'Nenhum efeito encontrado.')]));
      }
      function pintarAbas() {
        abas.replaceChildren(...TEMAS.map(([id, nome]) => h('button', { type: 'button', class: 'ej-aba' + (tema === id ? ' ativa' : ''), onClick: () => { tema = id; pintarAbas(); pintarGrade(); } }, nome)));
      }
      function pintarLateral() {
        if (!x) return lateral.replaceChildren(h('div', { class: 'ej-vazio' }, h('div', { class: 'ej-vazio-ic' }, '✨'), h('p', {}, 'Escolha um efeito ao lado para configurar.')));
        const i = cartaSel && cartaSel.preset ? { ic: cartaSel.ic, nome: cartaSel.nome } : info(x.tipo);
        const ganho = x.tipo === 'Ganhar recurso';
        const pacote = String(x.tipo).startsWith('pacote:');
        const C = RPG.blocos.CONDICOES[x.tipo];
        const dicaAlvoEl = h('p', { class: 'dica ej-dica-alvo' });
        const dicaAlvo = () => {
          const v = x.alvo || (ganho ? 'eu' : 'alvo');
          const txt = { alvo: 'Quem leva o golpe: o adversário de quem usa.', eu: 'Quem usa esta ação (a própria criatura ou o seu personagem).', inimigos: 'Todos os inimigos de quem usa.', aliados: 'Todo o lado de quem usa.' }[v] || '';
          const defesa = EM_MIM.includes(x.tipo) && v !== 'eu' && v !== 'aliados' ? ' ⚠️ Este efeito protege ou fortalece quem o tem: o normal é "Em quem usa".' : '';
          dicaAlvoEl.textContent = txt + defesa;
          dicaAlvoEl.classList.toggle('aviso', !!defesa);
        };
        dicaAlvo();
        // Esquiva e Confusão já têm a porcentagem no próprio valor: não pedir uma segunda chance
        if (C && C.chanceNoValor && x.chance != null && x.chance < 100) { x.valor = Math.max(1, Math.round((Number(x.valor) || 0) * x.chance / 100)); }
        if (C && C.chanceNoValor) x.chance = 100;
        const previa = h('div', { class: 'ej-previa' });
        const pintarPrevia = () => (previa.textContent = resumo(x));
        const campo = (rot, ...filhos) => h('label', { class: 'ej-campo' }, h('span', {}, rot), ...filhos);
        const num = (k, min, max, padrao) => h('input', { type: 'number', min, max, value: x[k], onInput: (ev) => ((x[k] = Math.max(min, Math.min(max, parseInt(ev.target.value, 10) || padrao))), pintarPrevia()) });
        const sel = (lista, atual, fn) => h('select', { class: 'sel', onChange: (ev) => (fn(ev.target.value), pintarPrevia()) }, ...lista.map(([v, t]) => h('option', { value: v, selected: atual === v }, t)));
        const dl = h('datalist', { id: 'ej-recursos' }, ...(opc.recursos || []).map((n) => h('option', { value: n })));
        lateral.replaceChildren(...[
          h('div', { class: 'ej-cab' }, h('span', { class: 'ej-ic grande' }, i.ic), h('div', {}, h('h3', {}, i.nome), h('p', { class: 'dica' }, (cartaSel || cartas().find((c) => c.tipo === x.tipo) || {}).desc || ''))),
          h('div', { class: 'ej-previa-tit' }, 'Como vai ficar'),
          previa,
          ganho || x.tipo === 'Drenar recurso' ? campo('Recurso', dl, h('input', { type: 'text', list: 'ej-recursos', maxlength: 30, value: x.recurso || '', onInput: (ev) => ((x.recurso = ev.target.value), pintarPrevia()) })) : null,
          ganho || (C && C.rot) ? campo(ganho ? 'Quantidade' : C.rot, h('input', { type: 'text', value: String(x.valor), placeholder: '2 ou 1d4', onInput: (ev) => ((x.valor = ev.target.value), pintarPrevia()) })) : null,
          C && C.invoca ? campo('Criatura invocada', sel([['', '— escolha —'], ...RPG.getCamp().wiki.secoes.filter((z) => z.tipo === 'perigos').flatMap((z) => z.categorias.flatMap((k) => k.entradas.filter((e2) => e2.criatura).map((e2) => [e2.id, e2.nome])))], x.contra || '', (v) => (x.contra = v))) : null,
          C && C.contra ? campo('Imune a', sel([['todas', 'Todas as condições ruins'], ...Object.keys(RPG.blocos.CONDICOES).filter((t) => RPG.blocos.CONDICOES[t].pas).map((t) => [t, RPG.blocos.CONDICOES[t].ic + ' ' + t])], x.contra || 'todas', (v) => (x.contra = v))) : null,
          ganho ? null : h('div', { class: 'ej-sec' },
            h('div', { class: 'ej-seg' },
              h('button', { type: 'button', class: !x.contador ? 'ativa' : '', onClick: () => { delete x.contador; pintarLateral(); } }, '⏱️ Por rodadas'),
              h('button', { type: 'button', class: x.contador ? 'ativa' : '', onClick: () => { x.contador = x.contador || { n: 3, sobe: 'usar', depois: 'zerar' }; pintarLateral(); } }, '🔢 Por contadores')),
            C && C.inst && !C.rodadas ? null : campo(x.contador ? 'Duração depois de disparar (0 = até o fim)' : 'Rodadas (0 = até o fim)', num('rodadas', 0, 20, 0)),
            x.contador ? h('div', { class: 'ej-sub' },
              h('div', { class: 'ej-par' },
                campo('Contadores', h('input', { type: 'number', min: 1, max: 20, value: x.contador.n, onInput: (ev) => ((x.contador.n = Math.max(1, Math.min(20, parseInt(ev.target.value, 10) || 3))), pintarPrevia()) })),
                campo('Quando sobe', sel([['usar', 'Ao usar'], ['acertar', 'Ao acertar'], ['rodada', 'A cada rodada']], x.contador.sobe, (v) => (x.contador.sobe = v)))),
              campo('Depois de disparar', sel([['zerar', 'Zera e recomeça'], ['acabar', 'A habilidade acaba']], x.contador.depois, (v) => (x.contador.depois = v)))) : null),
          h('div', { class: 'ej-par' },
            ...[x.contador ? null : campo('Quando acontece', sel(QUANDO, x.quando || 'usar', (v) => (x.quando = v === 'usar' ? undefined : v))),
            C && C.chanceNoValor ? null : campo('Chance %', num('chance', 1, 100, 100))].filter(Boolean)),
          campo('Em quem', sel(ALVOS, x.alvo || (ganho ? 'eu' : 'alvo'), (v) => ((x.alvo = v), dicaAlvo()))),
          dicaAlvoEl,
          visualCampos(x, i.ic, pintarLateral),
          h('label', { class: 'ej-check', title: 'Enquanto o efeito durar, a carta da habilidade brilha e mostra ⏳ no quadro de combate' }, h('input', { type: 'checkbox', checked: !!x.quadro, onChange: (ev) => ((x.quadro = ev.target.checked), pintarPrevia()) }), ' Mostrar no quadro de combate'),
        ].filter(Boolean));
        pintarPrevia();
      }

      const busc = h('input', { type: 'search', class: 'ej-busca', placeholder: '🔍 Buscar efeito…', 'aria-label': 'Buscar efeito', onInput: (ev) => ((busca = ev.target.value), pintarGrade()) });
      const janela = h('div', { class: 'ej-janela', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Escolher efeito' },
        h('div', { class: 'ej-topo' }, h('h2', {}, inicial ? '✏️ Editar efeito' : '✨ Escolher efeito'), busc, h('button', { type: 'button', class: 'btn-mini', 'aria-label': 'Fechar', onClick: () => fechar(null) }, '✕')),
        abas,
        h('div', { class: 'ej-corpo' }, grade, lateral),
        h('div', { class: 'ej-pe' }, h('button', { type: 'button', class: 'btn', onClick: () => fechar(null) }, 'Cancelar'), btnOk));
      const fundo = h('div', { class: 'ej-fundo', onMouseDown: (e) => e.target === fundo && fechar(null) }, janela);
      document.body.append(fundo);
      document.addEventListener('keydown', tecla, true);
      pintarAbas();
      pintarGrade();
      pintarLateral();
      busc.focus();
    });
  }

  // ---------- Efeito visual (só estética) ----------
  function visualCampos(x, emoji, refazer) {
    const lig = h('label', { class: 'ej-check', title: 'Só estética: não muda nenhuma regra' }, h('input', { type: 'checkbox', checked: !!x.visual, onChange: (ev) => { if (ev.target.checked) x.visual = x.visual || { img: '', anim: 'pulso', cor: '#7fd4ff' }; else delete x.visual; refazer(); } }), ' ✨ Efeito visual (só estética)');
    if (!x.visual) return h('div', { class: 'ej-sec ej-visual' }, lig);
    const v = x.visual;
    const previa = h('div', { class: 'fxv-previa' });
    const pintar = () => previa.replaceChildren(visualEl(v, emoji));
    const arq = h('input', { type: 'file', accept: 'image/*', hidden: true, onChange: async (ev) => { const f = ev.target.files && ev.target.files[0]; if (!f) return; const d = await lerLogo(f); if (d) { v.img = d; pintar(); } ev.target.value = ''; } });
    pintar();
    return h('div', { class: 'ej-sec ej-visual' }, lig,
      h('div', { class: 'ej-visual-corpo' }, previa,
        h('div', { class: 'ej-visual-campos' },
          h('div', { class: 'ej-visual-logos' },
            h('button', { type: 'button', class: 'btn pequeno', onClick: () => arq.click() }, '🖼️ Escolher logo…'),
            ...LOGOS.map(([src, nome]) => h('button', { type: 'button', class: 'btn pequeno' + (v.img === src ? ' ativo' : ''), title: nome, onClick: () => { v.img = src; pintar(); } }, nome)),
            v.img ? h('button', { type: 'button', class: 'btn pequeno', title: 'Usar o ícone do efeito', onClick: () => { v.img = ''; pintar(); } }, 'Sem logo') : null, arq),
          h('div', { class: 'ej-par' },
            h('label', { class: 'ej-campo' }, h('span', {}, 'Animação'), h('select', { class: 'sel', onChange: (ev) => { v.anim = ev.target.value; pintar(); } }, ...ANIMS.map(([k, t]) => h('option', { value: k, selected: v.anim === k }, t)))),
            h('label', { class: 'ej-campo' }, h('span', {}, 'Cor do brilho'), h('input', { type: 'color', value: v.cor || '#7fd4ff', onInput: (ev) => { v.cor = ev.target.value; pintar(); } }))),
          h('p', { class: 'dica' }, 'Aparece sobre a imagem quando o efeito é usado e, se ele durar, fica como ícone animado embaixo da imagem.'))));
  }
  const ANIMS = [['pulso', 'Pulsar'], ['brilho', 'Brilhar'], ['flutua', 'Flutuar'], ['giro', 'Girar'], ['tremor', 'Tremer']];
  const LOGOS = [['img/efeitos/escudo.png', 'Escudo']];
  // o desenho animado: logo (ou o emoji do efeito) com brilho na cor escolhida
  function visualEl(v, emoji) {
    const el = h('span', { class: 'fxv fxv-' + (v.anim || 'pulso'), style: `--c:${v.cor || '#7fd4ff'}`, 'aria-hidden': 'true' });
    if (v.img) el.append(h('img', { src: v.img, alt: '', draggable: 'false' }));
    else el.append(h('span', { class: 'fxv-emoji' }, emoji || '✨'));
    return el;
  }
  // reduz a imagem escolhida para 128px (mantém a transparência) para o arquivo da campanha não crescer
  function lerLogo(arq) {
    return new Promise((res) => {
      const rd = new FileReader();
      rd.onload = () => {
        const im = new Image();
        im.onload = () => {
          const k = Math.min(1, 128 / Math.max(im.naturalWidth, im.naturalHeight));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(im.naturalWidth * k));
          c.height = Math.max(1, Math.round(im.naturalHeight * k));
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          res(c.toDataURL('image/png'));
        };
        im.onerror = () => res('');
        im.src = rd.result;
      };
      rd.onerror = () => res('');
      rd.readAsDataURL(arq);
    });
  }

  RPG.efeitosJanela = { escolher, cartao, resumo, TEMAS, visualEl };
})();
