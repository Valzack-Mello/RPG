// Aba "Batalha": combate por turnos, um personagem contra uma criatura por vez.
// Regras (versão 0.16.0):
//  - Cada personagem tem até 4 ações (ataques e defesas); cada criatura também (com a chance % de cada uma).
//  - Você clica numa ação: o combate começa. Quem tem a maior Iniciativa age primeiro; depois o outro.
//    Empate: um sorteio (guardado). A criatura sorteia a ação dela pela chance %.
//  - Ataque causa o valor do campo "Dano". Defesa não causa nada: reduz o dano do ataque recebido na mesma rodada
//    (campo "Defesa" da ação). O dano consome primeiro a Armadura, depois a Vida.
//  - Trocar de personagem custa a vez: o novo personagem entra e a criatura ataca. A criatura também troca
//    (aleatoriamente) quando está com a Vida baixa: nesse caso o seu ataque atinge a criatura que entrou.
//  - Quem chega a Vida 0 fica em preto e branco, piscando em vermelho. Se o seu personagem cair, é preciso trocar
//    (e a criatura ataca o substituto). Se a criatura cair, entra a próxima criatura da fila.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h, uid, norm } = RPG;

  let ultimaIni = ''; // id da ação que a criatura usou por último (só para destacar)
  let ultimaJog = ''; // id da ação que o jogador usou por último
  let ocupado = false; // true enquanto a animação de uma rodada acontece (bloqueia cliques)
  let janelaAjuda = null; // janela flutuante com os detalhes de um ataque/defesa

  // ritmo da batalha: Calma (padrão) / Normal / Rápida. `anim` escala as animações; `pausa` escala as pausas entre as linhas do histórico
  const RITMOS = { calma: { nome: 'Calma', anim: 1.2, pausa: 1.4 }, normal: { nome: 'Normal', anim: 1, pausa: 1 }, rapida: { nome: 'Rápida', anim: 0.45, pausa: 0.35 } };
  const ritmoAtual = () => {
    try {
      const r = localStorage.getItem('rpgsolo.batRitmo');
      return RITMOS[r] ? r : 'calma';
    } catch (e) {
      return 'calma';
    }
  };
  let visiveis = null; // quantas linhas do histórico já foram reveladas durante a rodada (null = todas)
  let pulando = false; // botão "Pular": termina a narração agora
  const esperas = new Set(); // esperas em andamento (o botão Pular encerra todas)
  const dormirX = (ms) =>
    pulando
      ? Promise.resolve()
      : new Promise((r) => {
          const fim = () => {
            clearTimeout(t);
            esperas.delete(fim);
            r();
          };
          const t = setTimeout(fim, ms);
          esperas.add(fim);
        });
  const dormir = (ms) => dormirX(ms * RITMOS[ritmoAtual()].anim);
  const esperar = (ms) => dormirX(ms * RITMOS[ritmoAtual()].pausa);
  const pular = () => {
    pulando = true;
    [...esperas].forEach((f) => f());
  };
  // pausa antes de cada tipo de linha do histórico (ms, no ritmo Normal)
  const PAUSA_LOG = { rodada: 450, info: 800, defesa: 800, dano: 1000, caiu: 1300, troca: 900, fim: 700, vitoria: 1500, derrota: 1500 };
  const semMovimento = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const T_ACAO = 1000; // o atacante cresce e volta ao normal
  const T_IMPACTO = 1500; // o alvo treme e o número de dano fica na imagem
  const fecharAjuda = () => {
    if (janelaAjuda) janelaAjuda.remove();
    janelaAjuda = null;
  };

  const lerDado = (t) => RPG.blocos.lerDado(t);
  const fmtDado = (n) => RPG.blocos.formatarDado(n);

  // ---------- peças pequenas ----------
  function pips(total, marcados, cor, aoMudar) {
    const el = h('div', { class: 'pips' });
    el.style.setProperty('--cor', cor);
    for (let i = 0; i < total; i++)
      el.append(h('button', { type: 'button', class: 'pip' + (i < marcados ? ' on' : ''), 'aria-pressed': String(i < marcados), 'aria-label': `Caixa ${i + 1}`, onClick: () => aoMudar(i + 1 === marcados ? i : i + 1) }));
    if (!total) el.append(h('span', { class: 'vazio' }, 'sem caixas'));
    return el;
  }
  const retratoEl = (src, nome, classe) => (src ? h('img', { class: classe, src, alt: '' }) : h('span', { class: classe + ' sem-img' }, (nome || '?').trim().charAt(0).toUpperCase() || '?'));

  // ---------- efeitos visuais na imagem (condições e efeitos ativos) ----------
  const EFX_OK = ['veneno', 'sangramento', 'queimadura', 'lentidao', 'paralisia', 'sono', 'aumentodedano', 'reducaodedano', 'curaporrodada', 'danoporrodada', 'armaduratemporaria', 'reflexododano', 'barreira', 'ressurreicao', 'bonusdeiniciativa'];
  const slugEf = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
  const efxDe = (efeitos) => {
    const ks = [];
    for (const ef of efeitos || []) {
      const k = slugEf(ef && ef.tipo);
      if (EFX_OK.includes(k) && !ks.includes(k)) ks.push(k);
    }
    return ks;
  };
  // a imagem grande da janela, com uma camada de efeito por condição ativa (só visual)
  // 1.82: efeitos iguais viram um chip só ("×3"); o detalhe aparece ao passar o mouse
  const chipsEfeitos = (lista) => {
    const grupos = new Map();
    for (const ef of lista || []) {
      const t = RPG.blocos.textoEfeito(ef);
      const g = grupos.get(t) || { t, n: 0, dicas: [] };
      g.n++;
      g.dicas.push((ef.nome || ef.tipo || t) + (ef.restam ? ` · ${ef.restam} rodada(s)` : ''));
      grupos.set(t, g);
    }
    return h('div', { class: 'efeitos-ativos efeitos-rolagem' }, [...grupos.values()].map((g) => h('span', { class: 'efeito-chip', title: g.dicas.join('\n') }, g.n > 1 ? `${g.t} ×${g.n}` : g.t)));
  };
  const B_infoIc = (t) => ((RPG.blocos.infoCond && RPG.blocos.infoCond(t)) || {}).ic;
  const imagemComEfeitos = (conteudo, efeitos, caido, fxImg) => {
    const ks = caido ? [] : efxDe(efeitos);
    const img = h('div', { class: 'bat-imagem' + (ks.length ? ' com-efx ' + ks.map((k) => 'efx-on-' + k).join(' ') : '') }, conteudo, ...(fxImg && fxImg.length ? RPG.fxCamadas(fxImg) : []), ...ks.map((k) => h('span', { class: 'efx efx-' + k, 'aria-hidden': 'true' })));
    // 1.83: embaixo da imagem, um ícone animado para cada efeito ativo que tem "Efeito visual"
    const com = caido || !RPG.efeitosJanela ? [] : (efeitos || []).filter((ef) => ef && ef.visual);
    return h('div', { class: 'bat-img-col' }, img, com.length ? h('div', { class: 'fxv-fila' }, com.map((ef) => h('span', { class: 'fxv-item', title: `${ef.nome || ef.tipo}${ef.restam && ef.restam < 900 ? ' · ' + ef.restam + ' rodada(s)' : ''}` }, RPG.efeitosJanela.visualEl(ef.visual, (B_infoIc(ef.tipo)))))) : null);
  };
  const vidaAntes = { jog: null, ini: null };
  // ---------- tela ----------
  function render(container, camp, o) {
    const bt = camp.batalha || (camp.batalha = { inimigos: [], selJog: '', selIni: '', emCombate: false, rodada: 0, log: [], desempate: {} });
    fecharAjuda();
    // redesenhar mantém a rolagem da tela onde estava (editar uma caixa lá embaixo não volta ao topo)
    const redesenhar = () => {
      const rol = [];
      for (let el = container; el; el = el.parentElement) if (el.scrollTop > 0) rol.push([el, el.scrollTop]);
      const win = window.scrollY;
      render(container, camp, o);
      const volta = () => {
        rol.forEach(([el, t]) => (el.scrollTop = t));
        if (win) window.scrollTo(0, win);
      };
      volta();
      requestAnimationFrame(volta);
    };
    const naTela = () => container.isConnected && !!container.querySelector('.bat');
    const repinta = () => (naTela() ? redesenhar() : null);
    const salvar = () => o.mudou();
    const B = RPG.blocos;
    const logar = (t, k, meta) => bt.log.push(meta ? { t, k: k || '', m: meta } : { t, k: k || '' });
    // revela as linhas do histórico uma por vez (o resultado já foi calculado; aqui só se mostra com calma)
    async function revelarAte(n, comPausa = true) {
      if (visiveis == null) return;
      let primeira = true;
      n = Math.min(n, bt.log.length);
      if (pulando) {
        visiveis = n;
        return repinta();
      }
      while (visiveis < n) {
        const l = bt.log[visiveis];
        if (comPausa || !primeira) await esperar(PAUSA_LOG[l.k] || 800);
        visiveis++;
        if (primeira) repinta();
        else atualizarLog();
        primeira = false;
        if (RPG.som && !pulando) RPG.som.log(l.k);
        if (l.k === 'rodada' && !pulando && RPG.faixaRodada) RPG.faixaRodada(l.t);
        // golpe em um inimigo que está na tela: ele treme e aparece o número
        if (l.m && l.m.ini && naTela() && bt.selIni === l.m.ini && !pulando) {
          reiniciar(imagemDe('ini'), 'anim-treme');
          numeroFlutuante('ini', '−' + l.m.n, 'vida');
        }
      }
    }
    function atualizarLog() {
      const c = container.querySelector('.bat-log');
      if (!c) return;
      c.replaceChildren(construirLista());
      c.scrollTop = c.scrollHeight;
    }
    const fimDaNarracao = () => {
      visiveis = null;
      pulando = false;
    };
    const limitarLog = () => {
      if (bt.log.length > 60) bt.log.splice(0, bt.log.length - 60);
    };

    // sorteio de desempate (cara ou coroa): sorteado uma vez por combatente e guardado
    const moeda = (id) => {
      if (bt.desempate[id] == null) (bt.desempate[id] = Math.random()), salvar();
      return bt.desempate[id];
    };
    const ordenar = (lista) =>
      lista.sort((a, b) => (b.ini == null ? -99 : b.ini) - (a.ini == null ? -99 : a.ini) || b.sorte - a.sorte || moeda(b.id) - moeda(a.id));

    // empate de Iniciativa: decidido no cara ou coroa (cara = o personagem, coroa = a criatura)
    const empatou = (J, I) => J && I && J.ini != null && I.ini != null && J.ini === I.ini && (J.sorte || 0) === (I.sorte || 0);
    const vidaDe = (f) => f.blocos.find((b) => b.auto === 'vida');
    // 1.132 — saqueadores: criaturas com "Saqueia quem cai" levam parte do ouro do BOLSO de quem cai (o banco nunca é tocado)
    const entDe = (i) => (i && i.ref ? RPG.wiki.achaEntrada(i.ref) : null);
    const pctSaque = (i) => { const e = entDe(i); return e && e.criatura && e.criatura.saqueia ? e.criatura.saqueiaPct || 30 : 0; };
    function saquearCaidos() {
      if (bt.arena) return;
      bt.caidos = bt.caidos || {};
      for (const f of camp.grupo) {
        if (!jogCaidoF(f)) { delete bt.caidos[f.id]; continue; }
        if (bt.caidos[f.id]) continue;
        bt.caidos[f.id] = 1;
        const vivos = bt.inimigos.filter((i) => i.vida > 0 && !i.fugiu && pctSaque(i));
        if (!vivos.length || !RPG.banco) continue;
        const i = vivos[Math.floor(Math.random() * vivos.length)];
        const pct = pctSaque(i);
        const n = RPG.banco.perder(f, Math.floor(((f.ouro || 0) * pct) / 100), `levado por ${i.nome} em batalha`);
        if (n > 0) {
          (i.levou = i.levou || []).push({ fid: f.id, n });
          logar(`🗡️ ${i.nome} leva ${n} ${RPG.moeda().nl} de ${f.nome} (${pct}% do bolso)! Derrote-o para recuperar.`, 'dano');
        }
      }
    }
    const jogCaidoF = (f) => {
      const v = vidaDe(f);
      return !!v && v.marcados <= 0;
    };

    const montarJog = (f) => {
      const ini = B.iniciativaDe(f);
      return { tipo: 'jog', id: f.id, f, ini: ini.valor, iniTxt: ini.texto, sorte: B.sorteDe(f), nome: f.nome, imagem: f.imagem, caido: jogCaidoF(f) };
    };
    const montarIni = (i) => {
      const e = RPG.wiki.achaEntrada(i.ref);
      const cr = e && e.criatura ? e.criatura : null;
      const ini = cr ? B.iniciativaCriatura(cr, i.efeitos) : { valor: null, texto: '—' };
      return { tipo: 'ini', id: i.id, i, e, cr, ini: ini.valor, iniTxt: ini.texto, sorte: 0, nome: i.nome, imagem: cr ? cr.imagem || e.imagem : '', imagemFx: cr ? (cr.imagem ? cr.imagemFx : e.imagemFx) : null, caido: i.vida <= 0 };
    };

    const jogadores = ordenar(camp.grupo.map(montarJog));
    const inimigos = ordenar(bt.inimigos.map(montarIni));
    for (const j of camp.grupo) B.recalcularVida(j) && salvar();

    const jog = jogadores.find((x) => x.id === bt.selJog) || jogadores.find((x) => !x.caido) || jogadores[0] || null;
    const ini = inimigos.find((x) => x.id === bt.selIni) || inimigos.find((x) => !x.caido) || inimigos[0] || null;
    const jogCaido = !!jog && jog.caido;
    const iniCaido = !!ini && ini.caido;
    const todosJogCaidos = jogadores.length > 0 && jogadores.every((x) => x.caido);
    const todosIniCaidos = inimigos.length > 0 && inimigos.every((x) => x.caido);
    const outrosJog = jogadores.filter((x) => jog && x.id !== jog.id && !x.caido);
    const fim = todosJogCaidos || todosIniCaidos;
    const podeAgir = !ocupado && !!jog && !!ini && !!ini.cr && !jogCaido && !iniCaido && !fim;

    // ---------- dano ----------
    // devolve { arm, vida } realmente perdidos
    // 🧸 Duplo de Pano: toma de graça o primeiro golpe que derrubaria quem o tem (e se rasga)
    function duploToma(efs, total, n) {
      const e = n > 0 && n >= total ? efs.find((x) => x.cond && x.tipo === 'Duplo de Pano') : null;
      if (e) efs.splice(efs.indexOf(e), 1);
      return !!e;
    }
    function danoNoJogador(f, n) {
      const v = vidaDe(f);
      const bar = B.absorverBarreira(f.efeitos || (f.efeitos = []), n);
      n -= bar;
      if (v && duploToma(f.efeitos, v.marcados + ((v.extra && v.extra.marcados) || 0), n)) return logar(`🧸 O Duplo de Pano de ${f.nome} toma o golpe e se rasga!`, 'info'), { arm: 0, vida: 0, bar };
      // 🪢 Elo protetor: parte do golpe vai para um aliado invocado
      const pctE = B.somaMod(f.efeitos || [], 'Elo protetor');
      const alE = pctE > 0 && n > 0 && !eloAtivo ? (bt.aliados || []).find((a) => a.vida > 0) : null;
      if (alE) {
        const parte = Math.floor((n * pctE) / 100);
        if (parte > 0) {
          n -= parte;
          eloAtivo = true;
          const ra = danoNoInimigo(alE, parte);
          eloAtivo = false;
          logar(`🪢 O elo de ${f.nome} passa ${parte} de dano a ${alE.nome}: ${ra.vida + ra.arm} perdidos.`, 'dano');
          if (alE.vida <= 0) logar(`${alE.nome} caiu!`, 'caiu');
        }
      }
      let arm = 0;
      if (v && v.extra && v.extra.marcados > 0 && n > 0) (arm = Math.min(n, v.extra.marcados)), (v.extra.marcados -= arm);
      const resto = n - arm;
      const antes = v ? v.marcados : 0;
      if (v) v.marcados = Math.max(0, v.marcados - resto);
      // 🗿 Resistir até o fim: não cai a 0
      if (v && v.marcados <= 0 && antes > 0 && (f.efeitos || []).some((x) => x.cond && x.tipo === 'Resistir até o fim')) v.marcados = 1;
      // 🐾 recurso que salva da morte (Sete Vidas): gasta uma carga e fica de pé com 1 de Vida
      if (v && v.marcados <= 0 && antes > 0) {
        const sv = B.salvarDaMorte(f);
        if (sv) (v.marcados = 1), logar(`🐾 ${f.nome} cai de pé! (${sv})`, 'info');
      }
      return { arm, vida: antes - (v ? v.marcados : 0), bar };
    }
    let eloAtivo = false;
    function danoNoInimigo(i, n) {
      const bar = B.absorverBarreira(i.efeitos || (i.efeitos = []), n);
      n -= bar;
      if (duploToma(i.efeitos, i.vida + i.arm, n)) return logar(`🧸 O Duplo de Pano de ${(inimigos.find((x) => x.i === i) || {}).nome || i.nome || 'um inimigo'} toma o golpe e se rasga!`, 'info'), { arm: 0, vida: 0, bar };
      const arm = Math.min(n, i.arm);
      i.arm -= arm;
      let vida = Math.min(n - arm, i.vida);
      i.vida -= vida;
      if (i.vida <= 0 && vida > 0 && (i.efeitos || []).some((x) => x.cond && x.tipo === 'Resistir até o fim')) (i.vida = 1), vida--;
      // 🔗 Elo de dano: parte do que este inimigo sofreu também atinge os outros (sem repetir em cadeia)
      if (!eloAtivo && arm + vida > 0) {
        const pct = B.somaMod(i.efeitos || [], 'Elo de dano');
        const outros = pct > 0 ? inimigos.filter((x) => x.i !== i && !x.caido && x.i.vida > 0) : [];
        const parte = Math.floor(((arm + vida) * pct) / 100);
        if (parte > 0 && outros.length) {
          eloAtivo = true;
          const dono = inimigos.find((x) => x.i === i);
          for (const o of outros) {
            const rr = danoNoInimigo(o.i, parte);
            logar(`🔗 O elo de ${dono ? dono.nome : 'um inimigo'} repassa ${parte} de dano a ${o.nome}: ${rr.vida + rr.arm} perdidos.`, 'dano');
            if (o.i.vida <= 0) logar(`${o.nome} caiu!`, 'caiu');
          }
          eloAtivo = false;
        }
      }
      return { arm, vida, bar };
    }
    // ---------- recursos (Fúria, Autodestruição, Ganhar recurso) ----------
    const maxVidaIni = (x) => {
      const ent = x.ref ? RPG.wiki.achaEntrada(x.ref) : null;
      return (ent && ent.criatura && ent.criatura.vida) || x.vida;
    };
    const crDe = (x) => {
      const ent = x.ref ? RPG.wiki.achaEntrada(x.ref) : null;
      return ent && ent.criatura;
    };
    function darEfeito(lista, nome, tipo, valor) {
      const ja = lista.find((e) => e.cond && e.tipo === tipo && e.nome === nome);
      if (ja) ja.valor += valor;
      else lista.push({ id: uid(), nome, tipo, valor, cond: true, dur: 'rodadas', restam: 999 });
    }
    // 🤝 aliados invocados pelo jogador: lutam do seu lado (atacam no fim da rodada) e podem receber golpes no seu lugar
    const MAX_ALIADOS = 4;
    function invocarAliado(ent, porQuem, rodadas) {
      bt.aliados = bt.aliados || [];
      if (!ent || !ent.criatura) return logar(`${porQuem} tenta invocar um aliado, mas ninguém responde.`, 'info');
      if (bt.aliados.filter((v) => v.vida > 0).length >= MAX_ALIADOS) return logar(`${porQuem} não consegue invocar ${ent.nome}: o grupo de aliados está cheio!`, 'info');
      const mesmos = bt.aliados.filter((v) => v.ref === ent.id).length;
      bt.aliados.push({ id: uid(), ref: ent.id, nome: ent.nome + (mesmos ? ' ' + (mesmos + 1) : ''), vida: ent.criatura.vida, arm: ent.criatura.armadura || 0, restam: rodadas > 0 ? rodadas : 0, efeitos: [] });
      logar(`🤝 ${porQuem} invoca ${ent.nome}: ele luta ao seu lado!`, 'troca');
    }
    function aliadosAgem(alvoI) {
      for (const al of (bt.aliados || []).filter((v) => v.vida > 0)) {
        const ent = RPG.wiki.achaEntrada(al.ref);
        const ataques = ent && ent.criatura ? ent.criatura.ataques.filter((a) => a.tipo !== 'defesa' && B.danoExpr(a.campos)) : [];
        if (alvoI && alvoI.vida > 0 && ataques.length) {
          const at = ataques[Math.floor(Math.random() * ataques.length)];
          const rd = B.rolarExpr(B.danoExpr(at.campos));
          const mod = -B.somaMod(alvoI.efeitos || [], 'Redução de dano') + B.somaMod(alvoI.efeitos || [], 'Marcado');
          const fin = Math.max(0, rd.total + mod);
          const r = danoNoInimigo(alvoI, fin);
          logar(`🤝 ${al.nome} usa ${at.nome || 'um ataque'} em ${(inimigos.find((x) => x.i === alvoI) || {}).nome || 'o inimigo'}${rd.texto ? ` (${rd.texto})` : ''} e causa ${fin} de dano: ${r.vida + r.arm} perdidos.`, 'dano');
          if (alvoI.vida <= 0) logar(`${(inimigos.find((x) => x.i === alvoI) || {}).nome || 'O inimigo'} caiu!`, 'caiu');
        }
        if (al.restam > 0 && --al.restam === 0) {
          al.vida = 0;
          logar(`🤝 ${al.nome} se desfaz.`, 'info');
        }
      }
    }
    // reforços: uma criatura da Wiki entra na batalha (não dá butim nem loot)
    const MAX_INIM = 6;
    function invocarCriatura(ent, porQuem) {
      if (!ent || !ent.criatura) {
        logar(`${porQuem} tenta chamar reforços, mas ninguém responde.`, 'info');
        return false;
      }
      if (bt.inimigos.filter((v) => v.vida > 0).length >= MAX_INIM) {
        logar(`${porQuem} tenta chamar ${ent.nome}, mas não há mais espaço no campo!`, 'info');
        return false;
      }
      const mesmos = bt.inimigos.filter((v) => v.ref === ent.id).length;
      bt.inimigos.push({ id: uid(), ref: ent.id, nome: ent.nome + (mesmos ? ' ' + (mesmos + 1) : ''), vida: ent.criatura.vida, arm: ent.criatura.armadura || 0, saqueado: true });
      logar(`📣 ${porQuem} chama reforços: ${ent.nome} entra na batalha!`, 'troca');
      return true;
    }
    // habilidades passivas das criaturas: Enfurecer (Vida baixa) e Última cartada (ao cair)
    function passivasIni(J) {
      for (const x of bt.inimigos) {
        const cr = crDe(x);
        if (!cr) continue;
        if (x.vida > 0 && cr.furia && !x.furia && (x.vida / Math.max(1, maxVidaIni(x))) * 100 <= cr.furia.abaixo) {
          x.furia = true;
          x.efeitos = x.efeitos || [];
          const txt = [];
          if (cr.furia.dano > 0) (darEfeito(x.efeitos, 'Enfurecida', 'Aumento de dano', cr.furia.dano), txt.push(`+${cr.furia.dano} de dano`));
          if (cr.furia.ini > 0) (darEfeito(x.efeitos, 'Enfurecida', 'Bônus de Iniciativa', cr.furia.ini), txt.push(`+${cr.furia.ini} de Iniciativa`));
          logar(`😡 ${x.nome} se enfurece!${txt.length ? ' (' + txt.join(', ') + ')' : ''}`, 'info');
        }
        if (x.vida <= 0 && !x.fugiu && !x.ultimaFeita && cr.ultima) {
          x.ultimaFeita = true;
          const u = cr.ultima;
          logar(`☠️ ${x.nome} usa a Última cartada!`, 'dano');
          if (u.tipo === 'invocar') invocarCriatura(RPG.wiki.achaEntrada(u.ref), x.nome);
          else if (J && J.f && !jogCaidoF(J.f)) {
            if (u.tipo === 'dano') {
              const d = B.rolarExpr(u.dano);
              const r = danoNoJogador(J.f, d.total);
              logar(`💣 ${J.nome} sofre ${d.total} de dano${r.bar ? ` (a barreira absorveu ${r.bar})` : ''}.`, 'dano');
              if (jogCaidoF(J.f) && !ressuscitarJog(J.f)) logar(`${J.nome} caiu!`, 'caiu');
            } else {
              const lista = J.f.efeitos || (J.f.efeitos = []);
              const inf = B.infoCond(u.cond);
              const elem3 = B.imuneCond(B.fraquezasDaFicha(J.f), u.cond);
              if (elem3) logar(`🧿 ${J.nome} é imune a ${elem3}: ${u.cond} não pega!`, 'info');
              else if (inf && inf.pas && lista.some((e) => e.cond && e.tipo === 'Imunidade' && (!e.contra || e.contra === 'todas' || e.contra === u.cond))) logar(`🧿 ${J.nome} é imune a ${u.cond}!`, 'info');
              else if (inf) {
                B.aplicarCondicao(lista, { tipo: u.cond, valor: u.valor, rodadas: u.rodadas });
                logar(inf.pas ? `${J.nome} ficou ${inf.pas}! ${inf.ic}` : `${J.nome} ganhou ${inf.ic} ${inf.nome}!`, 'info');
              }
            }
          }
        }
      }
    }
    // ganha N de um recurso; devolve o texto para o registro
    function ganharRecurso(t, recurso, n) {
      const rec = norm(recurso);
      const jog1 = t.lado === 'jog';
      const lista = jog1 ? t.f.efeitos || (t.f.efeitos = []) : t.i.efeitos || (t.i.efeitos = []);
      if (rec === 'vida') {
        if (jog1) {
          const v = vidaDe(t.f);
          if (!v) return '';
          const a = v.marcados;
          v.marcados = Math.min(v.total, a + n);
          return `${t.nome} recupera ${v.marcados - a} de Vida.`;
        }
        const a = t.i.vida;
        t.i.vida = Math.min(maxVidaIni(t.i), a + n);
        return `${t.nome} recupera ${t.i.vida - a} de Vida.`;
      }
      if (rec === 'armadura') {
        if (n <= 0) return '';
        darEfeito(lista, 'Armadura ganha', 'Armadura temporária', n);
        if (jog1) {
          const v = vidaDe(t.f);
          if (v && v.extra) (v.extra.total += n), (v.extra.marcados += n);
        } else t.i.arm += n;
        return `${t.nome} ganha +${n} de Armadura (até o fim da batalha).`;
      }
      if (rec === 'iniciativa') {
        if (n <= 0) return '';
        darEfeito(lista, 'Iniciativa ganha', 'Bônus de Iniciativa', n);
        return `${t.nome} ganha +${n} de Iniciativa (até o fim da batalha).`;
      }
      if (rec === 'furia') {
        if (n <= 0) return '';
        darEfeito(lista, 'Fúria', 'Aumento de dano', n);
        darEfeito(lista, 'Fúria', 'Redução de dano', -n);
        return `${t.nome} entra em Fúria! 😡 (+${n} de dano, leva ${n} a mais)`;
      }
      if (rec === 'autodestruicao') {
        const cr = !jog1 && crDe(t.i);
        if (!cr || !cr.autodest) return `${t.nome} não tem Autodestruição.`;
        t.i.auto = Math.min(cr.autodest.caixas, (t.i.auto || 0) + n);
        return `${t.nome} acumula Autodestruição (${t.i.auto}/${cr.autodest.caixas}).`;
      }
      if (jog1) {
        const bl = B.blocoRecurso(t.f, recurso);
        if (!bl) return `${t.nome} não tem o recurso "${recurso}".`;
        bl.marcados = Math.min(bl.total, bl.marcados + n);
        return `${t.nome} ganha +${n} de ${bl.titulo}.`;
      }
      return '';
    }
    // criatura com todas as caixas de Autodestruição: sacrifica-se e machuca quem está em campo
    function detonar(x, J) {
      const cr = crDe(x);
      if (!cr || !cr.autodest || x.vida <= 0 || (x.auto || 0) < cr.autodest.caixas) return false;
      const d = B.rolarExpr(cr.autodest.dano);
      x.vida = 0;
      x.auto = 0;
      const r = J && J.f ? danoNoJogador(J.f, d.total) : { arm: 0, vida: 0, bar: 0 };
      logar(`💥 ${x.nome} se autodestrói${J ? ' em ' + J.nome : ''}${d.texto ? ` (${d.texto})` : ''} e ${textoDano(r, d.total, 0)}.`, 'dano');
      logar(`${x.nome} caiu!`, 'caiu');
      if (J && J.f && jogCaidoF(J.f)) {
        if (!ressuscitarJog(J.f)) logar(`${J.nome} caiu!`, 'caiu');
      }
      return true;
    }
    // "Ao eliminar um inimigo": quem derrubou ativa o efeito de todas as suas cartas equipadas
    function aoEliminar(quem, J, I) {
      const cartas = quem === 'jog' ? B.slotsCombate(J.f).map(({ it }) => ({ item: it, campos: it.campos, tipo: 'ataque' })) : acoesIni.map((a) => ({ ...a, tipo: 'ataque' }));
      for (const c of cartas) tentarCondicao(quem, c, J, I, 1, 'eliminar');
    }
    const textoDano = (r, n, red) => (n === 0 ? 'não causa dano' : `causa ${n} de dano${red ? ` (reduzido em ${red})` : ''}${r.bar ? ` (a barreira absorveu ${r.bar})` : ''}${r.arm ? `: ${r.arm} na Armadura` : ''}${r.vida ? `${r.arm ? ' e ' : ': '}${r.vida} na Vida` : ''}`);
    // Ressurreição: quem caiu volta uma vez com N de Vida
    function ressuscitarJog(f) {
      const v = vidaDe(f);
      if (!v || v.marcados > 0) return false;
      const n = B.tirarRessurreicao(f.efeitos || []);
      if (!n) return false;
      v.marcados = Math.max(1, Math.min(v.total, n));
      logar(`${f.nome} volta com ${v.marcados} de Vida! ✨`, 'info');
      return true;
    }
    function ressuscitarIni(x) {
      if (x.vida > 0) return false;
      const n = B.tirarRessurreicao(x.efeitos || []);
      if (!n) return false;
      const ent = x.ref ? RPG.wiki.achaEntrada(x.ref) : null;
      x.vida = Math.max(1, Math.min((ent && ent.criatura && ent.criatura.vida) || n, n));
      logar(`${x.nome} volta com ${x.vida} de Vida! ✨`, 'info');
      return true;
    }

    // ---------- ações ----------
    const acoesJog = jog ? B.slotsCombate(jog.f).map(({ it, tipo }) => ({ id: it.id, nome: it.nome, tipo, efeito: B.ehEfeitoTag(it), especial: B.ehEspecial(it), campos: it.campos, item: it, extra: (it.campos || []).filter((k) => !['dano', 'defesa', 'reducao', 'protecao'].includes(norm(k.rotulo)) && k.valor).map((k) => `${k.rotulo}: ${k.valor}`).join(' · ') })) : [];
    const acoesIni = ini && ini.cr ? ini.cr.ataques.slice(0, 4).map((a) => ({ id: a.id, nome: a.nome, tipo: a.tipo === 'defesa' ? 'defesa' : 'ataque', efeito: a.tipo === 'efeito' || a.tipo === 'invocar' || (a.tipo !== 'defesa' && !B.danoExpr(a.campos)), chance: a.chance, campos: a.campos, condicao: a.condicao, efeitosExtra: a.efeitosExtra, descricao: a.descricao, imagem: a.imagem || '', imagemFx: a.imagemFx, ataque: a, extra: '', invoca: a.invoca, prep: a.prep })) : [];

    // a criatura sorteia a ação pela chance %
    function sortearAcaoIni() {
      if (!acoesIni.length) return null;
      const soma = acoesIni.reduce((t, a) => t + a.chance, 0);
      if (soma <= 0) return acoesIni[Math.floor(Math.random() * acoesIni.length)];
      let r = Math.random() * soma;
      for (const a of acoesIni) if ((r -= a.chance) < 0) return a;
      return acoesIni[acoesIni.length - 1];
    }
    // 🪆 Controle: enquanto o efeito dura, o jogador escolhe a ação da criatura e em quem ela bate
    const iniControlada = () => !!ini && (ini.i.efeitos || []).some((x) => x.cond && x.tipo === 'Controle');
    function escolherAcaoControlada() {
      return new Promise((res) => {
        const outros = inimigos.filter((x) => x.id !== ini.id && !x.caido);
        let alvoId = outros.length ? outros[0].id : '';
        let pronto = false;
        const fim = (v) => {
          if (pronto) return;
          pronto = true;
          res(v);
        };
        const seletor = h('select', { onChange: (ev) => (alvoId = ev.target.value) }, ...outros.map((x) => h('option', { value: x.id }, x.nome)), h('option', { value: '' }, 'Ele mesmo (se golpeia)'));
        const tipoTxt = (a) => (a.tipo === 'defesa' ? 'Defesa' : a.efeito ? 'Efeito' : 'Ataque');
        const cartas = acoesIni.map((a) => {
          const pode = a.tipo === 'defesa' || (!a.efeito && !!B.danoExpr(a.campos));
          return h('button', { type: 'button', class: 'btn ctl-acao' + (pode ? '' : ' ctl-nao'), disabled: !pode, title: pode ? '' : 'Esta ação não pode ser comandada.', onClick: () => { fim({ ...a, _controle: { alvoId: a.tipo === 'defesa' ? '' : alvoId } }); fechaModal(); } },
            h('b', {}, a.nome || 'Ação'), h('small', {}, tipoTxt(a) + (B.danoExpr(a.campos) ? ' · ' + B.danoExpr(a.campos) : '')));
        });
        const fechaModal = RPG.modal({
          titulo: `🪆 Você comanda ${ini.nome}`,
          classe: 'ctl-modal',
          corpo: h('div', { class: 'ctl-corpo' },
            h('p', {}, 'Escolha a ação dele nesta rodada. Ataques batem em quem você escolher abaixo; defesas protegem ele mesmo.'),
            h('label', { class: 'ctl-alvo' }, 'Ataca: ', seletor),
            h('div', { class: 'ctl-lista' }, ...cartas)),
          botoes: [{ texto: '🎲 Deixar que ele aja sozinho (vai atacar você)', onClick: () => fim(null) }],
          aoFechar: () => fim(null),
        });
      });
    }
    async function acaoDaCriatura() {
      if (iniControlada()) {
        const e = await escolherAcaoControlada();
        if (e) return e;
      }
      return sortearAcaoIni();
    }
    const iniQuerTrocar = () => {
      if (!ini || !ini.cr) return null;
      if (iniControlada()) return null; // sob controle: não recua por conta própria
      if ((ini.i.efeitos || []).some((x) => x.cond && x.tipo === 'Agarrado')) return null; // agarrada: não consegue recuar
      const vivos = inimigos.filter((x) => x.id !== ini.id && !x.caido);
      if (!vivos.length) return null;
      const baixa = ini.i.vida <= Math.max(1, Math.ceil(ini.cr.vida * 0.3));
      return baixa && Math.random() < 0.5 ? vivos[Math.floor(Math.random() * vivos.length)] : null;
    };

    // ---------- janela de detalhes do "?" (igual à entrada da Wiki) ----------
    function cartaoDetalhe(x) {
      const chip = (txt, cls) => h('span', { class: cls }, txt);
      let nome, tag, peso, pericia, campos, bonus, descricao, imagem, extra;
      if (x.item) {
        const e = B.entradaWiki(x.item);
        const d = e || x.item;
        nome = d.nome; tag = d.tag || x.item.tag; peso = d.peso; pericia = null; campos = d.campos || []; bonus = d.bonus; descricao = (e && e.descricao) || '';
        imagem = B.imagemDoItem(x.item);
      } else {
        const a = x.ataque || {};
        nome = a.nome; tag = x.tipo === 'defesa' ? 'Defesa' : x.efeito ? 'Efeito' : 'Ataque'; campos = a.campos || []; descricao = a.descricao || ''; imagem = a.imagem || (ini && ini.imagem);
        extra = chip(`Chance ${x.chance}%`, 'peso-chip');
      }
      const efeitosLista = x.item ? B.efeitosExtraDe(x.item) : [...(x.condicao ? [x.condicao] : []), ...(x.efeitosExtra || [])];
      let custosLista = [];
      try { if (x.item) { const st = B.estadoCustos(jog.f, x.item); custosLista = st && st.itens ? st.itens : []; } } catch (err) { custosLista = []; }
      const passivaX = x.item ? B.ehPassiva(x.item) : false;
      const corpo = [
        h('div', { class: 'we-topo' }, h('h3', {}, nome || 'Sem nome'), tag ? chip(tag, 'tag-chip') : null, pericia ? chip('Perícia Chave: ' + pericia, 'at-badge') : null, peso > 0 ? chip('Peso ' + String(peso).replace('.', ','), 'peso-chip') : null, extra || null),
        campos.length ? h('div', { class: 'we-campos' }, campos.map((k) => h('div', { class: 'at-campo' }, h('span', { class: 'at-rot' }, k.rotulo), h('span', {}, RPG.comBaloes(k.valor))))) : null,
        RPG.bonusAberto(bonus),
        descricao ? h('p', { class: 'we-desc' }, descricao) : null,
        efeitosLista.length ? h('div', { class: 'det-sec' }, h('h4', {}, 'Efeitos'), ...efeitosLista.map((cd) => h('div', { class: 'det-efeito' }, h('span', { class: 'det-ef-ic' }, (B.infoCond(cd.tipo) || { ic: '❔' }).ic), h('div', {}, h('strong', {}, (B.infoCond(cd.tipo) || { nome: String(cd.tipo) }).nome), h('small', {}, RPG.efeitosJanela.resumo(cd, { semNome: true })))))) : null,
        custosLista.length ? h('div', { class: 'det-sec' }, h('h4', {}, 'Custo'), h('div', { class: 'det-custos' }, ...custosLista.map((c) => h('span', { class: 'custo-chip' + (c.ok ? '' : ' falta'), title: c.ok ? '' : c.motivo || '' }, c.txt)))) : null,
        passivaX ? h('p', { class: 'det-passiva' }, 'Passiva: funciona sozinha, não precisa ser usada.') : null,
      ];
      return imagem
        ? h('article', { class: 'wiki-entrada com-arte bat-detalhe' }, h('img', { class: 'we-arte', src: imagem, alt: '' }), h('div', { class: 'we-corpo' }, corpo))
        : h('article', { class: 'wiki-entrada bat-detalhe' }, corpo);
    }
    function ligarAjuda(el, x) {
      const abrir = () => {
        fecharAjuda();
        const c = cartaoDetalhe(x);
        document.body.append(c);
        const r = el.getBoundingClientRect();
        const w = c.offsetWidth, hh = c.offsetHeight;
        let left = r.right + 10;
        if (left + w > window.innerWidth - 8) left = Math.max(8, r.left - w - 10);
        const top = Math.max(8, Math.min(r.top - 8, window.innerHeight - hh - 8));
        c.style.left = left + 'px';
        c.style.top = top + 'px';
        janelaAjuda = c;
      };
      el.addEventListener('mouseenter', abrir);
      el.addEventListener('mouseleave', fecharAjuda);
      el.addEventListener('focus', abrir);
      el.addEventListener('blur', fecharAjuda);
      el.addEventListener('click', (ev) => (ev.stopPropagation(), janelaAjuda ? fecharAjuda() : abrir()));
    }

    // ---------- animação ----------
    const imagemDe = (lado) => container.querySelector(`.bat-janela[data-lado="${lado}"] .bat-imagem`);
    const reiniciar = (el, classe) => {
      if (!el) return;
      el.classList.remove(classe);
      void el.offsetWidth; // força o navegador a recomeçar a animação
      el.classList.add(classe);
      setTimeout(() => el.classList.remove(classe), 1200);
    };
    // troca em combate: quem sai desliza para fora; quem entra desliza para dentro
    const corpoDe = (lado) => container.querySelector(`.bat-janela[data-lado="${lado}"] .bat-corpo`);
    async function saida(lado) {
      if (semMovimento() || !naTela()) return;
      const el = corpoDe(lado);
      if (!el) return;
      el.classList.add('anim-sai-' + lado);
      await dormir(650);
    }
    const entrada = (lado) => {
      if (semMovimento() || !naTela()) return;
      reiniciar(corpoDe(lado), 'anim-entra-' + lado);
    };
    // contra-ataque: o defensor avança (efeito azul), a linha do histórico aparece e o atacante treme com faíscas de volta
    async function animarContra(defensor, atacante, dano, idx) {
      const eu = imagemDe(defensor);
      if (!eu) return;
      const faixa = h('span', { class: 'bat-faixa-contra' }, '↩ CONTRA-ATAQUE');
      eu.append(faixa);
      setTimeout(() => faixa.remove(), 1400);
      if (RPG.som) RPG.som.tocar('golpe');
      reiniciar(eu, 'anim-contra-' + defensor);
      if (RPG.particulas) RPG.particulas.tocar(eu, 'contra', { dir: defensor === 'jog' ? 1 : -1 });
      await dormir(T_ACAO * 0.6);
      await revelarAte(idx + 1, false);
      if (!naTela()) return;
      const el = imagemDe(atacante);
      reiniciar(el, 'anim-treme-contra');
      if (RPG.particulas) RPG.particulas.tocar(el, 'contra', { dir: atacante === 'jog' ? -1 : 1 });
      numeroFlutuante(atacante, '↩ −' + dano, 'contra');
      await dormir(T_IMPACTO);
    }
    // 1.83: o logo do "Efeito visual" aparece e some sobre a imagem de quem recebeu o efeito
    function mostrarVisual(lado, v, tipo) {
      const el = imagemDe(lado);
      if (!el || !RPG.efeitosJanela) return;
      const pop = h('div', { class: 'fxv-pop', 'aria-hidden': 'true' }, RPG.efeitosJanela.visualEl(v, (B.infoCond(tipo) || {}).ic));
      el.append(pop);
      setTimeout(() => pop.remove(), 1900);
    }
    // 1.84: quando a armadura se perde, uma "capa" escura quebra em cacos sobre a imagem
    function quebrarArmadura(lado) {
      const el = imagemDe(lado);
      if (!el) return;
      const N = 9;
      const pts = Array.from({ length: N }, (_, k) => { const a = (k / N) * Math.PI * 2 + 0.3; return [50 + 75 * Math.cos(a), 50 + 75 * Math.sin(a), a]; });
      const cacos = pts.map((p, k) => {
        const q = pts[(k + 1) % N];
        const m = (p[2] + q[2]) / 2;
        const c = h('span', { class: 'quebra-caco', style: `clip-path:polygon(50% 50%, ${p[0]}% ${p[1]}%, ${q[0]}% ${q[1]}%);--dx:${(Math.cos(m) * 34).toFixed(1)}px;--dy:${(Math.sin(m) * 34 + 18).toFixed(1)}px;--rot:${((k % 2 ? 1 : -1) * (6 + k * 2))}deg;animation-delay:${(0.45 + (k % 3) * 0.06).toFixed(2)}s` });
        return c;
      });
      const q = h('div', { class: 'bat-quebra', 'aria-hidden': 'true' }, ...cacos);
      el.append(q);
      setTimeout(() => q.remove(), 2200);
    }
    // 1.84: bônus de dano (efeitos ativos): "3 +2 = 5" aparece depois que o dado para
    function mostrarSomaDano(base, bonus, total) {
      const q = h('div', { class: 'soma-dano', 'aria-hidden': 'true' }, h('span', { class: 'sd-base' }, String(base)), h('span', { class: 'sd-bonus ' + (bonus > 0 ? 'mais' : 'menos') }, (bonus > 0 ? '+' : '−') + Math.abs(bonus)), h('span', { class: 'sd-total' }, '= ' + total));
      document.body.append(q);
      setTimeout(() => q.remove(), 2100);
    }
    function numeroFlutuante(lado, texto, cor) {
      const el = imagemDe(lado);
      if (!el) return;
      const n = h('span', { class: 'bat-flutua ' + cor }, texto);
      el.append(n);
      setTimeout(() => n.remove(), 2300);
    }

    // Armadura própria da criatura (sem os bônus temporários)
    const armBase = (x) => {
      const ent = x.ref ? RPG.wiki.achaEntrada(x.ref) : null;
      return (ent && ent.criatura && ent.criatura.armadura) || 0;
    };
    // o que a criatura derruba ao cair: cada item tem sua chance, ou no máximo 1 item (sorteado pelas chances)
    function sortearLoot(i, quem) {
      const ent = i.ref ? RPG.wiki.achaEntrada(i.ref) : null;
      const cr = ent && ent.criatura;
      const lista = ((cr && cr.loot) || []).filter((l) => !(i.roubados || []).includes(l.ref));
      if (!lista.length) return;
      let caiu = [];
      if (cr.lootModo === 'um') {
        const r = Math.random() * Math.max(100, lista.reduce((a, l) => a + l.chance, 0));
        let acc = 0;
        for (const l of lista) {
          acc += l.chance;
          if (r < acc) {
            caiu = [l];
            break;
          }
        }
      } else caiu = lista.filter((l) => Math.random() * 100 < l.chance);
      for (const l of caiu) {
        const item = RPG.wiki.achaEntrada(l.ref);
        if (item && RPG.eventos.darItem(quem, item)) {
          logar(`Loot: ${item.nome} (de ${i.nome}) vai para ${quem.nome}. 🎁`, 'vitoria');
          (bt.butim = bt.butim || []).push({ nome: item.nome, de: i.nome, imagem: B.imagemDoItem(item) || item.imagem || '' });
        }
      }
    }
    // ---------- condições (Veneno etc.) ----------
    const efeitosDoLado = (lado, J, I) => (lado === 'jog' ? J.f.efeitos || (J.f.efeitos = []) : I.i.efeitos || (I.i.efeitos = []));
    function tentarCondicao(quem, acao, J, I, final, fase) {
      fase = fase || 'usar';
      const semDano = !B.danoExpr(acao.campos);
      // contadores: sobem ao usar / ao acertar (fase 'usar') ou a cada rodada (fase 'fim'); ao chegar em n o efeito dispara
      const dono = quem === 'jog' ? J.f : I.i;
      const base = B.baseContagem(acao);
      const fontes = (quem === 'jog' ? (acao.item ? B.efeitosExtraDe(acao.item) : []) : [...(acao.condicao ? [acao.condicao] : []), ...(acao.efeitosExtra || [])]).map((cd, ix) => ({ ...cd, _ix: ix }));
      const dispararDepois = [];
      const cds = fontes
        .filter((cd) => {
          if (!cd.contador) return (cd.quando || 'usar') === fase;
          const sobe = cd.contador.sobe;
          dono.contagem = dono.contagem || {};
          const k = base + ':' + cd._ix;
          // contador "a cada rodada": começa a contar só depois que a habilidade é usada (armada)
          if (sobe === 'rodada' && fase === 'usar') {
            if ((dono.contagem[k] || 0) >= 0 && !dono.contagem[k + 'a']) {
              dono.contagem[k] = 0;
              dono.contagem[k + 'a'] = 1;
              logar(`🔢 ${acao.nome}: armada! (0/${cd.contador.n})`, 'info');
            }
            return false;
          }
          if (sobe === 'rodada' && !dono.contagem[k + 'a']) return false;
          const sobeAgora = sobe === 'rodada' ? fase === 'fim' : fase === 'usar' && (sobe === 'usar' || (sobe === 'acertar' && final > 0));
          if (!sobeAgora) return false;
          const atual = dono.contagem[k] || 0;
          if (atual < 0) return false;
          const novo = atual + 1;
          if (novo < cd.contador.n) {
            dono.contagem[k] = novo;
            logar(`🔢 ${acao.nome}: contador ${novo}/${cd.contador.n}`, 'info');
            return false;
          }
          dispararDepois.push([k, cd.contador.depois]);
          logar(`🔢 ${acao.nome}: contadores completos (${cd.contador.n}/${cd.contador.n})!`, 'info');
          return true;
        })
        .map((cd) => (cd.tipo === 'Ganhar recurso' && !cd.alvo ? { ...cd, alvo: 'eu' } : cd))
        .map((cd) => (cd.quadro ? { ...cd, fonte: acao.id } : cd));
      dispararDepois.forEach(([k, depois]) => (dono.contagem[k] = depois === 'acabar' ? -1 : 0));
      const jogs = () => camp.grupo.filter((f) => !jogCaidoF(f)).map((f) => ({ lado: 'jog', f, nome: f.nome }));
      const inis = () => bt.inimigos.filter((x) => x.vida > 0).map((x) => ({ lado: 'ini', i: x, nome: x.nome }));
      const meu = () => (quem === 'jog' ? [{ lado: 'jog', f: J.f, nome: J.nome }] : [{ lado: 'ini', i: I.i, nome: I.nome }]);
      const dele = () => (quem === 'jog' ? [{ lado: 'ini', i: I.i, nome: I.nome }] : [{ lado: 'jog', f: J.f, nome: J.nome }]);
      // efeitos instantâneos (dano, cura, sangria, antídoto, corroer armadura)
      const INSTANTANEOS = ['Dano imediato', 'Cura imediata', 'Sangria vampírica', 'Antídoto', 'Corroer armadura', 'Drenar armadura', 'Drenar iniciativa', 'Roubar ouro', 'Roubar item', 'Drenar recurso'];
      function instantaneo(cd, t) {
        const n = Math.max(0, B.rolarExpr(String(cd.valor == null ? 0 : cd.valor)).total);
        const ehJog = t.lado === 'jog';
        const euT = quem === 'jog' ? { lado: 'jog', f: J.f, nome: J.nome } : { lado: 'ini', i: I.i, nome: I.nome };
        const lista = ehJog ? t.f.efeitos || (t.f.efeitos = []) : t.i.efeitos || (t.i.efeitos = []);
        const fim = () => {
          if (!(ehJog ? jogCaidoF(t.f) : t.i.vida <= 0)) return;
          if (ehJog ? ressuscitarJog(t.f) : ressuscitarIni(t.i)) return;
          logar(`${t.nome} caiu!`, 'caiu');
        };
        if (cd.tipo === 'Dano imediato') {
          const r = ehJog ? danoNoJogador(t.f, n) : danoNoInimigo(t.i, n);
          logar(`💥 ${t.nome} sofre ${n} de dano${r.bar ? ` (a barreira absorveu ${r.bar})` : ''}.`, 'dano');
          fim();
        } else if (cd.tipo === 'Cura imediata') {
          const msg = ganharRecurso(t, 'vida', n);
          if (msg) logar('💖 ' + msg, 'info');
        } else if (cd.tipo === 'Sangria vampírica') {
          let real = 0;
          if (ehJog) {
            const v = vidaDe(t.f);
            if (v) (real = Math.min(n, v.marcados)), (v.marcados -= real);
          } else (real = Math.min(n, t.i.vida)), (t.i.vida -= real);
          logar(`🧛 ${euT.nome} suga ${real} de Vida de ${t.nome}.`, 'dano');
          if (real > 0) {
            const msg = ganharRecurso(euT, 'vida', real);
            if (msg) logar('🧛 ' + msg, 'info');
          }
          fim();
        } else if (cd.tipo === 'Antídoto') {
          const antes = lista.length;
          for (let i = lista.length - 1; i >= 0; i--) {
            const x = lista[i];
            const inf = x.cond && B.CONDICOES[x.tipo];
            if (inf && (inf.pas || x.tipo === 'Dano por rodada')) lista.splice(i, 1);
          }
          logar(lista.length < antes ? `💊 ${t.nome} foi curado de ${antes - lista.length} condição(ões) ruim(ns).` : `💊 ${t.nome} não tinha nenhuma condição ruim.`, 'info');
        } else if (cd.tipo === 'Drenar armadura') {
          let tirou = 0;
          if (ehJog) {
            const v = vidaDe(t.f);
            if (v && v.extra) (tirou = Math.min(n, v.extra.marcados)), (v.extra.marcados -= tirou);
          } else (tirou = Math.min(n, t.i.arm)), (t.i.arm -= tirou);
          logar(`🧲 ${euT.nome} drena ${tirou} de Armadura de ${t.nome}.`, 'dano');
          if (tirou > 0) {
            const msg = ganharRecurso(euT, 'armadura', tirou);
            if (msg) logar('🧲 ' + msg, 'info');
          }
        } else if (cd.tipo === 'Drenar iniciativa') {
          const listaEu = euT.lado === 'jog' ? euT.f.efeitos || (euT.f.efeitos = []) : euT.i.efeitos || (euT.i.efeitos = []);
          B.aplicarCondicao(lista, { tipo: 'Bônus de Iniciativa', valor: -n, rodadas: cd.rodadas }, null, 'Iniciativa drenada');
          B.aplicarCondicao(listaEu, { tipo: 'Bônus de Iniciativa', valor: n, rodadas: cd.rodadas }, null, 'Iniciativa drenada');
          logar(`🌀 ${euT.nome} drena ${n} de Iniciativa de ${t.nome}.`, 'info');
        } else if (cd.tipo === 'Roubar ouro') {
          const ent = !ehJog && t.i.ref ? RPG.wiki.achaEntrada(t.i.ref) : null;
          const total = (ent && ent.criatura && ent.criatura.ouro) || 0;
          const ja = t.i ? t.i.ouroRoubado || 0 : 0;
          const roubo = Math.min(n, Math.max(0, total - ja));
          if (quem !== 'jog' || ehJog || roubo <= 0) return logar(`🪙 ${euT.nome} não encontra ouro para roubar de ${t.nome}.`, 'info');
          t.i.ouroRoubado = ja + roubo;
          RPG.diario.darOuro(euT.f, roubo, 'roubo em batalha');
          logar(`🪙 ${euT.nome} rouba ${roubo} ${RPG.moeda().nl} de ${t.nome}!`, 'info');
        } else if (cd.tipo === 'Roubar item') {
          const ent = !ehJog && t.i.ref ? RPG.wiki.achaEntrada(t.i.ref) : null;
          const lootL = ((ent && ent.criatura && ent.criatura.loot) || []).filter((l) => !(t.i.roubados || []).includes(l.ref));
          if (quem !== 'jog' || ehJog || !lootL.length) return logar(`🎒 ${euT.nome} não encontra nada para roubar de ${t.nome}.`, 'info');
          const l = lootL[Math.floor(Math.random() * lootL.length)];
          const item = RPG.wiki.achaEntrada(l.ref);
          if (item && RPG.eventos.darItem(euT.f, item)) {
            (t.i.roubados = t.i.roubados || []).push(l.ref);
            (bt.butim = bt.butim || []).push({ nome: item.nome, de: t.nome, imagem: B.imagemDoItem(item) || item.imagem || '' });
            logar(`🎒 ${euT.nome} rouba ${item.nome} de ${t.nome}!`, 'info');
          }
        } else if (cd.tipo === 'Drenar recurso') {
          const rec = norm(cd.recurso || '');
          if (['vida', 'armadura', 'iniciativa'].includes(rec)) return logar(`🔋 ${cd.recurso} não dá para drenar assim (use Sangria vampírica, Drenar armadura ou Drenar iniciativa).`, 'info');
          let tirou = 0;
          if (ehJog) {
            const bl = B.blocoRecurso(t.f, cd.recurso);
            if (bl) (tirou = Math.min(n, bl.marcados)), (bl.marcados -= tirou);
          } else if (rec === 'autodestruicao') (tirou = Math.min(n, t.i.auto || 0)), (t.i.auto = (t.i.auto || 0) - tirou);
          logar(tirou > 0 ? `🔋 ${euT.nome} drena ${tirou} de ${cd.recurso} de ${t.nome}.` : `🔋 ${t.nome} não tem ${cd.recurso} para drenar.`, 'dano');
          if (tirou > 0) {
            const msg = ganharRecurso(euT, cd.recurso, tirou);
            if (msg) logar('🔋 ' + msg, 'info');
          }
        } else if (cd.tipo === 'Corroer armadura') {
          let tirou = 0;
          if (ehJog) {
            const v = vidaDe(t.f);
            if (v && v.extra) (tirou = Math.min(n, v.extra.marcados)), (v.extra.marcados -= tirou);
          } else (tirou = Math.min(n, t.i.arm)), (t.i.arm -= tirou);
          logar(`🧪 A armadura de ${t.nome} corrói: −${tirou}.`, 'dano');
        }
      }
      for (const cd of cds) {
        const meuLado = cd.alvo === 'eu' || cd.alvo === 'aliados';
        if (acao.tipo === 'defesa' && !meuLado) continue;
        if (!meuLado && !(final > 0 || semDano)) continue;
        const alvos = cd.alvo === 'eu' ? meu() : cd.alvo === 'aliados' ? (quem === 'jog' ? jogs() : inis()) : cd.alvo === 'inimigos' ? (quem === 'jog' ? inis() : jogs()) : dele();
        for (const t of alvos) {
          if (t.lado === 'jog' ? jogCaidoF(t.f) : t.i.vida <= 0) continue;
          if (!B.sortearChance(cd.chance)) continue;
          if (cd.visual) mostrarVisual(t.lado, cd.visual, cd.tipo);
          if (cd.tipo === 'Ganhar recurso') {
            const msg = ganharRecurso(t, cd.recurso, B.rolarExpr(String(cd.valor)).total);
            if (msg) logar(msg, 'info');
            continue;
          }
          if (cd.tipo === 'Aliado invocado') {
            invocarAliado(RPG.wiki.achaEntrada(cd.contra), quem === 'jog' ? J.nome : I.nome, Number(cd.valor) || 0);
            break;
          }
          if (INSTANTANEOS.includes(cd.tipo)) {
            instantaneo(cd, t);
            continue;
          }
          const inf = B.infoCond(cd.tipo);
          if (!inf) continue;
          const lista = t.lado === 'jog' ? t.f.efeitos || (t.f.efeitos = []) : t.i.efeitos || (t.i.efeitos = []);
          // 🧿 imunidade: bloqueia a condição ruim
          const elem = B.imuneCond(t.lado === 'jog' ? B.fraquezasDaFicha(t.f) : (crDe(t.i) || {}).fraquezas, cd.tipo);
          if (elem) {
            logar(`🧿 ${t.nome} é imune a ${elem}: ${cd.tipo} não pega!`, 'info');
            continue;
          }
          if (inf.pas && lista.some((x) => x.cond && x.tipo === 'Imunidade' && (!x.contra || x.contra === 'todas' || x.contra === cd.tipo))) {
            logar(`🧿 ${t.nome} é imune a ${cd.tipo}!`, 'info');
            continue;
          }
          B.aplicarCondicao(lista, cd, (ef) => {
            if (ef.tipo !== 'Armadura temporária') return;
            if (t.lado === 'jog') {
              const v = vidaDe(t.f);
              if (v && v.extra) (v.extra.total += ef.valor), (v.extra.marcados += ef.valor);
            } else t.i.arm += ef.valor;
          });
          logar(inf.pas ? `${t.nome} ficou ${inf.pas}! ${inf.ic}` : `${t.nome} ganhou ${inf.ic} ${inf.nome}!`, 'info');
        }
      }
      for (const x of bt.inimigos) detonar(x, J);
    }

    // uma ação acontece (já com a animação). J e I = quem está em campo agora.
    async function golpeControlado(acao, J, I) {
      const rapido = semMovimento();
      const T = acao._controle.alvoId ? inimigos.find((x) => x.id === acao._controle.alvoId && !x.caido) : null;
      const alvoI = T ? T.i : I.i;
      const nomeAlvo = T ? T.nome : 'si mesmo';
      I.i.prep = '';
      const meus = I.i.efeitos || [];
      const dele = alvoI.efeitos || (alvoI.efeitos = []);
      const rd = B.rolarExpr(B.danoExpr(acao.campos));
      if (!rapido && RPG.dados3d) await RPG.dados3d.esperar();
      if (!rapido) reiniciar(imagemDe('ini'), 'anim-investe-ini');
      await dormir(rapido ? 150 : T_ACAO);
      const modC = B.somaMod(meus, 'Aumento de dano');
      const modR = -B.somaMod(dele, 'Redução de dano') + B.somaMod(dele, 'Marcado');
      const base = Math.max(0, rd.total + modC);
      const esquivou = base > 0 && B.sortearChance(B.somaMod(dele, 'Esquiva'));
      const final = esquivou ? 0 : base > 0 ? Math.max(0, base + modR) : 0;
      const r = danoNoInimigo(alvoI, final);
      if (esquivou) logar(`👻 ${T ? T.nome : I.nome} esquiva do golpe!`, 'info');
      logar(`🪆 Sob o seu comando, ${I.nome} usa ${acao.nome || 'um ataque'} em ${nomeAlvo}${rd.texto ? ` (${rd.texto})` : ''}: ${textoDano(r, final, 0)}.`, 'dano');
      if (alvoI.vida <= 0) ressuscitarIni(alvoI);
      if (alvoI.vida <= 0) {
        logar(`${T ? T.nome : I.nome} caiu!`, 'caiu');
      }
      salvar();
      repinta();
      if (naTela() && !pulando && !T) {
        if (!rapido) reiniciar(imagemDe('ini'), final ? 'anim-treme' : 'anim-bloqueia');
        numeroFlutuante('ini', final ? '−' + final : '0', final ? 'vida' : 'zero');
      }
      await dormir(rapido ? 150 : T_IMPACTO);
    }
    // 1.82: dados do jogador voam da esquerda para a direita; os dos inimigos, da direita para a esquerda
    const ladoDosDados = (v) => { if (RPG.dados3d) RPG.dados3d.lado = v; };
    async function evento(quem, acao, contra, J, I) {
      ladoDosDados(quem === 'jog' ? -1 : 1);
      try { await eventoInterno(quem, acao, contra, J, I); } finally { ladoDosDados(null); }
      passivasIni(J);
      await revelarAte(bt.log.length);
    }
    async function eventoInterno(quem, acao, contra, J, I) {
      const alvo = quem === 'jog' ? 'ini' : 'jog';
      const nomeQuem = quem === 'jog' ? J.nome : I.nome;
      const nomeAlvo = quem === 'jog' ? I.nome : J.nome;
      const rapido = semMovimento();
      const perde = B.perdeAVez(efeitosDoLado(quem, J, I)) || (quem === 'jog' ? B.semEnergia(J.f) : '');
      if (perde) {
        await dormir(rapido ? 100 : 300);
        logar(`${nomeQuem} ${perde}.`, 'info');
        salvar();
        repinta();
        return;
      }
      // 🪆 criatura comandada pelo jogador: o golpe vai para quem ele escolheu
      if (quem === 'ini' && acao._controle && acao.tipo !== 'defesa') {
        await golpeControlado(acao, J, I);
        return;
      }
      // 🐾 usar uma defesa é esperar: enche os recursos da raça que ganham com a espera (Instinto Predador)
      if (quem === 'jog' && acao.tipo === 'defesa') {
        const g = B.ganharPorGatilho(J.f, 'espera');
        if (g.length) logar(`🐾 ${J.nome} espera o momento certo: ${g.join(', ')}.`, 'info');
      }
      let extraPrep = quem === 'jog' && acao.tipo !== 'defesa' ? B.tomarBote() : 0; // dano extra do Bote (custo "gasta tudo")
      const bote = extraPrep;
      if (quem === 'ini') {
        const x = I.i;
        // ⏳ golpe preparado: na vez seguinte a criatura solta o golpe com dano extra
        if (x.prep) {
          const pa = acoesIni.find((a) => a.id === x.prep);
          x.prep = '';
          if (pa) {
            acao = pa;
            extraPrep = Math.max(0, B.rolarExpr((pa.prep && pa.prep.dano) || '1d6').total);
            logar(`💢 ${nomeQuem} solta o golpe preparado: ${pa.nome}! (+${extraPrep} de dano)`, 'info');
          }
        } else if (acao.prep && B.danoExpr(acao.campos)) {
          x.prep = acao.id;
          await dormir(rapido ? 100 : 300);
          logar(`⏳ ${nomeQuem} está preparando ${acao.nome || 'um golpe'}… o próximo golpe vai ser bem mais forte! (defenda-se ou troque de lugar)`, 'info');
          salvar();
          repinta();
          return;
        }
        // 📣 invocar: chama uma criatura da Wiki para ajudar
        if (acao.invoca) {
          await dormir(rapido ? 100 : 300);
          logar(`${nomeQuem} usa ${acao.nome || 'Invocar'}.`, 'info');
          invocarCriatura(RPG.wiki.achaEntrada(acao.invoca), nomeQuem);
          salvar();
          repinta();
          return;
        }
      }
      // dano que a própria unidade sofre (armadilha, confusão); devolve true se ela caiu
      const sofrerEu = (n) => {
        const r = quem === 'jog' ? danoNoJogador(J.f, n) : danoNoInimigo(I.i, n);
        const caiu = quem === 'jog' ? jogCaidoF(J.f) : I.i.vida <= 0;
        if (caiu && !(quem === 'jog' ? ressuscitarJog(J.f) : ressuscitarIni(I.i))) {
          logar(`${nomeQuem} caiu!`, 'caiu');
          return true;
        }
        return false;
      };
      if (acao.tipo !== 'defesa' && B.danoExpr(acao.campos)) {
        const meus = efeitosDoLado(quem, J, I);
        // 🪤 armadilha: quem ataca leva o dano (uma vez) antes de golpear
        const trap = meus.find((x) => x.cond && x.tipo === 'Armadilha');
        if (trap) {
          meus.splice(meus.indexOf(trap), 1);
          const q = trap.expr ? B.rolarExpr(trap.expr).total : trap.valor;
          logar(`🪤 ${nomeQuem} cai numa armadilha e sofre ${q} de dano!`, 'dano');
          const caiu = sofrerEu(q);
          salvar();
          repinta();
          if (caiu) return;
        }
        // 🌀 confusão: com chance, o golpe acerta o próprio atacante
        const conf = B.somaMod(meus, 'Confusão');
        if (conf > 0 && B.sortearChance(conf)) {
          const q = Math.max(0, B.rolarExpr(B.danoExpr(acao.campos)).total);
          await dormir(rapido ? 100 : 300);
          logar(`🌀 ${nomeQuem} está confuso e acerta a si mesmo! (${q} de dano)`, 'dano');
          sofrerEu(q);
          salvar();
          repinta();
          return;
        }
      }
      if (acao.tipo === 'defesa') {
        if (!rapido) reiniciar(imagemDe(quem), 'anim-defende');
        await dormir(rapido ? 150 : T_ACAO);
        const redTxt = B.reducaoExpr(acao.campos);
        logar(`${nomeQuem} se defende com ${acao.nome || 'uma defesa'}${redTxt ? ` (reduz ${redTxt})` : ''}.`, 'defesa');
        tentarCondicao(quem, acao, J, I, 0);
        salvar();
        repinta();
        return;
      }
      // 0) os dados rolam primeiro (o resultado já está sorteado; a animação só mostra os dados parando)
      let rd = B.rolarExpr(B.danoExpr(acao.campos));
      // 🍀 Segunda chance: rola o dano duas vezes e fica com o melhor
      if (B.danoExpr(acao.campos) && efeitosDoLado(quem, J, I).some((x) => x.cond && x.tipo === 'Segunda chance')) {
        const r2 = B.rolarExpr(B.danoExpr(acao.campos));
        if (r2.total > rd.total) rd = r2;
        logar(`🍀 ${nomeQuem} tem uma segunda chance na rolagem.`, 'info');
      }
      const rr = B.danoExpr(acao.campos) && contra && contra.tipo === 'defesa' ? B.rolarExpr(B.reducaoExpr(contra.campos)) : { total: 0, texto: '' };
      if (!rapido && RPG.dados3d) await RPG.dados3d.esperar();
      // 1) o atacante cresce e volta ao normal
      if (!rapido) reiniciar(imagemDe(quem), 'anim-investe-' + quem);
      await dormir(rapido ? 150 : T_ACAO);
      // habilidade com efeito (ex.: Pele Rubra): usar liga o efeito por N rodadas, valendo já neste golpe
      if (quem === 'jog' && acao.item) {
        const msg = B.ativarHabilidade(J.f, acao.item);
        if (msg) logar(msg, 'info');
      }
      // habilidade só de efeito (tag Efeito, sem Dano): liga o efeito e não bate em ninguém
      if (quem === 'jog' && acao.efeito && !B.danoExpr(acao.campos)) {
        logar(`${nomeQuem} usa ${acao.nome || 'uma habilidade'}.`, 'info');
        tentarCondicao(quem, acao, J, I, 0);
        salvar();
        repinta();
        return;
      }
      // 2) o golpe acerta: o dano é aplicado agora, e o alvo treme
      const modC = B.somaMod(efeitosDoLado(quem, J, I), 'Aumento de dano');
      const modR = -B.somaMod(efeitosDoLado(alvo, J, I), 'Redução de dano') + B.somaMod(efeitosDoLado(alvo, J, I), 'Marcado');
      // fraqueza / resistência da raça do personagem a um tipo de dano (ex.: Fogo +1)
      let modF = 0;
      let tipoF = '';
      let imune = false;
      if (B.danoExpr(acao.campos)) {
        // vale para o personagem (pela raça) e para a criatura (pela ficha dela)
        const rc = alvo === 'jog' ? (J.f.raca ? RPG.wiki.achaRaca(J.f.raca) : null) : crDe(I.i);
        const nrm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
        const tp = nrm(((acao.campos || []).find((k) => ['tipo de dano', 'tipo'].includes(nrm(k.rotulo))) || {}).valor);
        const fq = rc && tp ? (rc.fraquezas || []).find((x) => nrm(x.tipo) === tp) : null;
        if (fq) (modF = Number(fq.valor) || 0), (tipoF = fq.tipo), (imune = !!fq.imune);
      }
      const dano = B.danoExpr(acao.campos) ? Math.max(0, rd.total + modC + extraPrep) : rd.total;
      const bonusDano = B.danoExpr(acao.campos) ? modC + extraPrep : 0;
      if (bonusDano && naTela() && !pulando && !rapido) {
        mostrarSomaDano(rd.total, bonusDano, dano);
        await dormir(1100);
      }
      const red = Math.min(dano, rr.total);
      const base = Math.max(0, dano - red);
      const esquivou = base > 0 && B.sortearChance(B.somaMod(efeitosDoLado(alvo, J, I), 'Esquiva'));
      const modE = quem === 'jog' && I && I.i && RPG.estudo ? RPG.estudo.bonusContra(I.i.ref) : 0;
      const modA = quem === 'jog' && RPG.coliseu ? RPG.coliseu.bonusDano(bt) : 0;
      const final = esquivou || imune ? 0 : base > 0 ? Math.max(0, base + modR + modF + modE + modA) : 0;
      if (imune && base > 0) logar(`🧿 ${nomeAlvo} é imune a ${tipoF}!`, 'info');
      // 🤝 um aliado invocado pode tomar o golpe no seu lugar
      const aliadosVivos = quem === 'ini' ? (bt.aliados || []).filter((v) => v.vida > 0) : [];
      if (final > 0 && aliadosVivos.length && Math.random() < 0.35) {
        const al = aliadosVivos[Math.floor(Math.random() * aliadosVivos.length)];
        const ra = danoNoInimigo(al, final);
        logar(`🤝 ${al.nome} se joga na frente! ${nomeQuem} usa ${acao.nome || 'um ataque'} nele e causa ${final} de dano: ${ra.vida + ra.arm} perdidos.`, 'dano');
        if (al.vida <= 0) logar(`${al.nome} caiu!`, 'caiu');
        salvar();
        repinta();
        return;
      }
      if (esquivou) logar(`👻 ${nomeAlvo} esquiva do golpe!`, 'info');
      if (esquivou && alvo === 'jog') {
        const g = B.ganharPorGatilho(J.f, 'esquiva');
        if (g.length) logar(`🐾 ${J.nome} ganha instinto: ${g.join(', ')}.`, 'info');
      }
      const sinal = (n) => (n > 0 ? '+' : '') + n;
      const r = quem === 'jog' ? danoNoInimigo(I.i, final) : danoNoJogador(J.f, final);
      const nGolpe0 = bt.log.length;
      logar(`${nomeQuem} usa ${acao.nome || 'um ataque'} em ${nomeAlvo}${rd.texto ? ` (${rd.texto})` : ''}${modC ? ` (efeitos ${sinal(modC)} no dano)` : ''}${bote ? ` (Bote +${bote})` : ''}${modE && final > 0 ? ` (📚 estudo +${modE})` : ''}${modA && final > 0 ? ` (🏟️ arena +${modA})` : ''}${modR && base > 0 ? ` (efeitos ${sinal(modR)} no dano recebido)` : ''}${modF && base > 0 ? ` (${modF > 0 ? 'fraqueza' : 'resistência'} a ${tipoF}: ${sinal(modF)})` : ''}${rr.texto ? ` (defesa ${rr.texto})` : ''} e ${textoDano(r, final, red)}.`, final ? 'dano' : 'erro');
      if (quem === 'jog' && acao.item && (r.vida + r.arm) > 0 && B.custosDe(acao.item).some((c) => c.tipo === 'suga')) {
        if ((crDe(I.i) || {}).semSangue) logar(`🩸 ${nomeAlvo} não tem sangue vermelho: nada para sugar.`, 'info');
        else {
          const sg = B.sugarDano(J.f, acao.item, r.vida + r.arm);
          if (sg) logar(`🩸 ${nomeQuem} suga sangue: ${sg}.`, 'info');
        }
      }
      if (quem === 'jog' && r.vida > 0) {
        const cura = B.roubarVida(J.f, r.vida);
        if (cura) logar(`${nomeQuem} recupera ${cura} de Vida (roubo de vida).`, 'info');
      } else if (quem === 'ini' && r.vida > 0) {
        const pct = (I.i.efeitos || []).filter((x) => x.tipo === 'Roubo de Vida').reduce((a, x) => a + x.valor, 0);
        const cura = Math.min(Math.floor((r.vida * pct) / 100), Math.max(0, maxVidaIni(I.i) - I.i.vida));
        if (cura > 0) {
          I.i.vida += cura;
          logar(`${nomeQuem} recupera ${cura} de Vida (roubo de vida).`, 'info');
        }
      }
      // reflexo de dano (espinhos): parte do dano volta para quem atacou, direto na Vida
      const pct = final > 0 ? B.somaMod(efeitosDoLado(alvo, J, I), 'Reflexo de dano') : 0;
      const refl = pct > 0 ? Math.floor((final * pct) / 100) : 0;
      if (refl > 0) {
        if (quem === 'jog') {
          const v = vidaDe(J.f);
          if (v) v.marcados = Math.max(0, v.marcados - refl);
        } else I.i.vida = Math.max(0, I.i.vida - refl);
        logar(`${nomeQuem} sofre ${refl} de dano de reflexo.`, 'dano');
      }
      // ↩️ contra-ataque: quem recebeu o golpe (e continua de pé) devolve dano ao atacante
      let contra2 = 0;
      let contraIdx = -1;
      if (final > 0 && !(quem === 'jog' ? I.i.vida <= 0 : jogCaidoF(J.f))) {
        for (const ca of efeitosDoLado(alvo, J, I).filter((x) => x.cond && x.tipo === 'Contra-ataque')) contra2 += ca.expr ? B.rolarExpr(ca.expr).total : ca.valor;
        if (contra2 > 0) {
          contraIdx = bt.log.length;
          quem === 'jog' ? danoNoJogador(J.f, contra2) : danoNoInimigo(I.i, contra2);
          logar(`↩️ ${nomeAlvo} contra-ataca: ${nomeQuem} sofre ${contra2} de dano.`, 'dano');
        }
      }
      if (quem === 'jog') {
        if (I.i.vida <= 0) ressuscitarIni(I.i);
        if (jogCaidoF(J.f)) ressuscitarJog(J.f);
      } else {
        if (jogCaidoF(J.f)) ressuscitarJog(J.f);
        if (I.i.vida <= 0) ressuscitarIni(I.i);
      }
      const caiu = quem === 'jog' ? I.i.vida <= 0 : jogCaidoF(J.f);
      if (caiu) logar(`${nomeAlvo} caiu!`, 'caiu');
      if (caiu) {
        aoEliminar(quem, J, I);
      }
      if ((refl > 0 || contra2 > 0) && (quem === 'jog' ? jogCaidoF(J.f) : I.i.vida <= 0)) logar(`${nomeQuem} caiu!`, 'caiu');
      if (final > 0 && B.acordar(efeitosDoLado(alvo, J, I))) logar(`${nomeAlvo} acordou com o golpe!`, 'info');
      const nAntes = bt.log.length;
      // 1º passo: o golpe e o dano aparecem (com a tremida e o número)
      salvar();
      await revelarAte(nGolpe0 + 1, false);
      if (!naTela()) repinta();
      if (naTela() && !pulando) {
        if (!rapido) reiniciar(imagemDe(alvo), final ? 'anim-treme' : 'anim-bloqueia');
        numeroFlutuante(alvo, final ? '−' + final : red ? 'Bloqueado' : '0', final ? (r.vida ? 'vida' : 'arm') : 'zero');
        if (r.arm > 0) quebrarArmadura(alvo);
      }
      await dormir(rapido ? 150 : T_IMPACTO);
      // 2º passo: roubo de vida, reflexo, queda… cada um na sua vez
      // ↩️ o contra-ataque tem a sua própria animação: quem se defendeu avança e quem atacou leva o golpe de volta
      if (contraIdx >= 0 && naTela() && !pulando && !rapido) {
        await revelarAte(contraIdx);
        await animarContra(alvo, quem, contra2, contraIdx);
      }
      await revelarAte(nAntes);
      // 3º passo: efeito do ataque (sangramento, veneno…) como etapa própria
      tentarCondicao(quem, acao, J, I, final);
      salvar();
      if (bt.log.length > nAntes) {
        await revelarAte(bt.log.length);
        await dormir(rapido ? 100 : 500);
      }
    }

    // efeitos "no início / no fim da rodada" das cartas de quem está em campo
    function efeitosDaRodada(fase, J, I) {
      if (!J || !I || jogCaidoF(J.f) || I.i.vida <= 0) return;
      const cartas = (quem) => (quem === 'jog' ? acoesJog : acoesIni).filter((a) => (quem === 'jog' ? a.item && B.efeitosExtraDe(a.item) : [...(a.condicao ? [a.condicao] : []), ...(a.efeitosExtra || [])]).some((cd) => (cd.contador ? cd.contador.sobe === 'rodada' && fase === 'fim' : cd.quando === fase)));
      for (const a of cartas('jog')) tentarCondicao('jog', a, J, I, 1, fase);
      for (const a of cartas('ini')) tentarCondicao('ini', a, J, I, 1, fase);
    }
    // depois da rodada: decide o que acontece com quem caiu
    async function fecharRodada(J, I) {
      let entrouIni = false;
      efeitosDaRodada('fim', J, I);
      // 🗼 Torre: dispara sozinha no inimigo a cada rodada
      if (J && I && !jogCaidoF(J.f) && I.i.vida > 0) {
        for (const lado of ['jog', 'ini']) {
          for (const tw of efeitosDoLado(lado, J, I).filter((x) => x.cond && x.tipo === 'Torre')) {
            const alvoL = lado === 'jog' ? 'ini' : 'jog';
            if (alvoL === 'ini' ? I.i.vida <= 0 : jogCaidoF(J.f)) continue;
            const q = tw.expr ? B.rolarExpr(tw.expr).total : tw.valor;
            alvoL === 'ini' ? danoNoInimigo(I.i, q) : danoNoJogador(J.f, q);
            logar(`🗼 A torre de ${lado === 'jog' ? J.nome : I.nome} dispara: ${alvoL === 'ini' ? I.nome : J.nome} sofre ${q} de dano.`, 'dano');
            if (alvoL === 'ini' ? I.i.vida <= 0 : jogCaidoF(J.f)) {
              if (alvoL === 'ini' ? !ressuscitarIni(I.i) : !ressuscitarJog(J.f)) logar(`${alvoL === 'ini' ? I.nome : J.nome} caiu!`, 'caiu');
            }
          }
        }
      }
      const minR = Number((camp.config || {}).minRodada);
      if (minR > 0) RPG.relogio.avancar(camp, minR);
      for (const x of bt.inimigos) {
        if (x.vida <= 0 || !(x.efeitos || []).length) continue;
        const ent = x.ref ? RPG.wiki.achaEntrada(x.ref) : null;
        const maxV = (ent && ent.criatura && ent.criatura.vida) || x.vida;
        B.tickCondicoes(x.efeitos, x.nome, {
          dano: (n) => {
            const a = x.vida;
            x.vida = Math.max(0, a - n);
            return a - x.vida;
          },
          cura: (n) => {
            const a = x.vida;
            x.vida = Math.min(maxV, a + n);
            return x.vida - a;
          },
          expira: (ef) => ef.tipo === 'Armadura temporária' && (x.arm = Math.min(x.arm, armBase(x))),
          imune: (tp) => !!B.imuneCond((crDe(x) || {}).fraquezas, tp),
        }).forEach((t) => logar(t, 'dano'));
        if (x.vida <= 0 && !ressuscitarIni(x)) logar(`${x.nome} caiu!`, 'caiu');
      }
      // ✊ quem está agarrado tenta se soltar
      for (const q of [...camp.grupo.map((f) => ({ l: f.efeitos, nome: f.nome })), ...bt.inimigos.filter((x) => x.vida > 0).map((x) => ({ l: x.efeitos, nome: x.nome }))]) {
        const g = (q.l || []).find((e) => e.cond && e.tipo === 'Agarrado');
        if (g && B.sortearChance(g.valor)) {
          q.l.splice(q.l.indexOf(g), 1);
          logar(`✊ ${q.nome} consegue se soltar!`, 'info');
        }
      }
      // 🤝 aliados invocados atacam o inimigo em campo
      if ((bt.aliados || []).some((v) => v.vida > 0)) aliadosAgem(I && I.i.vida > 0 ? I.i : null);
      // 💚 regeneração das criaturas
      for (const x of bt.inimigos) {
        const cr = crDe(x);
        if (x.vida > 0 && cr && cr.regen && x.vida < maxVidaIni(x)) {
          const a = x.vida;
          x.vida = Math.min(maxVidaIni(x), a + cr.regen);
          logar(`💚 ${x.nome} regenera ${x.vida - a} de Vida.`, 'info');
        }
      }
      passivasIni(J);
      // fuga: criaturas feridas podem abandonar a batalha (sem loot nem ouro)
      for (const x of bt.inimigos) {
        const fg = x.vida > 0 && !bt.arena && crDe(x) && crDe(x).fuga;
        if (fg && x.vida <= (fg.caixas != null ? fg.caixas : Math.round((maxVidaIni(x) * (fg.abaixo || 25)) / 100)) && Math.random() * 100 < fg.chance) {
          x.fugiu = true;
          x.saqueado = true;
          x.vida = 0;
          logar(`${x.nome} fugiu da batalha! 🏃`, 'troca');
        }
      }
      logar(`🔔 Fim da Rodada ${bt.rodada || 1}.`, 'fim');
      const vivosIni = bt.inimigos.filter((x) => x.vida > 0);
      if (I && I.i.vida <= 0 && vivosIni.length) {
        const prox = ordenar(bt.inimigos.map(montarIni)).find((x) => x.i.vida > 0);
        if (prox) {
          bt.selIni = prox.id;
          entrouIni = true;
          logar(`${prox.nome} entra na batalha.`, 'troca');
        }
      }
      if (!vivosIni.length && bt.inimigos.length) {
        logar(bt.inimigos.some((x) => x.fugiu) ? 'Vitória! As criaturas caíram ou fugiram.' : 'Vitória! Todas as criaturas caíram.', 'vitoria');
        bt.emCombate = false;
        let butim = 0;
        const novos = [];
        for (const i of bt.inimigos) {
          if (i.saqueado) continue;
          i.saqueado = true;
          novos.push(i);
          const ent = i.ref ? RPG.wiki.achaEntrada(i.ref) : null;
          butim += Math.max(0, ((ent && ent.criatura && ent.criatura.ouro) || 0) - (i.ouroRoubado || 0));
          for (const l of i.levou || []) {
            const dono = camp.grupo.find((g) => g.id === l.fid);
            if (dono && !i.fugiu) { RPG.diario.darOuro(dono, l.n, `recuperado de ${i.nome}`); logar(`🪙 ${dono.nome} recupera ${l.n} ${RPG.moeda().nl} de ${i.nome}.`, 'vitoria'); }
            else logar(`${i.nome} fugiu levando ${l.n} ${RPG.moeda().nl}.`, 'info');
          }
          i.levou = [];
        }
        const quem = RPG.diario.ativa();
        if (butim > 0 && quem) {
          RPG.diario.darOuro(quem, butim, 'butim de batalha');
          logar(`Butim: +${butim} ${RPG.moeda().nl} para ${quem.nome}.`, 'vitoria');
        }
        if (quem) novos.forEach((i) => sortearLoot(i, quem));
        if (bt.arena) bt.arena.pendente = 'vitoria';
        if (RPG.estudo) RPG.estudo.aoVencer(bt);
        if (RPG.assalto) RPG.assalto.aoVencer(bt).forEach((t) => logar(t, 'vitoria'));
        if (RPG.medidores) RPG.medidores.gatilho('vitoria', '', camp.grupo);
        RPG.eventos.disparar('batalha_fim', RPG.eventos.ctxBase({ resultado: 'vitoria' }));
      }
      if (bt.arena && bt.arena.mod === 'flechas' && bt.emCombate && vivosIni.length) {
        logar('🏹 Chuva de flechas! Todos levam 1 de dano (sem matar).', 'dano');
        camp.grupo.forEach((f) => { const v = vidaDe(f); if (v && v.marcados > 1) danoNoJogador(f, 1); });
        bt.inimigos.forEach((i) => { if (i.vida > 1) danoNoInimigo(i, 1); });
      }
      camp.grupo.forEach((f) => B.passarRodada(f).forEach((t) => logar(t, 'info')));
      camp.grupo.forEach((f) => jogCaidoF(f) && ressuscitarJog(f));
      saquearCaidos();
      if (camp.grupo.every((f) => jogCaidoF(f))) {
        logar('Derrota… todo o grupo caiu.', 'derrota');
        if (bt.arena) bt.arena.pendente = 'derrota';
        bt.emCombate = false;
        if (RPG.medidores) RPG.medidores.gatilho('derrota', '', camp.grupo);
        RPG.eventos.disparar('batalha_fim', RPG.eventos.ctxBase({ resultado: 'derrota' }));
      } else if (jogCaidoF(J.f)) logar(`${J.nome} caiu: escolha outro personagem na fila.`, 'troca');
      if (!bt.emCombate) {
        bt.caidos = {};
        camp.grupo.forEach((f) => B.fimDoCombate(f).forEach((t) => logar(t, 'info')));
        bt.inimigos.forEach((x) => {
          x.efeitos = [];
          x.furia = false;
          x.prep = '';
          x.contagem = {};
          x.arm = Math.min(x.arm, armBase(x));
        });
      }
      salvar();
      await revelarAte(bt.log.length);
      limitarLog();
      ocupado = false;
      fimDaNarracao();
      salvar();
      repinta();
      if (entrouIni) entrada('ini');
      if (bt.arena && bt.arena.pendente && RPG.coliseu) RPG.coliseu.resolver(bt);
      else if (bt.masmorra && RPG.masmorra && RPG.masmorra.db().ativa && camp.grupo.length && camp.grupo.every((f) => jogCaidoF(f))) RPG.masmorra.aoDerrota();
      else if (RPG.jogo && RPG.jogo.ativo() && camp.grupo.length && camp.grupo.every((f) => jogCaidoF(f))) RPG.jogo.aoDerrota();
    }

    // o jogador clica numa ação
    async function usarAcao(a) {
      if (a && a.item && B.ehPassiva(a.item)) return; // passiva: não se usa
      if (ocupado || !podeAgir) return;
      if (!acoesIni.length) return RPG.toast('Esta criatura não tem ações cadastradas na Wiki.');
      const custo = a.item ? B.estadoCustos(jog.f, a.item) : null;
      if (custo && !custo.ok) return RPG.toast(custo.motivo);
      ocupado = true;
      visiveis = bt.log.length;
      pulando = false;
      const J = jog;
      const I = ini;
      bt.emCombate = true;
      bt.rodada = (bt.rodada || 0) + 1;
      ultimaJog = a.id;
      B.tomarBote(); // limpa o dano extra de um Bote anterior que não chegou a ser usado
      if (a.item && RPG.medidores) RPG.medidores.gatilho('usar', a.item.nome, [J.f], a.item.tag);
      logar(`— Rodada ${bt.rodada} —`, 'rodada');
      efeitosDaRodada('inicio', J, I);
      // o custo é pago agora, mas só aparece no histórico quando o personagem for agir (depois de quem age primeiro)
      let custoMsg = null;
      if (a.item && custo && custo.itens.length) {
        const gasto = B.pagarCustos(J.f, a.item);
        if (gasto.length) custoMsg = `${J.nome} paga o custo de ${a.nome}: ${gasto.join(', ')}.`;
      }
      const mostrarCusto = () => {
        if (!custoMsg) return;
        logar(custoMsg, 'info');
        custoMsg = null;
      };
      try {
        // a criatura troca de lugar com outra (perde a vez); o seu ataque atinge quem entrou
        const troca = iniQuerTrocar();
        if (troca) {
          logar(`${I.nome} recua com a Vida baixa e ${troca.nome} entra no lugar.`, 'troca');
          salvar();
          repinta();
          await saida('ini');
          bt.selIni = troca.id;
          ultimaIni = '';
          Object.assign(I, montarIni(troca.i));
          salvar();
          repinta();
          entrada('ini');
          await dormir(semMovimento() ? 100 : 700);
          await revelarAte(bt.log.length, false);
          mostrarCusto();
          await evento('jog', a, null, J, I);
          await fecharRodada(J, I);
          return;
        }
        const e = await acaoDaCriatura();
        ultimaIni = e.id;
        const primeiro = ordenar([{ ...J, quem: 'jog' }, { ...I, quem: 'ini' }])[0].quem;
        const ordem = primeiro === 'jog' ? [['jog', a, e], ['ini', e, a]] : [['ini', e, a], ['jog', a, e]];
        const nomePrimeiro = primeiro === 'jog' ? J.nome : I.nome;
        logar(empatou(J, I) ? `🪙 Empate de Iniciativa! Cara ou coroa: deu ${primeiro === 'jog' ? 'cara' : 'coroa'}, ${nomePrimeiro} age primeiro.` : `${nomePrimeiro} tem a maior Iniciativa e age primeiro.`, 'info');
        salvar();
        await revelarAte(bt.log.length, false);
        for (const [quem, acao, contra] of ordem) {
          const parado = quem === 'jog' ? jogCaidoF(J.f) : I.i.vida <= 0;
          if (parado) {
            logar(`${quem === 'jog' ? J.nome : I.nome} caiu antes de agir.`, 'info');
            await revelarAte(bt.log.length);
            continue;
          }
          if (quem === 'jog' && I.i.vida <= 0) continue; // a criatura já caiu (ex.: autodestruição)
          if (quem === 'jog') mostrarCusto();
          await evento(quem, acao, contra, J, I);
        }
        mostrarCusto();
      } finally {
        // verso "volta sozinho": depois de usar a face virada, o card desvira
        const rl = a.item && a.item.real;
        const voltou = !!(rl && rl.virado && B.versoDe(rl) && B.versoDe(rl).volta);
        if (voltou) { delete rl.virado; B.marcarVirada(rl); salvar(); }
        if (ocupado) await fecharRodada(J, I);
        fimDaNarracao();
        if (voltou) repinta(); // desvira com a animação
      }
    }

    // o jogador usa um item (custa a vez, se o combate já começou)
    async function usarItemJog(it, bloco) {
      ladoDosDados(-1);
      try {
        await usarItemJogInterno(it, bloco);
      } catch (e) {
        ocupado = false;
        fimDaNarracao();
        throw e;
      } finally { ladoDosDados(null); }
    }
    async function usarItemJogInterno(it, bloco) {
      if (ocupado || !jog || jogCaido || fim) return;
      const J = jog;
      const I = ini;
      let emLuta = !!(bt.emCombate && I && !iniCaido);
      const r = B.usarItem(J.f, it, bloco, { batalha: !!(I && !iniCaido && !fim) });
      if (r.bloqueado) return RPG.toast(r.msgs[0]);
      visiveis = bt.log.length;
      pulando = false;
      ocupado = true;
      const danos = r.danos || [];
      const condicoes = r.condicoes || [];
      if ((danos.length || condicoes.length) && !bt.emCombate) {
        // uma bomba também abre o combate
        bt.emCombate = true;
        bt.rodada = (bt.rodada || 0) + 1;
        logar(`— Rodada ${bt.rodada} —`, 'rodada');
        emLuta = true;
      }
      logar(`${J.nome} usa ${it.nome}${r.msgs.length ? ': ' + r.msgs.join(', ') : danos.length || condicoes.length ? '' : ': sem efeito'}.`, 'info');
      let causou = 0;
      let atingidos = 0;
      for (const d of danos) {
        const alvos = d.alvo === 'todos' ? bt.inimigos.filter((x) => x.vida > 0) : [I.i];
        for (const x of alvos) {
          if (x.vida <= 0) continue;
          // cada inimigo recebe a sua própria rolagem
          const rl = d.expr ? B.rolarExpr(d.expr) : { total: d.n, texto: '' };
          const rr = danoNoInimigo(x, rl.total);
          causou += rr.vida + rr.arm;
          atingidos++;
          logar(`${rl.texto ? `[${rl.texto}] ` : ''}${it.nome} atinge ${x.nome} e ${textoDano(rr, rl.total, 0)}.`, 'dano', { ini: x.id, n: rl.total });
          if (x.vida <= 0 && ressuscitarIni(x)) continue;
          if (x.vida <= 0) {
            logar(`${x.nome} caiu!`, 'caiu');
            aoEliminar('jog', J, I);
          }
        }
      }
      // condições do item (ex.: Molotov deixa os inimigos queimando)
      for (const cd of condicoes) {
        const alvos = cd.alvo === 'todos' ? bt.inimigos.filter((x) => x.vida > 0) : [I.i];
        for (const x of alvos) {
          if (x.vida <= 0) continue;
          const inf = B.infoCond(cd.tipo);
          if (!inf) continue;
          x.efeitos = x.efeitos || [];
          const elem2 = B.imuneCond((crDe(x) || {}).fraquezas, cd.tipo);
          if (elem2) {
            logar(`🧿 ${x.nome} é imune a ${elem2}: ${cd.tipo} não pega!`, 'info');
            continue;
          }
          if (x.efeitos.some((e) => e.cond && e.tipo === 'Imunidade' && (!e.contra || e.contra === 'todas' || e.contra === cd.tipo))) {
            logar(`🧿 ${x.nome} é imune a ${cd.tipo}!`, 'info');
            continue;
          }
          B.aplicarCondicao(x.efeitos, { tipo: cd.tipo, valor: cd.valor, rodadas: cd.rodadas, visual: cd.visual }, null, it.nome);
          logar(`${x.nome} ${inf.pas ? 'ficou ' + inf.pas : 'ganhou ' + inf.nome}! ${inf.ic}`, 'info');
        }
      }
      if (atingidos > 1) logar(`${it.nome}: ${atingidos} inimigos atingidos, ${causou} de dano total.`, 'info');
      if (!emLuta) {
        salvar();
        await revelarAte(bt.log.length, false);
        ocupado = false;
        fimDaNarracao();
        salvar();
        return redesenhar();
      }
      await revelarAte(bt.log.length, false);
      try {
        logar('Usar o item custa a vez de atacar.', 'info');
        salvar();
        await revelarAte(bt.log.length);
        await dormir(semMovimento() ? 100 : 500);
        const e = I.i.vida > 0 ? await acaoDaCriatura() : null;
        if (e) {
          ultimaIni = e.id;
          logar(`${I.nome} aproveita.`, 'info');
          await evento('ini', e, null, J, I);
        }
      } finally {
        await fecharRodada(J, I);
        fimDaNarracao();
      }
    }
    function abrirItens() {
      const lista = B.itensUsaveis(jog.f);
      let fechar = () => {};
      const corpo = lista.length
        ? h('div', { class: 'tipos' }, lista.map(({ it, bloco }) => h('button', { type: 'button', class: 'tipo', onClick: () => (fechar(), usarItemJog(it, bloco)) }, h('div', { class: 'tipo-txt' }, h('strong', {}, it.nome), h('span', {}, B.efeitosDoItem(it).map((x) => `${x.tipo} ${x.valor} (${B.textoDur(x)})`).join(' · '))))))
        : h('p', { class: 'vazio' }, 'Nenhum item usável no inventário.');
      fechar = RPG.modal({ titulo: 'Usar item' + (bt.emCombate && ini ? ' (gasta a vez)' : ''), corpo, botoes: [{ texto: 'Cancelar' }] });
    }

    // o jogador troca de personagem (custa a vez, se o combate já começou)
    async function trocarPara(x) {
      if (ocupado || !jog || x.id === jog.id || x.caido) return;
      if (bt.emCombate && !fim && (jog.f.efeitos || []).some((e) => e.cond && e.tipo === 'Agarrado')) return RPG.toast(`${jog.nome} está agarrado e não pode sair do lugar! Espere se soltar.`);
      if (!bt.emCombate || fim) {
        bt.selJog = x.id;
        salvar();
        return redesenhar();
      }
      ocupado = true;
      visiveis = bt.log.length;
      pulando = false;
      const J = montarJog(x.f);
      const I = ini;
      // trocar de personagem gasta a rodada: ela ganha número e cabeçalho próprios (antes repetia o "Fim da Rodada" anterior)
      bt.rodada = (bt.rodada || 0) + 1;
      logar(`— Rodada ${bt.rodada} —`, 'rodada');
      efeitosDaRodada('inicio', jog, I);
      try {
        logar(`${jog.nome} sai e ${x.nome} entra. A vez de atacar é perdida.`, 'troca');
        salvar();
        await revelarAte(bt.log.length, false);
        await saida('jog');
        bt.selJog = x.id;
        salvar();
        repinta();
        entrada('jog');
        await dormir(semMovimento() ? 100 : 700);
        // a criatura aproveita: sorteia uma ação
        const e = I && !I.caido ? await acaoDaCriatura() : null;
        if (e) {
          ultimaIni = e.id;
          logar(`${I.nome} aproveita a troca.`, 'info');
          await evento('ini', e, null, J, I);
        }
      } finally {
        await fecharRodada(J, I);
        fimDaNarracao();
      }
    }

    // ---------- anel de vida do retrato ----------
    // cheia: verde, sem piscar. Perdendo vida: vai para o vermelho e pisca cada vez mais rápido.
    const fracVida = (x) => {
      if (x.tipo === 'jog') {
        const v = vidaDe(x.f);
        return v && v.total > 0 ? Math.max(0, Math.min(1, v.marcados / v.total)) : 0;
      }
      return x.cr && x.cr.vida > 0 ? Math.max(0, Math.min(1, x.i.vida / x.cr.vida)) : 0;
    };
    // a moldura do card da fila segue a vida: cor do verde ao vermelho e pisca mais rápido quanto menos vida
    function estiloVida(x) {
      const f = fracVida(x);
      const matiz = Math.round(120 * f);
      return `--anel:hsl(${matiz},75%,48%);--anel-fraco:hsla(${matiz},75%,48%,.25);--pisca:${(0.35 + 1.25 * f).toFixed(2)}s`;
    }

    // ---------- ver a ficha de quem não está em campo (só leitura) ----------
    function verFicha(x) {
      const fixos = (total, marcados, cor) => {
        const el = h('div', { class: 'pips pips-fixos' });
        el.style.setProperty('--cor', cor);
        for (let k = 0; k < total; k++) el.append(h('span', { class: 'pip' + (k < marcados ? ' on' : '') }));
        if (!total) el.append(h('span', { class: 'vazio' }, 'sem caixas'));
        return el;
      };
      const linha = (rot, el) => h('div', { class: 'cr-linha' }, h('span', { class: 'at-rot' }, rot), el);
      const chips = (lista) => ((lista || []).length ? chipsEfeitos(lista) : h('p', { class: 'dica' }, 'Nenhum efeito ativo.'));
      let corpo;
      let titulo = x.nome;
      if (x.tipo === 'ini') {
        const { i, e, cr } = x;
        if (!cr) corpo = h('p', { class: 'vazio' }, 'Esta criatura não existe mais na Wiki.');
        else {
          const temp = (i.efeitos || []).filter((q) => q.tipo === 'Armadura temporária').reduce((a, q) => a + q.valor, 0);
          const totArm = (cr.armadura || 0) + temp;
          const acoes = cr.ataques.slice(0, 4).map((a) => ({ id: a.id, nome: a.nome, tipo: a.tipo === 'defesa' ? 'defesa' : 'ataque', efeito: a.tipo === 'efeito' || a.tipo === 'invocar' || (a.tipo !== 'defesa' && !B.danoExpr(a.campos)), chance: a.chance, campos: a.campos, condicao: a.condicao, efeitosExtra: a.efeitosExtra, descricao: a.descricao, imagem: a.imagem || '', imagemFx: a.imagemFx, ataque: a, extra: '' }));
          corpo = h('div', { class: 'ver-ficha' },
            h('div', { class: 'ver-topo' },
              x.imagem ? h('img', { class: 'ver-img', src: x.imagem, alt: '' }) : h('div', { class: 'ver-img vazio-img' }, 'sem imagem'),
              h('div', { class: 'ver-info' },
                h('div', { class: 'bat-cab' }, e.tag ? h('span', { class: 'tag-chip' }, e.tag) : null, h('span', { class: 'bat-chip' }, 'Ini ' + x.iniTxt), x.caido ? h('span', { class: 'bat-chip perigo' }, 'Derrotada') : null),
                linha('Vida', h('div', { class: 'cr-vida-linha' }, fixos(cr.vida, i.vida, '#e5484d'), h('span', { class: 'tr-cont' }, `${i.vida}/${cr.vida}`))),
                totArm > 0 ? linha('Armadura', h('div', { class: 'cr-vida-linha' }, fixos(totArm, Math.min(i.arm, totArm), '#ffffff'), h('span', { class: 'tr-cont' }, `${Math.min(i.arm, totArm)}/${totArm}`))) : null,
                cr.saqueia ? h('div', { class: 'cr-recompensas' }, h('span', { class: 'at-rot' }, '🗡️ Saqueia'), h('span', { class: 'tag-chip' }, `leva ${cr.saqueiaPct || 30}% do ouro de quem cair`)) : null,
                cr.ouro || (cr.loot || []).length ? h('div', { class: 'cr-recompensas' }, h('span', { class: 'at-rot' }, '🎁 Recompensas'), cr.ouro ? h('span', { class: 'tag-chip' }, `${cr.ouro} ${RPG.moeda().nl}`) : null, ...(cr.loot || []).map((l) => { const it = RPG.wiki.achaEntrada(l.ref); return h('span', { class: 'tag-chip', title: 'Chance de cair' }, `${it ? it.nome : '(item removido)'} ${l.chance}%`); })) : null,
                h('div', { class: 'bat-acoes-t' }, 'Efeitos Ativos'), chips(i.efeitos))),
            h('div', { class: 'bat-acoes-t' }, 'Ações da criatura ', h('small', {}, '(chance de ser usada)')),
            acoes.length ? B.gradeAcoes(acoes, null, { ligarAjuda }) : h('p', { class: 'dica' }, 'Sem ações cadastradas.'),
            e.descricao ? h('p', { class: 'we-desc' }, e.descricao) : null);
        }
      } else {
        const f = x.f;
        const v = vidaDe(f);
        const ex = (v && v.extra) || null;
        const acoes = B.slotsCombate(f).map(({ it, tipo }) => ({ id: it.id, nome: it.nome, tipo, efeito: B.ehEfeitoTag(it), especial: B.ehEspecial(it), campos: it.campos, item: it, extra: '' }));
        corpo = h('div', { class: 'ver-ficha' },
          h('div', { class: 'ver-topo' },
            x.imagem ? h('img', { class: 'ver-img', src: x.imagem, alt: '' }) : h('div', { class: 'ver-img vazio-img' }, 'sem imagem'),
            h('div', { class: 'ver-info' },
              h('div', { class: 'bat-cab' }, f.raca ? h('span', { class: 'bat-raca' }, f.raca) : null, h('span', { class: 'bat-chip' }, 'Ini ' + x.iniTxt), x.caido ? h('span', { class: 'bat-chip perigo' }, 'Caído') : null),
              v ? linha('Vida', h('div', { class: 'cr-vida-linha' }, fixos(v.total || 0, v.marcados || 0, '#e5484d'), h('span', { class: 'tr-cont' }, `${v.marcados || 0}/${v.total || 0}`))) : null,
              ex && ex.total > 0 ? linha('Armadura', h('div', { class: 'cr-vida-linha' }, fixos(ex.total, ex.marcados || 0, '#ffffff'), h('span', { class: 'tr-cont' }, `${ex.marcados || 0}/${ex.total}`))) : null,
              h('div', { class: 'bat-acoes-t' }, 'Efeitos Ativos'), chips(f.efeitos))),
          h('div', { class: 'bat-acoes-t' }, 'Habilidades de Combate'),
          acoes.length ? B.gradeAcoes(acoes, null, { ligarAjuda, ficha: f }) : h('p', { class: 'dica' }, 'Nenhuma habilidade equipada.'));
      }
      RPG.modal({ titulo: '🔍 ' + titulo, corpo, botoes: [{ texto: 'Fechar' }] });
    }

    // ---------- fila vertical de retratos ----------
    const fila = (lista, sel, aoEscolher, extra) =>
      h(
        'div',
        { class: 'bat-fila' },
        ...lista.map((x, pos) =>
          h(
            'button',
            { type: 'button', style: estiloVida(x), class: 'bat-ret' + (fracVida(x) < 1 && !x.caido ? ' pisca' : '') + (sel && sel.id === x.id ? ' ativo' : '') + (x.caido ? ' caido' : ''), title: `${x.nome} · Iniciativa ${x.iniTxt}${x.sorte ? ' · Sorte ' + fmtDado(x.sorte) : ''}${sel && sel.id === x.id ? ' (em batalha)' : ''}`, onClick: () => aoEscolher(x), onContextmenu: (ev) => (ev.preventDefault(), verFicha(x)) },
            retratoEl(x.imagem, x.nome, 'bat-ret-img'),
            h('span', { class: 'bat-ret-ver', role: 'button', tabindex: '0', title: 'Ver a ficha (clique direito no retrato também abre)', 'aria-label': 'Ver a ficha de ' + x.nome, onClick: (ev) => (ev.stopPropagation(), ev.preventDefault(), verFicha(x)), onKeydown: (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.stopPropagation(); ev.preventDefault(); verFicha(x); } } }, '🔍'),
            (() => {
              const ic = efxDe(x.tipo === 'jog' ? x.f.efeitos : x.i.efeitos).map((k) => ({ veneno: '🧪', sangramento: '🩸', queimadura: '🔥', lentidao: '🐌', paralisia: '⚡', sono: '💤', aumentodedano: '⚔️', reducaodedano: '🛡️', curaporrodada: '💚', danoporrodada: '☠️', armaduratemporaria: '🔰', reflexododano: '🌵', barreira: '🔮', ressurreicao: '✨', bonusdeiniciativa: '💨' }[k]));
              return ic.length ? h('span', { class: 'bat-ret-cond', title: 'Efeitos ativos' }, ic.slice(0, 4).join('')) : null;
            })(),
            h('span', { class: 'bat-ret-nome' }, x.nome),
            h('span', { class: 'bat-ret-ini' }, 'Ini ' + x.iniTxt),
            h('span', { class: 'bat-ret-pos' }, String(pos + 1))
          )
        ),
        extra
      );

    // ---------- janela do jogador ----------
    function janelaJogador() {
      if (!jog) return h('div', { class: 'bat-janela' }, h('p', { class: 'vazio' }, 'Nenhum personagem no grupo.'));
      const f = jog.f;
      const derivados = [];
      const ctx = {
        ficha: f, edit: false,
        mudou: () => salvar(),
        registrar: (fn) => (fn(), derivados.push(fn)),
        atualizar: () => derivados.forEach((fn) => fn()),
        refazer: redesenhar,
        semEfeitosIni: true,
        mover() {}, remover() {},
      };
      const pecas = B.pecasBatalha(f, ctx);
      const quadroEfeitos = () =>
        h(
          'section',
          { class: 'bloco bat-efeitos' },
          h('div', { class: 'bat-acoes-t' }, 'Efeitos Ativos'),
          (jog.f.efeitos || []).length
            ? chipsEfeitos(jog.f.efeitos)
            : h('p', { class: 'dica' }, 'Nenhum efeito ativo.')
        );
            return h(
        'div',
        { class: 'bat-janela' + (jogCaido ? ' derrotado' : ''), 'data-lado': 'jog', style: RPG.corFichaVars(f) || null },
        h('div', { class: 'bat-cab' }, h('span', { class: 'bat-raca' }, f.raca || (RPG.origem().ativo ? 'sem ' + RPG.origem().nome.toLowerCase() : '')), jogCaido ? h('span', { class: 'bat-chip perigo' }, 'Caído') : null),
        (bt.aliados || []).some((v) => v.vida > 0) ? h('div', { class: 'bat-aliados' }, h('b', {}, '🤝 Aliados: '), ...bt.aliados.filter((v) => v.vida > 0).map((v) => h('span', { class: 'bat-aliado', title: v.restam ? `some em ${v.restam} rodada(s)` : 'luta até cair' }, `${v.nome} ❤ ${v.vida}${v.arm ? ' 🛡 ' + v.arm : ''}`))) : null,
        h(
          'div',
          { class: 'bat-corpo' },
          h('div', { class: 'bat-col-img' }, imagemComEfeitos(f.imagem ? h('img', { src: f.imagem, alt: '' }) : h('div', { class: 'vazio-img' }, 'sem imagem'), f.efeitos, jogCaido, f.imagem ? f.imagemFx : null)),
          h('div', { class: 'bat-quadros' }, pecas.vida, ...pecas.racial, quadroEfeitos())
        ),
        h('div', { class: 'bat-acoes-t' }, 'Habilidades de Combate ', h('small', {}, jogCaido ? '(troque de personagem)' : fim ? '(fim da batalha)' : !ini ? '(traga uma criatura)' : '(clique para agir)')),
        B.gradeAcoes(acoesJog, usarAcao, { travado: !podeAgir, escolhida: ultimaJog, ligarAjuda, ficha: jog.f, podeVirar: () => !ocupado && !fim, virar: () => { salvar(); repinta(); } }),
        B.quadroRapidos(jog.f, { usar: usarItemJog, desabilitado: () => ocupado || jogCaido || fim, aoMudar: salvar, extra: h('button', { type: 'button', class: 'btn pequeno bat-usar-item', disabled: ocupado || jogCaido || fim, onClick: abrirItens }, '🎒 Todos os itens') })
      );
    }

    // ---------- janela da criatura ----------
    function botaoRemover() {
      return h(
        'button',
        {
          type: 'button', class: 'btn-mini perigo', title: 'Tirar da batalha', 'aria-label': 'Tirar da batalha',
          onClick: () => {
            bt.inimigos.splice(bt.inimigos.indexOf(ini.i), 1);
            bt.selIni = '';
            salvar();
            redesenhar();
          },
        },
        '✕'
      );
    }
    function janelaCriatura() {
      if (!ini) return h('div', { class: 'bat-janela' }, h('p', { class: 'vazio' }, 'Nenhuma criatura na batalha. Use "+ Criatura" na fila ao lado para trazer uma da Wiki (Perigos › Inimigos).'));
      const { i, e, cr } = ini;
      if (!cr) return h('div', { class: 'bat-janela' }, h('div', { class: 'bat-cab' }, h('h2', {}, i.nome), botaoRemover()), h('p', { class: 'vazio' }, 'Esta criatura não existe mais na Wiki. Remova-a da batalha.'));
      const linha = (rot, el) => h('div', { class: 'cr-linha' }, h('span', { class: 'at-rot' }, rot), el);
      return h(
        'div',
        { class: 'bat-janela' + (iniCaido ? ' derrotado' : ''), 'data-lado': 'ini' },
        h('div', { class: 'bat-cab' }, e.tag ? h('span', { class: 'tag-chip' }, e.tag) : null, h('span', { class: 'bat-chip', title: 'Iniciativa' }, 'Ini ' + String(cr.iniciativa || 0)), iniCaido ? h('span', { class: 'bat-chip perigo' }, 'Derrotada') : null, botaoRemover()),
        h(
          'div',
          { class: 'bat-corpo' },
          imagemComEfeitos(ini.imagem ? h('img', { src: ini.imagem, alt: '' }) : h('div', { class: 'vazio-img' }, 'sem imagem'), i.efeitos, iniCaido, ini.imagem ? ini.imagemFx : null),
          h(
            'div',
            { class: 'bat-quadros' },
            h(
              'section',
              { class: 'bloco' },
              h('div', { class: 'bloco-topo' }, h('div', { class: 'bloco-titulos' }, h('h3', {}, 'Vida'))),
              h('div', { class: 'cr-vida-linha' }, pips(cr.vida, i.vida, '#e5484d', (n) => ((i.vida = n), salvar(), redesenhar())), h('span', { class: 'tr-cont' }, `${i.vida}/${cr.vida}`)),
              (() => {
                const temp = (i.efeitos || []).filter((x) => x.tipo === 'Armadura temporária').reduce((a, x) => a + x.valor, 0);
                const tot = (cr.armadura || 0) + temp;
                return linha('Armadura', tot > 0 ? h('div', { class: 'cr-vida-linha' }, pips(tot, Math.min(i.arm, tot), '#ffffff', (n) => ((i.arm = n), salvar(), redesenhar())), h('span', { class: 'tr-cont' }, `${Math.min(i.arm, tot)}/${tot}`)) : h('span', { class: 'tr-cont sem-arm' }, 'Sem armadura'));
              })(),
            ),
            cr.autodest ? h(
              'section',
              { class: 'bloco' },
              linha('Autodestruição', h('div', { class: 'cr-vida-linha' }, pips(cr.autodest.caixas, i.auto || 0, '#b5179e', (n) => ((i.auto = n), detonar(i, jog), salvar(), redesenhar())), h('span', { class: 'tr-cont' }, `${i.auto || 0}/${cr.autodest.caixas}`)))
            ) : null,
            h(
              'section',
              { class: 'bloco bat-efeitos' },
              h('div', { class: 'bat-acoes-t' }, 'Efeitos Ativos'),
              (i.efeitos || []).length ? chipsEfeitos(i.efeitos) : h('p', { class: 'dica' }, 'Nenhum efeito ativo.')
            )
          )
        ),
        h('div', { class: 'bat-acoes-t' }, 'Ações da criatura ', h('small', {}, '(chance de ser usada)')),
        B.gradeAcoes(acoesIni, null, { escolhida: ultimaIni, ligarAjuda, efeitos: ini && ini.i ? ini.i.efeitos : [] }),
        e.descricao ? h('p', { class: 'we-desc' }, e.descricao) : null
      );
    }

    // ---------- escolher criaturas da Wiki ----------
    function adicionarCriatura() {
      if (RPG.jogo && RPG.jogo.ativo()) return RPG.toast('No Modo Campanha as criaturas aparecem pela aventura.');
      const lista = [];
      for (const s of camp.wiki.secoes) if (s.tipo === 'perigos') for (const c of s.categorias) for (const e of c.entradas) if (e.criatura) lista.push({ e, cat: c.nome });
      let fechar = () => {};
      const corpo = lista.length
        ? h(
            'div',
            { class: 'bat-escolha' },
            lista.map(({ e, cat }) =>
              h(
                'button',
                {
                  type: 'button', class: 'bat-opcao',
                  onClick: () => {
                    const cr = e.criatura;
                    const mesmos = bt.inimigos.filter((x) => x.ref === e.id).length;
                    const novo = { id: uid(), ref: e.id, nome: e.nome + (mesmos ? ' ' + (mesmos + 1) : ''), vida: cr.vida, arm: cr.armadura || 0 };
                    bt.inimigos.push(novo);
                    if (!bt.selIni) bt.selIni = novo.id;
                    salvar();
                    fechar();
                    redesenhar();
                  },
                },
                retratoEl(e.criatura.imagem || e.imagem, e.nome, 'bat-opcao-img'),
                h('span', { class: 'bat-opcao-txt' }, h('strong', {}, e.nome), h('small', {}, `${cat} · Vida ${e.criatura.vida} · Iniciativa ${B.iniciativaCriatura(e.criatura).texto}`))
              )
            )
          )
        : h('p', { class: 'vazio' }, 'Nenhuma criatura na Wiki. Crie uma em Wikis › Perigos › Inimigos.');
      fechar = RPG.modal({ titulo: 'Adicionar criatura à batalha', corpo, botoes: [{ texto: 'Fechar' }] });
    }

    // ---------- coluna do meio: histórico ----------
    function construirLista() {
    const logVis = visiveis != null ? bt.log.slice(0, Math.max(0, visiveis)) : bt.log;
    const nomesLog = [...(camp.grupo || []).map((f) => f.nome), ...bt.inimigos.map((x) => x.nome)].filter(Boolean).sort((a, b) => b.length - a.length);
    const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const reLog = new RegExp('(' + [...nomesLog.map(esc), '\\d+ de dano', '(?:recupera|regenerou) \\d+ de Vida'].join('|') + ')', 'g');
    const rico = (t) =>
      String(t)
        .split(reLog)
        .map((p, n) => {
          if (n % 2 === 0) return p;
          if (/de dano$/.test(p)) return h('span', { class: 'log-dano' }, p);
          if (/de Vida$/.test(p) && /^(recupera|regenerou)/.test(p)) return h('span', { class: 'log-cura' }, p);
          return h('strong', { class: 'log-nome' }, p);
        });
    const ultimaVis = logVis[logVis.length - 1];
    const linhaLog = (l) => h('li', { class: 'bat-log-l k-' + l.k + (visiveis != null && l === ultimaVis ? ' nova' : '') }, ...rico(l.t));
    const grupos = [];
    for (const l of logVis) {
      if (l.k === 'rodada' || !grupos.length) grupos.push({ cab: l.k === 'rodada' ? l : null, itens: l.k === 'rodada' ? [] : [l] });
      else grupos[grupos.length - 1].itens.push(l);
    }
    const blocosLog = grupos.map((g, n) =>
      g.cab
        ? h('li', { class: 'bat-log-grupo' }, h('details', n === grupos.length - 1 ? { open: true } : {}, h('summary', {}, g.cab.t.replace(/—/g, '').trim()), h('ol', { class: 'bat-log-lista' }, ...g.itens.map(linhaLog))))
        : g.itens.map(linhaLog)[0]
    );
    return h('ol', { class: 'bat-log-lista' }, ...(logVis.length ? blocosLog : [h('li', { class: 'bat-log-vazio' }, 'Escolha um ataque ou defesa para começar o combate.')]));
    }
    // resumo abaixo do histórico: abatidos, fugitivos e itens derrubados
    function painelResumo() {
      const abatidos = bt.inimigos.filter((x) => x.vida <= 0 && !x.fugiu);
      const jogAbatidos = (camp.grupo || []).filter((f) => jogCaidoF(f));
      const fugiram = bt.inimigos.filter((x) => x.fugiu);
      const butim = bt.butim || [];
      if (!abatidos.length && !jogAbatidos.length && !fugiram.length && !butim.length) return null;
      const mini = (nome, imagem, dica) => h('div', { class: 'res-mini', title: dica || nome }, imagem ? h('img', { src: imagem, alt: nome }) : h('span', { class: 'res-sem' }, (nome || '?').charAt(0)), h('small', {}, nome));
      const grupo = (titulo, itens) => (itens.length ? h('div', { class: 'res-grupo' }, h('div', { class: 'res-t' }, titulo), h('div', { class: 'res-lista' }, ...itens)) : null);
      return h('div', { class: 'bat-resumo' },
        grupo(`☠️ Abatidos (${abatidos.length + jogAbatidos.length})`, [...jogAbatidos.map((f) => mini(f.nome, f.imagem, `${f.nome} (personagem)`)), ...abatidos.map((x) => mini(x.nome, montarIni(x).imagem))]),
        grupo(`🏃 Fugiram (${fugiram.length})`, fugiram.map((x) => mini(x.nome, montarIni(x).imagem))),
        grupo(`🎁 Itens derrubados (${butim.length})`, butim.map((b) => mini(b.nome, b.imagem, `${b.nome} — de ${b.de}`)))
      );
    }
    const lista = construirLista();
    const aviso = fim ? (todosIniCaidos ? 'Vitória!' : 'Derrota…') : jogCaido ? `${jog.nome} caiu: troque de personagem` : jog && ini ? (bt.emCombate ? `Rodada ${bt.rodada + 1}` : 'Combate ainda não começou') : 'Escolha os dois lados';
    const meio = h(
      'div',
      { class: 'bat-meio' },
      h('h3', { class: 'bat-lado-t' }, 'Histórico da batalha'),
      h(
        'div',
        { class: 'bat-ritmo' },
        h('label', { title: 'Velocidade da narração da batalha' }, 'Ritmo ', h('select', { 'aria-label': 'Ritmo da batalha', onChange: (ev) => { try { localStorage.setItem('rpgsolo.batRitmo', ev.target.value); } catch (e) {} } }, ...Object.entries(RITMOS).map(([k, r]) => h('option', { value: k, selected: ritmoAtual() === k }, r.nome)))),
        h('button', { type: 'button', class: 'btn pequeno bat-pular', hidden: !ocupado, title: 'Mostra tudo o que falta acontecer agora', onClick: pular }, '⏭ Pular')
      ),
      h('div', { class: 'bat-vez' }, aviso),
      jog && ini && !fim && !jogCaido && !iniCaido ? h('p', { class: 'dica' }, empatou(jog, ini) ? `🪙 Empate de Iniciativa: cara ou coroa → ${ordenar([{ ...jog, q: jog.nome }, { ...ini, q: ini.nome }])[0].q} age primeiro` : `Maior Iniciativa: ${ordenar([{ ...jog, q: jog.nome }, { ...ini, q: ini.nome }])[0].q}`) : null,
      h('div', { class: 'bat-log', onClick: () => ocupado && pular() }, lista),
      painelResumo(),
      bt.inimigos.length || bt.log.length
        ? h(
            'button',
            {
              type: 'button', class: 'btn pequeno perigo-suave',
              onClick: async () => {
                if (ocupado) return RPG.toast('Espere a rodada terminar.');
                if (!(await RPG.confirmar('Encerrar a batalha? As criaturas saem da tela e o histórico é apagado (a Vida do personagem continua como está).', 'Encerrar'))) return;
                bt.inimigos = [];
                bt.aliados = [];
                bt.butim = [];
                bt.selIni = '';
                bt.emCombate = false;
                bt.rodada = 0;
                bt.log = [];
                bt.desempate = {};
                ultimaIni = '';
                ultimaJog = '';
                salvar();
                redesenhar();
              },
            },
            'Encerrar batalha'
          )
        : null
    );

    container.replaceChildren(
      h(
        'div',
        { class: 'bat' },
        h('div', { class: 'bat-lado-col' }, h('section', { class: 'bat-fila-col' }, fila(jogadores, jog, trocarPara)), janelaJogador()),
        meio,
        h(
          'div',
          { class: 'bat-lado-col' },
          h(
            'section',
            { class: 'bat-fila-col' },
            fila(
              inimigos,
              ini,
              (x) => {
                if (ocupado) return;
                if (bt.emCombate && !fim) return verFicha(x); // durante o combate as criaturas trocam sozinhas: aqui só dá para ver a ficha
                bt.selIni = x.id;
                salvar();
                redesenhar();
              },
              h('button', { type: 'button', class: 'bat-ret bat-mais autor', onClick: () => (ocupado ? null : adicionarCriatura()) }, h('span', { class: 'mais' }, '+'), h('span', {}, 'Criatura'))
            )
          ),
          janelaCriatura()
        )
      )
    );
    const l = container.querySelector('.bat-log');
    if (l) l.scrollTop = l.scrollHeight;
    // caixas de Vida que acabaram de esvaziar dão um flash vermelho
    for (const [lado, id] of [['jog', jog && jog.id], ['ini', ini && ini.id]]) {
      const pp = container.querySelector(`.bat-janela[data-lado="${lado}"] .pips`);
      if (!pp || !id) { vidaAntes[lado] = null; continue; }
      const caixas = [...pp.querySelectorAll('.pip')];
      const n = caixas.filter((c) => c.classList.contains('on')).length;
      const ant = vidaAntes[lado];
      if (ant && ant.id === id && n < ant.n) caixas.slice(n, ant.n).forEach((c) => c.classList.add('perdeu'));
      vidaAntes[lado] = { id, n };
    }
  }

  // há uma batalha em andamento? (criaturas vivas na tela de Batalha ou combate já começado)
  RPG.emBatalha = (camp) => {
    const bt = (camp || (RPG.getCamp && RPG.getCamp()) || {}).batalha;
    return !!(bt && (bt.emCombate || (bt.inimigos || []).some((x) => x.vida > 0)));
  };
  RPG.avisoBatalha = () => RPG.toast('⚔ Há uma batalha em andamento: termine ou encerre a batalha (aba Batalha) antes de andar.');
  RPG.batalha = { render };
})();
