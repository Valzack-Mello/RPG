/* Guia de Viagens — vira a anotação "📘 Guia: Viagens" em cada campanha.
   ⚠️ SEMPRE que uma regra de viagem mudar: edite o texto abaixo e some 1 em VERSAO.
   Ao abrir a campanha, o jogo troca o texto da anotação pelo novo. */
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const VERSAO = 13;
  const TEXTO = `📘 GUIA DE VIAGENS (guia v${VERSAO} — atualizado junto com o jogo)

▌00. ORÁCULO, MORAL E FOGO (abas Oráculo e Acampar)
• Oráculo: pergunta Sim/Não com probabilidade e Fator de Caos (1–9); número duplo no d100 pode gerar evento aleatório. "Testar cena" (d10 ≤ caos: alterada ou interrompida). Geradores de nome, NPC, rumor e palavras-semente, e tabelas próprias ("1-5: texto"). Tudo vai pro Diário se a opção estiver ligada.
• Acampar: Moral geral (0–10; ≥8 dá +1 e ≤3 dá −1 nas atividades) e laços entre pares. Fogo de acampamento: cada personagem faz 1 atividade por dia (cozinhar gasta 1 comida e sacia, caçar/pescar trazem comida, vigiar, afiar armas = +1 de dano por 3 rodadas, conversar mexe no laço, descansar +1 de vida). "Encerrar a noite": pares com laço ≤2 brigam com 1 chance em 6.
• Eventos: comando "Moral do grupo" e condição "Moral geral do grupo…".
• Aba Grupo (antiga Acampar) também tem: Doenças e maldições (duram dias; causam dano de vida e/ou derrubam medidores por dia; somem sozinhas ou pagando um curandeiro), Reputação (−10 a +10 por facção; define a relação, que muda preços e patrulhas) e Clima automático por estação. Tempestade/neve/chuva ácida dão −1 no fogo; território de facção aliada +1 e hostil −1. Eventos ganharam os comandos "Doença/veneno/maldição" e "Reputação".
• Transporte (aba Grupo): cavalo, mula, camelo, carroça, barco ou moto. O tempo de cada passo no mapa é multiplicado pela velocidade (barco só na água; carroça só é rápida em estrada). Montarias comem 1 de comida por dia; sem comida perdem cuidado, e a 0 param de funcionar até serem cuidadas (🍎 gasta comida, 🔧 paga ouro). Mantimentos acima da capacidade (10 por personagem + carga do transporte) deixam o grupo 25% mais lento.
• Perseguição (aba Grupo): distância de 0 a 10. A cada rodada: Correr, Atalho arriscado ou Esconder-se. Transporte (+2), moral e exaustão mudam o d20. Eventos têm o comando "Iniciar uma perseguição".
• Ofícios (aba): materiais do grupo (adicione, ou 🌿 Coletar o que foi descoberto no hexágono, 30 min) e receitas. Fabricar gasta os ingredientes e rola d20 contra a dificuldade: falha perde metade dos materiais (1 natural perde tudo), 10 acima da dificuldade rende a mais. O resultado pode ir ao inventário (precisa de uma entrada com o mesmo nome na Wiki), aos mantimentos ou aos materiais. Eventos têm o comando "Materiais de ofício".
• Diário: o Registro tem busca, filtros (Oráculo, Grupo, Exploração, Mundo, Ouro, Missões), ⭐ favoritos, ✍️ notas suas, 🎬 capítulos e 📄 exportar crônica (arquivo .md). Guarda até 1000 linhas. No Oráculo, as listas 🧵 Fios da trama e 👥 Personagens alimentam os eventos aleatórios.
• Conforto: botão ⚙️ Ajustes (esconder abas, tamanho da interface, modo compacto), ✍️ Nota rápida (Ctrl+D), Alt+1…9 troca de aba, Alt+D abre os dados, ? mostra os atalhos. O programa lembra a última aba aberta.
• Masmorra (aba): gera salas ligadas por portas, reveladas conforme o grupo explora (10 min por sala). Salas: criaturas (vão para a Batalha), tesouro, armadilha, enigma, descanso e o chefe na mais distante.

▌0. EVENTOS (aba Eventos, abaixo de Batalha)
• Cada evento tem: GATILHO (a cada passo da viagem, entrar em terreno, chegar a local, explorar, acampar, hora do dia, interagir com marcador, missão, manual), CONDIÇÕES (terreno, período, estação, dia, hexágono, item, variável, evento já ocorrido, medidor), RECARGA (só uma vez / sempre / a cada N dias; para a campanha toda ou por hexágono) e COMANDOS em ordem.
• Comandos: texto, escolha com ramos, rolar tabela (1d20, 2d20, 1d100… com faixas), ouro, item, saciar sede/fome, mudar medidor, mantimentos, dano, criatura na Batalha, missão, relação, passar tempo, variável, marcar o hexágono (cria algo para interagir), anotar no Diário, executar outro evento.
• Marcador com evento: botão direito no hexágono › "▶ Interagir". Ex.: macieira (recarga 30 dias por hexágono) e poço (tabela 1d20: criatura ou água).
• Gatilhos de sistema: 🌡️ medidor chega a 0 (ou 10) — com nome do medidor opcional; 🍖 faltou comida/água ao virar o dia; ⚔ fim de batalha (vitória/derrota). No texto, {personagem} é quem teve o medidor. Ponha recarga (ex.: 1 dia) para o evento não repetir.
• Lógica: comando "Se… então… senão" (usa as mesmas condições); condições com E (todas) ou OU (pelo menos uma); PRIORIDADE (0–9: só os de maior prioridade entram no sorteio) e PESO (entre iguais, maior peso = mais chance). Se a chance falhar, tenta o próximo candidato.
• Eventos com NPC: gatilho "Ao interagir com um personagem" + escolha do personagem da Wiki; roda pelo botão "💬 Interagir" no cartão do personagem (vários eventos = o jogo pergunta qual). No texto, {npc} vira o nome; no comando Relação, deixar vazio = o NPC do evento; condição "Relação do NPC é…" disponível.
• Painel do hexágono: clique num hexágono já revelado (ou botão direito › Informações) para ver terreno, perigo, marcadores (▶ Interagir) e as DESCOBERTAS: 🌿 flora, 🐾 fauna, ⛏ recursos, ✦ outros. Entram pelo comando "Registrar descoberta", por criaturas que surgem (encontros e eventos) ou à mão (+ Anotar).
• Ordem na viagem: chegar a local › terreno › passo de viagem. Só um evento por passo. ▶ Testar aplica os efeitos de verdade mas não gasta a recarga.

▌0b. POUSADAS E SERVIÇOS (Wiki › Comércio › aba 🛏️ Serviços)
• Cada serviço tem tipo (quarto, refeição, bebida, pacote), preço POR PERSONAGEM, horas, descanso (nenhum/curto/longo) e quanto de fome/sede recupera. Há modelos prontos (quarto individual/coletivo, dormir no salão, refeição, bebida, serviço completo).
• No local: botão "🛏️ Serviços". Marque quem vai usar e quem paga (um só ou cada um o seu). Passa o tempo no relógio, recupera só quem contratou (descanso longo zera a fadiga do grupo se todos dormirem) e dispara eventos de gatilho "Acampar".

▌0c. EVENTOS — NOVIDADES (aba Eventos)
• Tabelas nomeadas: monte uma tabela de dados uma vez e use em vários eventos com o comando "Rolar tabela nomeada".
• Comandos novos: Curar Vida, Dar/Tirar condição, Tirar item, Revelar hexágonos, Mudar terreno e Clima/evento de mundo.
• Pastas e etiquetas organizam a lista; a busca acha por nome, pasta ou etiqueta.
• ⚠ Avisos procura erros (evento sem alvo, referência apagada, variável nunca definida, ciclo de "executar outro evento").
• 📜 Histórico guarda os últimos 100 eventos (com escolhas e resultados) e deixa repetir.
• ⬇ Exportar / ⬆ Importar levam eventos e tabelas para outro arquivo; os itens/criaturas/missões da Wiki são religados pelo nome.
• 📖 Bestiário reúne flora, fauna e recursos descobertos no mapa e cria entradas na Wiki (Flora e Fauna).

▌1. O BÁSICO
• Barra de menus do mapa: 🧭 Viagem (acampar, explorar, planejar rota, régua, configurar) · 📖 Registros (histórico, missões, facções) · 🎨 Mapa (aparência, ambiente, fundo, nomes, exportar). O painel "⚑ Grupo" na lateral mostra mantimentos (com dias restantes), ritmo, fadiga, vida e os medidores de cada personagem.
• Mapa › selecione o hexágono vizinho e clique para o grupo andar. O ícone do grupo anima até lá.
• Cada passo gasta tempo (relógio da campanha), mantimentos por dia e pode gerar encontro, perigo de terreno, armadilha, ou fazer o grupo se perder.
• O botão "📖 Histórico de viagem" mostra o resumo de cada dia: passos, tempo, comida/água gastas, descansos, encontros e achados.

▌2. RITMO (painel Viagem)
• Cauteloso: tempo ×1,5 · encontros ×0,6 · chance de se perder −10 · achados +20.
• Normal: sem alterações.
• Forçado: tempo ×0,75 · encontros ×1,4 · se perder +10 · achados −20 · gasta o DOBRO de mantimentos.
• Fadiga do ritmo forçado: +1 por passo. Com fadiga 4 ou mais, OU com alguém com Cansaço (medidor Cansado┃Descansado) em 2 ou menos, o grupo fica EXAUSTO: o ritmo forçado deixa de ganhar tempo e soma +10 de se perder. Acampar recupera.
• Cansaço ao andar: cada hora andando derruba o medidor com "Cansa/h" (padrão 0,4/h; cauteloso ×0,6, forçado ×1,5).

▌3. TEMPO DE CADA PASSO
• Cada terreno tem horas base. O custo final é arredondado de 5 em 5 minutos (mínimo 15).
• Estrada nos DOIS hexágonos (origem e destino): tempo pela metade (mínimo 30 min) e nunca se perde.
• Rio sem ponte/estrada: 25% (configurável) de atraso de 1h e perda de 1 de comida.

▌4. NÍVEL DE PERIGO (por hexágono)
• Níveis: 0 Seguro · 1 Baixo · 2 Normal · 3 Alto · 4 Muito alto · 5 Mortal. Multiplicam encontros e perigos de terreno: 0, ×0,5, ×1, ×1,5, ×2, ×3.
• Sem marcação: locais/cidades = Seguro; o resto = Normal.
• Para definir muitos de uma vez: Modo editor › "☠ Perigo" › escolha o nível e PINTE com o pincel (tamanho no seletor "Pincel"). "ver perigo" mostra as cores.

▌5. SE PERDER
• Chance base por terreno (floresta 20, pântano 25, deserto 25, montanha 15, ruínas 10, radioativa 15, esgoto 25) + clima (neblina 15, tempestade 10, neve 10, chuva 5, ácida 5) + ritmo.
• Itens de navegação no inventário do grupo (bússola, mapa, guia, GPS, astrolábio) reduzem 15% cada, máximo 30%. A lista é editável.
• Quem se perde gasta tempo extra e pode acabar em outro hexágono.

▌6. ENCONTROS
• Chance = base do terreno × nível de perigo × ritmo × facção × eventos do mundo (máx. 95%).
• Só entram criaturas da Wiki que tenham o terreno em "Aparece em".
• Ao acampar há uma chance própria (config "Encontro ao acampar", padrão 20%).

▌7. PERIGOS DE TERRENO
• Montanha 15% queda de pedras (−1 Vida) · deserto 20% (−1 água) · pântano 15% (+1h) · floresta 8% (−1 Vida) · ruínas 15% · radioativa 25% · esgoto 20% · gelo fino 15% com neve.
• Multiplicados pelo nível de perigo e pelo ritmo (cauteloso ×0,6, forçado ×1,3).
• ARMADILHAS escondidas (clique direito › Armadilha): um d100 decide se o grupo percebe; se falhar, dispara e causa 1–5 de dano.

▌8. FACÇÕES E TERRITÓRIO
• Relação −2 a +2 (hostil…aliada). Encontros ×1,6 / ×1,3 / ×1 / ×0,7 / ×0,4 e preços ×1,5 / ×1,25 / ×1 / ×0,9 / ×0,8.
• Território hostil: patrulhas (35% / 20%) com pedágio de 10 / 5. Território amigo/aliado: 15% / 25% de ajuda com mantimentos.

▌9. EVENTOS DO MUNDO
• 10 eventos: festival, feira, escassez, praga, tempestade, neblina, caravana, guerra, trégua, eclipse/apagão. Chance padrão de 20% por dia. Cada um altera preços, encontros, consumo, etc.

▌10. EXPLORAR
• Explorar o hexágono: 1h, revela locais escondidos.
• Explorar a região: ~2h (× ritmo). Rola na tabela de achados: água, comida, ruína (com marcador), corpo, hostil, armadilha ou nada.
• Estação do ano multiplica comida/água achadas: primavera 1,2/1,2 · verão 1,3/0,7 · outono 1,5/1 · inverno 0,4/1. No modo auto a estação muda a cada "dias por estação" (padrão 30).

▌11. MANTIMENTOS
• Consumo padrão por dia: 1 de comida + 1 de água (0 desliga tudo). Ritmo forçado dobra.
• Faltou: aviso (ou perda de Vida, se a penalidade estiver ligada) e os medidores de Fome/Sede caem.

▌12. ACAMPAR / DESCANSAR
• Botão ⛺ no mapa: escolha 2, 4, 6, 8, 10, 12 ou 16 horas.
• Custo: 1 de comida e 1 de água a cada 8h de descanso (proporcional: 4h = metade). O que foi pago ao descansar é abatido do gasto do dia, sem cobrar duas vezes.
• Sem mantimentos suficientes o descanso rende só metade.
• 8h ou mais = descanso longo: recursos de classe/itens se recuperam e a fadiga zera. Menos de 8h: a fadiga cai 1 a cada 2h.
• Pode haver 1 encontro durante o descanso.

▌13. MEDIDORES DE CONDIÇÃO (lado esquerdo da ficha, "🌡️ Estado")
• Termômetros de 0 a 10: Estresse┃Calmo, Medo┃Coragem, Solidão┃Apaixonado, Sedento┃Hidratado, Fome┃Saciado, Cansado┃Descansado.
• Clique nos quadradinhos para ajustar à mão. "⚙ Editar" renomeia, remove, adiciona (Karma, Sanidade, Higiene, Frio…) e define: Cai/dia (queda com o tempo, em viagem), Sobe/h (recuperação por hora de descanso) e Mantimento (comida/água).
• Medidores ligados a mantimento: com comida/água no dia sobem +1; faltando, caem.
• "Cansa/h" = quanto cai por hora andando.
• Descanso: cada medidor sobe Sobe/h × horas; Fome/Sede sobem +4 se a ração foi paga. Metade se faltaram mantimentos.
• Chegar a 0 só avisa (não há penalidade automática).

▌14. RÉGUA, ROTA E PRÉVIA DE CUSTO
• Régua: distância em linha reta e a melhor rota com tempo estimado. "Planejar rota" marca o caminho antes de andar.
• Ao planejar uma rota (ou usar a régua a partir do grupo), o painel do grupo mostra a PRÉVIA: tempo, comida e água que serão gastas (cobradas ao virar cada dia), quanto sobra, cansaço de cada personagem (de → para) e o risco de se perder. Avisa se os mantimentos não bastam.

▌15. MODO EDITOR E TERRENOS
• Barra com ferramentas (Navegar/Revelar/Esconder), Pincel e "ver perigo"; abas Terrenos · Lugares · Cidade · Perigo para escolher o que pintar.
• Mapas em camadas: clique direito num hexágono › "Criar mapa deste local" para entrar (cidade, masmorra, etc.) e "Voltar ao mapa de fora".`;
  RPG.GUIA_VIAGENS = { versao: VERSAO, titulo: '📘 Guia: Viagens', texto: TEXTO };
})();
