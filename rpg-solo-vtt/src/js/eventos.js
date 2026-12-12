// Eventos da campanha (1.8): gatilhos, condições, comandos em ordem (texto, escolhas, tabelas de dados,
// itens, ouro, saciar, criaturas, marcar hexágono…), recarga (nunca / sempre / a cada N dias, global ou por hexágono).
// Dados: camp.ev = { lista:[evento], flags:{}, estado:{ [id]: {n, ult, hex:{}} } }
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h } = RPG;
  const camp = () => RPG.getCamp();
  const db = () => { const c = camp(); const d = (c.ev = c.ev || { lista: [], flags: {}, estado: {} }); d.tabelas = d.tabelas || []; d.hist = d.hist || []; return d; };
  const lista = () => db().lista;
  const abs = () => (camp().relogio.dia - 1) * 1440 + camp().relogio.min;
  const estado = (e) => (db().estado[e.id] = db().estado[e.id] || { n: 0, ult: null, hex: {} });
  const chaveHex = (ctx) => (ctx && ctx.chave ? (ctx.mapaId || 'raiz') + '|' + ctx.chave : null);
  const fila = [];
  let rodando = false;

  // ---------- aplicar um resultado (também usado nos prêmios das missões) ----------
  function darItem(f, ent) {
    const B = RPG.blocos;
    const sec = RPG.wiki.achaSecao('ataques');
    const arma = !!sec && sec.categorias.some((k) => k.id === 'armas' && k.entradas.some((x) => x.id === ent.id));
    const bloco = arma ? B.blocoArmas(f) : B.blocoItens(f);
    if (!bloco) return false;
    const it = { ...B.copiarDaWiki(arma ? 'ataques' : 'lista', ent), ...(arma ? { equipado: false } : {}) };
    bloco.itens.push(it);
    if (it.bonus) B.registrarBonus(f, { tipo: 'item', origem: it.bonusOrigem || it.nome }, it.id, it.bonus);
    B.recalcularVida(f);
    return true;
  }
  // devolve { linhas: [texto], batalha: bool }
  function aplicar(res, titulo) {
    const D = RPG.diario;
    const f = D.ativa();
    const out = { linhas: [], batalha: false };
    res = res || {};
    if (res.ouro && f) {
      D.darOuro(f, res.ouro, titulo);
      out.linhas.push(`${res.ouro > 0 ? '+' : '−'}${Math.abs(res.ouro)} ${RPG.moeda().nl}`);
    }
    if (res.mg && f) {
      D.darOuro(f, res.mg, titulo, 'mg');
      out.linhas.push(`${res.mg > 0 ? '+' : '−'}${Math.abs(res.mg)} M.G.`);
    }
    if (res.itemRef && f) {
      const ent = RPG.wiki.achaEntrada(res.itemRef);
      if (ent && darItem(f, ent)) {
        out.linhas.push(`Recebeu: ${ent.nome}`);
        D.registrar(`Item recebido: ${ent.nome} (${f.nome})`);
      }
    }
    if (res.relPers && res.relNova) {
      const p = RPG.wiki.achaEntrada(res.relPers);
      if (p) {
        p.relacao = res.relNova;
        out.linhas.push(`${p.nome}: agora é ${res.relNova}`);
        D.registrar(`${p.nome} agora é ${res.relNova}`);
      }
    }
    if (res.criaturaRef) {
      const ent = RPG.wiki.achaEntrada(res.criaturaRef);
      if (ent && ent.criatura) {
        const bt = camp().batalha;
        const qtd = Math.max(1, Math.min(8, parseInt(res.criaturaQtd, 10) || 1));
        for (let q = 0; q < qtd; q++) {
          const mesmos = bt.inimigos.filter((x) => x.ref === ent.id).length;
          const novo = { id: RPG.uid(), ref: ent.id, nome: ent.nome + (mesmos ? ' ' + (mesmos + 1) : ''), vida: ent.criatura.vida, arm: ent.criatura.armadura || 0 };
          bt.inimigos.push(novo);
          if (!bt.selIni) bt.selIni = novo.id;
        }
        out.linhas.push(`Criatura na batalha: ${qtd > 1 ? qtd + '× ' : ''}${ent.nome}`);
        out.batalha = true;
      }
    }
    if (res.missaoRef) {
      const w = RPG.wiki.achaEntrada(res.missaoRef);
      if (w && D.aceitarDaWiki(w, titulo)) out.linhas.push(`Nova missão: ${w.nome}`);
    }
    return out;
  }


  // descobertas por hexágono (flora, fauna, recursos…): mp.descobertas[chave] = [{id,tipo,nome,nota,dia}]
  function registrarDescoberta(mp, chave, tipo, nome, nota) {
    if (!mp || !chave || !nome) return false;
    mp.descobertas = mp.descobertas || {};
    const l = (mp.descobertas[chave] = mp.descobertas[chave] || []);
    if (l.some((d) => d.tipo === tipo && d.nome.toLowerCase() === String(nome).toLowerCase())) return false;
    if (l.length >= 40) return false;
    l.push({ id: RPG.uid(), tipo, nome: String(nome).slice(0, 60), nota: String(nota || '').slice(0, 300), dia: camp().relogio.dia });
    return true;
  }
  // contexto padrão para eventos disparados fora do mapa (medidores, mantimentos, batalha…)
  function ctxBase(extra) {
    const C = camp();
    const g = (C.mapa && C.mapa.grupo) || null;
    return { chave: g, mp: C.mapa, mapaId: 'raiz', terreno: g ? C.mapa.terreno[g] || 'planicie' : '', ...(extra || {}) };
  }
  const npcDe = (ctx) => (ctx && ctx.npcRef ? RPG.wiki.achaEntrada(ctx.npcRef) : null);

  // ---------- recarga, condições e gatilhos ----------
  const subEstado = (e, ctx) => {
    const st = estado(e);
    const r = e.recarga || {};
    const k = r.escopo === 'hex' ? chaveHex(ctx) : null;
    return k ? st.hex[k] || { n: 0, ult: null } : st;
  };
  function restanteMin(e, ctx) {
    const r = e.recarga || { tipo: 'nunca' };
    const s = subEstado(e, ctx);
    if (r.tipo === 'sempre') return 0;
    if (r.tipo === 'nunca') return s.n === 0 ? 0 : Infinity;
    return s.ult == null ? 0 : Math.max(0, s.ult + (Number(r.dias) || 1) * 1440 - abs());
  }
  function marcar(e, ctx) {
    if (ctx && ctx.teste) return;
    const st = estado(e);
    st.n++;
    st.ult = abs();
    const k = (e.recarga || {}).escopo === 'hex' ? chaveHex(ctx) : null;
    if (k) { const x = st.hex[k] || { n: 0, ult: null }; x.n++; x.ult = st.ult; st.hex[k] = x; }
  }
  const cmpNum = (a, op, b) => (op === '>=' ? a >= b : op === '<=' ? a <= b : op === '!=' ? a !== b : op === '>' ? a > b : op === '<' ? a < b : a === b);
  function condOk(c, ctx) {
    const C = camp();
    let r = true;
    const f = RPG.diario.ativa();
    switch (c.t) {
      case 'terreno': r = ctx.terreno === c.v; break;
      case 'periodo': r = RPG.relogio.periodo(C.relogio.min).nome === c.v; break;
      case 'estacao': r = !!(RPG.mapaExtra && RPG.mapaExtra.estacaoDe(C) === c.v); break;
      case 'dia': r = cmpNum(C.relogio.dia, c.op || '>=', Number(c.v) || 0); break;
      case 'hex': r = ctx.chave === c.v; break;
      case 'item': r = (C.grupo || []).some((p) => (p.blocos || []).some((b) => (b.itens || []).some((i) => i.wikiId === c.v || i.id === c.v))); break;
      case 'flag': {
        const v = db().flags[c.k];
        const num = v !== undefined && v !== '' && !isNaN(Number(v)) && !isNaN(Number(c.v));
        r = num ? cmpNum(Number(v), c.op || '=', Number(c.v)) : c.op === '!=' ? String(v == null ? '' : v) !== String(c.v) : String(v == null ? '' : v) === String(c.v);
        return r;
      }
      case 'feito': r = estado({ id: c.v }).n > 0; break;
      case 'relacao': { const n = npcDe(ctx); r = !!n && (n.relacao || 'Desconhecido') === c.v; break; }
      case 'moral': r = cmpNum(RPG.acampamento.db().geral, c.op || '<=', Number(c.v) || 0); break;
      case 'medidor': {
        const m = f && RPG.medidores && RPG.medidores.lista(f).find((x) => (x.mau + '').toLowerCase() === String(c.k || '').toLowerCase() || (x.bom + '').toLowerCase() === String(c.k || '').toLowerCase());
        r = !!m && cmpNum(m.v, c.op || '<=', Number(c.v) || 0);
        return r;
      }
    }
    return c.nao ? !r : r;
  }
  function casa(e, tipo, ctx) {
    const g = e.gatilho || {};
    if (g.tipo !== tipo) return false;
    if (tipo === 'chegar' && g.ref !== ctx.localId) return false;
    if ((tipo === 'terreno' || tipo === 'viagem' || tipo === 'explorar' || tipo === 'acampar') && g.terreno && g.terreno !== 'qualquer' && g.terreno !== ctx.terreno) return false;
    if (tipo === 'explorar' && g.modo && g.modo !== 'qualquer' && g.modo !== ctx.modo) return false;
    if (tipo === 'missao_aceita' || tipo === 'missao_concluida') return g.ref === ctx.ref;
    if (tipo === 'npc') return g.ref === ctx.npcRef;
    if (tipo === 'medidor') {
      const k = String(g.k || '').toLowerCase();
      return (g.modo || 'zero') === (ctx.modo || 'zero') && (!k || k === String(ctx.nomeMedidor || '').toLowerCase() || k === String(ctx.bomNome || '').toLowerCase());
    }
    if (tipo === 'sem_mantimento') return !g.k || (ctx.falta || []).includes(g.k);
    if (tipo === 'batalha_fim') return !g.k || g.k === ctx.resultado;
    return true;
  }
  const condicoesOk = (e, ctx) => !(e.condicoes || []).length || (e.condModo === 'qualquer' ? e.condicoes.some((c) => condOk(c, ctx || {})) : e.condicoes.every((c) => condOk(c, ctx || {})));
  const disponivel = (e, ctx) => e.ativo !== false && restanteMin(e, ctx || {}) === 0 && condicoesOk(e, ctx);
  const chanceOk = (e) => Math.random() * 100 < (Number(e.chance != null ? e.chance : (e.gatilho || {}).chance) || 100);

  // ---------- janela de um passo ----------
  const esperaDados = () => (RPG.dados3d && RPG.dados3d.esperar ? RPG.dados3d.esperar() : Promise.resolve());
  function mostrar(st, { texto, opcoes = ['Continuar'], primario = 0 }) {
    const linhas = st.linhas.splice(0);
    (st.todas = st.todas || []).push(...linhas);
    if (st.batalha && opcoes.length === 1 && opcoes[0] === 'Continuar' && st.fim) opcoes = ['Continuar', '⚔ Ir para a Batalha'];
    return new Promise((res) => {
      let sel = -1;
      const nome = npcDe(st.ctx);
      if (texto && nome) texto = String(texto).replace(/\{npc\}/gi, nome.nome);
      if (texto && st.ctx && st.ctx.personagem) texto = String(texto).replace(/\{personagem\}/gi, st.ctx.personagem);
      const corpo = h('div', { class: 'evento' }, texto ? h('p', { class: 'dialogo-texto' }, texto) : null, linhas.length ? h('ul', { class: 'evento-res' }, linhas.map((l) => h('li', {}, l))) : null);
      RPG.modal({
        titulo: '✦ ' + (st.e.nome || 'Evento'),
        corpo,
        botoes: opcoes.map((t, i) => ({ texto: t, tipo: i === primario ? 'primario' : undefined, onClick: () => { sel = i; if (st.fim && /Batalha/.test(t)) RPG.irPara && RPG.irPara('batalha'); } })),
        aoFechar: () => setTimeout(() => res(sel), 0), // o botão fecha a janela ANTES de rodar o onClick; o adiamento deixa a escolha ser lida
      });
    });
  }
  const temCmd = (cmds, t) => (cmds || []).some((c) => c.t === t || (c.opcoes || []).some((o) => temCmd(o.cmds, t)) || (c.linhas || []).some((l) => temCmd(l.cmds, t)));

  // rola uma tabela (embutida num comando ou nomeada) e executa os comandos da faixa sorteada
  async function rolarTabela(def, st, nome) {
    const dado = def.dado || '1d20';
    const r = RPG.dados.rolar(dado);
    if (!r) { st.linhas.push('Dado inválido: ' + dado); return true; }
    await esperaDados();
    const l = (def.linhas || []).find((x) => r.total >= (Number(x.de) || 0) && r.total <= (Number(x.ate) || 0));
    st.linhas.push(`🎲 ${nome ? nome + ' · ' : ''}${dado} = ${r.total}` + (l ? (l.rot ? ' — ' + l.rot : '') : ' — nada acontece'));
    if (l && (await rodar(l.cmds, st)) === false) return false;
    return true;
  }
  // personagens atingidos por um comando: o grupo todo, o ativo ou um sorteado
  function alvosDe(c) {
    const C = camp();
    const g = C.grupo || [];
    if (c.alvo === 'ativo') { const f = RPG.diario.ativa(); return f ? [f] : []; }
    if (c.alvo === 'sorteado') return g.length ? [g[Math.floor(Math.random() * g.length)]] : [];
    return g;
  }
  const nomesDe = (l) => l.map((f) => f.nome).join(', ');
  // vizinhança de hexágonos (mesma grade do mapa: linhas ímpares deslocadas)
  function hexesAte(chave, raio, mp) {
    const [c0, r0] = String(chave).split(',').map(Number);
    const viz = (c, r) => (r % 2 ? [[0, -1], [1, -1], [-1, 0], [1, 0], [0, 1], [1, 1]] : [[-1, -1], [0, -1], [-1, 0], [1, 0], [-1, 1], [0, 1]]).map(([a, b]) => [c + a, r + b]);
    const vistos = new Set([c0 + ',' + r0]);
    let borda = [[c0, r0]];
    for (let i = 0; i < raio; i++) {
      const prox = [];
      for (const [c, r] of borda) for (const [a, b] of viz(c, r)) {
        const k = a + ',' + b;
        if (vistos.has(k) || a < 0 || b < 0 || a >= 40 || b >= 28) continue;
        if (mp.livre && !(mp.hexes || {})[k]) continue;
        vistos.add(k);
        prox.push([a, b]);
      }
      borda = prox;
    }
    return [...vistos];
  }

  // ---------- executar comandos ----------
  async function rodar(cmds, st) {
    for (const c of cmds || []) {
      const C = camp();
      switch (c.t) {
        case 'se': {
          const ok = condOk(c.cond || {}, st.ctx);
          if ((await rodar(ok ? c.entao : c.senao, st)) === false) return false;
          break;
        }
        case 'texto':
          if (!c.v) break;
          await mostrar(st, { texto: c.v });
          break;
        case 'escolha': {
          const ops = (c.opcoes || []).filter((o) => o);
          if (!ops.length) break;
          const i = await mostrar(st, { texto: c.pergunta, opcoes: ops.map((o) => o.t || '…'), primario: -1 });
          if (i < 0) return false;
          (st.esc = st.esc || []).push(ops[i].t || '…');
          if ((await rodar(ops[i].cmds, st)) === false) return false;
          break;
        }
        case 'tabela':
          if ((await rolarTabela(c, st)) === false) return false;
          break;
        case 'tabelaRef': {
          const t = db().tabelas.find((x) => x.id === c.ref);
          if (!t) { st.linhas.push('(Tabela não encontrada)'); break; }
          if ((await rolarTabela(t, st, t.nome)) === false) return false;
          break;
        }
        case 'ouro': { const o = aplicar({ ouro: Number(c.v) || 0 }, st.e.nome); st.linhas.push(...o.linhas); break; }
        case 'item': {
          for (let q = 0; q < Math.max(1, Math.min(20, parseInt(c.qtd, 10) || 1)); q++) { const o = aplicar({ itemRef: c.ref }, st.e.nome); if (!q) st.linhas.push(...o.linhas); }
          if (!c.ref) st.linhas.push('(comando Item sem item escolhido)');
          break;
        }
        case 'relacao': { const o = aplicar({ relPers: c.ref || (st.ctx && st.ctx.npcRef), relNova: c.v }, st.e.nome); st.linhas.push(...o.linhas); break; }
        case 'criatura': {
          // um evento que começa um combate encerra qualquer batalha que ficou pela metade
          if (c.ref && !st.batalhaLimpa && RPG.wiki.achaEntrada(c.ref) && RPG.wiki.achaEntrada(c.ref).criatura) {
            st.batalhaLimpa = true;
            const bt0 = camp().batalha;
            if (bt0 && ((bt0.inimigos || []).length || (bt0.log || []).length || bt0.emCombate)) {
              Object.assign(bt0, { inimigos: [], butim: [], selIni: '', emCombate: false, rodada: 0, log: [], desempate: {} });
              st.linhas.push('⚔ A batalha que estava em andamento foi encerrada.');
            }
          }
          const o = aplicar({ criaturaRef: c.ref, criaturaQtd: c.qtd }, st.e.nome);
          st.linhas.push(...o.linhas);
          if (o.batalha) st.batalha = true;
          if (c.ref && st.ctx.chave) { const en = RPG.wiki.achaEntrada(c.ref); en && registrarDescoberta(st.ctx.mp || C.mapa, st.ctx.chave, 'fauna', en.nome, 'Surgiu em um evento'); }
          if (!c.ref) st.linhas.push('(comando Criatura sem criatura escolhida)');
          break;
        }
        case 'missao': { const o = aplicar({ missaoRef: c.ref }, st.e.nome); st.linhas.push(...o.linhas); break; }
        case 'saciar': {
          const n = Number(c.v) || 0;
          for (const p of C.grupo || []) for (const m of RPG.medidores.lista(p)) if (c.tipo === 'todos' || m.tipo === (c.tipo || 'agua')) m.v = Math.max(0, Math.min(10, m.v + n));
          st.linhas.push(c.tipo === 'comida' ? `🍖 O grupo matou a fome (+${n})` : c.tipo === 'todos' ? `✨ Todos os medidores do grupo: ${n >= 0 ? '+' : ''}${n}` : `💧 O grupo saciou a sede (+${n})`);
          break;
        }
        case 'material': {
          const O = RPG.oficios.db();
          const n = Math.round(Number(c.v) || 1);
          if (c.k) { RPG.oficios.mexerMat(O, String(c.k), n); st.linhas.push(`📦 ${n > 0 ? '+' : ''}${n} ${c.k}`); }
          break;
        }
        case 'perseguicao': {
          RPG.perseguicao.iniciar(String(c.k || 'Perseguidores'), c.v === '' || c.v == null ? 5 : c.v, c.tipo);
          st.linhas.push(`🏃 Perseguição: ${c.k || 'Perseguidores'}! Abra a aba Grupo.`);
          break;
        }
        case 'transporte': {
          const T = RPG.transporte.db();
          if (c.acao === 'ferir') { const n = Math.max(1, Math.round(Number(c.v) || 1)); T.lista.filter((v) => v.ativo).forEach((v) => { v.saude = Math.max(0, v.saude - n); if (!v.saude) v.ativo = false; }); st.linhas.push(`💥 Transporte em uso: −${n} de cuidado`); }
          else { const p = RPG.transporte.PRESETS.find((x) => x.nome.toLowerCase() === String(c.k || '').toLowerCase()); if (p && T.lista.length < 8) { T.lista.push({ id: RPG.uid(), nome: p.nome, tipo: p.tipo, ic: p.ic, vel: p.vel, carga: p.carga, saude: 10, custo: p.custo, ativo: !T.lista.length }); st.linhas.push(`${p.ic} Ganhou: ${p.nome}`); } else st.linhas.push('(comando Transporte: nome não reconhecido)'); }
          break;
        }
        case 'mal': {
          const al = alvosDe(c);
          if (c.acao === 'curar') {
            for (const p of al) for (const m of [...(p.males || [])]) if (!c.k || m.nome.toLowerCase() === String(c.k).toLowerCase()) RPG.males.curar(p, m);
            st.linhas.push(`✨ ${nomesDe(al)}: ${c.k || 'males'} curado`);
          } else {
            const base = RPG.males.preset(c.k) || { nome: String(c.k || 'Mal estranho').slice(0, 50), tipo: 'doença', ic: '🤒', dias: 3, dano: 1, medidor: 0, fogo: 0, custo: 10, nota: '' };
            for (const p of al) RPG.males.dar(p, base, c.v === '' || c.v == null ? null : c.v);
            if (al.length) st.linhas.push(`${base.ic} ${nomesDe(al)}: ${base.nome}`);
          }
          break;
        }
        case 'reputacao': {
          const mp = C.mapa;
          const f = mp && (mp.faccoes || []).find((x) => String(x.nome).toLowerCase() === String(c.k || '').toLowerCase());
          const n = Math.round(Number(c.v) || 0);
          if (f && n) { RPG.mundo.mudarRep(mp, f, n); st.linhas.push(`🏴 Reputação com ${f.nome}: ${n > 0 ? '+' : ''}${n} (${RPG.mundo.REL_NOME[f.rel]})`); }
          else st.linhas.push('(comando Reputação: facção não encontrada)');
          break;
        }
        case 'moral': {
          const A = RPG.acampamento;
          const n = Math.round(Number(c.v) || 0);
          if (n) { A.mexerGeral(n); st.linhas.push(`💪 Moral do grupo ${n > 0 ? '+' : ''}${n}`); }
          const q = Math.round(Number(c.qtd) || 0);
          const nomes = String(c.k || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
          if (q && nomes.length === 2) {
            const [a, b] = nomes.map((nm) => (C.grupo || []).find((p) => String(p.nome).toLowerCase() === nm));
            if (a && b && a !== b) { A.mexerLaco(a.id, b.id, q); st.linhas.push(`🤝 Laço ${a.nome} ↔ ${b.nome} ${q > 0 ? '+' : ''}${q}`); }
          }
          break;
        }
        case 'medidor': {
          const n = Number(c.v) || 0;
          const alvo = String(c.k || '').toLowerCase();
          for (const p of C.grupo || []) for (const m of RPG.medidores.lista(p)) if ((m.mau + '').toLowerCase() === alvo || (m.bom + '').toLowerCase() === alvo) m.v = Math.max(0, Math.min(10, m.v + n));
          st.linhas.push(`🌡️ ${c.k}: ${n >= 0 ? '+' : ''}${n}`);
          break;
        }
        case 'mantimento': {
          const v = RPG.viagem.cfg(C.mapa);
          const a = Number(c.comida) || 0, b = Number(c.agua) || 0;
          v.comida = Math.max(0, v.comida + a);
          v.agua = Math.max(0, v.agua + b);
          if (a) st.linhas.push(`🍖 ${a > 0 ? '+' : ''}${a} comida`);
          if (b) st.linhas.push(`💧 ${b > 0 ? '+' : ''}${b} água`);
          RPG.mapaProv && RPG.mapaProv();
          break;
        }
        case 'dano': {
          const n = Math.max(0, parseInt(c.v, 10) || 0);
          if (n && RPG.viagem.machucarGrupo) { RPG.viagem.machucarGrupo(C, n, st.e.nome); st.linhas.push(`💔 O grupo sofreu ${n} de dano`); }
          break;
        }
        case 'tempo': { const m = Math.max(0, Math.round((Number(c.v) || 0) * 60)); if (m) { RPG.relogio.avancar(C, m); st.linhas.push(`⏱ Passou ${RPG.relogio.duracao(m)}`); } break; }
        case 'flag': {
          const F = db().flags;
          if (c.op === '+') F[c.k] = (Number(F[c.k]) || 0) + (Number(c.v) || 0);
          else F[c.k] = c.v;
          break;
        }
        case 'marcarHex': {
          const ctx = st.ctx;
          const mp = ctx.mp || C.mapa;
          if (!ctx.chave) { st.linhas.push('(Marcar hexágono só funciona com o grupo no mapa)'); break; }
          mp.marcas = mp.marcas || [];
          if (!mp.marcas.some((m) => m.chave === ctx.chave && m.evento === c.ref && m.evento)) mp.marcas.push({ id: RPG.uid(), chave: ctx.chave, icone: c.icone || '📍', texto: c.texto || st.e.nome, evento: c.ref || '' });
          ctx.aoMapa && ctx.aoMapa();
          st.linhas.push(`📍 Marcado no mapa: ${c.icone || '📍'} ${c.texto || st.e.nome}`);
          break;
        }
        case 'tirarMarca': {
          const ctx = st.ctx;
          const mp = ctx.mp || C.mapa;
          if (ctx.marca && mp.marcas) { const i = mp.marcas.indexOf(ctx.marca); if (i >= 0) mp.marcas.splice(i, 1); ctx.aoMapa && ctx.aoMapa(); }
          break;
        }
        case 'descoberta': {
          if (!st.ctx.chave) { st.linhas.push('(Descoberta só funciona com o grupo no mapa)'); break; }
          if (registrarDescoberta(st.ctx.mp || C.mapa, st.ctx.chave, c.tipo || 'flora', c.k, c.v)) {
            st.linhas.push(`🔎 Descoberta registrada: ${{ flora: '🌿', fauna: '🐾', recurso: '⛏', outro: '✦' }[c.tipo || 'flora']} ${c.k}`);
            st.ctx.aoMapa && st.ctx.aoMapa();
          }
          break;
        }
        case 'curar': {
          const n = Math.max(0, parseInt(c.v, 10) || 0);
          const al = alvosDe(c);
          for (const p of al) { const b = (p.blocos || []).find((x) => x.auto === 'vida'); if (b) b.marcados = Math.min(b.total || 0, (b.marcados || 0) + n); }
          if (n && al.length) st.linhas.push(`💚 ${nomesDe(al)} recuperou ${n} de Vida`);
          RPG.aoMudarRelogio && RPG.aoMudarRelogio();
          break;
        }
        case 'condicao': {
          const B = RPG.blocos;
          const al = alvosDe(c);
          const tipo = c.k || '';
          if (c.acao === 'tirar') {
            for (const p of al) p.efeitos = (p.efeitos || []).filter((e) => !(e.cond && (!tipo || tipo === 'todas' || e.tipo === tipo)));
            if (al.length) st.linhas.push(`✨ ${nomesDe(al)}: ${tipo && tipo !== 'todas' ? tipo + ' removido' : 'condições removidas'}`);
          } else if (B.CONDICOES[tipo]) {
            for (const p of al) B.aplicarCondicao((p.efeitos = p.efeitos || []), { tipo, valor: c.v === '' || c.v == null ? 1 : c.v, rodadas: c.qtd === '' || c.qtd == null ? 3 : Math.max(0, parseInt(c.qtd, 10) || 0) });
            if (al.length) st.linhas.push(`${B.CONDICOES[tipo].ic} ${nomesDe(al)}: ${tipo}`);
          } else st.linhas.push('(comando Condição sem condição escolhida)');
          break;
        }
        case 'tirarItem': {
          const B = RPG.blocos;
          let falta = Math.max(1, Math.min(20, parseInt(c.qtd, 10) || 1));
          let nome = '';
          for (const p of C.grupo || []) {
            for (const b of [B.blocoItens(p), B.blocoArmas(p)]) {
              while (b && falta > 0) {
                const i = b.itens.findIndex((x) => x.wikiId === c.ref);
                if (i < 0) break;
                const [it] = b.itens.splice(i, 1);
                nome = it.nome;
                if (B.desfazerBonus) B.desfazerBonus(p, it.id);
                B.recalcularVida(p);
                falta--;
              }
            }
          }
          const tirou = Math.max(1, Math.min(20, parseInt(c.qtd, 10) || 1)) - falta;
          st.linhas.push(tirou ? `🎒 Perdeu: ${tirou > 1 ? tirou + '× ' : ''}${nome}` : '(O grupo não tinha esse item)');
          break;
        }
        case 'revelar': {
          const mp = st.ctx.mp || C.mapa;
          if (!st.ctx.chave) { st.linhas.push('(Revelar só funciona com o grupo no mapa)'); break; }
          const ks = hexesAte(st.ctx.chave, Math.max(1, Math.min(6, parseInt(c.v, 10) || 1)), mp);
          let novos = 0;
          for (const k of ks) if (!mp.reveladas[k]) { mp.reveladas[k] = 1; novos++; }
          st.linhas.push(`🗺️ ${novos ? novos + ' hexágono(s) revelado(s) no mapa' : 'Nada novo para revelar por aqui'}`);
          st.ctx.aoMapa && st.ctx.aoMapa();
          break;
        }
        case 'terreno': {
          const mp = st.ctx.mp || C.mapa;
          if (!st.ctx.chave || !c.v || !RPG.terrenos()[c.v]) { st.linhas.push('(Mudar terreno só funciona com o grupo no mapa e um terreno escolhido)'); break; }
          mp.terreno[st.ctx.chave] = c.v;
          st.ctx.terreno = c.v;
          st.linhas.push(`🌍 O terreno virou: ${RPG.terrenos()[c.v].nome}`);
          st.ctx.aoMapa && st.ctx.aoMapa();
          break;
        }
        case 'clima': {
          const mp = C.mapa;
          if (!mp) break;
          if (c.v === 'limpo') { mp.clima = ''; st.linhas.push('☀️ O tempo abriu'); }
          else if (RPG.mundo && RPG.mundo.EVENTOS.some((x) => x.id === c.v)) { RPG.mundo.iniciar(C, c.v); st.linhas.push(`🌦️ Evento de mundo: ${RPG.mundo.textoEv ? (RPG.mundo.textoEv(c.v) || [c.v])[0] : c.v}`); }
          st.ctx.aoMapa && st.ctx.aoMapa();
          RPG.mapaProv && RPG.mapaProv();
          break;
        }
        case 'marcar': marcar(st.e, st.ctx); break;
        case 'diario': if (c.v) RPG.diario.registrar(c.v); break;
        case 'chamar': {
          const o = lista().find((x) => x.id === c.ref);
          st.prof = (st.prof || 0) + 1;
          if (o && st.prof < 6 && (await rodar(o.comandos, st)) === false) return false;
          st.prof--;
          break;
        }
      }
    }
    return true;
  }
  async function executar(e, ctx) {
    const st = { e, ctx, linhas: [], batalha: false, prof: 0, fim: false };
    if (!temCmd(e.comandos, 'marcar')) marcar(e, ctx);
    RPG.diario.registrar('Evento: ' + e.nome);
    await rodar(e.comandos, st);
    st.fim = true;
    try {
      const H = db().hist;
      H.unshift({ id: RPG.uid(), ev: e.id, nome: e.nome, dia: camp().relogio.dia, min: camp().relogio.min, chave: (ctx && ctx.chave) || '', linhas: (st.todas || []).concat(st.linhas).slice(0, 14), esc: (st.esc || []).slice(0, 8) });
      H.length = Math.min(H.length, 100);
    } catch (err) { /* histórico é só informativo */ }
    if (st.linhas.length || st.batalha) await mostrar(st, { texto: '' });
    RPG.aoMudarRelogio && RPG.aoMudarRelogio();
  }
  async function esvaziar() {
    if (rodando) return;
    rodando = true;
    try {
      while (fila.length) { const x = fila.shift(); await executar(x.e, x.ctx); }
    } finally { rodando = false; }
  }
  function enfileirar(e, ctx) { fila.push({ e, ctx: ctx || {} }); setTimeout(esvaziar, 0); }

  // ---------- gatilhos ----------
  // maior prioridade primeiro; dentro dela, sorteio por peso; se a chance falhar, tenta o próximo
  function sorteia(cands, ctx) {
    const tiers = [...new Set(cands.map((x) => x.prioridade || 0))].sort((a, b) => b - a);
    for (const t of tiers) {
      const pool = cands.filter((x) => (x.prioridade || 0) === t);
      while (pool.length) {
        const soma = pool.reduce((a, x) => a + (x.peso || 1), 0);
        let r = Math.random() * soma, i = 0;
        for (; i < pool.length - 1; i++) if ((r -= pool[i].peso || 1) < 0) break;
        const x = pool.splice(i, 1)[0];
        if (ctx.forcar || chanceOk(x)) return x;
      }
    }
    return null;
  }
  function disparar(tipo, ctx) {
    ctx = ctx || {};
    const e = sorteia(lista().filter((x) => casa(x, tipo, ctx) && disponivel(x, ctx)), ctx);
    if (e) enfileirar(e, ctx);
    return !!e;
  }
  function aoAvancar(abs0, abs1) {
    const cands = lista().filter((e) => {
      const g = e.gatilho;
      if (!g || g.tipo !== 'hora' || !disponivel(e, {})) return false;
      const m = /^(\d{1,2}):(\d{2})$/.exec(g.hora || '');
      if (!m) return false;
      const hm = (+m[1] % 24) * 60 + +m[2];
      for (let d = Math.floor(abs0 / 1440); d <= Math.floor(abs1 / 1440); d++) if (d * 1440 + hm > abs0 && d * 1440 + hm <= abs1) return true;
      return false;
    });
    const e = sorteia(cands, {});
    if (e) enfileirar(e, {});
  }
  // interagir com um marcador do mapa ligado a um evento
  function interagir(marca, ctx) {
    ctx = { ...(ctx || {}), marca, forcar: true };
    const e = lista().find((x) => x.id === marca.evento);
    if (!e) return RPG.toast('Este marcador não tem um evento ligado.');
    if (e.ativo === false || !disponivel(e, ctx)) {
      const r = restanteMin(e, ctx);
      return RPG.toast(e.semEfeito || (r === Infinity ? 'Nada mais acontece aqui.' : r > 0 ? `Nada por enquanto… volte em ${RPG.relogio.duracao(r)}.` : 'Nada acontece.'));
    }
    enfileirar(e, ctx);
  }
  // interagir com um personagem da Wiki: roda o evento disponível (ou deixa escolher entre vários)
  function interagirNpc(npc) {
    const C = camp();
    const ctx = { npcRef: npc.id, forcar: true, chave: C.mapa && C.mapa.grupo ? C.mapa.grupo : null, mp: C.mapa, mapaId: 'raiz', terreno: C.mapa && C.mapa.grupo ? C.mapa.terreno[C.mapa.grupo] : '' };
    const l = lista().filter((e) => casa(e, 'npc', ctx) && disponivel(e, ctx));
    if (!l.length) return RPG.toast(`${npc.nome}: nada de especial acontece agora.`);
    if (l.length === 1) return enfileirar(l[0], ctx);
    RPG.modal({ titulo: '💬 ' + npc.nome, corpo: h('p', { class: 'dica' }, 'O que o grupo quer fazer?'), botoes: [...l.map((e) => ({ texto: e.nome, onClick: () => enfileirar(e, ctx) })), { texto: 'Cancelar' }] });
  }
  const manuais = () => lista().filter((e) => e.gatilho && e.gatilho.tipo === 'manual' && disponivel(e, {}));
  const disparar1 = (e, ctx) => enfileirar(e, { forcar: true, ...(ctx || {}) });
  function sortearManual() {
    const l = manuais();
    if (!l.length) return RPG.toast('Não há eventos manuais disponíveis.');
    enfileirar(l[Math.floor(Math.random() * l.length)], { forcar: true });
  }
  const reiniciar = () => { db().estado = {}; };


  // ---------- ferramentas: avisos, bestiário, exportar e importar (1.13) ----------
  const andar = (cmds, fn) => {
    for (const c of cmds || []) {
      fn(c);
      if (c.t === 'se') { andar(c.entao, fn); andar(c.senao, fn); }
      if (c.t === 'escolha') (c.opcoes || []).forEach((o) => andar(o.cmds, fn));
      if (c.t === 'tabela') (c.linhas || []).forEach((l) => andar(l.cmds, fn));
    }
  };
  const todasEntradas = () => {
    const out = [];
    for (const s of camp().wiki.secoes) for (const k of s.categorias) {
      k.entradas.forEach((e) => out.push(e));
      for (const g of k.grupos || []) g.entradas.forEach((e) => out.push(e));
    }
    return out;
  };
  const REFS_CMD = { item: 'item', tirarItem: 'item', criatura: 'criatura', missao: 'missao', relacao: 'pessoa' };
  const REFS_GAT = { npc: 'pessoa', missao_aceita: 'missao', missao_concluida: 'missao', chegar: 'local' };
  // procura problemas nos eventos: devolve [{ id (do evento), nivel: 'erro'|'aviso'|'info', texto }]
  function diagnostico() {
    const C = camp();
    const D = db();
    const out = [];
    const ev = (e, nivel, texto) => out.push({ id: e.id, nome: e.nome, nivel, texto });
    const achou = (id) => !!RPG.wiki.achaEntrada(id);
    const mapaTxt = C.mapa ? JSON.stringify(C.mapa) : '';
    const definidas = new Set();
    const lidas = new Map();
    const lerFlag = (e, k) => k && (lidas.get(k) || lidas.set(k, new Set()).get(k)).add(e.id);
    const chamam = new Map();
    for (const e of D.lista) {
      andar(e.comandos, (c) => { if (c.t === 'flag' && c.k) definidas.add(c.k); });
    }
    for (const e of D.lista) {
      const g = e.gatilho || {};
      if (REFS_GAT[g.tipo]) {
        if (!g.ref) ev(e, 'erro', `O gatilho "${REFS_GAT[g.tipo] === 'local' ? 'Ao chegar' : REFS_GAT[g.tipo] === 'pessoa' ? 'Interagir com personagem' : 'Missão'}" não tem ${REFS_GAT[g.tipo] === 'local' ? 'um local' : REFS_GAT[g.tipo] === 'pessoa' ? 'um personagem' : 'uma missão'} escolhido: nunca vai acontecer.`);
        else if (!achou(g.ref)) ev(e, 'erro', 'O gatilho aponta para uma entrada da Wiki que não existe mais.');
      }
      if (g.tipo === 'hora' && !/^\d{1,2}:\d{2}$/.test(g.hora || '')) ev(e, 'erro', 'O gatilho de hora precisa de um horário no formato HH:MM.');
      if (g.tipo === 'interagir' && !mapaTxt.includes('"evento":"' + e.id + '"') && !D.lista.some((o) => { let ok = false; andar(o.comandos, (c) => { if (c.t === 'marcarHex' && c.ref === e.id) ok = true; }); return ok; }))
        ev(e, 'aviso', 'Nenhum marcador do mapa nem outro evento chama este evento (gatilho Interagir).');
      if (!(e.comandos || []).length) ev(e, 'aviso', 'O evento não tem comandos: não faz nada.');
      if (e.ativo === false) ev(e, 'info', 'O evento está desativado.');
      for (const c of e.condicoes || []) {
        if (c.t === 'feito' && !D.lista.some((o) => o.id === c.v)) ev(e, 'erro', 'Uma condição "Evento já aconteceu" aponta para um evento que não existe.');
        if (c.t === 'item' && !c.v) ev(e, 'aviso', 'Uma condição "Grupo tem o item" está sem item.');
        if (c.t === 'flag') lerFlag(e, c.k);
      }
      andar(e.comandos, (c) => {
        const tr = REFS_CMD[c.t];
        if (tr && c.t !== 'relacao' && !c.ref) ev(e, 'erro', `Um comando "${c.t}" está sem ${tr === 'item' ? 'item' : tr === 'criatura' ? 'criatura' : 'missão'} escolhido.`);
        else if (tr && c.ref && !achou(c.ref)) ev(e, 'erro', `Um comando "${c.t}" usa uma entrada da Wiki que não existe mais.`);
        if (c.t === 'relacao' && !c.ref && g.tipo !== 'npc') ev(e, 'aviso', 'O comando "Mudar relação" não escolheu personagem e este evento não é de NPC.');
        if (c.t === 'tabelaRef' && !D.tabelas.some((t) => t.id === c.ref)) ev(e, 'erro', 'Um comando "Rolar tabela nomeada" aponta para uma tabela que não existe.');
        if (c.t === 'chamar') {
          if (!D.lista.some((o) => o.id === c.ref)) ev(e, 'erro', 'Um comando "Executar outro evento" aponta para um evento que não existe.');
          else (chamam.get(e.id) || chamam.set(e.id, new Set()).get(e.id)).add(c.ref);
        }
        if (c.t === 'marcarHex' && c.ref && !D.lista.some((o) => o.id === c.ref)) ev(e, 'erro', 'O comando "Marcar hexágono" liga a um evento que não existe.');
        if (c.t === 'descoberta' && !c.k) ev(e, 'aviso', 'Uma "Descoberta" está sem nome.');
        if (c.t === 'terreno' && !c.v) ev(e, 'aviso', 'O comando "Mudar terreno" está sem terreno.');
        if (c.t === 'condicao' && c.acao !== 'tirar' && !c.k) ev(e, 'aviso', 'O comando "Condição" está sem condição escolhida.');
        if (c.t === 'se' && c.cond && c.cond.t === 'flag') lerFlag(e, c.cond.k);
        if (c.t === 'se' && c.cond && c.cond.t === 'feito' && !D.lista.some((o) => o.id === c.cond.v)) ev(e, 'erro', 'Um "Se" usa um evento que não existe.');
        if (c.t === 'tabela') {
          const m = /^(\d*)d(\d+)([+-]\d+)?$/.exec(String(c.dado || '1d20').replace(/\s/g, ''));
          if (!m) ev(e, 'erro', `Uma tabela usa um dado inválido (${c.dado}).`);
          else {
            const n = +(m[1] || 1), mod = +(m[3] || 0);
            let falta = 0;
            for (let v = n + mod; v <= n * +m[2] + mod; v++) if (!(c.linhas || []).some((l) => v >= l.de && v <= l.ate)) falta++;
            if (falta) ev(e, 'aviso', `Uma tabela deixa ${falta} resultado(s) sem faixa (nada acontece nesses).`);
          }
        }
      });
    }
    // variáveis: lidas mas nunca definidas por nenhum evento
    for (const [k, ids] of lidas) if (!definidas.has(k)) for (const id of ids) { const e = D.lista.find((x) => x.id === id); e && ev(e, 'aviso', `A variável "${k}" é lida aqui, mas nenhum evento a define (ela só existe se vier de um evento).`); }
    // chamadas em ciclo
    for (const e of D.lista) {
      const vis = new Set();
      const ciclo = (id) => { if (id === e.id) return true; if (vis.has(id)) return false; vis.add(id); return [...(chamam.get(id) || [])].some(ciclo); };
      if ([...(chamam.get(e.id) || [])].some(ciclo)) ev(e, 'erro', 'Este evento chama a si mesmo (direta ou indiretamente): o jogo corta a repetição depois de poucas voltas.');
    }
    // tabelas nomeadas sem uso / com buracos
    for (const t of D.tabelas) {
      if (!D.lista.some((e) => { let u = false; andar(e.comandos, (c) => { if (c.t === 'tabelaRef' && c.ref === t.id) u = true; }); return u; })) out.push({ id: '', nome: '🎲 ' + t.nome, nivel: 'info', texto: 'Tabela nomeada que nenhum evento usa.' });
    }
    const ordem = { erro: 0, aviso: 1, info: 2 };
    return out.sort((a, b) => ordem[a.nivel] - ordem[b.nivel]);
  }
  // bestiário: tudo o que foi descoberto no mapa, agrupado por tipo e nome
  function bestiario() {
    const mp = camp().mapa || {};
    const mapa = new Map();
    for (const [chave, lista] of Object.entries(mp.descobertas || {})) for (const d of lista || []) {
      const k = (d.tipo || 'outro') + '|' + String(d.nome || '').toLowerCase();
      const x = mapa.get(k) || { tipo: d.tipo || 'outro', nome: d.nome, hexes: [], dia: d.dia || 0, notas: new Set() };
      x.hexes.push(chave);
      if (d.dia && (!x.dia || d.dia < x.dia)) x.dia = d.dia;
      if (d.nota) x.notas.add(d.nota);
      mapa.set(k, x);
    }
    return [...mapa.values()].map((x) => ({ ...x, notas: [...x.notas], terrenos: [...new Set(x.hexes.map((k) => (mp.terreno || {})[k] || 'planicie'))] })).sort((a, b) => a.nome.localeCompare(b.nome));
  }
  const norm = (t) => String(t || '').trim().toLowerCase();
  const entradaPorNome = (nome) => todasEntradas().find((e) => norm(e.nome) === norm(nome)) || null;
  // cria (se preciso) a seção "Flora e Fauna" da Wiki e uma entrada para a descoberta
  function criarEntradaBestiario(b) {
    const C = camp();
    let sec = C.wiki.secoes.find((x) => x.id === 'natureza');
    if (!sec) { sec = { id: 'natureza', nome: 'Flora e Fauna', tipo: 'geral', categorias: [{ id: 'flora', nome: 'Flora', restrita: false, entradas: [] }, { id: 'fauna', nome: 'Fauna', restrita: false, entradas: [] }, { id: 'recursos', nome: 'Recursos', restrita: false, entradas: [] }] }; C.wiki.secoes.push(sec); }
    const idCat = { flora: 'flora', fauna: 'fauna', recurso: 'recursos' }[b.tipo] || 'recursos';
    let cat = sec.categorias.find((k) => k.id === idCat);
    if (!cat) { cat = { id: idCat, nome: idCat, restrita: false, entradas: [] }; sec.categorias.push(cat); }
    const mp = C.mapa || {};
    const e = { id: RPG.uid(), nome: b.nome, descricao: [b.notas.join(' · '), `Encontrado em ${b.hexes.length} hexágono(s) (${b.terrenos.map((t) => (RPG.terrenos()[t] || {}).nome || t).join(', ')}).`].filter(Boolean).join('\n') };
    cat.entradas.push(e);
    return e;
  }
  // exporta eventos (todos ou só os ids dados) com as tabelas e os eventos que eles chamam
  function exportar(ids) {
    const D = db();
    const set = new Set(ids && ids.length ? ids : D.lista.map((e) => e.id));
    let mudou = true;
    while (mudou) {
      mudou = false;
      for (const e of D.lista.filter((x) => set.has(x.id))) {
        const add = (id) => { if (id && !set.has(id) && D.lista.some((x) => x.id === id)) { set.add(id); mudou = true; } };
        andar(e.comandos, (c) => { if (c.t === 'chamar' || c.t === 'marcarHex') add(c.ref); });
        (e.condicoes || []).forEach((c) => c.t === 'feito' && add(c.v));
      }
    }
    const eventos = D.lista.filter((e) => set.has(e.id)).map((e) => JSON.parse(JSON.stringify(e)));
    const tids = new Set();
    const refs = {};
    const guarda = (id) => { const x = id && RPG.wiki.achaEntrada(id); if (x) refs[id] = x.nome; };
    for (const e of eventos) {
      guarda((e.gatilho || {}).ref);
      andar(e.comandos, (c) => { if (c.t === 'tabelaRef' && c.ref) tids.add(c.ref); if (REFS_CMD[c.t]) guarda(c.ref); });
    }
    const tabelas = D.tabelas.filter((t) => tids.has(t.id)).map((t) => JSON.parse(JSON.stringify(t)));
    for (const t of tabelas) andar([{ t: 'tabela', linhas: t.linhas }], (c) => { if (REFS_CMD[c.t]) guarda(c.ref); });
    return { formato: 'rpg-solo-eventos', versao: 1, eventos, tabelas, refs };
  }
  // importa o que exportar() gerou; refaz as ligações por nome quando os ids da Wiki são outros
  function importar(obj) {
    if (!obj || obj.formato !== 'rpg-solo-eventos' || !Array.isArray(obj.eventos)) throw new Error('Este arquivo não é uma exportação de eventos.');
    const D = db();
    const n = RPG.modelo.normalizarEv({ lista: obj.eventos, tabelas: obj.tabelas || [] });
    const mapaEv = {}, mapaTb = {};
    n.lista.forEach((e) => { mapaEv[e.id] = RPG.uid(); });
    n.tabelas.forEach((t) => { mapaTb[t.id] = RPG.uid(); });
    const refs = obj.refs || {};
    const faltando = new Set();
    let religados = 0;
    const wikiRef = (id) => {
      if (!id) return id;
      if (RPG.wiki.achaEntrada(id)) return id;
      const e = refs[id] ? entradaPorNome(refs[id]) : null;
      if (e) { religados++; return e.id; }
      faltando.add(refs[id] || id);
      return id;
    };
    const ajustaCmds = (cmds) => andar(cmds, (c) => {
      if (c.t === 'chamar' || c.t === 'marcarHex') c.ref = mapaEv[c.ref] || c.ref;
      if (c.t === 'tabelaRef') c.ref = mapaTb[c.ref] || c.ref;
      if (REFS_CMD[c.t]) c.ref = wikiRef(c.ref);
    });
    for (const e of n.lista) {
      e.id = mapaEv[e.id];
      if (REFS_GAT[(e.gatilho || {}).tipo]) e.gatilho.ref = wikiRef(e.gatilho.ref);
      (e.condicoes || []).forEach((c) => { if (c.t === 'feito') c.v = mapaEv[c.v] || c.v; });
      ajustaCmds(e.comandos);
      andar(e.comandos, (c) => { if (c.t === 'se' && c.cond && c.cond.t === 'feito') c.cond.v = mapaEv[c.cond.v] || c.cond.v; });
    }
    for (const t of n.tabelas) { t.id = mapaTb[t.id]; ajustaCmds([{ t: 'tabela', linhas: t.linhas }]); }
    D.lista.push(...n.lista);
    D.tabelas.push(...n.tabelas);
    return { eventos: n.lista.length, tabelas: n.tabelas.length, religados, faltando: [...faltando] };
  }

  RPG.eventos = { diagnostico, bestiario, entradaPorNome, criarEntradaBestiario, exportar, importar, darItem, aplicar, disparar, aoAvancar, manuais, disparar1, sortearManual, reiniciar, todosEventos: lista, lista, db, estado, restanteMin, disponivel, interagir, interagirNpc, ctxBase, registrarDescoberta, executar: disparar1 };
})();
