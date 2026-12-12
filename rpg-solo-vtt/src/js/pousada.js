// Tela cheia da Pousada (1.57): o dono à esquerda, o menu no meio (Hospedar-se, Comer e beber, Ouvir rumores…).
// Ao escolher "Hospedar-se" ou "Comer e beber", o dono atravessa a tela e as cartas dos serviços aparecem à esquerda.
// Descansos longos tocam uma animação (a tela escurece e o relógio corre). A regra de contratar fica em local.js (api.contratar).
// Reaproveita só o visual da cena do comércio (classes loja-*); o código é independente de mercado.js.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h, norm } = RPG;

  const ICONE = { quarto: '🛏️', refeicao: '🍲', bebida: '🍺', pacote: '🏨', outro: '✨' };
  // grupos do menu: que tipos de serviço aparecem em cada um
  const GRUPOS = [
    { id: 'quartos', txt: '🛏️ Hospedar-se', tipos: ['quarto', 'pacote'], titulo: '🛏️ Quartos e pacotes' },
    { id: 'comida', txt: '🍲 Comer e beber', tipos: ['refeicao', 'bebida'], titulo: '🍲 Comida e bebida' },
    { id: 'outros', txt: '✨ Outros serviços', tipos: ['outro'], titulo: '✨ Outros serviços' },
  ];
  const MIN_ANIMA = 120; // só anima quando passam 2 h ou mais (refeição e bebida não escurecem a tela)

  // api: { ponto, grupo[], ativo, nomeDono, relacao, imagemDono, olhaPara, mudarOlhar, textura, fala, imagemLocal, servicos[], rumores[],
  //        unit(sv), efeitos(sv), contratar(sv, lista, pagador) -> false | {total, apos}, relogio(), opcoes[{txt, fn | fala}], voltar, voltarLocal, chips[] }
  function abrir(api) {
    const moeda = api.moeda || RPG.moeda();
    document.querySelectorAll('.pous').forEach((x) => x.remove());
    const raiz = h('div', { class: 'merc loja pous modo-inicio', role: 'dialog', 'aria-modal': 'true', 'aria-label': api.ponto.nome || 'Pousada' });
    let olha = api.olhaPara === 'esquerda' ? 'esquerda' : 'direita';
    raiz.dataset.olha = olha;
    if (api.textura) raiz.dataset.tex = api.textura;
    let modo = 'inicio'; // inicio | quartos | comida | outros
    let animando = false;
    let fechado = false;
    const grupo = api.grupo || [];
    const sel = new Set(grupo.map((f) => f.id));
    let pagador = api.ativo || (grupo[0] && grupo[0].id) || 'cada';
    const quem = () => grupo.filter((f) => sel.has(f.id));

    const sair = (depois) => {
      if (fechado) return;
      fechado = true;
      document.removeEventListener('keydown', tecla, true);
      clearTimeout(tFala);
      raiz.classList.remove('on');
      setTimeout(() => raiz.remove(), 200);
      if (depois) depois();
    };
    const tecla = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      if (animando) return;
      if (modo !== 'inicio') irModo('inicio');
      else sair(api.voltar);
    };
    document.addEventListener('keydown', tecla, true);

    // ---------- cabeçalho ----------
    const relogioTxt = h('span', { class: 'pous-hora' });
    const cabecalho = h('header', { class: 'merc-topo loja-topo' },
      h('div', { class: 'merc-titulo' },
        h('h2', {}, api.ponto.nome || 'Pousada'),
        h('div', { class: 'loja-chips' }, ...(api.chips || []).map((c) => h('span', { class: 'bn-chip' }, c)))),
      h('div', { class: 'merc-bolsa' }, relogioTxt));
    const atualizaRelogio = () => {
      const r = api.relogio();
      const p = RPG.relogio.periodo(r.min);
      relogioTxt.textContent = `${p.icone} Dia ${r.dia} · ${RPG.relogio.hora(r.min)}`;
    };

    // ---------- o dono, com balão de fala ----------
    let tFala = 0;
    const textoFala = h('span', { class: 'loja-fala-txt' });
    const balao = h('div', { class: 'loja-fala' }, textoFala);
    const fala = (txt, ms) => {
      clearTimeout(tFala);
      textoFala.textContent = txt || '';
      balao.classList.toggle('vazio', !txt);
      balao.classList.remove('pop');
      void balao.offsetWidth;
      balao.classList.add('pop');
      if (ms) tFala = setTimeout(() => fala(api.fala || ''), ms);
    };
    const palco = h('section', { class: 'loja-dir', 'aria-label': 'Dono da pousada' },
      balao,
      h('div', { class: 'loja-dono' }, api.imagemDono ? h('img', { class: 'loja-dono-img', src: api.imagemDono, alt: api.nomeDono || '' }) : h('div', { class: 'loja-dono-img vazio' }, '🧑‍🍳')),
      h('div', { class: 'loja-placa' }, h('strong', {}, api.nomeDono || 'Estalajadeiro'), api.relacao ? h('span', { class: 'rel-chip rel-' + norm(api.relacao) }, api.relacao) : null,
        api.imagemDono && api.mudarOlhar ? h('button', { type: 'button', class: 'loja-inverte', title: 'A arte está olhando para o lado errado? Clique para inverter (fica salvo neste personagem).', 'aria-label': 'Inverter o lado para onde a arte olha', onClick: () => { olha = olha === 'direita' ? 'esquerda' : 'direita'; raiz.dataset.olha = olha; api.mudarOlhar(olha); } }, '⇋') : null));

    // ---------- painel das cartas (à esquerda) ----------
    const titulo = h('h3', {});
    const chips = h('div', { class: 'serv-chips' });
    const selPaga = h('select', { class: 'sel', 'aria-label': 'Quem paga', onChange: (ev) => ((pagador = ev.target.value), desenhar()) });
    const faixa = h('div', { class: 'pous-faixa' },
      h('div', { class: 'serv-quem' }, h('span', { class: 'esp-rot' }, 'Quem vai usar'), chips),
      h('label', { class: 'serv-paga' }, h('span', { class: 'esp-rot' }, 'Quem paga'), selPaga));
    const grade = h('div', { class: 'merc-grade pous-grade' });
    const pLista = h('section', { class: 'merc-painel loja-esq pous-lista' }, h('div', { class: 'merc-painel-topo' }, titulo), faixa, grade,
      h('p', { class: 'dica pous-dica' }, 'O preço vale por personagem marcado. Quartos e pacotes passam o tempo no relógio e dão descanso só a quem os usou.'));

    function carta(sv) {
      const lista = quem();
      const u = api.unit(sv);
      const efs = api.efeitos(sv);
      return h('div', { class: 'pous-carta pous-' + sv.tipo },
        h('div', { class: 'pous-arte' }, ICONE[sv.tipo] || '✨'),
        h('div', { class: 'merc-info' },
          h('strong', { class: 'merc-nome' }, sv.nome),
          sv.descricao ? h('p', { class: 'pous-desc' }, sv.descricao) : null,
          h('div', { class: 'merc-chips' }, efs.map((t) => h('span', { class: 'efeito-chip' }, t)))),
        h('div', { class: 'merc-base' },
          h('span', { class: 'merc-preco' + (u ? '' : ' sem') }, u ? '🪙 ' + u : 'grátis', lista.length > 1 && u ? h('small', {}, ` ×${lista.length} = ${u * lista.length}`) : null),
          h('button', { type: 'button', class: 'btn pequeno primario', disabled: !lista.length || animando, onClick: () => contratar(sv) }, 'Contratar')));
    }

    function desenhar() {
      atualizaRelogio();
      chips.replaceChildren(...grupo.map((f) => h('button', { type: 'button', class: 'serv-chip' + (sel.has(f.id) ? ' on' : ''), title: `${moeda.nome}: ${api.ouroDe(f)}`, 'aria-pressed': sel.has(f.id) ? 'true' : 'false', onClick: () => { sel.has(f.id) ? sel.delete(f.id) : sel.add(f.id); desenhar(); } }, f.nome)));
      selPaga.replaceChildren(...grupo.map((f) => h('option', { value: f.id, selected: pagador === f.id }, `${f.nome} (${api.ouroDe(f)} ${moeda.nl})`)), h('option', { value: 'cada', selected: pagador === 'cada' }, 'Cada um paga o seu'));
      const g = GRUPOS.find((x) => x.id === modo);
      if (!g) return;
      titulo.textContent = g.titulo;
      const itens = (api.servicos || []).filter((sv) => g.tipos.includes(sv.tipo));
      grade.replaceChildren(...(itens.length ? itens.map(carta) : [h('p', { class: 'merc-vazio' }, 'Nada disponível.')]));
    }

    // ---------- contratar + animação de descanso ----------
    function contratar(sv) {
      if (animando) return;
      const ante = api.relogio();
      const r = api.contratar(sv, quem(), pagador);
      if (!r) return;
      const dep = api.relogio();
      const delta = (dep.dia - ante.dia) * 1440 + (dep.min - ante.min);
      if (delta >= MIN_ANIMA) anima(sv, ante, delta, r.apos);
      else { desenhar(); fala('Combinado! ' + (sv.tipo === 'refeicao' || sv.tipo === 'bebida' ? 'Aproveite.' : ''), 2400); if (r.apos) r.apos(); }
    }
    const sono = h('div', { class: 'pous-sono', 'aria-live': 'polite' });
    function anima(sv, ante, delta, apos) {
      animando = true;
      const icone = h('div', { class: 'pous-sono-ic' });
      const hora = h('div', { class: 'pous-sono-hora' });
      sono.replaceChildren(icone, h('div', { class: 'pous-sono-nome' }, sv.nome + '…'), hora);
      raiz.classList.add('dormindo');
      const t0 = ante.dia * 1440 + ante.min;
      const dur = Math.min(3600, 1500 + delta * 4);
      const passo = (m) => {
        const dia = Math.floor(m / 1440), min = Math.floor(m % 1440);
        const p = RPG.relogio.periodo(min);
        icone.textContent = p.icone;
        hora.textContent = `Dia ${dia} · ${RPG.relogio.hora(min)}`;
      };
      passo(t0);
      const ini = performance.now() + 450; // espera a tela escurecer
      const quadro = (agora) => {
        if (fechado) return;
        const t = Math.max(0, Math.min(1, (agora - ini) / dur));
        const e = t * t * (3 - 2 * t);
        passo(t0 + delta * e);
        if (t < 1) return requestAnimationFrame(quadro);
        setTimeout(() => {
          raiz.classList.remove('dormindo');
          animando = false;
          desenhar();
          fala('Bom dia! Foi uma boa estadia, não foi?', 3200);
          if (apos) apos();
        }, 500);
      };
      requestAnimationFrame(quadro);
    }

    // ---------- menu do meio ----------
    const ops = h('div', { class: 'loja-ops' });
    const opsIn = h('div', { class: 'loja-ops-in' });
    ops.append(opsIn);
    const fim = h('div', { class: 'loja-fim' });
    const meio = h('nav', { class: 'loja-meio', 'aria-label': 'Opções' }, ops, fim);
    const botao = (txt, fn, classe) => h('button', { type: 'button', class: 'btn loja-op' + (classe ? ' ' + classe : ''), onClick: fn }, txt);
    let ultimo = -1;
    const rumores = api.rumores || [];
    function sorteiaRumor() {
      if (!rumores.length) return;
      let i = Math.floor(Math.random() * rumores.length);
      if (rumores.length > 1 && i === ultimo) i = (i + 1) % rumores.length; // não repete o mesmo seguido
      ultimo = i;
      fala('🗣️ “' + rumores[i] + '”');
    }
    function desenharMenu() {
      const lista = [];
      for (const g of GRUPOS) {
        if (!(api.servicos || []).some((sv) => g.tipos.includes(sv.tipo))) continue;
        lista.push(botao(g.txt, () => irModo(modo === g.id ? 'inicio' : g.id), modo === g.id ? 'ativa' : ''));
      }
      if (rumores.length) lista.push(botao('🗣️ Ouvir rumores', sorteiaRumor));
      for (const o of api.opcoes || []) lista.push(botao(o.txt, () => (o.fala ? fala(o.fala) : sair(o.fn))));
      opsIn.replaceChildren(...lista);
      lista.forEach((b, i) => b.style.setProperty('--i', i));
      fim.replaceChildren(...[api.voltarLocal ? botao('‹ Voltar', () => sair(api.voltarLocal)) : null, botao('Sair', () => sair())].filter(Boolean));
    }
    function irModo(novo) {
      if (novo === modo || animando) return;
      modo = novo;
      // "modo-comprar" reaproveita a cena do comércio: o dono atravessa a tela e a lista aparece à esquerda
      raiz.classList.toggle('modo-inicio', novo === 'inicio');
      raiz.classList.toggle('modo-comprar', novo !== 'inicio');
      desenharMenu();
      desenhar();
      if (novo === 'inicio') fala(api.fala || '');
    }

    raiz.append(
      h('div', { class: 'loja-fundo' }, api.imagemLocal ? h('img', { src: api.imagemLocal, alt: '' }) : null),
      h('div', { class: 'loja-veu' }),
      cabecalho,
      h('div', { class: 'loja-cena' }, pLista, meio, palco),
      sono,
      h('p', { class: 'merc-rodape' }, 'Esc volta/sai.')
    );
    document.body.append(raiz);
    desenharMenu();
    desenhar();
    fala(api.fala || '');
    requestAnimationFrame(() => raiz.classList.add('on'));
    return () => sair();
  }

  RPG.pousada = { abrir };
})();
