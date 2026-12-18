// Modelos de dados: campanha, Wiki, fichas e o personagem de teste "Valzack".
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { uid, norm } = RPG;
  const MAX_GRUPO = 4;
  const VERSAO = 33; // formato do save (2 = Wiki e Raça; 3 = Vantagens/Desvantagens; 4 = Resistência e Vida calculada; 5 = Armadura; 6 = Perigos/Criaturas; 7 = Implantes Cibernéticos e Bônus de Perícia; 8 = Bônus com origem; 9 = bônus no Braço Mecanoide; 10 = bônus da raça E do implante, acumulativos; 11 = cada raça é uma categoria própria, com imagem; 12 = Pontos de Sorte e Traços da raça; 13 = Traços: no máximo um positivo e um negativo, logo abaixo das Perícias; 14 = traços escolhidos já ao criar a raça; 15 = cor da Vida por raça, sem "Saúde", títulos de blocos da raça seguem a Wiki; 16 = seção Armas, tag e peso nas entradas, Capacidade de Peso, sem Vantagens/Desvantagens/Habilidades; 17 = capacidade de peso = Resistência; 18 = quadros Combate/Traços, Inventário, armas equipadas; 19 = Anotações e Armadura das criaturas; 22 = mecânica de distribuir pontos nas perícias (ex.: Dedicação Humana); 21 = combate por turnos: 4 espaços de ataque/defesa, sem Bloqueio/Esquiva, chance % nos ataques das criaturas; 20 = perícia Sorte, Perícia Chave nos ataques das criaturas e a aba Batalha)

  const armadura = (total) => ({ rotulo: 'Armadura', total: total == null ? 3 : total, marcados: 0, cor: '#ffffff' });
  // Iniciativa: valor fixo (base da raça + bônus). O bloco guarda só os bônus recebidos em 'valor'.
  const capacidade = () => ({ ...RPG.blocos.novo('peso') });
  const iniciativaBloco = () => ({ ...RPG.blocos.novo('numero'), titulo: 'Iniciativa', etiqueta: '', largura: 3, valor: 0, auto: 'iniciativa' });
  const sorte = () => ({ ...RPG.blocos.novo('numero'), titulo: 'Pontos de Sorte', etiqueta: '', largura: 3, valor: 0 }); // só para migrar saves antigos
  const BASE_PADRAO = { vida: 3, capacidade: 5, iniciativa: 0, armadura: 0 };
  // ficha sem raça: sem Vida, Armadura, Capacidade de Peso e Iniciativa (a raça dá esses valores)
  const BASE_VAZIA = { vida: 0, capacidade: 0, iniciativa: 0, armadura: 0 };
  const item = (nome, valor) => ({ id: uid(), nome, valor });
  const campo = (rotulo, valor) => ({ id: uid(), rotulo, valor });

  // ---------- Criaturas (Wiki > Perigos > Inimigos) ----------
  // vida = quantidade de caixas; ataques[].dado = valor que, rolado, escolhe o ataque da criatura
  const criaturaVazia = () => ({ ouro: 0, vida: 3, armadura: 0, iniciativa: 0, ataques: [], imagem: '' });
  // criaturas antigas: a Iniciativa era o dado de Destreza (d1 -> 1)
  function migrarIniciativa(c) {
    const p = (Array.isArray(c.pericias) ? c.pericias : []).find((x) => norm(x.nome) === 'destreza');
    const m = p && /^d\s*(-?\d+)$/i.exec(String(p.valor || '').trim());
    return m ? parseInt(m[1], 10) : 0;
  }
  function normalizarCriatura(c) {
    if (!c || typeof c !== 'object') return null;
    return {
      ouro: Math.max(0, Math.round(Number(c.ouro) || 0)),
      loot: (Array.isArray(c.loot) ? c.loot : []).filter((l) => l && l.ref).slice(0, 12).map((l) => ({ id: l.id || uid(), ref: String(l.ref), chance: Math.max(1, Math.min(100, parseInt(l.chance, 10) || 100)) })),
      lootModo: c.lootModo === 'um' ? 'um' : 'cada',
      ...(Array.isArray(c.habitat) && c.habitat.length ? { habitat: c.habitat.map(String).filter((t) => /^[a-z_]{2,20}$/.test(t)).slice(0, 12) } : {}),
      ...(c.encQtd ? { encQtd: String(c.encQtd).slice(0, 12) } : {}),
      ...(c.fuga && Number(c.fuga.chance) > 0 ? { fuga: { chance: Math.max(1, Math.min(100, parseInt(c.fuga.chance, 10) || 1)), caixas: Math.max(1, Math.min(99, parseInt(c.fuga.caixas, 10) || (parseInt(c.fuga.abaixo, 10) > 0 ? Math.round(((parseInt(c.vida, 10) || 4) * Math.min(100, parseInt(c.fuga.abaixo, 10))) / 100) : 2))) } } : {}),
      ...(parseInt(c.regen, 10) > 0 ? { regen: Math.min(10, parseInt(c.regen, 10)) } : {}),
      ...(c.semSangue ? { semSangue: true } : {}),
      ...(c.saqueia ? { saqueia: true, saqueiaPct: Math.max(1, Math.min(100, parseInt(c.saqueiaPct, 10) || 30)) } : {}),
      ...(Array.isArray(c.fraquezas) && c.fraquezas.some((x) => x && String(x.tipo || '').trim())
        ? { fraquezas: c.fraquezas.filter((x) => x && String(x.tipo || '').trim()).slice(0, 12).map((x) => (x.imune ? { tipo: String(x.tipo).trim().slice(0, 30), valor: 0, imune: true } : { tipo: String(x.tipo).trim().slice(0, 30), valor: Math.max(-9, Math.min(9, Math.round(Number(x.valor)) || 1)) })) }
        : {}),
      ...(c.furia && typeof c.furia === 'object' && parseInt(c.furia.abaixo, 10) > 0 ? { furia: { abaixo: Math.max(1, Math.min(99, parseInt(c.furia.abaixo, 10))), dano: Math.max(0, Math.min(10, parseInt(c.furia.dano, 10) || 0)), ini: Math.max(0, Math.min(10, parseInt(c.furia.ini, 10) || 0)) } } : {}),
      ...(c.ultima && typeof c.ultima === 'object' && ['dano', 'condicao', 'invocar'].includes(c.ultima.tipo) ? { ultima: { tipo: c.ultima.tipo, dano: String(c.ultima.dano || '2d4').slice(0, 20), cond: ['Veneno', 'Veneno cumulativo', 'Sangramento', 'Queimadura', 'Paralisia', 'Atordoamento', 'Agarrado', 'Marcado', 'Lentidão'].includes(c.ultima.cond) ? c.ultima.cond : 'Veneno', valor: Math.max(1, Math.min(99, parseInt(c.ultima.valor, 10) || 1)), rodadas: Math.max(0, Math.min(20, Number.isNaN(parseInt(c.ultima.rodadas, 10)) ? 3 : parseInt(c.ultima.rodadas, 10))), ref: String(c.ultima.ref || '').slice(0, 60) } } : {}),
      ...(c.autodest && parseInt(c.autodest.caixas, 10) > 0 ? { autodest: { caixas: Math.max(1, Math.min(10, parseInt(c.autodest.caixas, 10))), dano: String(c.autodest.dano || '2d6').slice(0, 20) } } : {}),
      vida: Math.max(0, Math.min(30, parseInt(c.vida, 10) || 0)),
      armadura: Math.max(0, Math.min(12, parseInt(c.armadura, 10) || 0)),
      imagem: typeof c.imagem === 'string' ? c.imagem : '',
      ...(typeof c.imagemOrig === 'string' && c.imagemOrig && c.imagem ? { imagemOrig: c.imagemOrig } : {}),
      ...(RPG.fxLimpo && RPG.fxLimpo(c.imagemFx).length && c.imagem ? { imagemFx: RPG.fxLimpo(c.imagemFx) } : {}),
      iniciativa: c.iniciativa != null ? Math.max(-20, Math.min(50, parseInt(c.iniciativa, 10) || 0)) : migrarIniciativa(c),
      // até 4 ações: cada uma é um ataque ou uma defesa, com a chance (%) de ser escolhida pela criatura
      ataques: ajustarChances(
        (Array.isArray(c.ataques) ? c.ataques : []).slice(0, 4).map((a) => ({
          id: a.id || uid(),
          tipo: a.tipo === 'defesa' ? 'defesa' : a.tipo === 'efeito' ? 'efeito' : a.tipo === 'invocar' ? 'invocar' : 'ataque',
          ...(a.tipo === 'invocar' && a.invoca ? { invoca: String(a.invoca).slice(0, 60) } : {}),
          ...(a.prep && typeof a.prep === 'object' ? { prep: { dano: String(a.prep.dano || '1d6').slice(0, 20) } } : {}),
          descricao: String(a.descricao || '').slice(0, 1000),
          ...(typeof a.imagem === 'string' && a.imagem ? { imagem: a.imagem } : {}),
          ...(typeof a.imagemOrig === 'string' && a.imagemOrig && a.imagem ? { imagemOrig: a.imagemOrig } : {}),
          ...(RPG.fxLimpo && RPG.fxLimpo(a.imagemFx).length && a.imagem ? { imagemFx: RPG.fxLimpo(a.imagemFx) } : {}),
          chance: a.chance == null || a.chance === '' ? -1 : Math.max(0, Math.min(100, parseInt(a.chance, 10) || 0)),
          dado: String(a.dado || ''),
          nome: String(a.nome || ''),
          ...efeitosUnidos(a),
          campos: (Array.isArray(a.campos) ? a.campos : []).map((k) => ({ id: k.id || uid(), rotulo: String(k.rotulo || ''), valor: String(k.valor || '') })),
        }))
      ),
    };
  }
  // chances que ainda não existem (criaturas antigas) são divididas por igual
  function ajustarChances(lista) {
    if (lista.length && lista.every((a) => a.chance < 0)) {
      const base = Math.floor(100 / lista.length);
      lista.forEach((a, i) => (a.chance = base + (i === 0 ? 100 - base * lista.length : 0)));
    }
    lista.forEach((a) => a.chance < 0 && (a.chance = 0));
    return lista;
  }
  function secaoMagias() {
    return {
      id: 'magias', nome: 'Magias', tipo: 'magias',
      categorias: ['Destruição', 'Restauração', 'Ilusão'].map((nome) => ({ id: uid(), nome, restrita: false, entradas: [] })),
    };
  }
  function secaoPerigos() {
    const ataque = (dado, nome, campos) => ({ id: uid(), tipo: 'ataque', chance: 50, dado, nome, campos: campos.map(([r, v]) => campo(r, v)) });
    return {
      id: 'perigos', nome: 'Perigos', tipo: 'perigos',
      categorias: [
        {
          id: 'inimigos', nome: 'Inimigos', restrita: false,
          entradas: [
            {
              id: uid(), nome: 'Criatura sem nome', pericia: '', descricao: '', campos: [], permite: [],
              criatura: {
                vida: 4, iniciativa: 1, imagem: '',
                ataques: [
                  ataque('d1', 'Garra Fossilizada', [['Dano', '1 Ferida'], ['Alcance', 'Curto']]),
                  ataque('d2', 'Cuspe Lamacento', [['Efeito', 'Lentidão'], ['Alcance', 'Curto']]),
                ],
              },
            },
          ],
        },
      ],
    };
  }

  // ---------- Raça Mecanoide: blocos que a raça traz para a ficha ----------
  const bonus = (pericia, valor) => ({ id: uid(), pericia, valor });
  function bracoChamuscado() {
    return {
      id: uid(), nome: 'Braço Chamuscado', pericia: 'Mecânica', descricao: '', permite: [],
      campos: [campo('Consumo', '1 Carga'), campo('Duração', 'Fase do jogador'), campo('Dano', '2 Ferida'), campo('Alcance', 'Curto')],
      bonus: bonusBraco(),
      bonusOrigem: 'Braço Mecanoide', // nome que aparece no botão Bônus das perícias
    };
  }
  // Pontos de perícia do Braço Chamuscado (entram nas Perícias ao escolher o implante)
  const bonusBraco = () => [];
  // Pontos de perícia da raça Mecanoide. Os dois bônus (raça + implante) SOMAM, cada um com a sua origem.
  const bonusMecanoide = () => [];
  // Traços da raça: dois blocos de lista na ficha, ligados às listas Traços Positivos/Negativos da Wiki
  function especsTracos() {
    const base = { tipo: 'lista', largura: 3, secaoWiki: 'racas', categoriaWiki: 'mecanoide', limite: 1, opcional: true, etiqueta: 'Opcional · 1' };
    return [
      { ...base, chave: 'tracos-positivos', titulo: 'Traços Positivos', grupoWiki: 'tracos-positivos' },
      { ...base, chave: 'tracos-negativos', titulo: 'Traços Negativos', grupoWiki: 'tracos-negativos' },
    ];
  }
  // Janela "Traços" da raça Mecanoide (duas listas lado a lado na Wiki)
  function gruposTracos() {
    const t = (nome, descricao, pericia, valor) => ({ id: uid(), nome, pericia: '', descricao, campos: [], permite: [], ...(pericia ? { bonus: [bonus(pericia, valor)] } : {}) });
    return [
      {
        id: 'tracos-positivos', nome: 'Traços Positivos', janela: 'Traços',
        entradas: [
          t('Aprendiz de Mecânico', 'Dado de Apoio sobe para 1d8 em testes de Mecânica.'),
          t('Bateria Improvisada', 'Alguns fios desencapados aqui, peças duvidosas ali e pronto, temos mais bateria!', 'Bateria', 1),
        ],
      },
      {
        id: 'tracos-negativos', nome: 'Traços Negativos', janela: 'Traços',
        entradas: [t('Pane no Mecanismo', 'Falhas Criticas em testes de Mecânica descarrega todas as baterias do personagem.')],
      },
    ];
  }
  function blocosMecanoide() {
    return [
      { chave: 'baterias', tipo: 'trilha', titulo: 'Baterias', etiqueta: '', largura: 3, total: 2, marcados: 2, padrao: '', cor: '#e0a43a', resumo: true, depois: 'Vida' },
      ...especsTracos(),
      { chave: 'implantes', tipo: 'ataques', titulo: 'Implantes Cibernéticos', etiqueta: '', largura: 3, secaoWiki: 'racas', categoriaWiki: 'mecanoide', grupoWiki: 'implantes', escolherUm: true, limite: 1 },
    ];
  }
  // Ao escolher a raça, a ficha ganha os blocos dela (só os que ainda não tem) e os pontos de perícia.
  // "escolhas" = { chave do bloco: entrada da Wiki escolhida pelo jogador } (ex.: o Implante Cibernético).
  function baseDaRaca(e) {
    const n = (x, pad) => (x == null || x === '' || Number.isNaN(Number(x)) ? pad : Math.round(Number(x)));
    return { vida: Math.max(0, Math.min(30, n(e && e.vidaBase, BASE_PADRAO.vida))), capacidade: Math.max(0, n(e && e.capacidadeBase, BASE_PADRAO.capacidade)), iniciativa: n(e && e.iniciativaBase, BASE_PADRAO.iniciativa), armadura: Math.max(0, Math.min(12, n(e && e.armaduraBase, 0))) };
  }
  // a Armadura que a raça dá soma (ou tira) caixas marcadas na trilha de Armadura da ficha
  function ajustarArmaduraBase(ficha, delta) {
    if (!delta) return;
    const v = ficha.blocos.find((b) => b.auto === 'vida');
    if (!v || !v.extra) return;
    v.extra.total = Math.max(0, Math.min(12, v.extra.total + delta));
    v.extra.marcados = Math.max(0, Math.min(v.extra.total, v.extra.marcados + delta));
  }
  function aplicarRaca(ficha, entradaRaca, escolhas) {
    escolhas = escolhas || {};
    const B = RPG.blocos;
    const res = { blocos: [], pontos: [], faltam: [] };
    // Os bônus só são aplicados no FIM (1.100): as caixas criadas pela raça (Bateria, Energia…) ainda não existem
    // quando o traço/implante é escolhido, e um bônus sem caixa para receber se perdia.
    const pendentes = [];
    const reg = (origem, ref, lista) => { pendentes.push([origem, ref, lista]); };
    reg({ tipo: 'raca', origem: entradaRaca.nome }, 'raca', entradaRaca.bonus);
    // valores base da raça (Vida, Capacidade de Peso, Iniciativa)
    ficha.base = baseDaRaca(entradaRaca);
    ajustarArmaduraBase(ficha, ficha.base.armadura);
    // cor das caixas de Vida da raça (guarda a cor anterior para devolver ao tirar a raça)
    const vida = ficha.blocos.find((b) => b.auto === 'vida');
    if (vida && entradaRaca.corVida) {
      ficha.corVidaAntes = vida.cor;
      vida.cor = entradaRaca.corVida;
    }
    const novos = [];
    for (const sp of (entradaRaca && entradaRaca.blocos) || []) {
      if (ficha.blocos.some((b) => b.deRaca === sp.chave)) continue;
      const { chave, depois, antes, escolherUm, opcional, ...resto } = sp;
      const bl = { ...B.novo(sp.tipo), ...resto, id: uid(), deRaca: chave };
      if (bl.tipo === 'ataques' || bl.tipo === 'lista') bl.itens = [];
      if (escolhas[chave]) for (const esc of [].concat(escolhas[chave])) {
        const it = B.copiarDaWiki(bl.tipo, esc);
        bl.itens.push(it);
        if (it.bonus) reg({ tipo: 'item', origem: it.bonusOrigem || it.nome }, it.id, it.bonus);
      }
      let pos = -1;
      if (depois) {
        for (const alvo of [].concat(depois)) if (pos < 0) pos = ficha.blocos.findIndex((b) => norm(b.titulo) === norm(alvo)) + 1 || -1;
      } else if (antes) pos = ficha.blocos.findIndex((b) => norm(b.titulo) === norm(antes));
      // blocos da mesma raça que pedem o mesmo lugar ficam na ordem em que foram listados
      while (pos >= 0 && pos < ficha.blocos.length && novos.includes(ficha.blocos[pos])) pos++;
      novos.push(bl);
      if (pos >= 0) ficha.blocos.splice(pos, 0, bl);
      else ficha.blocos.push(bl);
      res.blocos.push(bl.titulo);
    }
    // recursos criados na Wiki (Energia, Sanidade, Estresse…): viram trilhas logo depois da Vida
    for (const r of entradaRaca.recursos || []) {
      if (ficha.blocos.some((b) => b.deRaca === 'rec-' + r.id)) continue;
      const bl = { ...B.novo('trilha'), titulo: r.nome, total: r.total, marcados: r.modo === 'enche' ? 0 : r.total, cor: r.cor, resumo: true, id: uid(), deRaca: 'rec-' + r.id, recurso: { recupera: r.recupera, modo: r.modo, ...(r.ganha ? { ganha: r.ganha } : {}), ...(r.salva ? { salva: true } : {}), ...(r.vidaSeVazio ? { vidaSeVazio: true } : {}) } };
      const iv = ficha.blocos.findIndex((b) => b.auto === 'vida');
      let pos = iv >= 0 ? iv + 1 : ficha.blocos.length;
      while (pos < ficha.blocos.length && ficha.blocos[pos].deRaca) pos++;
      ficha.blocos.splice(pos, 0, bl);
      res.blocos.push(bl.titulo);
    }
    // Estados (Estresse┃Calmo…) próprios da raça
    if (Array.isArray(entradaRaca.estados) && RPG.medidores) ficha.medidores = RPG.medidores.daRaca(entradaRaca.estados, ficha.medidores);
    for (const [origem, ref, lista] of pendentes) {
      const r = B.registrarBonus(ficha, origem, ref, lista);
      res.pontos.push(...r.aplicados);
      res.faltam.push(...r.faltam);
    }
    return res;
  }
  // Tirar a raça: some tudo que ela trouxe (blocos, itens escolhidos e os pontos de perícia)
  function removerRaca(ficha) {
    const B = RPG.blocos;
    const titulos = [];
    for (const b of ficha.blocos.filter((x) => x.deRaca)) {
      for (const it of b.itens || []) B.desfazerBonus(ficha, it.id);
      titulos.push(b.titulo);
    }
    for (let i = ficha.blocos.length - 1; i >= 0; i--) if (ficha.blocos[i].deRaca) ficha.blocos.splice(i, 1);
    // itens que as etapas de criação puseram em blocos da ficha (ex.: uma arma inicial)
    for (const b of ficha.blocos) {
      if (!Array.isArray(b.itens)) continue;
      for (const it of b.itens.filter((x) => x.deRaca)) {
        B.desfazerBonus(ficha, it.id);
        titulos.push(it.nome);
      }
      b.itens = b.itens.filter((x) => !x.deRaca);
    }
    if (RPG.medidores && (ficha.medidores || []).some((m) => m.rid)) ficha.medidores = RPG.medidores.daRaca(null, ficha.medidores); // volta ao conjunto padrão de Estados
    B.desfazerBonus(ficha, 'raca');
    ajustarArmaduraBase(ficha, -((ficha.base && ficha.base.armadura) || 0));
    ficha.base = { ...BASE_VAZIA };
    if (ficha.corVidaAntes) {
      const vida = ficha.blocos.find((b) => b.auto === 'vida');
      if (vida) vida.cor = ficha.corVidaAntes;
    }
    delete ficha.corVidaAntes;
    ficha.raca = '';
    return titulos;
  }

  // ---------- Wiki inicial ----------
  // Os ids fixos ('ataques', 'armas'…) são o que as fichas usam para apontar para a Wiki;
  // assim você pode renomear seções e categorias sem quebrar nada.
  function wikiPadrao() {
    const entrada = (nome, pericia, campos, extra) => ({ id: uid(), nome, pericia, descricao: '', campos, permite: [], ...extra });
    return {
      secoes: [
        {
          id: 'ataques', nome: 'Registro de Equipamentos', tipo: 'ataques',
          categorias: [
            {
              id: 'armas', nome: 'Armas', restrita: false,
              entradas: [
                entrada('Corrente Serpentina', 'Destreza', [
                  campo('Dano', '1 Ferimento'), campo('Tipo de dano', 'Corte'), campo('Alcance', 'Médio'),
                ], { tag: 'Arma' }),
              ],
            },
            { id: 'itens', nome: 'Itens', restrita: false, entradas: [] },
          ],
        },
        {
          id: 'racas', nome: 'Raças', tipo: 'racas',
          categorias: [
            {
              id: 'mecanoide', nome: 'Mecanoide', restrita: false,
              entradas: [
                entrada('Mecanoide', '', [], { descricao: 'Mecanoides usam Baterias e recebem um Implante Cibernético.', blocos: blocosMecanoide(), bonus: bonusMecanoide(), vidaBase: 5, capacidadeBase: 3, iniciativaBase: 0 }),
              ],
              grupos: [...gruposTracos(), { id: 'implantes', nome: 'Implantes Cibernéticos', entradas: [bracoChamuscado()] }],
            },
          ],
        },
        secaoViagens(),
        secaoPersonagens(),
        secaoMissoes(),
        secaoEventos(),
        secaoProfissoes(),
        secaoPerigos(),
        secaoMagias(),
      ],
    };
  }

  // valor de efeito: número ou dado ("1d4", "2d6+1")
  const valorDado = (v) => {
    const t = String(v == null ? '' : v).replace(/\s+/g, '').toLowerCase();
    return /^\d*d\d+(?:[+-]\d+)*$/.test(t) ? t : parseInt(v, 10) || 0;
  };
  // condição ao acertar (Veneno etc.): { tipo, chance 1–100, rodadas 1–20, valor (número ou dado) }
  const CONDS = ['Veneno', 'Sangramento', 'Queimadura', 'Lentidão', 'Paralisia', 'Sono', 'Aumento de dano', 'Redução de dano', 'Cura por rodada', 'Dano por rodada', 'Armadura temporária', 'Bônus de Iniciativa', 'Reflexo de dano', 'Barreira', 'Ressurreição', 'Roubo de Vida', 'Atordoamento', 'Esquiva', 'Sangria vampírica', 'Dano imediato', 'Cura imediata', 'Antídoto', 'Corroer armadura', 'Confusão', 'Armadilha', 'Contra-ataque', 'Escudo regenerante', 'Torre', 'Resistir até o fim', 'Drenar armadura', 'Drenar iniciativa', 'Roubar ouro', 'Roubar item', 'Imunidade', 'Segunda chance', 'Veneno cumulativo', 'Agarrado', 'Controle', 'Elo de dano', 'Elo protetor', 'Duplo de Pano', 'Aliado invocado', 'Marcado', 'Drenar recurso'];
  // nomes antigos -> novos (Dano recebido virou Redução de dano: o sinal do valor se inverte)
  const RENOMEAR = { 'Dano causado': 'Aumento de dano', 'Dano recebido': 'Redução de dano' };
  const migraEf = (x) => {
    if (!x || !RENOMEAR[x.tipo]) return x;
    const inv = x.tipo === 'Dano recebido';
    const v = x.valor;
    return { ...x, tipo: RENOMEAR[x.tipo], ...(inv ? { valor: typeof v === 'string' && /d/.test(v) ? v : 0 - (parseInt(v, 10) || 0) } : {}) };
  };
  const normCondicao = (c0) => {
    const c = migraEf(c0);
    return normCondicao1(c);
  };
  function efeitosUnidos(x) {
    const lista = [x.condicao, ...(Array.isArray(x.efeitosExtra) ? x.efeitosExtra : [])].map(normCondicao).filter(Boolean).slice(0, 8);
    return lista.length ? { efeitosExtra: lista } : {};
  }
  // 1.83: "Efeito visual" (só estética): logo/ícone, animação e cor
  const ANIMS_VISUAL = ['pulso', 'brilho', 'flutua', 'giro', 'tremor'];
  function normVisual(v) {
    if (!v || typeof v !== 'object') return null;
    const img = typeof v.img === 'string' && ((/^data:image\/(png|jpeg|webp|gif);base64,/.test(v.img) && v.img.length < 250000) || /^img\/efeitos\/[\w.-]+$/.test(v.img)) ? v.img : '';
    return { img, anim: ANIMS_VISUAL.includes(v.anim) ? v.anim : 'pulso', cor: /^#[0-9a-f]{6}$/i.test(v.cor || '') ? v.cor : '#7fd4ff' };
  }
  const normCondicao1 = (c) => {
    if (!c) return null;
    const ganho = c.tipo === 'Ganhar recurso';
    const drena = c.tipo === 'Drenar recurso';
    if (!ganho && !(CONDS.includes(c.tipo) || /^pacote:[\w-]{1,40}$/.test(String(c.tipo)))) return null;
    const chance = c.chance == null || c.chance === '' ? 100 : Math.max(1, Math.min(100, parseInt(c.chance, 10) || 100));
    const rodadas = ganho ? 0 : Number.isNaN(parseInt(c.rodadas, 10)) ? 3 : Math.max(0, Math.min(20, parseInt(c.rodadas, 10)));
    const alvo = ['eu', 'inimigos', 'aliados'].includes(c.alvo) ? c.alvo : ganho ? 'eu' : '';
    return {
      tipo: c.tipo,
      ...(ganho || drena ? { recurso: String(c.recurso || 'Armadura').trim().slice(0, 30) || 'Armadura' } : {}),
      chance, rodadas,
      ...(alvo ? { alvo } : {}),
      ...(['eliminar', 'inicio', 'fim'].includes(c.quando) ? { quando: c.quando } : {}),
      valor: valorDado(c.valor == null || c.valor === '' ? 1 : c.valor),
      // 0.75: modo "contadores" (dispara ao chegar em n) e "mostrar no quadro" (brilho + ⏳ na carta enquanto durar)
      ...(c.contador && typeof c.contador === 'object' ? { contador: { n: Math.max(1, Math.min(20, parseInt(c.contador.n, 10) || 3)), sobe: ['usar', 'rodada', 'acertar'].includes(c.contador.sobe) ? c.contador.sobe : 'usar', depois: c.contador.depois === 'acabar' ? 'acabar' : 'zerar' } } : {}),
      ...(c.quadro ? { quadro: true } : {}),
      ...(normVisual(c.visual) ? { visual: normVisual(c.visual) } : {}),
      ...(c.contra ? { contra: String(c.contra).slice(0, 40) } : {}),
    };
  };
  const normEfeitosCond = (l) => (Array.isArray(l) ? l : []).map(migraEf).filter((x) => x && CONDS.includes(x.tipo)).map((x) => ({ id: x.id || uid(), nome: String(x.nome || x.tipo), tipo: x.tipo, valor: parseInt(x.valor, 10) || 0, ...(Number(x.max) > 0 ? { max: Math.min(999, parseInt(x.max, 10) || 0) } : {}), ...(x.contra ? { contra: String(x.contra).slice(0, 40) } : {}), ...(typeof x.expr === 'string' && /d/.test(x.expr) ? { expr: x.expr.slice(0, 40) } : {}), cond: true, dur: 'rodadas', restam: Math.max(1, parseInt(x.restam, 10) || 1) }));
  function normalizarEntrada(e) {
    return normalizarEntrada1(e, false);
  }
  // 1.24: Implantes, Traços e Sangromancia viram seções próprias da Wiki. As listas que estavam dentro das raças
  // (Traços, Implantes, Controle Rubro…) passam para lá; cada entrada lembra quais raças podem usá-la ("usa").
  // Devolve o mapa "categoria da raça|lista" → { secao, categoria } para as fichas e as etapas da raça acompanharem.
  function migrarMecanicas(w) {
    const mapa = {};
    const NOMES = { implantes: 'Implantes', tracos: 'Traços', sangromancia: 'Sangromancia' };
    const sec = (id) => {
      let x = w.secoes.find((y) => y.id === id);
      if (!x) w.secoes.push((x = { id, nome: NOMES[id], tipo: 'mecanicas', categorias: [] }));
      return x;
    };
    for (const sec0 of ['implantes', 'tracos']) sec(sec0);
    for (const x of w.secoes.filter((y) => y.tipo === 'racas')) {
      for (const cat of x.categorias) {
        const racas = cat.entradas.map((e) => e.id);
        for (const g of (cat.grupos || []).slice()) {
          const n = norm(g.nome || '') + ' ' + norm(g.id || '');
          const alvo = /^tracos|traco/.test(norm(g.nome || '')) || /^tracos-/.test(g.id || '') ? 'tracos'
            : g.id === 'implantes' || /implante/.test(n) ? 'implantes'
            : /rubro|sangu|sangro/.test(n) ? 'sangromancia' : null;
          if (!alvo) continue;
          let s2;
          if (alvo === 'sangromancia') { // 1.50: a Sangromancia mora dentro de Magias (categoria "mecânica de raça")
            s2 = w.secoes.find((y) => y.id === 'magias');
            if (!s2) w.secoes.push((s2 = secaoMagias()));
          } else s2 = sec(alvo);
          let c2 = s2.categorias.find((k) => k.id === g.id);
          if (!c2) s2.categorias.push((c2 = { id: g.id, nome: g.nome || 'Lista', restrita: false, ...(alvo === 'sangromancia' ? { mecanica: true } : {}), entradas: [] }));
          for (const e of g.entradas) {
            e.usa = [...new Set([...(e.usa || []), ...racas])];
            c2.entradas.push(e);
          }
          mapa[cat.id + '|' + g.id] = { secao: alvo === 'sangromancia' ? 'magias' : alvo, categoria: c2.id };
          cat.grupos.splice(cat.grupos.indexOf(g), 1);
          for (const e of cat.entradas) for (const sp of e.blocos || []) {
            if (sp.grupoWiki === g.id) Object.assign(sp, { secaoWiki: alvo === 'sangromancia' ? 'magias' : alvo, categoriaWiki: c2.id, grupoWiki: '' });
          }
        }
        if (cat.grupos && !cat.grupos.length) delete cat.grupos;
      }
    }
    return mapa;
  }
  // 1.50: a seção Sangromancia vira categoria(s) de Magias (marcadas como "mecânica de raça"); a seção "Pactos"
  // (criada à mão, tipo geral) passa a ser do tipo Pactos: cada categoria = um demônio, cada entrada = uma magia do pacto.
  function migrarSangro(w, grupo) {
    const sang = w.secoes.find((y) => y.id === 'sangromancia');
    if (sang) {
      let mag = w.secoes.find((y) => y.id === 'magias');
      if (!mag) w.secoes.push((mag = secaoMagias()));
      for (const k of sang.categorias) mag.categorias.push({ ...k, mecanica: true });
      w.secoes.splice(w.secoes.indexOf(sang), 1);
      const troca = (b) => { if (b && b.secaoWiki === 'sangromancia') b.secaoWiki = 'magias'; };
      for (const f of grupo || []) (f.blocos || []).forEach(troca);
      for (const x of w.secoes) if (x.tipo === 'racas') for (const cat of x.categorias) for (const e of cat.entradas) (e.blocos || []).forEach(troca);
    }
    for (const x of w.secoes) if (x.tipo === 'geral' && /pacto/.test(norm(x.nome || ''))) x.tipo = 'pactos';
    // raças de demônios (Diabolic…) escolhem um pacto na criação
    for (const x of w.secoes) if (x.tipo === 'racas') for (const cat of x.categorias) for (const e of cat.entradas) if (/diabol/.test(norm(e.nome || '')) && e.escolhePacto == null) e.escolhePacto = true;
  }
  function aplicarMapaMecanicas(fichas, mapa) {
    for (const f of fichas) for (const b of f.blocos || []) {
      const alvo = b.grupoWiki && mapa[b.categoriaWiki + '|' + b.grupoWiki];
      if (alvo) Object.assign(b, { secaoWiki: alvo.secao, categoriaWiki: alvo.categoria, grupoWiki: '' });
    }
  }
  // Verso do card (0.80): uma segunda face com nome, imagem, campos, custos e efeitos próprios
  function normalizarEntrada1(e, emVerso) {
    return {
      id: e.id || uid(),
      nome: String(e.nome || ''),
      pericia: String(e.pericia || ''),
      descricao: String(e.descricao || ''),
      ...(e.historia ? { historia: String(e.historia).slice(0, 6000) } : {}),
      ...(e.arteCfg && typeof e.arteCfg === 'object'
        ? { arteCfg: Object.fromEntries(['op', 'larg', 'borda', 'bordaD', 'pos', 'pb', 'sepia', 'brilho', 'blur'].filter((k) => Number.isFinite(Number(e.arteCfg[k]))).map((k) => [k, Math.max(0, Math.min(300, Number(e.arteCfg[k])))]).concat(e.arteCfg.espelhar ? [['espelhar', true]] : []).concat(['nenhum', 'realcar', 'cor', 'zoom', 'mouse'].includes(e.arteCfg.hover) ? [['hover', e.arteCfg.hover]] : [])) }
        : {}),
      campos: (Array.isArray(e.campos) ? e.campos : []).map((k) => ({ id: k.id || uid(), rotulo: String(k.rotulo || ''), valor: String(k.valor || '') })),
      permite: Array.isArray(e.permite) ? e.permite.map(String) : [],
      ...(Array.isArray(e.bonus) && e.bonus.length
        ? { bonus: e.bonus.map((x) => ({ id: x.id || uid(), pericia: String(x.pericia || ''), valor: parseInt(x.valor, 10) || 0 })) }
        : {}),
      ...(e.bonusOrigem ? { bonusOrigem: String(e.bonusOrigem) } : {}),
      ...(Array.isArray(e.custos) && e.custos.length ? { custos: e.custos.filter((c) => c && RPG.blocos.TIPOS_CUSTO.includes(c.tipo)).map((c) => ({ id: c.id || uid(), tipo: c.tipo, recurso: String(c.recurso || ''), ...(c.tipo === 'requisito' ? { onde: ['rapido', 'equipado', 'mochila'].includes(c.onde) ? c.onde : 'rapido', ...(parseInt(c.gasta, 10) > 0 ? { gasta: Math.min(99, parseInt(c.gasta, 10)) } : {}), ...(String(c.rotulo || '').trim() ? { rotulo: String(c.rotulo).trim().slice(0, 30) } : {}) } : {}), valor: Math.max(1, Math.min(c.tipo === 'suga' ? 200 : 99, parseInt(c.valor, 10) || 1)), ...(c.tipo === 'recurso' && c.tudo ? { tudo: true, dano: Math.max(0, Math.min(99, parseInt(c.dano, 10) || 0)) } : c.tipo === 'recurso' && parseInt(c.dano, 10) > 0 ? { dano: Math.min(99, parseInt(c.dano, 10)) } : {}) })) } : {}),
      ...(Array.isArray(e.listasFora) && e.listasFora.length ? { listasFora: e.listasFora.filter((k) => typeof k === 'string').slice(0, 40) } : {}),
      ...(Array.isArray(e.recursos) && e.recursos.some((r) => String(r.nome || '').trim()) ? { recursos: e.recursos.filter((r) => String(r.nome || '').trim()).map((r) => ({ id: r.id || uid(), nome: String(r.nome).trim(), total: Math.max(1, Math.min(20, parseInt(r.total, 10) || 3)), cor: /^#[0-9a-f]{6}$/i.test(r.cor || '') ? r.cor : '#7a5cff', recupera: ['batalha', 'descanso', 'rodada', 'nunca'].includes(r.recupera) ? r.recupera : 'descanso', modo: r.modo === 'enche' ? 'enche' : 'gasta', ...(Array.isArray(r.ganha) && r.ganha.some((g) => ['espera', 'esquiva'].includes(g)) ? { ganha: ['espera', 'esquiva'].filter((g) => r.ganha.includes(g)) } : {}), ...(r.salva ? { salva: true } : {}), ...(r.vidaSeVazio ? { vidaSeVazio: true } : {}) })) } : {}),
      ...(Array.isArray(e.estados) && RPG.medidores ? { estados: RPG.medidores.normalizarModelos(e.estados) } : {}), // conjunto de Estados da raça (ausente = padrão)
      ...(typeof e.escolhePacto === 'boolean' ? { escolhePacto: e.escolhePacto } : {}), // raça de demônios: escolhe um Pacto na criação
      ...(Array.isArray(e.usa) && e.usa.length ? { usa: e.usa.map(String) } : {}), // raças que podem usar (vazio = todas): Implantes, Traços, Sangromancia
      ...efeitosUnidos(e),
      ...(e.efeitoAtivo && ['roubo', 'cura'].includes(e.efeitoAtivo.tipo) ? { efeitoAtivo: { tipo: e.efeitoAtivo.tipo, valor: Math.max(1, Math.min(1000, parseInt(e.efeitoAtivo.valor, 10) || 1)), rodadas: Math.max(1, Math.min(20, parseInt(e.efeitoAtivo.rodadas, 10) || 1)) } } : {}),
      ...(Array.isArray(e.efeitos) && e.efeitos.length
        ? { efeitos: e.efeitos.filter((x) => ['Cura', 'Armadura', 'Iniciativa', 'Dano', 'Remover condição', 'Condição', 'Recurso'].includes(x.tipo)).map((x) => ({ id: x.id || uid(), tipo: x.tipo, valor: x.tipo === 'Remover condição' ? 1 : valorDado(x.valor), ...(x.tipo === 'Condição' ? { condicao: ['Queimadura', 'Veneno', 'Sangramento'].includes(x.condicao) ? x.condicao : 'Queimadura' } : {}), ...(x.tipo === 'Remover condição' ? { condicao: String(x.condicao || 'todas').slice(0, 80) } : {}), ...(x.tipo === 'Recurso' ? { recurso: String(x.recurso || '').slice(0, 40) } : {}), ...(x.tipo === 'Dano' || x.tipo === 'Condição' ? { alvo: x.alvo === 'todos' ? 'todos' : 'um' } : {}), dur: x.tipo === 'Dano' || x.tipo === 'Remover condição' || x.tipo === 'Condição' || x.tipo === 'Recurso' ? 'instantaneo' : ['instantaneo', 'rodadas', 'combate'].includes(x.dur) ? x.dur : 'instantaneo', rodadas: Math.max(1, parseInt(x.rodadas, 10) || 1) })) }
        : {}),
      ...(Number(e.preco) > 0 ? { preco: Math.round(Number(e.preco)) } : {}),
      ...(parseInt(e.usosMax, 10) > 0 ? { usosMax: Math.min(999, parseInt(e.usosMax, 10)) } : {}),
      ...(Array.isArray(e.estacoes) && e.estacoes.some((x) => String(x).trim()) ? { estacoes: e.estacoes.map((x) => String(x).trim().slice(0, 40)).filter(Boolean).slice(0, 12) } : {}),
      ...(parseInt(e.usosMax, 10) > 0 && Number(e.precoGasto) > 0 ? { precoGasto: Math.round(Number(e.precoGasto)) } : {}),
      ...(Array.isArray(e.etapas) && e.etapas.some((x) => String(x.texto || '').trim()) ? { etapas: e.etapas.filter((x) => String(x.texto || '').trim()).map((x) => ({ id: x.id || uid(), texto: String(x.texto) })) } : {}),
      ...(limpaRes(e.premio) ? { premio: limpaRes(e.premio) } : {}),
      ...(limpaRes(e.resultado) ? { resultado: limpaRes(e.resultado) } : {}),
      ...(e.gatilho && GATILHOS.includes(e.gatilho.tipo)
        ? { gatilho: { tipo: e.gatilho.tipo, ref: String(e.gatilho.ref || ''), terreno: String(e.gatilho.terreno || ''), hora: String(e.gatilho.hora || ''), chance: Math.max(1, Math.min(100, parseInt(e.gatilho.chance, 10) || 100)) } }
        : {}),
      ...(e.repetivel != null ? { repetivel: !!e.repetivel } : {}),
      ...(e.falas && typeof e.falas === 'object' && RELACOES.some((r) => String(e.falas[r] || '').trim()) ? { falas: RELACOES.reduce((o, r) => (String(e.falas[r] || '').trim() ? { ...o, [r]: String(e.falas[r]) } : o), {}) } : {}),
      ...(/^#[0-9a-f]{6}$/i.test(e.corBorda || '') ? { corBorda: e.corBorda } : {}),
      ...(EFEITOS_HEX.includes(e.efeito) ? { efeito: e.efeito } : {}),
      ...(['incomum', 'rara', 'epica', 'lendaria'].includes(e.raridade) ? { raridade: e.raridade } : {}),
      ...(e.efeitoSempre ? { efeitoSempre: true } : {}),
      ...(e.zona ? { zona: true } : {}),
      ...(e.naoAceitaCheque === true ? { naoAceitaCheque: true } : {}),
      ...(e.masmorra === true ? { masmorra: true, masmorraTema: ['cripta', 'caverna', 'ruina', 'esgoto', 'laboratorio'].includes(e.masmorraTema) ? e.masmorraTema : 'cripta', masmorraDif: Math.max(1, Math.min(5, Math.round(Number(e.masmorraDif) || 2))), masmorraCriaturas: (Array.isArray(e.masmorraCriaturas) ? e.masmorraCriaturas : []).filter((x) => typeof x === 'string').slice(0, 30), ...(typeof e.masmorraChefe === 'string' && e.masmorraChefe ? { masmorraChefe: e.masmorraChefe.slice(0, 80) } : {}) } : {}),
      ...(e.coliseu === true ? { coliseu: true, coliseuRanks: Object.fromEntries(['bronze', 'prata', 'ouro', 'campeao'].map((k) => { const r = (e.coliseuRanks || {})[k] || {}; return [k, { taxa: Math.max(0, Math.min(99999, Math.round(Number(r.taxa) || 0))), premio: Math.max(0, Math.min(99999, Math.round(Number(r.premio) || 0))), criaturas: (Array.isArray(r.criaturas) ? r.criaturas : []).filter((x) => typeof x === 'string').slice(0, 20), ...(k !== 'bronze' && typeof r.rival === 'string' && r.rival ? { rival: r.rival.slice(0, 80) } : {}) }]; })), ...(e.coliseuHonra && typeof e.coliseuHonra.criatura === 'string' && e.coliseuHonra.criatura ? { coliseuHonra: { criatura: e.coliseuHonra.criatura.slice(0, 80), fama: Math.max(1, Math.min(99, Math.round(Number(e.coliseuHonra.fama) || 5))), premio: Math.max(0, Math.min(99999, Math.round(Number(e.coliseuHonra.premio) || 0))) } } : {}), ...(e.coliseuCampeao && typeof e.coliseuCampeao.criatura === 'string' && e.coliseuCampeao.criatura ? { coliseuCampeao: { criatura: e.coliseuCampeao.criatura.slice(0, 80), premio: Math.max(0, Math.min(99999, Math.round(Number(e.coliseuCampeao.premio) || 0))), taxa: Math.max(0, Math.min(99999, Math.round(Number(e.coliseuCampeao.taxa) || 0))) } } : {}), ...(e.coliseuSemApostas === true ? { coliseuSemApostas: true } : {}), ...(Number(e.coliseuMargem) > 0 ? { coliseuMargem: Math.max(1, Math.min(30, Math.round(Number(e.coliseuMargem)))) } : {}), ...(Number(e.coliseuTreino) > 0 ? { coliseuTreino: Math.min(99999, Math.round(Number(e.coliseuTreino))) } : {}), ...(Number(e.coliseuPatrocinio) > 0 ? { coliseuPatrocinio: Math.min(99999, Math.round(Number(e.coliseuPatrocinio))) } : {}) } : {}),
      ...(e.banco === true ? { banco: true, ...(e.bancoJuros != null && e.bancoJuros !== '' && Number(e.bancoJuros) >= 0 ? { bancoJuros: Math.min(50, Number(e.bancoJuros)) } : {}), ...(e.bancoEmprestimo != null && e.bancoEmprestimo !== '' && Number(e.bancoEmprestimo) >= 0 ? { bancoEmprestimo: Math.min(99999, Math.round(Number(e.bancoEmprestimo))) } : {}), ...(typeof e.assaltantes === 'string' && e.assaltantes ? { assaltantes: e.assaltantes } : {}), ...(Number(e.assaltantesQtd) >= 1 ? { assaltantesQtd: Math.min(6, Math.round(Number(e.assaltantesQtd))) } : {}), ...(e.assaltoRecompensa != null && e.assaltoRecompensa !== '' && Number(e.assaltoRecompensa) >= 0 ? { assaltoRecompensa: Math.min(99999, Math.round(Number(e.assaltoRecompensa))) } : {}) } : {}),
      ...(e.cassino === true ? { cassino: true, ...(Number(e.fichaCompra) > 0 ? { fichaCompra: Number(e.fichaCompra) } : {}), ...(Number(e.fichaResgate) > 0 ? { fichaResgate: Number(e.fichaResgate) } : {}), ...(Array.isArray(e.vip) && e.vip.length ? { vip: [...new Set(e.vip.map(String))] } : {}), ...(Number(e.pokerBlind) >= 2 ? { pokerBlind: Math.min(1000, Math.round(Number(e.pokerBlind))) } : {}), ...(e.casaGrupo === true ? { casaGrupo: true } : {}), ...(Number(e.casaAluguel) > 0 ? { casaAluguel: Math.min(99999, Math.round(Number(e.casaAluguel))) } : {}), ...(e.casaNiveis && typeof e.casaNiveis === 'object' ? (() => { const n = Object.fromEntries(Object.entries(e.casaNiveis).filter(([k, v]) => ['alquimia', 'forja', 'carpintaria', 'estudo'].includes(k) && [2, 3].includes(Number(v))).map(([k, v]) => [k, Number(v)])); return Object.keys(n).length ? { casaNiveis: n } : {}; })() : {}), ...(Array.isArray(e.casaEstacoes) ? { casaEstacoes: [...new Set(e.casaEstacoes.filter((k) => ['cama', 'fogao', 'bau', 'visitas', 'alquimia', 'forja', 'carpintaria', 'estudo'].includes(k)))] } : {}), ...(Number(e.casaPreco) > 0 ? { casaPreco: Math.round(Number(e.casaPreco)) } : {}), ...(Number(e.tesouro) > 0 ? { tesouro: Math.round(Number(e.tesouro)) } : {}), ...(Number(e.fechadura) >= 4 && Number(e.fechadura) <= 16 && Number(e.fechadura) !== 9 ? { fechadura: Math.round(Number(e.fechadura)) } : {}), ...(e.fiadoMax != null && e.fiadoMax !== '' && Number(e.fiadoMax) >= 0 ? { fiadoMax: Math.min(99999, Math.round(Number(e.fiadoMax))) } : {}), ...(Number(e.vipApostado) > 0 ? { vipApostado: Math.round(Number(e.vipApostado)) } : {}), ...(Number(e.torneioEntrada) > 0 ? { torneioEntrada: Math.round(Number(e.torneioEntrada)) } : {}), ...(Array.isArray(e.premios) && e.premios.length ? { premios: e.premios.map((x) => ({ id: x.id || uid(), ref: String(x.ref || ''), fichas: Math.max(1, Math.round(Number(x.fichas) || 1)) })) } : {}) } : {}),
      ...(Array.isArray(e.cidades) && e.cidades.length ? { cidades: [...new Set(e.cidades.map(String))] } : {}),
      ...(Number(e.diaDe) > 0 ? { diaDe: Math.round(Number(e.diaDe)) } : {}),
      ...(Number(e.diaAte) > 0 ? { diaAte: Math.round(Number(e.diaAte)) } : {}),
      ...(typeof e.cidade === 'boolean' ? { cidade: e.cidade } : {}),
      ...(parseInt(e.seguranca, 10) >= 1 && parseInt(e.seguranca, 10) <= 5 ? { seguranca: parseInt(e.seguranca, 10) } : {}),
      ...(typeof e.cidade === 'boolean' ? { cidade: e.cidade } : {}),
      ...(e.arte === 'nenhuma' || ['vila', 'cidade', 'castelo', 'caverna', 'ruina', 'porto', 'templo', 'torre', 'mina', 'acampamento', 'cemiterio', 'fazenda'].includes(e.arte) ? { arte: e.arte } : {}),
      ...(RELACOES.includes(e.relacao) ? { relacao: e.relacao } : {}),
      ...(Array.isArray(e.rotina) && e.rotina.some((t) => /^\d{1,2}:\d{2}$/.test(t.de || '') && /^\d{1,2}:\d{2}$/.test(t.ate || '') && t.localRef)
        ? { rotina: e.rotina.filter((t) => /^\d{1,2}:\d{2}$/.test(t.de || '') && /^\d{1,2}:\d{2}$/.test(t.ate || '') && t.localRef).map((t) => ({ id: t.id || uid(), de: String(t.de), ate: String(t.ate), localRef: String(t.localRef) })).slice(0, 12) }
        : {}),
      ...(typeof e.residenciaRef === 'string' && e.residenciaRef ? { residenciaRef: e.residenciaRef } : {}),
      ...(e.residenciaRef && typeof e.residenciaVila === 'string' && e.residenciaVila ? { residenciaVila: e.residenciaVila } : {}),
      ...(e.residenciaRef && e.sono && /^\d{1,2}:\d{2}$/.test(e.sono.de || '') && /^\d{1,2}:\d{2}$/.test(e.sono.ate || '') ? { sono: { de: String(e.sono.de), ate: String(e.sono.ate) } } : {}),
      ...(Array.isArray(e.livre) && e.livre.some((x) => x && x.localRef) ? { livre: e.livre.filter((x) => x && x.localRef).map((x) => ({ id: x.id || uid(), localRef: String(x.localRef), peso: Math.min(5, Math.max(1, Math.round(Number(x.peso) || 1))) })).slice(0, 12) } : {}),
      ...(Number(e.afeto) > 0 ? { afeto: Math.min(100, Math.round(Number(e.afeto))) } : {}),
      ...(RPG.ESTADOS_CIVIS.includes(e.estadoCivil) && e.estadoCivil !== 'Solteiro' ? { estadoCivil: e.estadoCivil } : {}),
      ...(RPG.ESTADOS_PAR.includes(e.estadoCivil) && typeof e.parceiro === 'string' && e.parceiro ? { parceiro: e.parceiro } : {}),
      ...(RPG.ESTADOS_PAR.includes(e.estadoCivil) && Number(e.desdeDia) > 0 ? { desdeDia: Math.round(Number(e.desdeDia)) } : {}),
      ...(Number(e.afetoInicial) > 0 ? { afetoInicial: Math.round(Number(e.afetoInicial)) } : {}),
      ...(Array.isArray(e.niveisAfeto) && e.niveisAfeto.length ? { niveisAfeto: e.niveisAfeto.map((n) => ({ id: n.id || uid(), nome: String(n.nome || 'Nível').slice(0, 40), pts: Math.max(0, Math.round(Number(n.pts) || 0)) })).sort((a, b) => a.pts - b.pts) } : {}),
      ...(e.presentes && typeof e.presentes === 'object' && RPG.PRESENTES.some(([k]) => Array.isArray(e.presentes[k]) && e.presentes[k].length)
        ? { presentes: RPG.PRESENTES.reduce((o, [k]) => (Array.isArray(e.presentes[k]) && e.presentes[k].length ? { ...o, [k]: [...new Set(e.presentes[k].map(String))] } : o), {}) }
        : {}),
      ...(e.falasEstado && typeof e.falasEstado === 'object' && RPG.ESTADOS_CIVIS.some((k) => String(e.falasEstado[k] || '').trim())
        ? { falasEstado: RPG.ESTADOS_CIVIS.reduce((o, k) => (String(e.falasEstado[k] || '').trim() ? { ...o, [k]: String(e.falasEstado[k]) } : o), {}) }
        : {}),
      ...(Number(e.recompensa) > 0 ? { recompensa: Math.round(Number(e.recompensa)) } : {}),
      ...(Number(e.recompensaMG) > 0 ? { recompensaMG: Math.round(Number(e.recompensaMG)) } : {}),
      ...(e.moeda === 'mg' ? { moeda: 'mg' } : {}),
      ...(Number(e.missaoRecompensa) > 0 ? { missaoRecompensa: Math.round(Number(e.missaoRecompensa)) } : {}),
      ...(e.ouro != null && e.ouro !== '' && !Number.isNaN(Number(e.ouro)) ? { ouro: Math.max(0, Math.round(Number(e.ouro))) } : {}),
      ...['genero', 'aniversario', 'personalidade', 'segredo', 'proprietario', 'horario', 'dialogoMissao', 'dialogoSobre', 'missaoTitulo', 'missaoRef', 'proprietarioRef', 'bairroRef', 'localRef', 'profissao', 'idade', 'doador', 'localTxt', 'tipoAviso'].reduce((o, k) => (typeof e[k] === 'string' && e[k].trim() ? { ...o, [k]: e[k] } : o), {}),
      ...(Array.isArray(e.venda) && e.venda.length ? { venda: e.venda.map((v) => ({ id: v.id || uid(), ref: String(v.ref || ''), ...(v.patente ? { patente: String(v.patente) } : {}), ...(Number(v.estoque) >= 1 ? { estoque: Math.min(999, Math.round(Number(v.estoque))) } : {}) })) } : {}),
      ...(Number(e.reposicaoDias) >= 1 ? { reposicaoDias: Math.min(60, Math.round(Number(e.reposicaoDias))) } : {}),
      ...(Number(e.desconto) > 0 ? { desconto: Math.min(90, Math.round(Number(e.desconto))) } : {}),
      ...(Array.isArray(e.locais) && e.locais.length ? { locais: [...new Set(e.locais.map(String))] } : {}),
      ...(Array.isArray(e.patentes) && e.patentes.length ? { patentes: e.patentes.map((p) => ({ id: p.id || uid(), nome: String(p.nome || 'Patente').slice(0, 40), mg: Math.max(0, Math.round(Number(p.mg) || 0)) })).sort((a, b) => a.mg - b.mg) } : {}),
      ...(Array.isArray(e.quadro) && e.quadro.length ? { quadro: e.quadro.map((q) => ({ id: q.id || uid(), ref: String(q.ref || ''), ...(q.patente ? { patente: String(q.patente) } : {}) })) } : {}),
      ...(Array.isArray(e.compra) && e.compra.length ? { compra: e.compra.map(String) } : {}),
      // serviços de pousadas/tavernas (1.12): quarto, comida, bebida, pacotes…
      ...(Array.isArray(e.servicos) && e.servicos.length
        ? {
            servicos: e.servicos.map((x) => ({
              id: x.id || uid(),
              nome: String(x.nome || 'Serviço').slice(0, 60),
              tipo: ['quarto', 'refeicao', 'bebida', 'pacote', 'outro'].includes(x.tipo) ? x.tipo : 'outro',
              preco: Math.max(0, Math.round(Number(x.preco) || 0)),
              horas: Math.max(0, Math.min(48, Math.round((Number(x.horas) || 0) * 4) / 4)),
              descanso: ['curto', 'longo'].includes(x.descanso) ? x.descanso : 'nenhum',
              comida: Math.max(0, Math.min(10, Math.round(Number(x.comida) || 0))),
              agua: Math.max(0, Math.min(10, Math.round(Number(x.agua) || 0))),
              ...(x.descricao ? { descricao: String(x.descricao).slice(0, 300) } : {}),
              ...(x.patente ? { patente: String(x.patente) } : {}),
            })),
          }
        : {}),
      // rumores da pousada (1.57): um boato por linha, sorteados na tela da pousada
      ...(Array.isArray(e.rumores) && e.rumores.some((x) => String(x).trim()) ? { rumores: e.rumores.map((x) => String(x).trim().slice(0, 400)).filter(Boolean).slice(0, 60) } : {}),
      ...(Array.isArray(e.pontos) && e.pontos.length ? { pontos: e.pontos.map((p) => ({ id: p.id || uid(), ...(p.ref ? { ref: String(p.ref) } : {}), nome: String(p.nome || ''), descricao: String(p.descricao || '') })) } : {}),
      ...(['vidaBase', 'capacidadeBase', 'iniciativaBase', 'armaduraBase'].reduce((o, k) => (e[k] == null || e[k] === '' || Number.isNaN(Number(e[k])) ? o : { ...o, [k]: Math.round(Number(e[k])) }), {})),
      // fraquezas / resistências da raça (1.63): dano de um tipo (ex.: Fogo) sofre +N; N negativo = resistência
      ...(Array.isArray(e.fraquezas) && e.fraquezas.some((x) => x && String(x.tipo || '').trim())
        ? { fraquezas: e.fraquezas.filter((x) => x && String(x.tipo || '').trim()).slice(0, 12).map((x) => (x.imune ? { tipo: String(x.tipo).trim().slice(0, 30), valor: 0, imune: true } : { tipo: String(x.tipo).trim().slice(0, 30), valor: Math.max(-9, Math.min(9, Math.round(Number(x.valor)) || 1)) })) }
        : {}),
      ...(typeof e.combate === 'boolean' ? { combate: e.combate } : {}),
      ...(e.passiva ? { passiva: true } : {}),
      ...(typeof e.corCard === 'string' && /^#[0-9a-f]{6}$/i.test(e.corCard) ? { corCard: e.corCard } : {}),
      ...(typeof e.corVida === 'string' && /^#[0-9a-f]{6}$/i.test(e.corVida) ? { corVida: e.corVida } : {}),
      ...(typeof e.imagem === 'string' && e.imagem ? { imagem: e.imagem } : {}),
      ...(typeof e.imagemOrig === 'string' && e.imagemOrig && e.imagem ? { imagemOrig: e.imagemOrig } : {}),
      ...(RPG.fxLimpo && RPG.fxLimpo(e.imagemFx).length && e.imagem ? { imagemFx: RPG.fxLimpo(e.imagemFx) } : {}),
      ...(e.imagem && Number(e.imagemAltura) >= 120 && Number(e.imagemAltura) <= 700 ? { imagemAltura: Math.round(Number(e.imagemAltura)) } : {}),
      ...(typeof e.tag === 'string' && e.tag.trim() ? { tag: e.tag.trim() } : {}),
      ...(Number(e.peso) > 0 ? { peso: Math.round(Number(e.peso) * 100) / 100 } : {}),
      ...(Array.isArray(e.blocos) && e.blocos.length ? { blocos: JSON.parse(JSON.stringify(e.blocos)) } : {}),
      ...(Array.isArray(e.etapas) ? { etapas: e.etapas.map(normalizarEtapa) } : {}),
      ...(e.criatura ? { criatura: normalizarCriatura(e.criatura) } : {}),
      ...(!emVerso && e.verso && typeof e.verso === 'object' ? { verso: { ...normalizarEntrada1({ ...e.verso, id: 'verso' }, true), ...(e.verso.volta ? { volta: true } : {}) } } : {}),
    };
  }

  // Etapas da criação do personagem: da raça (fonte própria) ou compartilhadas (biblioteca em wiki.etapas)
  function normalizarEtapa(x) {
    x = x && typeof x === 'object' ? x : {};
    const id = x.id || uid();
    if (x.comumId) return { id, comumId: String(x.comumId) };
    const f = x.fonte && typeof x.fonte === 'object' ? x.fonte : {};
    const tipo = ['lista', 'categoria', 'profissao', 'pacto', 'magiaPacto'].includes(f.tipo) ? f.tipo : 'lista';
    const fonte = { tipo, ...(f.chave ? { chave: String(f.chave) } : {}), ...(f.grupoNome ? { grupoNome: String(f.grupoNome).slice(0, 60) } : {}), ...(f.secao ? { secao: String(f.secao) } : {}), ...(f.categoria ? { categoria: String(f.categoria) } : {}) };
    const max = Math.max(1, Math.min(12, parseInt(x.max, 10) || 1));
    const min = Math.max(0, Math.min(max, parseInt(x.min, 10) || 0));
    return { id, nome: String(x.nome || '').slice(0, 60), fonte, min, max, ...(x.ajuda ? { ajuda: String(x.ajuda).slice(0, 300) } : {}) };
  }
  function normalizarWiki(w) {
    const ok = !!(w && w.magiasOk);
    const okMec = !!(w && w.mecOk);
    const okSang = !!(w && w.sangOk);
    const r = normalizarWiki0(w);
    if (r && Array.isArray(r.secoes)) {
      if (okMec) r.mecOk = true;
      if (okSang) r.sangOk = true;
      if (!ok && !r.secoes.some((x) => x.id === 'magias')) r.secoes.push(secaoMagias());
      r.magiasOk = true;
    }
    return r;
  }
  function normalizarDemonio(d) {
    const fx = RPG.fxLimpo ? RPG.fxLimpo(d.imagemFx) : [];
    return {
      imagem: String(d.imagem || ''),
      ...(d.imagemOrig ? { imagemOrig: String(d.imagemOrig) } : {}),
      ...(fx.length && d.imagem ? { imagemFx: fx } : {}), // efeitos da imagem (mesmos das outras imagens): chamas, fumaça, gelo, raios, sangue…
      pacto: String(d.pacto || '').slice(0, 80),
      descricao: String(d.descricao || '').slice(0, 2000),
      cor: /^#[0-9a-f]{6}$/i.test(d.cor || '') ? d.cor : '#d9531e', // cor do brilho atrás do demônio no grimório
    };
  }
  function normalizarWiki0(w) {
    if (!w || !Array.isArray(w.secoes)) return wikiPadrao();
    return {
      etapas: (Array.isArray(w.etapas) ? w.etapas : []).filter((x) => x && !x.comumId).map(normalizarEtapa),
      secoes: w.secoes.map((s) => ({
        id: s.id || uid(),
        nome: String(s.nome || ''),
        tipo: ['ataques', 'racas', 'perigos', 'magias', 'mecanicas', 'pactos', 'profissoes', 'personagens', 'missoes', 'eventos', 'geral'].includes(s.tipo) ? s.tipo : 'geral',
        ...(s.plana ? { plana: true } : {}),
        categorias: (Array.isArray(s.categorias) ? s.categorias : []).map((c) => ({
          id: c.id || uid(),
          nome: String(c.nome || ''),
          restrita: !!c.restrita,
          ...(['lugar', 'ponto', 'interno', 'bairro', 'comum'].includes(c.tipoLocal) ? { tipoLocal: c.tipoLocal } : {}),
          ...(c.racaDona ? { racaDona: String(c.racaDona) } : {}), // lista criada no construtor de raças: itens novos já nascem liberados só para essa raça
          ...(c.mecanica ? { mecanica: true } : {}), // categoria de Magias que só as raças marcadas escolhem (ex.: Sangromancia)
          ...(c.demonio && typeof c.demonio === 'object' ? { demonio: normalizarDemonio(c.demonio) } : {}),
          entradas: (Array.isArray(c.entradas) ? c.entradas : []).map(normalizarEntrada),
          ...(Array.isArray(c.grupos) && c.grupos.length
            ? { grupos: c.grupos.filter((g) => !g.pontos).map((g) => ({ id: g.id || uid(), nome: String(g.nome || ''), ...(g.janela ? { janela: String(g.janela) } : {}), entradas: (Array.isArray(g.entradas) ? g.entradas : []).map(normalizarEntrada) })) }
            : {}),
        })),
      })),
    };
  }

  // ---------- fichas ----------
  const lista = (titulo, secaoWiki, extra) => ({ ...RPG.blocos.novo('lista'), titulo, secaoWiki: secaoWiki || '', ...extra });
  const ataques = (titulo, categoriaWiki, extra) => ({
    ...RPG.blocos.novo('ataques'), titulo, secaoWiki: 'ataques', categoriaWiki, itens: [], ...extra,
  });

  // Ficha inicial padrão (a que você montou): o jogador parte dela para criar o personagem.
  // Baterias e Implantes Cibernéticos NÃO estão aqui: vêm com a raça Mecanoide.
  function fichaEmBranco() {
    const B = RPG.blocos;
    const _nomes = ['Imunidade', 'Resistência', 'Atletismo', 'Destreza', 'Luta', 'Pontaria', 'Furtividade', 'Magia', 'Medicina', 'Percepção', 'Alquimia', 'Mecânica', 'Persuasão', 'Barganha', 'Culinária', 'Liderança', 'Sorte'];
    return {
      id: uid(), bonus: [], base: { ...BASE_VAZIA }, profissao: '', profissaoId: '', nome: 'Nome do personagem..', raca: '', descricao: 'Coloque aqui uma breve história do seu herói..', imagem: '',
      blocos: [
        { ...B.novo('trilha'), titulo: 'Vida', etiqueta: '', total: 0, marcados: 0, cor: B.CORES[0], resumo: true, auto: 'vida', extra: armadura(0) },
        iniciativaBloco(),
        capacidade(),
        ataques('Ataque', 'armas'),
        lista('Equipamento', ''),
      ],
    };
  }

  // Reproduz a "Ficha teste Valzack" do Obsidian (sem os ataques: você os adiciona pela Wiki)
  function fichaValzack() {
    const C = RPG.blocos.CORES;
    return {
      id: uid(), bonus: [], base: { vida: 5, capacidade: 3, iniciativa: 0 }, profissao: '', profissaoId: '', nome: 'Valzack', raca: 'Mecanoide',
      descricao: 'Trabalhou na reciclagem no lixão Abuzz.', imagem: '',
      blocos: [
        { id: uid(), tipo: 'trilha', titulo: 'Vida', etiqueta: '', largura: 3, total: 5, marcados: 5, padrao: '', cor: C[0], resumo: true, auto: 'vida', extra: armadura() },
        iniciativaBloco(),
        { id: uid(), tipo: 'trilha', titulo: 'Baterias', etiqueta: '', largura: 3, total: 2, marcados: 2, padrao: '', cor: C[1], resumo: true, deRaca: 'baterias' },
        capacidade(),
        ataques('Ataque', 'armas'),
        { ...RPG.blocos.novo('ataques'), titulo: 'Implantes Cibernéticos', secaoWiki: 'racas', categoriaWiki: 'mecanoide', grupoWiki: 'implantes', deRaca: 'implantes', itens: [] },
        lista('Equipamento', ''),
      ],
    };
  }

  // Garante que um objeto lido de arquivo tem tudo o que a ficha precisa
  function baseDaFicha(b) {
    b = b && typeof b === 'object' ? b : {};
    const n = (x, pad) => (x == null || Number.isNaN(Number(x)) ? pad : Math.round(Number(x)));
    return { vida: Math.max(0, Math.min(30, n(b.vida, BASE_PADRAO.vida))), capacidade: Math.max(0, n(b.capacidade, BASE_PADRAO.capacidade)), iniciativa: n(b.iniciativa, BASE_PADRAO.iniciativa), armadura: Math.max(0, Math.min(12, n(b.armadura, 0))) };
  }
  function normalizarFicha(f, manterId) {
    f = f && typeof f === 'object' ? f : {};
    const n = {
      id: manterId && f.id ? String(f.id) : uid(),
      nome: String(f.nome || 'Sem nome'),
      raca: String(f.raca != null ? f.raca : f.subtitulo || ''), // fichas antigas guardavam a raça em "subtitulo"
      descricao: String(f.descricao || ''),
      imagem: typeof f.imagem === 'string' ? f.imagem : '',
      ...(typeof f.imagemOrig === 'string' && f.imagemOrig && f.imagem ? { imagemOrig: f.imagemOrig } : {}),
      ...(RPG.fxLimpo && RPG.fxLimpo(f.imagemFx).length && f.imagem ? { imagemFx: RPG.fxLimpo(f.imagemFx) } : {}),
      // 1.115 — ajuste da imagem no token do mapa (zoom e posição)
      ...(f.tokenAj && typeof f.tokenAj === 'object' ? { tokenAj: { z: Math.max(1, Math.min(4, Number(f.tokenAj.z) || 1)), x: Math.max(-100, Math.min(100, Number(f.tokenAj.x) || 0)), y: Math.max(-100, Math.min(100, Number(f.tokenAj.y) || 0)) } } : {}),
      // 1.87 — imagem sem fundo usada no holograma do mapa (+ tamanho e altura)
      ...(typeof f.imagemHolo === 'string' && f.imagemHolo.startsWith('data:image/') ? { imagemHolo: f.imagemHolo, holo: { e: Math.max(0.5, Math.min(2, Number(f.holo && f.holo.e) || 1)), y: Math.max(-40, Math.min(40, Number(f.holo && f.holo.y) || 0)) } } : {}),
      ...(f.cor && typeof f.cor === 'object' && (/^#[0-9a-f]{6}$/i.test(f.cor.a || '') || /^#[0-9a-f]{6}$/i.test(f.cor.t || '')) ? { cor: { ...(/^#[0-9a-f]{6}$/i.test(f.cor.a || '') ? { a: f.cor.a } : {}), ...(/^#[0-9a-f]{6}$/i.test(f.cor.t || '') ? { t: f.cor.t } : {}) } } : {}),
      base: baseDaFicha(f.base),
      medidores: RPG.medidores ? RPG.medidores.normalizar(f.medidores) : [],
      ouro: Math.max(0, Math.round(Number(f.ouro) || 0)),
      mg: Math.max(0, Math.round(Number(f.mg) || 0)),
      mgTotal: Math.max(0, Math.round(Number(f.mgTotal) || 0)),
      guildas: Object.fromEntries(Object.entries(f.guildas && typeof f.guildas === 'object' ? f.guildas : {}).map(([k, v]) => [k, Math.max(0, Math.round(Number(v) || 0))]).filter(([, v]) => v > 0)),
      marcasMorte: Math.max(0, Math.min(3, parseInt(f.marcasMorte, 10) || 0)),
      males: RPG.males ? RPG.males.normalizar(f.males) : [],
      efeitos: (Array.isArray(f.efeitos) ? f.efeitos : []).map(migraEf).filter((x) => x && ['Cura', 'Armadura', 'Iniciativa', 'Roubo de Vida', ...CONDS].includes(x.tipo)).map((x) => ({ id: x.id || uid(), ...(x.cond && CONDS.includes(x.tipo) ? { cond: true } : {}), ...(x.fonte ? { fonte: String(x.fonte) } : {}), nome: String(x.nome || ''), tipo: x.tipo, valor: parseInt(x.valor, 10) || 0, ...(Number(x.max) > 0 ? { max: Math.min(999, parseInt(x.max, 10) || 0) } : {}), ...(x.contra ? { contra: String(x.contra).slice(0, 40) } : {}), ...(typeof x.expr === 'string' && /d/.test(x.expr) ? { expr: x.expr.slice(0, 40) } : {}), dur: x.dur === 'rodadas' ? 'rodadas' : 'combate', restam: Math.max(1, parseInt(x.restam, 10) || 1) })),
      profissao: String(f.profissao || ''),
      profissaoId: String(f.profissaoId || ''),
      ...(Array.isArray(f.rapidos) ? { rapidos: [0, 1, 2, 3].map((i) => (typeof f.rapidos[i] === 'string' ? f.rapidos[i] : null)) } : {}),
      ...(f.recargas && typeof f.recargas === 'object' && Object.keys(f.recargas).length ? { recargas: Object.fromEntries(Object.entries(f.recargas).map(([k, v]) => [k, Math.max(0, parseInt(v, 10) || 0)]).filter(([, v]) => v > 0)) } : {}),
      ...(f.usos && typeof f.usos === 'object' && Object.keys(f.usos).length ? { usos: Object.fromEntries(Object.entries(f.usos).map(([k, v]) => [k, Math.max(0, parseInt(v, 10) || 0)]).filter(([, v]) => v > 0)) } : {}),
      ...(f.contagem && typeof f.contagem === 'object' && Object.keys(f.contagem).length ? { contagem: Object.fromEntries(Object.entries(f.contagem).map(([k, v]) => [String(k).slice(0, 60), Math.max(-1, Math.min(99, parseInt(v, 10) || 0))]).filter(([, v]) => v !== 0)) } : {}),
      ...(f.magias && Array.isArray(f.magias.itens) ? { magias: { tipo: 'ataques', secaoWiki: 'magias', categoriaWiki: '', itens: f.magias.itens.filter((i) => i && typeof i === 'object').map((i) => ({ ...i, id: i.id || uid(), campos: (Array.isArray(i.campos) ? i.campos : []).map((c) => ({ ...c, id: c.id || uid() })) })) } } : {}),
      ...(typeof f.corVidaAntes === 'string' && f.corVidaAntes ? { corVidaAntes: f.corVidaAntes } : {}),
      bonus: (Array.isArray(f.bonus) ? f.bonus : []).map((x) => ({ id: x.id || uid(), ref: String(x.ref || ''), tipo: x.tipo === 'raca' ? 'raca' : 'item', origem: String(x.origem || ''), pericia: String(x.pericia || ''), valor: parseInt(x.valor, 10) || 0 })),
      blocos: [],
    };
    for (const b of Array.isArray(f.blocos) ? f.blocos : []) {
      if (!b || !RPG.blocos.TIPOS[b.tipo]) continue;
      const m = { ...RPG.blocos.novo(b.tipo), ...b, id: b.id ? String(b.id) : uid() };
      if (![2, 3, 4, 6].includes(m.largura)) m.largura = RPG.blocos.TIPOS[b.tipo].largura;
      if ('itens' in m) {
        m.itens = (Array.isArray(m.itens) ? m.itens : []).map((i) => {
          const x = { ...i, id: i.id || uid() };
          if (Array.isArray(x.campos)) x.campos = x.campos.map((c) => ({ ...c, id: c.id || uid() }));
          return x;
        });
      }
      n.blocos.push(m);
    }
    return n;
  }

  // Save versão 1 -> 2: Raça no lugar do subtítulo, blocos ligados à Wiki,
  // e remoção dos dois ataques de teste (você os adiciona de novo pela Wiki).
  function migrarFicha1(f) {
    f = JSON.parse(JSON.stringify(f));
    if (f.raca == null && f.subtitulo) f.raca = f.subtitulo;
    delete f.subtitulo;
    f.blocos = (Array.isArray(f.blocos) ? f.blocos : []).map((b) => {
      const t = norm(b.titulo);
      if (b.tipo === 'texto' && (t === 'resistencias' || t === 'fraquezas')) {
        const v = String(b.valor || '').trim();
        return {
          ...RPG.blocos.novo('lista'), id: b.id, titulo: b.titulo, etiqueta: b.etiqueta || '', largura: b.largura,
          secaoWiki: 'resfraq', itens: v && norm(v) !== 'nenhuma' ? [{ id: uid(), nome: v, descricao: '' }] : [],
        };
      }
      if (b.tipo === 'lista' && t === 'habilidades') return { ...b, secaoWiki: 'habilidades' };
      if (b.tipo === 'ataques') {
        const nb = {
          ...b, secaoWiki: 'ataques',
          itens: (Array.isArray(b.itens) ? b.itens : []).filter((a) => !['corrente serpentina', 'braco chamuscado'].includes(norm(a.nome))),
        };
        if (t === 'ataque') nb.categoriaWiki = 'armas';
        if (t === 'ataque mecanoide') {
          nb.categoriaWiki = 'implantes';
          if (norm(b.etiqueta) === 'implante') nb.etiqueta = 'Implante de ataque';
        }
        return nb;
      }
      return b;
    });
    return f;
  }

  // Save versão 2 -> 3: Resistências/Fraquezas viram Vantagens/Desvantagens
  function migrarFicha2(f) {
    f = JSON.parse(JSON.stringify(f));
    for (const b of Array.isArray(f.blocos) ? f.blocos : []) {
      if (b.tipo !== 'lista') continue;
      if (norm(b.titulo) === 'resistencias') b.titulo = 'Vantagens';
      else if (norm(b.titulo) === 'fraquezas') b.titulo = 'Desvantagens';
    }
    return f;
  }
  function migrarWiki2(w) {
    for (const s of w.secoes) {
      if (norm(s.nome) === 'resistencias e fraquezas') s.nome = 'Vantagens e Desvantagens';
      for (const c of s.categorias) if (norm(c.nome) === 'resistencias e fraquezas') c.nome = 'Vantagens e Desvantagens';
    }
  }

  // Save versão 5 -> 6: seção Perigos (com a primeira criatura) para quem já tinha save
  function migrarWiki5(w) {
    if (!w.secoes.some((x) => x.id === 'perigos')) w.secoes.push(secaoPerigos());
  }

  // Save versão 3 -> 4: perícia Resistência (d3) e Vida com total calculado
  function migrarFicha3(f) {
    f = JSON.parse(JSON.stringify(f));
    for (const b of Array.isArray(f.blocos) ? f.blocos : []) {
      if (b.tipo === 'pericias' && Array.isArray(b.itens) && !b.itens.some((i) => norm(i.nome) === 'resistencia')) {
        const pos = b.itens.findIndex((i) => norm(i.nome) === 'imunidade');
        b.itens.splice(pos >= 0 ? pos + 1 : 0, 0, { id: uid(), nome: 'Resistência', valor: 'd3' });
      }
      if (b.tipo === 'trilha' && norm(b.titulo) === 'vida') b.auto = 'vida';
    }
    return f;
  }

  // Save versão 4 -> 5: Vida ganha a trilha de Armadura ao lado
  function migrarFicha4(f) {
    f = JSON.parse(JSON.stringify(f));
    for (const b of Array.isArray(f.blocos) ? f.blocos : [])
      if (b.tipo === 'trilha' && norm(b.titulo) === 'vida' && !b.extra) b.extra = armadura();
    return f;
  }

  // Save versão 6 -> 7: Implantes Cibernéticos (dentro da raça Mecanoide) no lugar de "Implantes de Ataque"
  function migrarFicha6(f) {
    f = JSON.parse(JSON.stringify(f));
    for (const b of Array.isArray(f.blocos) ? f.blocos : []) {
      if (b.tipo === 'ataques' && b.secaoWiki === 'ataques' && b.categoriaWiki === 'implantes')
        Object.assign(b, { titulo: 'Implantes Cibernéticos', etiqueta: '', secaoWiki: 'racas', categoriaWiki: 'mecanoide', grupoWiki: 'implantes', deRaca: 'implantes' });
      if (b.tipo === 'trilha' && norm(b.titulo) === 'baterias' && norm(b.etiqueta) === 'braco mecanico ph-1') Object.assign(b, { etiqueta: '', deRaca: 'baterias' });
    }
    return f;
  }
  function migrarWiki6(w) {
    const at = w.secoes.find((x) => x.id === 'ataques');
    const antiga = at && at.categorias.find((c) => c.id === 'implantes');
    let mec = null;
    for (const x of w.secoes) if (x.tipo === 'racas') mec = mec || x.categorias.find((c) => c.id === 'mecanoide' || norm(c.nome) === 'mecanoide');
    if (!mec) return;
    const raca = mec.entradas.find((e) => norm(e.nome) === 'mecanoide');
    if (raca && !(raca.blocos && raca.blocos.length)) raca.blocos = blocosMecanoide();
    mec.grupos = mec.grupos || [];
    let g = mec.grupos.find((x) => x.id === 'implantes');
    if (!g) mec.grupos.push((g = { id: 'implantes', nome: 'Implantes Cibernéticos', entradas: [] }));
    if (antiga) {
      for (const e of antiga.entradas) if (!g.entradas.some((y) => norm(y.nome) === norm(e.nome))) g.entradas.push(e);
      at.categorias.splice(at.categorias.indexOf(antiga), 1);
    }
  }

  // Save versão 7 -> 8: os bônus aplicados por itens passam a ficar registrados com a origem
  function migrarFicha7(f) {
    f = JSON.parse(JSON.stringify(f));
    f.bonus = Array.isArray(f.bonus) ? f.bonus : [];
    for (const b of Array.isArray(f.blocos) ? f.blocos : [])
      for (const it of Array.isArray(b.itens) ? b.itens : []) {
        for (const x of Array.isArray(it.bonusAplicado) ? it.bonusAplicado : [])
          f.bonus.push({ id: uid(), ref: it.id, tipo: 'item', origem: it.nome, pericia: x.pericia, valor: x.valor });
        delete it.bonusAplicado;
      }
    return f;
  }
  // Wiki 7 -> 8: a raça Mecanoide passa a dar os pontos de perícia e a pedir UM implante
  function migrarWiki7(w) {
    for (const x of w.secoes)
      for (const c of x.categorias) {
        const raca = x.tipo === 'racas' ? c.entradas.find((e) => norm(e.nome) === 'mecanoide') : null;
        if (raca) {
          for (const sp of raca.blocos || []) if (sp.chave === 'implantes') (sp.escolherUm = true), (sp.limite = 1);
        }
        for (const g of c.grupos || [])
          for (const e of g.entradas) {
            // o bônus de perícia do Braço Chamuscado era a lista da raça: sai do item
            const padrao = { Imunidade: 1, Destreza: -1, Pontaria: -1, Resistência: 1 };
            if (norm(e.nome) === 'braco chamuscado' && e.bonus && e.bonus.length === 4 && e.bonus.every((b) => padrao[b.pericia] === b.valor)) delete e.bonus;
          }
      }
  }

  // Save versão 8 -> 9: bônus do Braço Chamuscado voltam a ser dele, com o nome "Braço Mecanoide"
  function migrarFicha8(f) {
    f = JSON.parse(JSON.stringify(f));
    const nomes = new Set();
    for (const b of Array.isArray(f.blocos) ? f.blocos : [])
      for (const it of Array.isArray(b.itens) ? b.itens : [])
        if (norm(it.nome) === 'braco chamuscado') {
          nomes.add(it.id);
          it.bonusOrigem = 'Braço Mecanoide';
        }
    for (const x of f.bonus || []) if (x.tipo === 'item' && nomes.has(x.ref)) x.origem = 'Braço Mecanoide';
    return f;
  }
  function migrarWiki8(w) {
    for (const x of w.secoes)
      for (const c of x.categorias) {
        for (const g of c.grupos || [])
          for (const e of g.entradas)
            if (norm(e.nome) === 'braco chamuscado') {
              if (!(e.bonus && e.bonus.length)) e.bonus = bonusBraco();
              if (!e.bonusOrigem) e.bonusOrigem = 'Braço Mecanoide';
            }
      }
  }

  // Uma raça nova = uma categoria própria na seção Raças (com a entrada da raça e uma lista de mecânicas vazia)
  const racaNova = (nome) => ({
    id: uid(), nome: nome || 'Nova raça', restrita: false,
    entradas: [{ id: uid(), nome: nome || 'Nova raça', pericia: '', descricao: '', campos: [], permite: [] }],
    grupos: [{ id: uid(), nome: 'Mecânicas da raça', entradas: [] }],
  });
  // Wiki 10 -> 11: raças que estavam dentro de outra raça (ex.: Elfo dentro de Mecanoide) viram raças próprias
  function migrarWiki10(w) {
    for (const x of w.secoes) {
      if (x.tipo !== 'racas') continue;
      const novas = [];
      for (const c of x.categorias) {
        novas.push(c);
        if (c.entradas.length < 2) continue;
        const dona = c.entradas.find((e) => norm(e.nome) === norm(c.nome)) || c.entradas[0];
        for (const e of c.entradas.filter((y) => y !== dona)) {
          const r = racaNova(e.nome);
          r.entradas = [e];
          novas.push(r);
        }
        c.entradas = [dona];
      }
      x.categorias = novas;
    }
  }

  // Wiki 9 -> 10: a raça Mecanoide volta a ter os seus pontos (somam com os do Braço Chamuscado)
  function migrarWiki9(w) {
    for (const x of w.secoes)
      if (x.tipo === 'racas')
        for (const c of x.categorias)
          for (const e of c.entradas) if (norm(e.nome) === 'mecanoide' && !(e.bonus && e.bonus.length)) e.bonus = bonusMecanoide();
  }

  // Save versão 11 -> 12: todas as fichas ganham o contador Pontos de Sorte (logo após a Vida)
  function migrarFicha11(f) {
    f = JSON.parse(JSON.stringify(f));
    const bl = Array.isArray(f.blocos) ? f.blocos : [];
    if (!bl.some((b) => norm(b.titulo) === 'pontos de sorte')) {
      const i = bl.findIndex((b) => b.tipo === 'trilha' && norm(b.titulo) === 'vida');
      bl.splice(i >= 0 ? i + 1 : 0, 0, sorte());
    }
    f.blocos = bl;
    return f;
  }
  // Wiki 11 -> 12: a raça Mecanoide ganha a janela "Traços" (antes de Implantes) e os blocos de traços na ficha
  function migrarWiki11(w) {
    for (const x of w.secoes) {
      if (x.tipo !== 'racas') continue;
      for (const c of x.categorias) {
        const raca = c.entradas.find((e) => norm(e.nome) === 'mecanoide');
        if (!raca) continue;
        c.grupos = c.grupos || [];
        if (!c.grupos.some((g) => g.id === 'tracos-positivos' || g.id === 'tracos-negativos')) c.grupos.unshift(...gruposTracos());
        const sp = (raca.blocos = raca.blocos || []);
        if (!sp.some((b) => b.chave === 'tracos-positivos')) {
          const i = sp.findIndex((b) => b.chave === 'implantes');
          sp.splice(i >= 0 ? i : sp.length, 0, ...especsTracos());
        }
        const bat = sp.find((b) => b.chave === 'baterias');
        if (bat && bat.depois === 'Vida') bat.depois = ['Pontos de Sorte', 'Vida'];
      }
    }
  }

  // v13: traços opcionais, no máximo 1 de cada, logo abaixo das Perícias
  function migrarWiki12(w) {
    for (const x of w.secoes) {
      if (x.tipo !== 'racas') continue;
      for (const c of x.categorias) for (const e of c.entradas) for (const sp of e.blocos || []) {
        if (sp.chave === 'tracos-positivos' || sp.chave === 'tracos-negativos') {
          sp.limite = 1; sp.opcional = true; sp.depois = 'Perícias'; delete sp.antes; sp.etiqueta = sp.etiqueta || 'Opcional · 1';
        }
      }
    }
  }
  function migrarFicha12(f) {
    for (const b of f.blocos || []) if (b.deRaca === 'tracos-positivos' || b.deRaca === 'tracos-negativos') { b.limite = 1; if (!b.etiqueta) b.etiqueta = 'Opcional · 1'; }
    return f;
  }

  // O título do bloco que a raça traz na ficha acompanha o nome da lista na Wiki
  function sincronizarTitulos(c, categoriaId, g) {
    sincronizarTitulosMecanicas(c);
    for (const x of c.wiki.secoes) {
      if (x.tipo !== 'racas') continue;
      for (const cat of x.categorias) {
        if (categoriaId && cat.id !== categoriaId) continue;
        for (const e of cat.entradas) for (const sp of e.blocos || []) {
          const gr = g || (cat.grupos || []).find((y) => y.id === sp.grupoWiki);
          if (gr && sp.grupoWiki === gr.id && gr.nome) sp.titulo = gr.nome;
        }
        for (const f of c.grupo) for (const b of f.blocos) {
          if (!b.deRaca || b.categoriaWiki !== cat.id) continue;
          const gr = g || (cat.grupos || []).find((y) => y.id === b.grupoWiki);
          if (gr && b.grupoWiki === gr.id && gr.nome) b.titulo = gr.nome;
        }
      }
    }
  }
  // Blocos que vêm das seções Implantes/Traços/Sangromancia: o título acompanha o nome da categoria na Wiki
  function sincronizarTitulosMecanicas(c) {
    const secs = c.wiki.secoes.filter((x) => x.tipo === 'mecanicas' || x.tipo === 'magias');
    for (const f of c.grupo) for (const b of f.blocos) {
      if (!b.deRaca || b.deRaca === 'pacto') continue;
      const x = secs.find((y) => y.id === b.secaoWiki);
      const cat = x && x.categorias.find((k) => k.id === b.categoriaWiki && (x.tipo === 'mecanicas' || k.mecanica));
      if (cat && cat.nome && b.titulo !== cat.nome) b.titulo = cat.nome;
    }
    for (const x of c.wiki.secoes) if (x.tipo === 'racas') for (const cat of x.categorias) for (const e of cat.entradas) for (const sp of e.blocos || []) {
      const m = secs.find((y) => y.id === sp.secaoWiki);
      const k = m && m.categorias.find((z) => z.id === sp.categoriaWiki && (m.tipo === 'mecanicas' || z.mecanica));
      if (k && k.nome && sp.titulo !== k.nome) sp.titulo = k.nome;
    }
  }
  // v15: sem a palavra "Saúde" sobre a Vida; Devorak com caixas de Vida vinho; títulos seguem a Wiki
  function migrar14(c) {
    for (const f of c.grupo) for (const b of f.blocos) if (b.auto === 'vida' && b.etiqueta === 'Saúde') b.etiqueta = '';
    for (const x of c.wiki.secoes) if (x.tipo === 'racas') for (const cat of x.categorias) for (const e of cat.entradas) if (norm(e.nome) === 'devorak' && !e.corVida) e.corVida = '#7b1e3a';
    sincronizarTitulos(c);
  }

  // Raças: toda lista da raça vira uma escolha na criação do personagem. Listas que ainda não têm
  // bloco próprio na ficha ganham um automaticamente (uma entrada por lista, opcional).
  function especsDaRaca(entradaRaca) {
    const base = JSON.parse(JSON.stringify((entradaRaca && entradaRaca.blocos) || []));
    const wiki = RPG.getCamp().wiki;
    for (const x of wiki.secoes) {
      if (x.tipo !== 'racas') continue;
      for (const cat of x.categorias) {
        if (!cat.entradas.some((e) => e.id === entradaRaca.id)) continue;
        for (const g of cat.grupos || []) {
          if (base.some((sp) => sp.grupoWiki === g.id)) continue;
          const arma = g.entradas.length && g.entradas.every((e) => e.pericia);
          base.push({
            chave: 'lista-' + g.id, tipo: arma ? 'ataques' : 'lista', titulo: g.nome || 'Lista', etiqueta: 'Escolha 1', largura: 3,
            secaoWiki: x.id, categoriaWiki: cat.id, grupoWiki: g.id, limite: 1, opcional: true,
          });
        }
      }
    }
    // Seções Implantes / Traços / Sangromancia: cada categoria que tenha algo para esta raça vira uma lista opcional
    for (const x of wiki.secoes) {
      if (x.tipo !== 'mecanicas' && x.tipo !== 'magias') continue;
      for (const cat of x.categorias) {
        if (x.tipo === 'magias' && !cat.mecanica) continue;
        if (base.some((sp) => sp.secaoWiki === x.id && sp.categoriaWiki === cat.id)) continue;
        const uteis = cat.entradas.filter((e) => !(e.usa || []).length || e.usa.includes(entradaRaca.id));
        if (!uteis.length) continue;
        const arma = uteis.every((e) => e.pericia);
        base.push({
          chave: 'mec-' + x.id + '-' + cat.id, tipo: arma ? 'ataques' : 'lista', titulo: cat.nome || 'Lista', etiqueta: 'Escolha 1', largura: 3,
          secaoWiki: x.id, categoriaWiki: cat.id, grupoWiki: '', limite: 1, opcional: true,
        });
      }
    }
    // listas que você tirou da raça no editor (Listas): não aparecem na criação nem na ficha
    const fora = (entradaRaca && entradaRaca.listasFora) || [];
    return fora.length ? base.filter((sp) => !((sp.tipo === 'lista' || sp.tipo === 'ataques') && (sp.categoriaWiki || sp.grupoWiki) && fora.includes(chaveLista(sp)))) : base;
  }
  const chaveLista = (sp) => `${sp.secaoWiki || ''}|${sp.categoriaWiki || ''}|${sp.grupoWiki || ''}`;

  // v16: sem Vantagens/Desvantagens/Habilidades; seção Armas; Capacidade de Peso na ficha
  function migrar15(c) {
    const B = RPG.blocos;
    const fora = (b) => b.tipo === 'lista' && ['resfraq', 'habilidades'].includes(b.secaoWiki);
    for (const f of c.grupo) {
      for (const b of f.blocos.filter(fora)) for (const it of b.itens || []) B.desfazerBonus(f, it.id);
      f.blocos = f.blocos.filter((b) => !fora(b));
      if (!f.blocos.some((b) => b.tipo === 'peso')) {
        const i = f.blocos.findIndex((b) => /sorte/i.test(b.titulo));
        const j = f.blocos.findIndex((b) => b.titulo === 'Baterias');
        f.blocos.splice(Math.max(i, j) >= 0 ? Math.max(i, j) + 1 : 1, 0, capacidade());
      }
    }
    c.wiki.secoes = c.wiki.secoes.filter((x) => !['resfraq', 'habilidades'].includes(x.id));
    for (const x of c.wiki.secoes) {
      if (x.id === 'ataques') {
        if (norm(x.nome) === 'ataques') x.nome = 'Armas';
        x.plana = true;
        x.categorias = x.categorias.filter((k) => k.id === 'armas' || k.entradas.length);
      }
      if (x.tipo === 'racas')
        for (const k of x.categorias) for (const e of k.entradas) for (const sp of e.blocos || []) if (sp.antes === 'Habilidades') (sp.depois = 'Perícias'), delete sp.antes;
    }
  }

  // v17: a capacidade de peso passa a vir da perícia Resistência; o "10" antigo era só um valor provisório
  function migrar16(c) {
    for (const f of c.grupo) for (const b of f.blocos) if (b.tipo === 'peso' && Number(b.capacidade) === 10) b.capacidade = 0;
  }

  // v18: sem "Recompensas" sobre a Sorte; as armas que já estavam na ficha ficam equipadas (aparecem em Combate)
  function migrar17(c) {
    for (const f of c.grupo) for (const b of f.blocos) {
      if (b.tipo === 'numero' && /sorte/i.test(b.titulo) && b.etiqueta === 'Recompensas') b.etiqueta = '';
      if (b.tipo === 'ataques' && !b.deRaca && b.secaoWiki === 'ataques') for (const it of b.itens || []) if (it.equipado === undefined) it.equipado = true;
    }
  }

  // Save 19 -> 20: toda ficha ganha a perícia Sorte (desempate da Iniciativa)
  function migrar19(c) {
    for (const f of c.grupo) {
      const per = f.blocos.find((b) => b.tipo === 'pericias');
      if (per && !per.itens.some((i) => norm(i.nome) === 'sorte')) per.itens.push({ id: uid(), nome: 'Sorte', valor: 'd0' });
    }
  }

  // Save 20 -> 21: sem Bloqueio/Esquiva; no máximo 4 ações de combate por personagem
  function migrar20(c) {
    for (const f of c.grupo) {
      f.blocos = f.blocos.filter((b) => b.tipo !== 'defesa');
      const armas = f.blocos.find((b) => b.tipo === 'ataques' && !b.deRaca && b.secaoWiki === 'ataques');
      let n = f.blocos.filter((b) => b.tipo === 'ataques' && b.deRaca).reduce((t, b) => t + (b.itens || []).length, 0);
      for (const it of (armas && armas.itens) || []) if (it.equipado && ++n > 4) it.equipado = false;
    }
  }

  // Mapa: locais postos nos hexágonos. chave "coluna,linha" -> id da entrada do Registro de Viagens
  function normalizarMapa(mp, prof) {
    prof = prof || 0;
    const locais = {};
    for (const [k, v] of Object.entries((mp && mp.locais) || {})) if (/^\d+,\d+$/.test(k) && v) locais[k] = String(v);
    const ouro = {};
    for (const [k, v] of Object.entries((mp && mp.ouro) || {})) if (Number.isFinite(Number(v))) ouro[k] = Math.max(0, Math.round(Number(v)));
    const chave = (k) => /^\d+,\d+$/.test(k);
    const reveladas = {};
    for (const k of Object.keys((mp && mp.reveladas) || {})) if (chave(k)) reveladas[k] = 1;
    const terreno = {};
    for (const [k, v] of Object.entries((mp && mp.terreno) || {})) if (chave(k) && /^[a-z_]{2,20}$/.test(String(v))) terreno[k] = String(v);
    const trilha = (Array.isArray(mp && mp.trilha) ? mp.trilha : []).map(String).filter(chave).slice(-80);
    const trilhaT = (Array.isArray(mp && mp.trilhaT) ? mp.trilhaT : []).map(Number).filter(Number.isFinite).map((n) => Math.max(0, Math.round(n))).slice(-80);
    const clima = ['chuva', 'tempestade', 'neblina', 'neve', 'acida'].includes(mp && mp.clima) ? mp.clima : '';
    const escondidos = {};
    for (const [k, v] of Object.entries((mp && mp.escondidos) || {})) if (chave(k) && v && v.ref) escondidos[k] = { ref: String(v.ref), chance: Math.max(1, Math.min(100, parseInt(v.chance, 10) || 50)), bonus: Math.max(0, Math.min(100, parseInt(v.bonus, 10) || 0)) };
    const estradas = {};
    for (const k of Object.keys((mp && mp.estradas) || {})) if (chave(k)) estradas[k] = 1;
    const marcas = (Array.isArray(mp && mp.marcas) ? mp.marcas : []).filter((m) => m && chave(String(m.chave || ''))).slice(0, 300).map((m) => ({ id: m.id || uid(), chave: m.chave, icone: String(m.icone || '📍').slice(0, 4), evento: String(m.evento || '').slice(0, 60), texto: String(m.texto || '').slice(0, 200) }));
    const vj = mp && mp.viagem && typeof mp.viagem === 'object' ? mp.viagem : {};
    const enc = {};
    for (const [k, v] of Object.entries(vj.enc || {})) if (/^[a-z_]{2,20}$/.test(k) && Number.isFinite(Number(v))) enc[k] = Math.max(0, Math.min(100, Math.round(Number(v))));
    const perder = {};
    for (const [k, v] of Object.entries(vj.perder || {})) if (/^[a-z_]{2,20}$/.test(k) && Number.isFinite(Number(v))) perder[k] = Math.max(0, Math.min(100, Math.round(Number(v))));
    const num = (x, d, a, b) => (x == null || x === '' || !Number.isFinite(Number(x)) ? d : Math.max(a, Math.min(b, Math.round(Number(x)))));
    const hazard = {};
    for (const [k, v] of Object.entries(vj.hazard || {})) if (/^[a-z_]{2,20}$/.test(k) && Number.isFinite(Number(v))) hazard[k] = Math.max(0, Math.min(100, Math.round(Number(v))));
    const viagem = { comida: num(vj.comida, 5, 0, 999), agua: num(vj.agua, 5, 0, 999), consumo: num(vj.consumo, 1, 0, 10), penalidade: vj.penalidade === 'vida' ? 'vida' : 'aviso', rio: num(vj.rio, 25, 0, 100), acampar: num(vj.acampar, 20, 0, 100), credComida: num(vj.credComida, 0, 0, 999), credAgua: num(vj.credAgua, 0, 0, 999), enc,
      ritmo: ['cauteloso', 'normal', 'forcado'].includes(vj.ritmo) ? vj.ritmo : 'normal', fadiga: num(vj.fadiga, 0, 0, 9), perder, hazard, perigosT: vj.perigosT !== false, navItens: typeof vj.navItens === 'string' ? vj.navItens.slice(0, 200) : 'bússola, mapa, guia, gps, astrolábio' };
    const perigo = {};
    for (const [k, v] of Object.entries((mp && mp.perigo) || {})) if (chave(k) && Number.isFinite(Number(v))) perigo[k] = Math.max(0, Math.min(5, Math.round(Number(v))));
    const explorou = {};
    for (const [k, v] of Object.entries((mp && mp.explorou) || {})) if (chave(k) && Number(v) > 0) explorou[k] = Math.min(20, Math.round(Number(v)));
    const hex = (c) => (/^#[0-9a-fA-F]{6}$/.test(String(c)) ? String(c) : '#7f8c8d');
    const faccoes = (Array.isArray(mp && mp.faccoes) ? mp.faccoes : []).slice(0, 12).filter((f) => f && f.nome).map((f) => ({ id: String(f.id || uid()), nome: String(f.nome).slice(0, 40), cor: hex(f.cor), rel: num(f.rel, 0, -2, 2), rep: num(f.rep, repDeRel(num(f.rel, 0, -2, 2)), -10, 10) }));
    const descobertas = {};
    for (const [k, arr] of Object.entries((mp && mp.descobertas) || {}).slice(0, 600)) {
      if (!chave(k) || !Array.isArray(arr)) continue;
      const l = arr.filter((d) => d && d.nome).slice(0, 40).map((d) => ({ id: String(d.id || uid()), tipo: ['flora', 'fauna', 'recurso', 'outro'].includes(d.tipo) ? d.tipo : 'outro', nome: String(d.nome).slice(0, 60), nota: String(d.nota || '').slice(0, 300), dia: Math.max(0, Number(d.dia) || 0) }));
      if (l.length) descobertas[k] = l;
    }
    const visitadas = {};
    for (const k of Object.keys((mp && mp.visitadas) || {})) if (chave(k)) visitadas[k] = 1;
    const territorio = {};
    for (const [k, v] of Object.entries((mp && mp.territorio) || {})) if (chave(k) && faccoes.some((f) => f.id === v)) territorio[k] = String(v);
    const armadilhas = {};
    for (const [k, v] of Object.entries((mp && mp.armadilhas) || {})) if (chave(k) && v) armadilhas[k] = { nome: String(v.nome || 'Armadilha').slice(0, 40), dano: num(v.dano, 1, 1, 5), detectar: num(v.detectar, 50, 0, 100), vista: !!v.vista };
    const mu = mp && mp.mundo && typeof mp.mundo === 'object' ? mp.mundo : {};
    const mundo = { ligado: mu.ligado !== false, chance: num(mu.chance, 20, 0, 100), ativos: (Array.isArray(mu.ativos) ? mu.ativos : []).slice(0, 10).filter((a) => a && /^[a-z]{3,14}$/.test(String(a.tipo))).map((a) => ({ tipo: String(a.tipo), ate: Math.max(1, parseInt(a.ate, 10) || 1), clima0: ['chuva', 'tempestade', 'neblina', 'neve', 'acida'].includes(a.clima0) ? a.clima0 : '' })) };
    // 0.74: acampamento, estação, fundo, diário de viagem e mapas em camadas
    const fu = mp && mp.fundo && typeof mp.fundo === 'object' ? mp.fundo : null;
    const fundo = fu && typeof fu.src === 'string' && /^data:image\//.test(fu.src) && fu.src.length < 2500000 ? { src: fu.src, op: num(fu.op, 30, 0, 100), esc: num(fu.esc, 100, 50, 200), dx: num(fu.dx, 0, -2000, 2000), dy: num(fu.dy, 0, -2000, 2000) } : null;
    // números do histórico de viagem de cada dia (passos, minutos andados, comida/água gastas e achadas, descansos…)
    const normSt = (x) => { const o = {}; for (const k of ['passos', 'min', 'comida', 'agua', 'gComida', 'gAgua', 'descansos', 'horasDescanso', 'encontros', 'achados', 'faltas']) o[k] = Math.max(0, Math.min(99999, Math.round(Number(x && x[k]) || 0))); return o; };
    const vjLog = (Array.isArray(mp && mp.vjLog) ? mp.vjLog : []).slice(-60).filter((d) => d && Number(d.dia) > 0).map((d) => ({ dia: Math.round(Number(d.dia)), linhas: (Array.isArray(d.linhas) ? d.linhas : []).slice(-40).map((l) => ({ k: ['via', 'gasto', 'achou', 'enc', 'camp'].includes(l && l.k) ? l.k : 'via', t: String((l && l.t) || '').slice(0, 160), ...(Number.isFinite(Number(l && l.h)) && l.h !== null && l.h !== '' ? { h: Math.max(0, Math.min(1439, Math.round(Number(l.h)))) } : {}) })), st: normSt(d.st) }));
    const camadas = {};
    if (prof < 3) for (const [k, v] of Object.entries((mp && mp.camadas) || {})) if (chave(k) && v && typeof v === 'object') camadas[k] = normalizarMapa(v, prof + 1);
    const nome = String((mp && mp.nome) || '').slice(0, 60);
    // mapa de local em "construção livre": só existem os hexágonos listados em `hexes`; `nevoa` liga a exploração com névoa
    const livre = !!(mp && mp.livre);
    const hexes = {};
    if (livre) for (const k of Object.keys((mp && mp.hexes) || {})) if (chave(k)) hexes[k] = 1;
    const nevoa = livre && !!(mp && mp.nevoa);
    return { descobertas, livre, hexes, nevoa, locais, ouro, reveladas, terreno, trilha, trilhaT, clima, escondidos, estradas, marcas, viagem, perigo, explorou, visitadas, faccoes, territorio, armadilhas, mundo, acampado: mp && chave(String(mp.acampado || '')) ? mp.acampado : '', estacao: ['auto', 'primavera', 'verao', 'outono', 'inverno'].includes(mp && mp.estacao) ? mp.estacao : '', estDias: num(mp && mp.estDias, 30, 1, 365), climaAuto: !!(mp && mp.climaAuto), fundo, vjLog, camadas, nome, grupo: mp && chave(String(mp.grupo || '')) ? mp.grupo : '', arte: RPG.mapaIlus ? RPG.mapaIlus.normalizarArte(mp && mp.arte) : null };
  }

  function normalizarMissoes(l) {
    return (Array.isArray(l) ? l : []).map((m) => ({
      id: m.id || uid(), pontoId: String(m.pontoId || ''), titulo: String(m.titulo || 'Missão'), descricao: String(m.descricao || ''), origem: String(m.origem || ''),
      recompensa: Math.max(0, Math.round(Number(m.recompensa) || 0)), mg: Math.max(0, Math.round(Number(m.mg) || 0)), guilda: String(m.guilda || ''), wikiRef: String(m.wikiRef || ''), premio: limpaRes(m.premio) || {},
      etapas: (Array.isArray(m.etapas) ? m.etapas : []).map((x) => ({ id: x.id || uid(), texto: String(x.texto || ''), feita: !!x.feita })),
      status: m.status === 'concluida' ? 'concluida' : 'ativa', dia: Math.max(1, parseInt(m.dia, 10) || 1),
      prazo: Math.max(0, parseInt(m.prazo, 10) || 0), alvo: /^\d{1,3},\d{1,3}$/.test(String(m.alvo || '')) ? String(m.alvo) : '', alertas: m.alertas && typeof m.alertas === 'object' ? { a24: !!m.alertas.a24, a6: !!m.alertas.a6, fim: !!m.alertas.fim } : {},
    }));
  }
  function normalizarDados(l) {
    return (Array.isArray(l) ? l : []).slice(0, 40).map((d) => ({ id: d.id || uid(), expr: String(d.expr || ''), total: Number(d.total) || 0, detalhe: String(d.detalhe || '') }));
  }
  function normalizarDiario(l) {
    return (Array.isArray(l) ? l : []).slice(0, 1000).map((d) => ({ id: d.id || uid(), dia: Math.max(1, parseInt(d.dia, 10) || 1), min: Math.max(0, parseInt(d.min, 10) || 0), texto: String(d.texto || '').slice(0, 2000), ...(d.fav ? { fav: true } : {}), ...(d.nota ? { nota: true } : {}), ...(d.cap ? { cap: true } : {}) }));
  }

  // Estado da aba Batalha: criaturas em combate (cópias com vida/armadura atuais), seleção e desempates
  // Modo Campanha: a "partida" é uma cópia da campanha, marcada com `jogo`
  function normalizarJogo(j) {
    if (!j || typeof j !== 'object' || !j.ativo) return null;
    return {
      ativo: true,
      origem: String(j.origem || '').slice(0, 60),
      origemId: String(j.origemId || '').slice(0, 40),
      inicio: /^\d+,\d+$/.test(String(j.inicio || '')) ? String(j.inicio) : '',
      fim: !!j.fim,
      mortes: Math.max(0, Math.min(9999, parseInt(j.mortes, 10) || 0)),
      cemiterio: (Array.isArray(j.cemiterio) ? j.cemiterio : []).slice(0, 40).filter((x) => x && typeof x === 'object').map((x) => ({ nome: String(x.nome || '').slice(0, 60), raca: String(x.raca || '').slice(0, 40) })),
    };
  }
  function normalizarBatalha(b) {
    b = b && typeof b === 'object' ? b : {};
    const n = (x, max) => Math.max(0, Math.min(max, parseInt(x, 10) || 0));
    return {
      inimigos: (Array.isArray(b.inimigos) ? b.inimigos : []).map((i) => ({ id: i.id || uid(), ref: String(i.ref || ''), nome: String(i.nome || 'Criatura'), vida: n(i.vida, 30), arm: n(i.arm, 12), saqueado: !!i.saqueado, ...(i.fugiu ? { fugiu: true } : {}), ...(i.furia ? { furia: true } : {}), ...(i.ultimaFeita ? { ultimaFeita: true } : {}), ...(typeof i.prep === 'string' && i.prep ? { prep: i.prep.slice(0, 60) } : {}), auto: Math.max(0, Math.min(10, parseInt(i.auto, 10) || 0)), efeitos: normEfeitosCond(i.efeitos), ...(Array.isArray(i.roubados) && i.roubados.length ? { roubados: i.roubados.map((r) => String(r).slice(0, 40)).slice(0, 20) } : {}), ...(Number(i.ouroRoubado) > 0 ? { ouroRoubado: Math.min(99999, Math.floor(Number(i.ouroRoubado))) } : {}), ...(i.contagem && typeof i.contagem === 'object' && Object.keys(i.contagem).length ? { contagem: Object.fromEntries(Object.entries(i.contagem).map(([k, v]) => [String(k).slice(0, 60), Math.max(-1, Math.min(99, parseInt(v, 10) || 0))]).filter(([, v]) => v !== 0)) } : {}) })),
      selJog: String(b.selJog || ''),
      selIni: String(b.selIni || ''),
      butim: (Array.isArray(b.butim) ? b.butim : []).slice(-60).map((x) => ({ nome: String(x.nome || ''), de: String(x.de || ''), imagem: typeof x.imagem === 'string' && x.imagem.length < 1500000 ? x.imagem : '' })),
      emCombate: !!b.emCombate,
      rodada: n(b.rodada, 9999),
      log: (Array.isArray(b.log) ? b.log : []).slice(0, 60).map((l) => ({ t: String(l.t || ''), k: String(l.k || '') })),
      desempate: b.desempate && typeof b.desempate === 'object' ? { ...b.desempate } : {},
      ...(b.arena && typeof b.arena === 'object' ? { arena: { pontoId: String(b.arena.pontoId || ''), rank: String(b.arena.rank || 'bronze'), luta: Math.max(1, n(b.arena.luta, 3)), mod: ['nenhum', 'flechas', 'plateia'].includes(b.arena.mod) ? b.arena.mod : 'nenhum', pendente: ['', 'vitoria', 'derrota'].includes(b.arena.pendente) ? b.arena.pendente : '' } } : {}),
      ...(b.masmorra === true ? { masmorra: true } : {}),
    };
  }

  // ---------- Atualizar a ficha com o que mudou na Wiki ----------
  // Devolve a lista do que foi alterado: [{ titulo, linhas: [...] }] (e avisos).
  function atualizarFicha(ficha) {
    const B = RPG.blocos;
    const W = RPG.wiki;
    const msgs = [];
    const sinal = (n) => (n > 0 ? '+' : '−') + Math.abs(n);
    const txtBonus = (l) => l.filter((b) => b.pericia && b.valor).map((b) => `${sinal(b.valor)} ${b.pericia}`).join(', ') || 'nenhum';
    // os bônus registrados na ficha batem com os da Wiki? (comparação um a um, ignorando singular/plural)
    function igual(reg, novos) {
      const sobra = reg.map((x) => ({ p: x.pericia, v: x.valor }));
      for (const b of novos.filter((x) => x.pericia && x.valor)) {
        const i = sobra.findIndex((x) => x.v === b.valor && B.mesmoNome(x.p, b.pericia));
        if (i < 0) return false;
        sobra.splice(i, 1);
      }
      return sobra.length === 0;
    }
    const camposTxt = (l) => l.map((c) => `${c.rotulo}\u0001${c.valor}`).join('\u0002');

    // 1) itens vindos da Wiki (armas, implantes, traços, listas da raça…)
    for (const bl of ficha.blocos) {
      if (bl.tipo !== 'lista' && bl.tipo !== 'ataques') continue;
      for (const it of bl.itens || []) {
        if (!it.wikiId) continue;
        const e = W.achaEntrada(it.wikiId);
        if (!e) {
          msgs.push({ titulo: it.nome || 'Item', linhas: ['não existe mais na Wiki (continua na ficha como estava)'] });
          continue;
        }
        const l = [];
        if (it.nome !== e.nome) (l.push(`Nome: ${it.nome} → ${e.nome}`), (it.nome = e.nome));
        const antigos = it.campos || [];
        const novosC = (e.campos || []).filter((c) => c.rotulo || c.valor);
        if (camposTxt(antigos) !== camposTxt(novosC)) {
          const mapaAntigo = new Map(antigos.map((c) => [c.rotulo, c.valor]));
          const mapaNovo = new Map(novosC.map((c) => [c.rotulo, c.valor]));
          let detalhado = false;
          for (const c of novosC) {
            if (!mapaAntigo.has(c.rotulo)) (l.push(`Novo campo — ${c.rotulo}: ${c.valor}`), (detalhado = true));
            else if (mapaAntigo.get(c.rotulo) !== c.valor) (l.push(`${c.rotulo}: ${mapaAntigo.get(c.rotulo)} → ${c.valor}`), (detalhado = true));
          }
          for (const c of antigos) if (!mapaNovo.has(c.rotulo)) (l.push(`Campo removido — ${c.rotulo}`), (detalhado = true));
          if (!detalhado) l.push('Ordem dos campos atualizada');
          it.campos = novosC.map((c) => ({ id: uid(), rotulo: c.rotulo, valor: c.valor }));
        }
        if (bl.tipo === 'lista' && (it.descricao || '') !== (e.descricao || '')) (l.push('Descrição atualizada'), (it.descricao = e.descricao || ''));
        if ((it.tag || '') !== (e.tag || '')) {
          l.push(`Tag: ${it.tag || '—'} → ${e.tag || '—'}`);
          if (e.tag) it.tag = e.tag; else delete it.tag;
        }
        if ((Number(it.peso) || 0) !== (Number(e.peso) || 0)) {
          l.push(`Peso: ${Number(it.peso) || 0} → ${Number(e.peso) || 0}`);
          if (e.peso > 0) it.peso = e.peso; else delete it.peso;
        }
        // bônus de perícia: desfaz o que estava aplicado e aplica o novo
        const reg = (ficha.bonus || []).filter((x) => x.ref === it.id);
        const origem = e.bonusOrigem || e.nome;
        const origemMudou = reg.some((x) => x.origem !== origem);
        if (!igual(reg, e.bonus || []) || origemMudou) {
          const antes = txtBonus(reg.map((x) => ({ pericia: x.pericia, valor: x.valor })));
          B.desfazerBonus(ficha, it.id);
          const r = B.registrarBonus(ficha, { tipo: 'item', origem }, it.id, e.bonus || []);
          if (!igual(reg, e.bonus || [])) l.push(`Bônus: ${antes} → ${txtBonus(r.aplicados)}`);
          else l.push(`Origem do bônus: ${reg[0] ? reg[0].origem : '—'} → ${origem}`);
          if (r.faltam.length) l.push(`Destino do bônus não encontrado na ficha: ${r.faltam.join(', ')}`);
        }
        if (e.bonus && e.bonus.length) it.bonus = e.bonus.map((x) => ({ pericia: x.pericia, valor: x.valor })); else delete it.bonus;
        if (e.bonusOrigem) it.bonusOrigem = e.bonusOrigem; else delete it.bonusOrigem;
        if (l.length) msgs.push({ titulo: it.nome, linhas: l });
      }
    }

    // 2) a raça (pontos de perícia e cor da Vida)
    const raca = ficha.raca ? W.achaRaca(ficha.raca) : null;
    if (raca) {
      const l = [];
      const reg = (ficha.bonus || []).filter((x) => x.ref === 'raca');
      if (!igual(reg, raca.bonus || [])) {
        const antes = txtBonus(reg.map((x) => ({ pericia: x.pericia, valor: x.valor })));
        B.desfazerBonus(ficha, 'raca');
        const r = B.registrarBonus(ficha, { tipo: 'raca', origem: raca.nome }, 'raca', raca.bonus || []);
        l.push(`Bônus de Perícia: ${antes} → ${txtBonus(r.aplicados)}`);
        if (r.faltam.length) l.push(`Perícia não encontrada na ficha: ${r.faltam.join(', ')}`);
      }
      const baseNova = baseDaRaca(raca);
      const temBase = ['vidaBase', 'capacidadeBase', 'iniciativaBase', 'armaduraBase'].some((k) => raca[k] != null);
      if (temBase) {
        const nomes = { vida: 'Vida', capacidade: 'Capacidade de Peso', iniciativa: 'Iniciativa', armadura: 'Armadura' };
        for (const k of Object.keys(nomes)) if (ficha.base[k] !== baseNova[k]) l.push(`${nomes[k]} base: ${ficha.base[k]} → ${baseNova[k]}`);
        ajustarArmaduraBase(ficha, baseNova.armadura - (ficha.base.armadura || 0));
        ficha.base = baseNova;
        B.recalcularVida(ficha);
      }
      const vida = ficha.blocos.find((b) => b.auto === 'vida');
      if (vida) {
        if (raca.corVida && vida.cor !== raca.corVida) {
          if (!ficha.corVidaAntes) ficha.corVidaAntes = vida.cor;
          vida.cor = raca.corVida;
          l.push('Cor das caixas de Vida atualizada');
        } else if (!raca.corVida && ficha.corVidaAntes) {
          vida.cor = ficha.corVidaAntes;
          delete ficha.corVidaAntes;
          l.push('Cor das caixas de Vida voltou ao padrão');
        }
      }
      // caixas personalizadas da raça (nome, quantidade, cor, modo): a ficha acompanha a Wiki
      for (const r of raca.recursos || []) {
        const bl = ficha.blocos.find((b) => b.deRaca === 'rec-' + r.id);
        if (!bl) {
          const novo = { ...B.novo('trilha'), titulo: r.nome, total: r.total, marcados: r.modo === 'enche' ? 0 : r.total, cor: r.cor, resumo: true, id: uid(), deRaca: 'rec-' + r.id, recurso: { recupera: r.recupera, modo: r.modo, ...(r.ganha ? { ganha: r.ganha } : {}), ...(r.salva ? { salva: true } : {}), ...(r.vidaSeVazio ? { vidaSeVazio: true } : {}) } };
          const iv = ficha.blocos.findIndex((b) => b.auto === 'vida');
          let pos = iv >= 0 ? iv + 1 : ficha.blocos.length;
          while (pos < ficha.blocos.length && ficha.blocos[pos].deRaca) pos++;
          ficha.blocos.splice(pos, 0, novo);
          l.push(`Nova caixa: ${r.nome}`);
          continue;
        }
        if (bl.titulo !== r.nome) (l.push(`Caixa renomeada: ${bl.titulo} → ${r.nome}`), (bl.titulo = r.nome));
        if (bl.total !== r.total) {
          l.push(`${r.nome}: ${bl.total} → ${r.total} caixas`);
          bl.total = r.total;
          bl.marcados = Math.max(0, Math.min(r.total, bl.marcados || 0));
        }
        if (r.cor && bl.cor !== r.cor) (l.push(`${r.nome}: cor atualizada`), (bl.cor = r.cor));
        const rec = bl.recurso || {};
        if (rec.modo !== r.modo || rec.recupera !== r.recupera || (rec.ganha || []).join() !== (r.ganha || []).join() || !!rec.salva !== !!r.salva || !!rec.vidaSeVazio !== !!r.vidaSeVazio) {
          l.push(`${r.nome}: regras de recuperação atualizadas`);
          bl.recurso = { recupera: r.recupera, modo: r.modo, ...(r.ganha ? { ganha: r.ganha } : {}), ...(r.salva ? { salva: true } : {}), ...(r.vidaSeVazio ? { vidaSeVazio: true } : {}) };
        }
      }
      // caixas que saíram da Wiki: o que já foi gasto continua, mas a caixa some da ficha
      for (let i = ficha.blocos.length - 1; i >= 0; i--) {
        const b = ficha.blocos[i];
        if (b.deRaca && String(b.deRaca).startsWith('rec-') && !(raca.recursos || []).some((r) => 'rec-' + r.id === b.deRaca)) (l.push(`Caixa removida: ${b.titulo}`), ficha.blocos.splice(i, 1));
      }
      // Estados da raça: a ficha acompanha a Wiki (mantém o valor atual de quem já existia)
      if (Array.isArray(raca.estados) && RPG.medidores) {
        const antes = (ficha.medidores || []).map((m) => `${m.rid}|${m.mau}|${m.bom}|${m.porDia}|${m.desc}|${m.andar}|${m.tipo}|${JSON.stringify(m.gatilhos || [])}`).join(';');
        const nova = RPG.medidores.daRaca(raca.estados, ficha.medidores);
        const depois = nova.map((m) => `${m.rid}|${m.mau}|${m.bom}|${m.porDia}|${m.desc}|${m.andar}|${m.tipo}|${JSON.stringify(m.gatilhos || [])}`).join(';');
        if (antes !== depois) { ficha.medidores = nova; l.push('Estados atualizados pela raça'); }
      }
      if (l.length) msgs.push({ titulo: `Raça ${raca.nome}`, linhas: l });
    }

    // 2b) listas que o editor da raça (aba Listas) acrescentou ou tirou: a ficha acompanha (o que já foi escolhido nunca é apagado)
    const raca2 = ficha.raca ? W.achaRaca(ficha.raca) : null;
    if (raca2) {
      for (const sp of raca2.blocos || []) {
        if (!String(sp.chave || '').startsWith('lista-ed-') || ficha.blocos.some((b) => b.deRaca === sp.chave)) continue;
        const { chave, depois, antes, escolherUm, opcional, ...resto } = sp;
        const bl = { ...B.novo(sp.tipo), ...resto, id: uid(), deRaca: chave, itens: [] };
        const i = ficha.blocos.findIndex((b) => b.auto === 'vida');
        ficha.blocos.splice(i >= 0 ? i + 1 : ficha.blocos.length, 0, bl);
        msgs.push({ titulo: 'Lista nova', linhas: [`"${sp.titulo}" foi acrescentada pela raça`] });
      }
      const fora = raca2.listasFora || [];
      for (let i = ficha.blocos.length - 1; i >= 0; i--) {
        const b = ficha.blocos[i];
        if (!fora.length || !b.deRaca || typeof b.deRaca !== 'string' || (b.itens || []).length || (b.tipo !== 'lista' && b.tipo !== 'ataques')) continue;
        if (!fora.includes(chaveLista(b))) continue;
        ficha.blocos.splice(i, 1);
        msgs.push({ titulo: 'Lista removida', linhas: [`"${b.titulo}" saiu da raça`] });
      }
    }
    // 3) nomes dos blocos que a raça traz (seguem o nome da lista na Wiki)
    const antesT = ficha.blocos.map((b) => b.titulo);
    sincronizarTitulos({ wiki: RPG.getCamp().wiki, grupo: [ficha] });
    ficha.blocos.forEach((b, i) => {
      if (b.titulo !== antesT[i]) msgs.push({ titulo: 'Bloco renomeado', linhas: [`${antesT[i]} → ${b.titulo}`] });
    });
    // 4) listas da raça que não existem mais na Wiki e estão vazias somem da ficha (o que já foi escolhido nunca é apagado)
    try {
      const cats = [];
      for (const x of RPG.getCamp().wiki.secoes) if (x.tipo === 'racas') cats.push(...(x.categorias || []));
      for (let i = ficha.blocos.length - 1; i >= 0; i--) {
        const b = ficha.blocos[i];
        if (!b.deRaca || typeof b.deRaca !== 'string' || !b.grupoWiki || !b.categoriaWiki || (b.itens || []).length) continue;
        if (b.tipo !== 'lista' && b.tipo !== 'ataques') continue;
        const cat = cats.find((c) => c.id === b.categoriaWiki);
        if (!cat || (cat.grupos || []).some((g) => g.id === b.grupoWiki)) continue;
        ficha.blocos.splice(i, 1);
        msgs.push({ titulo: 'Lista removida', linhas: [`"${b.titulo}" não existe mais na Wiki`] });
      }
    } catch (e) { /* segue sem limpar */ }
    return msgs;
  }

  // ---------- Save 22 -> 23: sem Perícias nem Pontos de Sorte; Vida, Capacidade e Iniciativa vêm da Raça ----------
  const NOMES_PERICIAS = ['imunidade', 'resistencia', 'atletismo', 'destreza', 'luta', 'pontaria', 'furtividade', 'magia', 'medicina', 'percepcao', 'alquimia', 'mecanica', 'persuasao', 'barganha', 'culinaria', 'lideranca', 'sorte', 'pontos de sorte'];
  function migrarWiki23(w) {
    for (const x of w.secoes) {
      const limpa = (e) => {
        e.pericia = '';
        if (e.bonus) {
          e.bonus = e.bonus.filter((b) => !NOMES_PERICIAS.includes(norm(b.pericia)));
          if (!e.bonus.length) delete e.bonus;
        }
      };
      for (const cat of x.categorias) {
        cat.entradas.forEach(limpa);
        for (const g of cat.grupos || []) g.entradas.forEach(limpa);
      }
    }
    if (!w.secoes.some((x) => x.tipo === 'profissoes')) w.secoes.push(secaoProfissoes());
  }
  const GATILHOS = ['manual', 'chegar', 'terreno', 'hora', 'missao_aceita', 'missao_concluida'];
  // prêmio/resultado: só guarda o que foi preenchido
  function limpaRes(r) {
    if (!r || typeof r !== 'object') return null;
    const o = {};
    const ouro = Math.round(Number(r.ouro) || 0);
    if (ouro) o.ouro = ouro;
    const mg = Math.round(Number(r.mg) || 0);
    if (mg) o.mg = mg;
    for (const k of ['itemRef', 'relPers', 'relNova', 'criaturaRef', 'missaoRef']) if (typeof r[k] === 'string' && r[k]) o[k] = r[k];
    if (!o.relPers || !RELACOES.includes(o.relNova)) (delete o.relPers, delete o.relNova);
    if (o.criaturaRef && Number(r.criaturaQtd) > 1) o.criaturaQtd = Math.max(2, Math.min(8, Math.round(Number(r.criaturaQtd))));
    return Object.keys(o).length ? o : null;
  }
  const RELACOES = ['Desconhecido', 'Conhecido', 'Amigo', 'Aliado', 'Rival', 'Inimigo'];
  function secaoPersonagens() {
    return { id: 'personagens', nome: 'Personagens', tipo: 'personagens', plana: true, categorias: [{ id: 'personagens', nome: 'Personagens', restrita: false, entradas: [] }] };
  }
  function secaoMissoes() {
    return { id: 'missoes', nome: 'Missões', tipo: 'missoes', plana: true, categorias: [{ id: 'missoes', nome: 'Missões', restrita: false, entradas: [] }] };
  }
  // Wiki 24 -> 25: nascem as seções Personagens e Missões (depois do Registro de Viagens)
  function migrarWiki25(w) {
    const pos = () => { const i = w.secoes.findIndex((x) => x.id === 'viagens'); return i < 0 ? w.secoes.length : i + 1; };
    if (!w.secoes.some((x) => x.tipo === 'personagens')) w.secoes.splice(pos(), 0, secaoPersonagens());
    if (!w.secoes.some((x) => x.tipo === 'missoes')) w.secoes.splice(pos() + (w.secoes.some((x) => x.tipo === 'personagens') ? 1 : 0), 0, secaoMissoes());
  }
  function secaoEventos() {
    return { id: 'eventos', nome: 'Eventos', tipo: 'eventos', plana: true, categorias: [{ id: 'eventos', nome: 'Eventos', restrita: false, entradas: [] }] };
  }
  // Wiki 25 -> 26: nasce a seção Eventos (depois de Missões)
  function migrarWiki26(w) {
    if (w.secoes.some((x) => x.tipo === 'eventos')) return;
    const i = w.secoes.findIndex((x) => x.tipo === 'missoes');
    w.secoes.splice(i < 0 ? w.secoes.length : i + 1, 0, secaoEventos());
  }

  // Wiki 27 -> 28 (1.91): raças Felinus e Sangromante, suas habilidades, o Olho de Hellcão e criaturas de exemplo.
  // Só cria o que ainda não existe (pelo nome); numa raça que já existe, só acrescenta o que falta.
  function migrarWiki28(w) {
    const nm = (a) => norm(String(a || ''));
    const cp = (r, v) => ({ id: uid(), rotulo: r, valor: v });
    const racasSec = w.secoes.find((x) => x.tipo === 'racas');
    if (racasSec) {
      const semear = (nomeRaca, descricao, recursos, estados, habs) => {
        let cat = racasSec.categorias.find((c) => c.entradas.some((e) => nm(e.nome) === nm(nomeRaca)) || nm(c.nome) === nm(nomeRaca));
        if (!cat) { cat = { id: uid(), nome: nomeRaca, restrita: false, entradas: [], grupos: [] }; racasSec.categorias.push(cat); }
        let r = cat.entradas.find((e) => nm(e.nome) === nm(nomeRaca));
        if (!r) { r = { id: uid(), nome: nomeRaca, pericia: '', descricao, campos: [], permite: [], vidaBase: 5, capacidadeBase: 3, iniciativaBase: 0 }; cat.entradas.unshift(r); }
        r.recursos = r.recursos || [];
        for (const x of recursos) if (!r.recursos.some((y) => nm(y.nome) === nm(x.nome))) r.recursos.push({ id: uid(), ...x });
        if (!Array.isArray(r.estados) || !r.estados.length) r.estados = estados.map((m) => ({ ...m }));
        else for (const m of estados) if (!r.estados.some((y) => nm(y.mau) === nm(m.mau))) r.estados.push({ ...m });
        cat.grupos = cat.grupos || [];
        let g = cat.grupos.find((x) => nm(x.nome) === nm('Habilidades de ' + nomeRaca));
        if (!g) { g = { id: uid(), nome: 'Habilidades de ' + nomeRaca, entradas: [] }; cat.grupos.push(g); }
        r.blocos = r.blocos || [];
        if (!r.blocos.some((sp) => sp.grupoWiki === g.id)) r.blocos.push({ chave: 'habilidades', tipo: 'ataques', titulo: g.nome, etiqueta: '', largura: 3, secaoWiki: 'racas', categoriaWiki: cat.id, grupoWiki: g.id, depois: 'Vida' });
        for (const hb of habs) if (!g.entradas.some((e) => nm(e.nome) === nm(hb.nome))) g.entradas.push({ id: uid(), descricao: '', permite: [], pericia: 'Luta', ...hb });
      };
      const vit = [
        { mau: 'Sedento', bom: 'Hidratado', porDia: 3, desc: 0, tipo: 'agua', vital: true, ic: '💧' },
        { mau: 'Fome', bom: 'Saciado', porDia: 2, desc: 0, tipo: 'comida', vital: true, ic: '🍖' },
        { mau: 'Cansado', bom: 'Descansado', porDia: 1, desc: 1.25, tipo: '', andar: 0.4, vital: true, ic: '🌙' },
      ];
      semear('Felinus', 'Predadores ágeis. Esperam o momento certo para dar o bote e caem de pé até sete vezes.',
        [{ nome: 'Instinto Predador', total: 5, cor: '#e0a43a', modo: 'enche', recupera: 'batalha', ganha: ['espera', 'esquiva'] }, { nome: 'Sete Vidas', total: 7, cor: '#d9534f', modo: 'gasta', recupera: 'nunca', salva: true }],
        [...vit, { mau: 'Arisco', bom: 'Manso', porDia: 0, desc: 0.3, tipo: '', ic: '🐾' }],
        [{ nome: 'Bote', tag: 'Ataque', campos: [cp('Dano', '1d6'), cp('Tipo', 'Corte')], descricao: 'Gasta todo o Instinto Predador: +2 de dano por ponto.', custos: [{ id: uid(), tipo: 'recurso', recurso: 'Instinto Predador', valor: 1, tudo: true, dano: 2 }] }]);
      semear('Sangromante', 'Controla o próprio sangue (só sangue vermelho). Gasta sangue nas habilidades e suga o dos inimigos pelas bocas nas palmas das mãos.',
        [{ nome: 'Sangue', total: 10, cor: '#b3122a', modo: 'gasta', recupera: 'descanso', vidaSeVazio: true }],
        [...vit, { mau: 'Sede de Sangue', bom: 'Saciado de Sangue', porDia: 1, desc: 0, tipo: '', vital: true, ic: '🩸', fonte: 'Sangue', ganho: 5 }],
        [
          { nome: 'Sucção', tag: 'Ataque', campos: [cp('Dano', '1d6'), cp('Tipo', 'Corte')], descricao: 'As bocas das palmas sugam sangue: devolve metade do dano em Sangue. Não funciona em criaturas sem sangue vermelho.', custos: [{ id: uid(), tipo: 'suga', recurso: 'Sangue', valor: 50 }] },
          ...[[1, 2, 'I'], [2, 3, 'II'], [3, 4, 'III']].map(([c, d, n]) => ({ nome: 'Lâmina de Sangue ' + n, tag: 'Ataque', campos: [cp('Dano', '1d4'), cp('Tipo', 'Corte')], descricao: `Gasta ${c} de Sangue: +${d} de dano por ponto.`, custos: [{ id: uid(), tipo: 'recurso', recurso: 'Sangue', valor: c, dano: d }] })),
          { nome: 'Armadura de Sangue', tag: 'Efeito', pericia: 'Magia', campos: [], descricao: 'Gasta 3 de Sangue: ganha 3 de Armadura por 3 rodadas.', custos: [{ id: uid(), tipo: 'recurso', recurso: 'Sangue', valor: 3 }], efeitosExtra: [{ tipo: 'Armadura temporária', alvo: 'eu', rodadas: 3, valor: 3, chance: 100 }] },
          { nome: 'Arma de Sangue', tag: 'Efeito', pericia: 'Magia', campos: [], descricao: 'Gasta 2 de Sangue: +2 de dano em todos os golpes por 3 rodadas.', custos: [{ id: uid(), tipo: 'recurso', recurso: 'Sangue', valor: 2 }], efeitosExtra: [{ tipo: 'Aumento de dano', alvo: 'eu', rodadas: 3, valor: 2, chance: 100 }] },
        ]);
    }
    // 🍖 Olho de Hellcão (restaura as Sete Vidas)
    const eq = w.secoes.find((x) => x.id === 'ataques' || x.categorias.some((c) => c.id === 'itens'));
    const catItens = eq && eq.categorias.find((c) => c.id === 'itens' || nm(c.nome) === 'itens');
    if (catItens && !catItens.entradas.some((e) => nm(e.nome) === nm('Olho de Hellcão'))) {
      catItens.entradas.push({ id: uid(), nome: 'Olho de Hellcão', pericia: '', descricao: 'Alimento raro dos Felinus: devolve as Sete Vidas.', campos: [], permite: [], tag: 'Alimento', efeitos: [{ id: uid(), tipo: 'Recurso', recurso: 'Sete Vidas', valor: 7, dur: 'instantaneo' }] });
    }
    // 👹 criaturas
    const per = w.secoes.find((x) => x.tipo === 'perigos');
    const cin = per && per.categorias.find((c) => c.id === 'inimigos' || nm(c.nome) === 'inimigos');
    if (cin) {
      const ata = (dado, nome, campos, chance) => ({ id: uid(), tipo: 'ataque', chance: chance || 50, dado, nome, campos: campos.map(([r, v]) => cp(r, v)) });
      const cria = (nome, descricao, criatura) => { if (!cin.entradas.some((e) => nm(e.nome) === nm(nome))) cin.entradas.push({ id: uid(), nome, pericia: '', descricao, campos: [], permite: [], criatura: { imagem: '', ...criatura } }); };
      cria('Hellcão', 'Cão demônio que se alimenta principalmente de Felinus. Raro e muito difícil de derrotar. Solta o Olho de Hellcão.',
        { vida: 60, iniciativa: 5, ataques: [ata('d1', 'Mordida Infernal', [['Dano', '2d6'], ['Tipo', 'Corte']], 50), ata('d2', 'Garra em Brasa', [['Dano', '1d8'], ['Tipo', 'Fogo']], 50)] });
      cria('Besouro Esmeralda', 'Inseto de sangue verde. Serve para testar a Sucção do Sangromante: não recupera sangue.',
        { vida: 8, iniciativa: 2, semSangue: true, ataques: [ata('d1', 'Mandíbula', [['Dano', '1d4'], ['Tipo', 'Corte']], 100)] });
    }
  }

  // Wiki 28 -> 29 (1.92): rework do Mecanoide — Baterias como combustível, Estados, fraquezas e itens de reparo.
  // Só mexe no que ainda está como era (Baterias com 2 caixas) e só acrescenta o que falta.
  function migrarWiki29(w) {
    const nm = (a) => norm(String(a || ''));
    const cp = (r, v) => ({ id: uid(), rotulo: r, valor: v });
    const rs = w.secoes.find((x) => x.tipo === 'racas');
    const cat = rs && rs.categorias.find((c) => c.entradas.some((e) => nm(e.nome) === 'mecanoide'));
    const r = cat && cat.entradas.find((e) => nm(e.nome) === 'mecanoide');
    if (r) {
      const bat = (r.blocos || []).find((b) => b.chave === 'baterias');
      if (bat) {
        if (Number(bat.total) === 2) { bat.total = 6; bat.marcados = 6; }
        bat.recurso = { modo: 'gasta', recupera: 'descanso', desliga: true };
      }
      const novos = [
        { mau: 'Bateria baixa', bom: 'Carregado', porDia: 2, desc: 0, tipo: '', vital: true, ic: '🔋', fonte: 'Bateria', ganho: 5 },
        { mau: 'Enferrujado', bom: 'Lubrificado', porDia: 1, desc: 0, tipo: '', ic: '🛢️', gatilhos: [{ id: uid(), quando: 'usar', nome: 'Óleo', v: 6 }] },
      ];
      if (!Array.isArray(r.estados) || !r.estados.length) r.estados = [
        { mau: 'Estresse', bom: 'Calmo', porDia: 0, desc: 0.6, tipo: '' }, { mau: 'Medo', bom: 'Coragem', porDia: 0, desc: 0.5, tipo: '' }, { mau: 'Solidão', bom: 'Apaixonado', porDia: 0, desc: 0, tipo: '' },
        { mau: 'Sedento', bom: 'Hidratado', porDia: 3, desc: 0, tipo: 'agua', vital: true, ic: '💧' }, { mau: 'Fome', bom: 'Saciado', porDia: 2, desc: 0, tipo: 'comida', vital: true, ic: '🍖' }, { mau: 'Cansado', bom: 'Descansado', porDia: 1, desc: 1.25, tipo: '', andar: 0.4, vital: true, ic: '🌙' },
      ];
      for (const m of novos) if (!r.estados.some((y) => nm(y.mau) === nm(m.mau))) r.estados.push({ ...m });
      r.fraquezas = r.fraquezas || [];
      for (const [t, v] of [['Elétrico', 2], ['Água', 1]]) if (!r.fraquezas.some((x) => nm(x.tipo) === nm(t))) r.fraquezas.push({ tipo: t, valor: v });
      const g = (cat.grupos || []).find((x) => x.id === 'implantes');
      const braco = g && g.entradas.find((e) => nm(e.nome) === 'braco chamuscado');
      if (braco && !(braco.custos || []).length) braco.custos = [{ id: uid(), tipo: 'recurso', recurso: 'Baterias', valor: 1 }];
    }
    const eq = w.secoes.find((x) => x.categorias.some((c) => c.id === 'itens'));
    const itens = eq && eq.categorias.find((c) => c.id === 'itens');
    const item = (nome, tag, descricao, efeitos) => { if (itens && !itens.entradas.some((e) => nm(e.nome) === nm(nome))) itens.entradas.push({ id: uid(), nome, pericia: '', descricao, campos: [], permite: [], tag, efeitos }); };
    item('Célula de Energia', 'Bateria', 'Recarrega 3 Baterias de um Mecanoide.', [{ id: uid(), tipo: 'Recurso', recurso: 'Baterias', valor: 3, dur: 'instantaneo' }]);
    item('Peça de Reparo', 'Reparo', 'Conserta o corpo de máquina: recupera 6 de Vida.', [{ id: uid(), tipo: 'Cura', valor: 6, dur: 'instantaneo' }]);
    item('Óleo de Máquina', 'Óleo', 'Lubrifica as juntas: tira o Enferrujado e recupera 1 de Vida.', [{ id: uid(), tipo: 'Cura', valor: 1, dur: 'instantaneo' }]);
  }
  // fichas que já existem: Baterias de 2 passam a 6 caixas (as 4 novas já vêm carregadas) e ganham a regra de falha
  // 1.99: profissões Mecânico/Cozinheiro e os itens delas (ferramentas com usos, ingredientes, porção)
  function migrarWiki30(w) {
    const nm = (a) => norm(String(a || ''));
    const eq = w.secoes.find((x) => x.categorias.some((c) => c.id === 'itens'));
    const itens = eq && eq.categorias.find((c) => c.id === 'itens');
    const item = (nome, tipoItem, descricao, extra) => { if (itens && !itens.entradas.some((e) => nm(e.nome) === nm(nome))) itens.entradas.push({ id: uid(), nome, pericia: '', descricao, campos: [], permite: [], tipoItem, ...extra }); };
    item('Caixa de Ferramentas', 'Ferramenta', 'Ferramentas de mecânico. Cada reparo ou troca de implante gasta 1 uso; quando acabam, só serve para vender.', { usosMax: 20, peso: 3, preco: 60 });
    item('Jogo de Panelas', 'Ferramenta', 'Panelas e utensílios para cozinhar receitas. Cada receita gasta 1 uso.', { usosMax: 25, peso: 3, preco: 40 });
    const cura = (v) => [{ id: uid(), tipo: 'Cura', valor: v, dur: 'instantaneo' }];
    item('Leite', 'Ingrediente', 'Ingrediente de receitas. Cru, recupera só um pouco de Vida.', { peso: 1, preco: 3, efeitos: cura(1) });
    item('Farinha', 'Ingrediente', 'Ingrediente de receitas.', { peso: 1, preco: 2 });
    item('Ovos', 'Ingrediente', 'Ingrediente de receitas.', { peso: 1, preco: 2 });
    item('Milho', 'Ingrediente', 'Ingrediente de receitas. Cru, recupera só um pouco de Vida.', { peso: 1, preco: 2, efeitos: cura(1) });
    item('Porção de Bolo de Vó', 'Comida', 'Uma fatia do Bolo de Vó. Muito mais eficiente do que comer os ingredientes crus.', { peso: 1, preco: 6, efeitos: cura(3) });
    const ps = w.secoes.find((x) => x.tipo === 'profissoes');
    const cp = ps && ps.categorias[0];
    const prof = (nome, descricao) => { if (cp && !cp.entradas.some((e) => nm(e.nome) === nm(nome))) cp.entradas.push({ id: uid(), nome, pericia: '', descricao, campos: [], permite: [] }); };
    prof('Mecânico', 'Repara equipamentos e máquinas e troca Implantes numa Mesa de Reparos. Precisa de uma Caixa de Ferramentas (ela tem usos limitados).');
    prof('Cozinheiro', 'Prepara receitas (ex.: Bolo de Vó) com ingredientes. Precisa de um Jogo de Panelas (ele tem usos limitados).');
  }
  // Wiki 30 -> 31: seção Guildas com a guilda Lotus Negra
  function migrarWiki31(w) {
    if (w.secoes.some((x) => norm(x.nome || '') === 'guildas')) return;
    w.secoes.push({ id: 'guildas', nome: 'Guildas', tipo: 'geral', categorias: [{ id: 'guildas', nome: 'Guildas', restrita: false, entradas: [{ id: uid(), nome: 'Lotus Negra', pericia: '', descricao: '', campos: [], permite: [] }] }] });
  }
  // 1.110 — o tipo "Interno" some: categorias Internas viram "Local" (as abas da cidade usam o nome da categoria)
  function migrarWiki32(w) {
    for (const s of w.secoes) if (s.id === 'viagens') for (const c of s.categorias) if (c.tipoLocal === 'interno' || (!c.tipoLocal && ['interno', 'internos'].includes(norm(c.nome || '')))) c.tipoLocal = 'ponto';
  }
  // 1.122 — casas do grupo: { [pontoId]: { comprada, bau: [{ arma, it }], ouro, convites: { [npcId]: dia }, saque } }
  function normalizarCasas(x) {
    const r = {};
    if (!x || typeof x !== 'object') return r;
    for (const [id, c] of Object.entries(x).slice(0, 200)) {
      if (!c || typeof c !== 'object') continue;
      const convites = {};
      for (const [k, v] of Object.entries(c.convites || {}).slice(0, 200)) convites[k] = Math.max(0, Math.round(Number(v) || 0));
      r[id] = { ate: Math.max(0, Math.min(100000000, Math.round(Number(c.ate) || 0))), comprada: c.comprada === true, saque: c.saque === true, ouro: Math.max(0, Math.round(Number(c.ouro) || 0)), convites, bau: (Array.isArray(c.bau) ? c.bau : []).slice(0, 300).filter((x) => x && x.it && typeof x.it === 'object' && typeof x.it.nome === 'string').map((x) => ({ arma: x.arma === true, it: JSON.parse(JSON.stringify(x.it)) })) };
    }
    return r;
  }
  // 1.120 — estoque, regateio e visitas por comércio: { [pontoId]: { est: { [vendaId]: { n, dia } }, reg: { dia, pct, tent }, vis } }
  function normalizarComercio(x) {
    const r = {};
    if (!x || typeof x !== 'object') return r;
    const int = (v, mx) => Math.max(0, Math.min(mx, Math.round(Number(v) || 0)));
    for (const [id, c] of Object.entries(x).slice(0, 400)) {
      if (!c || typeof c !== 'object') continue;
      const est = {};
      for (const [vid, s] of Object.entries(c.est || {}).slice(0, 200)) if (s && typeof s === 'object') est[vid] = { n: int(s.n, 999), dia: int(s.dia, 100000) };
      r[id] = { est, reg: c.reg && typeof c.reg === 'object' ? { dia: int(c.reg.dia, 100000), pct: int(c.reg.pct, 50), tent: !!c.reg.tent } : { dia: 0, pct: 0, tent: false }, vis: int(c.vis, 100000) };
    }
    return r;
  }
  // 1.112 — seção Notícias (quadro de avisos das cidades)
  function migrarWiki33(w) {
    if (w.secoes.some((x) => x.tipo === 'noticias')) return;
    w.secoes.push({ id: 'noticias', nome: 'Notícias', tipo: 'noticias', categorias: [{ id: 'avisos', nome: 'Avisos', restrita: false, entradas: [] }] });
  }
  function migrarFicha29(f) {
    for (const b of f.blocos || []) if (b.deRaca === 'baterias' && b.tipo === 'trilha') {
      if (Number(b.total) === 2) { b.total = 6; b.marcados = Math.min(6, (Number(b.marcados) || 0) + 4); }
      b.recurso = { modo: 'gasta', recupera: 'descanso', desliga: true };
    }
  }
  // Wiki 26 -> 27: categoria Bairros (zonas do Mapa) no Registro de Viagens
  function migrarWiki27(w) {
    const v = w.secoes.find((x) => x.id === 'viagens');
    if (v && !v.categorias.some((c) => norm(c.nome) === 'bairros')) v.categorias.push({ id: 'bairros', nome: 'Bairros', restrita: false, entradas: [] });
  }
  const EFEITOS_HEX = ['estatica', 'neon', 'brilho', 'pulso', 'tremor', 'ondas', 'chuva', 'geiger', 'neblina', 'cinzas', 'esporos', 'neve', 'brasas'];
  function secaoViagens() {
    return { id: 'viagens', nome: 'Registro de Viagens', tipo: 'geral', categorias: [{ id: 'vilas', nome: 'Vilas', restrita: false, entradas: [] }, { id: 'bairros', nome: 'Bairros', restrita: false, entradas: [] }] };
  }
  // Wiki 23 -> 24: seções viram cards. Armas = "Registro de Equipamentos" (Armas + Itens); nasce o Registro de Viagens
  function migrarWiki24(w) {
    const eq = w.secoes.find((x) => x.id === 'ataques');
    if (eq) {
      if (norm(eq.nome) === 'armas') eq.nome = 'Registro de Equipamentos';
      delete eq.plana;
      if (!eq.categorias.some((c) => c.id === 'itens')) eq.categorias.push({ id: 'itens', nome: 'Itens', restrita: false, entradas: [] });
    }
    if (!w.secoes.some((x) => x.id === 'viagens')) w.secoes.splice(Math.max(0, w.secoes.findIndex((x) => x.tipo === 'profissoes')), 0, secaoViagens());
  }
  function secaoProfissoes() {
    return { id: 'profissoes', nome: 'Profissões', tipo: 'profissoes', plana: true, categorias: [{ id: 'profissoes', nome: 'Profissões', restrita: false, entradas: [] }] };
  }
  function migrar22(c) {
    const B = RPG.blocos;
    for (const f of c.grupo) {
      const r = B.lerDado(B.valorPericia(f, 'Resistência'));
      const i = B.lerDado(B.valorPericia(f, 'Imunidade'));
      const d = B.lerDado(B.valorPericia(f, 'Destreza'));
      const temPer = f.blocos.some((b) => b.tipo === 'pericias');
      if (temPer) {
        f.base = {
          vida: r == null && i == null ? BASE_PADRAO.vida : Math.max(0, Math.min(30, (r || 0) + (i || 0))),
          capacidade: r == null ? BASE_PADRAO.capacidade : Math.max(0, r),
          iniciativa: d == null ? 0 : d,
        };
      }
      f.blocos = f.blocos.filter((b) => b.tipo !== 'pericias' && b.tipo !== 'defesa');
      // Pontos de Sorte vira Iniciativa (mesmo lugar)
      const si = f.blocos.findIndex((b) => b.tipo === 'numero' && /sorte/i.test(b.titulo));
      if (si >= 0) f.blocos[si] = { ...iniciativaBloco(), id: f.blocos[si].id, largura: f.blocos[si].largura };
      else if (!f.blocos.some((b) => b.auto === 'iniciativa')) {
        const vi = f.blocos.findIndex((b) => b.auto === 'vida');
        f.blocos.splice(vi + 1, 0, iniciativaBloco());
      }
      // bônus que mexiam em perícias somem (os pontos já estavam somados nos valores acima)
      const alvos = f.blocos.filter((b) => (b.tipo === 'trilha' && !b.auto) || b.tipo === 'peso').map((b) => b.titulo).concat(['Vida', 'Iniciativa']);
      f.bonus = (f.bonus || []).filter((x) => alvos.some((a) => B.mesmoNome(a, x.pericia)));
      // mecânicas da raça ficam logo abaixo de Combate (depois do bloco de armas)
      const racial = f.blocos.filter((b) => b.deRaca && b.deRaca !== 'baterias');
      if (racial.length) {
        f.blocos = f.blocos.filter((b) => !racial.includes(b));
        const ai = f.blocos.findIndex((b) => b.tipo === 'ataques' && !b.deRaca && b.secaoWiki === 'ataques');
        f.blocos.splice(ai >= 0 ? ai + 1 : f.blocos.length, 0, ...racial);
      }
      for (const b of f.blocos) for (const it of b.itens || []) if ('pericia' in it) it.pericia = '';
      if (!f.profissao) (f.profissao = ''), (f.profissaoId = '');
    }
  }

  // ---------- Anotações da campanha ----------
  // "Minhas condições": pacotes de efeitos com nome e ícone, criados pelo jogador
  const normalizarCondicoesProprias = (l) =>
    (Array.isArray(l) ? l : [])
      .filter((p) => p && String(p.nome || '').trim())
      .slice(0, 30)
      .map((p) => ({
        id: String(p.id || uid()).replace(/[^\w-]/g, '').slice(0, 40) || uid(),
        nome: String(p.nome).trim().slice(0, 40),
        icone: Array.from(String(p.icone || '🧿')).slice(0, 2).join('') || '🧿',
        efeitos: (Array.isArray(p.efeitos) ? p.efeitos : []).map(migraEf).filter((x) => x && CONDS.includes(x.tipo)).slice(0, 6).map((x) => ({ id: x.id || uid(), tipo: x.tipo, valor: valorDado(x.valor == null || x.valor === '' ? 1 : x.valor) })),
      }));
  // guias que o programa deixa nas Anotações (uma vez só; se você apagar, não voltam)
  const GUIA_EFEITOS = "📘 GUIA — EFEITOS PERSONALIZADOS (leia quando bater a dúvida)\n\n════════════════════════════════\n1) O QUE É\n════════════════════════════════\nÉ uma lista de \"extras\" que uma arma, habilidade ou ataque de inimigo aplica quando é usado: aumentar o dano, curar a cada rodada, envenenar, criar um escudo, etc. Você monta do seu jeito, até 6 efeitos por ação.\n\nONDE FICA\n• Armas e habilidades: Wikis › Registro de Equipamentos › Armas (e as listas de habilidades das Raças). Ao editar a entrada, role até o quadro \"✨ Efeitos personalizados\".\n• Inimigos: Wikis › Perigos › Inimigos › editar › dentro de cada ataque, a linha \"Efeitos personalizados\".\n• Itens (poções etc.) usam outro quadro: \"Efeitos ao usar\". Não é este.\n\nOBS.: acima dele há o quadro \"🧪 Condição ao acertar\". É uma versão simples (1 condição só). O quadro de Efeitos personalizados faz tudo o que ele faz e mais.\n\n════════════════════════════════\n2) OS CAMPOS DE CADA LINHA\n════════════════════════════════\nClique em \"+ Efeito\". Cada linha tem:\n\n• TIPO — o que o efeito faz (lista na seção 3).\n• QUEM RECEBE\n   - No alvo: o inimigo que você atacou (nos ataques de inimigo, é o seu personagem). Só vale se o golpe ACERTAR (causar dano).\n   - Em quem usa: você mesmo. Vale na hora de usar, mesmo que o golpe não cause dano.\n   - Em todos os inimigos: todos os inimigos vivos (nos ataques de inimigo, todo o seu grupo). Vale ao acertar.\n   - Em todo o seu lado: você e seus aliados (nos ataques de inimigo, todas as criaturas). Vale na hora de usar.\n• CHANCE % — chance de o efeito acontecer. 100 = sempre. 30 = em 3 de cada 10 usos, em média. A chance é sorteada para cada alvo separadamente.\n• RODADAS — quanto tempo dura. 0 = até o fim da batalha. A rodada em que o efeito é aplicado já conta (3 rodadas = o resto desta rodada + mais 2).\n• VALOR — a força do efeito. Aceita número (2) ou dado (1d4, 2d6+1). Número negativo reduz (-2).\n• ✕ — remove a linha.\n\n════════════════════════════════\n3) OS TIPOS, UM POR UM\n════════════════════════════════\nMODIFICADORES\n⚔️ Aumento de dano — soma esse valor ao dano de CADA golpe de quem tem o efeito. Ex.: 2 = todo ataque causa 2 a mais. (Valor negativo diminui o dano que você causa.) Só afeta golpes que têm Dano.\n🛡️ Redução de dano — diminui o dano que quem tem o efeito RECEBE (depois de descontar a Defesa). Ex.: 1 = leva 1 a menos em cada golpe. Valor NEGATIVO vira vulnerabilidade (-1 = leva 1 a mais). Nunca transforma 0 de dano em dano.\n🔰 Armadura temporária — ganha N caixas de Armadura (já cheias) enquanto durar. Elas aparecem como caixas brancas extras na Armadura de quem recebeu (personagem ou criatura) e somem quando o efeito acaba.\n💨 Bônus de Iniciativa — soma ou subtrai Iniciativa (quem tem mais Iniciativa age primeiro). Use negativo para atrapalhar.\n\nPOR RODADA (acontecem no FIM de cada rodada)\n💚 Cura por rodada — recupera N de Vida por rodada, sem passar da Vida máxima. Aceita dado: 1d4 rola de novo a cada rodada.\n☠️ Dano por rodada — perde N de Vida por rodada. IGNORA a Armadura. Aceita dado.\n\nDEFENSIVOS\n🌵 Reflexo de dano — devolve N% do dano recebido para quem atacou (direto na Vida, arredonda para baixo). Ex.: 50 e você leva 4 = o atacante leva 2.\n🔮 Barreira — absorve N pontos de dano ANTES da Armadura e da Vida. Quando os pontos acabam, a barreira some. Ex.: 5 = os próximos 5 de dano são ignorados.\n✨ Ressurreição — quando quem tem o efeito cai (Vida 0), volta com N de Vida e o efeito é consumido (funciona 1 vez). Use Rodadas = 0 para valer a batalha toda.\n\nCONDIÇÕES\n🧪 Veneno, 🩸 Sangramento, 🔥 Queimadura — perdem N de Vida por rodada (ignoram Armadura). A diferença é só o nome/ícone.\n🐌 Lentidão — reduz a Iniciativa em N.\n⚡ Paralisia — o valor é uma CHANCE %: a cada ação, essa chance de perder a vez. Ex.: 50 = metade das vezes não age.\n💤 Sono — perde a vez em TODA ação até sofrer dano (acorda ao ser atingido).\n\n════════════════════════════════\n4) COMO FUNCIONA NA BATALHA\n════════════════════════════════\nOrdem em cada ação:\n 1. A ação rola o dano (e o Aumento de dano entra na conta).\n 2. A Defesa do outro lado reduz o dano. Depois entram a Redução de dano, a Barreira, a Armadura e a Vida.\n 3. Reflexo e Ressurreição são resolvidos.\n 4. Os efeitos da ação são sorteados pela Chance e aplicados.\nNo FIM da rodada: cura/dano por rodada acontecem, e os contadores de rodadas diminuem.\n\nREGRAS IMPORTANTES\n• O efeito que você aplica só passa a valer no golpe SEGUINTE (ele entra depois do dano do golpe atual).\n• Dois efeitos do MESMO tipo não se somam: o novo só renova a duração (e troca o valor).\n• Todos os efeitos acabam no fim da batalha.\n• Valores com dado em modificadores (Aumento de dano, Barreira, etc.) são rolados UMA vez, na hora de aplicar. Em Cura/Dano por rodada, rolam a cada rodada.\n• Onde ver o que está ativo: seu personagem, no quadro \"Efeitos Ativos\"; a criatura, perto da Vida dela. As cartas de ação mostram etiquetas dos efeitos (passe o mouse para ver o detalhe).\n• Defesas só aplicam efeitos em você / em seu lado (não no alvo).\n\n════════════════════════════════\n5) 🧿 MINHAS CONDIÇÕES (PACOTES)\n════════════════════════════════\nQuer uma condição com nome próprio, como \"Maldição\" ou \"Fúria Berserk\", que faz VÁRIAS coisas de uma vez? Crie um pacote:\n 1. No quadro de Efeitos personalizados, clique em \"🧿 Minhas condições…\".\n 2. \"+ Nova condição\": escolha um ícone (um emoji) e um nome.\n 3. \"+ Efeito\" dentro dela e monte as partes (ex.: Dano por rodada 1 + Aumento de dano -1).\n 4. Feche a janela. A condição aparece na lista de tipos, no grupo \"Minhas condições\". Use como qualquer outro tipo (alvo, chance, rodadas).\nO valor do pacote fica nas partes; a Chance, o Alvo e as Rodadas vêm da linha onde você a usou. Se apagar o pacote, as ações que o usavam passam a ignorá-lo.\n\n════════════════════════════════\n6) RECEITAS PRONTAS\n════════════════════════════════\n• FÚRIA (habilidade): Em quem usa · Aumento de dano · valor 2 · Rodadas 3 · Chance 100. + Redução de dano · valor -1 (o preço da fúria: fica vulnerável).\n• FACA ENVENENADA (arma, Dano 1d4): No alvo · Veneno · valor 1 · Rodadas 3 · Chance 30.\n• ESCUDO DE ESPINHOS (defesa): Em quem usa · Barreira 5 · Rodadas 3 + Em quem usa · Reflexo de dano 50 · Rodadas 3.\n• BÊNÇÃO DO GRUPO (habilidade): Em todo o seu lado · Cura por rodada 1d4 · Rodadas 3.\n• RUGIDO (inimigo, tipo Efeito): Em todos os inimigos · Bônus de Iniciativa -2 · Rodadas 2.\n• FÊNIX (habilidade): Em quem usa · Ressurreição 3 · Rodadas 0.\n• ARMADILHA DE SONO (arma): No alvo · Sono · Rodadas 2 · Chance 15.\n\n════════════════════════════════\n7) DÚVIDAS FREQUENTES\n════════════════════════════════\n• \"O efeito não apareceu.\" → Confira a Chance, e se o Quem recebe é \"No alvo\": nesse caso o golpe precisa causar dano.\n• \"O dano não mudou no mesmo golpe.\" → Normal: o efeito vale a partir do golpe seguinte.\n• \"Quero que dure a batalha toda.\" → Rodadas = 0.\n• \"Quero tirar o efeito do meio da batalha.\" → Não dá; ele acaba por tempo ou no fim da batalha.\n• \"Posso usar efeito em ataque sem dano?\" → Sim. Marque a tag Efeito, deixe o Dano vazio e adicione os efeitos. Em ataque de inimigo, escolha o tipo \"Efeito\".\n• \"Qual o máximo?\" → 6 efeitos por ação, 30 condições próprias.\n\n════════════════════════════════\n8) ➕ GANHAR RECURSO (NOVO)\n════════════════════════════════\nUm efeito que NÃO dura rodadas: dá um recurso na hora. No quadro de Efeitos personalizados, escolha o tipo \"➕ Ganhar recurso\".\n• RECURSO — o que se ganha: Vida, Armadura, Iniciativa, Fúria, Autodestruição ou o nome exato de um recurso da raça (ex.: Baterias).\n• QUANTIDADE — número ou dado (2, 1d4).\n• QUEM RECEBE — normalmente \"Em quem usa\".\n• Vida: cura (sem passar do máximo). Armadura e Iniciativa: TEMPORÁRIAS, somem no fim da batalha.\n• Fúria: soma N ao Aumento de dano e N de vulnerabilidade (leva N a mais). Vale até o fim da batalha e acumula.\n• Autodestruição: só para criaturas (veja a seção 10).\n• Recurso da raça: enche/repõe N caixas dele.\n\n════════════════════════════════\n9) ⏱️ QUANDO: AO USAR x AO ELIMINAR UM INIMIGO (NOVO)\n════════════════════════════════\nToda linha de efeito tem o campo \"Quando\":\n• Ao usar (padrão): acontece quando a carta é usada.\n• Ao eliminar um inimigo: a carta fica \"de guarda\". Sempre que o personagem derrubar um inimigo com um golpe, o efeito acontece. Vale para QUALQUER carta equipada nos espaços de combate (não precisa ser a que deu o golpe). Com criaturas, vale para qualquer ataque dela quando derrubam um personagem.\n\n════════════════════════════════\n10) 💥 AUTODESTRUIÇÃO\n════════════════════════════════\nAUTODESTRUIÇÃO — na Wiki, ao editar a criatura, informe as Caixas e o Dano. Na batalha ela ganha essa barra; ao encher, a criatura se sacrifica e causa o dano ao personagem em campo. Enche com Ganhar recurso › Autodestruição (em quem usa) ou clicando.\n\n════════════════════════════════\n11) ⏱️ RELÓGIO DA BATALHA (NOVO)\n════════════════════════════════\nCampanhas › \"Minutos por rodada\" (0 a 10, padrão 1). Cada rodada concluída avança o relógio. 0 = a batalha não mexe no relógio.\n\n════════════════════════════════\n12) RECEITAS COM RECURSOS (NOVO)\n════════════════════════════════\n• GANHA +2 DE ARMADURA AO ELIMINAR: Ganhar recurso · Armadura · 2 · Em quem usa · Quando = Ao eliminar um inimigo. Ponha em qualquer carta equipada.\n• VIDA POR ARMADURA (perde 3 de Vida, ganha 4 de Armadura): na carta, aba de Custo: custo Vida 3. Efeito: Ganhar recurso · Armadura · 4 · Em quem usa. A volta (Armadura por Vida): custo Armadura 3 + Ganhar recurso · Vida · 4.\n• SACRIFÍCIO (perde 2 de Vida para causar 1d8): custo Vida 2 + Dano 1d8 na carta. Para ganhar algo em vez de dano: custo + Ganhar recurso · Iniciativa (ou Armadura etc.). O mesmo vale com custo de um recurso da raça.\n• EXPLOSIVO: criatura com Autodestruição 3 caixas, dano 3d6; um ataque dela com Ganhar recurso · Autodestruição · 1 · Em quem usa.\n\n════════════════════════════════\n14) EFEITOS NO INÍCIO / FIM DA RODADA\n════════════════════════════════\n• Em Efeitos Personalizados, campo 'Quando': 'No início da rodada' ou 'No fim da rodada'. O efeito dispara sozinho toda rodada enquanto a carta estiver equipada (ou a criatura em campo).\n• Exemplos: regenerar 1 de Vida no fim da rodada (Ganhar recurso · Vida · 1 · Em quem usa); ganhar 1 de Fúria no início da rodada.\n";
  // 1.84: o Crítico foi removido do jogo; tira a barra das fichas antigas
  function removerCritico(c) {
    for (const f of c.grupo || []) if (Array.isArray(f.blocos)) f.blocos = f.blocos.filter((b) => b.auto !== 'critico');
    return c;
  }
  const GUIA_CRIATURAS = "📘 GUIA — HABILIDADES DE CRIATURAS (leia quando quiser consultar)\n\nOnde configurar: Wikis › Perigos › editar a criatura. As passivas ficam na aba Comportamento; as ações na aba Ações; os efeitos novos entram em \"Efeitos\" de qualquer ação.\n\n════════════════════════════════\nA) PASSIVAS (aba Comportamento › Habilidades)\n════════════════════════════════\n💚 REGENERAÇÃO — a criatura recupera N de Vida no fim de cada rodada (até o máximo). Bom para bichos que precisam ser derrubados rápido.\n\n😡 ENFURECER — quando a Vida cai até X% do total, a criatura se enfurece UMA vez por batalha: ganha +dano em todos os golpes e, se quiser, +Iniciativa. O aviso aparece no histórico e o efeito \"Enfurecida\" fica na lista de efeitos ativos.\n\n☠️ ÚLTIMA CARTADA — acontece quando a criatura cai (inclusive por autodestruição). Escolha uma:\n • Dano: causa dano (ex.: 2d4) no personagem em campo (barreiras ajudam).\n • Condição: aplica uma condição (veneno, agarrar, marcar…) no personagem em campo, respeitando Imunidade.\n • Reforços: chama outra criatura da Wiki para o lugar dela.\nSó dispara uma vez por criatura.\n\n🏃 FUGA e 💥 AUTODESTRUIÇÃO — já existiam: continuam na mesma aba.\n\n════════════════════════════════\nB) NOVOS TIPOS DE AÇÃO (aba Ações)\n════════════════════════════════\n📣 INVOCAR — tipo de ação novo (\"Invocar aliado\"). Quando sorteada, em vez de atacar a criatura chama a criatura escolhida da Wiki. Limite de 6 inimigos vivos. Reforços invocados NÃO dão butim nem loot (evita farmar).\n\n⏳ PREPARAR GOLPE — em qualquer ataque, marque \"Precisa de uma rodada de preparo\". Na 1ª vez que é sorteado a criatura só se prepara (aparece no histórico: dá tempo de se defender ou trocar de personagem). Na vez seguinte solta o golpe com o dano extra que você definir (padrão 1d6).\n\n════════════════════════════════\nC) EFEITOS NOVOS (escolha em \"Efeitos\" da ação)\n════════════════════════════════\n☣️ VENENO CUMULATIVO — como Veneno, mas cada novo golpe que acerta SOMA mais dano por rodada (máx. 10 por rodada). Antídoto cura.\n\n✊ AGARRADO — o alvo não pode trocar de personagem (se for o jogador) nem recuar (se for criatura). A cada rodada tem X% de chance de se soltar (o valor do efeito). Rodadas 0 = só sai por sorte ou Antídoto.\n\n🎯 MARCADO — o alvo vira presa: TODO golpe que ele sofrer causa +N de dano (depois da Armadura/defesa). Dura as rodadas configuradas.\n\n🔋 DRENAR RECURSO — tira N pontos de um recurso do alvo (bateria, munição… o nome tem que ser igual ao do bloco) e dá a mesma quantidade a quem usou, se tiver o recurso. Não serve para Vida/Armadura/Iniciativa (para esses há Sangria vampírica, Drenar armadura e Drenar iniciativa).\n\n════════════════════════════════\nD) JÁ EXISTIAM (para consulta)\n════════════════════════════════\n🩸 Sangramento, 🧪 Veneno, 🔥 Queimadura — dano por rodada.\n💫 Atordoamento / ⚡ Paralisia / 😴 Sono — perdem a vez.\n🧪 Corroer armadura — quebra a Armadura (armadura quebrável).\n🪙 Roubar ouro / 🎒 Roubar item — ladrões.\n↩️ Contra-ataque, 🪤 Armadilha, 🌀 Confusão, 👻 Esquiva, 🛡️ Barreira…\n\nDICAS DE COMBINAÇÃO\n• Serpente: ataque com Veneno cumulativo + Bote (Preparar golpe).\n• Aranha: Agarrado + Marcado, depois ataques fortes.\n• Chefe: Enfurecer a 50% + Regeneração + Última cartada com reforços.\n• Ladrão: Drenar recurso + Fuga.\n";
  // ---------- eventos (1.8) ----------
  const TCMD = ['se', 'descoberta', 'texto', 'escolha', 'tabela', 'ouro', 'item', 'relacao', 'criatura', 'missao', 'saciar', 'medidor', 'mantimento', 'dano', 'tempo', 'flag', 'marcarHex', 'tirarMarca', 'marcar', 'diario', 'chamar', 'tabelaRef', 'curar', 'condicao', 'tirarItem', 'revelar', 'terreno', 'clima', 'moral', 'mal', 'reputacao', 'perseguicao', 'transporte', 'material'];
  const TGAT = ['manual', 'viagem', 'chegar', 'terreno', 'hora', 'explorar', 'acampar', 'interagir', 'npc', 'missao_aceita', 'missao_concluida', 'medidor', 'sem_mantimento', 'batalha_fim'];
  function normCmds(arr, prof) {
    if (!Array.isArray(arr) || prof > 4) return [];
    return arr.filter((c) => c && TCMD.includes(c.t)).slice(0, 60).map((c) => {
      const o = { t: c.t };
      for (const k of ['v', 'k', 'ref', 'tipo', 'op', 'icone', 'texto', 'pergunta', 'dado', 'comida', 'agua', 'qtd', 'alvo', 'acao']) if (c[k] !== undefined && c[k] !== null) o[k] = typeof c[k] === 'number' ? c[k] : String(c[k]).slice(0, 2000);
      if (c.t === 'se') {
        const q = c.cond && typeof c.cond === 'object' ? c.cond : {};
        o.cond = { t: String(q.t || 'terreno').slice(0, 20), v: typeof q.v === 'number' ? q.v : String(q.v == null ? '' : q.v).slice(0, 80), k: String(q.k || '').slice(0, 60), op: String(q.op || '').slice(0, 2), nao: !!q.nao };
        o.entao = normCmds(c.entao, prof + 1);
        o.senao = normCmds(c.senao, prof + 1);
      }
      if (c.t === 'escolha') o.opcoes = (Array.isArray(c.opcoes) ? c.opcoes : []).slice(0, 8).map((x) => ({ t: String((x && x.t) || '').slice(0, 100), cmds: normCmds(x && x.cmds, prof + 1) }));
      if (c.t === 'tabela') o.linhas = (Array.isArray(c.linhas) ? c.linhas : []).slice(0, 40).map((l) => ({ de: Number(l && l.de) || 0, ate: Number(l && l.ate) || 0, rot: String((l && l.rot) || '').slice(0, 200), cmds: normCmds(l && l.cmds, prof + 1) }));
      return o;
    });
  }
  const repDeRel = (r) => [-8, -4, 0, 4, 8][r + 2];
  function normalizarOraculo(x) {
    x = x && typeof x === 'object' ? x : {};
    const caos = Math.round(Number(x.caos));
    return {
      caos: caos >= 1 && caos <= 9 ? caos : 5,
      auto: x.auto !== false,
      hist: (Array.isArray(x.hist) ? x.hist : []).filter((e) => e && typeof e === 'object').slice(0, 150).map((e) => ({ id: String(e.id || uid()), tipo: String(e.tipo || 'pergunta').slice(0, 20), texto: String(e.texto || '').slice(0, 500), dia: Math.max(1, parseInt(e.dia, 10) || 1) })),
      fios: (Array.isArray(x.fios) ? x.fios : []).filter((t) => t && t.texto).slice(0, 40).map((t) => ({ id: String(t.id || uid()), texto: String(t.texto).slice(0, 80), feito: !!t.feito })),
      pers: (Array.isArray(x.pers) ? x.pers : []).filter((t) => t && t.nome).slice(0, 40).map((t) => ({ id: String(t.id || uid()), nome: String(t.nome).slice(0, 80), fora: !!t.fora })),
      tabelas: (Array.isArray(x.tabelas) ? x.tabelas : []).filter((t) => t && typeof t === 'object').slice(0, 30).map((t) => ({ id: String(t.id || uid()), nome: String(t.nome || 'Tabela').slice(0, 60), dado: String(t.dado || '1d20').slice(0, 12), texto: String(t.texto || '').slice(0, 6000) })),
    };
  }
  function normalizarMoral(x) {
    x = x && typeof x === 'object' ? x : {};
    const g = Math.round(Number(x.geral));
    const lacos = {};
    if (x.lacos && typeof x.lacos === 'object') for (const [k, v] of Object.entries(x.lacos).slice(0, 200)) { const n = Math.round(Number(v)); if (/^[^|]+\|[^|]+$/.test(k) && n >= 0 && n <= 10) lacos[k] = n; }
    return { geral: g >= 0 && g <= 10 ? g : 5, lacos, log: (Array.isArray(x.log) ? x.log : []).filter((e) => e && typeof e === 'object').slice(0, 60).map((e) => ({ id: String(e.id || uid()), dia: Math.max(1, parseInt(e.dia, 10) || 1), texto: String(e.texto || '').slice(0, 300) })) };
  }
  function normalizarFogo(x) {
    x = x && typeof x === 'object' ? x : {};
    const feito = {};
    if (x.feito && typeof x.feito === 'object') for (const [k, v] of Object.entries(x.feito).slice(0, 50)) if (v && typeof v === 'object') feito[k] = { ativ: String(v.ativ || '').slice(0, 20), res: String(v.res || '').slice(0, 300), d: Number(v.d) || 0 };
    return { dia: Math.max(0, parseInt(x.dia, 10) || 0), feito, noite: !!x.noite };
  }
  function normalizarEv(x) {
    x = x && typeof x === 'object' ? x : {};
    const lista = (Array.isArray(x.lista) ? x.lista : []).filter((e) => e && typeof e === 'object').slice(0, 500).map((e) => {
      const g = e.gatilho || {};
      const r = e.recarga || {};
      return {
        id: String(e.id || uid()),
        nome: String(e.nome || 'Evento sem nome').slice(0, 120),
        nota: String(e.nota || '').slice(0, 4000),
        pasta: String(e.pasta || '').slice(0, 60),
        ativo: e.ativo !== false,
        gatilho: { tipo: TGAT.includes(g.tipo) ? g.tipo : 'manual', terreno: String(g.terreno || '').slice(0, 40), ref: String(g.ref || '').slice(0, 80), k: String(g.k || '').slice(0, 60), hora: String(g.hora || '').slice(0, 5), modo: String(g.modo || '').slice(0, 12) },
        chance: Math.max(1, Math.min(100, Number(e.chance) || 100)),
        prioridade: Math.max(0, Math.min(9, Math.round(Number(e.prioridade) || 0))),
        peso: Math.max(1, Math.min(100, Math.round(Number(e.peso) || 1))),
        condModo: e.condModo === 'qualquer' ? 'qualquer' : 'todas',
        condicoes: (Array.isArray(e.condicoes) ? e.condicoes : []).filter((c) => c && typeof c === 'object').slice(0, 12).map((c) => ({ t: String(c.t || '').slice(0, 20), v: typeof c.v === 'number' ? c.v : String(c.v == null ? '' : c.v).slice(0, 80), k: String(c.k || '').slice(0, 60), op: String(c.op || '').slice(0, 2), nao: !!c.nao })),
        recarga: { tipo: ['nunca', 'sempre', 'dias'].includes(r.tipo) ? r.tipo : 'nunca', dias: Math.max(1, Math.min(3650, Number(r.dias) || 30)), escopo: r.escopo === 'hex' ? 'hex' : 'global' },
        semEfeito: String(e.semEfeito || '').slice(0, 300),
        etiquetas: (Array.isArray(e.etiquetas) ? e.etiquetas : []).map((t) => String(t).trim().slice(0, 24)).filter(Boolean).slice(0, 8),
        comandos: normCmds(e.comandos, 0),
      };
    });
    const flags = {};
    for (const [k, v] of Object.entries(x.flags && typeof x.flags === 'object' ? x.flags : {}).slice(0, 200)) flags[String(k).slice(0, 60)] = typeof v === 'number' ? v : String(v).slice(0, 80);
    const estado = {};
    for (const [k, v] of Object.entries(x.estado && typeof x.estado === 'object' ? x.estado : {}).slice(0, 600)) {
      const hex = {};
      for (const [hk, hv] of Object.entries((v && v.hex) || {}).slice(0, 2000)) hex[String(hk).slice(0, 40)] = { n: Number(hv && hv.n) || 0, ult: hv && hv.ult != null ? Number(hv.ult) : null };
      estado[String(k)] = { n: Number(v && v.n) || 0, ult: v && v.ult != null ? Number(v.ult) : null, hex };
    }
    // tabelas nomeadas (1.13): rolagens reutilizáveis, chamadas por vários eventos
    const tabelas = (Array.isArray(x.tabelas) ? x.tabelas : []).filter((t) => t && typeof t === 'object').slice(0, 100).map((t) => {
      const n = normCmds([{ t: 'tabela', dado: t.dado || '1d20', linhas: t.linhas }], 0)[0] || { dado: '1d20', linhas: [] };
      return { id: String(t.id || uid()), nome: String(t.nome || 'Tabela sem nome').slice(0, 80), dado: n.dado || '1d20', linhas: n.linhas || [] };
    });
    // histórico dos últimos eventos que aconteceram
    const hist = (Array.isArray(x.hist) ? x.hist : []).filter((q) => q && typeof q === 'object').slice(0, 100).map((q) => ({
      id: String(q.id || uid()), ev: String(q.ev || ''), nome: String(q.nome || '').slice(0, 120), dia: Number(q.dia) || 1, min: Number(q.min) || 0, chave: String(q.chave || '').slice(0, 20),
      linhas: (Array.isArray(q.linhas) ? q.linhas : []).slice(0, 14).map((t) => String(t).slice(0, 200)), esc: (Array.isArray(q.esc) ? q.esc : []).slice(0, 8).map((t) => String(t).slice(0, 100)),
    }));
    return { lista, flags, estado, tabelas, hist };
  }
  // eventos antigos da Wiki → novo formato (uma vez)
  function migrarEventosWiki(c) {
    c.ev = c.ev || { lista: [], flags: {}, estado: {}, tabelas: [], hist: [] };
    const sec = ((c.wiki && c.wiki.secoes) || []).filter((s) => s.tipo === 'eventos');
    for (const s of sec)
      for (const k of s.categorias || [])
        for (const e of k.entradas || []) {
          if (c.ev.lista.some((x) => x.id === e.id)) continue;
          const g = e.gatilho || { tipo: 'manual' };
          const r = e.resultado || {};
          const cmds = [];
          if (e.descricao) cmds.push({ t: 'texto', v: e.descricao });
          if (r.ouro) cmds.push({ t: 'ouro', v: r.ouro });
          if (r.itemRef) cmds.push({ t: 'item', ref: r.itemRef });
          if (r.relPers && r.relNova) cmds.push({ t: 'relacao', ref: r.relPers, v: r.relNova });
          if (r.criaturaRef) cmds.push({ t: 'criatura', ref: r.criaturaRef, qtd: r.criaturaQtd || 1 });
          if (r.missaoRef) cmds.push({ t: 'missao', ref: r.missaoRef });
          const rep = e.repetivel != null ? !!e.repetivel : g.tipo === 'terreno';
          c.ev.lista.push({ id: e.id, nome: e.nome, nota: '(migrado da Wiki)', ativo: true, gatilho: { tipo: g.tipo, terreno: g.terreno || '', ref: g.ref || '', hora: g.hora || '' }, chance: Number(g.chance) || 100, condicoes: [], recarga: { tipo: rep ? 'sempre' : 'nunca', dias: 30, escopo: 'global' }, comandos: cmds });
          if (c.eventosFeitos && c.eventosFeitos[e.id]) c.ev.estado[e.id] = { n: 1, ult: 0, hex: {} };
        }
  }

  const GUIA_BANCO = "📘 GUIA — DINHEIRO, BANCO E RISCOS (regras combinadas)\n\n" +
"Este guia guarda as regras que combinamos. Marcado (JÁ NO JOGO) ou (PLANEJADO).\n\n" +
"═══ 1. BOLSO × BANCO ═══\n" +
"• Bolso = o ouro da ficha de cada personagem. É o ÚNICO que pode ser perdido ou roubado.\n" +
"• Banco = o saldo da conta de cada personagem. Nenhum evento toca nele.\n" +
"• Todo evento que tira ouro usa uma função só (RPG.banco.perder) e tira só do bolso.\n" +
"• Toda rolagem mostra o dado e a dificuldade. Nada de chance escondida.\n\n" +
"═══ 2. O BANCO (JÁ NO JOGO) ═══\n" +
"• Wiki › Locais › local de Comércio › aba \"Geral\" › marque \"Este local é um banco\".\n" +
"• Só cidades grandes têm banco: ponha a agência dentro da cidade. A conta vale em todas as agências.\n" +
"• Depositar, sacar, juros (padrão 2% por semana), empréstimo (padrão 300, prazo 21 dias, dívida +5% por semana; vencida, o banco se paga com o saldo), transferir entre o grupo, cofre de itens, extrato.\n\n" +
"═══ 3. PERDER OURO AO CAIR EM BATALHA (JÁ NO JOGO) ═══\n" +
"• Na criatura (Wiki › Perigos › editar › aba Comportamento), um quadrinho \"Saqueia quem cai\" (bandido, soldado, ladrão, ou criatura obcecada por ouro). Desligado por padrão: sapo mutante não rouba.\n" +
"• Campo \"% do bolso que leva\": padrão 30%.\n" +
"• Personagem que cai com um saqueador vivo perde essa parte do PRÓPRIO bolso. O ouro vai para o saqueador.\n" +
"• Se o grupo derrotar o saqueador, o ouro volta no butim. Se o grupo todo cair ou fugir, o ouro se perde e o Diário anota quem levou (pista de missão).\n\n" +
"═══ 4. SEGURANÇA DA CIDADE (JÁ NO JOGO) ═══\n" +
"• Wiki › local Externo (cidade ou bairro) › campo \"Segurança\" de 1 a 5 (padrão 3; o bairro herda o da cidade). Vale para o batedor de carteira e para o assalto ao banco.\n\n" +
"═══ 5. BATEDOR DE CARTEIRA (JÁ NO JOGO) ═══\n" +
"• Uma checagem por personagem, por dia e por cidade, ao entrar num local movimentado (mercado, taverna, praça). Só se o bolso tiver 30 ou mais.\n" +
"• Chance por visita (dobra se o bolso passar de 500): segurança 1 = 15%, 2 = 10%, 3 = 6%, 4 = 3%, 5 = 1%.\n" +
"• Com mais de 100 no bolso aparece o aviso \"Alguém te observa\".\n" +
"• Você rola 2d6 + bônus contra 8. Notou: gritar por guardas, perseguir ou deixar. Não notou: perde 10% do bolso (mínimo 5, máximo 150).\n" +
"• O batedor de carteira tem 50% de chance de levar também o maior cheque ao portador de quem foi roubado.\n\n" +
"═══ 6. ASSALTO AO BANCO, EVENTO RARO (JÁ NO JOGO) ═══\n" +
"• Chance por dia na cidade: segurança 1 = 6%, 2 = 3%, 3 = 1,5%, 4 = 0,5%, 5 = 0%.\n" +
"• Os assaltantes são uma criatura ou grupo escolhido na Wiki, no banco.\n" +
"• Escolhas: ENFRENTAR (Batalha; vencendo, o banco paga recompensa e o banqueiro vira amigo), FICAR QUIETO (banco fecha 2 dias), ADERIR (ganha parte do saque, fica Procurado 7 dias: guardas hostis, banco bloqueado, reputação cai).\n" +
"• O dinheiro dos clientes NÃO é roubado (o banco tem seguro).\n" +
"• Planejar um assalto próprio (reconhecer, arrombar o cofre, fugir) fica para depois, se quisermos.\n\n" +
"═══ 7. CHEQUE E CARTA DE CRÉDITO (JÁ NO JOGO) ═══\n" +
"• No banco, botão \"Cheques e cartas de crédito\". São itens no inventário (com o campo Código). O valor sai da conta na emissão (não existe cheque sem fundos).\n" +
"• Cheque ao portador: quem tiver o papel desconta. Taxa 2%. Pode ser dado, usado como pagamento e roubado.\n" +
"• Carta de crédito: só o dono desconta, só na agência de destino escolhida. Taxa 1%. Perdeu? Segunda via (5%, 7 dias) e a antiga é anulada.\n" +
"• Validade 30 dias; depois o banco desconta com 10% de taxa.\n" +
"• Missões e NPCs podem pagar em cheque. Lojas de cidade com banco aceitam (dá para desligar por loja).\n\n" +
"═══ 8. ORDEM DE CONSTRUÇÃO ═══\n" +
"FEITOS: saque em batalha (1.132), segurança + batedor de carteira (1.134) e cheque + carta de crédito (1.135). e assalto ao banco (1.136). Na Wiki, no banco, escolha a criatura \"Assaltantes\" (sem ela nunca há assalto). Depois: Poções, Bombas, Coliseu.\n";
  function semearGuias(c) {
    removerCritico(c);
    c.guias = c.guias && typeof c.guias === 'object' ? c.guias : {};
    if (!c.guias.migEv) { migrarEventosWiki(c); c.guias.migEv = 1; }
    c.ev = c.ev || { lista: [], flags: {}, estado: {}, tabelas: [], hist: [] };
    c.guias = c.guias && typeof c.guias === 'object' ? c.guias : {};
    c.anotacoes = Array.isArray(c.anotacoes) ? c.anotacoes : [];
    if (!c.guias.efeitos) {
      c.guias.efeitos = 5;
      c.anotacoes.push({ id: uid(), titulo: '📘 Guia: Efeitos Personalizados', texto: GUIA_EFEITOS, atualizada: Date.now() });
    } else if (c.guias.efeitos === true || c.guias.efeitos < 5) {
      // o guia da versão 1 usava os nomes antigos dos efeitos: atualiza o texto
      const n = c.anotacoes.find((a) => a.titulo === '📘 Guia: Efeitos Personalizados');
      if (n) (n.texto = GUIA_EFEITOS), (n.atualizada = Date.now());
      c.guias.efeitos = 5;
    }
    if (!c.guias.banco) {
      c.guias.banco = 7;
      c.anotacoes.push({ id: uid(), titulo: '📘 Guia: Dinheiro, Banco e Riscos', texto: GUIA_BANCO, atualizada: Date.now() });
    } else if (c.guias.banco < 7) {
      const n = c.anotacoes.find((a) => a.titulo === '📘 Guia: Dinheiro, Banco e Riscos');
      if (n) (n.texto = GUIA_BANCO), (n.atualizada = Date.now());
      c.guias.banco = 7;
    }
    if (!c.guias.criaturas) {
      c.guias.criaturas = 1;
      c.anotacoes.push({ id: uid(), titulo: '📘 Guia: Habilidades de Criaturas', texto: GUIA_CRIATURAS, atualizada: Date.now() });
    }
    const gv = RPG.GUIA_VIAGENS;
    if (gv && (c.guias.viagens || 0) < gv.versao) {
      const n = c.anotacoes.find((a) => a.titulo === gv.titulo);
      if (n) (n.texto = gv.texto), (n.atualizada = Date.now());
      else c.anotacoes.push({ id: uid(), titulo: gv.titulo, texto: gv.texto, atualizada: Date.now() });
      c.guias.viagens = gv.versao;
    }
    return c;
  }
  // 1.108 — Agenda: personagens que o grupo já conheceu (afeto do grupo, o que já descobriu, histórico)
  function normalizarAgenda(a) {
    const o = {};
    if (!a || typeof a !== 'object') return o;
    for (const [id, r] of Object.entries(a)) {
      if (!r || typeof r !== 'object') continue;
      o[id] = {
        pts: Math.max(0, Math.round(Number(r.pts) || 0)),
        desde: { dia: Math.max(1, parseInt((r.desde || {}).dia, 10) || 1), onde: String((r.desde || {}).onde || '').slice(0, 80) },
        fatos: r.fatos && typeof r.fatos === 'object' ? Object.keys(r.fatos).reduce((x, k) => (r.fatos[k] ? { ...x, [k]: 1 } : x), {}) : {},
        itens: r.itens && typeof r.itens === 'object' ? Object.keys(r.itens).reduce((x, k) => (['ama', 'gosta', 'naogosta', 'odeia', 'neutro'].includes(r.itens[k]) ? { ...x, [k]: r.itens[k] } : x), {}) : {},
        hist: (Array.isArray(r.hist) ? r.hist : []).slice(0, 60).map((l) => ({ dia: Math.max(1, parseInt(l.dia, 10) || 1), txt: String(l.txt || '').slice(0, 200) })),
        nota: String(r.nota || '').slice(0, 4000),
        ...(r.presente && r.presente.dia ? { presente: { dia: parseInt(r.presente.dia, 10) || 1 } } : {}),
      };
    }
    return o;
  }
  const normalizarAnotacoes = (l) =>
    (Array.isArray(l) ? l : []).map((a) => ({
      id: a.id || uid(),
      titulo: String(a.titulo || ''),
      texto: String(a.texto || ''),
      criada: Number(a.criada) || Date.now(),
      atualizada: Number(a.atualizada) || Number(a.criada) || Date.now(),
    }));

  function novaCampanha(tema) {
    const v = fichaValzack();
    return semearGuias({ versao: VERSAO, nome: 'Minha campanha', ativo: v.id, grupo: [v], wiki: (() => { const w0 = wikiPadrao(); migrarWiki28(w0); migrarWiki29(w0); migrarWiki30(w0); migrarWiki31(w0); migrarWiki32(w0); migrarWiki33(w0); return w0; })(), anotacoes: [], condicoes: [], guias: {}, batalha: normalizarBatalha(), mapa: normalizarMapa(), relogio: RPG.relogio.normalizar(), agenda: {}, missoes: [], diario: [], dados: [], eventosFeitos: {}, config: normalizarConfig({ tema })  });
  }
  const novaCampanhaTema = (tema) => aplicarTema(novaCampanha(tema));

  // temas: cada campanha tem o seu (moeda, raças/origem, vocabulário e terrenos)
  const TERRENOS_TEMA = {
    fantasia: [['planicie', 'Planície', 1], ['floresta', 'Floresta', 2], ['rio', 'Rio', 2], ['montanha', 'Montanha', 3], ['deserto', 'Deserto', 2], ['pantano', 'Pântano', 3]],
    cyberpunk: [['planicie', 'Terra devastada', 1], ['ruinas', 'Ruínas urbanas', 2], ['floresta', 'Mata mutante', 2], ['rio', 'Canal tóxico', 2], ['radioativa', 'Zona radioativa', 3], ['esgoto', 'Esgotos', 3], ['montanha', 'Escombros', 3]],
  };
  // terrenos de cidade (ruas, praças…): entram em qualquer campanha, também nas antigas
  const TERRENOS_CIDADE = [['rua', 'Rua', 0.5], ['praca', 'Praça', 0.5], ['beco', 'Beco', 1], ['portao', 'Portão', 1], ['muralha', 'Muralha', 3], ['ponte', 'Ponte', 0.5], ['cais', 'Cais', 1], ['jardim', 'Jardim', 1], ['casa', 'Casa', 0.5]];
  // paisagens e lugares ilustrados (1.4): entram em qualquer campanha, também nas antigas
  const TERRENOS_NOVOS = [['lago', 'Lago', 3], ['colina', 'Colina', 2], ['praia', 'Praia', 1], ['neve', 'Neve', 2.5], ['vulcao', 'Vulcão', 4], ['vila', 'Vila', 0.5], ['cidade', 'Cidade', 0.5], ['castelo', 'Castelo', 1], ['fazenda', 'Fazenda', 1], ['templo', 'Templo', 1], ['cemiterio', 'Cemitério', 1], ['abandonada', 'Construção abandonada', 1.5], ['caverna', 'Caverna', 2], ['mina', 'Mina', 2], ['acampamento', 'Acampamento', 1], ['torre', 'Torre', 1.5]];
  const VOCAB_TEMA = {
    fantasia: { lugar: ['Vila', 'Vilas'], bairro: ['Bairro', 'Bairros'], ponto: ['Ponto de interesse', 'Pontos de interesse'] },
    cyberpunk: { lugar: ['Distrito', 'Distritos'], bairro: ['Setor', 'Setores'], ponto: ['Ponto de interesse', 'Pontos de interesse'] },
  };
  const TEMAS = {
    fantasia: { nome: 'Fantasia medieval', moeda: { nome: 'Ouro', simbolo: '🪙' }, origem: { ativo: true, nome: 'Raça', plural: 'Raças' } },
    cyberpunk: { nome: 'Cyberpunk pós-apocalíptico', moeda: { nome: 'Cripto', simbolo: '₿' }, origem: { ativo: false, nome: 'Origem', plural: 'Origens' } },
    livre: { nome: 'Personalizado', moeda: { nome: 'Ouro', simbolo: '🪙' }, origem: { ativo: true, nome: 'Raça', plural: 'Raças' } },
  };
  const txt = (v, pad, n) => String(v == null ? '' : v).trim().slice(0, n || 24) || pad;
  function normalizarConfig(cf) {
    cf = cf && typeof cf === 'object' ? cf : {};
    const tema = TEMAS[cf.tema] ? cf.tema : 'fantasia';
    const T = TEMAS[tema];
    const m = cf.moeda && typeof cf.moeda === 'object' ? cf.moeda : T.moeda;
    const o = cf.origem && typeof cf.origem === 'object' ? cf.origem : T.origem;
    // vocabulário
    const vb = cf.vocab && typeof cf.vocab === 'object' ? cf.vocab : {};
    const baseV = VOCAB_TEMA[tema] || VOCAB_TEMA.fantasia;
    const vocab = {};
    for (const k of ['lugar', 'bairro', 'ponto']) {
      const x = vb[k] && typeof vb[k] === 'object' ? vb[k] : {};
      vocab[k] = { s: txt(x.s, baseV[k][0]), p: txt(x.p, baseV[k][1]) };
    }
    // terrenos: o conjunto do tema, ou o que a campanha já tinha (nome e horas editáveis)
    const baseT = TERRENOS_TEMA[tema] || TERRENOS_TEMA.fantasia;
    const salvos = cf.terrenos && typeof cf.terrenos === 'object' ? cf.terrenos : null;
    const terrenos = {};
    const ids = salvos && Object.keys(salvos).length ? Object.keys(salvos).filter((id) => /^[a-z_]{2,20}$/.test(id)) : baseT.map((x) => x[0]);
    for (const id of ids) {
      const d = baseT.find((x) => x[0] === id) || [id, id, 1];
      const x = salvos && salvos[id] && typeof salvos[id] === 'object' ? salvos[id] : {};
      terrenos[id] = { nome: txt(x.nome, d[1], 24), horas: Math.max(0, Math.min(24, Number.isFinite(Number(x.horas)) && x.horas !== '' && x.horas != null ? Math.round(Number(x.horas) * 2) / 2 : d[2])) };
    }
    for (const [id, nome, horas] of TERRENOS_CIDADE) if (!terrenos[id]) terrenos[id] = { nome, horas };
    for (const [id, nome, horas] of TERRENOS_NOVOS) if (!terrenos[id]) terrenos[id] = { nome, horas };
    if (!terrenos.planicie) terrenos.planicie = { nome: baseT[0][1], horas: baseT[0][2] };
    return {
      tema,
      moeda: { nome: txt(m.nome, 'Ouro', 20), simbolo: txt(m.simbolo, '🪙', 4) },
      origem: { ativo: o.ativo !== false && o.ativo !== 0, nome: txt(o.nome, T.origem.nome), plural: txt(o.plural, T.origem.plural) },
      vocab,
      terrenos,
      coresTags: Object.entries(cf.coresTags && typeof cf.coresTags === 'object' ? cf.coresTags : {}).filter(([k, v]) => /^[a-z0-9]{1,30}$/.test(k) && /^#[0-9a-f]{6}$/i.test(v)).slice(0, 60).reduce((o, [k, v]) => ({ ...o, [k]: v }), {}),
      minRodada: cf.minRodada == null || cf.minRodada === '' || !Number.isFinite(Number(cf.minRodada)) ? 1 : Math.max(0, Math.min(10, Math.round(Number(cf.minRodada)))),
    };
  }
  // deixa a Wiki coerente com a configuração (nome da seção de raças/origens)
  function sincronizarConfig(c) {
    const cf = c.config;
    for (const x of c.wiki.secoes) if (x.tipo === 'racas') x.nome = cf.origem.plural;
    return c;
  }
  // campanha nova de um tema: nomes padrão já no vocabulário do tema
  function aplicarTema(c) {
    const cf = c.config;
    sincronizarConfig(c);
    const v = c.wiki.secoes.find((x) => x.id === 'viagens');
    if (v) {
      const l = v.categorias.find((k) => k.id === 'vilas');
      const b = v.categorias.find((k) => k.id === 'bairros');
      if (l) l.nome = cf.vocab.lugar.p;
      if (b) b.nome = cf.vocab.bairro.p;
    }
    return c;
  }

  function normalizarCampanha(c) {
    if (!c || typeof c !== 'object' || !Array.isArray(c.grupo)) return novaCampanha();
    const v = c.versao || 1;
    let fichas = c.grupo.slice(0, MAX_GRUPO);
    if (v < 2) fichas = fichas.map(migrarFicha1);
    if (v < 3) fichas = fichas.map(migrarFicha2);
    if (v < 4) fichas = fichas.map(migrarFicha3);
    if (v < 5) fichas = fichas.map(migrarFicha4);
    if (v < 7) fichas = fichas.map(migrarFicha6);
    if (v < 8) fichas = fichas.map(migrarFicha7);
    if (v < 9) fichas = fichas.map(migrarFicha8);
    if (v < 12) fichas = fichas.map(migrarFicha11);
    if (v < 13) fichas = fichas.map(migrarFicha12);
    const grupo = fichas.map((f) => normalizarFicha(f, true));
    const ativo = grupo.some((f) => f.id === c.ativo) ? c.ativo : grupo[0] ? grupo[0].id : null;
    const wiki = normalizarWiki(c.wiki);
    if (v < 3) migrarWiki2(wiki);
    if (v < 6) migrarWiki5(wiki);
    if (v < 7) migrarWiki6(wiki);
    if (v < 8) migrarWiki7(wiki);
    if (v < 9) migrarWiki8(wiki);
    if (v < 10) migrarWiki9(wiki);
    if (v < 11) migrarWiki10(wiki);
    if (v < 12) migrarWiki11(wiki);
    if (v < 14) migrarWiki12(wiki);
    if (v < 23) migrarWiki23(wiki);
    if (v < 24) migrarWiki24(wiki);
    if (v < 25) migrarWiki25(wiki);
    if (v < 26) migrarWiki26(wiki);
    if (v < 27) migrarWiki27(wiki);
    if (v < 28) migrarWiki28(wiki);
    if (v < 29) { migrarWiki29(wiki); for (const f of grupo) migrarFicha29(f); }
    if (v < 30) migrarWiki30(wiki);
    if (v < 31) migrarWiki31(wiki);
    if (v < 32) migrarWiki32(wiki);
    if (v < 33) migrarWiki33(wiki);
    if (!wiki.mecOk) {
      aplicarMapaMecanicas(grupo, migrarMecanicas(wiki));
      wiki.mecOk = true;
    }
    if (!wiki.sangOk) {
      migrarSangro(wiki, grupo);
      wiki.sangOk = true;
    }
    const res = { versao: VERSAO, nome: String(c.nome || 'Minha campanha'), ativo, grupo, wiki, ev: normalizarEv(c.ev), oraculo: normalizarOraculo(c.oraculo), transporte: RPG.transporte ? RPG.transporte.normalizar(c.transporte) : { lista: [] }, perseguicao: RPG.perseguicao ? RPG.perseguicao.normalizar(c.perseguicao) : null, oficios: RPG.oficios ? RPG.oficios.normalizar(c.oficios) : { iniciou: false, mat: [], receitas: [] }, cozinha: RPG.cozinha ? RPG.cozinha.normalizar(c.cozinha) : { ingr: [] }, alquimia: RPG.alquimia ? RPG.alquimia.normalizar(c.alquimia) : { ingr: [] }, estudo: RPG.estudo ? RPG.estudo.normalizar(c.estudo) : { pontos: {}, derrotadas: {} }, coliseu: RPG.coliseu ? RPG.coliseu.normalizar(c.coliseu) : { fama: 0, vitorias: 0, torneio: null }, banco: RPG.banco ? RPG.banco.normalizar(c.banco) : { contas: {}, extrato: [] }, batedor: RPG.batedor ? RPG.batedor.normalizar(c.batedor) : { chk: {}, aviso: {} }, masmorra: RPG.masmorra ? RPG.masmorra.normalizar(c.masmorra) : null, arteBib: RPG.mapaIlus ? RPG.mapaIlus.normalizarBib(c.arteBib) : [], moral: normalizarMoral(c.moral), fogo: normalizarFogo(c.fogo), anotacoes: normalizarAnotacoes(c.anotacoes), pesca: RPG.pesca ? RPG.pesca.normalizar(c.pesca) : c.pesca, agenda: normalizarAgenda(c.agenda), comercio: normalizarComercio(c.comercio), casas: normalizarCasas(c.casas), cassino: { fichas: Math.max(0, Math.floor(Number(c.cassino && c.cassino.fichas) || 0)), ganho: Math.max(0, Math.round(Number(c.cassino && c.cassino.ganho) || 0)), perdido: Math.max(0, Math.round(Number(c.cassino && c.cassino.perdido) || 0)), divida: { n: Math.max(0, Math.round(Number(c.cassino && c.cassino.divida && c.cassino.divida.n) || 0)), dia: Math.max(1, Math.round(Number(c.cassino && c.cassino.divida && c.cassino.divida.dia) || 1)) }, vicio: { n: Math.max(0, Math.min(100, Math.round(Number(c.cassino && c.cassino.vicio && c.cassino.vicio.n) || 0))), dia: Math.max(1, Math.round(Number(c.cassino && c.cassino.vicio && c.cassino.vicio.dia) || 1)) }, torneioDia: Math.max(0, Math.round(Number(c.cassino && c.cassino.torneioDia) || 0)) }, avisosLidos: c.avisosLidos && typeof c.avisosLidos === 'object' ? Object.keys(c.avisosLidos).slice(-400).reduce((o, k) => ({ ...o, [k]: 1 }), {}) : {}, condicoes: normalizarCondicoesProprias(c.condicoes), guias: c.guias && typeof c.guias === 'object' ? { ...c.guias } : {}, batalha: normalizarBatalha(c.batalha), mapa: normalizarMapa(c.mapa), pilhaMapa: (Array.isArray(c.pilhaMapa) ? c.pilhaMapa : []).slice(0, 3).filter((x) => x && /^\d+,\d+$/.test(String(x.chave || ''))).map((x) => ({ chave: String(x.chave), nome: String(x.nome || '').slice(0, 60), mapa: normalizarMapa(x.mapa, 1) })), relogio: RPG.relogio.normalizar(c.relogio), missoes: normalizarMissoes(c.missoes), diario: normalizarDiario(c.diario), dados: normalizarDados(c.dados), eventosFeitos: c.eventosFeitos && typeof c.eventosFeitos === 'object' ? { ...c.eventosFeitos } : {}, config: normalizarConfig(c.config), jogo: normalizarJogo(c.jogo) };
    if (v < 15) migrar14(res);
    if (v < 16) migrar15(res);
    if (v < 17) migrar16(res);
    if (v < 18) migrar17(res);
    if (v < 20) migrar19(res);
    if (v < 21) migrar20(res);
    if (v < 23) migrar22(res);
    return semearGuias(res);
  }

  RPG.modelo = { normalizarEv, normalizarMapa, normalizarEtapa, EFEITOS_HEX, TEMAS, sincronizarConfig, novaCampanhaTema, normalizarConfig, RELACOES, atualizarFicha, especsDaRaca, sincronizarTitulos, MAX_GRUPO, fichaEmBranco, fichaValzack, normalizarFicha, novaCampanha, normalizarCampanha, wikiPadrao, criaturaVazia, aplicarRaca, removerRaca, racaNova, BASE_PADRAO };
})();
