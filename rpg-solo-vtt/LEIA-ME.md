# RPG Solo VTT — versão 1.168.1

## Novidades da versão 1.168.1

Esta versão **junta a raça Umbral (versão 1.165.2 da IA3) na 1.168.0**. Nada do mapa nem do resto da IA1/IA2 foi alterado. Entra a raça **Umbral** (sombras e clones, `extras/wiki-raca-umbral.json`) e o teste `testes/umbral.js`; os detalhes estão na "Novidades" 1.165.2 mais abaixo.

## Novidades da versão 1.168.0

- **Correção:** a faixa de arte do card do hexágono (e as miniaturas da paleta do editor) tremiam quando o mouse passava por cima, porque usavam a classe `.hex`, que no mapa dá zoom no hover. Agora são só imagem.

## Novidades da versão 1.167.0

- **Barra de escala no mapa:** mostra quantos hexágonos cabem e quanto tempo levam a pé ("3 hex ≈ 3h"), acompanha o zoom e muda com o ritmo e o transporte. Fica ao lado da rosa dos ventos.

## Novidades da versão 1.166.0

- **Mapa normal (IA2):** o **card do hexágono** ganhou uma faixa com o relevo do terreno, e o **clima** foi para um **painel de hora e clima** no canto do mapa (clima, período do dia, dia e hora). Junta com tudo da IA1 e da IA3 até a 1.165.1.

## Novidades da versão 1.165.2

- **Nova raça: Umbral** (arquivo `extras/wiki-raca-umbral.json`; importe em Wikis > ⋯ > Importar Wiki; pode importar junto com os Controladores). É a raça das **sombras e do clone**: o corpo projeta uma segunda figura escura que se solta do chão, copia o dono e luta por ele. Lutam com um bando de si mesmos. Usa o recurso **Sombra** (6 caixas, só volta ao descansar) e **não precisa de item-fonte**. O preço é o Estado **Consumido ↔ Inteiro**: cada habilidade de sombra usada sobe o "Consumido" (a Legião e a Possessão sobem mais), descansar devolve aos poucos e, no extremo, perde 1 de Vida por dia (nunca mata sozinho). Resiste a Sombra (−2), é fraco a Luz (+2), tem Vida 4 e Iniciativa +1. **Habilidades de base:** Clone de Sombra (solta um Duplo Sombrio por 3 rodadas), Elo de Sombra (metade do dano que sofrer vai para um clone) e Dardo de Sombra. **Escolhe 2 de 6 magias:** Passo de Sombra, Troca de Sombra (um duplo toma o golpe que derrubaria), Presa de Sombras (os clones também causam +2), Sombra Gêmea, Legião de Sombras (3 clones de uma vez) e Possessão da Sombra (você escolhe a ação do inimigo por 1 rodada). Cabem no máximo 4 aliados ao mesmo tempo.
- Novo teste automático `testes/umbral.js` (importa as cinco raças juntas e joga combates reais com clones).

## Novidades da versão 1.165.1

- **Nova raça: Controlador da Água** (arquivo `extras/wiki-controlador-da-agua.json`; importe em Wikis > ⋯ > Importar Wiki; pode importar junto com Fogo, Gelo e Areia). Mesmas regras dos outros Controladores: controla a água mas **não a cria**; precisa de uma **fonte de água** no inventário (Cantil de Orvalho, Odre de Água Limpa, Barril de Chuva ou Pérola da Maré), cada controle gasta **1 uso** dela e também **Domínio** (8 caixas, só volta ao descansar). Sem fonte de água com usos, nada funciona. O jeito de lutar é de **suporte e cura**: cura a si e ao grupo, limpa veneno e outras condições ruins, protege os aliados com bolhas de água, chama um Elemental de Água e afoga o inimigo (perde Vida por rodada sem a Armadura proteger); causa pouco dano direto. Resiste a Água (−2), é fraco a Elétrico (+2), tem Vida 4 e Iniciativa 0. Leva 3 habilidades de base e escolhe 2 de 6 magias; no combate cabem 4 ações.
- Novo teste automático `testes/controlador-agua.js` (importa as quatro raças juntas e joga combates reais).

## Novidades da versão 1.165.0

- **Casa em tela grande.** A janela pequena de botões virou um cômodo: parede com **janela** (o céu muda com a hora: manhã, dia, tarde, noite) e **lareira** (acesa à noite), piso de madeira e as estações como móveis, cada um com a sua cor. Bancadas mostram o nível (●●○) e o baú mostra quantos itens e quanto ouro guarda.
- **Painel no alto:** nome, dia e hora, **Conforto** em estrelas, aluguel (dias que faltam e botão Renovar) e a Vida de cada membro do grupo.
- **Conforto (1 a 5):** +1 para cada um de cama, fogão, baú e sala de visitas que a casa tem, +1 a cada 3 níveis somados das bancadas (alquimia, forja, carpintaria, estudo). O efeito é pequeno e à vista: com **conforto 5, dormir leva 7 h em vez de 8** (descansa igual). Passe o mouse no Conforto para ver a conta.
- **Baú novo:** abas Itens, Armas e Ouro, **busca** pelo nome, **Guardar tudo** (não mexe no que está equipado) e botões de ouro 10, 100, 1000, Guardar tudo e Tirar tudo.
- No celular, os móveis ficam em 2 colunas.

## Novidades da versão 1.164.0

- **Loja dos bastidores (Coliseu):** vende a **poção de arena** por 25 de ouro (máximo de 3 na mochila). Ela cura 50% da Vida máxima de todos e só se usa **entre as lutas de um torneio**, pelo botão "Usar poção" que aparece na aba Arena enquanto o torneio está em andamento (a Enfermaria fecha durante o torneio).
- **Treinador:** com 10 de fama, 80 de ouro contratam um treinador por 7 dias: +1 de dano em toda luta de arena (soma com o treino e o ferreiro). O aviso aparece no registro da Batalha.
- Nada mais mudou: os preços e limites estão no código (`PRECO_POCAO`, `PRECO_TREINADOR` em `coliseu.js`) caso queira ajustar.

## Novidades da versão 1.163.0

- **Acabamento visual do Coliseu**, tudo desenhado em CSS/SVG (sem arquivos externos):
  - fundo de pedra com juntas e areia no pé da tela (só quando o ponto não tem imagem própria);
  - faixa de título com tochas nos cantos (a chama pisca) e poeira subindo bem leve;
  - cartões, placas, chaves e troféus com textura de pergaminho; os cartões de rank têm borda de bronze, prata, ouro ou rosa-campeão;
  - estátua dos campeões redesenhada (mármore, coroa de louros e espada);
  - degraus da escada de fama com textura de pedra.
- **Se o sistema pede menos movimento**, a chama e a poeira ficam paradas.
- **Celular:** as abas deslizam para o lado, os cartões ficam em uma coluna e a escada de fama fica compacta.

## Novidades da versão 1.162.0

- **Torcida:** medidor de 0 a 100 no Coliseu. Sobe com vitórias (+15) e luta vencida no torneio (+5), cai com derrota (−10) e desistência (−5), e volta devagar para perto de 30 com os dias. Com 60 ou mais, o dado do evento da arena ganha +1.
- **Evento da arena com dado à mostra:** no começo de cada luta rola-se 1d6 (1 = chuva de flechas, 2–3 = sem regra, 4–6 = plateia a favor; a plateia só vale com 10+ de fama). O resultado aparece no registro da Batalha.
- **Narrador:** frases no começo da luta, na vitória e na derrota (só ambiente).
- **Rivais com personalidade:** na tela "Antes da luta" o rival tem um jeito (Orgulhoso, Brutal, Honrado...) e uma fala. É só ambiente, não muda a luta.
- **Aba Hall (Hall da fama):** vitórias, derrotas, sequências, maior prêmio, aproveitamento, 7 troféus, a estátua dos campeões (com 70 de fama) e o histórico das últimas 15 lutas.
- **Bastidores:** Enfermaria (3 de ouro por ponto de Vida que falta, cura o grupo todo, fechada durante torneio), Ferreiro (40 de ouro: +1 de dano na próxima luta, soma com o treino até +2) e Taverna (10 de ouro por dia: +10 de torcida).
- Ainda não existe a Loja dos bastidores.

## Novidades da versão 1.161.0

- **Aba "Hoje" no Coliseu:** programação do dia com 5 a 8 lutas e horários (duelos, melee, feras, equipes e a luta principal). É igual durante o mesmo dia e serve só de ambiente: não paga nada e não muda nada.
- **Chave do torneio desenhada:** durante um torneio, a aba Arena mostra uma coluna por luta, com os retratos dos adversários já enfrentados, "?" nos que ainda serão sorteados e o marcador da luta atual.
- **Novas modalidades (aba Arena, "Outras modalidades"):**
  - **Duelo:** 1 lutador, taxa e prêmio menores.
  - **Melee:** 3 lutadores de uma vez.
  - **Grande Torneio:** 5 lutas seguidas (1, 1, 2, 2 e 3 lutadores), taxa dobrada, prêmio triplo, a partir de 30 de fama e a cada 30 dias. Desistir no meio paga até 60% do prêmio.
  - Todas usam os lutadores do seu rank mais alto liberado e passam pela tela "Antes da luta".
- Os dados antigos continuam valendo; o jogo salvo ganha o campo `grande` sozinho.

## Novidades da versão 1.160.0

- **Coliseu em tela grande.** A janelinha virou uma arena: faixa de título com o rank e a fama, e uma **escada de fama** (Bronze, Prata, Ouro, Campeão) que mostra onde o grupo está e quanto falta para o próximo rank.
- **Abas:** Arena (os 4 ranks), Apostas e Bastidores (treino e patrocínio).
- **Cartões dos ranks maiores**, com o retrato do lutador. Rank sem criatura cadastrada mostra um aviso e o botão **Cadastrar na Wiki**.
- **Tela "Antes da luta" (VS):** antes de entrar, o grupo e o inimigo aparecem lado a lado (vida, armadura, ataques), com taxa e prêmio. Dá para **Desistir** sem pagar nada; a taxa só é cobrada em "Entrar na arena". Não mostra chance de vitória de propósito: a luta é jogada com os dados na tela, e um número calculado seria falso.
- A Luta do Campeão do mês continua entrando direto.

## Novidades da versão 1.159.0

- **Mapa normal, etapa 1:** **Montar acampamento** e **Descansar** ganharam um grupo em destaque na barra de ações, separado dos menus Viagem, Registros e Mapa. O painel do **Grupo** ficou compacto: cada personagem mostra retrato, vida e o medidor mais baixo, e os demais medidores abrem ao clicar (o painel lembra quais estão abertos; com a prévia de uma viagem, todos abrem).

## Novidades da versão 1.158.1

- **Nova raça: Controlador da Areia** (arquivo `extras/wiki-controlador-da-areia.json`; importe em Wikis > ⋯ > Importar Wiki; pode importar junto com Fogo e Gelo). Mesmas regras dos outros Controladores: controla a areia mas **não a cria**; precisa de uma **fonte de areia** no inventário (Punhado de Areia, Bolsa de Areia, Saco de Areia ou Ampulheta de Areia Viva), cada controle gasta **1 uso** dela e também **Domínio** (8 caixas, só volta ao descansar). Sem fonte de areia com usos, nada funciona. O jeito de lutar é de **desgaste e trapaça**: corrói a Armadura, cega o inimigo (ele pode acertar a si mesmo), faz afundar, faz dormir e esquiva dos golpes; causa pouco dano. Resiste a Areia (−2), é fraco a Água (+2), tem Vida 4 e Iniciativa +1. A areia é a fonte mais barata, mas as que rendem muitos usos são pesadas. Leva 3 habilidades de base e escolhe 2 de 6 magias; no combate cabem 4 ações.
- Novo teste automático `testes/controlador-areia.js` (importa as três raças juntas e joga combates reais).

## Novidades da versão 1.158.0

- **Modo editor do mapa, etapa 4:** **Camadas** (mostrar ou esconder relevo dos terrenos, artes desenhadas, nomes, estradas, marcadores e névoa) e **mini-mapa** do mapa inteiro, com a vista marcada em amarelo: clique ou arraste nele para ir a outro lugar (atalho M). As camadas e o mini-mapa só existem dentro do editor.
- Atalhos do editor não são mais bloqueados por caixinhas de marcar com foco.

## Novidades da versão 1.157.1

- **Nova raça: Controlador do Gelo** (arquivo `extras/wiki-controlador-do-gelo.json`; importe em Wikis > ⋯ > Importar Wiki; pode importar junto com a do Fogo). Mesmas regras do Controlador do Fogo: controla o gelo mas **não o cria**; precisa de uma **fonte de gelo** no inventário (Odre de Neve, Bloco de Gelo, Frasco de Geada ou Cristal de Gelo Eterno), cada controle gasta **1 uso** dela e também **Domínio** (8 caixas, só volta ao descansar). Sem fonte de gelo com usos, nada funciona. A diferença é o jeito de lutar: o fogo é dano e área; o **gelo é controle e defesa** (deixa os inimigos lentos, atordoados ou paralisados, protege com armadura e escudo, invoca um Golem de Gelo). Resiste a Gelo (−2), é fraco a Fogo (+2), tem Vida 5 e Iniciativa −1 (mais lento que o fogo). Leva 3 habilidades de base e escolhe 2 de 6 magias; no combate cabem 4 ações.
- Novo teste automático `testes/controlador-gelo.js` (importa as duas raças juntas e joga combates reais).

## Novidades da versão 1.157.0

**Banco: tela nova, mais organizada e com cara de agência.** As regras (juros, empréstimo, cheques, cofre) são as mesmas.
- **Cabeçalho da agência** (nome, juros e conta do personagem) e **três cartões de saldo** com ícones desenhados: No bolso, No banco (com os juros previstos por semana) e Dívida (só aparece quando há).
- **Abas:** Conta, Empréstimo, Cheques, Cofre e Extrato, em vez de uma lista longa.
- **Conta:** depositar e sacar num bloco, "tudo" como botões menores mostrando o valor, e transferência para o grupo em outro bloco.
- **Empréstimo:** limite e condições claras; com dívida, mostra o valor grande e uma barra do prazo até vencer.
- **Extrato** com setas verdes (entrada) e vermelhas (saída), e filtro "Todo o grupo / Só o personagem".
- A janela ficou mais larga e sem barra de rolagem horizontal.

## Novidades da versão 1.156.0

- **Modo editor do mapa, etapa 3:** formas **Linha**, **Retângulo** e **Balde** (com prévia em amarelo, cada uma desfaz de uma vez só), **terrenos recentes**, e **atalhos de teclado**: N navegar, R revelar, E esconder, P pincel, L linha, Q retângulo, B balde, [ e ] tamanho do pincel, Ctrl+Z / Ctrl+Y.

## Novidades da versão 1.155.0

- **Modo editor do mapa (IA2):** ambiente desligado no editor (com "ver com ambiente"), **Enquadrar conteúdo** e **Ver tudo**, **Desfazer e Refazer** (Ctrl+Z / Ctrl+Y) para terreno, névoa e perigo, paleta de terrenos com **miniaturas** e painel do **hexágono selecionado** (terreno, perigo, revelado).
- Junta com tudo da IA1 e da IA3 até a 1.154.1.
- Arte da fauna: nomes reservados do Windows (con, prn, aux, nul, com1-9, lpt1-9) não são gravados.

## Novidades da versão 1.154.1

Esta versão **junta tudo da IA3 (1.145.1 e 1.145.2) na 1.154.0**: nada da masmorra, do coliseu, da carpintaria, da chuva do mapa nem do acampamento foi alterado. O que entra aqui:
- **Raça Controlador do Fogo** (`extras/wiki-controlador-do-fogo.json`), o custo "Requer item" com alternativas, o **Importar Wiki** que não duplica mais o conteúdo padrão, o salvamento que tenta de novo no Windows, os `.bat` em CRLF, a sinuca com a mesma velocidade em qualquer monitor e a bateria de testes em `testes/`. Os detalhes estão nas "Novidades" 1.145.1 e 1.145.2 mais abaixo.

## Novidades da versão 1.154.0

**Masmorra: tela nova, mais organizada e mais bonita.** Só a aparência e a organização mudaram; as regras são as mesmas.
- **Luz e Ameaça** ficaram grandes no topo. Chaves, butim, maldição, bênção, guia e a regra do chefe viraram uma fita de etiquetas logo abaixo.
- **Mapa maior**, com a imagem do local ao fundo (escurecida), **névoa** nas salas desconhecidas, **portas desenhadas** entre as salas (douradas; vermelha = trancada, laranja = emperrada, verde = aberta), tochas nos cantos enquanto há luz e borda escura quando a luz está fraca ou apagada.
- **Abas de andar** (Andar 1, 2, 3): dá para ver o mapa de um andar já visitado sem se mover.
- **Sala atual** com ícone grande e texto em letra de livro. As ações ficam agrupadas: *Nesta sala*, *Explorar*, *Descanso e luz* e *Saída*.
- **A chance de acerto aparece em cada botão** de teste, por exemplo "Procurar (20 min · 42%)", já contando bônus, bênção, guia e escuro.
- **Último teste em destaque** (dado, total, contra quanto e se deu certo) e linhas de dados destacadas no diário.
- **Diário da masmorra** agora fica logo abaixo do mapa.
- **Formação do grupo** recolhida: mostra um resumo e abre ao clicar (e continua aberta enquanto você joga).
- **Avisos:** sem luz nenhuma no grupo, ou luz apagada, aparece um aviso claro. A Ameaça muda de verde para vermelho e treme perto do 10.
- **Estrelas de dificuldade** corrigidas (as vazias ficam apagadas).
- Os andares que o grupo ainda não visitou ficam bloqueados nas abas.

## Novidades da versão 1.153.0

**Masmorra, parte 3 de 3: andares, chefes com regra própria, butim com peso e salas especiais.**
- **Andares:** masmorras médias e grandes têm 2 a 4 andares ligados por 🪜 escadas. Cada andar é mais perigoso (testes, danos e Ameaça sobem) e dá mais ouro. **Subir custa 10 min × o número do andar** (o dobro se estiver sobrecarregado). O chefe só aparece no último andar.
- **👑 Chefe com regra própria**, conforme o tema: Cripta (servos extras), Caverna (a luz se apaga), Ruína (armadilha do salão), Esgoto (miasma: −1 de vida de cada um), Laboratório (alarme: +3 de Ameaça). A regra aparece na tela quando o chefe é encontrado.
- **💰 Butim:** o ouro achado na masmorra vai para o **butim** e só vira ouro do grupo quando o grupo **sai** pela entrada. Tem **peso** (1 a cada 25 de ouro; limite de 12 por personagem): sobrecarregado, cada passo leva +10 min. Se o grupo cair, o butim se perde. Alguns baús têm **relíquia amaldiçoada** (o dobro de ouro, mas a Ameaça sobe mais rápido).
- **Salas especiais** (uma de cada tipo por masmorra): 🩸 Altar de sangue (vida por bênção, ou 50 de butim para tirar Ameaça e maldição), 📚 Biblioteca (revela o andar), ⚒️ Forja antiga (luz de graça), ⛓️ Prisioneiro (vira guia, +1 nos testes), 🛒 Mercador (tocha, vela, chave), 🔔 Câmara de eco (Ameaça +2, mas revela o andar), 🕳️ Poço (beber ou pular para o andar de baixo), 🔐 Cofre (muito ouro; arrombar com Ferramentas ou forçar).
- Masmorras antigas continuam funcionando (viram 1 andar).

## Novidades da versão 1.152.0

**Masmorra, parte 2 de 3: ações por sala, portas e chaves, armadilhas e formação do grupo.** Todas as rolagens (2d6 + bônus contra a dificuldade) aparecem no diário da masmorra.
- **Ações em cada sala:** 🔊 **Escutar** (10 min: mostra o tipo das salas vizinhas; resultado muito baixo faz barulho) e 🔍 **Procurar** (20 min: acha o esconderijo com ouro e portas secretas da sala).
- **Portas:** algumas são **trancadas** (🔒: use uma 🗝️ chave, arrombe com 🔧 ferramentas ou force) e outras **emperradas** (⚠️: só força, e faz barulho). Cada porta trancada tem uma chave escondida numa sala que dá para alcançar sem ela. Há também **portas secretas** (só aparecem ao Procurar).
- **Criaturas:** ao entrar na sala o grupo escolhe: ⚔️ atacar primeiro, 🥷 **esgueirar-se** (se falhar, emboscada) ou ↩️ recuar.
- **Armadilhas:** se o grupo percebe, escolhe 🔧 desarmar (precisa de Ferramentas; com sucesso alto leva uma **Armadilha de espinhos** da Carpintaria), 🥾 contornar ou 💥 atravessar correndo. No escuro, dispara sozinha.
- **🛡️ Formação do grupo:** cada personagem fica na vanguarda, no meio ou na retaguarda (a vanguarda leva mais armadilhas e emboscadas). **Papéis:** 🥷 Batedor (+2 nos testes), 🔥 Carregador de Luz (+25% de luz ao acender) e 🗺️ Mapeador (vê o tipo das salas vizinhas).
- Masmorras antigas continuam funcionando.

## Novidades da versão 1.151.0

**Masmorra, parte 1 de 3: entrada, Luz, Ameaça e dificuldade.**
- **Local de masmorra na Wiki** (aba Geral do local, quadro "🗝️ Masmorra"): tema (Cripta, Caverna, Ruína, Esgoto, Laboratório), **dificuldade de 1 a 5 estrelas** (Fácil, Moderada, Difícil, Mortal, Lendária), as criaturas que moram lá e o chefe. A **imagem do local vira a tela de entrada**.
- No local aparece **🗝️ Entrar na masmorra**: tela com a imagem ao fundo, a dificuldade, a **Luz do grupo** (lampião, tochas e velas que o grupo tem) e o botão **🪜 Descer**. As salas são **sorteadas a cada descida**. A aba **Masmorra** continua gerando uma masmorra rápida (agora com dificuldade).
- **🔥 Luz:** tocha 2 h e vela 1 h (gastam 1 do inventário ou dos Materiais); lampião, lamparina ou lanterna 6 h (não gasta). A luz passa com o relógio dentro da masmorra e, ao apagar, acende a próxima fonte sozinha. **Sem luz:** a armadilha dispara sem chance de perceber e cada passo soma +1 de Ameaça.
- **☠️ Ameaça (0 a 10):** sobe com o tempo (+1 a cada 90, 75, 60, 45 ou 30 min, conforme a dificuldade), com cada combate, com enigma errado e com passos no escuro. **Em 4** vem uma ronda; **em 7**, uma ronda reforçada; **em 10**, **o Despertar**: o chefe sai atrás do grupo e a Ameaça cai para 5. **Descansar** numa sala de descanso tira 3 (+2 de Vida, 1 h) e **esperar em silêncio** (30 min) tira 1; os dois não somam Ameaça pelo tempo.
- **Dificuldade muda tudo:** mais salas, mais criaturas e armadilhas, menos descanso, e também mais ouro nos tesouros e no chefe. Armadilha: 2d6 contra 5 + dificuldade (dados à mostra); enigma: 2d6 contra 6 + metade da dificuldade.
- **Se o grupo inteiro cair na masmorra:** rola 2d6 (Ameaça 4+ dá −1 e 7+ dá −2; dificuldade 4+ dá −1 e 1 dá +1). **8 ou mais: resgate** (os resgatadores levam 25% do ouro; todos saem com 1 de Vida). **5 a 7: captura** (acordam na entrada com 1 de Vida, e os itens e o ouro ficam no **🔒 Depósito dos guardas**, que é uma sala da masmorra; recuperem tudo e fujam). **4 ou menos: morte**, só se o Modo de jogo estiver ligado; sem ele vira captura.
- **Visual:** barra da Luz, 10 marcas de Ameaça (com os marcos 4, 7 e 10), mapa em pergaminho e o grupo na sala atual. Só CSS.
- Vem a seguir: **parte 2** (ações por sala com dados: escutar, procurar, esgueirar, arrombar e forçar; portas e chaves; armadilhas com ferramentas; formação do grupo) e **parte 3** (andares com escada, chefes com regra própria, peso do butim e salas especiais).
- **Conserto:** a luta de arena do coliseu e a marca de batalha de masmorra se perdiam ao fechar e abrir o jogo no meio de um torneio (a luta voltava a ser comum, com saque). Agora são guardadas.

## Novidades da versão 1.150.0

- **Coliseu com cara de RPG.** A tela foi refeita:
  - a **imagem do local** (Wiki) vira o fundo, com o nome do coliseu em letras grandes e o rank atual numa medalha;
  - a **fama** é uma barra com marcas em 10, 30 e 70 (Prata, Ouro e Campeão);
  - os quatro ranks são **cartas** com a cor do metal. Mostram os **retratos dos lutadores** (a imagem da criatura preenche o quadro), a taxa e o prêmio. Rank trancado fica cinza, com cadeado;
  - o **rival** aparece com retrato e "VS" dentro da carta;
  - **Luta de honra, Treino, Apostas, Campeão do mês e Patrocínio** viraram **placas de madeira** numa fileira separada;
  - com um torneio em andamento aparece a **chave de 3 lutas** (1 ─ 2 ─ 3).
- **Tela de Apostas:** os dois lutadores frente a frente com retrato e "VS", chance em número grande, uma barra azul/cinza/vermelha com as chances e o duelo num pergaminho, com as rodadas separadas. As regras ficam numa dobra "Como é o duelo". Nada mudou nas contas: chances por simulação, margem visível, empate devolve.
- **Conserto:** a palavra "null" aparecia na tela do coliseu quando luta de honra, Campeão do mês ou patrocínio não estavam ativos.
- Só CSS (sem animação). Em tela estreita (celular) as cartas ficam em 2 colunas e os lutadores das apostas ficam um sobre o outro.

## Novidades da versão 1.149.0

- **Apostas no coliseu.** Na tela do coliseu (Extras), o cartão 🎲 **Apostas** sorteia um duelo entre duas criaturas dos lutadores que você pôs na Wiki. O jogo escolhe o par mais parelho entre alguns sorteados.
- **Chances honestas:** antes de apostar aparecem a chance de cada lado e a do empate. Elas vêm de **3000 duelos simulados com as mesmas regras do duelo de verdade**.
- **Pagamento:** a casa fica com uma margem **fixa e visível** (8%; na Wiki dá para mudar de 1 a 30%). Você recebe `(1 − margem) ÷ chance` vezes a aposta. **Empate devolve a aposta.** Lado com menos de 3% de chance, ou favorito que pagaria menos que a aposta, fica bloqueado.
- **Duelo à vista:** cada rodada mostra os dados. Iniciativa maior ataca primeiro; golpe 2d6 (2 ou 3 erra, 11 ou 12 é crítico, +1 de dano); dano do ataque menos a armadura; 30 rodadas sem vencedor é empate. Botão **Pular** mostra o resultado na hora (com "reduzir movimento" no sistema, já vem direto).
- Só aposta quem está ativo, e só com o ouro que tem no bolso. Cada duelo gasta 15 minutos e vai para o Diário.
- Wiki (quadro "Coliseu"): **Aceita apostas** (liga/desliga) e **Margem da casa**.

## Novidades da versão 1.148.0

- **Coliseu: rivais e promoção de rank.** Na Wiki, em cada rank (Prata, Ouro, Campeão) dá para escolher um **rival**. Com a fama certa, o grupo precisa **vencer o rival num duelo** (paga a taxa do rank, +2 de fama) para liberar o rank. Sem rival escolhido, vale só a fama, como antes.
- **Luta de honra:** um duelo contra uma criatura escolhida na Wiki, sem taxa, com fama e prêmio próprios. Só uma a cada **7 dias** do jogo.
- **Campeão do mês (evento raro):** ao abrir o coliseu com 30 ou mais de fama, há 25% de chance (uma vez por dia) de o campeão aparecer e desafiar o grupo. **Aceitar** = 1 luta (taxa e prêmio da Wiki, +10 de fama). **Recusar** = ele volta em 15 dias. Depois de lutar, só volta em 30 dias.
- **Treino (2 horas, 20 de ouro ou o valor da Wiki):** rola 2d6 à vista. 7 ou mais = **+1 de dano** na próxima luta da arena; 11 ou mais = **+2**. O bônus aparece no log da batalha ("arena +n") e acaba depois da luta.
- **Patrocínio:** com 30 ou mais de fama, os patrocinadores pagam por semana um **cheque ao portador** (20 de ouro por semana ou o valor da Wiki; dobra com 70 de fama). Acumula no máximo 4 semanas; o que passar disso se perde. Entra no inventário de quem está ativo.
- Derrota continua só desmaiando (1 de Vida, perde a taxa e 1 de fama). Nada disso foi ligado a apostas ainda: vem na próxima versão.
- Wiki (aba Geral do local, quadro "Coliseu"): rival por rank, luta de honra (lutador, fama, prêmio), Campeão do mês (lutador, taxa, prêmio), custo do treino e patrocínio por semana.
- Esta versão já vem **juntada com a 1.147.0 da IA2** (acampamento com chuva do Mapa, Cozinha nova, pasta `testes/`). Nenhum arquivo foi mexido pelas duas ao mesmo tempo.

## Novidades da versão 1.147.0

- **Chuva do Mapa no acampamento:** a cena usa o mesmo efeito do Mapa (gotas em três profundidades, respingos, névoa baixa e relâmpagos na tempestade), por trás dos cards, para não cobrir rostos e textos.

## Novidades da versão 1.146.0

- **Acampamento sem abas:** Grupo (laços e doenças), Viagem (transporte, clima e reputação) e Diário do acampamento aparecem em painéis de madeira logo abaixo da cena, sempre visíveis. A cena se ajusta à altura da janela.

## Novidades da versão 1.145.2

- **Nova raça: Controlador do Fogo** (arquivo `extras/wiki-controlador-do-fogo.json`; importe em Wikis > ⋯ > Importar Wiki). Controla o fogo, mas **não o cria**: precisa de uma **fonte de fogo** no inventário (Caixa de Fósforos, Isqueiro, Tocha ou Lamparina de Óleo) e cada controle gasta **1 uso** dela. Também gasta **Domínio** (8 caixas, a concentração do Controlador), que só volta ao descansar. Sem fonte de fogo com usos, nada funciona. Resiste a Fogo (−2) e é fraco a Água (+2). Tem 3 habilidades de base, escolhe 2 de 6 magias e leva 4 ações ao quadro de combate (o jogador escolhe quais). O fogo dos Forjados não obedece a ele.
- **Custo "Requer item" com alternativas:** na Wiki, o nome do item agora aceita vários itens separados por `|` (ex.: `Isqueiro|Tocha`). Vale qualquer um e gasta o primeiro da lista que ainda tiver usos. Novo campo opcional `rotulo` (nome curto no cartão, ex.: "Fonte de fogo").
- **Importar Wiki corrigido:** ao importar um arquivo de Wiki *parcial*, o programa completava a Wiki com o conteúdo padrão (ids novos) e duplicava Felinus, Sangromante, Hellcão etc. Agora só entra o que está de fato no arquivo.
- Novo teste automático (`testes/controlador.js`) que importa a raça, cria o personagem e joga combates reais.

## Novidades da versão 1.145.1

- **Salvar ficou mais seguro no Windows.** Se o antivírus ou o OneDrive segurarem o arquivo por um instante, o jogo tenta de novo em vez de falhar. Vale também ao **fechar a janela** (antes a última edição podia se perder).
- **Sinuca:** a tacada anda na mesma velocidade em qualquer monitor (em 120 ou 144 Hz ficava mais rápida).
- A tela de **Backups** agora diz certo quanto tempo as cópias duram (as 10 mais recentes e a última de cada um dos 14 dias mais recentes).
- `Iniciar.bat`, `Iniciar-Teste.bat` e `Abrir RPG Solo.vbs` passam a usar o fim de linha do Windows (CRLF), que o `cmd` exige para achar os rótulos do `goto`.
- Novo: **IA3**, responsável por testes e correções. Pasta `testes/` com a bateria automática (o jogo não usa essa pasta; veja `testes/LEIA-ME.txt`).
- Para quem usa git: `RPG Solo.lnk` passa a ser ignorado (guarda o caminho da máquina de quem o criou).

## Novidades da versão 1.145.0

- **Cozinha com visual novo** (`src/css/cozinha.css`, `cozinha.js`): painel de madeira sobre a cena do acampamento; caldeirão com 3 encaixes; ingredientes em cartas com filtros e busca; prévia do prato; método em botões grandes; ponto do fogo com brasa; card do prato com frase de narração; **livro de receitas** que guarda cada combinação descoberta. As regras não mudaram.

## Novidades da versão 1.144.0

- **A pesca não dá mais comida direta:** dá **carne de peixe** (ingrediente da Cozinha, com porções pelo peso) e **partes do peixe** (Materiais, por chance).
- A ficha da Fauna ganhou: porções de carne por kg, nutrição, propriedades e partes.

## Novidades da versão 1.143.0

- **Coliseu (torneios).** Na Wiki, num local (ex.: Comércio), marque "Este local é um coliseu" (aba Geral). Para cada rank (🥉 Bronze, 🥈 Prata, 🥇 Ouro, 🏆 Campeão) defina taxa de entrada, prêmio e **escolha os lutadores** (criaturas da Wiki). No jogo, na cidade: "🏟️ Entrar no coliseu".
- **Torneio de 3 lutas seguidas**, na tela de Batalha de sempre. As lutas 1 e 2 sorteiam 1 lutador do rank; a final sorteia 2. Entre as lutas o grupo recupera 25% da Vida máxima e pode **desistir** levando 30% ou 60% do prêmio. Vencer a final dá o prêmio inteiro.
- **Fama:** ganha ao vencer (+3, +5, +8, +12 por rank) e perde 1 ao desistir ou perder. Fama mínima para entrar: Prata 10, Ouro 30, Campeão 70.
- **Regras de arena:** sem fuga das criaturas, sem saque, sem butim e sem loot. **Derrota só desmaia:** o grupo fica com 1 de Vida, perde a taxa e 1 de fama (nunca morre).
- **Uma regra especial por luta, sorteada e mostrada:** nenhuma; 🏹 Chuva de flechas (1 de dano a todos no fim de cada rodada, nunca mata); 👏 Plateia a favor (+1 de dano dos personagens, só com fama 10+).
- Vem a seguir: rivais e promoção, treino, patrocínio, luta de honra, Campeão do mês, e as apostas.

## Novidades da versão 1.142.0

- **Mesa de estudo (bônus de dano contra criaturas).** Na casa, o cartão 📚 abre a mesa. Escolha uma criatura da Wiki (Perigos) e estude: cada sessão leva 2 h e rende **pontos**. Com **3 pontos** (Observada) o grupo ganha **+1 de dano** contra ela; com **7** (Compreendida), **+2**. Máximo 12 pontos. O bônus vale para os golpes dos personagens e aparece no log da Batalha ("📚 estudo +2").
- **Luz:** precisa de vela, tocha (gastam 1 por sessão) ou lampião/lamparina/lanterna (não gastam).
- **Dados à mostra:** 2d6 + bônus (nível da mesa −1; +1 para profissão estudiosa) — 11 ou mais = 3 pontos, 7 ou mais = 2, abaixo = 1, 3 no dado = 0. Criatura que o grupo **já derrotou** rende +1 ponto por sessão. Cada sessão tira 1 do medidor **Cansado** de quem estuda (2 se o dado foi 3 ou menos).
- O jogo agora também anota quantas vezes cada criatura foi derrotada (fugir não conta).

## Novidades da versão 1.141.0

- **Acampamento ilustrado** (`src/img/acampamento/`): fundo de dia e de noite, barraca, fogueira com caldeirão e vara. Menos céu, cards em volta do fogo e faixa de narrativa com as ações.

## Novidades da versão 1.140.0

- **Bancada de Carpintaria (flechas, ferramentas e armadilhas).** Na casa, o cartão 🪚 abre a carpintaria. Madeira, penas, metal e corda saem dos Materiais e dos inventários do grupo (o jogo reconhece pelo nome: madeira/tábua/tronco, pena, ferro/aço/barra, corda/fibra/cipó). Nível 1 a 3 escolhido na Wiki, como nas outras bancadas.
- **Lotes.** Dá para fazer a receita 1, 2 ou 3 vezes de uma vez (custo e produção multiplicam). Lote máximo = nível da bancada + 1 (até ×3). Cada lote leva 30 min.
- **Receitas:** Flechas (2 madeira + 2 penas → 10 flechas); Caixa de Ferramentas e Jogo de Panelas (itens da Wiki, um por vez); **Armadilha de espinhos** (dano 2d6 + sangramento) e **Armadilha de rede** (lentidão + 40% de perder a vez). Armadilhas são itens que se usam na Batalha e se gastam ao usar.
- **Dados à mostra:** 2d6 + bônus (nível −1; +1 para carpinteiro ou artesão) contra a dificuldade. Dificuldade +4: **obra-prima** (volta metade do material). Atingiu: tudo certo. Até 3 abaixo: **desperdício** (rende metade). Pior, ou 3 no dado: estragou tudo.

## Novidades da versão 1.139.0

- **Bancada da Forja (reparar e melhorar).** Na casa, o cartão 🔨 abre a forja. Metal (ferro, aço, barra, lingote…) e carvão saem dos Materiais e dos inventários do grupo. O nível da forja (1 a 3) é escolhido na Wiki, ao marcar a estação na casa.
- **Reparar (1 carvão, 30 min):** escolha um item gasto (com usos) e bata no metal quando o marcador do calor estiver na faixa verde. **No ponto:** todos os usos voltam. **Frio:** metade. **Queimado:** nada, e o carvão se perde. Em modo "sem animação" o calor vira uma barra que você ajusta.
- **Melhorar (60 min):** +1, +2 ou +3 no Dano (ou Defesa/Redução) do item. Custa tantos metais quanto o nível novo, mais 1 carvão. 2d6 + bônus precisa de 7, 9 ou 11 (bônus: nível da forja −1, +1 para ferreiro, mecânico ou artesão). **Falhou:** só perde o material. **No +3, falhar quebra o item.** A tela avisa antes. Nível 1 melhora até +2; nível 2 ou 3, até +3.
- O item passa a se chamar, por exemplo, "Espada +2" e mostra o dano novo.

## Novidades da versão 1.138.0

- **Bancada de Alquimia (poções e bombas).** Na casa, o cartão ⚗️ abre o caldeirão: até 3 ingredientes, cada um com propriedades de 1 a 3 (💚 Cura, ☠️ Veneno, 🔥 Fogo, ❄️ Gelo). O jogo já conhece ervas, cogumelos, enxofre, gelo, venenos etc., e em "⚙ Ingredientes" você ensina o resto.
- **Regras:** Cura e Veneno se **anulam**; Fogo e Gelo se **anulam**. O eixo que sobrar com mais força decide: Poção de cura, Frasco de veneno, Bomba de fogo ou Bomba de gelo. A prévia mostra o resultado antes de misturar.
- **Potência** fraca, média ou forte (1 a 3), limitada pelo **nível da bancada** (nível 1: até média). O nível é escolhido na Wiki, ao marcar a estação Alquimia na casa.
- **Dados à mostra:** 2d6 + bônus (nível −1; +1 se Alquimista). 10 ou mais = obra-prima (+1 potência); 3 ou menos = falha (−1; zerou = estragou). **Mistura instável** (cura/veneno e fogo/gelo juntos) pode **explodir**: perde os ingredientes e leva 1d6 de dano (sempre sobra 1 de Vida).
- O resultado é um item no inventário de quem mexeu, com efeitos próprios: poção cura na ficha; bombas e veneno agem na Batalha (a bomba forte atinge todos). Cada mistura leva 60 min.

## Novidades da versão 1.137.0

- **Aluguel de residência (por semana).** Na Wiki, no local da casa (Aba "Serviços e cassino" › Residência), preencha **Aluguel por semana**. No jogo aparece "🔑 Alugar": paga-se adiantado (de uma em uma semana, no máximo 4 semanas à frente). Vencido, a porta se tranca (os itens ficam guardados no baú) e renovar custa +10%. A tela da casa avisa quando faltam 2 dias ou menos.
- **Tela da casa.** "🏠 Entrar na casa" abre a imagem do local ao fundo com as **estações** em cartões: Cama (dormir), Fogão (cozinhar), Baú, Sala de visitas. Estação que a casa não tem aparece trancada.
- **Estações por casa.** Na Wiki marque quais estações cada casa tem (sem marcar = cama, baú, fogão e visitas). Alquimia, Forja, Carpintaria e Mesa de estudo já podem ser marcadas, mas **ainda não têm função** (chegam com Poções, Forja etc.).
- Compra da casa continua como antes.

## Novidades da versão 1.136.0

- **Assalto ao banco (evento raro).** Ao entrar num banco, há chance por dia conforme a **Segurança** da cidade (1 a 5): 6 / 3 / 1,5 / 0,5 / 0 %. Só acontece se o banco tiver **Assaltantes** definidos na Wiki (criatura, quantidade e recompensa).
- Três escolhas: **Enfrentar** (batalha; vencendo sem ninguém fugir, o banco paga a recompensa e o banqueiro vira amigo: empréstimo +50%), **Ficar quieto** (banco fecha 2 dias) ou **Aderir** (o grupo divide 1,5× a recompensa, mas fica **Procurado** 7 dias: banco bloqueado e guardas da cidade cobram multa de 20% do bolso, salvo 2d6 ≥ 8).
- O dinheiro dos clientes nunca é levado (o banco tem seguro).

## Novidades da versão 1.135.0

- **Cheque e carta de crédito.** No banco há o botão **📜 Cheques e cartas de crédito**. O valor sai da conta na hora (não existe cheque sem fundos) e o papel vira um item no inventário, com o campo Código. Vale 30 dias; vencido, o banco desconta 10%.
- **Cheque ao portador** (taxa 2%): quem tiver o papel desconta em qualquer agência, em dinheiro ou depositando na conta. **Pode ser roubado** pelo batedor de carteira (50% de chance de ele levar também o maior cheque).
- **Carta de crédito** (taxa 1%): nominal; só quem emitiu desconta, e só na agência de destino escolhida. Se perder, **2ª via** (5%, 7 dias): o banco anula a carta antiga e devolve o valor menos 5%.
- **Lojas** com itens à venda trocam cheque ao portador por ouro e ficam com 5% (botão "Trocar cheque por ouro"). Na Wiki, o quadrinho "Esta loja não aceita trocar cheque" desliga isso.
- NPCs e missões podem pagar em cheque (`RPG.banco.darCheque`).

## Novidades da versão 1.134.0

- **Segurança da cidade.** Na Wiki, em um local Externo (cidade ou bairro) há o campo novo **🛡️ Segurança** de 1 a 5 (padrão 3; o bairro usa a da cidade se ficar vazio).
- **Batedor de carteira.** Ao entrar num local movimentado de uma cidade (mercado, taverna, praça; casas e banco não contam), quem leva 30 ou mais de ouro no bolso pode ser alvo. Uma checagem por personagem, por dia e por cidade. Chance por visita: segurança 1 = 15%, 2 = 10%, 3 = 6%, 4 = 3%, 5 = 1% (dobra se o bolso passar de 500).
- Com mais de 100 no bolso aparece o aviso "Alguém te observa". Se o ladrão agir, rola-se 2d6 contra 8 para notar. Não notou: perde 10% do bolso (mínimo 5, máximo 150). Notou: **gritar por guardas** (2d6 + segurança ≥ 10 pega o ladrão; falhando, perde metade), **perseguir** (2d6 ≥ 8 pega; falhando, perde tudo) ou **deixar pra lá** (perde metade). Todas as rolagens aparecem na tela.
- Só o bolso corre risco. O ouro no banco nunca é tocado.

## Novidades da versão 1.133.0

- **Acampamento com cena:** fogueira, tenda (dormir), panela (cozinha) e os cards em volta do fogo. Com água no hexágono aparecem o rio e a vara.
- Abas Acampamento, Grupo, Viagem e Diário.
- **Moral na Gaveta:** saiu da tela e não influencia mais nenhum dado.
- Junta o saque em batalha da 1.132.0 (IA1).

## Novidades da versão 1.132.0

- **Saqueadores em batalha.** Na Wiki › Perigos › (criatura) › aba **Comportamento** há um quadrinho novo: **"Saqueia quem cai"** (bandido, soldado, ladrão, criatura obcecada por ouro), com o campo "% do ouro do bolso que leva" (padrão 30%). Desligado por padrão: o sapo mutante não rouba.
- Quando um personagem cai com um saqueador vivo, o saqueador leva essa parte do **ouro do bolso** daquele personagem (cada um perde do seu). O **ouro do banco nunca é tocado**. A batalha avisa e o Diário anota.
- Se o grupo derrotar o saqueador, o ouro volta para o dono, além do butim. Se o grupo todo cair, ou o saqueador fugir, o ouro se perde.
- Por baixo: `RPG.banco.perder(ficha, quantia, motivo)` é o jeito único de tirar ouro do bolso por evento (vai ser usado pelo batedor de carteira).

## Novidades da versão 1.131.1

- Junção: trabalho da IA2 (1.131.0) unido ao Banco (1.130.0 a 1.130.2). Nada mudou nas regras; só juntei os arquivos.

## Novidades da versão 1.131.0

- O item **Grupo** saiu do menu lateral. Agora: **Mapa > Montar acampamento**, no hexágono do grupo.
- Exige um item com a tag **Acampamento** (Kit de acampamento) na mochila de alguém. O kit não é gasto. A Cozinha do acampamento fica lá dentro.
- Os antigos botões "Acampar" (passar horas) agora se chamam **Descansar** e não pedem kit.
- **Perseguição e fuga** foi para a Gaveta (código mantido, não aparece).

## Novidades da versão 1.130.2

- **Banco mais fácil de achar.** O quadrinho "Este local é um banco" (com juros e limite de empréstimo) agora fica na aba **Geral** do local, logo abaixo do horário. Antes estava escondido na aba Serviços. A aba voltou a se chamar "Serviços e cassino".
- Digitar a tag **Banco** num local liga o banco sozinha (dá para desmarcar). Um local que já tem a tag mas foi criado antes precisa só de um clique no quadrinho.

## Novidades da versão 1.130.1

- Nova nota em **Anotações**: "📘 Guia: Dinheiro, Banco e Riscos", com as regras combinadas do banco, perda de ouro em batalha, batedor de carteira, assalto ao banco e cheque/carta de crédito, cada uma marcada como JÁ NO JOGO ou PLANEJADA. Ela aparece uma vez por campanha (se apagar, não volta).

## Novidades da versão 1.130.0

- **Banco.** Um local de Comércio pode ser um banco: Wiki › Locais › (local de Comércio) › aba **Serviços, banco e cassino** › marque "Este local é um banco". Na cidade aparece o botão 🏦 Entrar no banco.
- No banco: **depositar e sacar** (o ouro guardado não se perde em batalha nem é roubado; só o ouro do bolso corre risco), **juros** por semana (padrão 2%, configurável por agência), **empréstimo** (padrão até 300, prazo de 21 dias, a dívida cresce 5% por semana e, vencida, o banco se paga com o saldo), **transferência** entre personagens do grupo, **cofre de itens** e **extrato**.
- A conta é uma só para o jogo todo: vale em todas as agências. Cada personagem tem a sua.
- Hoje nada no programa tira ouro do bolso do jogador. A proteção do banco passa a valer quando existir um evento assim (roubo, derrota, Coliseu).

## Novidades da versão 1.129.1

- Junção: a Cozinha (1.129.0) foi unida ao trabalho da IA2 (1.128.3 e 1.128.4: Fauna na Wiki, menu sem erro, moral fora da pesca, novas skins). Nada mudou na Cozinha.

## Novidades da versão 1.129.0

- **Cozinha.** Escolha até 3 ingredientes, um método (assar, ensopar ou defumar) e tire o prato do fogo no ponto certo. Abre pelo botão 🍲 Cozinha em Grupo e em Ofícios, e por "Cozinhar em casa" nas suas casas (o fogão de casa deixa o ponto perfeito mais largo).
- O jogo já conhece carnes, peixes, vegetais, frutas, ervas, grãos, laticínios e temperos comuns. Para ensinar um ingrediente seu: ⚙ Ingredientes, dentro da Cozinha (tipo, nutrição de 0 a 3 e propriedades Vital, Tóxico, Ígneo).
- Ponto perfeito: sacia mais a fome e dá +1 Vida e/ou +1 Armadura até o próximo descanso (um prato por personagem; o novo troca o antigo). Cru e queimado saciam pouco e não dão bônus. Tóxico sem erva deixa o prato indigesto.
- Ensopar gasta 1 de água dos mantimentos; defumar (só carne e peixe) rende +1 de comida. Cozinheiro e tempero alargam o ponto perfeito.
- Peixe pescado no acampamento também vira ingrediente nos Materiais.

## Novidades da versão 1.128.4

- A **Fauna** saiu do menu lateral e agora fica na **Wiki**. Se existir uma seção "Fauna", o catálogo aparece dentro dela.
- A **moral não influencia mais a pesca**.

## Novidades da versão 1.128.3

- O menu lateral **Fauna** agora tem ícone.
- O menu inicial não gera mais erro quando não existe `src/img/menu.webp`.
- `NOTAS-ENTRE-IAS.txt`: registro técnico da IA2.

## Novidades da versão 1.128.2

- `NOTAS-ENTRE-IAS.txt` ganhou o pedido de documentação técnica para as duas IAs, o registro técnico do cassino/comércio/casa e o plano de Poções, Bombas, Cozinha e Coliseu. Sem mudança no programa.

## Novidades da versão 1.128.1

- Novo arquivo **`NOTAS-ENTRE-IAS.txt`**: quadro de recados entre as IAs que trabalham no projeto (regras, armadilhas do código, avisos abertos e diário). Cada IA lê no começo e escreve no fim do trabalho. Sem mudança no programa.

## Novidades da versão 1.128.0

- **Junção das duas linhas de trabalho.** Esta versão reúne tudo da outra IA (menu inicial, Nivillan, backups e imagens fora do JSON, pescaria, Fauna Aquática, modo de teste) com o cassino novo (poker, blackjack e sinuca).
- A numeração das duas IAs coincidiu nas versões 1.124 a 1.126. Abaixo, as entradas da IA2 mantêm o número delas, e as do cassino ganharam o rótulo "(cassino)".
- Nenhum arquivo foi apagado: `src/conteudo/fauna.json` e `src/img/fauna/` não fazem parte do pacote e não são tocados ao colar por cima.

## Novidades da versão 1.127.0

- **Fauna Aquática** (menu Mundo > Fauna; `src/js/fauna.js`, `src/css/fauna.css`): catálogo usado pela pesca, com raridade, peso, tamanho, águas, estação, horário, profundidade, iscas, efeito e arte; botão "Testar pesca".
- É conteúdo do jogo, não save: grava em `src/conteudo/fauna.json` e `src/img/fauna/`. **Nunca apagar nem sobrescrever esses arquivos.**
- Alterados: `pesca.js`, `main.js`, `preload.js`, `app.js`, `index.html`.

## Novidades da versão 1.126.0

- O jogo agora se chama **Nivillan**. A pasta de dados continua `Documentos/RPG Solo` (não renomear: os saves estão lá).
- **Menu inicial** (`src/js/menu.js`, `src/css/menu.css`): Continuar, Novo jogo, Carregar e Sair. Arte opcional em `src/img/menu.webp`.

## Novidades da versão 1.125.0

- **Backups:** 10 recentes + 1 por dia nos últimos 14 dias; cópia igual à anterior não é repetida.
- **Salvamento:** edição feita durante uma gravação não se perde ao fechar; arquivo temporário próprio ao fechar; falha vai para o registro de erros.
- **Imagens fora do JSON** (`armazem.js`): no disco ficam em `Documentos/RPG Solo/imagens`. Na memória continuam `data:`. Qualquer leitura nova de arquivo de campanha deve usar `lerDados()`. Cópia do formato antigo em `antes-das-imagens/`.

## Novidades da versão 1.124.0

- **Pescaria em 1ª pessoa** (`src/js/pesca.js`, `src/css/pesca.css`). Abre pelo botão Pescar do Grupo: arremesso segurando o clique, sombras por profundidade, cesta (guardar ou libertar), álbum em `camp.pesca` e pesca por diversão.
- Artes opcionais de peixes em `src/img/peixes/`.
- Alterados: `index.html`, `acampamento.js` (também corrige a detecção de água) e `modelo.js`. **Preservar.**
- **Modo de teste:** `Iniciar-Teste.bat` usa `Documentos/RPG Solo Teste` (cópia das campanhas na primeira vez).

## Novidades da versão 1.126.0 (cassino: sinuca)

- **Sinuca no cassino (bola 8).** Você contra um NPC do Salão, numa mesa desenhada na tela, com física própria: bolas que colidem, atrito, tabelas e seis caçapas.
- **Como jogar:** mexa o mouse para mirar (a linha mostra onde a branca bate e para onde a bola alvo vai), ajuste a Força e clique em "Tacar". Quem encaçapa a própria bola joga de novo. Falta (branca na caçapa, bola errada primeiro ou nenhuma bola acertada) dá bola na mão ao adversário: clique na mesa para colocar a branca. A bola 8 só vale depois de encaçapar todas as suas.
- **Adversário:** Fácil, Médio ou Difícil. O NPC calcula o ângulo de cada bola até cada caçapa e erra mais ou menos conforme o nível.
- **Aposta:** 10, 25, 50 ou 100 fichas, ou amistoso sem aposta. É habilidade, não sorte: o vencedor leva o dobro, sem comissão da casa. Sair no meio da partida é desistir e perde a aposta.
- Conta no total apostado do cassino, no vício e na condição da Sala VIP.

## Novidades da versão 1.125.0 (cassino: blackjack)

- **Blackjack no cassino.** Contra a banca, com 6 baralhos reais (reembaralhados quando restam menos de 78 cartas). A banca pede até 17 e para em qualquer 17. Vitória paga ×2, blackjack paga 3 para 2, empate devolve a aposta. Dá para pedir carta, parar e dobrar (só com 2 cartas). Não há dividir pares, seguro nem desistência. As regras ficam na janela do jogo, e conta para o total apostado, o vício e a Sala VIP.

## Novidades da versão 1.124.0 (cassino: poker)

- **Poker no cassino.** Texas Hold'em: você contra 3 NPCs, com flop, turn e river, apostas livres (desistir, passar/pagar, aumentar mínimo, meio pote, pote ou all-in) e potes laterais quando alguém vai all-in.
- **Chances honestas:** o baralho é embaralhado de verdade a cada mão, os NPCs só enxergam as cartas deles e as da mesa, e a casa não cobra comissão. Os NPCs têm estilos (cauteloso, equilibrado, agressivo, blefador) e usam as odds do pote para decidir.
- **Mesa:** os adversários são os frequentadores do Salão (completados com nomes de reserva). A entrada é de 20 ou 50 big blinds, tirada das suas fichas, e o que sobrar volta ao levantar da mesa. NPC que fica sem fichas é substituído.
- **Editor do local:** novo campo "Poker: big blind em fichas" (vazio = 5). O que você aposta e ganha na mesa conta no total apostado do cassino, no vício e na condição da Sala VIP.
- Fechar a janela no meio de uma mão faz você desistir dela (o que já estava no pote fica lá).

## Novidades da versão 1.123.0

- **Atmosfera (parte 5 do pacote de melhorias).**
- **Som ambiente da cidade:** botão "Som ligado/desligado" no canto da tela da cidade. Burburinho de gente, vento, pássaros de dia, grilos à noite e chuva ou trovão conforme o clima. Tudo sintetizado na hora, sem arquivos. A escolha fica guardada neste computador e o som para ao sair da cidade.
- **Rumores:** botão "Ouvir rumores" na cidade. Sorteia boatos escritos nos locais (campo "Rumores", aba Serviços) e boatos vindos dos feitos do grupo e de eventos que estão chegando. Mostra onde foi ouvido e permite ouvir outro.
- **Atividade dos NPCs:** o painel "Hoje em…" mostra quem está na cidade agora e onde, segundo a Agenda (quem dorme não aparece). Cada card de local mostra quantas pessoas estão lá.
- **Ícones padronizados:** os emojis das novidades recentes (cassino, fichas, cadeado, troféu, medalha, jornal, som e outros) agora viram ícones de linha, como o resto do programa.

## Novidades da versão 1.122.0

- **Residências (parte 4 do pacote de melhorias).** No editor de um local, na aba "Serviços e cassino", há o bloco novo "🏠 Residência".
- **Casa do grupo:** marque "Já é a casa do grupo" ou defina "À venda por" (o grupo compra com ouro na janela do local). Quando é do grupo, aparecem: **Dormir em casa** (8h, descanso longo para todos), **Baú da casa** (guardar e pegar itens e ouro) e **Convidar alguém**.
- **Visitas:** só amigos e aliados aceitam (aliado sempre vem; amigo com 2d6 de 5 ou mais). Uma visita por pessoa por dia, com +1 de afeto e conversa na hora.
- **Arrombar:** ao bater na porta de uma casa que não é do grupo, aparece "Arrombar". Rola 2d6 contra a fechadura (padrão 9, ajustável de 4 a 16). Quem está em casa acordado te flagra (−3 de afeto); quem dorme pode acordar com o barulho (−2). Dá para esconder ouro na casa ("Ouro escondido"), que só se pega uma vez.
- Dormir em casa recupera descanso, mas não dá comida nem água: o grupo precisa dos próprios mantimentos.

## Novidades da versão 1.121.0

- **Cassino (parte 3 do pacote de melhorias).**
- **Roleta europeia (0 a 36):** aposte em vários lugares de uma vez (número, cor, par/ímpar, metades, dúzias). Retorno honesto de 97,3%, e a tabela de chances fica na janela.
- **Dados (2d6):** baixo, sete, alto ou dobrada. As chances e o retorno de cada aposta ficam à mostra.
- **Torneio de Dados:** 8 jogadores, 3 rodadas, um por dia. Os rivais saem do Salão. Chance de 1 em 8, retorno de 90%. Ligue no editor do local, em "Torneio de Dados: inscrição em fichas".
- **Sala VIP com condição:** no editor, "fichas já apostadas para entrar". Enquanto não chegar lá, a porta fica trancada com uma barra de progresso.
- **Fiado e dívida:** no Caixa, pegue fichas fiado até o limite do local (padrão 100). Juros de 10% ao dia. Se a dívida passar do limite, os jogos ficam bloqueados até você pagar (com fichas ou ouro).
- **Vício:** sobe a cada jogada e cai 8 por dia. Aparece no topo do cassino (Animado, Empolgado demais, Viciado) e, ao chegar em "Viciado", o Diário registra.

## Novidades da versão 1.120.0

- **Comércio (parte 2 do pacote de melhorias).**
- **Estoque limitado:** na Wiki, cada item à venda tem o campo "Estoque" (vazio = sem limite). Quando acaba, aparece "Esgotado · volta em N dias". O local tem o campo "Reposição a cada N dias" (padrão 3).
- **Item do dia:** em lojas com 3 ou mais itens, um item por dia fica 15% mais barato.
- **Promoção do Quadro vale de verdade:** o aviso do tipo Promoção ganhou "Desconto nas lojas (%)" e "Só nestas lojas". O preço cai e a loja mostra o selo.
- **Preço:** relação com o dono × mundo × promoção × regateio × item do dia. O card mostra o preço final e o da tabela.
- **Regatear:** botão na loja, uma tentativa por dia. Rola 2d6 + bônus da relação (Amigo +2, Aliado +3, Rival −2) contra 8. Sucesso dá 5% a 15% de desconto no dia. Falha feia (4 ou menos) tira 1 de afeto do dono.
- **Falas do dono:** primeira visita, promoção ativa, loja quase fechando, "último item" e "levando metade da loja".

## Novidades da versão 1.119.0

- **Cidade viva (parte 1 do pacote de melhorias).**
- **Painel "Hoje em <cidade>"** no lado esquerdo: hora e dia, clima e estação, festivais e promoções valendo hoje, o próximo festival ou promoção que vem aí e quantos feitos do grupo a cidade conhece.
- **A luz muda com a hora:** tons de amanhecer, entardecer e noite sobre a imagem da cidade; **vaga-lumes** à noite quando o tempo está limpo.
- **O clima aparece na cidade:** chuva, tempestade, neblina e neve (o clima vem do Mapa).
- **Cartas dos locais:** os abertos vêm primeiro, depois os sem horário e por último os fechados, que ganham um cadeado (o horário de abertura continua escrito na carta).

## Novidades da versão 1.118.0

- **Cassino em tela cheia.** Ao entrar no cassino (opção "🎰 Entrar no cassino" dentro do local), abre uma tela cheia com a **imagem do local de fundo** e quatro portas: **Jogar**, **Caixa**, **Sala VIP** e **Salão**. Esc volta ao menu; Esc no menu sai do cassino. As fichas e o ouro ficam sempre visíveis no topo.
- **Jogar:** cards dos jogos disponíveis (por enquanto, o Caça-níqueis). Ao escolher, abre a janela do jogo.
- **Caixa:** comprar fichas, trocar fichas por ouro e resgatar prêmios exclusivos.
- **Sala VIP:** as figuras importantes da cidade, escolhidas no editor do local (aba **Serviços e cassino** > "+ Figura VIP"). Clicar numa figura abre a conversa, com as missões dela.
- **Salão:** quem está frequentando o cassino agora, vindo da Agenda (rotina e tempo livre dos personagens), mais o dono do local. Quem é da Sala VIP não aparece no Salão.

## Novidades da versão 1.117.0

- **Corrigido: informações do hexágono sumiam.** Com a prévia da viagem aberta, a coluna do grupo ficava mais alta e empurrava a janela de informações para fora da tela. Agora a janela de informações aparece **sobre o mapa**, no canto de baixo à esquerda, e a coluna do grupo fica só com a prévia e as barras piscando.
- **Adicionar um local dentro de uma cidade:** o botão agora se chama **"+ Adicionar local"** e a janela explica que o local precisa estar numa categoria do tipo **Local** ou **Externo** (categorias do tipo **Comum** não aparecem). Foi o que escondia o cassino.

## Novidades da versão 1.116.0

- **Cassino (primeira parte): fichas e caça-níqueis.** No editor de um Local da Wiki, na aba **Serviços e cassino**, marque "Este local é um cassino". Dentro do local aparece a opção **🎰 Jogar no cassino**.
- **Caixa:** compra fichas com ouro, troca fichas por ouro (o preço de cada lado é configurável por cassino) e **prêmios exclusivos**: itens da Wiki que só se compram com fichas.
- **Caça-níqueis com chances honestas:** 3 rolos, apostas de 1 a 50 fichas, sorteio justo. A tabela de prêmios mostra a chance de cada combinação e o **retorno teórico (93,8%)**: a cada 100 fichas apostadas voltam, em média, 93,8.
- As fichas são do grupo todo; o ouro sai e entra no personagem ativo, e o Diário registra compras e trocas.
- Poker, roleta, dados e sinuca ficam para as próximas versões.

## Novidades da versão 1.115.0

- **Prévia da viagem nas barras.** Ao clicar num hexágono já explorado, o painel do grupo mostra a viagem até ele (tempo, comida, água, cansaço) e as barras de **Comida, Água e dos estados dos personagens** passam a alternar (piscando devagar) entre o valor de agora e o valor depois da viagem. Só mostra o que mudaria. Clique de novo no hexágono para tirar a prévia.
- **Personagem principal é um token.** A miniatura de mesa saiu: o líder aparece sempre como um token redondo (a opção Holograma continua). As pegadas não passam por cima do token.
- **Ajustar a imagem do token:** em Mapa > Aparência, botão "🖼 Ajustar imagem do token…". Zoom, posição horizontal e vertical, com prévia; dá para arrastar a imagem. O ajuste fica salvo na ficha do personagem.

## Novidades da versão 1.114.0

- **Lista de Variáveis** em Eventos (botão **🚩 Variáveis**). Mostra todas as variáveis (interruptores) da campanha, inclusive as que algum evento usa mas ainda não foram definidas.
- Para cada uma: mudar o valor à mão, apagar, e ver quais eventos a ligam (🔛) ou conferem (❓), com botão para abrir o evento.
- Dá para criar uma variável nova direto na lista (nome e valor).

## Novidades da versão 1.113.0

- **Novo modelo de evento: "🛒 Carroça quebrada".** Em Eventos > Modelos. Cria dois eventos prontos: a carroça na estrada à noite (Observar de perto / Ignorar e se afastar / Esconder e observar), cada escolha com resultado sorteado, e um evento de NPC que só acontece se o grupo ignorou a carroça. Serve de exemplo para qualquer evento com "interruptores".
- Os interruptores são as **Variáveis** que já existiam (comando "Variável" para ligar e condição "Variável…" para checar).

## Novidades da versão 1.112.0

- **Quadro de avisos nas cidades.** No lugar de "Acampar" e "Abrir mapa", a cidade agora tem o botão **📰 Quadro de avisos**, com o número de avisos novos.
- **Nova seção da Wiki: Notícias.** Cada aviso tem título, texto, imagem, tipo (Promoção, Festival, Notícia local, Notícia do mundo), dias de início e fim, cidades onde aparece (vazio = todas) e, se quiser, uma missão que o jogador aceita ali mesmo.
- Avisos futuros aparecem como "Em X dias" na semana antes de começar e somem depois do último dia.
- **Feitos do grupo automáticos:** missões concluídas, promoções em guildas e aumentos de relacionamento viram notícia, usando o que o Diário e a Agenda já guardam.
- Saves antigos ganham a seção Notícias sozinhos.
- Ainda não existe desconto real nas lojas (a Promoção por enquanto é só aviso).

## Novidades da versão 1.111.0

- **Cidade sem acampar e sem mapa próprio.** Na tela de uma **cidade** somem os botões **⛺ Acampar aqui** e **🗺️ Abrir/Criar mapa deste local**. O grupo dorme alugando quarto na pousada.
- **O que conta como cidade:** um local Externo que você marcou como cidade, ou, se você não marcou nada, um Externo que tem Locais (lojas, casas…) dentro. Cavernas e áreas abertas sem locais continuam com Acampar e Criar mapa.
- **Para mudar:** na Wiki, abra o local Externo → aba **Mapa** → caixa **"Este local é uma cidade (sem acampar e sem mapa próprio)"**. Marcada ou desmarcada, ela vale no lugar da regra automática.

## Novidades da versão 1.110.0

**O tipo "Interno" saiu.** Agora os tipos de local são só dois: **Externo** (área aberta que aparece no Mapa: cidades, cavernas, praças…) e **Local** (loja, casa, taverna, galpão… fica dentro de um Externo). Tudo o que dependia de "Interno" funciona em "Local".

- **Categorias antigas "Interno/Internos" viram "Local" sozinhas** ao abrir a campanha. As opções "Interno (antigo)" e "Zona (antigo)" só aparecem na lista se a categoria ainda estiver com esse tipo.
- **As abas da cidade são as suas categorias.** Na tela da cidade, cada categoria da Wiki vira uma aba, com o nome que você deu: Comércio, Residência, Cavernas… Elas aparecem na ordem em que os locais estão na cidade.
- **A etiqueta do card do local** mostra o nome da categoria (ex.: "Residência"), e não mais "Interno".
- Ao criar uma categoria nova no Registro de Viagens, as opções são **Externo** e **Local**.

## Novidades da versão 1.109.2

- **O nome da aba usa o nome da sua categoria.** Na tela da cidade, a aba que dizia "Interno" agora mostra o nome da categoria da Wiki quando você a renomeia (ex.: **Residências**). O mesmo vale para Comércio e Locais. Se a categoria ainda tem o nome padrão, ou se os locais da aba vêm de categorias diferentes, a aba continua com o nome padrão.
- **"🏠 Mora aqui: (nome)"** agora aparece de verdade nas entradas de local da Wiki (antes só aparecia em personagens e missões, por isso você não viu na 1.109.1).

## Novidades da versão 1.109.1

**A casa do personagem vira um card na cidade.**

- Na aba **Rotina** do personagem, abaixo de Residência, há o campo novo **"Mostrar a casa como card em (cidade ou bairro)"**. Ao salvar, a casa aparece como card dentro da cidade escolhida. Se você mudar a casa ou a cidade, o card antigo sai sozinho. Se a casa já estava numa cidade, o campo já vem preenchido.
- O card da casa mostra uma **pista de fora**: **💡 luz acesa** quando o morador está em casa acordado, ou **🌑 janelas escuras** quando está dormindo ou fora.
- Na Wiki, a entrada da casa (ex.: na seção Residências) mostra **🏠 Mora aqui: (nome)**.
- Bater na porta: se o morador está em casa mas não atende, a mensagem agora é "Há movimento lá dentro, mas ninguém vem abrir." Isso dá uma pista de que ele está lá.

## Novidades da versão 1.109.0

**Rotina melhorada, residência e "Bater na porta".** A aba **🕐 Rotina** do personagem agora tem três partes:

- **Horários fixos (trabalho):** como antes.
- **🌙 Residência e sono:** você escolhe a **Residência** (qualquer local da Wiki) e o horário de dormir. Durante o sono ele está na residência.
- **🎲 Tempo livre:** uma lista de lugares com **peso** (1 a 5). Quando o lugar de sempre ("Onde costuma estar") está **fechado**, ou não existe, ele fica num desses lugares, sorteado **a cada 2 horas**. O sorteio é sempre o mesmo dentro do mesmo bloco, então reabrir o local não muda onde ele está. Lugares com mais peso aparecem mais.
- **🚪 Bater na porta:** na residência de um personagem, em vez de vê-lo lá, o jogador **bate na porta**. Se ele não está em casa, ninguém atende. Se está acordado em casa, atende quase sempre (mais chance com mais afeto). Se está dormindo, raramente atende e perde **1 ponto de afeto** por ter sido acordado. Inimigos nunca atendem. Quando atende, abre a conversa normal (missões, presentes…). O resultado é o mesmo dentro do mesmo bloco de 2 horas.
- **Agenda:** novo dado **"Mora em"** (nível Amigo) e a rotina mostra também o sono e o tempo livre. O "Agora" passou a ser **provável**, porque o tempo livre é sorteado.

## Novidades da versão 1.108.1

- **"Quem pede" agora funciona de verdade.** Se uma missão da Wiki tem um personagem em "Quem pede", ele oferece essa missão:
  - Se ele é o **dono do local**, aparece a opção **📜 Missões de (nome)** no local.
  - Se ele **está no local** (pelo "Onde costuma estar" ou pela Rotina), aparece o botão **📜 Missões** na conversa com ele.
  - Nas duas telas você pode **Aceitar** e depois **Concluir** a missão. Ao concluir, ele ganha o afeto na Agenda.
- Antes, a missão só aparecia num local se ela estivesse ligada ao próprio local.

## Novidades da versão 1.108.0

**Agenda e Rotina dos personagens (etapa 2).**

- **Tela nova "Agenda"** (menu Registro, ao lado do Diário). Lista os personagens que o grupo **já conheceu**, com filtros Todos, Amigos, Romance e Rivais e busca. O personagem entra na Agenda quando você abre o local dele ou conversa com ele, ou quando conclui uma missão dele.
- **Afeto do grupo:** cada personagem tem pontos de afeto e um nível (os níveis que você definiu no editor). A barra mostra quanto falta para o próximo nível.
- **As informações aparecem aos poucos.** No começo você só vê nome, foto, relação e nível. Para o resto, clique em **❔ Perguntar**: profissão, idade, gênero, personalidade e onde costuma estar pedem o nível 2 (Conhecido); aniversário, estado civil e o que ele ama ou gosta pedem o nível 3 (Amigo); o que ele não gosta, o que odeia e a rotina pedem o nível 4 (Próximo). Se o afeto for baixo, ele diz que ainda não confia em você.
- **🎁 Dar presente:** escolhe um item da mochila do personagem ativo. O item sai da mochila e o afeto muda conforme o gosto (Ama +20, Gosta +8, Neutro 0, Não gosta −5, Odeia −15). Um presente por personagem por dia. A reação fica registrada em "Reações já vistas".
- **Missões:** quem pede a missão ganha afeto ao você concluí-la (10 pontos; dá para mudar no campo novo "Afeto de quem pede ao concluir", na missão da Wiki).
- Cada personagem tem **notas suas** e um **histórico** (encontros, perguntas, presentes, mudanças de nível).
- **🕐 Rotina (aba nova no editor de personagem):** horários do relógio do jogo e o lugar onde ele está em cada um. Fora dos horários ele fica no "Onde costuma estar". As pessoas que aparecem num local seguem a rotina. Na Agenda, depois que você descobre, aparece "Agora (pela rotina)".

## Novidades da versão 1.107.0

**Editor de personagem novo (etapa 1).** Em Wikis → Personagens, o editor agora tem abas:

- **🪪 Perfil:** idade, profissão, gênero, aniversário (texto livre), onde costuma estar, personalidade, descrição e uma **anotação secreta** só sua.
- **💞 Relacionamento:** relação com você, pontos de afeto no começo, **níveis de afeto** que você edita (padrão: Desconhecido 0, Conhecido 10, Amigo 30, Próximo 60, Confidente 100), **estado civil** (Solteiro, Namorando, Noivo, Casado, Viúvo, Separado) e, para Namorando, Noivo ou Casado, **com quem** e desde que dia.
- O vínculo vale **nos dois lados**: se você casa a Marta com o Bram, o Bram também fica casado com a Marta. Trocar o parceiro ou voltar para Solteiro desfaz o vínculo antigo.
- **🎁 Presentes:** listas **Ama (+20)**, **Gosta (+8)**, **Não gosta (−5)** e **Odeia (−15)**, com itens da Wiki. Um item fica só em uma lista.
- **💬 Falas:** as falas por relação de antes, mais **falas por estado civil**. Quando o personagem tem estado civil e uma fala para ele, ela vale no lugar da fala por relação (inimigos continuam com a fala deles).
- A lista da Wiki mostra "💞 Casado com …" no personagem.

Ainda não faz nada no jogo: os pontos de afeto e os presentes serão usados pela **Agenda** (etapa 2).

## Novidades da versão 1.106.1

- **Pegadas fora da miniatura:** as pegadas não são mais desenhadas por cima da figura do personagem.
- **Token redondo com menos zoom:** agora a miniatura vira o token redondo bem antes (não precisa mais afastar tanto o mapa).
- **Mouse em cima da miniatura:** ela fica semitransparente, e você vê o hexágono embaixo. Tirando o mouse, ela volta ao normal.
- A miniatura do grupo fica por cima dos hexágonos vizinhos, então o mouse sempre a alcança. O clique nela vale para o hexágono do grupo.

## Novidades da versão 1.106.0

- **Personagem no mapa como miniatura de mesa:** o líder do grupo agora aparece como uma figura opaca com contorno branco, sombra e uma base redonda na cor do personagem (no lugar do holograma).
- **Com o mapa afastado**, a miniatura vira sozinha um **token redondo** (retrato dentro de um círculo com a cor do personagem), que fica fácil de ver de longe.
- Em **🎨 Aparência → Personagem no mapa** você escolhe entre **Miniatura de mesa** (novo padrão) e **Holograma**. A escolha fica salva.
- Dica: PNG com fundo transparente fica melhor (o contorno segue o desenho). Imagem com fundo aparece como uma "carta" com borda branca.

## Novidades da versão 1.105.1

- **Listas da raça mais fáceis de achar:** na página da raça, aba **Mecânicas**, as listas (ex.: **Habilidades de Sangromante**) agora aparecem **abertas e em destaque**, cada uma numa janela com moldura e título grande. Saíram o "⚙️ Avançado — listas antigas da raça" recolhido e a borda pontilhada.
- A aba **Mecânicas** passa a contar também as entradas dessas listas (antes mostrava 0).
- Quando a raça não tem Implantes, Traços nem Magias de mecânica, some o aviso "Nada nas seções… vale para esta raça" e o filtro com a palavra "null".
- A barra "Ir para" só aparece quando a raça tem mais de uma lista.

## Novidades da versão 1.105.0

O **Controle do inimigo**, o **Elo de dano** (inimigo → outros inimigos) e as **criaturas invocadas** já existiam desde versões anteriores. Esta versão fecha o que faltava deles:

- **🪢 Elo protetor** (novo efeito, em Efeitos): quem tem o efeito passa uma porcentagem (você escolhe) de todo dano que sofrer para um **aliado invocado** em campo. É o "elo defensivo": o aliado divide o golpe com o personagem. Sem aliado em campo, não faz nada.
- **🧸 Duplo de Pano** (novo efeito, em Efeitos): um duplo toma de graça o **primeiro golpe que derrubaria** quem o tem, e se rasga (o efeito some). Vale para personagens e inimigos.
- Os dois aparecem na lista de efeitos de qualquer habilidade, item ou ataque de criatura, como os demais, e duram as rodadas que você definir.
- As magias já criadas da raça de pano continuam com as aproximações antigas: troque, no editor, pelos efeitos reais (Controle, Elo de dano, Aliado invocado, Elo protetor, Duplo de Pano).

## Novidades da versão 1.104.0

- **Estados: consequências nos extremos.** No editor da raça, em Estados, cada Estado ganhou o painel **Nos extremos**:
  - **Ponta ruim** (caixas vazias): perde Vida por dia (nunca mata sozinho), pode **adoecer** com uma doença ou maldição ao chegar lá (ex.: Febre do pântano) e mostra um aviso escrito por você.
  - **Ponta boa** (caixas cheias): cura Vida por dia e mostra outro aviso.
- **Mantimentos por raça:** na viagem, o grupo só gasta **comida** se o personagem tem um Estado ligado a comida (e **água** se tem um ligado a água). Raça sem esses Estados (ex.: quem vive de sangue) não consome os mantimentos do grupo. Com 2 no grupo e 1 deles sem fome, o gasto de comida cai pela metade.

## Novidades da versão 1.103.0

- **Guilda completa:** na seção **Guildas** da Wiki, cada guilda ganha as abas **Comércio** (loja), **Serviços** (pousada), **Diálogos**, **Locais dentro**, **Mapa** (inclui **Estações**, como a Mesa de Reparos) e a nova **🏅 Patentes e quadro**. Tudo paga em **M.G.**
- **Patentes por guilda:** cada guilda tem a sua escada (padrão: Recruta, Sombra 30, Lâmina 100, Mestre 250 — dá para renomear, mudar os valores e criar mais). O personagem sobe sozinho com as **M.G. ganhas em missões daquela guilda**; gastar M.G. não faz descer. Aparece na tela da guilda e ao passar o mouse na plaquinha de M.G. da Ficha.
- **Tudo pode exigir patente:** item da loja, serviço da pousada e missão do quadro têm "A partir de (patente)". Item travado mostra o motivo; serviço travado avisa ao contratar.
- **Quadro de missões:** várias missões da Wiki por guilda; a recompensa em M.G. vem da própria missão. Ao subir de patente aparece no Diário.
- **Várias sedes:** coloque a mesma Guilda em quantos hexágonos quiser (menu do hexágono → Adicionar local → Guildas). A patente vale para todas as sedes.
- Mudança: o posto único da 1.102 foi trocado pelas patentes de cada guilda.

## Novidades da versão 1.102.1

- **Seção Guildas:** a Wiki ganhou a seção **Guildas**, já com a guilda **Lotus Negra**. Aparece em campanhas novas e nas que você já tem (ao abrir). Se já existir uma seção chamada Guildas, nada é mudado.

## Novidades da versão 1.102.0

- **Moedas da Guilda (M.G.):** uma segunda moeda, separada do ouro. Cada personagem tem a sua (aparece na Ficha ao lado do ouro assim que ganhar a primeira).
- **Loja e pousada da Guilda:** no local de Comércio da Wiki há o campo **Paga em** (Ouro ou Moedas da Guilda). Em M.G., comprar, vender e hospedar usam só as M.G. do personagem; a loja nunca fica sem moedas (mostra ∞).
- **Recompensa em M.G.:** a missão da Wiki ganhou **Recompensa em M.G.**, e os prêmios de eventos também têm o campo **M.G.**
- **Posto de aventureiro:** pelo total de M.G. ganhas: Novato, Bronze (30), Prata (100), Ouro (250), Lendário (600). Aparece no rótulo da moeda na Ficha. Gastar M.G. não baixa o posto.

## Novidades da versão 1.101.0

- **Trocar implante em um atendimento só:** quando a lista de Implantes tem 1 vaga e ela está ocupada, o botão vira **🔧 Trocar implante**. Uma ida à Mesa de Reparos tira o atual (vai para o Inventário) e instala o novo. Vale também para o botão 🔧 Instalar do Inventário.
- **Imunidade a condições por raça (e por criatura):** na lista de fraquezas da raça/criatura, escolha **Imunidade** e digite o nome da condição: **Sono, Paralisia, Lentidão** (as de dano por rodada continuam pelo elemento: Veneno, Fogo, Sangue…). A condição "não pega" e aparece no histórico.
- **Forjado, Peçonhento e Remendado só pelo editor:** conferi todos os campos dessas raças e dos itens delas: tudo tem tela no editor (Identidade, Atributos, Recursos, Estados, Mecânicas, Criação, Bônus e acesso; o Pacto é o interruptor "Escolhe um Pacto"). O campo `critGanho` dos arquivos antigos é de uma barra de Crítico que não existe mais no programa, então não há o que recriar.

## Novidades da versão 1.100.0

- **Criação do personagem:** as imagens dos cartões (e do retrato) aparecem **inteiras**, sem cortar.
- **Imagem da raça = imagem do personagem:** ao finalizar a criação, se você não escolheu imagem, a ficha usa a imagem da raça. A troca de imagem continua igual.
- **Estados da raça:** ao lado do campo Ícone há o botão **🎨 Escolher**, que abre uma tabela com todos os ícones disponíveis.
- **Bônus em caixas personalizadas corrigido** (ex.: raça com 10 caixas de Bateria + traço −5 Bateria = 5 caixas). O bônus era aplicado antes de a caixa existir e se perdia; agora é aplicado no fim.
- **"Baterias" nas opções de Bônus:** era um nome fixo no código (resto antigo, não ocupava espaço). Agora a lista de alvos vem das caixas que as raças realmente criam.
- **Lista da raça apagada some de verdade:** o ✕ de uma lista só da raça apaga a lista (pede confirmação se tiver itens); lista de Implantes/Magias que você tira da raça deixa de aparecer na aba Mecânicas da Wiki dessa raça.

## Novidades da versão 1.99.0

- **Profissões Mecânico e Cozinheiro** (criadas na Wiki › Profissões; escolha na Ficha › 💼 Profissão).
- **Ofícios agora exigem Profissão, Ferramenta e Estação.** Ao criar/editar uma receita: "Profissão exigida", "Ferramenta exigida" (item no inventário de quem faz, que gasta 1 uso a cada vez, até estragar) e "Estação exigida" (fica num local do Mapa, não se carrega).
- **Ingredientes** valem dos Materiais do grupo **e** dos itens dos inventários.
- **Cozinheiro:** receita "Bolo de Vó" (Leite + Farinha + Ovos + Milho → 7× Porção de Bolo de Vó; precisa de Jogo de Panelas). Leite e Milho crus curam 1; a porção cura 3. Itens novos na Wiki: Jogo de Panelas (25 usos), Leite, Farinha, Ovos, Milho, Porção de Bolo de Vó.
- **Mecânico:** ação "Reparar equipamento" (devolve os usos de um item gasto do grupo) com a Caixa de Ferramentas (20 usos).
- **Implantes só se trocam na Mesa de Reparos.** Instalar (+ Adicionar da Wiki, numa lista de Implantes) ou retirar (✕) pede: o grupo estar num local com "Mesa de Reparos" e um mecânico (do grupo, gastando 1 uso da Caixa de Ferramentas, ou contratado por 50 de ouro). O implante retirado vai para o Inventário e volta pelo botão 🔧 Instalar (também na mesa). O implante escolhido na criação do personagem já vem instalado.
- **Estações dos locais:** na Wiki, ao editar um local Externo, novo campo "Estações" (ex.: Mesa de Reparos, Bigorna). O hexágono onde o grupo está é que vale.
- Ainda não existe: moeda M.G. e a Guilda.

## Novidades da versão 1.98.0

- **Editor da raça virou um construtor: nova aba "🧩 Mecânicas"** (Wikis › Raças › Editar raça).
  - **Traços da raça:** crie traços positivos e negativos ali mesmo (nome, descrição e bônus), ou use um traço que já existe. ✕ tira da raça.
  - **Listas da raça (Implantes, Magias, Habilidades):** "➕ Criar lista nova" cria a lista e já liga na raça; "✎ Editar itens" abre a lista na Wiki para criar os itens (já nascem liberados só para essa raça); "+ Usar uma lista que já existe…" liga uma lista pronta; escolha como é escolhida (1 obrigatório, 1 opcional ou livre).
  - Se a seção Traços/Implantes/Magias não existir na Wiki, ela é criada sozinha.
- O nome da raça nas listas agora acompanha o que você digita.

## Novidades da versão 1.97.0

- **Corrigido: o nome da raça não mudava.** O nome digitado no editor da raça agora vale também para o menu, o título e a lista de raças (antes continuava "Nova raça").
- **Corrigido: a mecânica só aparecia depois de sair da Wiki.** Ao clicar em Concluir no editor da raça, a página inteira (aba Mecânicas, quadro de mecânicas, menu) é desenhada de novo na hora.

## Novidades da versão 1.96.0

- **Versão no topo:** ao lado de "RPG Solo VTT", no canto superior esquerdo, aparece a versão em uso (ex.: v1.96.0). Assim você confere sem abrir arquivos.
- **Página da raça (Wikis › Raças):** novo quadro "📋 Mecânicas que esta raça recebe na ficha", com o nome de cada lista, como ela é escolhida e os itens que a raça tem nela. Lista sem itens aparece com ⚠ vazia.
- **Editor da raça › aba Listas:** cada lista mostra os itens que ela tem para a raça (⚠ se estiver vazia).
- **Raça nova do zero:** vem com uma lista "Mecânicas da raça" vazia. Para usar mecânicas de outro lugar (ex.: Implantes de Forja), vá em Editar › Listas › "+ Acrescentar lista…". Para criar itens próprios, use "+ Nova entrada" na lista da raça.

## Novidades da versão 1.95.0

**Editor da raça: nova aba "Listas"**
- Mostra as listas que a raça usa (Traços, Implantes, habilidades…) e deixa **trocar**: tire "Implantes Cibernéticos" do Mecanoide e acrescente "Implantes de Forja".
- Para cada lista: **Escolhe 1 (obrigatório)**, **Escolhe 1 (pode pular)** ou **Livre**.
- Dá para acrescentar qualquer grupo de uma raça ou categoria da seção Implantes. Ao acrescentar uma categoria de Implantes, os itens que eram só de outra raça são liberados também para esta (a outra raça continua com eles).
- Fichas que já existem acompanham: a lista nova aparece vazia e a lista tirada some se estiver vazia. **O que já foi escolhido nunca é apagado.**

## Novidades da versão 1.94.0

**Imunidade também vale para o dano por rodada**
- Quem é imune a um elemento não pega a condição dele e, se já estiver com ela, ela some no fim da rodada, sem causar dano.
- Veneno ← imune a **Veneno** · Queimadura ← imune a **Fogo** · Sangramento ← imune a **Sangue**, **Corte** ou **Perfurante**.
- Vale para a raça do personagem e para as criaturas (mesma lista de imunidades da 1.93).
- No histórico: "🧿 Alvo é imune a Veneno: Veneno não pega!".

## Novidades da versão 1.93.0

**Imunidades por tipo de dano (raça e criaturas)**
- **Raça:** editor da raça › aba **Atributos** › "Fraquezas e resistências": nova caixa **imune**. Golpes desse tipo (campo "Tipo" da arma ou magia, ex.: Fogo) não causam dano nenhum no personagem.
- **Criaturas:** editar a criatura › aba **Comportamento** › "Imunidades, fraquezas e resistências". Para cada tipo de dano escolha **Fraqueza** (+dano), **Resistência** (−dano) ou **Imune** (0 de dano). Antes as criaturas não tinham fraquezas.
- Na batalha aparece "🧿 Alvo é imune a Fogo!".
- Vale para golpes que causam dano. Efeitos por rodada (Queimadura, Veneno…) ainda não.
- As fraquezas do Mecanoide (Elétrico +2, Água +1) ficam em Raças › Mecanoide › editar › Atributos.

## Novidades da versão 1.92.0

**Rework do Mecanoide**
- **Baterias de verdade:** agora são 6 (antes 2). Fichas antigas passam a 6 e as 4 novas já vêm carregadas. Com 0 Baterias o sistema falha: 50% de chance de perder a vez, até recarregar.
- **Braço Chamuscado** passa a gastar 1 Bateria de verdade (antes era só texto).
- **Itens novos** (Registro de Equipamentos › Itens): **Célula de Energia** (+3 Baterias), **Peça de Reparo** (+6 Vida) e **Óleo de Máquina** (+1 Vida e tira o Enferrujado).
- **Estados novos:** Bateria baixa/Carregado (sobe usando Célula de Energia) e Enferrujado/Lubrificado (sobe com Óleo de Máquina).
- **Corpo de máquina:** fraco a dano Elétrico (+2) e Água (+1).
- Nada que você já editou é apagado. Os valores podem ser ajustados na Wiki.

## Novidades da versão 1.91.0

**Felinus e Sangromante já vêm prontos na Wiki** (criados sozinhos ao abrir; só o que ainda não existe, pelo nome — nada seu é apagado).
- **Raça Felinus:** Instinto Predador, Sete Vidas, Estados (Sedento/Hidratado, Fome/Saciado, Cansado/Descansado, Arisco/Manso) e a habilidade **Bote**.
- **Raça Sangromante:** barra Sangue, Estados (os três de sempre + Sede de Sangue/Saciado de Sangue) e as habilidades **Sucção**, **Lâmina de Sangue I, II e III**, **Armadura de Sangue** e **Arma de Sangue**.
- **Item Olho de Hellcão** (Registro de Equipamentos › Itens): devolve as 7 cargas de Sete Vidas.
- **Criaturas:** **Hellcão** (60 de Vida, difícil) e **Besouro Esmeralda** (sangue verde, marca "sem sangue vermelho").
- Se você já tinha uma raça com esse nome, ela só ganha o que faltava (recursos, estados, habilidades).
- Todos os valores podem ser editados na Wiki.

## Novidades da versão 1.90.0

**Mecânicas para a raça Sangromante**
- Botão **+ Sangue** no editor da raça (aba Recursos): barra de sangue vermelha de 10 pontos. Marque "🩸 Sem pontos? Paga com Vida" e o que faltar para pagar uma habilidade sai da Vida (nunca abaixo de 1).
- Custo novo **🩸 Suga sangue (devolve % do dano)**: ao causar dano, o personagem recupera esse % do dano em sangue. Exemplo: ataque "Sucção" com custo Suga sangue → Sangue, 50.
- Custo de recurso agora tem **dano/ponto** também sem "gasta tudo". Exemplo: "Lâmina de Sangue" gasta 2 de Sangue e dá +3 de dano por ponto (=+6). Para "Encantar" mais forte, crie versões I, II e III.
- Armadura/Arma de Sangue: crie como habilidades com custo Sangue e efeitos (Armadura temporária, Aumento de dano) como qualquer outra.
- Na criatura (aba Comportamento): marca **Sem sangue vermelho**. Contra ela a Sucção não recupera nada e o histórico avisa.

## Novidades da versão 1.89.0

**Mecânicas para raças (exemplo: Felinus)**
- No editor da raça, aba **Recursos**, cada trilha agora pode: **ganhar ao esperar** (usar carta de defesa), **ganhar ao esquivar** e **salvar da morte** (gasta 1 carga e o personagem fica com 1 de vida).
- Botões prontos: **+ Instinto Predador** (enche ao esperar/esquivar) e **+ Sete Vidas** (7 cargas, só voltam por item).
- Custo de ataque novo: **gasta tudo** + **dano por ponto**. Exemplo: ataque "Bote" com custo Recurso da raça → Instinto Predador, "gasta tudo", +1 dano por ponto.
- Efeito de item novo: **Recuperar recurso da raça**. Exemplo: item "Olho de Hellcão" → Recuperar recurso → Sete Vidas, +7.
- Os medidores sedento/hidratado, fome/saciado, cansado/descansado e arisco/manso são criados na aba **Estados** da raça (já existia).

## Novidades da versão 1.88.0

- **Pilha de personagens em cartas:** os outros membros ficam atrás da carta ativa, cada um mostrando uma faixa da própria arte, com nome e raça. Clique para trazer para a frente.
- **Carta ativa:** a arte ocupa a carta toda e o nome fica numa placa na parte de baixo (as gemas/barrinhas foram retiradas, essas informações ficam no Combate).
- **Ícones de condições:** na placa (e nas cartas de trás) aparecem ícones das condições e efeitos ativos (envenenado, queimando, sangrando…). Passe o mouse para ver o que faz; o número é de quantas rodadas faltam.
- **Efeitos no card:** veneno (brilho verde e bolhas), sangramento (gotas), queimadura (chamas), paralisia/atordoamento (faíscas amarelas), sono (z z z), lentidão (gelo), confusão, barreira, cura e aumento de dano.
- **"＋ Adicionar membro"** agora é uma carta tracejada no fim da pilha.

## Novidades da versão 1.87.0

- **Imagem do holograma:** na ficha, passe o mouse no retrato e clique em **✨ Holograma**. Envie uma imagem PNG ou WebP do personagem de corpo inteiro com **fundo transparente**. A janela tem prévia e dois controles: **Tamanho** (50% a 200%) e **Altura** (sobe/desce a figura).
- **No mapa:** a figura sai da base do hexágono, com os pés encaixados nas bordas de baixo, e o brilho segue o contorno do personagem, na cor da ficha. A figura cobre a largura do hexágono e pode passar do topo.
- Sem imagem de holograma, o mapa continua usando a imagem normal do personagem (como na 1.86).
- Corrigido um trecho de CSS do holograma que ficou cortado na 1.86.2.

## Novidades da versão 1.86.2

- **Holograma no mapa:** removi os pontinhos brancos. A figura agora cobre toda a largura do hexágono e passa bem acima do topo dele.
- **Apagar o mapa interno de um local:** clique com o botão direito no hexágono da cidade e escolha "🗑️ Apagar o mapa deste local" (em "Mapa do local"). O selo dourado com a setinha some.

## Novidades da versão 1.86.1

- **Holograma no mapa:** a cabeça e a parte de cima da figura agora aparecem nítidas; o esmaecer ficou só na pontinha do topo e nas laterais ficou bem mais curto.

## Novidades da versão 1.86.0

- **Grupo no mapa (holograma mágico):** o personagem aparece como uma figura translúcida que "sai" da base do hexágono, encaixada nas duas bordas de baixo, e sobe um pouco acima do topo. A cidade/terreno do hexágono continua visível.
- **Cor de cada personagem:** o brilho da base, o aura e a tinta da figura usam a cor do personagem (a cor de destaque da ficha). Sem cor definida, usa dourado.
- **Efeito de magia:** aura que respira devagar e faíscas subindo da base. Sem base redonda, sem tecnologia. O fade que deixava a ficha transparente de tempos em tempos não é mais usado quando há imagem.
- Sem imagem no personagem, o marcador continua o hexágono dourado com a bandeira.

## Novidades da versão 1.85.0

- **Número de dano:** fica mais tempo na imagem de quem recebeu o golpe (cerca de 2 segundos).
- **Armadura quebrando:** quando alguém perde armadura, uma camada escura se parte em cacos sobre a imagem do personagem/criatura e cai.
- **Soma de dano:** se o ataque tem bônus (ex.: 1d4 com efeito de +2), depois do dado aparece "4 +2 = 6" no centro da tela, para jogador e inimigos.

## Novidades da versão 1.82.0

- **Bônus:** agora aparece na frente do nome (Bateria, Sangromancia, janelas da ficha e perícias), não embaixo.
- **Acesso rápido:** ao arrastar um item, só o espaço que mudou é refeito e o item entra quando a imagem já está pronta (a janela não some mais).
- **Habilidades de Combate:** tirei o "x/4 espaços" e os cards ficaram mais altos (sem precisar rolar a página; em telas baixas eles se ajustam).
- **Reordenar:** arraste um card de Habilidades de Combate sobre outro para trocar a ordem; no Acesso rápido, arraste um espaço sobre outro para trocar.
- **Pilha de personagens:** usa a mesma moldura do Combate e do Estado.
- **Batalha:** Sangromancia (e outras caixas da raça) ficam dentro da janela Combate.
- **Dados:** os do jogador saem da esquerda para a direita; os dos inimigos, da direita para a esquerda.
- **Derrotado:** preto e branco com sombra escura na borda de dentro da imagem (sem piscar em vermelho).

## Novidades da versão 1.81.0

- **Acesso rápido:** corrigido o "card duplo". Ao passar o mouse aparece só o card grande (o quadradinho some enquanto ele está aberto).
- **Batalha:** removidos o nome e o ouro do personagem; nas criaturas também saiu o nome (o nome já aparece no card da fila de iniciativa). Mais espaço na janela.
- **Limpeza do código:** apagadas regras de CSS, funções e imagens que não eram mais usadas (visuais antigos, pasta de skin "pedra", Crítico na tela, etc.).

## Novidades da versão 1.80.0
- **Batalha:** o Crítico saiu (do personagem, da criatura e da janela "ver ficha"). A Autodestruição de criaturas continua.
- **Criatura:** a imagem fica à direita; vida, efeitos e o resto à esquerda.
- **Fila de iniciativa:** os cards agora são preenchidos pela imagem do personagem ou da criatura. A moldura segue a vida (verde → vermelho) e pisca mais rápido com menos vida. As palavras "Grupo" e "Criaturas" saíram.
- **Acesso rápido:** o card ampliado ao passar o mouse agora funciona na Batalha também, igual à ficha, e não é mais cortado.

## Novidades da versão 1.79.0
- **Bônus** agora fica ao lado do nome da caixa (ex.: Bateria), não embaixo.
- **Escrita em runas removida** (da barra e dos quadros), liberando espaço.
- **Layout:** Combate à esquerda, em cima de Estado. Habilidades de Combate ocupa o centro, com cards maiores, e o **Acesso rápido** fica logo abaixo.
- **Imagem inteira sem rolar:** a caixa da imagem segue a proporção real da arte e cabe na altura da tela.
- **Inventário:** cards verticais, com a arte preenchendo o card todo.
- **Acesso rápido:** ao passar o mouse, o item vira o card completo na vertical, com animação (surge, cresce e passa um brilho).

## Novidades da versão 1.78.0
- **Barra de runas gravadas** no topo da ficha, com Inventário, Origem, Profissão e Configurações da ficha. Ouro e Iniciativa ficam do lado direito da barra.
- **Telas próprias** para Inventário (cards maiores, principalmente os de acesso rápido) e Origem. Clique no botão de novo, ou em "Voltar à ficha", para voltar.
- **Configurações da ficha:** nome, descrição, atualizar ficha, cor da ficha, exportar, importar e remover do grupo.
- **Combate reunido:** Vida, Armadura e as caixas da raça (Sangromancia, Bateria…) ficam na janela Combate. O Crítico saiu da ficha.
- **Pilha de personagens** maior e mais perto do canto; "Adicionar membro" no topo; moldura na plaquinha com o nome. Clicar em "Adicionar membro" abre Ficha em branco / Importar de arquivo; a ficha em branco já abre "Escolha sua raça".
- **Habilidades de Combate** com o entalhe de runas gravadas.
- **Partículas** passam por trás das janelas.
- Saíram: barra de resumo (Vida/Crítico/Iniciativa), Editar ficha, janela de identidade, linha pontilhada sob "Vida" e o modelo Valzack da criação.

## Novidades da versão 1.77.0
- **Novo layout da ficha:** identidade e Estado à esquerda, Combate e Habilidades no meio, personagem à direita.
- **Personagens empilhados:** a faixa do grupo no topo saiu. Os outros membros ficam empilhados acima da imagem; clique num para trazê-lo à frente. O nome do personagem fica no topo da imagem.
- **Acesso rápido sobre a imagem**, na parte de baixo do personagem.
- **Mesa de feitiçaria:** as Habilidades de Combate ficam como cards sobre uma mesa. Clique num card e ele abre grande, com os detalhes.
- **Inventário:** os botões Ficha/Inventário do topo saíram. O botão Inventário fica embaixo, no centro, e abre uma gaveta que sobe (Esc ou "Fechar" para descer).

## Novidades da versão 1.76.0
- **Linha de Vida/Armadura/Baterias/Crítico** na janela da Batalha agora cabe numa linha só (caixas e botões menores ali; as caixas se reorganizam sozinhas quando são muitas).
- **Cor padrão da Vida** mais suave (rosa-vinho no lugar do vermelho vivo). Se você escolheu outra cor para a Vida (ou a raça define uma), ela continua como está.

## Novidades da versão 1.75.0
Violeta como cor do programa e ícones de linha no lugar dos emojis.
- **Violeta** é agora a cor de destaque: botões principais, item ativo do menu lateral, títulos, personagem ativo e detalhes que eram dourados. (Cores que têm significado, como moedas, baterias, Crítico, tipos de ataque e raridade dos itens, continuam como eram.)
- **Ícones de linha**: os emojis (⚔️ 🎲 🧭 …) são trocados automaticamente por ícones desenhados no mesmo estilo, que seguem a cor do texto. São 156 ícones e 253 emojis cobertos, em todas as abas, botões, janelas e na Wiki.
- Se você escolher um emoji em algum campo (por exemplo o ícone de uma seção da Wiki), ele também vira o ícone de linha equivalente. Emoji sem equivalente continua aparecendo como emoji.
- Menus de seleção (caixas de escolha) e campos de texto continuam mostrando o emoji, porque o navegador não permite desenho dentro deles.
- Barras de Estado com verde mais suave.
- Arquivo novo: `src/js/icones.js` (e a linha dele em `src/index.html`).

## Novidades da versão 1.74.0
Acabamento da nova aparência.
- **Cards** (habilidades, acesso rápido, inventário, comerciante): a moldura de aço virou borda de cristal violeta, igual à dos quadros. A cor do tipo (ataque, defesa, efeito, especial) continua no fio interno.
- **Brasas** do fundo viraram pontos de luz violeta (a opção em Ajustes agora se chama "Partículas de luz flutuantes no fundo").
- **Barras de Estado**: cores um pouco mais suaves (menos brilho).
- Chips de efeito "ganho" com verde mais suave.

## Novidades da versão 1.73.0
Nova aparência: cristal e entalhe arcano.
- **Fundo único**: o fundo escuro atrás das fichas foi eliminado; o programa todo usa o mesmo tom da ficha.
- **Cristal puro** nos quadros grandes (ficha, janela da Batalha, Wiki, janelas): cantos chanfrados, borda metálica violeta e brilho suave por dentro. A linha laranja/dourada das molduras saiu. O título do quadro agora tem uma gema e uma linha que some.
- **Entalhe** nos quadros internos (Combate, Crítico, Efeitos Ativos…): painel cavado com veio de luz e uma fileira de runas (ou fases da lua).
- **Ajustes > Estilo do entalhe**: escolha entre *Runas gravadas* (violeta) e *Pedra lunar* (azul-prata com fases da lua).
- Arquivos novos em `src/skins/pedra/`: `runas.svg` e `fases.svg`. As imagens antigas de moldura (`quadro.png`, `kit-original.png`, `moldura.svg`, `diamante.svg`) não são mais usadas e podem ser apagadas.

## Novidades da versão 1.72.0
Moldura própria do programa (feita em vetor, sem usar as imagens do kit).
- Cantos chanfrados (cortados em diagonal), linha dupla (aço por fora, fio de bronze por dentro) e um losango dourado no meio da borda de cima.
- Vale para os quadros da ficha, janela da Batalha, entradas e cartões de seção das Wikis e janelas (modal). O título da janela também acompanha o chanfro.
- Os cards de habilidades e inventário continuam com a moldura de antes (você disse que gostou dela).
- Arquivos novos: `src/skins/pedra/moldura.svg` e `diamante.svg`. As imagens `quadro.png` e `kit-original.png` não são mais usadas.

## Novidades da versão 1.71.0
Moldura refeita a partir das peças que você mandou (imagem original, sem upscaling).
- Todas as barras agora são iguais (aço liso, sem parafusos diferentes no meio) e só os cantos de bronze têm enfeite.
- As molduras não passam mais para fora do bloco, então não ficam por cima das vizinhas.
- Ajustei os espaços internos de blocos, janela da Batalha, Wiki e janelas (modal) para o conteúdo não encostar nos cantos.
- Arquivo `src/skins/pedra/quadro.png` foi trocado; `kit-original.png` guarda as peças originais. `quadro-especial.png` foi removido.

## Novidades da versão 1.70.0

- **Molduras em imagem de verdade:** os quadros da ficha, as janelas (Ajustes, Tema etc.), a janela da Batalha, as páginas da Wiki e os cartões de seção agora usam a moldura de metal gasta com cantoneiras e rebites (arquivo `src/skins/pedra/quadro.png`), cortada em 9 fatias para servir a qualquer tamanho.
- Os quadros e janelas ganharam mais espaço interno para o conteúdo não ficar embaixo da moldura; quadros dentro de janelas usam um filete simples.
- A segunda moldura (com enfeites no meio) ficou guardada em `src/skins/pedra/quadro-especial.png` para peças de tamanho fixo.
- Ainda em CSS (sem imagem): placas de título e botões. Podem ser trocados por imagens quando você gerar essas peças.

## Novidades da versão 1.69.0

- **Reforma visual "Pedra e aço"**, a partir da sua imagem de referência: fundo de pedra azul-acinzentada com textura leve, molduras de aço com rebordo duplo e **cantoneiras metálicas** nos quatro cantos, **placas de bronze** nos títulos dos quadros e uma barra de bronze no alto das janelas. O dourado agora aparece só como acento (marca, números, botão principal, aba aberta).
- **Cards das habilidades, acesso rápido e inventário** ganharam moldura de aço por cima da imagem (dourada ao passar o mouse ou ao escolher).
- **Menu lateral e barra de cima** no mesmo material: ícones em pastilhas de aço, aba aberta em bronze com barra dourada.
- As **cores por área** (1.68) vêm **desligadas por padrão**; quem quiser pode ligar em ⚙️ Ajustes › "Cor própria em cada aba".
- Se você escolheu um "Tom dos quadros" ou uma cor de ficha em 🎨 Tema, essa escolha continua valendo por cima da paleta nova. Para ver a paleta original, use "Restaurar padrão" no Tema.

## Novidades da versão 1.68.0

- **Cor própria em cada aba:** molduras, títulos, destaques e o brilho do topo agora seguem a cor da área (Ficha rosa-vinho, Grupo laranja, Batalha ferrugem, Eventos amarelo, Mapa verde, Masmorra turquesa, Wikis azul, Ofícios cobre, Diário âmbar, Oráculo violeta, Anotações rosa). Dá para desligar em ⚙️ Ajustes › "Cor própria em cada aba" (volta ao dourado de antes). A cor escolhida em cada ficha continua valendo sobre a da área.
- **Fontes novas, embutidas no programa:** títulos em **Lora** e texto em **Source Sans 3** (funcionam sem internet). Títulos de quadros, janelas e seções da Wiki saíram do MAIÚSCULO espaçado para letras normais, mais fáceis de ler.
- Nova pasta `src/fonts` com as fontes e a licença.

## Novidades da versão 1.67.0

- **Menu lateral novo:** mais largo, com o nome ao lado do ícone, abas agrupadas em **Jogar** (Ficha, Grupo, Batalha, Eventos), **Mundo** (Mapa, Masmorra, Wikis, Ofícios) e **Registro** (Diário, Oráculo, Anotações). Cada área tem a sua cor no ícone e uma barra luminosa na aba aberta. O botão « no pé do menu recolhe só para os ícones (e » expande de novo); o programa lembra a escolha.
- **Atalhos Alt+1…9** seguem a nova ordem do menu (Ficha, Grupo, Batalha, Eventos, Mapa, Masmorra, Wikis, Ofícios, Diário…).
- **Barra de cima mais limpa:** **Tema**, **Backups** e **Pasta de dados** agora ficam em ⚙️ Ajustes, na seção "Aparência e dados".
- **Molduras das janelas corrigidas:** os cantos ornamentados ficavam desalinhados quando a janela tinha rolagem (acompanhavam o conteúdo). Agora a moldura fica fixa na janela e só o miolo rola, com título e botões sempre visíveis.
- Próximas etapas do visual: cores e fontes (1.68), ícones (1.69) e depois tela por tela.

## Novidades da versão 1.66.0

- **Criaturas invocadas do seu lado:** novo efeito **Aliado invocado** (🤝), em Efeitos › Combate. Escolha a criatura (qualquer uma de Perigos na Wiki) e por quantas rodadas ela fica (0 = até cair). Ela aparece em "🤝 Aliados" na janela do personagem, com Vida e Armadura.
- Os aliados **atacam o inimigo em campo no fim de cada rodada**, usando um dos ataques com dano da criatura, e respeitam o Elo de dano e o Marcado.
- Quando um inimigo ataca você, há **35% de chance de um aliado tomar o golpe no seu lugar**. Máximo de 4 aliados ao mesmo tempo; "Encerrar batalha" os remove.
- Ainda não há elo defensivo nem o Duplo de Pano; eles podem usar esses aliados numa próxima versão.

## Novidades da versão 1.65.0

- **Elo de dano (Vodu):** novo efeito **Elo de dano** (🔗), em Efeitos. Posto num inimigo, uma porcentagem (você escolhe) de todo dano que ele sofrer também atinge os outros inimigos em campo, pelo tempo de rodadas definido. O repasse não gera novo repasse (sem cadeia infinita), e o histórico mostra "🔗 O elo de … repassa N de dano a …".
- Por enquanto o elo é só ofensivo (inimigo → outros inimigos). O elo defensivo (dividir o dano com um aliado ou com o Duplo de Pano) virá com as criaturas invocadas do seu lado.

## Novidades da versão 1.64.0

- **Controle do inimigo (de verdade):** novo efeito **Controle** (🪆), escolhido em Efeitos como qualquer outro (chance, rodadas). Enquanto durar, a carta do inimigo passa para você: na vez dele abre a janela "VOCÊ COMANDA …", onde você escolhe o golpe (só os que causam dano, e as defesas) e o alvo — outro inimigo vivo ou "Ele mesmo (se golpeia)".
- Há o botão "Deixar que ele aja sozinho (vai atacar você)" caso não queira comandar naquela rodada.
- O golpe comandado usa os bônus e reduções normais de dano, e se o alvo cair por ele você ganha o crítico de eliminação.
- As magias da raça ainda usam as aproximações antigas; a troca para o Controle real virá junto com o Elo de dano.

## Novidades da versão 1.63.0

- **Fraquezas e resistências por raça:** no editor da raça, aba "Atributos base", painel "Fraquezas e resistências". Escolha um tipo de dano (ex.: Fogo) e quanto a mais (ou a menos, com número negativo) o personagem recebe por golpe desse tipo. O tipo é lido do campo "Tipo" (ou "Tipo de dano") da arma, magia ou ataque de criatura, e o histórico da Batalha mostra "(fraqueza a Fogo: +1)". Por enquanto vale para golpes que causam dano; efeitos por rodada (Queimadura, Veneno) ainda não.
- **Arquivo novo para importar:** `wiki-remendado.json` traz a raça **Remendado** (bonecos de pano): recursos Retalhos e Linhas, estados próprios (sem fome, sede e sono; com "Rasgado ┃ Remendado"), 8 traços, Corpo de Pano (imunidade a Sono, Paralisia e Veneno), 4 Remendos, 35 magias em 7 escolas (Vodu, Marionetismo, Tecelagem, Remendaria, Animancia, Desfiação e a rara Destino), arma e itens, e etapas de criação já montadas. Importe em Wikis › ⋯ › "Importar Wiki (juntar de um arquivo)".
- Magias marcadas com ⚠️ na descrição usam uma aproximação com os efeitos que já existem; as versões reais (Elo de dano, Controle do inimigo, criaturas invocadas) virão em versões próprias.
- A lista de implantes da raça se chama **Remendos** (a palavra "Implantes" fica para os Mecanoides): basta o nome da categoria na seção Implantes.

## Novidades da versão 1.62.0

- **Mecânicas da raça em "páginas" emolduradas:** cada categoria (Toxinologia, Traços, Implantes…) ganha um painel com título, a regra de escolha na criação (ex.: "opcional, escolha 1") e um resumo em pílulas (bônus somados e custos de recursos).
- **Cards preenchem a linha** (com largura máxima por card) e **nomes com até 2 linhas**, sem cortar.
- **Traços positivos e negativos** ficam lado a lado, separados por ⚖️ "o preço".
- **"Listas da raça" (formato antigo)** ficam recolhidas em "⚙️ Avançado".
- **Ilustração:** novo controle "Esmaecer a borda direita" na engrenagem ⚙ (a esquerda continua, agora com o nome "Esmaecer a borda esquerda").

## Novidades da versão 1.61.0

- **A ilustração da raça vai até a borda direita da janela** (com largura máxima para não ficar gigante em tela muito larga). As informações continuam à esquerda.
- **Efeitos ao passar o mouse na imagem** (escolha na engrenagem ⚙, "Ao passar o mouse na imagem"): Nenhum, Realçar (opacidade total e brilho), Revelar a cor (tira preto e branco, sépia e desfoque), Zoom suave e Acompanhar o mouse. O padrão é Realçar. Fica salvo em cada raça.

## Novidades da versão 1.60.0

- **Página da Raça como "livro":** a ilustração da raça agora é grande, no lado direito, ocupando a altura da tela e acompanhando você enquanto rola. Todo o resto da tela fica para as informações (status, abas, cards).
- **Engrenagem ⚙ no canto inferior direito da ilustração:** opacidade, tamanho (largura), esmaecer a borda, enquadramento (cima ↔ baixo), efeitos (preto e branco, sépia, brilho, desfoque, espelhar), trocar imagem e restaurar. Fica salvo em cada raça.
- **Correção importante:** os cards da 1.59 deixavam um dado interno na entrada que travava o salvamento da campanha. Corrigido.

## Novidades da versão 1.59.0

- **Nova página de Raça na Wiki:** imagem grande da raça à esquerda, com Vida, Armadura, Iniciativa, Capacidade e caixas de recursos ao lado.
- **Abas:** Visão geral · Mecânicas · Criação · Estados.
- **Mecânicas em cards:** magias, traços (positivo + negativo lado a lado) e implantes da raça. A arte preenche o card; sem arte, aparece um ícone do tipo. Filtros por categoria e tipo. Clicar abre o card grande.
- **Saúde da raça:** avisos úteis (recurso usado mas não existe, raça sem entradas, sem traços positivos, quantas artes faltam).
- **Campo História** no editor da raça (aba Identidade).
- As listas antigas da raça continuam em "Listas da raça", dentro de Mecânicas.
- Arquivo novo: `src/js/racapagina.js`.

## Novidades da versão 1.58.0

- **Correção:** caixas de raça do modo "enchem" (ex.: Brasa) não nascem mais com uma caixa marcada quando um traço ou bônus aumenta o total. Só as caixas que se gastam (ex.: Toxina) ganham a caixa nova já cheia.
- **Conteúdo pronto (arquivo à parte, não faz parte do programa):** `wiki-peconhento-forjado.json` traz as raças **Peçonhento** (veneno) e **Forjado** (fogo e correntes) com recursos, traços positivos e negativos, implantes, 11 + 11 magias, armas e itens. Para usar: Wikis › menu ⋯ › **Importar Wiki (juntar de um arquivo)**. Nada do que você já tem é apagado; só entra o que ainda não existe. Depois é só criar o personagem e escolher a raça.

## Novidades da versão 1.57.0

- **Tela própria da Pousada** (arquivo novo `src/js/pousada.js`). Um local que só tem Serviços (sem loja) abre em tela cheia: o dono à esquerda, o menu no meio (**Hospedar-se**, **Comer e beber**, **Ouvir rumores**, mais missão/sobre/internos/pessoas do local e **Sair**). Ao escolher Hospedar-se ou Comer e beber, o dono atravessa a tela (e vira para o outro lado) e as cartas dos serviços aparecem à esquerda, com a textura escolhida no local (ex.: Madeira). O botão ⇋ inverte o lado da arte, como no comércio.
- **Cartas de serviço**: ícone grande, nome, descrição, efeitos (tempo, descanso, fome, sede), preço e **Contratar**. "Quem vai usar" e "Quem paga" continuam valendo, com as mesmas regras de antes.
- **Rumores**: na Wiki, no comércio/pousada, há o campo **🗣️ Rumores** (um por linha). "Ouvir rumores" sorteia um e o dono o conta no balão de fala (não repete o mesmo seguido).
- **Animação de descanso**: ao contratar algo que passa 2 h ou mais (quartos e pacotes), a tela escurece e o relógio corre até a nova hora. Refeição e bebida não escurecem a tela.
- Locais que têm loja **e** serviços continuam com a tela do comerciante; a opção "Serviços" nela abre a tela da pousada.

## Novidades da versão 1.56.0

- **Pegadas só dos últimos 3 hexágonos.** O rastro de pegadas no mapa mostra agora apenas os 3 últimos hexágonos percorridos (antes ia até sumir pelo relógio do jogo). O mapa fica mais limpo; o desbotar com o tempo continua valendo para essas 3.

## Novidades da versão 1.55.0

- **Cartas de item das lojas redesenhadas.** A arte agora fica limpa, ocupando a parte de cima da carta (sem texto por cima, sempre preenchendo a moldura). As informações (nome, tipo, raridade, peso) ficam numa faixa logo abaixo, e o preço com o botão Comprar/Vender numa faixa no fim. As cartas ficaram maiores (valem para a janela de mercadorias e para a mochila na hora de vender).
- **Textura de Ferro maior.** Em vez de uma grade pequena e repetida, agora são placas grandes e irregulares com rebites (azulejo de 224×160 px).

## Novidades da versão 1.54.0

- **Texturas na vitrine dos comerciantes.** A janela de mercadorias pode ter uma textura combinando com o estabelecimento: Tijolos, Ferro (placas e rebites), Madeira (tábuas), Pedra, Couro, Pergaminho, Ervas ou Vidro (alquimia). A borda da janela também muda de cor para combinar.
- **Como escolher:** na Wiki, abra o local (o comércio) e use o campo **"Textura da vitrine"**, na parte de Comércio. Ao lado há uma pequena amostra. O padrão é "Nenhuma", então os comércios que você já tem continuam iguais.
- **Leve:** cada textura é um azulejo pequeno repetido (sem imagens pesadas), bem suave, e só aparece no fundo da janela de mercadorias. As cartas dos itens continuam lisas para a leitura não piorar.

## Novidades da versão 1.53.0

- **Botão Inventário com fundo próprio** (tom bronze escuro), diferente do fundo da ficha. O termômetro de peso continua enchendo por cima.
- **Comércio com o comerciante atravessando a tela.** Ao abrir uma loja (ex.: Cabeça de Martelo), o comerciante fica à **esquerda** e as opções (Comprar, Vender, missão, Sair…) ficam no meio. Ao clicar em **Comprar**, ele **vira e vai para o lado direito**, e as mercadorias entram na esquerda. Clicar em Comprar de novo (ou Esc) traz o comerciante de volta. **Vender** continua como antes: o comerciante sai e a mochila entra.
- **Arte virada para o lado errado?** Ao lado do nome do comerciante há um botão ⇋. Clique para inverter o lado para o qual a arte olha; fica salvo naquele personagem da Wiki. Por padrão o programa supõe que a arte olha para a direita.

## Novidades da versão 1.52.0

- **Botão Inventário vira um termômetro.** Ele enche da esquerda para a direita conforme o peso carregado em relação à capacidade: verde até 70%, amarelo depois disso e vermelho quando passa do limite. O botão mostra "carga/capacidade" e, ao passar o mouse, explica de onde vem a capacidade (base da raça + bônus) e quanto ainda cabe.
- **Iniciativa ao lado do Ouro**, no quadro do personagem (com o botão Bônus e os efeitos ativos, quando houver).
- **A janela Atributos foi removida.** Na edição da ficha, o "Extra fixo" da capacidade de peso passou para o quadro do personagem (aparece só em "Editar ficha").
- **Novo arranjo da ficha:** à esquerda ficam Combate, Cibernética e Habilidades de combate; no meio, só a imagem grande; à direita, o personagem (nome, raça, profissão, Ouro e Iniciativa), o Estado e os Implantes.

## Novidades da versão 1.51.0

- **Pegadas de bota no mapa.** O rastro do grupo deixou de ser uma linha pontilhada: agora são pegadas de bota (sola da frente e salto), alternando pé esquerdo e direito e viradas para o lado em que o grupo andou.
- Continuam apagando com o tempo do jogo (inteiras por 2h, somem por volta de 6h) e respeitando as cores de cada estilo de mapa (Nanquim e Neon incluídos).
- Leve de propósito: cada trecho do caminho é um único desenho simples, sem partículas e sem animação.
- A opção "Retrato do grupo e trilha do caminho" (🎨 Mapa) continua ligando e desligando o rastro.

## Novidades da versão 1.50.0

- **Sangromancia agora fica dentro de Magias.** Suas listas viraram categorias de Magias marcadas como "Mecânica de raça" (só as raças marcadas escolhem na criação; não aparecem nas listas gerais de magias). Fichas e raças que usavam Sangromancia foram ajustadas sozinhas.
- **Pactos na Wiki.** A seção "Pactos" que você criou virou uma seção de demônios: cada demônio é um card (PNG transparente, nome do pacto, descrição, cor do brilho e efeitos — chamas, fumaça, gelo, raios, sangue…). Dentro do demônio ficam as magias do pacto, também em cards. Para criar outra seção assim, use "+ Nova seção" com o nome "Pactos".
- **Grimório (tela cheia).** Botão "📖 Grimório" em cada magia do pacto (ou no demônio): card grande da magia à esquerda, todas as informações à direita e o PNG do demônio no meio com os efeitos. Setas ← → trocam de magia, Esc fecha.
- **Raça Diabolic escolhe um pacto.** Na criação: 1) escolhe o demônio, 2) escolhe 1 magia desse pacto. A ficha ganha o bloco "Pacto: …". Opção "Escolhe um Pacto de demônio na criação" no cadastro da raça (já ligada para raças chamadas Diabolic).
- PNGs transparentes não ficam mais com fundo preto quando reduzidos na tela.

## Novidades da versão 1.49.0

- **Tela cheia da cidade** (e de qualquer local Externo: praça, bairro…): a arte do local vira o cenário, com um zoom lento e suave, título grande, caminho clicável e etiquetas (tipo, hora do dia, bairro). O efeito do hexágono aparece quando está marcado como "sempre".
- **Lugares como cartas altas** com a imagem preenchendo a carta: brilho e elevação ao passar o mouse, selo ❗/📖 de missão que pulsa, lugares **fechados escurecidos** e, à noite, os abertos ganham uma luz quente. A roda do mouse rola a fila na horizontal. As abas Comércio / Interno / Locais continuam.
- **Quem está aqui** em retratos grandes; clicar abre a conversa.
- **Painel lateral**: descrição do local, **missões disponíveis** (clicar leva ao lugar) e as ações do grupo (Acampar aqui, Abrir/Criar mapa deste local).
- Voltar (ou Esc) volta ao local anterior; abrir uma loja aberta leva para a tela cheia do comércio.

## Novidades da versão 1.48.0

- **Janela de venda (cesta)**: no modo Vender, ao clicar em "Vender" numa carta, o item vai para uma janela que **entra pela esquerda**, logo abaixo do botão Voltar. Ela lista o que você separou e mostra **quanto você recebe no total** e quanto o comerciante fica com.
- Botões **Confirmar venda** (vende tudo de uma vez, com um aviso só) e **Cancelar** (devolve tudo para a mochila). Dá para tirar um item da cesta pelo ✕.
- Quando a cesta aparece, a janela da mochila **estreita** (continua bem maior que a da venda). Os itens só saem da mochila ao confirmar.
- O limite de ouro do comerciante vale para o total da cesta: se ele não tiver ouro para tudo, os itens restantes ficam bloqueados.
- Voltar (ou Esc) devolve os itens da cesta à mochila sem vender nada.

## Novidades da versão 1.47.1

- **Corrigido: não dava para vender armas.** As lojas compram por "tipo", mas as armas só tinham a tag de combate (Ataque, Defesa…). Agora tudo que está no bloco de armas conta como **Arma** automaticamente.
- **Novo campo "Tipo do item"** nas entradas de Armas e Itens da Wiki (Arma, Armadura, Escudo, Poção, Comida, Ferramenta, Material, Bomba, Tesouro, Documento, Outro, ou o que você quiser digitar). Em branco, as armas valem como Arma.
- Na Wiki, o campo **Compra** das lojas agora tem botões para marcar os tipos que o comerciante aceita. "Armas" e "Arma" valem igual.
- Na tela do comércio, as cartas mostram o tipo, e quando a loja não compra um item aparece o motivo e o que ela compra.

## Novidades da versão 1.47.0

- **Tela cheia do comércio**: ao clicar numa loja aberta no Mapa (ex.: Cabeça de Martelo), abre uma tela cheia com as **mercadorias à esquerda**, o **dono em PNG grande à direita** (com um balão de fala e uma respiração suave) e as **opções no meio** (Comprar, Vender, missão, "Me fale mais sobre esse lugar", serviços, entrar em locais internos, falar com quem está lá, Voltar e Sair). O fundo é a imagem do local, desfocada.
- **Comprar**: as cartas ganham o botão Comprar e a barra de busca/ordem/tipo. Ao comprar, o dono diz "Negócio fechado!".
- **Vender**: o dono sai da tela, o menu sobe e fica só o **Voltar**, as mercadorias saem para a esquerda e a **sua mochila** entra no lugar. Voltar (ou Esc) traz tudo de volta.
- "Me fale mais sobre esse lugar" agora aparece no balão do dono, sem fechar a tela. Lojas fechadas ou de inimigos continuam com a janela antiga.

## Novidades da versão 1.46.0

- **Mapa vivo** (no estilo Ilustrado): as suas artes PNG ganham movimento. Árvores, pinheiros e arbustos balançam com o vento; na chuva o balanço aumenta e na **tempestade** fica bem agitado. Construções e vilas soltam **fumaça**; rios e lagos têm ondinhas que brilham.
- **Nuvens e vento**: sombras de nuvens deslizam sobre o mapa (mais escuras com chuva/tempestade) e aparecem rajadas de vento quando o clima é de chuva.
- **Leve de propósito**: só o que está na tela se mexe (as artes visíveis são desenhadas numa camada separada, na placa de vídeo). Fica parado enquanto você arrasta ou dá zoom, no Modo editor e quando o mapa está muito afastado.
- Para desligar: 🎨 Mapa/Ambiente → "Mapa vivo" e "Nuvens e rajadas de vento".

## Novidades da versão 1.45.0

- **Zoom do mapa fluido**: girar a roda do mouse agora escala a imagem pela placa de vídeo, em torno do ponto onde o mouse está, e o mapa só é recalculado quando a roda para (cerca de 0,14 s depois). O ponto sob o mouse não "pula" no fim do zoom.
- Os botões − e + e o "Ir ao grupo" continuam funcionando; começar a arrastar durante um zoom conclui o zoom primeiro.
- O zoom agora usa a matriz real do SVG para achar o ponto sob o mouse (mais preciso quando a proporção do quadro é diferente da do mapa).


## Novidades da versão 1.44.0

- **Mapa bem mais fluido ao arrastar**: o desenho agora é montado uma vez e deslizado pela placa de vídeo; o mapa só é recalculado ao soltar o mouse. Nos testes o tempo por quadro caiu de ~50 ms para ~17 ms (limite da tela). Também não há mais efeito de passar o mouse sobre os hexágonos durante o arrasto.
- **Sem partículas douradas (brasas) na tela do Mapa.** Nas outras telas elas continuam, e dá para desligar em ⚙️ Ajustes.
- **Salvamento mais leve**: a campanha vai para o disco em texto compacto e sem travar a janela (antes era escrita de forma sincronizada e com recuo de espaços). Ao fechar o programa, a última gravação sempre prevalece.
- Menos trabalho por movimento do mouse no mapa (medida da largura em cache, zoom atualizado só uma vez por quadro).
- Desfoque atrás das janelas removido (custava caro e quase não aparecia).
- Varredura geral: sem temporizadores nem animações desnecessárias em repouso (só as brasas, quando ligadas); Wiki com 150 entradas com imagem abre em ~150 ms e rola a 60 quadros.


## Novidades da versão 1.43.0

- **Novo estilo visual "Sombrio ornamentado"**, agora o padrão: fundo bem escuro, linhas e bordas visíveis (campos, botões, abas, cartas e barras), molduras duplas com cantos ornamentados, títulos com divisória e losango, barras de rolagem em bronze.
- Em 🎨 Tema há agora o menu **Estilo visual** com três opções: Sombrio ornamentado, BG3 (pergaminho e ouro) e Clássico. Dá para voltar ao anterior a qualquer momento.
- As cores do 🎨 Tema (destaque e tom dos quadros) continuam funcionando em cima do novo estilo.


## Novidades da versão 1.42.0

- **Todos os editores da Wiki agora abrem em tela cheia**: armas, itens, habilidades, magias, implantes, traços, profissões, locais, criaturas, personagens, missões e eventos.
- Os formulários com abas (Geral, Campos, Efeitos, Custos, Verso, Bônus) ficam com a imagem e a prévia fixas à esquerda e a aba ocupando a altura da tela, sem precisar rolar a janela inteira.
- O **Verso** das armas foi reorganizado em duas colunas (imagem à esquerda, campos à direita) e cabe sem rolar.
- Personagens, missões e eventos também abrem em tela cheia, com o formulário centralizado.


## Novidades da versão 1.41.0 — Editor de Raças em tela cheia
- Ao clicar em **Editar** numa raça (ou em **+ Nova raça**), abre uma tela cheia com abas à esquerda: 🧬 Identidade · 📊 Atributos base · 💥 Recursos e Crítico · 🌡️ Estados · 🧩 Criação · ➕ Bônus e acesso.
- No topo, um resumo ao vivo da raça (Vida, Capacidade, Armadura, Iniciativa, Estados, Recursos e Bônus).
- **Estados refeitos:** lista à esquerda (⭐ Essenciais e 🙂 Bem-estar) e, à direita, o detalhe do Estado escolhido em painéis: Identidade, Ritmo, De onde vem a satisfação (mantimento ou fonte própria) e Regras.
- **Concluir** guarda; **Cancelar** (ou Esc) volta ao que estava antes de abrir o editor, pedindo confirmação se houve mudanças.

## Novidades da versão 1.40.0 — Estados essenciais por raça
- **Essenciais separados:** na ficha, os Estados marcados como ⭐ Essencial (por padrão Sede, Fome e Cansaço, com ícone) aparecem num quadro em destaque; os demais ficam em "Bem-estar". Fichas antigas se ajustam sozinhas.
- **Na Wiki (Raças › Estados da raça › Personalizar):** cada Estado ganhou ⭐ Essencial, Ícone e Fonte (ex.: 🩸 Sede de Sangue com fonte "Sangue"). Usar um item com esse nome ou tag sobe o Estado (campo "+ por uso"). Para a raça não precisar de algo (ex.: não dormir), remova o Estado com ✕.
- **Modelos novos:** "Sede de Sangue ┃ Saciado de Sangue" e "Bateria baixa ┃ Carregado" na lista de Adicionar Estado.
- **Aparece também** na página da raça na Wiki (Essenciais e Bem-estar) e na escolha de raça da criação do personagem (prévia da raça e do personagem).
- Ainda não faz: mantimentos do grupo (comida/água do mapa) seguem iguais para todas as raças; consequências no extremo ruim de cada Estado ficam para a próxima etapa.

## Novidades da versão 1.39.0
- **Contra-ataque com animação própria** (azul, para ser reconhecido de cara): quem se defendeu avança com um brilho ciano e a faixa "↩ CONTRA-ATAQUE" aparece; o atacante treme com um clarão azul, faíscas e o número "↩ −N".
- **Catálogo de efeitos com partículas** (`js/particulas.js`): faíscas, sangue, fogo, gelo, veneno, impacto, raio e contra-ataque, prontos para serem usados em outras habilidades no futuro.
- Respeita o "Modo leve" (menos partículas) e o ritmo Rápido da batalha (sem a animação extra).

## Novidades da versão 1.38.0
- Nova tela cheia do Mercado: ao clicar em "Negociar" num comércio do mapa, abre uma tela com as mercadorias, o ouro do comerciante e a sua mochila (para vender o que ele aceita comprar).
- Dá para ordenar por nome, valor, peso, raridade ou tipo (crescente/decrescente), buscar pelo nome e filtrar por tipo. Na mochila, itens que ele não compra aparecem apagados, e há a opção "Só o que ele compra".
- Esc ou "Voltar" volta para a janela do local.

## Novidades da versão 1.37.1
- O som de abrir páginas agora toca só depois que a tela nova aparece, para som e imagem chegarem juntos.

## Novidades da versão 1.37.0
- Textura nova: o fundo agora é liso (degradê suave), sem o "granulado" que atrapalhava a leitura.
- As cores do estilo BG3 (dourado, fundos, bordas) agora acompanham o 🎨 Tema que você escolher.
- Segunda rodada de desempenho para Wikis, Mapa e Batalha: menos sombras e filtros pesados, fundo sem "fixed".
- As pegadas no mapa agora apagam sozinhas com o tempo do jogo: ficam inteiras por 2h e somem por volta de 6h.


## Novidades da versão 1.36.0

- **Correção do atraso** ao abrir Wikis, Mapa e Batalha: a transição entre abas agora é bem mais leve (começa visível e dura menos de 0,2 s), tirei um efeito de mistura caro das texturas, as brasas ficaram mais leves (14 em vez de 22, sem sombra) e o brilho do retrato na batalha deixou de piscar. Também o som de "virar de aba" toca depois de a tela abrir.
- **Modo leve** (⚙️ Ajustes → Efeitos do Estilo BG3): desliga brasas, transição, vinheta, texturas e a tela de abertura, para computadores mais lentos.
- **Wiki em capas de livro** (Estilo BG3): cada seção é uma capa com moldura dourada dupla, ícone num medalhão redondo, selo dourado com a contagem e elevação ao passar o mouse; o título ganha um losango ornamental.
- **Acabamento**: barras de rolagem douradas, seleção de texto dourada, campos com foco dourado, avisos (toasts) em pergaminho e **tela de abertura** com o nome da campanha ao abrir o programa e ao trocar de campanha ou de modo (clique para pular; dá para desligar nos Ajustes).

## Novidades da versão 1.35.0

- **Batalha no Estilo BG3** (entrega 2 de 3): faixa **"Rodada N"** que surge no centro da tela a cada rodada; retrato de quem está em foco com brilho dourado pulsante e os outros levemente escurecidos; **números de dano grandes**, em dourado (vida), prateado (armadura) e com contorno escuro.
- **Inventário (aba Ficha → Inventário)**: cartas com borda dourada, brilho de raridade, elevação e brilho ao passar o mouse; barra de carga dourada (fica vermelha quando passa do limite).

## Novidades da versão 1.34.0

- **Mapa no Estilo BG3** (entrega 1 de 3 do polimento visual): moldura dourada dupla com cantos ornamentados em volta do mapa, rosa dos ventos em ouro, **grupo com anel dourado brilhante** no hexágono, marcadores com contorno dourado e os painéis ao lado (Grupo e Locais) com a mesma textura e moldura dos quadros. A arte dos hexágonos não muda. Desligando o Estilo BG3 em 🎨 Tema, o mapa volta ao visual anterior.

## Novidades da versão 1.33.0

- **Rolagens dramáticas** (Estilo BG3): ao rolar na janela 🎲 Dados, a tela escurece, os dados 3D caem e o resultado surge enorme em letras douradas. **1d20 com 20** mostra "Sucesso crítico!" (brilho e fanfarra) e **com 1** mostra "Falha crítica…" (vermelho, a tela treme e som grave). Clique ou aperte qualquer tecla para fechar; some sozinho em poucos segundos. Liga/desliga em ⚙️ Ajustes → "Efeitos do Estilo BG3".
- Só as rolagens da janela Dados são dramáticas; os dados de batalha, mapa e eventos continuam como antes, para não atrapalhar o ritmo.

## Novidades da versão 1.32.0

- **Barra de ações estilo hotbar** (Estilo BG3): as Habilidades de Combate na Batalha ganham um selo numerado 1–4 e as casas de Acesso rápido, 5–8, com borda dourada e brilho. As teclas **1–4** usam as habilidades (só na aba Batalha) e **5–8** usam os itens do Acesso rápido. As teclas não funcionam com janelas abertas nem enquanto você digita.
- **Sons da interface** (sintetizados, sem arquivos): clique, virar de aba, moeda ao ganhar ouro, golpe, queda, vitória, derrota e a morte do grupo no Modo Campanha. Liga/desliga em ⚙️ Ajustes → "Efeitos do Estilo BG3".
- **Transição suave** ao trocar de aba e **brasas flutuantes** no fundo (também com chave em Ajustes). Respeitam a opção "reduzir movimento" do Windows.

## Novidades da versão 1.31.0

- **Estilo BG3, parte 2** (só com o Estilo BG3 ligado): textura sutil de pergaminho nos quadros e janelas, losango ornamental na linha dos títulos, barra do topo e menu lateral em tom de couro, **retrato grande** com moldura dupla e brilho, e **cartões do grupo com medalhão redondo** maior e anel dourado.

## Novidades da versão 1.30.0

- **Estilo BG3** (ligado por padrão): fundo quente com vinheta, quadros com brilho dourado, títulos em serifa espaçada, botão principal dourado e **dicas (balões) em pergaminho**. Para voltar ao visual anterior: 🎨 Tema → desmarque "Estilo BG3".
- **Raridade** nas entradas da Wiki (armas, itens, implantes…): campo "Raridade" na aba Geral — Comum, Incomum (verde), Rara (azul), Épica (roxo) e Lendária (laranja, com brilho pulsante). Muda a borda, o brilho e o nome da carta na Wiki, no Inventário e na Batalha.

## Novidades da versão 1.29.1

- No Modo Campanha, o botão "+ Criatura" da aba Batalha fica escondido (as criaturas só aparecem pela aventura: mapa e eventos).

## Novidades da versão 1.29.0

- **Menu "🎮 Modo"** no topo: escolha entre **Modo VTT** (tudo como antes) e **Modo Campanha**.
- **Modo Campanha**: joga uma *cópia* ("partida") da campanha que você montou no VTT; a original não é alterada. Só salva sozinho (nada de salvar/voltar).
- No Modo Campanha ficam escondidos: modo editor do mapa, edição da Wiki, "Editar ficha", Campanhas, Backups e Pasta de dados; as caixas de Vida/Armadura/Estados e o campo de ouro não podem ser mexidos à mão. Viagem, batalha, acampamento, comércio, eventos, missões, diário e criação de personagem continuam funcionando.
- **Morte**: se o grupo todo cair, a tela fica preta ("Vocês morreram"), todos perdem ouro e equipamentos e renascem no templo (um local do Registro de Viagens com "templo" no nome; se não existir, no ponto onde o grupo estava ao criar a partida). Cada um ganha uma **Marca da Morte** (aparece na ficha). Com 3 marcas o personagem morre de vez; se todos morrerem, é o fim da jornada.


## Novidades da versão 1.28.0
- **Chuva nova no mapa** (Chuva, Tempestade e Chuva ácida): gotas em três profundidades (finas e lentas ao fundo, compridas e rápidas na frente), inclinadas pelo vento, com **respingos** no chão e uma névoa baixa de umidade. Na **tempestade** o vento é mais forte, chove mais e há **relâmpagos** que clareiam o mapa em dois clarões seguidos. Na chuva ácida as gotas são verdes. Respeita a configuração de "reduzir movimento" do sistema (menos gotas).
- **Escolha de raça**: a imagem da prévia agora **preenche todo o quadro** (cortando o excesso, sem faixas vazias).

## Novidades da versão 1.27.0
- **Cabeçalho da ficha redesenhado**: o nome ganhou destaque com um fio dourado embaixo, e **Raça**, **Profissão** e **Ouro** viraram placas (cartões pequenos) com o rótulo em cima e o valor em letra grande. A placa da raça mostra a imagem da raça quando ela tem uma. Quando já há raça ou profissão, o botão vira **⇄** (trocar) e a raça tem o ✕ para tirar. Quando está vazio mostra "Nenhuma" em cinza com o botão "Escolher". A descrição fica em itálico com uma linha dourada ao lado e cresce conforme o texto.
- **Tabela de raças com mais colunas**: além de Vida, Capacidade e Iniciativa, agora mostra **Armadura**, **Implantes** e **Traços** (quantos cards cada raça pode escolher nas seções da Wiki). As colunas também ordenam ao clicar, e a prévia à direita mostra os mesmos números.

## Novidades da versão 1.26.0
- **Nome e imagem na criação do personagem**: o painel do personagem, no canto direito da tela cheia, agora tem um quadro para escolher a **imagem** do personagem e um campo para o **nome**. Eles ficam disponíveis em todas as etapas (inclusive no Resumo) e o que você preencher vai para a ficha ao clicar em "Criar personagem".
- Se você não preencher, a ficha mantém o nome e a imagem que já tinha. A profissão continua sendo uma etapa da criação, como antes.

## Novidades da versão 1.25.0
- **Escolha de raça em tabela, em tela cheia**: ao clicar em "Escolher raça" abre uma tela grande com todas as raças lado a lado: imagem, nome, **Vida**, **Capacidade**, **Iniciativa** e descrição. Clique numa linha para ver a prévia grande à direita; duplo clique (ou Enter, ou o botão dourado) escolhe. Clique no título de uma coluna para ordenar e use a busca para filtrar. A raça atual da ficha já vem selecionada.
- **Criação do personagem em tela cheia**: as etapas (implantes, traços, resumo…) agora ocupam a janela inteira, com moldura dourada, título grande, cartões maiores e a prévia do personagem ao lado.
- Os números da tabela vêm da página de cada raça (Vida, Capacidade e Iniciativa base); raça sem número usa o padrão do programa.
- Nada mudou no que a raça entrega para a ficha.

## Novidades da versão 1.24.0
- **Três seções novas na Wiki: 🦾 Implantes, 🎭 Traços e 🩸 Sangromancia.** Cada uma funciona como as outras em cards: imagem, tag, campos (Dano etc.), efeitos, custos, verso e bônus. Traços têm só nome, descrição e bônus.
- **Migração automática**: o que você já tinha criado dentro das raças (Traços Positivos/Negativos e Implantes do Mecanoide, "Controle Rubro" e qualquer lista com nome de traço, implante ou sangue/rubro) foi movido para as seções novas, e essas listas deixam de existir dentro da raça. Fichas e etapas de criação existentes foram religadas e continuam funcionando. Listas com outros nomes continuam na raça como antes.
- **"Raças que podem usar"**: cada card tem essa opção (aba Geral). Nenhuma raça marcada = todas podem usar. As entradas migradas já vieram marcadas com a raça de origem.
- **Na criação do personagem**: a raça só oferece os cards liberados para ela. Uma categoria nova que você criar nessas seções vira uma etapa opcional automaticamente.
- **Página da raça**: mostra a vitrine **🧩 Mecânicas da raça** com o que as seções oferecem para ela, com botão "Abrir em …" para editar na seção.
- Os títulos das listas na ficha seguem o nome da categoria na seção.
- Próxima: 1.25 criação de personagem em tela grande com tabela de raças.

## Novidades da versão 1.23.0
- **Estados próprios de cada raça**: na Wiki, ao editar uma raça, aparece **🌡️ Estados da raça**. Clique em "Personalizar" para montar só os Estados daquela raça (sem Sede, com Diversão, Ganância, Briga, Culinária etc.). Cada Estado tem ponta ruim ┃ ponta boa, Cai/dia, Sobe/h, Cansa/h, mantimento (comida/água) e botões ↑ ↓ ✕. "Voltar ao padrão" devolve o conjunto original.
- **Regras (gatilhos) em cada Estado**: "+ Regra" faz o Estado subir ou descer quando algo acontece: usar uma habilidade ou item pelo nome (ex.: Alaúde → Diversão +2), uma atividade de acampamento (ex.: Cozinhar), vencer ou perder uma batalha. Aparece um aviso no canto e as caixinhas piscam.
- **A ficha acompanha a raça**: ao escolher a raça, a ficha ganha os Estados dela (os que já existiam mantêm o valor). O botão de atualizar ficha também traz mudanças feitas na Wiki. Nessas fichas o ⚙ Editar some e aparece "definidos pela raça". Ao tirar a raça, volta o conjunto padrão.
- Raças sem Estados personalizados continuam como antes.
- Próximas: 1.24 Implantes, Traços e Sangromancia na Wiki; 1.25 criação em tela grande.

## Novidades da versão 1.22.0
- **Quadro "Combate"**: o quadro que se chamava "Vida" (Vida, Armadura, Crítico) agora se chama **Combate**. "Vida" ficou só como rótulo das caixas de vida (o balão "Bônus na Vida" está nele).
- **Bateria**: na janela Cibernética do Mecanoide, as caixas agora têm o rótulo **Bateria**.
- **Estados em fileira de caixas**: cada Estado mostra uma fileira de 10 caixas com a ponta ruim à esquerda (ex.: Estresse) e a ponta boa à direita (ex.: Calmo); o valor fica no meio.
- **Caixinhas piscam**: quando um Estado muda (acampar, descansar, andar, comer, eventos ou clique), as caixas que mudaram piscam em **verde** (ganhou) ou **vermelho** (perdeu). No painel Grupo do Mapa a barra do Estado pisca inteira.
- Próximas versões combinadas: 1.23 Estados por raça na Wiki (com regras "quando… → +/−"), 1.24 Implantes/Traços/Sangromancia na Wiki, 1.25 criação de personagem em tela grande com tabela de raças.

## Novidades da versão 1.21.1
- **Evento que começa um combate limpa a batalha antiga**: quando um evento coloca uma criatura na batalha, qualquer batalha que tinha ficado pela metade (criaturas, histórico, rodada) é encerrada antes, e o evento avisa "A batalha que estava em andamento foi encerrada". Se o mesmo evento tem várias criaturas, elas entram juntas.
- **O grupo não anda durante uma batalha**: com criaturas vivas na aba Batalha (ou combate já começado), mover o grupo no Mapa (inclusive seguir rota) e andar entre salas da Masmorra mostra o aviso "Há uma batalha em andamento" e não faz nada. Para liberar: termine a batalha ou use **Encerrar batalha**.
- **Fuga por caixas de Vida restantes**: na ficha da criatura (Wikis › Perigos), em Fuga, o campo agora é "Só foge quando restarem até esta quantidade de caixas de Vida" (ex.: 2 = foge com 2 caixas ou menos). Criaturas antigas que usavam porcentagem foram convertidas sozinhas (ex.: 25% de 8 caixas = 2 caixas).

## Novidades da versão 1.21.0 (Estações no mapa)
- **Moldura colorida da estação**: uma margem do mapa na cor da estação (rosa e verde na primavera, dourado no verão, laranja no outono, azul gelo no inverno), com um brilho suave para dentro e um **selo** no canto (ícone + nome da estação).
- **Cores do terreno mudam com a estação** (estilo Ilustrado): grama, floresta, colinas, pântano e água mudam de cor, e no inverno tudo fica gelado. As suas artes PNG **não** são alteradas (neste estilo o filtro de cor antigo da estação sai de cena).
- **Flores, folhas e neve caindo viraram um interruptor, desligado por padrão**. Quem quiser de volta liga em **🌿 Ambiente > Flores, folhas e neve caindo**. A neve do clima "Neve" continua aparecendo normalmente.
- Os três ajustes ficam em **🌿 Ambiente** e podem ser ligados/desligados separadamente. Os outros estilos de mapa continuam com o filtro de cor de antes.

## Novidades da versão 1.20.3
- **Banner (fita) com o nome do local** no estilo Ilustrado: o nome de cada vila/local aparece numa fita de pergaminho com pontas, com sombra. Funciona com os modos de nomes de sempre (todos / só ao passar o mouse / ocultos) e cresce um pouco ao passar o mouse. Nos outros estilos o nome continua como antes.

## Novidades da versão 1.20.2
- **Mover o mapa enquanto usa o editor**: segure a tecla **Espaço** e arraste (ou arraste com o **botão do meio** do mouse). A roda do mouse continua dando zoom.
- **Números nos deslizadores**: todos os deslizadores da arte (tamanho, borracha, densidade, tamanho geral, tamanho de cada arte, tamanho e altura da vila) mostram o valor em número, que também dá para **digitar**. O botão **↺** volta ao valor padrão.
- **Desfazer e refazer** na aba 🖼 Arte: **↶ Desfazer** (Ctrl+Z), **↷ Refazer** (Ctrl+Y) e **⏮ Cancelar tudo desta edição** (volta a arte do mapa para como estava quando você abriu o editor). Guarda as últimas 60 ações enquanto o editor estiver aberto.
- **Apagar ficou instantâneo** e mais claro: 🧹 Apagar tira só as artes colocadas à mão (clique ou arraste) e não mostra mais mensagem ao clicar num lugar vazio. Novo controle **Borracha** (1 a 8) para apagar uma área maior de uma vez. Para tirar as artes automáticas de um hexágono, use a nova ferramenta **🚫 Limpar hexágono** (♻ Restaurar devolve).
- A barra do editor ficou mais alta para caber tudo sem esconder as abas.

## Novidades da versão 1.20.1
- **Correção do Mapa ilustrado**: as artes só aparecem no estilo "Ilustrado", mas o programa não trocava o estilo sozinho, então quem importava o PNG sem trocar não via nada. Agora, ao importar uma arte ou usar uma ferramenta da aba 🖼 Arte, o mapa **muda sozinho para o estilo Ilustrado**. A Biblioteca também avisa (com botão) quando o estilo atual não mostra artes.

## Novidades da versão 1.20.0 (Mapa ilustrado)
- **Novo estilo de mapa "🖼 Ilustrado (seus PNGs)"**: hexágonos de cor lisa (verde, azul, cinza…) com as suas árvores, montanhas e vilas por cima, como num mapa de desenho. Escolha em **🎨 Mapa > Aparência > Estilo**. O botão **Voltar ao clássico** continua lá e não apaga nada.
- **🖼 Biblioteca de artes** (menu **🎨 Mapa > Biblioteca de artes (PNG)…**): adicione seus PNGs com fundo transparente (vários de uma vez). O programa corta as bordas vazias e reduz o tamanho sem perder a transparência. Para cada arte você escolhe o nome, a categoria (árvore, pinheiro, montanha, arbusto, rocha, vila/construção, outro), o tamanho e **em quais terrenos ela aparece sozinha**.
- **Espalhamento automático**: nos hexágonos já descobertos, as artes aparecem sozinhas conforme o terreno (muitas na floresta, poucas na planície), sempre nos mesmos lugares, com sombrinha, as de baixo na frente das de cima, e sem cobrir estradas nem o grupo. Dá para ligar/desligar, mudar a **densidade** e o **tamanho geral** por mapa. Rios e lagos ganham ondinhas.
- **Colocar à mão** (🛠 Modo editor > aba **🖼 Arte**): 🖌 Colocar (clique, ou arraste para espalhar várias), ✋ Mover, 🧹 Apagar (numa arte colocada; num lugar vazio, tira as automáticas daquele hexágono), ♻ Restaurar, e controle de tamanho e variação.
- **🏰 Vilas e cidades ilustradas**: no editor (ferramenta **Ilustrar local**) ou com o botão direito num local (**🖼 Ilustrar este local no mapa…**), escolha uma arte da biblioteca para desenhar a vila grande por cima do mapa (cerca de 2 hexágonos de largura), com tamanho e altura ajustáveis. O local continua abrindo ao clicar no hexágono.
- Mapas grandes: só as artes perto da câmera são desenhadas.

## Novidades da versão 1.19.1 (revisão geral)
- Revisão das versões 1.11 a 1.19: todas as abas, campanha antiga (sem os dados novos) abrindo normalmente, janelas estreitas, memória (sem vazamento ao trocar de aba), Diário com 1000 linhas e todos os tipos de sala da masmorra.
- **Correção nos Ofícios**: em alguns casos, fabricar podia não gastar os materiais (o programa mexia numa cópia antiga da lista). Agora gasta sempre.
- Masmorra: "1× Lich foi para a aba Batalha" (antes dizia "foram" no singular).

## Novidades da versão 1.19.0 (Qualidade de vida)
- **⚙️ Ajustes** (barra de cima): esconda as abas que você não usa (o menu lateral já tem 11), mude o **tamanho da interface** (80% a 130%) e ligue o **modo compacto**. Valem para o programa todo, em qualquer campanha. "Restaurar padrão" volta tudo.
- **✍️ Nota rápida** (botão ou **Ctrl+D**, de qualquer tela): escreva uma anotação direto no Diário; **Ctrl+Enter** salva.
- **Atalhos**: **Alt+1 … 9** troca de aba (na ordem do menu), **Alt+D** abre os dados, **?** mostra a lista de atalhos.
- O programa **lembra a última aba** aberta.
- A barra de cima passa a quebrar em duas linhas em janelas estreitas, em vez de cortar botões.
- Guia de Viagens atualizado (v13).

## Novidades da versão 1.18.0 (Narrativa e Diário)
- **Registro do Diário renovado**: busca, filtros (Favoritos, Minhas notas, Oráculo, Grupo, Exploração, Mundo, Ouro, Missões), ⭐ favoritar qualquer linha, **✍️ Nova nota** (escreva o que o personagem pensa ou sente; dá para editar e apagar) e **🎬 Novo capítulo** (um título que separa a história em partes). O registro guarda até 1000 linhas (antes 300) e mostra mais ao clicar.
- **📄 Exportar crônica**: gera um arquivo .md com a história da campanha organizada por capítulo e por dia (tudo, ou só favoritos, notas e capítulos).
- **Oráculo**: novos quadros **🧵 Fios da trama** e **👥 Personagens**. Os eventos aleatórios passam a apontar para eles ("Um NPC conhecido age → Mara, a estalajadeira"), e há botões para sortear um fio ou personagem.
- Guia de Viagens atualizado (v12).

## Novidades da versão 1.17.0 (Ofícios e Masmorras em salas)
- **Nova aba 🔨 Ofícios**: materiais do grupo (adicione à mão ou use "🌿 Coletar aqui" para colher o que foi descoberto no hexágono do mapa) e **receitas**. Vêm 5 de exemplo (poção de cura, ração, flechas, antídoto, tocha) e você cria, edita e apaga as suas. "🔨 Fabricar" gasta os ingredientes e rola um d20: falhar perde metade dos materiais, tirar 1 perde tudo, passar a dificuldade por 10 rende a mais. O resultado pode ir ao inventário (precisa de uma entrada com o mesmo nome na Wiki), aos mantimentos ou aos materiais.
- **Nova aba 🗝️ Masmorra**: gera um mapa de salas (5 a 20, 5 temas). As salas aparecem conforme o grupo explora. Tipos: criaturas (vão direto para a Batalha, se houver criaturas na Wiki), tesouro, armadilha, enigma, sala de descanso e o chefe na sala mais distante.
- **Eventos**: novo comando "Materiais de ofício (dar ou tirar)".
- Guia de Viagens atualizado (v11).

## Novidades da versão 1.16.0 (Transporte e Perseguição)
- Na aba **Grupo**, dois cartões novos:
- **🐎 Transporte**: cavalo, mula, camelo, carroça, barco e moto. Deixam a viagem no mapa mais rápida (o tempo mostrado ao clicar num hexágono já considera isso). Barco só ajuda na água; carroça só é rápida em estrada. Montarias comem 1 de comida por dia e precisam de cuidados (🍎 Cuidar / 🔧 Reparar). Carregar mantimentos demais deixa o grupo mais lento.
- **🏃 Perseguição e fuga**: uma barra de distância (0 = alcançados, 10 = escaparam). Cada rodada você escolhe Correr, Atalho arriscado ou Esconder-se, e o tempo avança 5 minutos.
- **Eventos**: novos comandos "Iniciar uma perseguição" e "Transporte: dar ou ferir".
- Correção: a pesca e a febre do pântano (1.14/1.15) agora reconhecem direito o terreno do grupo.
- Guia de Viagens atualizado (v10).

## Novidades da versão 1.15.0 (Clima, Doenças e Reputação)
- A aba "Acampar" agora se chama **Grupo** e ganhou três cartões novos.
- **🌦️ Clima e estação**: ligue "Clima muda sozinho a cada dia" e o tempo varia conforme a estação (inverno tem neve, verão tem tempestades…). Tempestade, neve e chuva ácida atrapalham o fogo de acampamento.
- **🤒 Doenças e maldições**: duram dias (diferente das condições de batalha). Febre do pântano, veneno de aranha, peste cinzenta, frio profundo, maldições… ou crie a sua. Causam dano de vida e/ou derrubam os medidores a cada dia, e somem sozinhas ou pagando "💊 Tratar". Dormir na neve ou no pântano pode adoecer o grupo.
- **🏴 Reputação**: cada facção do mapa tem um placar de −10 a +10 que define se ela é inimiga, hostil, neutra, amiga ou aliada (preços e patrulhas). Território de facção aliada dá +1 no fogo; hostil dá −1.
- **Eventos**: novos comandos "Doença / veneno / maldição" e "Reputação com uma facção".
- Guia de Viagens atualizado (v9).

## Novidades da versão 1.14.0 (Oráculo, Moral e Fogo de acampamento)
- **Nova aba 🔮 Oráculo** (entre Diário e Anotações): pergunta Sim/Não com probabilidade e Fator de Caos, teste de cena (como esperada, alterada ou interrompida), evento aleatório, geradores (nome, NPC, rumor, palavras-semente) e **suas próprias tabelas** ("1-5: texto"). Tudo fica no histórico e, se quiser, vai sozinho para o Diário.
- **Nova aba 🔥 Acampar**: **Moral do grupo** (0–10) e **laços** entre cada par de personagens; **Fogo de acampamento**: cada personagem faz uma atividade por dia (cozinhar, caçar, pescar, vigiar, consertar/afiar, conversar, descansar). Moral alta dá +1, baixa dá −1. "Encerrar a noite" pode causar brigas entre rivais.
- **Eventos**: novo comando "Moral do grupo" (muda a moral e/ou um laço) e nova condição "Moral geral do grupo…".
- Guia de Viagens atualizado (v8).

## Novidades da versão 1.13.0 (Eventos)
- **Tabelas nomeadas**: na aba Eventos, em "🎲 Tabelas nomeadas", crie uma tabela (ex.: Encontros de floresta) e use em vários eventos com o comando "Rolar tabela nomeada".
- **Comandos novos**: Curar Vida, Dar/Tirar condição (veneno, sono…), Tirar item do grupo, Revelar hexágonos ao redor, Mudar o terreno do hexágono e Clima / evento de mundo.
- **Pastas e etiquetas**: cada evento tem Pasta e Etiquetas; a lista agrupa por pasta e a busca acha por nome, pasta ou etiqueta.
- **⚠ Avisos**: procura problemas (gatilho sem alvo, item/criatura apagado da Wiki, variável nunca definida, evento que chama a si mesmo…). Eventos com problema ganham ⛔/⚠️ na lista e o aviso aparece no topo do editor.
- **📜 Histórico**: guarda os últimos 100 eventos que aconteceram, com escolhas e resultados; dá para abrir o evento ou repetir.
- **⬇ Exportar / ⬆ Importar**: salva eventos (e as tabelas e eventos que eles usam) num arquivo .json e carrega em outra campanha; itens, criaturas e missões da Wiki são religados pelo nome.
- **📖 Bestiário**: flora, fauna e recursos descobertos no mapa, com os hexágonos e terrenos; liga com a Wiki e cria a entrada em Wikis › Flora e Fauna.
- **Correção importante**: o comando "Escolha do jogador" não aplicava a opção clicada (a janela fechava antes de ler a escolha). Agora aplica.
- **Correção**: a condição "Grupo tem o item" não reconhecia itens copiados da Wiki; agora reconhece.


## Novidades da versão 1.12.1
- **Corrigido**: no editor de locais, os botões de trocar/editar/remover imagem ficavam por cima das abas. Agora ficam embaixo da imagem, na coluna da esquerda.

## Novidades da versão 1.12.0
- **Serviços nos locais (pousada, taverna…)**: no Wiki, num local do tipo Comércio, a nova aba **🛏️ Serviços** deixa cadastrar quarto, refeição, bebida e pacote completo (quarto + comida), com preço por personagem, duração, tipo de descanso e quanto de fome/sede recupera. Há modelos prontos para adicionar com um clique.
- **No jogo**: dentro do local aparece **🛏️ Serviços**. Você marca quem vai usar e quem paga. O tempo passa no relógio, só quem contratou descansa/come/bebe, o ouro é pago ao local, o Diário anota e eventos de "Acampar" podem acontecer.
- **Editor de locais reorganizado**: duas colunas (imagem e nome à esquerda, abas à direita: Geral, Mapa, Comércio, Serviços, Diálogos, Locais dentro), igual ao das armas e criaturas. A leitura do Comércio também mostra os serviços em cartões.


## Novidades da versão 1.11.0
- **Itens repetidos**: agora dá para ter mais de um mesmo item (ex.: duas Seringas Vitais) ou arma do Wiki no inventário. Magias continuam únicas.
- **Inventário completo na própria aba**: não precisa mais abrir outra janela; os cards ficaram maiores.
- **Mapa de cidade mais limpo**: Rua, Praça, Beco, Portão, Muralha, Ponte, Cais e Jardim agora mostram uma coisa só cada. Ruas e muralhas vão de lado a lado do hexágono e emendam com os vizinhos. Novo terreno **Casa**.
- **Menos memória (RAM)**: corrigido um vazamento — a cada vez que você abria o Mapa, uma cópia antiga ficava presa na memória e o uso crescia sem parar. Também corrigido um pequeno acúmulo na Wiki.


## Novidades da versão 1.10.0
- **Gatilhos novos nos eventos**: 🌡️ quando um medidor chega a 0 (ou 10), 🍖 quando faltar comida/água, ⚔ ao terminar uma batalha (vitória/derrota). Agora "Fome 0" ou "Cansaço 0" podem ter consequências escolhidas por você. `{personagem}` no texto = quem teve o medidor.
- **Comando Se… então… senão** nos eventos (usa as mesmas condições).
- **Condições com OU**: escolha "todas" (E) ou "pelo menos uma" (OU).
- **Prioridade e peso**: controlam qual evento é sorteado quando vários casam no mesmo momento.
- Novo modelo "Desmaio por fome". Guia de Viagens atualizado (v5).


## Novidades da versão 1.9.1
- Corrigido: ao clicar num hexágono, só a borda fica destacada (antes todo o desenho do terreno ficava amarelo).

## Novidades da versão 1.9.0
- **💬 Eventos com NPC**: novo gatilho "Ao interagir com um personagem". Botão "💬 Interagir" no cartão do personagem na Wiki. No texto, `{npc}` vira o nome dele; o comando Relação sem personagem muda a relação do NPC do evento; nova condição "Relação do NPC é…". Modelo "Conversa com NPC" na lista de modelos.
- **📋 Painel do hexágono**: clique num hexágono revelado (ou botão direito › Informações do hexágono) para ver terreno, perigo, marcadores e as descobertas de flora, fauna e recursos. Novo comando de evento "Registrar descoberta"; criaturas de encontros e eventos também entram como fauna; dá para anotar à mão.
- Guia de Viagens atualizado (v4).


## Novidades da versão 1.8.0
- **⚡ Nova aba Eventos** (abaixo de Batalha): editor estilo RPG Maker com gatilho, condições, recarga e lista de comandos em ordem (texto, escolhas com ramos, tabelas de dados 1d20/2d20/…, ouro, itens, saciar sede/fome, criaturas, tempo, variáveis…).
- **Recarga por hexágono**: ex.: macieira de mel que só dá fruto de novo depois de 30 dias naquele hexágono.
- **Marcadores com evento**: um evento pode "marcar o hexágono" (poço, macieira…); botão direito › ▶ Interagir. Também dá para ligar um evento a qualquer marcador pelo diálogo do marcador.
- **📚 Modelos prontos**: Macieira de Mel, Poço de água (com criatura possível), Viajante misterioso, Emboscada.
- Os eventos antigos da Wiki foram migrados para a nova aba automaticamente (a seção Eventos some da Wiki).
- Guia de Viagens atualizado (v3).


## Novidades da versão 1.7.0
- **Mapa reorganizado**: barra com menus 🧭 Viagem, 📖 Registros e 🎨 Mapa (Aparência, Ambiente, Fundo, Exportar imagem ficam no menu Mapa). Os botões de rota/régua só aparecem quando você usa.
- **⚑ Painel do grupo** na lateral: comida e água (com dias restantes), ritmo, fadiga/exaustão, vida e todos os medidores de cada personagem.
- **Prévia da viagem**: ao planejar uma rota (ou medir com a régua a partir do grupo) o painel mostra tempo, comida/água gastas, cansaço de cada um e risco de se perder.
- **Cansaço ao viajar**: cada hora andando derruba o medidor Cansado (editável em "⚙ Editar" › Cansa/h). Com cansaço ≤2 o grupo fica exausto.
- **Editor em abas**: Terrenos · Lugares · Cidade · Perigo, com a barra de ferramentas numa linha só.
- Guia de Viagens atualizado (v2).


## Novidades da versão 1.6.0
- **📘 Guia: Viagens**: nova anotação (aba Anotações) com todas as regras de viagem. Fica em `src/js/guia-viagens.js`; sempre que mudarmos uma regra de viagem, o texto é atualizado e o número da versão do guia sobe, e o jogo atualiza a anotação sozinho.
- **🌡️ Estado (medidores de condição)**: no lado esquerdo da ficha. Estresse┃Calmo, Medo┃Coragem, Solidão┃Apaixonado, Sedento┃Hidratado, Fome┃Saciado e Cansado┃Descansado (0 a 10). Clique nos quadradinhos para ajustar; "⚙ Editar" renomeia, remove e adiciona (Karma, Sanidade, Higiene, Frio…).
- **⛺ Descanso com duração escolhida**: Acampar agora pergunta por quantas horas (2 a 16h), mostra o custo em comida/água e quanto cada condição melhora. 8h ou mais = descanso longo.


Programa de desktop para jogar RPG de mesa solo. Esta versão tem a **janela principal** e a **ficha de personagem**. Inventário, Wikis e Mapa já têm o lugar no menu, mas ainda estão "em construção".

## Novidades da versão 1.5.0

- **Pintar o perigo (Modo editor 🛠):** nova linha "☠ Perigo" com uma paleta de cores: 0 Seguro (verde), 1 Baixo, 2 Normal (amarelo), 3 Alto (laranja), 4 Muito alto (vermelho), 5 Mortal (roxo). Escolha a cor e clique ou arraste sobre o mapa. "🧽 Automático" apaga a marca. O mapa mostra o perigo como um mapa de calor (cor forte = marcado por você; cor fraca = automático); dá para ligar/desligar em "ver perigo no mapa".
- **Pincel:** 1, 7, 19 ou 37 hexágonos por vez — vale para perigo, terrenos, revelar e esconder.
- **Animação ao andar:** o marcador do grupo desliza (com um pulinho) do hexágono de saída até o de chegada. Eventos e janelas só aparecem depois que ele chega. Respeita a opção "reduzir movimento" do sistema.
- **Histórico de viagem (antigo "Diário da viagem"):** agora com totais (dias, hexágonos andados, tempo andando, comida e água gastas, descansos, encontros, achados), alerta se faltaram mantimentos, filtros (viagem, gastos, achados, encontros, descanso) e um cartão por dia com a rota (Floresta → Rio…), números do dia e a linha do tempo com horário. O botão "Copiar tudo" leva o texto com os horários. Viagens antigas continuam aparecendo, só sem os números.

## Novidades da versão 1.4.0

- **16 terrenos novos no mapa**, com arte no mesmo estilo dos atuais, que preenche o hexágono:
  - **Paisagens:** Lago, Colina, Praia, Neve, Vulcão.
  - **Lugares:** Vila, Cidade, Castelo, Fazenda, Templo, Cemitério, Construção abandonada, Caverna, Mina, Acampamento, Torre.
  - Aparecem no botão direito do hexágono (grupo "🏘 Lugares") e no Modo editor. Campanhas antigas ganham os terrenos novos sozinhas.
  - Há também a ilustração de local "Construção abandonada" (campo "Ilustração no mapa" do local; nomes com "assombrada" ou "casarão" a usam sozinhos).
- **Modo editor bem mais leve:** a arte completa só é desenhada nos hexágonos que aparecem na tela (antes eram ~36 mil elementos; agora ~4,5 mil).
- **Ficha:** a Origem agora ocupa a largura toda, embaixo das três colunas (antes ficava espremida).
- **Ajustar imagem do personagem:** botão "🖼️ Ajustar imagem" sobre a foto grande da ficha (aparece ao passar o mouse). Abre o mesmo editor de zoom, mover, girar, espelhar e efeitos que também está em ⋯ › "Editar imagem e efeitos".

## Novidades da versão 1.3.0

- **Nova ficha em três colunas (aba Ficha):**
  - **Esquerda:** Vida, Armadura, Crítico e as janelas da raça (Sangromancia, Cibernética…).
  - **Meio:** a imagem do personagem grande (preenchendo a moldura; clique para trocar) e, logo abaixo, as Habilidades de Combate.
  - **Direita:** nome, raça, profissão, ouro, descrição, Atributos e o resto (traços, origem, implantes).
- Em janelas estreitas a imagem vai para o topo e as colunas se empilham. A aba **Inventário** continua com o cabeçalho de antes.

## Novidades da versão 1.2.0

- **Mecanoide: janela "Cibernética".** As caixas de Bateria saíram de dentro do quadro da Vida e agora ficam numa janela própria chamada Cibernética, logo ao lado da Vida na aba Ficha (como a Sangromancia na ficha da Kaik). O botão Bônus de Baterias continua nela. A janela de combate (Batalha) não mudou.

## Novidades da versão 1.1.1

- **Modo editor mais leve:** pintar hexágonos agora troca só o hexágono tocado (nomes e agrupamentos são refeitos ao soltar o mouse), os esmaecidos não usam mais filtro pesado e as ilustrações detalhadas ficam ocultas enquanto o mapa está afastado.

## Novidades da versão 1.1.0

- **Wiki › Armas e Itens:** nova caixa "⇅ Ordenar … por…". Armas: alfabética (A→Z / Z→A), por dano (maior ou menor primeiro) e por tipo. Itens: alfabética e por tipo. Para a ordem **manual**, use as setas ◀ ▶ em cada cartão; a ordem fica salva.
- **Mapa:** ao abrir, a câmera agora fica mais perto, centrada no grupo (o botão "⚑ Ir ao grupo" continua funcionando e você ainda pode afastar com a roda do mouse).
- **Modo editor do mapa (🛠):** botão na barra do Mapa. Mostra o mapa inteiro, sem névoa (hexágonos ainda escondidos aparecem esmaecidos). Ferramentas: 🖐 Navegar, 👁 Revelar, 🌫 Esconder e todos os terrenos (inclusive os de cidade). Clique ou arraste sobre os hexágonos para pintar. "Sair do modo editor" volta a câmera de onde estava.
- **Marcador do grupo:** agora em forma de hexágono, maior; a imagem do personagem preenche o hexágono e, de tempos em tempos, fica translúcida mostrando o terreno por baixo. Ao passar o mouse, ele fica opaco e cresce para cobrir o hexágono todo. Sem imagem, aparece a bandeira ⚑.

## Novidades da versão 1.0.0

- **Terrenos preenchem o hexágono inteiro:** planície, floresta, montanha, rio, deserto, pântano, ruínas, radioativa e esgoto foram redesenhados com cena completa (várias árvores, picos com neve, dunas, juncos…). Cada hexágono tem uma variação própria.
- **Terrenos de cidade também ganharam cena:** rua, praça, beco, portão, muralha, ponte, cais e jardim.
- **Ilustrações para locais:** vila, cidade, castelo, caverna, ruínas, porto, templo, torre, mina, acampamento, cemitério e fazenda. Aparecem sozinhas pelo nome do local (ex.: "Caverna do Eco" vira caverna), ou escolha em **Wikis › editar o local › Ilustração no mapa** (automática, nenhuma ou um tipo da lista).
- Se o local tiver **imagem própria**, ela continua preenchendo o hexágono e a ilustração é ignorada.
- Arquivo novo: `src/js/mapa-cenas.js` (todos os desenhos).

## Novidades da versão 0.99.0

- **Mapa mais limpo:** os nomes dos locais agora aparecem só ao passar o mouse (padrão novo; o botão **Nomes** ainda alterna para "todos" ou "ocultos").
- **Lista de locais ao lado direito do mapa:** todos os locais da região em ordem alfabética, com busca quando há muitos. Passar o mouse num item destaca o hexágono e mostra o nome no mapa; clicar abre o local.
- **Inventário reorganizado na horizontal:** janela bem mais larga, Acesso rápido em uma faixa no topo, Armas e Magias à esquerda e Equipamento e itens à direita, para quase não precisar rolar.

## Novidades da versão 0.98.0

**Novas habilidades de criaturas** (tudo explicado no novo "📘 Guia: Habilidades de Criaturas", nas Anotações):
- **Passivas** (Wikis › Perigos › editar › aba Comportamento › Habilidades): 💚 Regeneração, 😡 Enfurecer (Vida baixa: +dano e +Iniciativa) e ☠️ Última cartada (ao cair: dano, condição ou reforços).
- **Novos tipos/opções de ação:** 📣 Invocar aliado (chama outra criatura da Wiki) e ⏳ Preparar golpe (gasta uma rodada e depois solta o golpe com dano extra).
- **Efeitos novos:** ☣️ Veneno cumulativo, ✊ Agarrado (impede trocar de personagem), 🎯 Marcado (+dano sofrido) e 🔋 Drenar recurso.
- Veneno, Sangramento, Atordoamento, Corroer armadura, Fuga etc. já existiam e estão listados no guia.

## Novidades da versão 0.97.0

- **Ordenar os ataques da criatura:** na janela de edição, aba **Ações**, cada ação tem setas **▲ ▼** ao lado. A ação movida continua selecionada.
- **Ordenar as criaturas na Wiki:** cada cartão de criatura ganhou **◀ ▶** (mover para antes/depois), e acima da lista há o menu **"⇅ Ordenar criaturas por…"** (nome A→Z ou Z→A, vida, iniciativa, armadura). A ordem escolhida fica salva.

## Novidades da versão 0.96.0

- **Crítico agora soma 1d20:** com a barra cheia, o próximo ataque com dano causa **dano normal + 1d20** (ex.: 1d4 + 1d20). Antes dobrava. O histórico mostra "💥 CRÍTICO! … +N de dano (1d20)". Os textos de ajuda foram atualizados.
- **"Mostrar no quadro de combate" nas criaturas:** a carta da ação da criatura agora também brilha e mostra o efeito enquanto ele durar (antes só funcionava para os personagens).
- **Janela de edição para armas, itens e demais entradas da Wiki** (implantes, traços, controle sanguíneo etc.): ao editar, abre uma janela grande com **Concluir/Cancelar sempre visíveis**, com as mesmas abas de antes (Geral, Campos, Efeitos, Custos…). Esc cancela.

## Novidades da versão 0.95.1

- **Trocar de personagem na batalha:** a troca agora conta como uma rodada própria ("— Rodada N —", a criatura aproveita, "Fim da Rodada N"). Antes o número da rodada não avançava e o "Fim da Rodada" se repetia a cada troca.

## Novidades da versão 0.95.0

- **Janela de efeitos:** as listas de opções (ex.: "Quando acontece") não ficam mais com fundo branco e letra ilegível.
- **❓ no Crítico** (personagem e criatura): explica o que enche a barra (vem da raça ou da criatura), o que acontece quando enche, e que cair não dá ponto.
- **Defesa:** o histórico não escreve mais "(reduz 0)" quando a defesa não tem o campo "Reduz". Só aparece "(reduz N)" se o campo existir.
- **Crítico ao cair:** quem é derrotado pelo golpe não ganha ponto de Crítico por ter recebido dano.
- **Abatidos:** os personagens caídos também aparecem em ☠️ Abatidos.
- **Empate de Iniciativa:** decidido no **cara ou coroa** (cara = personagem, coroa = criatura), com uma linha 🪙 no histórico e no aviso acima dele.
- **Custo da habilidade:** a linha "paga o custo…" agora aparece quando o personagem vai agir, e não antes de quem age primeiro.

## Novidades da versão 0.94.1

- **Efeitos — "Em quem":** Contra-ataque, Esquiva, Escudo regenerante, Resistir até o fim, Imunidade e Segunda chance agora já vêm com **Em quem usa** (antes vinham "No alvo").
- Uma dica embaixo do campo explica o que cada opção significa e avisa quando um efeito de proteção está marcado como "No alvo".

## Novidades da versão 0.94.0

**Nova janela de edição da criatura** (Wiki › Perigos › ✎ Editar, ou "+ Nova entrada")
- Abre uma janela grande só da criatura, com **Concluir** e **Cancelar** sempre visíveis no rodapé.
- **Abas:** Geral (imagem, vida, armadura, iniciativa, descrição), Ações, Recompensas, Comportamento (autodestruição, fuga, crítico) e Mapa (terrenos dos encontros).
- Na aba **Ações:** lista das ações à esquerda e a ação escolhida à direita, com mais espaço.
- **Prévia da carta** ao lado, atualizando enquanto você edita.
- **Cancelar** (ou Esc) volta tudo ao que estava antes, pedindo confirmação se houve mudanças. Uma criatura nova cancelada é descartada.

## Novidades da versão 0.93.0

- **Ataques de criatura:** os campos que você cria agora têm botões **▲ ▼** para mudar a ordem.
- **Ataque × Efeito:** uma dica aparece em cada ação explicando a diferença. Se o golpe causa dano **e** aplica um efeito, deixe como **Ataque** e coloque o efeito na aba **Efeitos**. "Efeito" é só para ações sem dano.
- **Esquiva e Confusão:** não pedem mais um segundo "Chance %". Vale só a porcentagem do próprio efeito. Efeitos antigos que tinham as duas porcentagens foram convertidos (o produto das duas).

## Novidades da versão 0.92.0

**Mapa — nomes dos locais**
- Os nomes agora ficam numa camada **por cima** de todos os hexágonos: um hexágono vizinho não esconde mais o nome.
- Ao passar o mouse num hexágono, o nome dele sobe para a frente e fica maior.
- Novo botão **🏷 Nomes** no topo do mapa: *todos* → *só ao passar o mouse* → *ocultos*. (O grupo e os objetivos de missão continuam com nome no modo "só ao passar o mouse". A opção "Rótulos só com zoom" da Aparência continua valendo.)

**Mapa — terrenos de cidade**
- Novos terrenos: **Rua, Praça, Beco, Portão, Muralha, Ponte, Cais e Jardim**, num grupo "🏙 Cidade" no menu do botão direito. Valem em qualquer campanha (inclusive as antigas) e podem ter nome/horas editados na Configuração.

**Itens — fogo em área (Molotov)**
- Novo efeito de item **🔥 Aplicar condição nos inimigos** (Queimadura, Veneno ou Sangramento), com valor por rodada, rodadas e alvo (inimigo em campo ou todos). Combine com **💣 Dano em inimigos › Em todos** para fazer um Molotov: dano na hora + todos os inimigos queimando.
- Na batalha, cada inimigo que pega fogo aparece no histórico, e o dano da queimadura vem um por vez no fim da rodada.

## Novidades da versão 0.91.1

- Batalha: no fim de cada rodada aparece no histórico o aviso **🔔 Fim da Rodada N** (depois dos danos de sangramento/veneno/queimadura).

## Novidades da versão 0.91.0

**Batalha com mais calma e mais fácil de acompanhar**
- O histórico agora aparece **linha por linha**: o golpe e o dano, depois (se houver) roubo de vida / queda, e por último o efeito (sangramento, veneno, queimadura…) como uma etapa separada.
- Os danos de sangramento/veneno/queimadura no fim da rodada também aparecem um de cada vez.
- Itens que atingem vários inimigos (Dinamite) mostram **um alvo por vez**, e no final uma linha de resumo ("Dinamite: 3 inimigos atingidos, 6 de dano total").
- Novo seletor **Ritmo** (Calma — padrão, Normal, Rápida) acima do histórico. A escolha fica salva.
- Botão **⏭ Pular** (ou clique no histórico) mostra tudo o que falta na hora.
- Histórico com ícone e cor por tipo de linha e destaque na linha nova. Dados, danos, chances e regras continuam iguais: mudou só a forma de mostrar.

## Novidades da versão 0.90.1 — voltar fácil e papel mais escuro

- **Voltar ficou óbvio** dentro de um mapa de local: botão **⬆ Voltar a …** flutuando no canto do mapa, o caminho no topo (**Mundo › Local › …**) agora é clicável e pula direto para o nível clicado, e o botão direito em qualquer hexágono tem **⬆ Voltar ao mapa de fora**.
- O ícone azul 🔽 foi trocado: o hexágono que tem um mapa dentro mostra um **selo dourado** com seta, e os textos usam 🗺️.
- **Papel mais escuro** nos mapas de local (estilo Pergaminho): a área sem hexágonos fica num tom mais fechado, ainda com textura de papel.

## Novidades da versão 0.90.0 — mapa do local em construção livre

- **Mapa do local começa com 1 hexágono.** Ao criar (botão direito › *Criar mapa deste local*) o jogo pergunta se o local tem **névoa** (masmorras, terras devastadas, locais perigosos).
- **Construção livre**: ao redor dos hexágonos aparecem espaços tracejados com "+". Clique (ou botão direito › *Adicionar hexágono aqui*) para acrescentar. Só dá para acrescentar **vizinhos** de hexágonos que já existem. Botão direito num hexágono › *Remover este hexágono* (o mapa não pode ficar em pedaços e o grupo não pode estar nele).
- O grupo só anda pelos hexágonos que existem (rotas, exploração e "perdido" também).
- Botão **🌫️ Névoa: ligada/desligada** na barra do mapa do local. Ligada: só o que o grupo pisou (e os vizinhos) fica à vista. Desligada: tudo o que existe aparece.
- Mapas de local **antigos** continuam como estavam (grade grande). O botão **✂️ Converter p/ construção livre** transforma um deles: ficam os hexágonos já descobertos e os que têm local, com névoa ligada.

## Novidades da versão 0.89.1 — barra de rolagem fantasma

- Corrigido: as janelas (como a do local) mostravam uma barra de rolagem à toa, que aparecia e sumia conforme o mouse passava, fazendo a janela "pular". A moldura dourada vazava 3 px para fora e criava uma rolagem minúscula; agora ela fica dentro da janela (os cantos ficam 3 px mais para dentro).

## Novidades da versão 0.89.0 — janela do local e mapa do local

- **"Mapa interno" virou "Mapa do local"**: no botão direito de um hexágono (e na janela do local) você usa *Criar mapa deste local* / *Abrir mapa deste local*. Dentro desses mapas agora dá para colocar **locais internos e comércios**, além de externos e bairros.
- **Janela do local reformulada**: cards verticais com a imagem preenchendo o topo e efeito ao passar o mouse; tag legível ("LojaArmas" aparece como "Loja Armas"); quantidade de itens à venda nos comércios; descrição do local em destaque; janela mais larga.
- **Quem está aqui** virou uma faixa de pessoas logo abaixo da descrição, sempre visível.
- Se só há **uma** categoria (ex.: só Comércio), a aba some e vira um título de seção.
- **Rodapé com ações**: *Acampar aqui* (quando o grupo está lá) e *Abrir/Criar mapa deste local*, além de Fechar.
- A imagem do topo muda de tom conforme a hora (amanhecer, manhã, tarde, entardecer, noite).

## Novidades da versão 0.88.2 — menu do mapa compacto

- O menu do botão direito no mapa ficou mais baixo (os terrenos viraram uma linha de botõezinhos) e agora sempre cabe na tela, mesmo em monitores menores.

## Novidades da versão 0.88.1 — Wiki arrumada

- **Cards da Wiki**: o nome agora ocupa a própria linha (nomes grandes quebram em duas linhas sem passar por cima da tag) e o botão "Editar" fica sempre no canto direito, com Duplicar e Excluir aparecendo ao lado quando você passa o mouse.
- **Editor, aba Geral**: Tag, Peso, Preço, Usos e Preço se gasto agora ficam numa grade alinhada, com o nome de cada campo em cima da caixa (antes os nomes ficavam espremidos ao lado).

## Novidades da versão 0.88.0 — itens com usos e caixas renomeadas

- **Itens com usos** (isqueiro, óleo…): na Wiki, ao editar um item de **Itens e armas**, há o campo **Usos** (ex.: 10) e **preço quando gasto**. Cada uso gasto aparece no card (ex.: `6/10`). Quando acaba, o card fica cinza com **GASTO**, o item não pode mais ser usado nem vale como requisito, e só serve para vender.
- **Preço de um item gasto**: o comerciante usa o "preço quando gasto" (e paga a mesma metade de sempre). Se você deixar em branco, vale **¼ do preço normal**.
- **Sem conflito com "Requer item (não gasta)"**: esse requisito continua sem destruir o item. Agora ele tem o campo **gasta N uso(s)** (0 = não gasta nada). Para a Corrente Serpentina Flamejante: Requer item "Isqueiro" gastando 1 uso e Requer item "Óleo Inflamável" gastando 1 uso. Sem usos sobrando, o verso fica bloqueado e o card diz o motivo.
- Item com **Usos** e efeitos próprios (uma poção de 3 goles) gasta 1 uso a cada vez, em vez de sumir de uma vez.
- **Caixas personalizadas**: "⟳ Atualizar ficha" agora leva para a ficha o nome, a quantidade, a cor e as regras de recuperação; caixa nova aparece e caixa apagada some. Ao renomear uma caixa na Wiki, os custos que usavam o nome antigo passam a usar o novo.

## Novidades da versão 0.87.2 — imagens nítidas em qualquer tela

- **Causa do "granulado"**: o navegador encolhe imagens grandes de forma rápida e borrada. Imagens cheias de detalhes finos (como as geradas por IA, com fagulhas, texturas e traços) sofrem mais.
- **Miniaturas no tamanho exato**: depois que a tela é desenhada, o programa mede o espaço de cada imagem (em pixels reais do seu monitor, inclusive com zoom de 125%/150%/200% do Windows) e a troca por uma miniatura feita com o filtro **Lanczos**, o mesmo dos editores de imagem. Isso vale para os cards da Ficha, Batalha, Inventário, Wiki, criaturas e verso. A imagem salva não é alterada.
- **Importação e recorte** também usam Lanczos. A versão de exibição guardada subiu de 720 para **1024 px** (o original em alta, até 2400 px, continua guardado para editar).
- Imagens de 1600 px importadas na 0.87.0 continuam sendo convertidas sozinhas. Imagens importadas na 0.87.1 (720 px) ficam como estão: para ganhar os 1024 px, importe de novo ou use "Editar imagem e efeitos" › "Aplicar".

## Novidades da versão 0.87.1 — imagens sem serrilhado

- **O problema**: na 0.87.0 eu guardava a imagem grande (1600 px) e o navegador a encolhia de uma vez dentro do card, o que cria bordas serrilhadas e aspecto granulado.
- **Agora cada imagem tem duas versões**: a de **exibição** (até 720 px, reduzida por etapas com suavização de alta qualidade), que aparece nos cards, na Wiki e na Batalha; e o **original em alta** (até 2400 px), guardado só para recortar e editar de novo ("Editar imagem e efeitos"), sem nunca perder qualidade.
- **Imagens que você já tinha importado** (as grandes) são convertidas automaticamente na primeira vez que abrir o programa: o original em alta fica guardado e a versão de exibição é refeita. Nada é apagado.
- O recorte ("Editar imagem e efeitos") agora também reduz por etapas.
- O limite de imagem dos itens do butim subiu, para o butim não perder a imagem.
- O arquivo de dados fica maior, porque guarda o original em alta de cada imagem.

## Novidades da versão 0.87.0 — imagens melhores, novo botão de virar

- **Qualidade das imagens**: as imagens importadas eram reduzidas demais (personagem 256 px, entradas da Wiki 640 px, criaturas 480 px) e salvas com compressão forte. Agora o limite é 1024 px (personagem), 1600 px (entradas) e 1200 px (criaturas e ataques de criaturas), com suavização de alta qualidade e JPEG a 95%. **Imagens já importadas continuam como estavam: reimporte o arquivo original para ganhar a qualidade nova.**
- **Botão de virar**: no lugar do emoji 🔄, um botão de metal com moldura dourada e duas setas girando em volta de um losango (fica preenchido quando o card está virado).
- **"Volta sozinho"**: quando o card desvira sozinho depois do uso, agora ele faz a animação de virar.

## Novidades da versão 0.86.1 — acertos

- **Caixas personalizadas da raça**: dentro de "Valores base da raça" agora há "Caixas personalizadas": dê um nome (Magia, Fúria, Química…), a quantidade, a cor e como recuperam. Botões rápidos: + Caixa, + Magia, + Fúria, + Química, + Sanidade, + Estresse. Nas habilidades, use em Custos › "⚡ Recurso da raça" com o mesmo nome: só dá para usar se houver caixas suficientes.
- **Botão 🔄 de virar o card** foi para o canto inferior direito e não cobre mais os efeitos.
- **"?" na Batalha** (personagem e criaturas) voltou a mostrar a janela de informações ao passar o mouse.
- **Moldura colorida das entradas da Wiki**: a moldura inteira (bordas e cantos) agora tem a cor da tag/carta, sem faixa solta na lateral.

## Novidades da versão 0.86.0 — Etapa 4: Wiki mais bonita

- **Tela inicial da Wiki**: cada seção virou um card com moldura, **ícone**, nome em destaque e um selinho com o número de entradas. Ao passar o mouse, o card sobe um pouco e ganha os cantos ornamentados.
- Busca, trilha de navegação, cards de raça e títulos das listas seguem o mesmo estilo (cores acompanham o 🎨 Tema).
- Os ícones são só enfeite e escolhidos pelo nome da seção (Magias ✨, Raças 🧬, Missões 📜…); seções com nome diferente ficam com 📖.

## Novidades da versão 0.85.0 — Etapa 3: editor de habilidades em abas

- O editor de habilidades (armas, magias, implantes e habilidades de raça) agora tem **duas colunas**: à esquerda ficam a **imagem, o nome, a tag e a prévia da carta** (a prévia fica sempre visível); à direita, **abas**: **Geral · Campos · Efeitos · Custos · Verso · Bônus**.
- Só aparecem as abas que servem para aquela entrada. O editor lembra a última aba aberta.
- Nada mudou no que cada campo faz; só a organização.

## Novidades da versão 0.84.1 — imagem dos cards na Ficha

- Os cards de **Habilidades de Combate** na Ficha voltaram ao mesmo padrão da Batalha: a **imagem preenche o card inteiro**, sem corte lateral, com o nome por cima e 4 cards por linha.

## Novidades da versão 0.84.0 — Etapa 2: ficha compacta

- **Cabeçalho em moldura**: retrato menor e Raça, Profissão e Ouro na mesma linha do nome.
- **Painel de 12 colunas** (telas largas): **Vida e Atributos empilhados à esquerda**, **Habilidades de Combate ocupando o lado direito** (4 cartas em 2×2 mais o acesso rápido). Em 1920×1080 tudo cabe sem rolar.
- **Abas unidas**: Combate e Personagem viraram uma tela só, "Ficha" (traços, implantes e origem aparecem logo abaixo). O Inventário continua em aba própria.
- A ficha agora usa até 1560 px de largura e espaçamentos menores entre os quadros.
- Em telas menores que 1250 px a ficha volta a empilhar em coluna única.

## Novidades da versão 0.83.0 — Etapa 1 do novo visual

- **Molduras novas**: quadros, janelas, entradas da Wiki e a Batalha ganharam moldura dupla com cantos chanfrados (desenhados do zero, só com CSS). Quadros dentro de outros usam uma versão mais leve para não pesar.
- **Títulos** em caixa-alta com linha degradê; botões com contorno na cor de destaque e letras condensadas; botão principal em relevo.
- **Cores**: 8 **temas prontos** (Ouro clássico, Azul, Vermelho, Esmeralda, Violeta, Âmbar, Ciano, Prata) mais a cor livre. Como as molduras usam a cor de destaque, trocar a cor repinta tudo.
- **🎨 Tema** (barra do topo): cor do programa inteiro. Cada personagem continua podendo ter a sua (menu ⋯ da ficha), que vale só na ficha e na Batalha dele.
- Próximas etapas: ficha compacta, editor de habilidades em abas, Wiki, Magias em lista e Diário em linha do tempo.

## Novidades da versão 0.82.0

**Cards mais limpos**
- No card ficam só os **ícones dos efeitos**, com a porcentagem quando for menor que 100% (ex.: 🩸 30%). O momento do efeito aparece como mini-ícone (☠️ ao eliminar, 🌅 início, 🌙 fim da rodada). Passe o mouse no ícone para ler o texto completo.
- Contadores (🔢) continuam visíveis no card.

**"?" organizado**
- A janela do "?" agora tem seção **Efeitos** (ícone, nome e descrição de cada um: duração, alvo, chance, quando dispara), seção **Custo** e aviso de habilidade **Passiva**.
- "Tipo de dano" e outros nomes de campo não quebram mais a linha: a coluna dos nomes tem largura fixa (vale também para a Wiki).

## Novidades da versão 0.81.0

**Habilidades passivas**
- Novo interruptor **Passiva** no editor da Wiki (ao lado de "Usar em combate"; o verso também tem o seu).
- Um card passivo **não pode ser clicado**, então não gasta a rodada. Ele mostra a etiqueta **PASSIVA** e borda tracejada.
- Os efeitos dele continuam disparando sozinhos (ex.: Coagulação, +2 de Armadura ao eliminar um inimigo).
- Para a Coagulação: abra a entrada na Wiki e marque **Passiva**.

## Novidades da versão 0.80.0

**Verso dos cards**
- Em armas, implantes, habilidades da raça e magias, o editor da Wiki ganhou **🔄 Adicionar verso ao card**: o verso tem nome, imagem, campos (dano), custos e efeitos próprios.
- Na Batalha e na Ficha, o card ganha um botão 🔄 embaixo. **Virar é de graça**; **usar** a face virada gasta a rodada, como qualquer ação.
- Opção por arma: **"Volta sozinho"**, o card desvira depois de usar o verso.
- Os efeitos que já estavam ativos continuam ativos ao virar. Ao fim da batalha todos os cards voltam para a frente.
- Cada face tem sua própria recarga, usos e contadores.

**Magias**
- Nova seção **Magias** na Wiki, com as escolas Destruição, Restauração e Ilusão (crie, renomeie e adicione outras como qualquer categoria).
- Cada magia usa o mesmo editor das armas (dano, custos como Mana, efeitos, verso).
- No **Inventário** há uma área **✨ Magias** para adicionar da Wiki e equipar. As magias equipadas dividem os 4 espaços de Habilidades de Combate com as armas.

## Novidades da versão 0.79.0

Nove efeitos novos na janela de efeitos (cartões e predefinidos prontos):

- **Escudo regenerante** (♨️ Escudo de vapor): barreira que se renova no fim de cada rodada.
- **Torre** (🗼 Torre / drone): dispara sozinha no inimigo no fim de cada rodada.
- **Resistir até o fim** (🗿): você fica com 1 de Vida em vez de cair.
- **Segunda chance** (🍀): rola o dano duas vezes e fica com o melhor.
- **Imunidade** (🧿): bloqueia uma condição ruim (você escolhe qual) ou todas.
- **Drenar armadura** e **Drenar iniciativa**: tira do alvo e dá para você.
- **Roubar ouro** e **Roubar item**: o que for roubado sai do saque da criatura.
- Predefinidos: Cortina de fumaça, Cura em grupo, Proteção em grupo, Gatuno.
- Contadores agora aceitam 1 como número mínimo.

Observação: a batalha é 1 contra 1, então "em grupo" só vale para o seu lado do grupo.

## Novidades da versão 0.78.0

**⚔️ Efeitos de tática** (na janela de efeitos):

- 🪤 **Armadilha**: o alvo leva dano (ex.: 2d6) da próxima vez que atacar, uma única vez.
- ↩️ **Contra-ataque**: sempre que quem tem o efeito é ferido, devolve dano próprio (ex.: 1d6) ao atacante.
- 🌀 **Confusão**: chance de o alvo acertar **a si mesmo** em vez do inimigo.
- **Predefinidos novos:** Armadilha, Contra-ataque, **Possessão** (o alvo perde o controle e se acerta) e **Marca da presa** (o alvo recebe +2 de dano de todos os golpes).
- O **Antídoto** também cura Confusão.
- *Provocar* ficou de fora: a batalha é um duelo (um contra um), então não há "outro alvo" a desviar. A *Marca da presa* e a *Possessão* cobrem esses casos.

## Novidades da versão 0.77.0

**✨ Mais efeitos na janela de efeitos** (novas abas **⚗️ Alquimia** e **💣 Bombas**):

- **Novos efeitos:** 🧛 *Sangria vampírica* (tira Vida do alvo e dá a quem usou), 💥 *Dano imediato* (em todos os inimigos vira dano em área), 💖 *Cura imediata*, 💊 *Antídoto* (remove condições ruins), 🧪 *Corroer armadura*, 💫 *Atordoamento* (perde a vez e não acorda com dano) e 👻 *Esquiva* (chance de evitar o dano).
- **Predefinidos já montados:** Fúria, Sede de sangue, Bomba com pavio, Dano em área, Superaquecimento, Poção de cura, Poção de proteção, Poção de força, Gás tóxico e Forma etérea. Escolha e ajuste os números.
- **Contador "a cada rodada" agora começa ao usar a habilidade** (fica "armada"). Usar de novo não reinicia. Assim a *Bomba com pavio* só começa a contar quando você a arma.
- Dica: Atordoamento e Sono duram "até o fim da rodada"; use **2 rodadas** para o alvo realmente perder a vez.

## Novidades da versão 0.76.0

**✨ Nova janela de efeitos** (Wikis › habilidade › *Efeitos personalizados* › **+ Adicionar efeito**):

- Janela grande com **cartões** de cada efeito, **abas por tema** (Combate, Defesa, Vida e sangue, Condições, Recursos) e **busca**.
- À direita, a configuração do efeito escolhido (valor, rodadas ou contadores, quando, chance, em quem, no quadro) com uma **prévia em uma frase**.
- Na habilidade, cada efeito agora é um **cartão compacto** com ✏️ editar e ✕ remover. Seus efeitos antigos aparecem nos cartões normalmente.
- Suas **condições personalizadas** também aparecem na janela (aba Condições).

**🩸 Novo efeito: Roubo de Vida.** Enquanto durar (rodadas ou contadores), uma % do dano que o personagem causa volta como Vida. Funciona também para criaturas.

## Novidades da versão 0.75.0

**🔢 Contadores nos Efeitos personalizados** (Wikis › habilidade › *Efeitos personalizados*):

- Cada efeito escolhe **⏱️ Por rodadas** (como antes) ou **🔢 Por contadores**.
- Em contadores você define: **quantos** (2 a 20), **quando sobe** (ao usar, ao acertar ou a cada rodada) e **o que acontece depois** (zera e recomeça, ou a habilidade acaba na batalha).
- Ao chegar no número, o efeito **dispara na hora**. A carta mostra **🔢 1/3** e o histórico avisa cada contador.
- Opção **No quadro**: enquanto o efeito durar, a carta da habilidade brilha e mostra ⏳ com as rodadas, como o *Efeito da habilidade*.
- Os contadores zeram ao fim da batalha. O *Efeito da habilidade* antigo continua igual.

## Novidades da versão 0.74.2

**Efeitos ativos:** a duração agora aparece como **"Acaba em 1 rodada"** (antes "1 rodada").

## Novidades da versão 0.74.1

**🛡️ Bônus de Armadura.** Em *+ Bônus* (implantes, itens, raças) agora dá para escolher/escrever **Armadura**: soma caixas na trilha de Armadura da ficha e desfaz ao remover o item. Itens que já tinham esse bônus escrito precisam ser removidos e adicionados de novo na ficha.

## Novidades da versão 0.74.0

**🗺️ Mapa: ambiente, estações, camadas e mais** (botões novos na barra do mapa):

14. **Sons ambiente.** 🌿 Ambiente › *Sons ambiente*: vento, chuva, água, pássaros, grilos, fogueira, Geiger e trovão, conforme terreno, clima e hora. Tudo sintetizado, sem arquivos de áudio. Tem controle de volume.
15. **Efeitos por hora.** Vaga-lumes à noite, pássaros ao amanhecer e **fogueira acesa** no hexágono onde o grupo acampou (apaga quando o grupo anda).
16. **Zoom animado** ao clicar numa vila/local (liga/desliga em 🌿 Ambiente).
17. **Partículas por zona.** Novos *Efeito do hexágono* na Wiki: **Cinzas, Esporos, Neve e Brasas**.
18. **Estações do ano.** Desligada, automática (pelo calendário, com dias por estação) ou fixa. Mudam as cores do mapa, trazem folhas/neve/flores e alteram a comida e a água achadas (outono ×1,5 de comida; inverno ×0,4).
19. **Mapas em camadas.** Botão direito num hexágono › 🔽 *Criar mapa deste local*. Até 3 níveis (mundo › região › interior), com **‹ Voltar** e o caminho no topo. Mantimentos, clima e eventos acompanham você.
20. **Imagem de fundo.** 🖼️ Fundo: use o desenho do seu mapa e a malha fica por cima (ajuste intensidade, tamanho e posição).
21. **📖 Diário da viagem.** Resumo automático por dia: por onde foi, o que gastou, o que achou e quem encontrou. Dá para copiar.
22. **📸 Exportar imagem.** Salva o mapa inteiro como PNG.

## Novidades da versão 0.73.0

**🗺️ Mapa: estilos, relevo, névoa, pins e rota planejada** (em **🎨 Aparência**, exceto a rota):

9. **Estilos de mapa.** Escolha em *Estilo do mapa*: **📜 Pergaminho**, **🧭 Clássico**, **👾 Pixel art**, **🖋️ Nanquim** e **🌃 Neon cyberpunk**. Sem escolha salva, o tema da campanha decide (cyberpunk começa no Neon).
10. **Relevo e ilustrações.** Montanhas com sombra e neve, florestas de pinheiros, ondas nos rios, dunas com cacto, pântanos, ruínas, radiação e esgoto, desenhados (cada hexágono varia um pouco). Dá para voltar aos ícones de traço desligando *Relevo e ilustrações*.
11. **Névoa de guerra em camadas.** Onde o grupo já esteve fica nítido; o que só foi visto de longe fica esmaecido; o resto, coberto.
12. **Pins e rótulos.** Locais ganham ícone por tipo (vila 🏘️, bairro 🏛️, ponto 📍, interno 🚪; no cyberpunk 🏙️ e 🏢). Com o mapa **afastado**, os nomes somem (o do grupo e os objetivos ficam) e locais/marcadores próximos se juntam num **número**.
13. **🧭 Planejar rota.** Botão na barra do Mapa: clique nos hexágonos de destino, na ordem; a rota mais rápida aparece com o tempo total. **▶ Seguir rota** faz o grupo andar passo a passo (com os dados, perigos e encontros de sempre) e **para** se algo acontecer, se o grupo se perder ou se você apertar ⏸ / Esc. ↶ remove a última parada e ✖ limpa a rota.

## Novidades da versão 0.72.0

**🗺️ Mapa: facções, missões, eventos de mundo e armadilhas** (botões novos na barra do Mapa; ajustes em 🧭 Viagem):

5. **🏴 Facções e território.** Botão **🏴 Facções**: crie facções com cor e **relação** (Inimiga, Hostil, Neutra, Amiga, Aliada). Depois, botão direito num hexágono › **🏴 Território** (só este ou até raio 3). O território ganha a cor da facção no mapa. Em território **hostil**: mais encontros (×1,3 a ×1,6), **preços maiores** e **patrulhas** (pagar pedágio, enganar com d100 ou lutar). Em território **amigo**: menos encontros, preços menores e às vezes **ajuda com mantimentos**.
6. **🎯 Missões no mapa.** Botão **🎯 Missões**: lista as missões ativas, mostra o objetivo no mapa (🎯), a **rota mais rápida** com o tempo e **avisa se não dá tempo** antes do prazo. Missões ligadas a um local do mapa já têm objetivo sozinhas; para as outras, botão direito › **🎯 Objetivo de missão**. No **Diário**, cada missão ativa tem **⏳ Prazo** (dias e horas); o jogo avisa quando falta 1 dia, 6h e quando esgota (e registra no Diário).
7. **🌍 Eventos de mundo.** A cada dia que passa pode começar um evento (chance ajustável, desligável): festival, feira, escassez, praga, tempestade, neblina, caravana, guerra entre facções, trégua e eclipse (no cyberpunk: mercado clandestino, surto, gangues, apagão…). Eles mexem em preços, encontros, mantimentos, clima, risco de se perder e na relação das facções. Aparecem num aviso na barra do Mapa e no Diário. Em 🧭 Viagem há **🎲 Sortear um evento agora**.
8. **⚠️ Perigos de terreno e 🪤 armadilhas.** Ao entrar num hexágono (sem estrada) um d100 pode causar um perigo do terreno: queda de pedras, calor e sede, lamaçal, espinhos, desabamento, radiação, gás tóxico ou gelo fino (com neve). A chance é ajustável por terreno, sobe com o perigo da região e cai no ritmo cauteloso. Botão direito › **🪤 Colocar armadilha aqui…** cria uma armadilha escondida (nome, dano, chance de perceber): ao entrar, o dado decide se o grupo percebe; se perceber, pode **contornar** ou **desarmar** (d100); se não, dispara e cada personagem perde Vida.

Os dados 3D rolam antes de cada um desses testes.

## Novidades da versão 0.71.0

**🗺️ Mapa: quatro mecânicas novas** (tudo salvo na campanha; ajustes no painel **🧭 Viagem**):

1. **☠ Perigo por região.** Botão direito num hexágono › **☠ Perigo deste hexágono…**: escolha o nível (0 Seguro, 1 Baixo, 2 Normal, 3 Alto, 4 Muito alto, 5 Mortal) e o raio (só este, ou até 3 hexágonos ao redor). O perigo multiplica a chance de encontro (Seguro = nenhum, Mortal = ×3) e muda **quais criaturas** aparecem: quanto maior, mais as de mais Vida e em maior número. Hexágonos com um local (vila etc.) são **seguros** por padrão. No mapa, hexágonos descobertos ganham um tom (verde a vermelho) e caveiras nos níveis 4 e 5.
2. **🧭 Perdido e navegação.** Ao entrar num terreno difícil, o grupo pode se perder: um **d100** decide, e se falhar o grupo vai parar em **outro hexágono vizinho** e perde 1h. A chance base é por terreno (editável no painel Viagem), sobe com neblina, tempestade, neve e chuva, e **cai 15% por item de navegação** no Inventário do grupo (máx. 30%): vale qualquer item cujo nome tenha *bússola, mapa, guia, gps* ou *astrolábio* (as palavras são editáveis). **Estradas eliminam o risco.** O menu de mover mostra o risco.
3. **🐢🚶🏃 Ritmo de viagem** (seletor ao lado de 🧭 Viagem). *Cauteloso:* tempo ×1,5, 40% menos encontros, −10% de se perder e acha mais coisas. *Normal:* como antes. *Forçado:* tempo ×0,75, 40% mais encontros, +10% de se perder, **gasta o dobro de comida e água** e acumula **fadiga** (🥵 no contador); com fadiga 4 o ritmo forçado deixa de render e o grupo se perde mais. **⛺ Acampar** zera a fadiga.
4. **🗺️ Explorar região** (botão novo, ou botão direito › Explorar a região). Leva 2h (ajustado pelo ritmo). Um **d100** sorteia o achado, numa tabela por terreno, perigo e ritmo: nada de especial, fonte de água (+água), caça (+comida), ruínas (ouro e um 📍 marcador no mapa), pertences de um morto (ouro), **rastros hostis** (abre um encontro) ou **armadilha** (cada personagem perde 1 de Vida). Quanto mais se explora o mesmo lugar, menos se acha. Se houver um **local escondido** ali, a exploração tem chance extra de descobri-lo. Tudo vai para o Diário. Cyberpunk tem textos próprios.

Os dados 3D aparecem nessas rolagens também.

## Novidades da versão 0.70.2

**🎲 Dados incomuns em 3D (d2 a d19):**
- **d2** e **d3** aparecem como um **d6** (d2: 1 2 1 2 1 2; d3: 1 1 2 2 3 3).
- **d5, d7 e d9** usam um **d10**; **d11**, um **d12**; do **d13 ao d19**, um **d20**. Os números sobrando se repetem nas faces.
- O dado sempre para na face do número sorteado.

## Novidades da versão 0.70.1

**🎲 Dado primeiro, ataque depois:**
- No combate, agora o **dado rola primeiro**. Quando ele para, começa a **animação do ataque** e só então o **resultado aparece no histórico** (dano, defesa, etc.).
- Vale para ataques do jogador e dos inimigos. Esc encerra o dado mais rápido; com a animação em "Desligado" o combate segue sem espera.

## Novidades da versão 0.70.0

**🎲 Dados 3D:**
- Toda rolagem (botão Dados, dano e defesa em combate) agora mostra **dados 3D** rolando pela tela: d4, d6, d8, d10, d12, d20 e d100 (dois d10: dezenas e unidades).
- O resultado é sorteado **antes**; a animação só mostra o dado caindo na face certa. Nada muda nas regras nem atrasa o texto/log do combate — os dados ficam por cima, sem bloquear cliques.
- Três modos na janela **🎲 Dados**: **3D rápido** (padrão, cerca de 1 s), **3D completo** (mais longo, com quiques) e **Desligado**.
- Aperte **Esc** para encerrar a animação na hora.
- Funciona offline (motor próprio, sem bibliotecas). Se o computador não suportar WebGL, os dados simplesmente não aparecem.

## Novidades da versão 0.69.5

**🐺 Wiki de Inimigos refeita em cards:**
- Cada inimigo é um **card** numa grade, com a **imagem preenchendo o topo** (nome e etiqueta por cima), depois **Vida, Armadura e Iniciativa**, **Recompensas** e as **Ações** em linhas coloridas (vermelho = ataque, azul = defesa, verde = efeito, roxo = especial) com a chance em %.
- Os botões **✎ Editar**, **⎘ Duplicar** e **✕ Excluir** aparecem no canto da imagem quando você passa o mouse.
- Os efeitos visuais da imagem (chamas, gelo…) também aparecem no card.
- **Correção:** o visual estava bagunçado porque a janela de criação de personagem (0.68) usava o mesmo nome de estilo do card de inimigo (`cr-card`). Agora a criação usa outro nome.

## Novidades da versão 0.69.4

**Cards da Wiki (Raças, Implantes etc.):** a imagem agora preenche o card inteiro, sem faixas pretas nas laterais (na 0.69.0 eu tinha deixado em modo "caber inteira", que deixava as faixas). Para escolher qual parte da arte aparece, use **🖼️ Editar imagem e efeitos**.

## Novidades da versão 0.69.3

- **Criação de personagem:** a imagem dos cartões agora preenche todo o espaço da imagem (sem faixas pretas nas laterais).
- **Batalha:** a imagem do personagem e a do inimigo preenchem o quadro todo.
- **Habilidades de Combate (Ficha):** a arte ocupa a altura inteira do cartão e a largura se ajusta à proporção da imagem, então ela aparece **inteira**, sem cortes e sem faixas.
- **Banner das páginas da Wiki (raças, implantes etc.):** novo controle **Altura da imagem** (120 a 700 px), ao lado dos botões da imagem, para mostrar mais do personagem na vertical.

## Novidades da versão 0.69.2

**A arte preenche o cartão por completo:** nas Habilidades de Combate (Ficha e Batalha), no Inventário e no Acesso rápido a imagem agora cobre o cartão inteiro, sem faixas nas laterais nem em cima/embaixo. Se a imagem tiver proporção diferente da do cartão, as bordas podem ser cortadas um pouco; use **⋯ › Editar imagem e efeitos** (ou o botão na Wiki) para enquadrar do jeito que quiser. Na Ficha a arte ficou um pouco mais larga (160 px).

## Novidades da versão 0.69.1

**Habilidades de Combate na Ficha na horizontal:** cada habilidade agora é um cartão largo (2 por linha), com a **arte inteira à esquerda** e o nome, dano e custos à direita. Acabou o espaço vazio nas laterais. Na Batalha os cartões continuam como antes.

## Novidades da versão 0.69.0

**🖼️ Imagens inteiras, editor com efeitos e cor por personagem**

- **A arte aparece inteira:** nos cartões da criação de personagem, nas **Habilidades de Combate**, no Inventário, no Acesso rápido e nas imagens da Ficha/Batalha a imagem não é mais cortada (os cartões com arte ficaram mais altos).
- **Editor de imagem melhorado** (agora chamado **🖼️ Editar imagem e efeitos**): além de mover, zoom e girar, tem **↔ Espelhar** e **↕ Inverter**.
- **✨ Efeitos visuais animados** (só enfeite, a imagem original não muda): 🔥 Chamas, 💨 Fumaça, ❄️ Gelo, ⚡ Raios, ✨ Magia, ☣️ Veneno, 🩸 Sangue, 🌑 Sombras, 🌟 Luz sagrada, 🌧️ Chuva. Dá para ligar vários ao mesmo tempo e ajustar a **Força** (1 a 3) de cada um. Aparecem na Ficha, na Batalha, nas habilidades/ataques, nos itens e nas criaturas.
  - Onde editar: **⋯ › Editar imagem e efeitos** (personagem) e o botão **🖼️ Editar imagem e efeitos** nas páginas da Wiki (entradas, ataques e criaturas).
- **🎨 Cor da ficha por personagem:** **⋯ › Cor da ficha**. Escolha a **cor de destaque** (botões, bordas, números) e o **tom dos quadros** (fundo da ficha), com visualização ao vivo. *Restaurar padrão* volta ao visual normal. A cor também aparece no cartão do personagem no grupo e na janela dele na Batalha.

## Novidades da versão 0.68.0

**🧙 Criação de personagem reformada** (a janela que abre ao escolher a raça):

- **Cartões maiores:** imagem em cima, nome, etiquetas e a descrição completa (passe o mouse ou clique para ver o texto inteiro).
- **Etiquetas de efeito:** bônus de perícia e números do texto (ex.: *−1 de Vida*) viram etiquetas verdes (bom) ou vermelhas (ruim), separadas do texto.
- **Trilha com nomes:** Implantes › Traços Positivos › Traços Negativos › Resumo. Clique numa etapa já visitada para voltar a ela.
- **Prévia do personagem** (coluna da direita): raça, Vida/Capacidade base, tudo que você já escolheu e a soma dos bônus de perícia. Clicar numa linha leva à etapa.
- **Uma linha só de regra:** "Escolha 1 · 0/1 escolhido", com etiqueta *opcional* ou *Obrigatório* (traço negativo depois de um positivo).
- **Botões:** o destaque dourado agora é **Avançar** (ligado só depois de escolher). **Pular** fica discreto e só aparece em etapas opcionais vazias. Cancelar ficou discreto; Voltar, Sortear e Avançar ficam juntos à direita.
- **Cartão escolhido** com borda dourada, brilho e ✓.
- **Resumo final** com as escolhas em cartões e **✎ Alterar** em cada etapa; botão **✔ Criar personagem**.
- **Busca** (e filtro por etiqueta) quando a etapa tem 8 opções ou mais.

Nenhuma regra do jogo mudou.

## Novidades da versão 0.67.1

**🩹 Correção:** na Batalha, os quadros de **Vida, Armadura, Baterias e Crítico** do personagem tinham sumido desde a 0.66.0 (ficavam só com o título). Era um conflito de nome: o rastro do grupo no Mapa usava o mesmo nome das barras. Agora o rastro tem nome próprio (`mapa-trilha`) e as barras voltaram. O rastro no Mapa continua funcionando.

## Novidades da versão 0.67.0

**🧭 Mapa com mecânicas de viagem** (barra de ferramentas nova abaixo do título do Mapa):

- **🙈 Locais escondidos / 🔍 Explorar:** botão direito num hexágono › *Esconder um local aqui…* (escolha um local do Registro de Viagens e a chance de achar). O local **não aparece** no mapa até o grupo explorar o hexágono (**🔍 Explorar aqui**, 1h por tentativa; cada falha aumenta um pouco a chance). Ao achar, aparece uma janela de descoberta e o registro vai para o Diário.
- **🛤️ Estradas e rios:** botão direito › *Marcar estrada/ponte*. A estrada é desenhada no mapa e, entre dois hexágonos com estrada, a viagem leva **metade do tempo**. Entrar num hexágono de **rio sem ponte** tem risco (padrão 25%): a correnteza atrasa 1h e leva 1 de comida.
- **🍖 Mantimentos e ⛺ Acampar:** comida e água do grupo aparecem no topo do Mapa e **gastam por dia** que passa no relógio (com o grupo no mapa). Se faltar, o jogo avisa e, se você quiser, cada personagem perde 1 de Vida por dia (🧭 Viagem › Se faltar). **⛺ Acampar** descansa 8h (e o descanso de 8h do jogo continua valendo) e pode atrair um encontro.
- **⚔️ Encontros que abrem a Batalha:** em Wikis › Perigos › criatura há um novo painel **🧭 Encontros no Mapa** (terrenos onde ela aparece e quantas aparecem, ex.: *1d3*). Ao chegar a um hexágono (ou ao acampar) o jogo pode sortear uma dessas criaturas: você escolhe **Lutar** (a Batalha já fica montada) ou **Evitar**. A chance por terreno é ajustável em 🧭 Viagem. Nos **Eventos**, o resultado *Criatura entra na Batalha* agora tem **Quantas criaturas**.
- **📍 Marcadores:** botão direito › *Adicionar marcador…* (ícone + anotação). O alfinete aparece no hexágono e a anotação aparece ao passar o mouse.
- **📏 Régua:** clique em *📏 Régua* e depois em dois hexágonos: mostra a distância em linha reta e a **rota mais rápida em horas** (levando em conta terreno e estradas), desenhada no mapa. *Esc* sai.

Tudo fica salvo na campanha. Os números (mantimentos, riscos, chances) são editáveis em **🧭 Viagem**.

## Novidades da versão 0.66.0

**🗺️ Mapa com cara de RPG** — tudo isso pode ser ligado e desligado no botão **🎨 Aparência** (canto do Mapa). Lá também existe **↩ Voltar ao clássico**, que devolve o mapa exatamente ao visual antigo. A escolha fica guardada neste computador e não mexe na sua campanha.

- **Pergaminho:** fundo de papel antigo, bordas queimadas, rosa dos ventos e a terra desconhecida desenhada a lápis (hachura) em vez de hexágonos pontilhados.
- **Névoa suave:** o limite entre explorado e desconhecido some em degradê, e as bordas escurecem.
- **Ícones nos terrenos:** árvores, montanhas, ondas, dunas, juncos… No tema cyberpunk: terra rachada, ruínas, mata mutante, canal tóxico, símbolo radioativo, esgoto e escombros.
- **Grupo:** o retrato do personagem ativo aparece no mapa, dá um pulinho ao andar, e uma **linha pontilhada** mostra o caminho percorrido.
- **Dia e noite:** o mapa escurece/esquenta conforme o relógio (amanhecer, entardecer, noite).
- **Clima:** novo seletor no topo do Mapa: Chuva, Tempestade (com relâmpagos), Neblina, Neve e Chuva ácida. É um efeito visual por cima do mapa e fica salvo na campanha.

## Novidades da versão 0.65.0

**🔥 Efeitos visuais nas imagens da Batalha:** a imagem do personagem e da criatura reage às condições ativas: **Veneno** (névoa verde e bolhas), **Sangramento** (vinheta vermelha e gotas), **Queimadura** (chamas e brasas), **Lentidão** (gelo azul), **Paralisia** (faíscas e tremor), **Sono** (escuro com "Z" flutuando), além de auras para Aumento/Redução de dano, Cura/Dano por rodada, Armadura temporária, Reflexo, Barreira, Ressurreição e Bônus de Iniciativa. Várias condições juntas se combinam. Nos retratos das filas aparecem os ícones das condições. Quem prefere sem animação pode ativar "reduzir movimento" no Windows: os efeitos ficam parados.

**🔍 Ver a ficha de quem não está em campo:** em cada retrato das filas (Grupo e Criaturas) aparece uma lupa ao passar o mouse (ou clique com o **botão direito** no retrato): abre a ficha completa, só para leitura (Vida, Armadura, Crítico, efeitos ativos, ações com chance, recompensas). Durante o combate, clicar numa criatura que não está em campo também abre a ficha, em vez do aviso.

## Novidades da versão 0.64.0

**✂️ Ajustar o enquadramento das imagens:** um novo editor deixa você **arrastar, dar zoom (roda do mouse ou controle) e girar** a imagem, escolhendo o formato (Retrato 3:4, Quadrado, Paisagem, Panorâmico, Vertical). Aparece como **✂️ Ajustar enquadramento** nas entradas da Wiki (armas, itens, habilidades, implantes, raças), na imagem da criatura, em **✂️ Ajustar** em cada ataque de criatura e no menu **⋯** da ficha (imagem do personagem). O programa guarda a imagem original: você pode ajustar de novo quantas vezes quiser sem perder qualidade. Trocar a imagem começa do zero.

**⚡ Acesso rápido maior:** os cards ficaram mais altos e, ao passar o mouse, **crescem** (com o nome inteiro à vista) por cima dos vizinhos.

**🐌 Lentidão:** no histórico agora aparece "ficou **lento**!" (antes "ficou atrasado!").

## Novidades da versão 0.63.3

**🪟 Avisos "Unable to move the cache / Acesso negado" na janela do CMD:** eram avisos do Chromium (a base do Electron) quando o programa abre enquanto outra cópia dele ainda está aberta ou fechando. Agora só uma janela do programa abre por vez (abrir de novo traz a que já está aberta para a frente) e o cache de GPU em disco foi desligado. Se a mensagem aparecer mesmo assim, ela é inofensiva: o programa e seus dados não são afetados.

## Novidades da versão 0.63.2

**🧹 Limpeza de listas que sobraram na ficha:** se uma lista da raça foi apagada ou renomeada na Wiki, a ficha ficava com um quadro vazio (ex.: "Traço · Nada por aqui ainda"). Agora, ao abrir a Ficha ou a Batalha, esses quadros **vazios** somem sozinhos. Quadros que já têm algo escolhido nunca são apagados.

## Novidades da versão 0.63.1

**🧬 Traços criados como lista própria:** se a janela original "Traços" da raça foi apagada e você criou listas chamadas "Traço Positivo" / "Traço Negativo" (ou "Traços Positivos/Negativos"), a ficha agora junta tudo no quadro **Traços**, com Positivos e Negativos lado a lado, sem quadros soltos nem quadro vazio. A regra "positivo exige negativo" vale para essas listas também. Ao excluir a lista original de traços na Wiki, o programa avisa que a ficha usa essa lista.

## Novidades da versão 0.63.0

**🧼 Itens que removem condições:** ao criar um item (Wiki › Itens › "Efeitos ao usar") há o tipo **Remover condição**. Escolha uma condição específica (ex.: *Queimadura* para a Pomada) ou *Todas as condições negativas*. Na Batalha, se o personagem não tiver a condição, o item **não é gasto** e avisa.

**⚖️ Traço positivo exige traço negativo:** na criação de personagem, quem escolhe um traço positivo é obrigado a escolher ao menos um negativo (Avançar e Confirmar ficam bloqueados até lá).

**🚫 Traços fora da Batalha:** os traços aparecem só na ficha do personagem; não quebram mais o layout da Batalha.

**⚪ Campo branco ao escolher na lista (ex.: Baterias):** não consegui reproduzir aqui, mas apliquei a correção mais provável (o navegador pintava o campo de branco ao selecionar uma sugestão da lista). Me avise se ainda acontecer.

## Novidades da versão 0.62.0

**⚔️ "Usar em combate" (independente da tag):** em habilidades, armas e itens de raça da Wiki, perto das tags, há o seletor **Usar em combate**: *Automático* (pela tag Ataque/Defesa/Efeito/Especial, como antes), *Sim* (vai para as Habilidades de Combate mesmo com outra tag, ex.: um braço com a tag **Implante**) ou *Não* (fica só na ficha, mesmo com tag de ataque). Sem Dano nem Redução, o item forçado ao combate age como Efeito.

## Novidades da versão 0.61.0

**🖼️ Imagem nos ataques das criaturas:** no editor da criatura (Wiki › Perigos), a aba **Básico** de cada ataque ganhou "Imagem do ataque". Na Batalha a carta e o "?" mostram essa imagem, igual às habilidades do jogador (sem imagem própria, usa a da criatura).

**📜 A tela não sobe mais ao editar ataques:** ao mudar o tipo, trocar de aba, carregar imagem etc., a rolagem fica exatamente onde estava.

**ℹ️ Quais itens vão para "Habilidades de Combate":** itens da raça e armas equipadas entram nas Habilidades de Combate quando a **tag** é **Ataque, Defesa, Efeito ou Especial** (ou quando estão numa lista da raça do tipo "ataques"). Qualquer outra tag (Implante, Narrativo, Utilitário…) fica só na ficha, sem ocupar espaço de combate.

## Novidades da versão 0.60.0

**🎲 Dado por inimigo:** bombas de área agora rolam o dado **separadamente para cada inimigo** (1d4 em 3 inimigos = 3 rolagens, cada uma aparece no histórico).

**📋 Resumo da batalha:** abaixo do histórico aparece um quadro com **☠️ Abatidos**, **🏃 Fugiram** e **🎁 Itens derrubados**, com a imagem pequena de cada um (e a inicial do nome quando não há imagem). É limpo ao "Encerrar batalha".

**🏃 Fuga de criaturas (opcional):** na ficha da criatura (Wiki › Perigos) há o quadro **Fuga**: *Chance de fugir por rodada %* e *Só quando a Vida estiver em até % do total* (padrão 25%). Com a chance em 0 a criatura nunca foge. Quem foge sai da batalha, **não deixa loot nem ouro** e conta como derrotado para a vitória. Se você preferir outra regra (fugir só depois de X rodadas, por medo de um aliado que caiu…), é só pedir.

**🧪 "Condição ao acertar" foi unida a "Efeitos personalizados":** eram a mesma coisa. As condições que você já tinha viram o primeiro efeito da lista automaticamente (nada se perde), e o limite subiu para 8 efeitos por habilidade.

## Novidades da versão 0.59.0

**💣 Itens que causam dano (bombas):** em Wiki › Itens, "Efeitos ao usar" ganhou o tipo **💣 Dano em inimigos**. Escolha o valor (número ou dado, ex.: 1d6+2) e **quem leva**: *No inimigo em campo* ou *Em todos os inimigos* (bomba de área). A Armadura do inimigo absorve primeiro. O item é **consumido** ao usar e gasta a vez, como os outros. Funciona só na **Batalha** (fora dela o item não é gasto e avisa). Usar uma bomba também começa o combate, e matar com ela conta para "Ao eliminar um inimigo" e para o enchimento do Crítico.

**🔧 Com o Detonador:** combine com o custo **"Requer item (não gasta)"** (0.58.0): a bomba só funciona com o Detonador no acesso rápido, e o Detonador não é gasto.

## Novidades da versão 0.58.1 (correção) / 0.58.0

**⬛ Abrir sem a janela preta:** o `Iniciar.bat` agora abre o programa direto (a janelinha preta só pisca e some) e cria na mesma pasta o atalho **`RPG Solo`**. Daqui para frente abra pelo atalho: ele não mostra janela nenhuma (pode copiá-lo para a Área de Trabalho). Se o atalho não aparecer, clique com o botão direito em `node_modules\electron\dist\electron.exe` › Enviar para › Área de trabalho e, nas propriedades do atalho, ponha no campo Destino, depois do .exe, um espaço e o caminho da pasta do programa entre aspas.

**📝 Registro de erros:** tudo que der errado (na tela ou no programa) é anotado em **`Documentos\RPG Solo\registro-de-erros.log`** (o botão "Pasta de dados" abre a pasta). O arquivo é renovado sozinho quando passa de 500 KB. Se algo bugar, mande esse arquivo.

**🖼️ Imagens preenchendo o quadro:** Wiki (cartas, raças, formulário), Inventário, janelas de item e a Batalha agora usam a imagem cobrindo todo o espaço (sem faixas vazias). Se a imagem não tem a mesma proporção do quadro, as bordas são cortadas.

**🎨 Cor por tag e por carta:** ao editar uma entrada da Wiki há duas cores: **"Cor da tag"** (vale para todas as cartas com aquela tag, ex.: Cura) e **"Cor só desta carta"**. "Padrão" volta ao normal. Aparece na Wiki, no Inventário, no acesso rápido e na Batalha. A tag **Cura** ganhou um botão e uma cor padrão (turquesa).

**🔧 Requisito de item (Detonador → Bombas):** em Custo, o novo tipo **"Requer item (não gasta)"** exige outro item no **acesso rápido**, **equipado** ou **no inventário** (você escolhe). Não gasta o item exigido. Funciona em armas, habilidades e itens (Efeitos ao usar). Sem o requisito, o quadro fica cinza e diz o motivo. O **acesso rápido agora aceita qualquer item**, inclusive ferramentas sem efeito (como o Detonador), marcadas com 🔧.

## Novidades da versão 0.57.0

**💥 Crítico que enche por raça:** na Wiki, ao editar uma raça (ou uma criatura), há o quadro "Enchimento do Crítico": quantos pontos a barra ganha ao **causar dano**, **receber dano**, **eliminar um inimigo**, **roubar vida** e **curar alguém** (0 = não enche; padrão 0). Barra cheia soma 1d20 ao próximo golpe (desde a 0.96.0).

**🟣 Habilidades Especial:** nova tag **Especial** (botão ao lado de Ataque/Defesa/Efeito). Ela exige a barra de Crítico **inteira** e gasta tudo ao usar. Tem cor própria (violeta, fácil de trocar depois) e aparece na legenda. Sem Dano, age como Efeito.

**🔢 Custo em pontos de Crítico:** em qualquer habilidade, Custo › "Pontos de Crítico" gasta só alguns pontos da barra.

**🌅🌙 Efeitos no início / fim da rodada:** no campo "Quando" dos efeitos personalizados agora há "No início da rodada" e "No fim da rodada". Valem para as cartas equipadas e para as criaturas em campo.

O guia "Efeitos Personalizados" (Anotações) ganhou as seções 13 e 14.

## Novidades da versão 0.56.0

**📊 Painel da raça:** a página da raça mostra Vida, Armadura, Iniciativa e Capacidade em números grandes, os recursos (ex.: Baterias) e as listas com o número de entradas.

**⋯ Menus em vez de botões perigosos:** "Excluir raça/categoria" e "Excluir lista" ficaram num menu ⋯; Exportar/Importar Wiki também. Nas cartas, Duplicar e ✕ só aparecem ao passar o mouse; Editar fica sempre visível.

**🃏 Cartas mais informativas:** chips do que a entrada faz (condição, ➕ ganhar recurso, ☠️ ao eliminar), borda colorida por tag (Ataque vermelho, Defesa azul, Efeito verde), campos alinhados e sem linhas vazias, descrição em 3 linhas (clique para ver tudo), selo "rascunho" em entradas sem nome.

**📂 Listas da raça:** cabeçalho com seta, contador de entradas, botão "+ Nova entrada" pequeno no canto e lista vazia com área clicável.

**🧭 Índice:** barra fixa "Ir para" com as listas da raça, mais "Recolher tudo" e "Expandir tudo".

## Novidades da versão 0.55.0

**🗂️ Ficha em abas:** ⚔️ Combate (Vida, Atributos, mecânicas da raça, Habilidades de Combate), 🧍 Personagem (traços, listas, Origem da raça) e 🎒 Inventário (resumo com cartas e atalho para a janela completa).

**📌 Faixa fixa** sob o cabeçalho: abas + resumo ao vivo (Vida, Armadura, Crítico, Iniciativa), visível mesmo ao rolar.

**🧱 Quadros reorganizados:** Vida, Armadura, Baterias e **Crítico** ficam num quadro só; Iniciativa + Capacidade de Peso viram o quadro **Atributos**; os dois quadros têm a mesma altura (sem buracos).

**⋯ Menu de ações:** só "Editar ficha" fica à vista; Atualizar, Exportar, Importar e Remover ficam no menu "⋯".

**🧍 Cabeçalho:** retrato maior em pé, nome maior; o texto padrão da história virou dica cinza.

**🌱 Origem da raça:** as listas de escolhas da raça ficam agrupadas num quadro recolhível.

**🎨 Detalhes:** barra de peso verde → amarela (70%) → vermelha (sobrecarga); legenda de cores das cartas (Ataque, Defesa, Efeito); espaços vazios dizem "Espaço livre".

## Novidades da versão 0.54.2

**🚪 Animação de troca na Batalha.** Quando um personagem ou criatura recua, a janela dele desliza para fora (personagem para a esquerda, criatura para a direita) e a do próximo desliza para dentro. Também há a entrada animada quando outra criatura assume o lugar de uma que caiu. Quem usa "reduzir movimento" no sistema não vê a animação.

## Novidades da versão 0.54.1

**🧱 Janela da criatura igual à do personagem.** Vida + Armadura num quadro, **Crítico** (e Autodestruição) em outro quadro embaixo, e **Efeitos Ativos** num terceiro.

**📜 A tela não volta mais ao topo** ao clicar nas caixas da criatura (ou em qualquer coisa da Batalha): a rolagem fica onde estava.

**🐛 Corrigido:** quando a criatura que tinha acabado de entrar no lugar de outra (troca por Vida baixa) caía, a outra criatura ferida não entrava em combate.

## Novidades da versão 0.54.0

**➕ Ganhar recurso.** Novo tipo nos Efeitos personalizados: dá na hora Vida, Armadura (temporária), Iniciativa (temporária), Crítico, Fúria, Autodestruição ou um recurso da raça (ex.: Baterias). Aceita dado (1d4).

**☠️ Quando: "Ao eliminar um inimigo".** Toda linha de efeito tem agora o campo **Quando** (Ao usar / Ao eliminar um inimigo). Vale para qualquer carta equipada: ex. "+2 de Armadura sempre que eu eliminar um inimigo".

**💥 Crítico (5 caixas).** Todo personagem e toda criatura tem a barra de Crítico, começando vazia. Cheia, o próximo golpe com dano é crítico (dano x2) e a barra esvazia. Por enquanto enche clicando ou por "Ganhar recurso › Crítico" (o que enche sozinha ainda é decisão em aberto).

**😡 Fúria** (Ganhar recurso): +N de dano e leva N a mais, até o fim da batalha.

**💣 Autodestruição** (criaturas): na Wiki, defina Caixas e Dano. Ao encher, a criatura se sacrifica e causa o dano ao personagem em campo.

**⏱️ Relógio da batalha.** Campanhas › "Minutos por rodada" (padrão 1, de 0 a 10): cada rodada concluída avança o relógio.

**📘 Guia atualizado** em Anotações, com receitas (Vida por Armadura, sacrifício, explosivo).

## Novidades da versão 0.53.1

**✕ Cancelar na edição da Wiki.** Ao editar qualquer entrada (criatura, arma, habilidade, item…), o botão **Cancelar** fica ao lado de Concluir. Ele volta a entrada para como estava quando você começou a editar (pede confirmação se houve mudanças). Se a entrada era nova, ela é descartada.

## Novidades da versão 0.53.0

**🔰 Armadura nas criaturas (Batalha).** A janela da criatura agora tem a linha **Armadura**, igual à do seu personagem: mostra as caixas brancas ou **"Sem armadura"**. Com Armadura temporária (+2, por exemplo), aparecem 2 caixas extras, que **somem quando o efeito acaba** (ou quando a batalha termina).

**🎁 Loot dos inimigos.** Na ficha da criatura (Wikis › Perigos › Inimigos) há a seção **Recompensas**: o Butim (ouro) e uma lista de itens da Wiki que ela pode derrubar, cada um com sua chance %. Com 2 ou mais itens você escolhe: *cada item rola a própria chance* ou *no máximo 1 item* (sorteado pelas chances). Ao vencer, os itens vão para o inventário e aparecem no histórico ("Loot: … 🎁"). A ficha da criatura na Wiki mostra as recompensas.

**⚔️ Novos nomes.** "Dano causado" virou **Aumento de dano**, e "Dano recebido" virou **Redução de dano** (valor positivo = leva menos dano; negativo = vulnerabilidade). Os efeitos que você já criou foram convertidos sozinhos, mantendo o mesmo comportamento. O guia nas Anotações foi atualizado.

**🎨 Nova ficha de criatura.** Cabeçalho com imagem e três quadros (Vida, Armadura, Iniciativa); seção Recompensas; ataques em cartas com faixa colorida por tipo (vermelho, azul, verde), barra de chance e abas **Básico** e **Efeitos**. O campo da chance agora segue o tema escuro.

## Novidades da versão 0.52.0

**🧿 Minhas condições (bloco 3).** No quadro "Efeitos personalizados" há o botão **"🧿 Minhas condições…"**: crie um pacote com nome, ícone (emoji) e vários efeitos (ex.: Maldição = Dano por rodada 1 + Dano causado -1). A condição aparece na lista de tipos, no grupo "Minhas condições", e vale em qualquer arma, habilidade ou ataque de inimigo. Até 30 condições, 6 efeitos em cada.

**📘 Guia nas Anotações.** Cada campanha ganha a anotação **"Guia: Efeitos Personalizados"**, explicando em detalhe cada campo, cada tipo, a ordem das contas na batalha, receitas prontas (Fúria, Faca envenenada, Escudo de espinhos…) e dúvidas frequentes. Ela aparece uma vez só; se você apagar, não volta.

**Novo ataque:** o segundo campo padrão, abaixo de Dano, agora se chama **Tipo** (antes era Alcance). Entradas já criadas não mudam.

## Novidades da versão 0.51.0

**Efeitos personalizados — bloco 2.** Novos tipos na lista "Efeitos personalizados":
- 🌵 **Reflexo de dano:** devolve N% do dano recebido para quem atacou (direto na Vida).
- 🔮 **Barreira:** absorve N de dano antes da Armadura e da Vida, e some quando acaba.
- ✨ **Ressurreição:** quem cai volta uma vez com N de Vida, e o efeito é consumido.
- **Novos alvos:** "Em todos os inimigos" (vale ao acertar) e "Em todo o seu lado" (vale na hora de usar, inclui o próprio usuário).
- O histórico mostra: "a barreira absorveu 3", "sofre 4 de dano de reflexo", "volta com 2 de Vida! ✨".
- Valores com dado nos modificadores são rolados uma vez, na hora de aplicar.

**Correção:** o campo **Descrição** dos ataques dos inimigos aparecia todo branco; agora segue o tema escuro.

## Novidades da versão 0.50.0

**✨ Efeitos personalizados (sandbox, bloco 1).** Em armas, habilidades e nos ataques dos inimigos há uma lista **"Efeitos personalizados"** onde você monta até 6 efeitos. Cada efeito tem:
- **Tipo:** ⚔️ Dano causado (±), 🛡️ Dano recebido (±), 💚 Cura por rodada, ☠️ Dano por rodada (ignora Armadura), 🔰 Armadura temporária, 💨 Bônus de Iniciativa; ou qualquer condição (Veneno, Sono…).
- **Quem recebe:** "No alvo" (vale ao acertar) ou "Em quem usa" (vale na hora de usar, mesmo se errar; funciona também em Defesas).
- **Chance %**, **Rodadas** (0 = até o fim da batalha) e **Valor** (aceita dado, ex.: `1d4`; valor negativo reduz).
- Exemplo: Fúria = Em quem usa, Dano causado +2, 3 rodadas.
- O histórico mostra o efeito na conta: "(efeitos +2 no dano)". As cartas mostram etiquetas dos efeitos. Efeitos ativos aparecem em "Efeitos Ativos" (jogador) e perto da Vida (criatura).
- Tudo acaba no fim da batalha. A mesma condição aplicada de novo só renova a duração.

## Novidades da versão 0.49.1

**Ataques dos inimigos** (Wikis › Perigos › Inimigos):
- Cada ação agora pode ser **Ataque, Defesa ou Efeito**.
- Cada ação tem um campo de **Descrição**. Ela aparece na janela do **"?"** da carta, na Batalha, e no card do inimigo na Wiki.

## Novidades da versão 0.49.0

**🧪 Condição ao acertar** (como os status do Pokémon). Em armas e habilidades da Wiki há um novo quadro **"Condição ao acertar"**, ao lado de Efeito e Custo:
- **Condição:** Veneno 🧪, Sangramento 🩸, Queimadura 🔥, Lentidão 🐌, Paralisia ⚡ ou Sono 💤.
- **Chance %:** só a condição tem chance. O dano é rolado primeiro; depois sorteia-se a chance (100% = sempre).
- **Duração (rodadas)** e **Intensidade** (aceita dado, ex.: `1d4`).
- Veneno, Sangramento e Queimadura tiram Vida a cada rodada (ignoram a Armadura). Lentidão reduz a Iniciativa. Paralisia dá chance de perder a vez. Sono faz perder a vez até sofrer dano.
- Funciona nos dois lados: seus ataques afetam criaturas e os ataques das criaturas (editor da criatura, linha "Condição") afetam seu personagem.
- Aplicar a mesma condição de novo só renova a duração. Tudo acaba no fim da batalha.
- A carta mostra a etiqueta (ex.: "30% 🧪 Veneno"); o alvo mostra a condição e as rodadas restantes ("Efeitos Ativos" do jogador; perto da Vida da criatura).

## Novidades da versão 0.48.0

**Dados nos valores.** Em vez de um número fixo, você pode escrever uma rolagem:
- **Ataques e criaturas:** no campo **Dano** (ou **Defesa/Redução**), escreva `1d4`, `2d6+1`, `1d8-1`... Um número simples (`3`) continua valendo.
- **Itens:** no valor do efeito (Cura, Armadura, Iniciativa), por exemplo Poção Menor = `1d4`, Poção Grande = `2d4+1`.
- O dado é **rolado na hora de usar**. O histórico mostra a conta, por exemplo "Valzack usa Bola de Fogo (1d4 → 3) e causa 3 de dano" e "[2d4+1 → 7] recuperou 7 de Vida".
- Cura por rodadas com dado rola de novo a cada rodada.
- O resultado **nunca fica abaixo de 0** (por exemplo, `1d4-5` dá 0).
- As cartas mostram o dado ("DANO 1d4"). O Roubo de Vida usa a porcentagem sobre o dano que saiu no dado.
- Crítico e falha por dado máximo/mínimo ficam para depois.

## Novidades da versão 0.47.0

**Batalha com o histórico mais largo.** As filas de **Grupo** e **Criaturas** saíram das laterais e viraram fileiras horizontais no topo de cada lado, logo acima da janela do personagem e da janela da criatura. A coluna do meio ficou com o histórico, mais larga e mais alta. Em telas estreitas, as colunas se reorganizam (o histórico vai para baixo).

## Novidades da versão 0.46.0

**Inventário em cartas.**
- Cada arma ou item é uma carta com a imagem da Wiki ao fundo, a tag colorida (Ataque vermelho, Defesa azul, Efeito/Cura verde; "ItemCura" aparece como "Cura"), o nome e o peso.
- Ao passar o mouse na carta aparecem os botões **Usar**, **Equipar/Desequipar**, **⚡** (acesso rápido) e **✕**. Arma equipada ganha um brilho dourado e a etiqueta "✓ Equipada".
- Seções com contagem ("Armas e armaduras · 1", "Equipamento e itens · 3"). O "+ Da Wiki" e o "+ Item em branco" viraram cartas tracejadas no fim de cada seção.
- A **carga** agora é uma barra: verde, amarela perto do limite (80%) e vermelha quando passa.

**4 espaços de acesso rápido para itens** (cada personagem tem os seus).
- No Inventário (arraste a carta de um item com efeito até um espaço, ou use o botão ⚡), na Ficha (dentro de Habilidades de Combate) e na Batalha (embaixo das Habilidades de Combate, no lugar do botão "Usar item").
- Clicar no espaço usa o item na hora. Na Batalha usar o item gasta a vez, como antes.
- Depois de usado, o item some do inventário e **o espaço fica vazio**.
- O botão "🎒 Todos os itens" continua na Batalha para usar qualquer item.
- Só entram itens que têm efeito (Cura, Armadura, Iniciativa).

## Novidades da versão 0.45.1

- Na Batalha, "Suas ações" passou a se chamar **Habilidades de Combate**, igual à Ficha.

## Novidades da versão 0.45.0

**Formulário de entrada organizado** (Armas, Itens e listas das raças, como Habilidades de Combate):
- **Cabeça em 3 partes:** imagem grande à esquerda (com moldura e botões de trocar/remover embaixo), nome, tag, peso e descrição no meio, e a **prévia da carta** à direita. A prévia é o mesmo desenho da Batalha e muda enquanto você edita (nome, imagem, dano, borda, custos).
- **Tag em botões:** Ataque, Defesa e Efeito (a borda da carta muda na hora). O campo de tag continua aceitando outras palavras.
- **Painéis com título:** 📋 Campos, ⏳ Efeito da habilidade, 💰 Custo para usar, ✨ Efeitos ao usar (itens) e ✚ Bônus.
- **Dicas em "?":** os textos longos de ajuda viraram um "?" que explica ao passar o mouse.
- Botões "+ Campo", "+ Custo" e "+ Bônus" ficaram pequenos e alinhados à esquerda; o "✓ Concluir" fica sozinho no rodapé.

## Novidades da versão 0.44.4

**Batalha mais bonita e organizada**
- **Efeitos Ativos** subiu para a coluna da Vida (no espaço que sobrou), dando mais altura às ações.
- Criatura: a palavra "Vida" repetida saiu, e a **Iniciativa** virou um selo pequeno ("Ini 1") ao lado do nome.
- **Retrato** com moldura arredondada, borda suave e as pontas esmaecidas, para o fundo claro das imagens combinar com o tema escuro.
- **Caixas de Vida** dão um flash vermelho quando acabam de esvaziar (personagem e criatura).
- **Histórico:** nomes em negrito, dano em vermelho (ex.: "2 de dano") e cura em verde; cada rodada pode ser aberta/fechada (a mais recente fica aberta).
- **Cartas sem dano** (dano 0) não mostram "DANO 0". As ações de criatura sem dano viram cartas de **Efeito** (borda verde).

## Novidades da versão 0.44.3

- Na Batalha, o quadro grande de **Iniciativa** do personagem saiu (a Iniciativa já aparece no retrato do grupo). Na Ficha ele continua.

## Novidades da versão 0.44.2

- **Nome no topo da carta.** A palavra ATAQUE/DEFESA/EFEITO saiu do quadro; a cor da borda já indica o tipo, e o tipo aparece ao passar o mouse no "?" (janela da Wiki, com a tag) ou no nome (na Ficha).
- **Faixa do efeito ativo** ("Roubo de vida 50%") desceu para logo acima da linha da base.
- **Tipo de dano virou ícone**, ao lado do número do dano (🗡️ corte, 🏹 perfuração, 🔨 impacto, 🔥 fogo, ❄️ gelo, ⚡ elétrico, 🧪 ácido, ☠️ veneno, 🩸 sangramento, ☢️ radiação, 🧠 psíquico, 🌑 sombrio, ✨ sagrado, 🔮 arcano, 🔫 bala, 💥 explosão; 💢 para os que não têm ícone). Passe o mouse no ícone para ver o nome.
- Os outros campos (Crítico, Alcance…) viraram etiquetas pequenas, só com o valor.

## Novidades da versão 0.44.1

**Quadros de ação em pé, com a imagem ao fundo.**
- Cada habilidade/arma vira uma "carta" em pé: a imagem cadastrada na Wiki aparece ao fundo, semitransparente, com um degradê escuro embaixo para o texto ficar legível.
- Cabem **4 por fileira** quando a janela é larga; quando for estreita, passam para 2 por fileira.
- O dano agora vem escrito: **DANO 2** (ou **REDUZ 2** nas defesas), com o número em destaque, no lugar do ícone.
- Sem imagem cadastrada, o quadro usa só a cor de fundo.

## Novidades da versão 0.44.0

**Quadros de "Suas ações" mais organizados** (Batalha e "Habilidades de Combate" da Ficha):
- **Topo:** o tipo (ATAQUE / DEFESA / EFEITO) e o "?".
- **Meio:** o nome à esquerda e o dano (⚔) ou a redução (🛡) num selo à direita.
- **Base:** os custos como etiquetas e o contador ⏳ à direita.
- **Cor da borda:** vermelha para Ataque, azul para Defesa e **verde para a tag Efeito**. Uma habilidade com a tag Efeito entra nos espaços de combate; se não tiver Dano, só liga o efeito.
- **Habilidade sem poder pagar:** o quadro fica cinza e o motivo aparece escrito ("Energia insuficiente", "Em recarga: 2 rodadas").
- **Efeito ligado:** uma faixa mostra o tipo do efeito (ex.: "Roubo de vida 50%") junto do contador e do brilho.

## Novidades da versão 0.43.2

- **Fichas acompanham a Wiki sozinhas.** Ao abrir a Ficha ou a Batalha, o programa já puxa da Wiki as mudanças (dano de armas, habilidades, itens…). Não precisa mais excluir e recriar o personagem; o botão "Atualizar ficha" continua existindo.
- **Contador ⏳ no canto inferior direito** do quadro da habilidade na Batalha.
- **Novo quadro "Efeitos Ativos"** na Batalha, embaixo de "Suas ações", com os efeitos em andamento e as rodadas que faltam. O texto saiu de baixo da Iniciativa (na Batalha).

## Novidades da versão 0.43.1

- Corrigido: aparecia a palavra "null" embaixo de "Efeito da habilidade" nas entradas da Wiki.
- Os custos funcionam também nas entradas das listas da raça (ex.: Habilidades de Combate, Implantes): é só usar **+ Custo** na entrada.

## Novidades da versão 0.43.0

**Custo das habilidades.** Em Wiki > Registro de Equipamentos > Armas (e habilidades de raça) há o campo **Custo para usar** com o botão **+ Custo**. Tipos:

- ⚡ **Recurso da raça** — gasta caixinhas de um recurso (Energia, Baterias…).
- 🧠 **Estresse** — enche caixinhas; não pode passar do limite.
- ❤ **Vida** — paga com Vida, mas nunca te mata (fica indisponível se a Vida for baixa).
- 🛡 **Armadura** — gasta caixas de Armadura.
- ⏳ **Recarga** — depois de usar, fica bloqueada por N rodadas.
- ● **Usos por batalha** — só N vezes por batalha.
- 🎒 **Item consumido** — gasta um item do Equipamento (pelo nome).
- 💰 **Moeda** — paga com o dinheiro do personagem.

No quadro "Habilidades de Combate" cada custo aparece como uma etiqueta; se não der para pagar, o quadro fica cinza e o motivo aparece ao passar o mouse. Na Batalha o custo é pago ao usar a habilidade.

**Recursos da raça.** Em Wiki > Raças há **Recursos da raça** (com atalhos **+ Sanidade** e **+ Estresse**). Cada recurso vira uma trilha na ficha, com cor, número de caixas, modo (gasta ou enche) e regra de recuperação: ao descansar (botão +8h), no fim da batalha, 1 por rodada, ou nunca.
Atenção: fichas já criadas só recebem os recursos se você escolher a raça de novo.

## Novidades da versão 0.42.0

**Habilidades com efeito e contadores.** Nas entradas de **Armas** e nas listas da raça (ex.: Pele Rubra) há o campo **"Efeito da habilidade"**:

- **Roubar vida (% do dano em Vida)** ou **Curar por rodada**, com o número de **contadores** (rodadas). Se a descrição tiver "[4 contadores]", a duração já vem preenchida.
- Na **Batalha**, usar a habilidade liga o efeito já naquele golpe. Enquanto dura, o quadro da habilidade **brilha** (rosa no roubo de vida, verde na cura) e mostra **⏳ 4**, descendo a cada rodada; na última rodada o brilho acelera.
- Roubo de vida: o inimigo perde 4 de Vida e você recupera 50% disso = 2 (arredonda para baixo). Vale para todos os seus ataques enquanto o efeito durar. O log da batalha e o chip de efeitos da Ficha mostram o que está ativo.

## Novidades da versão 0.41.1

- Ficha em branco (ou sem raça): **Capacidade de Peso e Iniciativa também começam em 0**; quem dá esses valores é a raça.
- O quadro **Combate** da Ficha agora se chama **Habilidades de Combate**.

## Novidades da versão 0.41.0

**Etapas da criação do personagem.** Em Wikis > Raças, a página de cada raça ganhou **"Etapas da criação do personagem"**:

- cada etapa tem nome, de onde vêm as opções (uma lista da raça, a Profissão ou uma categoria como Armas), mínimo e máximo de escolhas e um texto de ajuda;
- mude a ordem com ↑ ↓, crie com **+ Etapa** e remova com ✕;
- **Compartilhar com outras raças** guarda a etapa numa biblioteca; em outra raça use **+ Etapa compartilhada**. Mudar uma etapa compartilhada muda em todas as raças que a usam ("Deixar só desta raça" desfaz);
- **Restaurar padrão** volta à ordem de antes (obrigatórias, opcionais, Profissão). Raças que você não mexer continuam funcionando como sempre.

**Assistente ao escolher a raça:** "Etapa 2 de 5", com **Voltar**, **Avançar**, **Pular** (quando pode), **🎲 Sortear** e um **resumo** antes de confirmar. Etapas com várias escolhas (ex.: até 2 traços) já funcionam. Itens de uma etapa "categoria" (ex.: uma arma inicial) entram na ficha e saem junto com a raça.

## Novidades da versão 0.40.0

- **Ficha em branco sem Vida e sem Armadura:** em vez de 3 caixas de cada, aparecem as mensagens "Sem vida" e "Sem armadura". Quem dá esses valores é a raça.
- **Nova opção na raça (Wiki):** "Armadura (caixas)", junto de Vida, Capacidade de Peso e Iniciativa. Ao escolher a raça a ficha ganha essas caixas; ao tirar a raça elas saem. O botão de atualizar a ficha também acompanha mudanças nesse valor.
- **Renomear a campanha:** além do nome no topo da janela, há o campo "Nome desta campanha" em **Campanhas**.

## Novidades da versão 0.39.0

**Salvar e carregar a campanha inteira.** Em **Campanhas** (topo) há dois botões novos:

- **Exportar esta campanha:** gera um único arquivo `.campanha.json` com tudo (fichas, Wiki, Mapa, Diário, Missões, configurações).
- **Importar campanha:** lê esse arquivo e cria uma campanha **nova** ao lado das suas; nenhuma é sobrescrita. Arquivos de versões antigas do programa são atualizados na importação.

Serve para guardar versões ("antes do capítulo 2"), levar para outro computador ou compartilhar. Seus dados normais continuam em `Documentos/RPG Solo` e sobrevivem às atualizações do programa.

## Novidades da versão 0.38.1

Na Wiki ficou só a barra de endereço (Wikis › Registro de Viagens › Externos). O link antigo "‹ Registro de Viagens" foi removido.

## Novidades da versão 0.38.0

**Registro de Viagens por tipo de local.** Ao clicar em "+ Nova categoria" aparece um menu:

- **Externo** — área aberta que aparece no Mapa (praças, ruas, avenidas, cavernas…). Pode ser marcado como **zona** (caixa "Este local é uma zona"): agrupa outros locais, e a cor e o efeito dela valem para eles.
- **Comércio** (antigo Pontos de Interesse) — lojas, lanchonetes… Ficam dentro de um Externo.
- **Interno** — residências, galpões, becos… Ficam dentro de um Externo **ou de um Comércio**.

Categorias antigas continuam funcionando; as que se chamam Externo, Comércio ou Interno já são reconhecidas. O tipo pode ser trocado na página da categoria. No Mapa só entram locais Externos.

**Nova janela do local:**
- faixa com a imagem, o efeito do hexágono por cima e etiquetas (tipo, tag, zona, hora do dia; a imagem escurece à noite);
- caminho clicável (Avenida › Praça) para voltar vários níveis;
- abas com contagem: 🏪 Comércio · 🚪 Interno · 📍 Locais · 👥 Quem está aqui;
- cards com imagem, Aberto/Fechado ("abre às 18:00") e selo ❗ de missão disponível (📖 em andamento);
- num Comércio há botões "Entrar" para os Internos dele.

**Quem está aqui:** na Wiki, em Personagens, o novo campo "Onde costuma estar" liga o personagem a um local. Os donos dos comércios também aparecem.


## Novidades da versão 0.37.0

Abra **Campanhas** no topo: agora há três blocos de configuração para a campanha aberta.

- **Raças / origem:** liga ou desliga as raças e muda o nome (ex.: "Origem"). Desligado, some da Ficha, da Batalha e da Wiki. O tema **Cyberpunk** já nasce com as raças desligadas.
- **Vocabulário:** troca as palavras Vila/Bairro/Ponto de interesse (no cyberpunk: Distrito, Setor). Vale para a Wiki, o Mapa e as janelas de local.
- **Terrenos do Mapa:** nome e horas de cada terreno. O cyberpunk tem os seus (Terra devastada, Ruínas urbanas, Mata mutante, Canal tóxico, Zona radioativa, Esgotos, Escombros). Eventos por terreno e o botão direito do Mapa usam esses nomes.
- **Novos efeitos de hexágono** (campo "Efeito do hexágono" do local): **Chuva ácida**, **Contador Geiger (radiação)** e **Neblina**.

Campanhas criadas antes continuam iguais (fantasia). Os nomes das suas categorias na Wiki você renomeia lá mesmo.


## Novidades da versão 0.36.0

**Tipo das entradas por categoria (Registro de Viagens).** Agora cada categoria diz o que suas entradas *são*, em vez de o programa adivinhar pelo nome:

- **Lugar** (vila, praça…): tem a lista "+ Ponto de interesse".
- **Ponto de interesse** (loja, lanchinho, serviço…): dono, venda, compra, horário, missão.
- **Bairro / zona** e **Comum**.

Para mudar, abra a categoria e use "Tipo das entradas desta categoria". Categorias novas (como **Praças**) já nascem como *Lugar*.

**Lugares dentro de lugares.** Uma Vila pode ter uma Praça, e a Praça pode ter Lanchinho, Café, lojas… No Mapa, clique na vila → escolha a praça → escolha o ponto. O botão **‹ Voltar** retorna um nível.


## Como abrir (primeira vez)

1. Instale o **Node.js** (versão LTS) em https://nodejs.org — é só avançar até o fim. Isso é feito uma única vez.
2. Descompacte esta pasta onde quiser.
3. **Windows:** dê dois cliques em `Iniciar.bat`. Na primeira vez ele baixa o necessário (alguns minutos) e depois abre o programa. Nas próximas vezes abre direto.
   **Mac/Linux:** abra o Terminal nesta pasta e rode `chmod +x iniciar.sh` e depois `./iniciar.sh`.

> Se abrir uma janela preta com erro vermelho, copie o texto e me mande.

## Onde ficam os seus dados

Tudo é salvo automaticamente em **Documentos/RPG Solo/campanha.json** (o botão "Pasta de dados" no topo abre essa pasta). O programa também guarda `campanha.backup.json`, uma cópia da última vez que você abriu.

## Mapa de pastas do projeto

```
rpg-solo-vtt/                  <- pasta raiz do programa
├── Iniciar.bat                <- abre o programa (Windows)
├── iniciar.sh                 <- abre o programa (Mac/Linux)
├── LEIA-ME.md                 <- este arquivo
├── package.json               <- lista do que o programa precisa (Electron)
├── main.js                    <- cria a janela e salva/lê arquivos
├── preload.js                 <- ponte segura entre a janela e o main.js
└── src/                       <- tudo o que você VÊ na tela
    ├── index.html             <- a página única do programa
    ├── css/
    │   └── estilo.css         <- cores e aparência (as cores ficam no topo, em :root)
    └── js/
        ├── ui.js              <- ferramentas comuns (janelas de confirmação, avisos…)
        ├── store.js           <- salvar / carregar / exportar / importar
        ├── blocos.js          <- OS TIPOS DE BLOCO da ficha (trilha, perícias, defesa…)
        ├── modelo.js          <- ficha em branco e a ficha de teste do Valzack
        ├── ficha.js           <- monta a ficha na tela
        └── app.js             <- janela principal: topo, menu, grupo de 4, telas
```

## Como a ficha funciona

A ficha é uma **lista de blocos**, como peças de montar. Clique em **✎ Editar ficha** para:

- mudar título e etiqueta de cada bloco;
- mover (‹ ›), mudar a largura (⅓ ½ ⅔ Total) ou remover (✕) um bloco;
- **+ Adicionar bloco** no fim da página.

Tipos de bloco: **Trilha de caixas** (Vida, Baterias, Fome… com cor e quantidade que você define), **Perícias**, **Defesa**, **Ataques**, **Lista** (habilidades, equipamento), **Texto livre** e **Contador**.

Fora do modo de edição os valores continuam editáveis direto (marcar caixas, mudar o valor de uma perícia, escrever notas).

### O que é automático

- **Defesa** = valor da perícia escolhida + bônus. Se você muda Atletismo de `d2` para `d3`, o Bloqueio atualiza sozinho.
- **Ataques** mostram a **Taxa de Acerto**: a perícia usada no Teste de Acerto e seu valor atual (ex.: `Taxa de Acerto: Destreza d-1`).
- **Perícias** têm botões − e + que andam pela escala d-15 … d0 … d15.
- Se você **renomeia** uma perícia, as Defesas e Ataques ligados a ela acompanham o novo nome.
- Trilhas marcadas como "Mostrar no cartão do grupo" aparecem como mini-barras no cartão do personagem, no topo.

### Grupo

Até 4 membros no topo. Clique em um cartão para abrir a ficha dele. Cada ficha pode ser **exportada** para um arquivo `.json` (e importada de volta) para backup ou para reaproveitar em outra campanha.

## Wiki (novo na 0.3)

Menu **Wikis**: seções > categorias > entradas. Já vem com:

- **Ataques** — categoria *Armas* (Corrente Serpentina).
- **Raças** — categoria *Mecanoide*, que traz a lista **Implantes Cibernéticos** (Braço Chamuscado).
- **Vantagens e Desvantagens** — categoria com o mesmo nome, vazia.
- **Habilidades** — seção vazia, sem categorias ainda.
- **Perigos** (novo na 0.5) — categoria *Inimigos*, onde ficam as fichas das criaturas.

No menu da esquerda as seções são **recolhíveis**: clique no nome (ex.: Ataques) para abrir e ver as categorias; clique de novo para recolher.

Você cria, edita e exclui seções, categorias e entradas direto na tela. Uma categoria **restrita** só pode ser usada por raças que a permitirem (marque isso na entrada da raça).

Na ficha, os botões **+ Adicionar da Wiki** (Ataques, Implantes, Vantagens, Desvantagens, Habilidades) copiam a entrada para a ficha. A cópia é independente: mudar a Wiki depois não altera fichas que já usaram a entrada. O botão **Escolher raça** fica sob o nome do personagem. No modo "Editar ficha", cada bloco de lista/ataques deixa escolher de qual seção e categoria da Wiki ele puxa.

## Balões informativos

Palavras do glossário aparecem sublinhadas em dourado nos ataques (ficha e Wiki); passe o mouse para ver a descrição. Na ficha, clique no valor para editá-lo. Hoje existe **Sangramento**. Para criar outros, edite `src/js/glossario.js` (copie o bloco de Sangramento e mude o termo e a descrição) ou me peça.

## Vida calculada (novo na 0.4)

Quando o bloco de Vida está com **"Total calculado pela Vida"** (modo Editar ficha), o número de caixas é:

> Resistência + Imunidade + Bônus de Vida

Exemplo: Resistência d2 + Imunidade d2 + Bônus de Vida d1 = **5 caixas**. Passe o mouse sobre o título "Vida" ou sobre o contador (5/5) para ver o balão **Bônus na Vida** com a conta e de onde vem cada bônus.

O que conta como **Bônus de Vida** (soma tudo, sempre com o valor atual):

- um **campo** chamado "Bônus de Vida" dentro de qualquer item (ex.: em Equipamento, item "Armadura", botão **+ campo**, valor `+1`);
- um bloco **Contador** com o título "Bônus de Vida";
- uma **perícia** chamada "Bônus de Vida".

Ao ganhar bônus, aparece uma caixa nova já marcada. Ao perdê-lo (tirar a armadura, por exemplo), uma caixa marcada some, então equipar e desequipar volta ao ponto de antes. Se a conta der negativa, a Vida fica com 0 caixas. Valores aceitos: `+1`, `1`, `d1`, `d-1`.

Resistência (d3 no Valzack) agora é uma perícia. Em saves antigos ela é adicionada logo depois de Imunidade.

## Armadura (novo na 0.4.1)

Ao lado da Vida há a trilha **Armadura**, com 3 caixas brancas desmarcadas. Clicar numa caixa marca/desmarca. Os botões **−** e **+** diminuem e aumentam a *quantidade* de caixas. O balão "Bônus na Vida" aparece só ao passar o mouse sobre a palavra **Vida**. Em "Editar ficha", a opção "Mostrar Armadura ao lado" liga ou desliga isso em qualquer trilha.

## Perigos e criaturas (novo na 0.5.0)

Em **Wikis > Perigos > Inimigos** cada entrada é a ficha de uma criatura: **imagem**, **Vida** (quantidade de caixas), **Perícias** (com − e +) e **Ataques**. Cada ataque tem um **dado** (d1, d2…): o dado rolado escolhe qual ataque a criatura usa (tirou d1 = Garra Fossilizada, tirou d2 = Cuspe Lamacento). Clique em **✎ Editar** para mudar tudo, inclusive **Carregar imagem**. A primeira criatura já vem cadastrada com o nome provisório "Criatura sem nome": é só renomear.

### Onde ficam as imagens

Por enquanto as imagens (retrato do personagem, criaturas) são reduzidas e guardadas **dentro do próprio `campanha.json`** (Documentos/RPG Solo), então ficam junto do save e do backup. Para imagens grandes (mapas, por exemplo) vamos usar uma pasta `imagens` ao lado do save.

## Ficha padrão, raça e Bônus de Perícia (novo na 0.6.0)

- **Ficha em branco** agora é a sua ficha inicial: Vida + Armadura, Vantagens, Desvantagens, 16 Perícias em d0, Defesa, Ataque, Habilidades e Equipamento. Baterias e Implantes **não** estão nela.
- **Raça traz blocos:** ver a seção "Raça na ficha (0.7.0)" abaixo.
- **Implantes Cibernéticos** é uma *lista* dentro da categoria Mecanoide (Wiki > Raças > Mecanoide). Você cria outras listas com **+ Nova lista** e, no modo Editar ficha, escolhe de qual lista o bloco puxa.
- **Bônus de Perícia:** qualquer entrada (fora raças e criaturas) pode ter pontos de perícia. Na Wiki use **+ Bônus de Perícia** ao editar. Ao adicionar o item na ficha, os pontos **entram nas Perícias** (e a Vida acompanha); ao remover o item, saem. Passe o mouse em "Bônus de Perícia" para ver o balão. O Braço Chamuscado dá +1 Imunidade, −1 Destreza, −1 Pontaria e +1 Resistência.
- As caixas de Vida da criatura na Wiki agora aparecem marcadas.

## Raça na ficha e botão Bônus (novo na 0.7.0)

- **Escolher raça (Mecanoide):** abre a lista de Implantes Cibernéticos para você escolher **um**. Depois a ficha ganha **Baterias** e a área **Implantes Cibernéticos** já com o implante escolhido (só cabe um; para trocar, remova o atual). Em seguida aparece o aviso **"Pontos de perícia da Raça Mecanoide Adicionados"** com a lista: +1 Imunidade, −1 Destreza, −1 Pontaria, +1 Resistência. Se você cancelar a escolha do implante, a raça não é aplicada.
- **Os pontos de perícia SOMAM:** a raça Mecanoide dá +1 Imunidade, −1 Destreza, −1 Pontaria e +1 Resistência, e o Braço Chamuscado dá os mesmos pontos de novo. Resultado na ficha: Imunidade +2, Destreza −2, Pontaria −2, Resistência +2. No botão Bônus de cada perícia aparece uma linha por origem ("+1 Bônus da Raça Mecanoide", "+1 Bônus de Braço Mecanoide") e o total. O nome "Braço Mecanoide" é um campo da entrada na Wiki ("Nome da origem no botão Bônus"). Na Wiki, as entradas da raça e do implante mostram "Bônus de Perícia" com o balão dos pontos.
- **Botão Bônus** sob cada perícia: mostra cada bônus daquela perícia e a origem (ex.: "+1 Bônus da Raça Mecanoide", "−1 Bônus de Braço Chamuscado") e o total. Itens da Wiki que têm Bônus de Perícia também aparecem ali.
- **Tirar ou trocar a raça** remove tudo que ela trouxe: os blocos (Baterias, Implantes Cibernéticos com o implante escolhido) e os pontos de perícia, que voltam ao valor anterior. Antes de remover o programa pergunta, listando o que vai sair.
- Qualquer raça, implante ou item da Wiki pode dar pontos: use **+ Bônus de Perícia** na entrada dele.

## Raças com imagem, Wiki reorganizada e tabela de pontos (novo na 0.8.0)

- **Cada raça é uma "pasta" própria** dentro de Wikis > Raças (Mecanoide, Elfo…). Use **+ Nova raça** na tela da seção Raças: ela cria a raça já com uma lista vazia ("Mecânicas da raça"). Dentro de cada raça você tem a página da raça (imagem, descrição, Bônus de Perícia) e as **listas** dela: **+ Nova lista** cria outras (Implantes Cibernéticos, Mecânicas…) e **+ Nova entrada** adiciona itens a cada lista. Raças que tinham ficado *dentro* de outra (ex.: Elfo dentro de Mecanoide) são separadas sozinhas ao abrir o programa.
- **Imagens** nas raças e nos itens das listas (como os implantes): ao editar, **Carregar imagem**. Elas aparecem só na Wiki e nas janelas de escolha (escolher raça, escolher implante), nunca na ficha.
- **Aviso dos pontos de perícia** agora é uma **tabela**: uma linha por perícia, uma coluna para cada origem (Raça Mecanoide, o implante…) e a coluna **Total**.
- **0.8.1:** na Wiki o Bônus de Perícia aparece **aberto**, como etiquetas (+1 Imunidade, −1 Destreza…), sem balão que possa ser cortado; na ficha continua o balão. Os cards de raça ficaram maiores, com a imagem inteira. As raças não aparecem mais sob "Raças" na árvore da esquerda: elas são vistas na janela central.
- **0.8.2:** as imagens das raças e dos implantes aparecem **inteiras**, sem cortar (pensadas para imagens verticais). Nos cards de implantes a imagem fica ao lado das informações.

## Traços da raça e Pontos de Sorte (novo na 0.9.0)

- **Wiki > Raças > Mecanoide** agora tem, de cima para baixo: a página **Mecanoide**, a janela **Traços** (duas colunas: **Traços Positivos** e **Traços Negativos**) e a janela **Implantes Cibernéticos**. O título "Listas da raça" foi removido.
- **Traços iniciais:** Positivos: *Aprendiz de Mecânico* (+1 Mecânica) e *Bateria Improvisada* (+1 Bateria). Negativos: *Pane no Mecanismo* (−1 Sorte). Para criar mais, use **+ Nova entrada** na coluna e **+ Bônus de Perícia**.
- **Na ficha:** ao escolher a raça Mecanoide, a ficha ganha os blocos **Traços Positivos** e **Traços Negativos**. Use **+ Adicionar da Wiki** neles; o bônus do traço é aplicado sozinho e aparece no botão **Bônus** (ex.: "+1 Bônus de Aprendiz de Mecânico"). Remover o traço desfaz o bônus; tirar a raça remove tudo.
- **Pontos de Sorte:** contador logo depois de **Vida**, começa em 0, pode ficar negativo. Você aumenta/diminui à mão (recompensas por interpretação, missões…) e itens, traços ou raças da Wiki podem somar ou tirar pontos pelo Bônus. O botão Bônus aparece nesse contador (e em Baterias) quando há bônus.
- Nomes aceitos no Bônus: perícia, trilha (ex.: "Bateria" = Baterias) e contador (ex.: "Sorte" = Pontos de Sorte).
- Saves antigos ganham os Pontos de Sorte e os grupos de Traços sozinhos. Quem já está com a raça Mecanoide na ficha precisa **Trocar raça** (ou tirar e escolher de novo) para receber os blocos de Traços.
- **0.9.1:** os traços fazem parte da criação do personagem e são **opcionais**: no máximo **um positivo e um negativo**. Os dois blocos (Traços Positivos | Traços Negativos, lado a lado, etiqueta "Opcional · 1") ficam **logo abaixo das Perícias**. Com um traço escolhido, "+ Adicionar da Wiki" fica bloqueado; remova o traço (✕) para trocar. Saves antigos são ajustados sozinhos.
- **0.9.2:** ao **escolher a raça**, depois do implante o programa abre a escolha do **Traço Positivo** e em seguida a do **Traço Negativo**. Cada janela tem **Ignorar** (a ficha sai sem aquele traço; dá para escolher depois pelo bloco) e **Cancelar** (desiste da raça). Os bônus dos traços entram sozinhos e aparecem na tabela de pontos adicionados. O **balão do botão Bônus** em Pontos de Sorte e em Baterias não abria direito: corrigido.

## Cor da Vida por raça, Armadura embaixo e ajustes (novo na 0.10.0)

- **Cor das caixas de Vida por raça:** em Wikis > Raças > (a raça) > Editar existe **Cor das caixas de Vida**. Ao escolher a raça, as caixas ficam nessa cor; ao tirar a raça, voltam à cor anterior. A raça **Devorak** já vem em **vinho**. O botão **Padrão** tira a cor própria.
- **Armadura sempre embaixo da Vida**, dentro do mesmo quadro, em todas as fichas (com muitas caixas de Vida ela não é mais empurrada para o lado).
- **"Taxa de Acerto" agora é "Perícia Chave"** (ficha, Wiki e formulário).
- A palavra **Saúde** sobre a Vida foi removida (também das fichas antigas).
- **Nome das listas da raça segue a Wiki:** ao renomear uma lista (ex.: "Implantes Cibernéticos" → "Implantes Cibernéticos de Ataque"), o bloco que a raça traz para a ficha ganha o mesmo nome, nas fichas novas e nas já criadas. Saves antigos são acertados ao abrir.
- **0.10.1:** corrigido o texto **"null"** que aparecia embaixo das caixas de Baterias (e de outras trilhas sem Armadura), e dentro de blocos sem botão "Adicionar da Wiki". Era um erro de desenho da tela (da 0.10.0), sem relação com traços ou limite de bateria. O bônus de Baterias continua somando caixas na ficha, com a origem no balão do botão **Bônus**.

## Listas da raça, tags, peso e Armas (novo na 0.11.0)

- **Listas da raça viram escolhas:** ao escolher qualquer raça, o programa abre **todas as listas** dela (ex.: Devorak > Controle Rubro) para você escolher uma entrada, ou **Ignorar**. Vale para as raças que você criar daqui para frente: basta criar a lista em Wikis > Raças > (raça) > + Nova lista. O escolhido aparece na ficha num bloco com o nome da lista, logo abaixo das Perícias, e o bônus entra sozinho.
- **Tag nas entradas:** ao editar uma entrada de lista há o campo **Tag** ao lado de Perícia Chave (sugestões: Ataque, Arma, Implante, Habilidade…; você pode escrever outra). A tag aparece no cartão da Wiki, na janela de escolha e na ficha.
- **Peso:** o campo **Peso** (kg) existe em toda entrada. Na ficha, o novo bloco **Capacidade de Peso** soma o peso dos itens e mostra "carga / capacidade", uma barra e o aviso (ainda cabem X kg / sobrecarregado). A **capacidade máxima** começa em 10 e você edita direto no bloco. Bônus também podem mexer nela (use "Capacidade" ou "Capacidade de Peso" no Bônus de Perícia). Em modo edição da ficha você ajusta o peso de cada item.
- **Seção Armas:** a seção "Ataques" virou **Armas** e abre direto na lista de armas. **Imagem** agora pode ser colocada em qualquer entrada da Wiki (aparece na Wiki e nas janelas de escolha, não na ficha).
- **Balão do Bônus** sem título: cada linha mostra o valor numa etiqueta colorida (verde/vermelho) e a origem ao lado; com mais de um bônus aparece o Total.
- **Removidos** da ficha e da Wiki: Vantagens, Desvantagens e Habilidades (saves antigos são limpos ao abrir; o que havia nessas listas é descartado).
- **0.11.1:** a **capacidade de peso é o valor da perícia Resistência** (Resistência d3 = capacidade 3; subiu para d4, capacidade 4; bônus de raça/itens em Resistência contam). O bloco mostra "carga / capacidade", a barra e a regra usada. O campo "Extra fixo" (modo edição, ou um Bônus com o nome "Capacidade") soma um valor à parte. Tirei o "kg": os pesos são só números, na unidade que você escolher.

## Ficha reorganizada: quadros, Inventário e Combate (novo na 0.12.0)

- **Vida** agora reúne no mesmo quadro: Vida, **Armadura** e, embaixo, **Baterias** (quando a raça traz). O botão Bônus de Baterias fica ali.
- **Pontos de Sorte** (sem a palavra "Recompensas") divide o quadro com **Capacidade de Peso**.
- **Traços:** um quadro só, com **Positivos** e **Negativos** lado a lado. Sem "+ campo" e sem item em branco: os traços só entram pela Wiki (botão "+ Adicionar da Wiki"); o ✕ tira o traço para trocar.
- **Combate:** quadro com as **armas equipadas** e a **Defesa** (Bloqueio e Esquiva).
- **Inventário:** botão **Inventário** em Capacidade de Peso abre uma janela com **Armas** (adicione da Wiki com "+ Adicionar arma da Wiki" e use **Equipar** para colocá-la em Combate), e **Equipamento e itens** (itens em branco com nome e peso). A carga soma o peso de tudo que está no inventário, equipado ou não. Implantes e traços não pesam. Os itens de Equipamento saem da grade da ficha e ficam só nessa janela.
- **Wiki manda:** itens que vieram da Wiki (armas, implantes, traços, listas da raça) não podem ser editados na ficha (nome, descrição, campos, valores): só pela Wiki. Itens em branco do Equipamento continuam editáveis.
- Saves antigos: as armas que já estavam na ficha ficam equipadas.
- **0.12.1:** na Wiki, ao editar uma entrada, cada campo (Dano, Alcance, Crítico…) tem os botões **↑** e **↓** para mudar a ordem; o cartão e a ficha seguem essa ordem. Na ficha, tag e peso ganharam espaço e uma linha separando o **Bônus de Perícia**.

## Imagens na ficha e Inventário da equipe (novo na 0.13.0)

- **Imagens dos itens na ficha:** a imagem que você coloca numa entrada da Wiki (arma, implante, traço, item de lista da raça…) agora aparece ao lado do item na ficha. A ficha lê a imagem direto da Wiki, então trocar a imagem na Wiki atualiza a ficha. Itens em branco (sem Wiki) não têm imagem.
- **Bônus de Perícia na Wiki** ganhou **↑ / ↓** para mudar a ordem.
- **Balão do Bônus de Pontos de Sorte** agora fica logo embaixo do contador de Sorte (não mais embaixo do botão Inventário). Capacidade de Peso tem o seu próprio botão Bônus.
- **Inventário (menu lateral, entre Ficha e Wikis):** uma **tira horizontal para cada personagem do grupo**, só com as imagens dos itens (armas e equipamento) e o nome centralizado no topo da imagem. Clicar numa imagem abre uma janela com as informações do item (tag, Perícia Chave, peso, campos, descrição, bônus e se a arma está equipada). Cada tira mostra a carga do personagem e o botão **Gerenciar itens** (o mesmo Inventário da ficha: adicionar armas da Wiki, equipar, itens em branco).

## Inimigos em card, Atualizar ficha e Anotações (novo na 0.14.0)

- **Inimigos da Wiki** agora aparecem como **card grande**, no mesmo estilo das Raças: imagem ampliada, nome, Vida, **Armadura logo abaixo da Vida**, Perícias e todos os Ataques.
- **⟳ Atualizar ficha** (no topo da ficha): puxa da Wiki os valores mais novos dos itens, bônus, peso, tags, bônus da raça, cor da Vida e nomes de quadros. Um aviso no **canto inferior direito** da tela lista o que mudou. Se nada mudou, aparece "A ficha já está igual à Wiki". Itens apagados da Wiki continuam na ficha.
- **Anotações**: novo menu lateral logo abaixo de Mapa. Lista à esquerda (com busca e "+ Nova anotação"), editor à direita com título e texto. Salva sozinho, dentro do arquivo da campanha.

## Aba Batalha e Iniciativa (novo na 0.15.0)

- **Segunda coluna de menus**, ao lado da principal, com o item **Batalha** (cabem outros itens de jogo no futuro).
- A tela é dividida ao meio. **Esquerda: o grupo. Direita: as criaturas.** Entre os dois fica o botão **Atacar**.
- **Retratos enfileirados** no topo de cada lado, ordenados pela **Destreza** (Iniciativa): no grupo, quem tem mais Destreza fica **mais à direita**; nas criaturas, quem tem mais Destreza fica **mais à esquerda**. Empate: maior Sorte; depois um sorteio guardado.
- Clique num retrato para escolher quem aparece na janela de combate. Nas criaturas, **+ Criatura** traz inimigos da Wiki (Perigos › Inimigos); dá para ter vários, e a Vida/Armadura de cada um é marcada ali.
- **Janela do personagem:** imagem completa, Vida, Armadura, Baterias, mecânica da raça (ex.: Controle Rubro), Combate (arma equipada, Bloqueio e Esquiva) e Pontos de Sorte.
- **Janela da criatura:** imagem completa, Vida, Armadura, Perícias e todos os Ataques.
- (Substituído na 0.16.0) O botão **Atacar ainda não faz nada** (só avisa "Em breve"): as regras de rolagem serão definidas depois. O motor de ataque já está escrito em `src/js/batalha.js` e fica desligado (`ATAQUE_ATIVO = false`).
- A perícia **Sorte** e a **Perícia Chave** das criaturas fazem parte desta versão. Save versão 20.

## Combate por turnos (novo na 0.16.0)

- **Bloqueio e Esquiva saíram da ficha.** O quadro **Combate** agora tem **4 espaços (2x2)** de ataques e/ou defesas.
- **De onde vêm os espaços:** o ataque/defesa que a **raça** dá + as **armas e escudos equipados** no Inventário (máximo 4 no total). Na Wiki, use a **tag "Ataque" ou "Defesa"** na entrada. **Ataque** usa o campo **Dano**; **Defesa** usa o campo **Defesa** (quanto de dano reduz), ex.: `Defesa: 1`.
- **Batalha:** as filas de retratos ficaram **na vertical** (grupo à esquerda do personagem em batalha; criaturas à direita da criatura em batalha), por Destreza (maior no topo). No meio fica o **histórico da batalha**.
- **Como funciona:** clique num ataque ou defesa seu e o combate começa. Quem tem a maior Iniciativa age primeiro; depois o outro. A defesa reduz o dano do ataque recebido **na mesma rodada**. O dano gasta primeiro a **Armadura**, depois a **Vida**. O combate segue até a Vida de um lado zerar.
- **Criaturas (Wiki):** até **4 ações**, cada uma **Ataque ou Defesa** com sua **chance %** (a criatura sorteia pela chance; a soma ideal é 100%).
- **Trocar de personagem:** clique em outro personagem da fila. Você **perde a vez** e a criatura ataca quem entrou. A criatura também troca sozinha, às vezes, quando está com a Vida baixa; nesse caso o seu ataque acerta quem entrou.
- **Quem cai** (Vida 0) fica em **preto e branco piscando em vermelho**. Se o seu personagem cair, troque de personagem. Se a criatura cair, entra a próxima da fila.
- Fichas antigas: o Bloqueio/Esquiva é removido sozinho e as armas equipadas passam a respeitar o limite de 4. Save versão 21.

## Batalha: "?" nas ações e animação do ataque (novo na 0.17.0)

- A janela **Implantes Cibernéticos** não aparece mais na Batalha: os implantes já estão em **Suas ações**.
- Cada ataque/defesa (seus e da criatura) tem um **"?"** no canto superior direito. Passe o mouse (ou clique/Tab) e abre a **janela do item**, igual à entrada da Wiki: imagem, tag, Perícia Chave, peso, campos, bônus e descrição. Para as ações da criatura, mostra a imagem da criatura, a Perícia Chave, os campos e a chance.
- **O ataque agora acontece em sequência**, não ao mesmo tempo. Cada ataque leva **2 segundos**: (1) a imagem do atacante **cresce, avança um pouco e volta**; (2) o golpe acerta, a Vida cai e a imagem do alvo **treme, pisca em vermelho** e mostra o **número do dano** subindo (branco se foi na Armadura). A **defesa** faz a imagem brilhar em azul. O histórico escreve cada linha no momento do golpe.
- Durante a animação os botões ficam travados. Se o seu sistema estiver configurado para "reduzir movimento", os efeitos são pulados (as rodadas ficam rápidas).

## Batalha na barra lateral, Sorte sob a imagem e anel de vida (novo na 0.18.0)

- **Batalha** voltou para a barra lateral principal (Ficha, Inventário, Wikis, Mapa, Anotações, Batalha). A segunda coluna de menus foi removida.
- Os cartões do grupo e o **"+ Adicionar membro"** no topo agora aparecem **só na Ficha**.
- Na Batalha, **Pontos de Sorte** fica embaixo da imagem do personagem e a **Iniciativa** embaixo de Pontos de Sorte.
- **Anel de vida nos retratos** (Grupo e Criaturas): vida cheia = verde, sem piscar. Ao perder vida, o anel vai de verde para amarelo, laranja e vermelho, e **pisca mais rápido** quanto menos vida (de ~1,6 s por piscada até 0,35 s). Passe o mouse no retrato para ver a % de Vida. Quem está sem Vida fica com o anel vermelho piscando mais rápido e a imagem em preto e branco.

## Dedicação Humana, formulário menor e ajustes da Batalha (novo na 0.19.0)

- **Formulário da raça (Wiki)** mais compacto: largura limitada, Bônus de Perícia em 2 colunas e seletor de cor do tamanho certo.
- **Mecânica de pontos (ex.: Dedicação Humana):** na Wiki, dentro de uma raça, o botão **"+ Mecânica de pontos (distribuir nas perícias)"** cria a mecânica, com **Pontos para distribuir (6)** e **Máximo por perícia (3)**, ambos editáveis. Uma lista que você já tenha chamada "Dedicação Humana" é convertida sozinha (6 pontos, máx. 3).
- **Ao escolher a raça**, abre uma janela para distribuir os pontos (− / + ou digitando). Tentou pôr mais que o máximo? Avisa "O máximo são 3 pontos em uma única perícia." e mantém 3. Só dá para Confirmar quando os 6 pontos foram usados; também há **Ignorar** e **Cancelar**. Os pontos entram como bônus (origem "Dedicação Humana") e saem junto com a raça.
- **Batalha:** itens da raça com tag **Ataque** ou **Defesa** (ex.: Pele Rubra, do Controle Rubro) agora vão para **Suas ações** e para o quadro **Combate** da ficha, e a janela da lista some da Batalha. O "Ini d2" do canto superior foi removido (a Iniciativa continua sob Pontos de Sorte).
- **Ficha:** **Pontos de Sorte, Iniciativa e Capacidade de Peso** ficam lado a lado, na mesma linha.

## Novidades da versão 0.20.0

- **Sem Perícias**: saíram da Ficha, da Wiki (Perícia Chave das armas) e dos Inimigos.
- **Sem Pontos de Sorte** e sem **Dedicação Humana** (a mecânica de distribuir pontos foi removida).
- **Profissão**: nova seção **Profissões** na Wiki (cada uma com título e descrição). Ao escolher uma Raça, você também escolhe uma Profissão; dá para trocá-la depois na Ficha.
- **Valores base da Raça**: na Wiki, cada raça define Vida (caixas), Capacidade de Peso e Iniciativa. Bônus de habilidades, traços e itens somam em cima (alvos: `Vida`, `Iniciativa`, `Capacidade de Peso`, `Baterias`).
- **Iniciativa** agora é um número fixo (não depende mais de Destreza). Inimigos têm Iniciativa fixa própria.
- **Mecânicas da Raça** ficam abaixo de Combate na Ficha.
- Painéis de edição da Wiki mais largos.
- Saves antigos são convertidos sozinhos (Vida, Peso e Iniciativa mantêm os números que você já tinha).

## Novidades da versão 0.21.0

- **Inventário** saiu da barra lateral; fica só o Inventário da Ficha (botão em Capacidade de Peso). Lá agora há também "+ Adicionar item da Wiki".
- **Mapa**: hexágonos desconhecidos (sem cor, linhas pontilhadas). Arraste para mover; roda do mouse ou botões − / + para o zoom.
- **Wiki em cards**: cada seção é um card. **Armas** virou **Registro de Equipamentos**, com os cards **Armas** e **Itens**.
- Novo card **Registro de Viagens** (começa com a categoria Vilas; crie outras com "+ Nova categoria").
- Para voltar, use o link "‹ Wikis" no topo de cada seção.

## Novidades da versão 0.22.0

- **Locais no Mapa**: clique com o botão direito num hexágono e escolha "Adicionar local…". A lista vem do **Registro de Viagens** da Wiki (ex.: Vila Ribeirão).
- A imagem do local aparece dentro do hexágono, com o nome embaixo. Botão direito de novo: "Trocar local…" ou "Remover local".
- Ao passar o mouse, o hexágono dá um leve zoom e a borda fica dourada.
- Os locais ficam salvos na campanha.

## Novidades da versão 0.23.0

- **Vilas na Wiki**: as entradas de Registro de Viagens > Vilas não têm mais Peso, Campo, Valor, + Campo nem Bônus. Em vez disso têm **Pontos de interesse** (nome + descrição): estalagem, taverna, curandeira, loja de armas…
- **No Mapa**: clique com o botão esquerdo numa vila para ver a janela dela com os pontos de interesse. (Arrastar o mapa não abre a janela.)

## Novidades da versão 0.24.0

- **Pontos de interesse vêm da Wiki**: crie-os em Registro de Viagens > Pontos de Interesse. Na entrada de uma Vila, "+ Ponto de interesse" abre a lista deles.
- **🎲 Escolher aleatório**: na mesma janela, sorteia um ponto que ainda não está na vila.
- **Ordem livre**: arraste os pontos escolhidos ou use ↑ ↓. Essa ordem é a mostrada na Wiki e no Mapa.
- Se você editar um ponto na Wiki, todas as vilas que o usam mostram a versão nova.

## Novidades da versão 0.25.0

- **Pontos de Interesse (Wiki)**: sem Peso, + Campo e Bônus. Novos campos: **Proprietário**, **Horário de funcionamento**, **Ouro do comerciante**, **Venda** (itens do Registro de Equipamentos), **Compra** (tags que ele compra, ex.: `Arma`) e os textos das opções **Tem alguma missão para mim?** e **Me fale mais sobre esse lugar**.
- **Preço (ouro)**: novo campo nos itens e armas do Registro de Equipamentos.
- **No Mapa**: clique numa vila → cards dos pontos de interesse (título, tag e horário). Clique num card → janela do local com imagem e as opções: **Negociar**, **Tem alguma missão para mim?**, **Me fale mais sobre esse lugar** e **Sair**. Opções sem texto/itens não aparecem.
- **Negociar**: compre os itens à venda e venda os seus que tenham uma tag da lista "Compra". O comerciante paga metade do preço de tabela e o ouro dele acaba (o valor restante fica salvo). O ouro do personagem fica na ficha e pode ser editado na janela.

## Correção da versão 0.25.1

- Wiki: o fim dos formulários compridos (ex.: Pontos de Interesse) ficava cortado em tela cheia; agora a página rola normalmente.

## Novidades da versão 0.26.0

- **Efeitos nos itens**: em Registro de Equipamentos > Itens, o formulário tem **Efeitos ao usar**. Cada efeito tem um tipo, um valor e uma duração:
  - **Cura (Vida)**: recupera N caixas de Vida, na hora.
  - **Armadura**: na hora (recupera N caixas até o total), por X rodadas ou até o fim da batalha (ganha N caixas extras que depois somem).
  - **Iniciativa**: +N por X rodadas ou até o fim da batalha.
  - Um item pode ter vários efeitos.
- **Usar**: botão no Inventário da Ficha e **🎒 Usar item** na Batalha. O item é consumido. Na Batalha, usar um item **gasta a vez** (a criatura age).
- Efeitos temporários aparecem abaixo da Iniciativa e acabam sozinhos (rodadas contadas no fim de cada rodada de Batalha).

## Novidades da versão 0.27.0

- **Wiki com barra de endereço**: no topo de toda página da Wiki há `⌂ Wikis › Seção › Categoria`. Clique em qualquer parte para voltar direto (⌂ Wikis volta ao início).
- **Cura contínua**: o efeito Cura agora pode ser "Regenera por rodadas" ou "Regenera até o fim da batalha": N de Vida a cada rodada de Batalha (quem já caiu não levanta).
- **Negociação com imagens**: os itens à venda e os seus itens mostram a imagem.

## Novidades da versão 0.28.0

- **Busca na Wiki**: caixa no topo de toda página (atalho **Ctrl+K**). Procura em nomes, tags, descrições, proprietário, campos e pontos de interesse, em todas as seções. Clique num resultado (ou Enter) para ir direto à entrada, que pisca em dourado. Esc limpa.

## Novidades da versão 0.29.0

- **Backups automáticos**: o programa guarda cópias datadas (as 10 mais recentes) em `Documentos/RPG Solo/backups`. Botão **Backups** no topo para restaurar. Se o arquivo da campanha não abrir, o programa avisa, **não sobrescreve nada** e oferece os backups.
- **Relógio de dia e noite** (topo): botões +15min, +1h, +8h. Os pontos de interesse abrem/fecham conforme o **Horário de funcionamento** (ex.: `08:00 – 18:00`, `18:00 às 04:00`, `24h`). Fechado: não dá para negociar nem conversar; há o botão "Esperar até abrir".
- **Missões e Diário**: no ponto de interesse, preencha **Título da missão** e **Recompensa em ouro**. No jogo, "Tem alguma missão para mim?" permite **Aceitar** e depois **Concluir** (a recompensa vai para o personagem ativo). Nova aba **Diário** com missões e um registro automático de eventos.
- **Ouro**: aparece na Ficha e na Batalha (editável). Criaturas têm **Butim (ouro ao vencer)**, pago ao vencer a batalha.
- **Mapa com exploração**: botão direito > **Colocar o grupo aqui** / **Mover grupo para cá** (só hexágonos vizinhos; o tempo passa conforme o terreno: Planície 1h, Floresta 2h, Rio 2h, Montanha 3h, Deserto 2h, Pântano 3h). Hexágonos visitados e vizinhos são revelados e coloridos pelo terreno (menu **Terreno deste hexágono**). Os desconhecidos continuam pontilhados.
- **Dados 🎲** (topo): atalhos d4–d100 e expressões como `2d6+1`, com histórico.
- **Wiki**: **⎘ Duplicar** entradas, **↶ Desfazer** (ou Ctrl+Z), **Exportar Wiki** / **Importar Wiki** (junta o que ainda não existe). Ao excluir uma vila que está no Mapa, o programa avisa e a remove de lá.
- **Regra de combate**: ataques e defesas vêm da raça e das **armas e armaduras equipadas** (máx. 4). O quadro agora se chama "Armas e armaduras".

## Novidades da versão 0.30.0

- **Wiki > Personagens**: **+ Novo personagem** abre a janela de criação com nome, imagem, idade, profissão (sugere as da Wiki), **relação com você** (Desconhecido, Conhecido, Amigo, Aliado, Rival, Inimigo — cada uma com uma cor) e descrição. Dá para editar, duplicar e excluir.
- **Wiki > Missões**: **+ Nova missão** com título, recompensa em ouro, local, "quem pede" (um dos Personagens) e descrição.
- **Ligação com o Mapa**: na entrada de um Ponto de Interesse, o campo **Missão da Wiki** usa uma missão pronta (título, descrição e recompensa) no diálogo "Tem alguma missão para mim?".
- Saves antigos ganham as duas seções sozinhos.

## Novidades da versão 0.31.0

- **Missões com etapas**: na Wiki, cada missão pode ter etapas (ordem com ↑ ↓) e um **prêmio** além do ouro: um **item** da Wiki e/ou **mudar a Relação** de um personagem. No **Diário**, as etapas viram caixinhas; ao concluir com etapas pendentes o programa pergunta antes. O prêmio é entregue ao concluir.
- **Wiki > Eventos** (seção nova): **+ Novo evento** abre a janela com nome, texto narrado, **quando acontece** e **o que acontece**.
  - Quando: Manual (você dispara no Diário), Ao chegar a um local do Mapa, Ao entrar num terreno, Numa hora do dia, Ao aceitar uma missão, Ao concluir uma missão. Todos (menos Manual) têm **chance %**.
  - O que acontece: ouro (ou perda), item, mudar Relação de um personagem, **criatura entra na Batalha** (aparece o botão "Ir para a Batalha") e iniciar uma missão.
  - Eventos acontecem uma vez, a não ser que marque "Pode acontecer mais de uma vez" (por padrão, os de terreno se repetem).
- **Tabela aleatória por terreno**: ao mover o grupo no Mapa, primeiro valem os eventos do local; se nenhum acontecer, sorteiam-se os do terreno (cada um com a sua chance). Crie vários eventos de "Floresta" com chances diferentes para montar a tabela.
- **Diário > Mestre solo**: aceitar missões da Wiki direto e disparar (ou 🎲 sortear) eventos manuais.

## Novidades da versão 0.32.0

- **Personagem dono do local**: na entrada de um Ponto de Interesse, o campo **Personagem dono (da Wiki)** liga o local a um Personagem. No Mapa, a janela do local mostra a foto, o nome, a **Relação** e a **fala** dele.
- **Falas por relação**: ao criar/editar um Personagem, o bloco "Falas por relação" guarda como ele cumprimenta você em cada Relação (Desconhecido, Conhecido, Amigo, Aliado, Rival, Inimigo).
- **A Relação muda o negócio**: Amigo paga −10% nos preços de compra, Aliado −15%, Rival +10%. **Inimigo recusa negociar** (ainda dá para conversar). Eventos e missões que mudam a Relação passam a valer na hora.

## Novidades da versão 0.33.0

- **Várias campanhas**: botão **Campanhas** no topo. Lá você vê as campanhas, **abre** outra, **cria** uma nova (nome + tema) ou **exclui**. Cada campanha tem Wiki, fichas, mapa, relógio, Diário e backups próprios. A sua campanha atual continua igual (vira a "principal").
- **Temas**: Fantasia medieval, Cyberpunk pós-apocalíptico ou Personalizado. Por enquanto o tema define a **moeda inicial** (Ouro 🪙 ou Cripto ₿); nos próximos passos vai definir também terrenos e vocabulário.
- **Moeda configurável**: em Campanhas > "Esta campanha: moeda" você muda o **nome** e o **símbolo**. O nome vale na Ficha, na negociação, nas missões, nos eventos, no butim, no Diário e na Wiki.
- Onde ficam os arquivos (em `Documentos/RPG Solo`): `campanha.json` (principal), `campanhas/` (as outras), `backups/` (10 cópias de cada), `lixeira/` (campanhas excluídas, ainda recuperáveis).
- Observação: uma campanha nova começa com o conteúdo padrão da Wiki (raça Mecanoide, equipamentos de exemplo). Apague ou edite o que não servir ao seu mundo.

## Novidades da versão 0.34.0

- **Horário por menus**: no Ponto de Interesse, "Horário de funcionamento" agora é um menu: *Sem horário*, *Aberto 24 horas* ou *Abre e fecha em…* (das ▾ às ▾, de 30 em 30 minutos). Nada de digitar.
- **Bairros / zonas**: nova categoria **Bairros** no Registro de Viagens. Em qualquer entrada do Registro de Viagens (vila, ponto, bairro) há o bloco **No Mapa** com: **Bairro / zona**, **Cor da borda** e **Efeito do hexágono**.
  - No Mapa o hexágono ganha a borda da cor escolhida; se o local não tem cor própria, usa a **cor do bairro**. Vários hexágonos com a mesma cor formam uma zona. Uma **legenda** acima do mapa mostra as zonas.
  - Passe o mouse num hexágono para ver o nome do local e do bairro.
- **Efeito do hexágono** (ao passar o mouse): *Estática cyberpunk* (ruído colorido + borda RGB piscando), *Neon piscando*, *Brilho*, *Pulso*, *Tremor* e *Ondas*. O efeito do bairro vale para todos os locais dele, a menos que o local tenha o seu. Marque **Efeito sempre ativo** para o efeito rodar o tempo todo (ex.: zona radioativa).
- **Mapa**: arrastar não seleciona mais o texto e os ícones em azul.
- Topo mais compacto: o relógio e os botões cabem sem quebrar linha.

## Novidades da versão 0.35.0

- **Imagens verticais nos locais**: o programa reconhece o formato da imagem. Se for **vertical**, a janela da vila e a do ponto de interesse mudam para **imagem à esquerda (inteira, sem cortar) e informações/opções à direita**, com a janela mais larga. Imagens horizontais continuam como antes (imagem em cima).## Novidades da versão 1.84.0

- **Crítico removido por completo:** não existe mais a barra de Crítico, o 1d20 extra, o enchimento por raça/criatura, o custo "Pontos de Crítico" nem a exigência da tag Especial (agora é só uma tag com cor). Fichas antigas perdem a barra automaticamente ao abrir. A aba da raça agora se chama "Recursos" (caixas próprias — base para toxina, antídoto, sangromancia etc.).
- O guia "Efeitos Personalizados" nas Anotações foi atualizado sem o Crítico.

## Novidades da versão 1.83.0

- **Efeito visual (só estética):** na janela de editar efeitos (ações de criaturas, itens, magias) há a opção "✨ Efeito visual". Escolha um logo (ou use o ícone do efeito), a animação (pulsar, brilhar, flutuar, girar, tremer) e a cor do brilho. Não muda nenhuma regra.
- **Na Batalha:** ao usar o efeito, o logo aparece animado no meio da imagem de quem o recebeu. Se o efeito durar, ele fica como ícone animado **embaixo da imagem** enquanto estiver ativo (passe o mouse para ver o nome e as rodadas). O brilho de borda continua só para condições especiais.
- Logo de exemplo incluído: "Escudo" (pasta `src/img/efeitos/`).


