// Transporte do grupo: montarias, carroças e barcos. Mudam o tempo de viagem, a carga de mantimentos e exigem cuidados.
// Dados: camp.transporte = { lista:[{id,nome,tipo,ic,vel,carga,saude,custo,ativo}] }  (vel = multiplicador do tempo; 0,65 = 35% mais rápido)
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (t, a, ...c) => RPG.h(t, a, ...c.filter((x) => x !== null && x !== undefined && x !== false));
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const camp = () => RPG.getCamp();
  const AGUA = /água|rio|lago|mar\b|oceano|costa|ilha/i;
  const PRESETS = [
    { nome: 'Cavalo', tipo: 'montaria', ic: '🐎', vel: 0.65, carga: 10, custo: 30, valor: 75, dica: 'Rápido em qualquer terreno; precisa de ração (1 comida/dia).' },
    { nome: 'Mula', tipo: 'montaria', ic: '🫏', vel: 0.85, carga: 25, custo: 15, valor: 30, dica: 'Lenta, mas carrega muita coisa.' },
    { nome: 'Camelo', tipo: 'montaria', ic: '🐪', vel: 0.75, carga: 20, custo: 25, valor: 50, dica: 'Aguenta o deserto.' },
    { nome: 'Carroça', tipo: 'carroca', ic: '🛒', vel: 0.8, carga: 40, custo: 20, valor: 60, dica: 'Muita carga. Rápida em estrada, lenta fora dela.' },
    { nome: 'Barco', tipo: 'barco', ic: '⛵', vel: 0.5, carga: 30, custo: 25, valor: 90, dica: 'Metade do tempo na água; em terra firme não ajuda.' },
    { nome: 'Moto', tipo: 'montaria', ic: '🏍️', vel: 0.5, carga: 5, custo: 40, valor: 120, dica: 'Veículo motorizado (cenários modernos).' },
  ];
  const db = () => { const c = camp(); const t = (c.transporte = c.transporte && typeof c.transporte === 'object' ? c.transporte : { lista: [] }); t.lista = Array.isArray(t.lista) ? t.lista : []; return t; };
  function normalizar(x) {
    x = x && typeof x === 'object' ? x : {};
    return { lista: (Array.isArray(x.lista) ? x.lista : []).filter((v) => v && typeof v === 'object').slice(0, 8).map((v) => ({ id: String(v.id || RPG.uid()), nome: String(v.nome || 'Transporte').slice(0, 40), tipo: ['montaria', 'carroca', 'barco'].includes(v.tipo) ? v.tipo : 'montaria', ic: String(v.ic || '🐎').slice(0, 4), vel: Math.max(0.3, Math.min(1.5, Number(v.vel) || 1)), carga: lim(parseInt(v.carga, 10) || 0, 0, 999), saude: lim(parseInt(v.saude, 10) || 0, 0, 10), custo: lim(parseInt(v.custo, 10) || 0, 0, 99999), ativo: !!v.ativo })) };
  }
  const ativos = () => db().lista.filter((v) => v.ativo && v.saude > 0);
  function ehAgua(mp, chave) {
    const t = (mp.terreno || {})[chave] || 'planicie';
    const x = RPG.terrenos ? RPG.terrenos()[t] : null;
    return t === 'agua' || AGUA.test(x && x.nome ? x.nome : String(t));
  }
  const capacidade = (c) => 10 * Math.max(1, (c.grupo || []).length) + ativos().reduce((s, v) => s + v.carga, 0);
  const carregado = (mp) => { const v = RPG.viagem.cfg(mp); return v.comida + v.agua; };
  const sobrecarga = (c) => !!(c.mapa && carregado(c.mapa) > capacidade(c));
  // multiplicador do tempo para entrar no hexágono `destino`
  function fator(mp, destino) {
    const c = camp();
    if (!c || !mp) return 1;
    let f = 1;
    const agua = ehAgua(mp, destino);
    const estrada = !!(mp.estradas && mp.estradas[destino]);
    for (const v of ativos()) {
      if (v.tipo === 'barco') { if (agua) f = Math.min(f, v.vel); }
      else if (agua) continue;
      else if (v.tipo === 'carroca') f = Math.min(f, estrada ? v.vel : 1.25);
      else f = Math.min(f, v.vel);
    }
    return sobrecarga(c) ? f * 1.25 : f;
  }
  // a cada dia: ração das montarias e desgaste
  function aoPassarDias(c, n) {
    const t = db();
    const viaj = c.mapa && c.mapa.grupo;
    for (const v of t.lista) {
      if (!v.ativo || v.saude <= 0) continue;
      for (let i = 0; i < Math.min(n, 10); i++) {
        if (v.tipo === 'montaria' && v.ic !== '🏍️') {
          const m = c.mapa && RPG.viagem.cfg(c.mapa);
          if (m && m.comida > 0) m.comida -= 1; else v.saude = Math.max(0, v.saude - 1);
        } else if (viaj && Math.random() < 0.25) v.saude = Math.max(0, v.saude - 1);
        if (v.saude === 0) { v.ativo = false; RPG.diario.registrar(`⚠️ ${v.ic} ${v.nome} não aguenta mais e precisa de cuidados.`); RPG.toast(`${v.ic} ${v.nome} precisa de cuidados!`); break; }
      }
    }
  }
  function card(salvar, redesenhar) {
    const c = camp();
    const t = db();
    const cap = capacidade(c);
    const car = c.mapa ? carregado(c.mapa) : 0;
    const add = () => {
      const sel = h('select', { class: 'sel' }, ...PRESETS.map((p, i) => h('option', { value: i }, `${p.ic} ${p.nome} — ${p.dica}`)));
      RPG.modal({ titulo: 'Novo transporte', corpo: h('div', { class: 'ml-form' }, sel, h('small', { class: 'dica' }, 'O valor de compra é só uma sugestão de preço para usar nos serviços e eventos.')), botoes: [{ texto: 'Cancelar' }, { texto: 'Adicionar', tipo: 'primario', onClick: () => { if (t.lista.length >= 8) return RPG.toast('Máximo de 8.'); const p = PRESETS[+sel.value]; t.lista.push({ id: RPG.uid(), nome: p.nome, tipo: p.tipo, ic: p.ic, vel: p.vel, carga: p.carga, saude: 10, custo: p.custo, ativo: t.lista.length === 0 }); salvar(); redesenhar(); } }] });
    };
    return h('section', { class: 'or-card' }, h('h3', {}, '🐎 Transporte'),
      h('p', { class: 'dica' }, 'Montarias, carroças e barcos mudam o tempo de viagem. Montarias comem 1 de comida por dia. Mantimentos acima da capacidade deixam o grupo 25% mais lento.'),
      h('div', { class: 'tr-cap' + (c.mapa && car > cap ? ' mau' : '') }, `🎒 Carga: ${car} / ${cap}${c.mapa && car > cap ? ' — sobrecarregados!' : ''}`),
      ...(t.lista.length ? t.lista.map((v) => h('div', { class: 'ml-mal tr-item' + (v.saude <= 0 ? ' ml-maldição' : '') },
        h('span', { class: 'ml-ic' }, v.ic),
        h('div', { class: 'ml-txt' }, h('b', {}, v.nome), h('small', { class: 'dica' }, `tempo ×${v.vel} · carga +${v.carga} · cuidado ${v.saude}/10`), h('div', { class: 'ac-barra' }, h('i', { style: `width:${v.saude * 10}%` }))),
        h('label', { class: 'or-auto', title: 'Usar na viagem' }, h('input', { type: 'checkbox', checked: v.ativo, disabled: v.saude <= 0, onChange: (e) => { v.ativo = e.target.checked; salvar(); redesenhar(); } }), ' Em uso'),
        h('button', { type: 'button', class: 'btn pequeno', title: 'Gasta 1 de comida: +3 de cuidado', onClick: () => { const m = c.mapa && RPG.viagem.cfg(c.mapa); if (!m || m.comida < 1) return RPG.toast('Sem comida nos mantimentos.'); m.comida -= 1; v.saude = Math.min(10, v.saude + 3); salvar(); redesenhar(); } }, '🍎 Cuidar'),
        h('button', { type: 'button', class: 'btn pequeno', title: `Paga ${v.custo} de ouro do personagem ativo e recupera tudo`, onClick: () => { const f = RPG.diario.ativa(); if (!f || (f.ouro || 0) < v.custo) return RPG.toast('Ouro insuficiente do personagem ativo.'); RPG.diario.darOuro(f, -v.custo, `cuidados de ${v.nome}`); v.saude = 10; salvar(); redesenhar(); } }, `🔧 Reparar (${v.custo})`),
        h('button', { type: 'button', class: 'btn-mini', 'aria-label': 'Remover', onClick: async () => { if (await RPG.confirmar(`Remover ${v.nome}?`, 'Remover')) { t.lista.splice(t.lista.indexOf(v), 1); salvar(); redesenhar(); } } }, '✕'))) : [h('p', { class: 'vazio' }, 'Nenhum transporte ainda.')]),
      h('button', { type: 'button', class: 'btn pequeno', onClick: add }, '+ Adicionar transporte'));
  }
  RPG.transporte = { PRESETS, normalizar, db, fator, capacidade, sobrecarga, aoPassarDias, card };
})();
