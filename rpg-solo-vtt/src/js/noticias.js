// Quadro de avisos das cidades: avisos escritos na Wiki (seção Notícias) + feitos do grupo tirados do Diário e da Agenda.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (t, p, ...k) => RPG.h(t, p, ...k.filter((x) => x != null && x !== false));
  const camp = () => RPG.getCamp();
  const dia = () => (camp().relogio || {}).dia || 1;
  const TIPOS = { promocao: ['🏷️', 'Promoção'], festival: ['🎉', 'Festival'], local: ['📍', 'Notícia local'], mundo: ['🌍', 'Notícia do mundo'], feito: ['🏅', 'Feito do grupo'] };
  const ANTECEDENCIA = 7; // dias antes do começo em que o aviso já aparece como "em breve"

  function daWiki(cidade) {
    const d = dia();
    const lista = [];
    for (const s of camp().wiki.secoes) if (s.tipo === 'noticias') for (const c of s.categorias) for (const e of c.entradas) {
      if (e.cidades && e.cidades.length && !e.cidades.includes(cidade.id)) continue;
      if (e.diaAte && e.diaAte < d) continue;
      if (e.diaDe && e.diaDe - d > ANTECEDENCIA) continue;
      const tipo = TIPOS[e.tipoAviso] ? e.tipoAviso : 'local';
      lista.push({ id: 'w:' + e.id, tipo, titulo: e.nome, texto: e.descricao || '', imagem: e.imagem || '', dia: e.diaDe || 0, emBreve: e.diaDe && e.diaDe > d ? e.diaDe - d : 0, ate: e.diaAte || 0, missaoRef: e.missaoRef || '' });
    }
    return lista;
  }
  // feitos do grupo: só o que já ficou guardado no Diário e na Agenda (nada é escrito à mão)
  function feitos() {
    const c = camp();
    const lista = [];
    for (const l of (c.diario || []).slice(-80)) {
      const t = String(l.texto || '');
      let m;
      if ((m = t.match(/^Missão concluída: (.+)$/))) lista.push({ id: 'd:' + l.id, tipo: 'feito', titulo: 'Aventureiros concluíram "' + m[1] + '"', texto: 'O grupo resolveu o assunto e a notícia já corre pela cidade.', dia: l.dia });
      else if ((m = t.match(/^🏅 (.+) agora é (.+) em (.+)$/))) lista.push({ id: 'd:' + l.id, tipo: 'feito', titulo: m[1] + ' foi promovido em ' + m[3], texto: 'Novo posto: ' + m[2] + '.', dia: l.dia });
    }
    for (const [npcId, r] of Object.entries(c.agenda || {})) {
      const ent = RPG.wiki.achaEntrada(npcId);
      if (!ent) continue;
      (r.hist || []).forEach((x, i) => {
        const m = String(x.txt || '').match(/^⬆ Agora é (.+)$/);
        if (m) lista.push({ id: 'a:' + npcId + ':' + x.dia + ':' + i, tipo: 'feito', titulo: 'O grupo ficou mais próximo de ' + ent.nome, texto: 'Dizem que agora ' + ent.nome + ' o(s) considera: ' + m[1] + '.', dia: x.dia });
      });
    }
    return lista;
  }
  function todos(cidade) {
    return [...daWiki(cidade), ...feitos()].sort((a, b) => (b.emBreve ? -1 : 0) - (a.emBreve ? -1 : 0) || (b.dia || 0) - (a.dia || 0));
  }
  // 1.123 — boatos para "Ouvir rumores": feitos do grupo e novidades que vêm aí
  function boatos(cidade) {
    const l = [];
    for (const a of feitos()) l.push({ txt: a.tipo === 'feito' ? 'Dizem por aí que ' + a.titulo.charAt(0).toLowerCase() + a.titulo.slice(1) + '.' : a.titulo, de: 'a conversa da rua' });
    for (const a of daWiki(cidade)) if (a.emBreve) l.push({ txt: `Comentam que vem aí: ${a.titulo}, em ${a.emBreve} ${a.emBreve === 1 ? 'dia' : 'dias'}.`, de: 'o Quadro de avisos' });
    return l;
  }
  const lidos = () => { const c = camp(); return c.avisosLidos || (c.avisosLidos = {}); };
  const contar = (cidade) => todos(cidade).filter((a) => !lidos()[a.id]).length;

  function abrir(cidade, ctx, voltar) {
    const ref = {};
    let filtro = 'todos';
    const D = RPG.diario;
    let lista = todos(cidade);
    const novos = new Set(lista.filter((a) => !lidos()[a.id]).map((a) => a.id)); // marca "novo" nesta abertura
    lista.forEach((a) => (lidos()[a.id] = 1));
    if (novos.size && RPG.aoMudarRelogio) RPG.aoMudarRelogio();
    const refaz = () => ref.f && ref.f();
    function missaoBloco(a) {
      const w = a.missaoRef && RPG.wiki.achaEntrada(a.missaoRef);
      if (!w) return null;
      const m = (camp().missoes || []).find((x) => x.wikiRef === w.id);
      let acao;
      if (m && m.status === 'concluida') acao = h('span', { class: 'dica' }, '✔ Concluída');
      else if (m && m.status === 'ativa') acao = h('button', { type: 'button', class: 'btn pequeno primario', onClick: () => { const l = D.concluir(m); RPG.toast('Missão concluída!' + (l.length ? ' ' + l.join(' · ') : '')); RPG.aoMudarRelogio && RPG.aoMudarRelogio(); desenhar(); } }, 'Concluir');
      else acao = h('button', { type: 'button', class: 'btn pequeno primario', onClick: () => { if (D.aceitarDaWiki(w, 'Quadro de avisos de ' + cidade.nome)) { RPG.toast('Missão aceita! Veja no Diário.'); RPG.aoMudarRelogio && RPG.aoMudarRelogio(); } desenhar(); } }, 'Aceitar');
      return h('div', { class: 'nt-missao' }, h('span', {}, '📜 ' + w.nome), acao);
    }
    const raiz = h('div', { class: 'nt-quadro' });
    function desenhar() {
      lista = todos(cidade);
      lista.forEach((a) => (lidos()[a.id] = 1));
      const itens = lista.filter((a) => filtro === 'todos' || a.tipo === filtro);
      const abas = [['todos', 'Todos'], ...Object.entries(TIPOS).map(([k, v]) => [k, v[0] + ' ' + v[1]])].filter(([k]) => k === 'todos' || lista.some((a) => a.tipo === k));
      raiz.replaceChildren(
        h('div', { class: 'nt-abas' }, abas.map(([k, n]) => h('button', { type: 'button', class: 'nt-aba' + (filtro === k ? ' ativa' : ''), onClick: () => { filtro = k; desenhar(); } }, n))),
        ...(itens.length ? itens.map((a) => h('div', { class: 'nt-cartao nt-' + a.tipo },
          a.imagem ? h('img', { class: 'nt-img', src: a.imagem, alt: '' }) : null,
          h('div', { class: 'nt-corpo' },
            h('div', { class: 'nt-topo' }, h('span', { class: 'nt-tipo' }, TIPOS[a.tipo][0] + ' ' + TIPOS[a.tipo][1]), novos.has(a.id) ? h('span', { class: 'nt-novo' }, 'novo') : null, a.emBreve ? h('span', { class: 'nt-breve' }, 'Em ' + a.emBreve + (a.emBreve === 1 ? ' dia' : ' dias')) : a.dia && a.tipo === 'feito' ? h('small', { class: 'dica' }, 'Dia ' + a.dia) : a.ate ? h('small', { class: 'dica' }, 'Até o dia ' + a.ate) : null),
            h('strong', {}, a.titulo), a.texto ? h('p', { class: 'nt-texto' }, a.texto) : null, missaoBloco(a)))) : [h('p', { class: 'dica' }, 'Nenhum aviso por enquanto. Crie avisos na Wiki, na seção Notícias.')]));
    }
    desenhar();
    ref.f = RPG.modal({ titulo: '📰 Quadro de avisos — ' + (cidade.nome || ''), corpo: raiz, botoes: [{ texto: 'Voltar', tipo: 'primario', onClick: voltar }] });
  }
  // resumo para o painel "Hoje em <cidade>": festas e promoções valendo hoje, e quantos feitos o grupo tem
  function hoje(cidade) {
    const d = dia();
    const ativos = daWiki(cidade).filter((a) => !a.emBreve && (!a.dia || a.dia <= d));
    return {
      festas: ativos.filter((a) => a.tipo === 'festival'),
      promos: ativos.filter((a) => a.tipo === 'promocao'),
      breve: daWiki(cidade).filter((a) => a.emBreve && (a.tipo === 'festival' || a.tipo === 'promocao')).sort((a, b) => a.emBreve - b.emBreve)[0] || null,
      feitos: feitos().length,
    };
  }
  // desconto (%) valendo hoje para uma loja: maior Promoção ativa cuja cidade contém a loja e que, se limitar as lojas, a inclua
  function descontoEm(ponto) {
    const C = camp(), d = dia();
    const viag = C.wiki.secoes.find((s) => s.id === 'viagens');
    if (!viag || !ponto) return { pct: 0, nome: '' };
    const todas = viag.categorias.flatMap((c) => c.entradas);
    // a loja, a cidade onde ela está e o que vem acima (até 3 níveis)
    const acima = new Set([ponto.id]);
    let nivel = [ponto.id];
    for (let i = 0; i < 3; i++) { nivel = todas.filter((e) => (e.pontos || []).some((p) => nivel.includes(p.ref))).map((e) => e.id); nivel.forEach((x) => acima.add(x)); if (!nivel.length) break; }
    let melhor = { pct: 0, nome: '' };
    for (const s of C.wiki.secoes) if (s.tipo === 'noticias') for (const c of s.categorias) for (const e of c.entradas) {
      if (e.tipoAviso !== 'promocao' || !(e.desconto > 0)) continue;
      if (e.diaDe && e.diaDe > d) continue;
      if (e.diaAte && e.diaAte < d) continue;
      if (e.cidades && e.cidades.length && !e.cidades.some((id) => acima.has(id))) continue;
      if (e.locais && e.locais.length && !e.locais.includes(ponto.id)) continue;
      if (e.desconto > melhor.pct) melhor = { pct: e.desconto, nome: e.nome };
    }
    return melhor;
  }
  RPG.noticias = { abrir, contar, hoje, descontoEm, boatos };
})();
