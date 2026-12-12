// Ajustes de conforto (valem para o programa inteiro, não para a campanha): abas visíveis, tamanho da interface, modo compacto e atalhos.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (t, a, ...c) => RPG.h(t, a, ...c.filter((x) => x !== null && x !== undefined && x !== false));
  const CHAVE = 'rpgsolo.ui';
  const PADRAO = { ocultas: [], escala: 100, compacto: false, mini: false, corArea: false, entalhe: 'runas', ultima: '' };
  let P = { ...PADRAO };
  try { const r = JSON.parse(localStorage.getItem(CHAVE) || 'null'); if (r && typeof r === 'object') P = { ocultas: Array.isArray(r.ocultas) ? r.ocultas.map(String).slice(0, 20) : [], escala: Math.max(80, Math.min(130, parseInt(r.escala, 10) || 100)), compacto: !!r.compacto, mini: !!r.mini, corArea: r.corArea === true, entalhe: r.entalhe === 'lua' ? 'lua' : 'runas', ultima: typeof r.ultima === 'string' ? r.ultima.slice(0, 20) : '' }; } catch (e) { /* sem armazenamento: usa o padrão */ }
  const gravar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(P)); } catch (e) { /* ok */ } };
  const oculta = (id) => id !== 'ficha' && P.ocultas.includes(id);
  function aplicar() {
    document.body.style.zoom = P.escala === 100 ? '' : String(P.escala / 100);
    document.body.classList.toggle('compacto', !!P.compacto);
    document.body.classList.toggle('sem-cor-area', !P.corArea);
    document.body.classList.toggle('entalhe-lua', P.entalhe === 'lua');
  }
  const ATALHOS = [['Alt + 1 … 9', 'Ir para a aba da barra lateral (na ordem em que aparecem)'], ['1 … 4', 'Batalha: usar a Habilidade de Combate de cada casa'], ['5 … 8', 'Usar o item da casa do Acesso rápido'], ['Ctrl + D', 'Nota rápida no Diário (de qualquer tela)'], ['Alt + D', 'Abrir os dados'], ['Ctrl + K', 'Buscar na Wiki'], ['?', 'Mostrar esta lista de atalhos'], ['Esc', 'Fechar a janela aberta']];

  function notaRapida() {
    const area = h('textarea', { rows: 4, class: 'cn-area', placeholder: 'Uma anotação rápida para o Diário… (Ctrl+Enter salva)' });
    const salvar = () => {
      const t = area.value.trim();
      if (!t) return false;
      RPG.cronica.nova('nota', t);
      if (RPG.aoMudarRelogio) RPG.aoMudarRelogio();
      RPG.toast('Anotado no Diário.');
      if (RPG.viewAtual && RPG.viewAtual() === 'diario') RPG.irPara('diario');
      return true;
    };
    RPG.modal({ titulo: '✍️ Nota rápida', corpo: h('div', { class: 'ml-form' }, area), botoes: [{ texto: 'Cancelar' }, { texto: 'Anotar', tipo: 'primario', onClick: () => salvar() }] });
    area.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && salvar()) document.querySelector('.modal-fundo') && document.querySelector('.modal-fundo').remove(); });
    setTimeout(() => area.focus(), 50);
  }
  function janelaAtalhos() {
    RPG.modal({ titulo: '⌨️ Atalhos do teclado', corpo: h('div', { class: 'aj-atalhos' }, ...ATALHOS.map(([k, d]) => h('div', { class: 'aj-linha' }, h('kbd', {}, k), h('span', {}, d)))), botoes: [{ texto: 'Fechar' }] });
  }
  function marcaEntalhe(b) { const pai = b.parentNode; Array.from(pai.children).forEach((x) => x.classList.toggle('ativo', x === b)); }
  function alternarMini() { P.mini = !P.mini; gravar(); }
  function janela(menu, redesenharMenu, extras) {
    extras = extras || {};
    let fecha = () => {};
    const atalho = (ic, nome, desc, fn) => h('button', { type: 'button', class: 'aj-cartao', onClick: () => { fecha(); fn(); } }, h('span', { class: 'aj-cartao-ic' }, ic), h('span', {}, h('b', {}, nome), h('small', {}, desc)));
    const esc = h('input', { type: 'range', min: 80, max: 130, step: 5, value: P.escala, 'aria-label': 'Tamanho da interface' });
    const escN = h('b', {}, P.escala + '%');
    esc.addEventListener('input', () => { P.escala = +esc.value; escN.textContent = P.escala + '%'; gravar(); aplicar(); });
    const comp = h('input', { type: 'checkbox', checked: P.compacto, onChange: (e) => { P.compacto = e.target.checked; gravar(); aplicar(); } });
    fecha = RPG.modal({ titulo: '⚙️ Ajustes', corpo: h('div', { class: 'aj-form' },
      h('h4', {}, 'Aparência e dados'),
      h('div', { class: 'aj-cartoes' }, extras.tema ? atalho('🎨', 'Tema', 'Cores e molduras do programa inteiro', extras.tema) : null, extras.backups ? atalho('💾', 'Backups', 'Cópias de segurança da campanha', extras.backups) : null, extras.pasta ? atalho('📁', 'Pasta de dados', 'Abre a pasta onde tudo é salvo', extras.pasta) : null),
      h('h4', {}, 'Abas do menu lateral'),
      h('p', { class: 'dica' }, 'Desligue as abas que você não usa para deixar o menu mais limpo. Os dados delas continuam salvos.'),
      h('div', { class: 'aj-abas' }, ...menu.map((m) => h('label', { class: 'aj-aba' }, h('input', { type: 'checkbox', checked: !oculta(m.id), disabled: m.id === 'ficha', onChange: (e) => { P.ocultas = P.ocultas.filter((x) => x !== m.id); if (!e.target.checked) P.ocultas.push(m.id); gravar(); redesenharMenu(); } }), ' ' + m.rot))),
      h('h4', {}, 'Estilo do entalhe (quadros internos)'),
      h('div', { class: 'aj-cartoes' },
        h('button', { type: 'button', class: 'aj-cartao' + (P.entalhe !== 'lua' ? ' ativo' : ''), 'data-entalhe': 'runas', onClick: (e) => { P.entalhe = 'runas'; gravar(); aplicar(); marcaEntalhe(e.currentTarget); } }, h('span', { class: 'aj-cartao-ic' }, 'ᚱ'), h('span', {}, h('b', {}, 'Runas gravadas'), h('small', {}, 'Veios de mana violeta'))),
        h('button', { type: 'button', class: 'aj-cartao' + (P.entalhe === 'lua' ? ' ativo' : ''), 'data-entalhe': 'lua', onClick: (e) => { P.entalhe = 'lua'; gravar(); aplicar(); marcaEntalhe(e.currentTarget); } }, h('span', { class: 'aj-cartao-ic' }, '☾'), h('span', {}, h('b', {}, 'Pedra lunar'), h('small', {}, 'Luar azul-prata')))),
      h('h4', {}, 'Tamanho da interface'), h('div', { class: 'or-linha' }, esc, escN),
      h('label', { class: 'aj-aba' }, comp, ' Modo compacto (menos espaço entre as coisas)'),
      h('label', { class: 'aj-aba' }, h('input', { type: 'checkbox', checked: P.corArea, onChange: (e) => { P.corArea = e.target.checked; gravar(); aplicar(); } }), ' Cor própria em cada aba (molduras e destaques mudam conforme a área)'),
      h('h4', {}, 'Efeitos do Estilo BG3'),
      h('label', { class: 'aj-aba' }, h('input', { type: 'checkbox', checked: RPG.efeitosPrefs.get().som, onChange: (e) => { RPG.efeitosPrefs.set('som', e.target.checked); if (e.target.checked) RPG.som.tocar('moeda'); } }), ' Sons da interface (cliques, golpes, moedas…)'),
      h('label', { class: 'aj-aba' }, h('input', { type: 'checkbox', checked: RPG.efeitosPrefs.get().brasas, onChange: (e) => RPG.efeitosPrefs.set('brasas', e.target.checked) }), ' Partículas de luz flutuantes no fundo'),
      h('label', { class: 'aj-aba' }, h('input', { type: 'checkbox', checked: RPG.efeitosPrefs.get().drama, onChange: (e) => RPG.efeitosPrefs.set('drama', e.target.checked) }), ' Rolagens dramáticas (tela escurece e o resultado aparece grande)'),
      h('label', { class: 'aj-aba' }, h('input', { type: 'checkbox', checked: RPG.efeitosPrefs.get().abertura, onChange: (e) => RPG.efeitosPrefs.set('abertura', e.target.checked) }), ' Tela de abertura ao abrir o programa ou trocar de campanha'),
      h('label', { class: 'aj-aba' }, h('input', { type: 'checkbox', checked: RPG.efeitosPrefs.get().leve, onChange: (e) => RPG.efeitosPrefs.set('leve', e.target.checked) }), ' Modo leve (sem brasas, transição e texturas — ajuda em computadores mais lentos)'),
      h('h4', {}, 'Atalhos'), h('div', { class: 'aj-atalhos' }, ...ATALHOS.map(([k, d]) => h('div', { class: 'aj-linha' }, h('kbd', {}, k), h('span', {}, d))))),
    botoes: [{ texto: 'Restaurar padrão', onClick: () => { P = { ...PADRAO, ocultas: [] }; gravar(); aplicar(); redesenharMenu(); } }, { texto: 'Fechar', tipo: 'primario' }] });
  }
  let ligado = false;
  function iniciarAtalhos(menuVisivel, irPara) {
    if (ligado) return;
    ligado = true;
    document.addEventListener('keydown', (e) => {
      const t = e.target;
      const digitando = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
      const modal = !!document.querySelector('.modal-fundo');
      if (e.altKey && /^[1-9]$/.test(e.key) && !modal) { const m = menuVisivel()[+e.key - 1]; if (m) { e.preventDefault(); irPara(m.id); } return; }
      if (e.altKey && (e.key === 'd' || e.key === 'D') && !modal) { e.preventDefault(); RPG.dados.janela(); return; }
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'd' || e.key === 'D') && !modal) { e.preventDefault(); notaRapida(); return; }
      if (e.key === '?' && !digitando && !modal) { e.preventDefault(); janelaAtalhos(); }
    });
  }
  const lembrar = (v) => { P.ultima = String(v || ''); gravar(); };
  RPG.ajustes = { alternarMini, lembrar, oculta, aplicar, janela, notaRapida, janelaAtalhos, iniciarAtalhos, prefs: () => P };
})();
