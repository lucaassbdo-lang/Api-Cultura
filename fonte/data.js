/* sequência de ações: Agilidade por ação extra e penalidade acumulada no dado por ação já feita no turno */
const SEQ={agi:50,pen:2};
const ATR=[
 {k:'tai',n:'Taijutsu',d:'Dano corpo a corpo (punho e arma pesada), força bruta, quebrar guarda.'},
 {k:'agi',n:'Agilidade',d:'Velocidade, esquiva, precisão, kenjutsu leve e arremesso. +1 ação a cada 50.'},
 {k:'con',n:'Constituição',d:'Vida, resistência, stamina, aguentar veneno e cansaço.'},
 {k:'cha',n:'Chakra',d:'Tamanho da reserva, controle e defesa contra genjutsu.'},
 {k:'nin',n:'Ninjutsu',d:'Poder e alcance dos jutsus, elementos, fuuinjutsu e ninjutsu médico.'},
 {k:'gen',n:'Genjutsu',d:'Força e duração das ilusões.'},
 {k:'men',n:'Mente',d:'Estratégia, investigação, persuasão e liderança. Moeda pra criar técnicas.'}];
const AN=Object.fromEntries(ATR.map(a=>[a.k,a.n]));

const CLAS=[
 {id:'uchiha',n:'Uchiha',u:1,fx:{gen:1,agi:1},t:'Sobrevivente que estava fora da vila na noite do massacre. Katon garantido.',p:[['Sharingan','Desperta num evento emocional extremo. Os 3 tomoes são estágios de maestria: ler movimento, copiar, genjutsu pelo olhar. Manter ativo gasta chakra a cada turno.'],['Maldição do Ódio','Perder alguém próximo dá um salto de poder, mas cobra um preço em relações e sanidade.']],w:'O Itachi e o Danzo não podem saber que ele existe.'},
 {id:'uzumaki',n:'Uzumaki',u:1,fx:{cha:1,con:1},t:'Descendente perdido de Uzushio, com gancho no Rein.',p:[['Vitalidade Uzumaki','Reserva de chakra +50% e regeneração lenta.'],['Herança de Selos','Bônus em fuuinjutsu e selos exclusivos. As Correntes de Chakra ficam ocultas.']],w:'Kumo e a Akatsuki cobiçam o sangue. Técnicas finas custam mais.'},
 {id:'senju',n:'Senju',u:1,fx:{con:1,nin:1},t:'Parente perdido da Tsunade. Afinidade com Suiton ou Doton.',p:[['Corpo Senju','Vida e regeneração acima do normal.'],['Vontade Senju','Bônus quando protege aliados. Mokuton oculto.']],w:'O nome atrai política: Conselho, Danzo e a própria Tsunade.'},
 {id:'kaguya',n:'Kaguya',u:1,fx:{tai:1,con:1},t:'O que sobrou do massacre depois do ataque a Kiri.',p:[['Shikotsumyaku','Os ossos são as armas: dano corpo a corpo sem arma equipada. As Danças são estágios.'],['Sangue de Guerra','Bônus quanto mais tempo dura o combate.']],w:'A doença hereditária do Kimimaro. Usar demais acelera.'},
 {id:'yuki',n:'Yuki',u:1,fx:{nin:1,agi:1},t:'Caçado em Kiri pela Kekkei Genkai.',p:[['Hyōton','Usa gelo sem precisar de Suiton e Fuuton. Espelhos de Gelo ocultos.'],['Frio Constante','Resiste a frio e lentidão.']],w:'Caçadores de Kiri. O gelo é fraco contra Katon.'},
 {id:'chinoike',n:'Chinoike',u:1,fx:{gen:1,cha:1},t:'Clã exilado e caçado.',p:[['Ketsuryūgan','Genjutsu pelo olhar e sensor de sangue. Escondido até despertar.'],['Ferro no Sangue','Manipula o ferro do sangue de quem está ferido.']],w:'Ninguém confia num Chinoike, e o olho drena vida.'},
 {id:'hyuuga',n:'Hyuuga',fx:{tai:1,cha:1},t:'O maior clã de Konoha.',p:[['Byakugan','Visão de quase 360°, vê a rede de chakra. +2 em percepção. Gasta chakra a cada turno.'],['Disciplina Hyuuga','+2 nos testes de treino e estudo.']],h:'Punho Suave: o dano vai na rede de chakra e ignora a resistência física. 1x por luta fecha os tenketsu de um membro por 4 turnos.',w:'Casa Principal e Casa Secundária, o Pássaro Engaiolado.',ramos:[
  {id:'principal',n:'Casa Principal',t:'Herdeiro do clã. Aprende o Punho Suave inteiro e tem acesso aos pergaminhos da família.',p:[['Punho Suave completo','Só a Casa Principal aprende Kaiten e a linha completa do Punho Suave (64 Shō, 128 Shō) sem sofrer.'],['Peso da Casa','Herdeiro, política e dever: o clã cobra postura, e o mestre usa isso na história.']]},
  {id:'secundaria',selo:1,n:'Casa Secundária',t:'Serve à Casa Principal e carrega o Selo do Pássaro Engaiolado na testa.',p:[['Selo do Pássaro Engaiolado','1x por sessão o mestre pode ativar o selo: dor intensa e o alvo fica Atordoado por 1 turno. Se o portador morre, o Byakugan some.'],['Escudo da Casa','1x por luta toma o golpe no lugar de um aliado.'],['Preso ao Clã','Tirar o selo é evento de história. Sem ele o Byakugan II fica difícil de dominar, e o mestre decide o teste.']]}]},
 {id:'namikaze',n:'Namikaze',fx:{agi:2},t:'O clã do Quarto Hokage. O Kiirogan fica oculto.',p:[['Pernas Namikaze','Deslocamento +50% e +2 em iniciativa. Não perde precisão na velocidade máxima.'],['Mente Blindada','+2 em toda defesa contra genjutsu.']]},
 {id:'sarutobi',n:'Sarutobi',fx:{nin:1,men:1},t:'Linhagem de Hokages.',p:[['Versatilidade Elemental','Começa com 2 afinidades, uma delas Katon.'],['Linhagem de Hokages','+2 em persuasão e política em Konoha, acesso fácil a pergaminhos.']]},
 {id:'haruno',n:'Haruno',fx:{tai:1,cha:1},t:'Força extrema e medicina.',p:[['Controle Perfeito','Técnicas de precisão custam 20% menos chakra.'],['Mãos que Curam','+2 em ninjutsu médico.']],w:'O selo de força acumulada fica no Além do Limite.'},
 {id:'aburame',n:'Aburame',fx:{nin:1,cha:1},t:'Insetos vivem no corpo do usuário. A colmeia é passiva: não vira parceiro.',p:[['Colmeia Kikaichū','Todo golpe do Aburame que acerta (ou raspa) deixa o alvo Marcado. No começo do turno do alvo, os insetos drenam 100 de chakra dele e passam pro Aburame. Só 1 Marca por alvo, dura 3 turnos. Marcado não se esconde (anula Furtivo e Oculto) e o grupo não erra o rastreio dele.'],['Corpo-Ninho','+2 pra detectar e rastrear. Katon que acerta o Aburame queima a colmeia: todas as Marcas somem e a drenagem fica bloqueada por 1 turno.']],h:'Os jutsus do Aburame estão na lista de Jutsus de clã. Kikaichū Kabe e Kidaichū entram por evolução (não são iniciais).'},
 {id:'inuzuka',n:'Inuzuka',fx:{tai:1,agi:1},t:'Cães ninja como parceiros.',p:[['Ninken Parceiro','Companheiro permanente com ficha própria: 1 ponto por nível, vida 600 + 25 × nível. Age na sequência do dono.'],['Faro Inuzuka','+2 pra rastrear e perceber pelo cheiro.']],h:'Gatsūga: combo giratório em dupla com o cão.'},
 {id:'nara',n:'Nara',fx:{men:1,nin:1},t:'Gênios preguiçosos das sombras.',p:[['Gênio Tático','+2 em dedução. 1x por luta troca a posição de um aliado na ordem dos turnos.'],['Preguiça Calculada','Recupera o dobro de chakra no descanso.']],h:'Imitação da Sombra: prende o alvo num teste resistido. Precisa de sombra e gasta chakra por turno.'},
 {id:'akimichi',n:'Akimichi',fx:{con:1,tai:1},t:'A lança e o escudo de Konoha.',p:[['Reserva Calórica','Comer em combate (1 ação) recupera chakra.'],['Corpo-Escudo','+2 nos testes de defesa.']],h:'Baika: aumenta partes do corpo, mais dano corpo a corpo. As pílulas ficam no Além do Limite.'},
 {id:'yamanaka',n:'Yamanaka',fx:{men:1,nin:1},t:'Especialistas da mente.',p:[['Leitura da Mente','+2 em investigação e interrogatório. Funciona como sensor.'],['Rede Mental','Telepatia com aliados próximos.']],h:'Troca de Mente: toma o corpo do alvo num teste resistido. O corpo próprio fica indefeso.'},
 {id:'kazekage',n:'Kazekage',fx:{nin:1,cha:1},t:'O clã dos Kazekages de Suna.',p:[['Jiton','Afinidade magnética: areia de ferro, pó de ouro.'],['Herdeiros de Suna','+2 em persuasão e política em Suna.']]},
 {id:'hoshigaki',n:'Hoshigaki',fx:{cha:1,con:1},t:'Traços de tubarão, de Kiri.',p:[['Sangue de Tubarão','Reserva de chakra +25%. Afinidade com Suiton.'],['Filho do Mar','Respira debaixo d’água e +2 em combate na água.']]},
 {id:'semcla',n:'Sem clã',fx:{},livre:2,t:'Civil, como o Rock Lee. Estilo Maliss: 5 pontos livres por nível.',p:[['Trabalho Duro','+2 nos testes de treino, e cada treino dá +25% de aprendizagem.'],['Sem Herança','Escolhe 1 afinidade elemental livremente.']]}];

const CLS=[
 {id:'ken',n:'Kenjutsu',f:'A Sabedoria da Espada',at:['agi','tai','cha'],dado:'+2 com armas',as:['Estilo da Lâmina','Iniciante: corte básico. Intermediário: monta o estilo com 2 entre Rápido (+1 golpe), Pesado (+0,3x), Defensivo (apara) e Elemental. Avançado: golpe final.'],hb:['Aparar','Reação com teste de arma. Se vencer, anula o golpe e quebra a corrente do inimigo.'],fr:['Dependência da Lâmina','Desarmado, perde o bônus de classe e o dano físico cai pela metade.'],ev:'Escolhendo meu Estilo..',va:'Infinitas: cada uma nasce do estilo do player.'},
 {id:'tai',n:'Taijutsu',f:'O Poder da Juventude!',at:['tai','agi','con'],dado:'+2 em artes marciais',as:['Ímpeto','Cada acerto seguido soma +0,1x de dano. Teto +0,5x / +0,75x / +1x. Zera quando um golpe é parado.'],hb:['Folha Rodopiante','1x por turno, quebra a guarda: o alvo perde o bônus de defesa até o próximo turno dele.'],fr:['Pouco Chakra','Ninjutsu e genjutsu custam o dobro.'],ev:'Meus Punhos, Minhas Regras.',va:'Um Mestre na Arte da Luta · Lutador das Ruas · Player. Rank secreto: Oito Portões.'},
 {id:'nin',n:'Ninjutsu',f:'Ninja dos Mil Jutsu',at:['nin','cha','men'],dado:'+2 em ninjutsu',as:['Selos Rápidos','Iniciante: −10% de custo. Intermediário: selos com uma mão. Avançado: −30% e 1x por luta um jutsu sem selos como ação livre.'],hb:['Repertório','Começa com uma segunda afinidade elemental.'],fr:['Exaustão','Abaixo de 20% do chakra, −2 em todos os dados.'],ev:'Usuário da Arma mais antiga deste mundo.',va:'Eixo Elemental · Um Homem, 5 Mil Técnicas · Elementos? Mal Uso, Curto umas Paradinha Diferente.'},
 {id:'gen',n:'Genjutsu',f:'A Arte de uma Miragem',at:['gen','cha','men'],dado:'+2 em genjutsu',as:['Camadas','O genjutsu ganha 1 camada por turno mantido: −2 nos dados, preso, dano mental ou controle. +1 na DT pra sair por camada. Máximo 2 / 3 / 4.'],hb:['Olhar Atento','+2 pra perceber e quebrar genjutsu. Com um toque, quebra o de um aliado.'],fr:['Corpo de Suporte','Dano corpo a corpo pela metade.'],ev:'O que os olhos não vê, Sua Mente sente.',va:'Herdeiro dos Olhos Malditos · Amaldiçoado por Sangue · Assombração Eterna.'},
 {id:'shi',n:'Shīrudoāto',f:'Sou tanto Espada quanto Escudo, Lembre-se disso',at:['con','tai','cha'],dado:'+2 pra defender e resistir',as:['Postura','Troca 1x por turno sem ação. Muralha: aliados próximos −20% de dano e ele toma golpes por eles. Contra-golpe: ao bloquear com sucesso devolve 15% / 25% / 35%.'],hb:['Bastião','Recebe 25% menos dano, sempre.'],fr:['Lento','Deslocamento pela metade e perde todo empate de iniciativa.'],ev:'Sou um tank, Um canhão, eu sozinho pararei o ataque de uma bijuu!',va:'Destinado a Carregar o Mundo · Custe o que Custar, eu irei Aguentar! · O Melhor Ataque é Constituído pela Defesa!'},
 {id:'chi',n:'Chisei',f:'A Essência de um Shinobi se Encontra na Mente',at:['men','nin','cha'],dado:'+2 em dedução, estratégia e investigação',as:['Plano','Prepara 1 / 2 / 3 planos: gatilhos que ativam uma reação (aliado +2 ou ação imediata, ou inimigo −2).'],hb:['Leitura de Combate','1 ação: descobre afinidade, estado da vida e uma fraqueza. Aliados +1 contra o alvo.'],fr:['Pensa Demais','Pego de surpresa, perde 1 ação no primeiro turno.'],ev:'A Guerra é como um jogo de Shogi.',va:'Aquele que Prevê Tudo · É uma Pena Gênios que nem Vocês… · A Preguiça é uma Dádiva…'},
 {id:'iya',n:'Iyashino',f:'Ninja das Mil Centelhas',at:['nin','men','cha'],dado:'+2 em cura, e curas +25%',as:['Palma Mística','Iniciante: cura vida. Intermediário: tira veneno e condições. Avançado: recupera membros e o caído testa queda com −5 na DT.'],hb:['Bisturi de Chakra','Golpes cortam por dentro e ignoram resistência. 1x por luta, −2 nas ações físicas do alvo por 3 turnos.'],fr:['Juramento','Curar a si mesmo rende metade.'],ev:'Criar, Cuidar, Reviver e Restaurar.',va:'A Mercê do Destino · O Ninja Lendário · Seus Ataques não Podem Superar os Princípios de um Ninja Médico!'},
 {id:'bar',n:'Baransu',f:'Essência é Equilíbrio',at:['tai','agi','con','cha','nin','gen','men'],pts:40,dado:'+1 em todos os dados',as:['Adaptação','Depois do primeiro golpe de um inimigo: +1 / +2 / +3 pra atacar e defender contra ele, e +0,1x de dano por nível.'],hb:['Pau pra Toda Obra','Aprende técnicas de qualquer área sem penalidade. Dano físico usa Taijutsu + Ninjutsu.'],fr:['Sem Pico','O bônus de classe nunca passa de +1.'],ev:'Não Sou o Melhor em Nada, e Ainda Assim Venço em Tudo.',va:'Mil Faces · O Último de Pé · Faz-Tudo da Vila.'},
 {id:'kag',n:'Kage',f:'Nenhum Nome, Nenhum Rosto, Nenhum Rastro',at:['agi','men','cha'],dado:'+2 em furtividade, rastreio e assassinato',as:['Oculto','No começo do turno entra no Oculto com um teste, sem ação. O ataque saindo do Oculto não pode ser esquivado nem bloqueado (só Kawarimi) e critica no 18–20. Bomba de Fumaça 1x por luta.'],hb:['Ponto Vital','Cada acerto seguido no mesmo alvo dá uma marca. Com 3, o próximo golpe conta como Oculto.'],fr:['Exposto','Descoberto sem ter atacado: −2 na defesa até o próximo turno dele.'],ev:'Se Você Me Viu, Já Era Tarde Demais.',va:'A Raiz Não Tem Nome · Nenhum Rastro Escapa de Mim · Uma Gota Basta.'},
 {id:'kug',n:'Kugutsu',f:'Eu Puxo os Fios, o Mundo Dança',at:['cha','men','nin'],dado:'+2 pra controlar marionetes e em armadilhas',as:['Fios de Chakra','Cada marionete tem 1 ação própria no turno do dono. Manter custa chakra por turno. 1 marionete, 2 a partir do Chunin. Vida 1.200 + 60 × Mente, dano 15 × Mente.'],hb:['Escudo de Madeira','Reação: passa um golpe pra marionete. Marionete quebrada se conserta fora de combate.'],fr:['Fios Expostos','O inimigo pode cortar os fios num teste contra o Chakra do dono.'],ev:'O Espetáculo Só Termina Quando Eu Disser.',va:'Cada Peça Tem uma Surpresa · Um Exército de Um Homem Só · Os Fios São Minha Armadura. Rank secreto: A Arte é Eterna.'}];

const PK=[
['tai','Punho de Aço','+2 de dano corpo a corpo por ponto de Taijutsu.','+3 por ponto e ignora 10% da resistência.','+4 por ponto e ignora 20%.'],
['tai','Quebra-Guarda','Alvo bloqueando tem resistência ×1,5 em vez de ×2.','×1 (bloquear não adianta).','×1, e o alvo leva −2 no próximo dado.'],
['tai','Terremoto','1x por luta, um golpe no chão atinge todos corpo a corpo.','+25% de dano e −2 no próximo dado dos atingidos.','2x por luta.'],
['tai','Arremesso Brutal','Arremessa até 2x o próprio peso.','Até 4x, e o arremessado causa e recebe dano em quem acertar.','Até 10x, e 1 arremesso por turno não gasta ação.'],
['tai','Fúria da Juventude','Abaixo de 50% da vida, +0,2x de dano físico.','+0,4x e +1 no dado.','Abaixo de 25%, +0,8x, +1 no dado e imune a atordoamento.'],
['tai','Golpe Executor','+0,3x contra alvo abaixo de 20% da vida.','A faixa sobe pra 25%.','Abaixo de 10%, teste DT 15 (20 contra mais forte) derruba na hora.'],
['tai','Agarrão','Alvo agarrado não se move e leva −2 na esquiva.','Também toma dano de técnica por turno.','Fica 1 turno atordoado.'],
['tai','Retaliação','1x por turno, depois de bloquear, contra-ataca com 50% do dano.','100%.','Crítico se o dado de defesa der 18+.'],
['tai','Pesos de Treino','+25% de aprendizagem em técnicas físicas treinando com pesos.','+50%.','1x por luta tira os pesos e ganha +1 ação no turno.'],
['tai','Mão de Gigante','Empunha arma de duas mãos com uma só.','+1 no dado com armas pesadas.','Duas armas pesadas na mesma ação.'],
['con','Pele de Ferro','+1 de resistência por ponto de Constituição.','+2.','+3, em dobro contra área.'],
['con','Fôlego de Fornalha','Recupera 3% da vida por turno.','5%.','8% e remove 1 condição por turno.'],
['con','Teimosia','+2 no teste de queda.','+4, e a primeira queda da sessão não sobe a DT.','1x por sessão, ao passar, volta com 30% da vida.'],
['con','Muralha Viva','1x por turno, recebe um golpe destinado a um aliado do lado.','Recebe 30% menos dano ao fazer isso.','Provoca: inimigos testam DT 14 ou te atacam.'],
['con','Sangue Grosso','Imune a venenos comuns e +2 contra condições.','Condições duram 1 turno a menos.','Imune a veneno e sangramento, atordoamento dura metade.'],
['con','Coração de Mamute','+10 de vida por ponto de Constituição.','+20.','+30 e mais 10% sobre o total.'],
['con','Inquebrável','Um golpe não tira mais de 50% da vida máxima.','40%.','30%, e +1 no dado no próximo turno quando ativa.'],
['con','Estômago de Pedra','3 dias sem comida e água, resiste a frio e calor.','+2 contra exaustão e ambiente.','Sem penalidade de exaustão; 2h de sono valem uma noite.'],
['con','Corpo Endurecido','Quem te acerta corpo a corpo toma 5% do dano (verdadeiro).','10%.','15%.'],
['con','Postura de Montanha','Imune a empurrão e a ser derrubado.','Bloqueio multiplica a resistência por 2,5.','Por 3.'],
['agi','Passo Fantasma','+1 na esquiva.','+2.','+3, e 20 natural na esquiva dá +1 ação no próximo turno.'],
['agi','Saque Relâmpago','+1 no dado da primeira ação do turno.','+2.','+2, e a segunda ação não sofre a penalidade da sequência.'],
['agi','Chuva de Aço','O arremesso acerta 2 vezes (extras com metade do dano).','3 vezes.','4 vezes.'],
['agi','Mira de Agulha','Dobra o alcance e ignora cobertura parcial.','+3 de dano à distância por ponto de Agilidade.','+5 por ponto.'],
['agi','Dança das Lâminas','Duas armas sem penalidade.','+0,2x de dano com duas armas.','+0,4x.'],
['agi','Reflexo de Gato','1x por turno, depois de esquivar, ataca com 50% do dano.','100%.','A reação pode ser uma técnica.'],
['agi','Shunshin','Deslocamento dobrado; mover não gasta ação.','1x por turno, teleporte curto.','Mover e atacar no mesmo turno dá +0,2x.'],
['agi','Fio de Aço','Arremesso com fio prende o alvo num teste resistido.','O preso perde 1 ação.','O fio conduz o elemento da sua afinidade.'],
['agi','Pés Leves','Não ativa armadilha de pressão; +2 em furtividade se movendo.','Não deixa rastro.','Corre sem fazer som.'],
['agi','Velocidade Cegante','Inimigo com metade da sua Agilidade leva −1 pra esquivar de você.','−2.','−3.'],
['nin','Afinidade Primordial','+2 de dano por ponto de Ninjutsu no seu elemento.','+3.','+4.'],
['nin','Sobrecarga','Sacrifica 10% da vida: +0,3x no próximo jutsu.','+0,5x.','+1x.'],
['nin','Eco de Jutsu','1x por luta, repete o último jutsu com 50% sem ação.','75%.','100%, 2x por luta.'],
['nin','Explosão em Área','Jutsu de alvo único atinge área pequena (50% nos extras).','70%.','100%.'],
['nin','Jutsu Prolongado','Jutsus contínuos duram +1 turno.','+2.','+2, e manter não gasta ação.'],
['nin','Ruptura','Jutsus ignoram 25% da resistência.','50%.','75%.'],
['nin','Selo de Domínio','Efeitos negativos dos seus jutsus duram +1 turno.','O alvo leva −1 pra resistir.','−3.'],
['nin','Clones Sólidos','Seus clones aguentam 1 golpe a mais.','Um clone ajuda nos selos: +1 no dado do jutsu.','Treinar com clones dá +50% de aprendizagem.'],
['nin','Jutsu Supremo','1x por sessão, um jutsu causa o dobro.','O triplo.','O triplo em toda a área visível; depois −2 por 3 turnos.'],
['nin','Natureza Moldada','Já no Intermediário (e não só no Avançado) você escolhe a forma do jutsu na hora de usar, sem chakra extra. Formas: Projétil (1 alvo), Cone (até 3 à frente, extras com 50%), Linha (todos em fila, o primeiro leva 100% e os outros 50%), Esfera (área pequena ao redor do alvo, extras com 50%) ou Barreira (vira parede ou escudo com durabilidade igual ao dano que causaria). Elemento e dano base não mudam.','O alcance de todos os jutsus dobra, até onde você enxerga. A forma trocada mantém o alcance dobrado, e a Barreira pode ser erguida à distância.','1x por luta, dois jutsus na mesma ação: paga o chakra dos dois, rola cada um separado, e o segundo precisa ter forma ou elemento diferente do primeiro. Eco de Jutsu e Jutsu Supremo não entram no par.'],
['cha','Reserva Profunda','+10% de chakra máximo.','+20%.','+30%.'],
['cha','Controle Refinado','Jutsus custam 10% menos.','20%.','30%. Nunca abaixo de 50% do original.'],
['cha','Andar em Superfícies','Anda em árvores e paredes.','Anda na água.','Luta em qualquer superfície sem penalidade e +1 na esquiva nela.'],
['cha','Respiração de Chakra','Recupera 3% do chakra por turno.','5%.','8%.'],
['cha','Sensor','Sente chakra num raio de 20 m.','100 m e identifica de quem é.','1 km e lê emoção e força.'],
['cha','Kai','Reforçar a mente contra genjutsu custa metade.','+2 contra genjutsu.','1x por luta, quebra um genjutsu sem teste.'],
['cha','Transferência','1 ação: passa até 20% do seu chakra a um aliado.','40%.','Sem gastar ação.'],
['cha','Supressão','Sensores levam −2 pra te achar.','−4.','Parado, você é indetectável.'],
['cha','Explosão de Chakra','1x por luta, empurra inimigos próximos e quebra agarrão.','Também +0,2x no próximo golpe.','2x por luta.'],
['cha','Além da Reserva','Sem chakra, usa jutsu pagando 2 de vida por 1 de chakra.','1,5 por 1.','1 por 1.'],
['gen','Ilusão Sutil','O alvo leva −1 pra perceber o genjutsu.','−2.','−3.'],
['gen','Genjutsu pelo Som','Genjutsu pelo som em todos que ouvem num raio pequeno.','+1 alvo e raio maior.','Área grande.'],
['gen','Prisão Duradoura','Seus genjutsus duram +1 turno.','+2.','+2, e quebrar exige 2 testes seguidos.'],
['gen','Dor Fantasma','Alvo preso no genjutsu perde 5% da vida por turno.','8%.','12%.'],
['gen','Reflexo da Ilusão','Ao resistir a um genjutsu, devolve com metade da força.','Com a força inteira.','Devolve e ganha +2 contra o usuário pelo resto da luta.'],
['gen','Medo Implantado','Quem caiu no seu genjutsu leva −1 contra você pelo resto da luta.','−2.','E pode fugir ou se render.'],
['gen','Ilusão de Ambiente','Fora de combate, esconde um objeto, pessoa ou caminho.','Uma sala inteira.','Uma rua inteira (teste DT 15).'],
['gen','Falsa Imagem','Uma cópia ilusória: o próximo ataque pode mirar nela.','2 cópias.','As cópias duram 3 turnos.'],
['gen','Genjutsu Instantâneo','1x por luta, um genjutsu sem selos.','2x.','1x por luta como ação livre.'],
['gen','Ferida na Mente','Alvo 2+ turnos no seu genjutsu sai atordoado 1 turno.','Sai atordoado sempre.','E perde 10% do chakra máximo.'],
['men','Olho Analítico','1x por luta, descobre uma fraqueza e uma afinidade do inimigo.','Aliados que sabem ganham +1 contra ele.','O grupo causa +0,2x contra ele.'],
['men','Mente Estrategista','Planejando antes, o grupo escolhe a ordem dos turnos.','1x por luta, dá uma ação extra a um aliado.','2x por luta.'],
['men','Memória Fotográfica','Lembra com perfeição tudo que leu, viu ou ouviu.','+2 em conhecimento sobre algo já visto.','1x por sessão replica com 20% uma técnica vista.'],
['men','Previsão Calculada','1x por luta, pergunta ao mestre a próxima ação de um inimigo.','O aliado que agir com a informação ganha +2.','2x por luta.'],
['men','Anatomia Shinobi','Contra alvo analisado, crítico no 19–20.','18–20.','E o crítico causa +0,5x.'],
['men','Mente Fortaleza','+2 contra genjutsu, controle mental e enganação.','+4.','Imune a genjutsu de rank C ou menor.'],
['men','Gênio Inventivo','Estudar uma sessão dá +25% de aprendizagem no assunto.','+50%.','1x por sessão cria técnica nova sem gastar Mente.'],
['men','Voz de Comando','1x por luta, um aliado ganha +2 no próximo dado.','+3, 2x por luta.','Dá uma ação extra a um aliado (1x por luta).'],
['men','Presença Esmagadora','+2 pra intimidar.','1x por luta, inimigos menores testam ou levam −2 por 2 turnos.','Inimigos fracos que falharem fogem ou se rendem.'],
['men','Palavra Doce','+2 em persuasão.','+3, e falhar não piora a relação.','1x por sessão um pedido razoável é aceito sem rolar.'],
['ger','Furtivo','+2 em furtividade.','Não deixa rastro.','1x por sessão some de vista sem rolar.'],
['ger','Faro de Caçador','+2 pra seguir rastros.','Sabe há quanto tempo e quantos passaram.','Segue rastro em cidade, chuva ou pedra.'],
['ger','Investigador','+2 em investigação e interrogatório.','Reconstrói o que aconteceu numa cena.','1x por sessão pergunta ao mestre um fato escondido.'],
['ger','Medicina de Campo','Fora de combate, cura 10% de um aliado com 1 ação.','Aliado caído atendido ganha +3 no teste de queda.','Cura 20%, e 1x por luta estabiliza sem teste.'],
['ger','Armadilheiro','Armadilhas: 10 × Mente de dano e −2 no próximo dado.','Em cadeia e com papel explosivo.','Acha e desarma armadilhas comuns sem rolar.'],
['ger','Selamento','Lê selos e usa papel explosivo.','Quebra selos de rank C.','Cria selos de contenção (com o mestre).'],
['ger','Conhecimento Shinobi','+2 em história, clãs e jutsus.','Reconhece técnicas e clãs sem rolar.','1x por sessão pergunta uma verdade histórica escondida.'],
['ger','Sobrevivente','+2 pra acampar, achar comida e se orientar.','O grupo não passa fome nem sede.','O grupo nunca é surpreendido acampando.'],
['ger','Atleta','+2 pra correr, nadar e escalar.','Prende a respiração 10 min e escala sem equipamento.','Sem penalidade em terreno difícil.'],
['ger','Disfarce','+2 em disfarce.','Identidade falsa: só rola quando desconfiam de verdade.','Imita voz e trejeitos depois de observar uma cena.'],
['ger','Vigília','Nunca é pego de surpresa dormindo.','+2 pra perceber emboscada.','Nunca é surpreendido e age normal no 1º turno.'],
['ger','Ambidestro','Sem penalidade com a mão secundária.','Saca ou troca de arma sem ação.','Usa um item e ataca na mesma ação.'],
['ger','Pergaminho de Armazenamento','Guarda 5 itens e saca sem ação.','Até 15.','1x por turno, uma arma selada sai como ataque livre.'],
['ger','Ferreiro Shinobi','Forja e conserta kunais, shurikens e espadas.','Armas com +100 de dano.','Dá um nível a uma arma.'],
['ger','Rede de Contatos','Em cada vila conhece alguém útil (DT 10).','Informantes dão +2 pra buscar informação.','1x por sessão chama um NPC aliado por uma cena.'],
['ger','Provocação','O provocado testa DT 13 ou te ataca no próximo turno.','E leva −1 nos dados.','−2 e recebe +0,2x de dano do grupo.'],
['ger','Coração do Grupo','1x por luta, um discurso cura 10% dos aliados.','20%, e remove medo e atordoamento.','30%, remove e dá +1 ao grupo por 2 turnos.'],
['ger','Treino Incansável','A cada 3 sessões, +1 ponto de atributo.','A cada 2.','A cada sessão.'],
['ger','Moeda Viciada','1x por sessão inverte um dado seu (21 − valor).','2x.','3x, e vale em dados de inimigos.'],
['ger','Sorte do Diabo','1x por luta, contra golpe que te derrubaria, d20 15+ e erra.','12+.','8+.'],
['ger','Gato Preto','1x por luta, um inimigo leva −2 no próximo dado.','−3, 2x por luta.','−4, e se tirar 1 a ação volta contra ele.'],
['ger','Fio da Navalha','Crítico no 19–20.','18–20.','17–20.']];
/* perks: igual ao API//CULTURA. A proficiência só compra perks dos atributos da classe;
   estas classes também compram as gerais. Os pontos extras do mestre compram qualquer uma. */
const PK_GER=['kag','chi','kug','iya'];
const EL_BASE=['Katon','Fuuton','Raiton','Doton','Suiton'];
const EL_KG=['Hyōton','Mokuton','Jiton','Yōton','Futton','Bakuton','Ranton','Shakuton'];
const PKCAT={tai:'Taijutsu',con:'Constituição',agi:'Agilidade',nin:'Ninjutsu',cha:'Chakra',gen:'Genjutsu',men:'Mente',ger:'Gerais'};

const RK={D:[.7,50,'Academia'],C:[1,150,'Genin'],B:[1.2,300,'Chunin'],A:[1.5,600,'Jounin'],S:[2,1000,'Elite/Kage']};
const EL={cla:'Jutsus de clã',katon:'Katon',fuuton:'Fuuton',raiton:'Raiton',doton:'Doton',suiton:'Suiton',neutro:'Sem elemento',corpo:'Taijutsu e Kenjutsu',gen:'Genjutsu',med:'Medicina',fuu:'Fuuinjutsu',yy:'Yin e Yang'};
const JT=[
['cla','Kikaichū Kyūshū','D','Sem dano. Marca o alvo e drena 100 de chakra na hora.','aburame'],['cla','Mushi Bunshin','C','1 clone de insetos. Quem o acerta corpo a corpo fica Marcado.','aburame'],['cla','Kikaichū no Jutsu','C','Enxame em área pequena. Dano de ninjutsu e Marca todos os alvos.','aburame'],['cla','Kikaichū Kabe','C','Parede de insetos (defesa). Quem acerta a parede fica Marcado. Entra por evolução.','aburame'],['cla','Kidaichū','B','Insetos gigantes. Dano de ninjutsu e drena 200 de chakra (2×). Entra por evolução.','aburame'],
['cla','Jūken','D','Punho Suave básico: golpe de chakra que ignora 50% da resistência.','hyuuga'],['cla','Tsubaki no Mai','C','Ossos no corpo a corpo, sem arma. Sangrando.','kaguya'],['cla','Hyōhari','D','Agulhas de gelo. Sem Suiton nem Fuuton.','yuki'],['cla','Tsūga','C','Giro perfurante sem o cão. Dano corpo a corpo em linha.','inuzuka'],['cla','Satetsu Dan','C','Projéteis de areia de ferro (Jiton). 3 projéteis de ×0,5.','kazekage'],
['katon','Hibashiri','D','Fogo pelo fio de aço. Queimado.'],['katon','Hōsenka','C','3 projéteis de ×0,5, alvos diferentes.'],['katon','Gōkakyū','C','Bola de fogo em área pequena. Queimado.'],['katon','Haiseki-shō','B','Nuvem de cinzas que explode. Área; dentro fica Cego.'],['katon','Gōryūka','B','Dragão de fogo, alcance longo. Queimado.'],['katon','Karyū Endan','A','Rajada contínua em área grande. Queimado 3 turnos.'],
['fuuton','Daitoppa','C','Rajada que empurra. Área, Derrubado.'],['fuuton','Shinkūgyoku','C','3 projéteis de ar de ×0,5.'],['fuuton','Kamaitachi','B','Ventania cortante em área. Sangrando.'],['fuuton','Shinkūha','B','Lâmina de vácuo. Ignora 50% da resistência.'],['fuuton','Shinkū Taigyoku','A','Rajada gigante em área grande.'],['fuuton','Rasenshuriken','S','Precisa do Rasengan Avançado. Área, Sangrando e Chakra bloqueado. O usuário leva 10% da vida.'],
['raiton','Raiton Nagashi','C','Reação: quem te acerta corpo a corpo fica Paralisado.'],['raiton','Raikyū','C','Esfera elétrica. Paralisado.'],['raiton','Chidori','B','Corpo a corpo, ignora 50% da resistência. Paralisado.'],['raiton','Chidori Nagashi','B','Descarga em volta do corpo. Paralisado.'],['raiton','Raikiri','A','Ignora 75% da resistência. Sem Sharingan ou Velocidade Cegante, −2 no dado.'],['raiton','Kirin','S','Precisa de tempestade (Katon antes). Só Kawarimi defende.'],
['doton','Shinjū Zanshu','C','Puxa o alvo pra terra. Preso.'],['doton','Doryūheki','C','Muralha: jutsu de defesa que protege quem está atrás.'],['doton','Kajū Gan','B','Fica pesado e cai sobre o alvo. Derrubado.'],['doton','Doryūdan','B','Dragão de lama em área.'],['doton','Yomi Numa','A','Pântano em área grande. Todos Presos.'],
['suiton','Kirigakure','C','Névoa em área: Cego, menos sensores e Furtivo.'],['suiton','Mizu Bunshin','C','1 clone de água. Só perto de água.'],['suiton','Suirō','C','Prisão de água. Preso; o usuário também fica preso segurando.'],['suiton','Suijinheki','B','Parede de água: jutsu de defesa.'],['suiton','Suiryūdan','B','Dragão de água. Encharcado.'],['suiton','Suikōdan','B','Tubarão de água, alcance longo. Encharcado.'],['suiton','Daibakufu','A','Cachoeira em área grande. Encharcado e Derrubado.'],
['neutro','Bunshin','D','Ilusão de clone: engana 1 ataque (não engana sensor).'],['neutro','Kawarimi','D','A defesa Kawarimi.'],['neutro','Henge','D','Muda a aparência.'],['neutro','Shunshin','C','Teleporte curto sem gastar ação, 1x por turno.'],['neutro','Kuchiyose','C','Invocação. A maestria limita o rank invocado.'],['neutro','Kage Bunshin','B','Clones sólidos: 1 / 2 / 4 pela maestria, 1 ação cada com 30% do dano, somem com um acerto. +100 de chakra por clone extra.'],['neutro','Rasengan','A','Precisa de Refino. Ignora 50% da resistência e Derruba. No Avançado sai com 1 ação.'],['neutro','Tajū Kage Bunshin','A','Kinjutsu. Clones em dobro. Gasta 50% do chakra máximo.'],
['corpo','Konoha Reppu','D','Rasteira. Derrubado.'],['corpo','Konoha Senpū','C','Chute giratório: todo mundo colado.'],['corpo','Dynamic Entry','C','Entra atacando sem gastar o movimento.'],['corpo','Kage Buyō + Shishi Rendan','B','Se acertar, o próximo golpe não leva a penalidade da sequência.'],['corpo','Omote Renge','B','Kinjutsu, 1º Portão. Derrubado e Atordoado. Perde 10% da vida.'],['corpo','Ura Renge','A','Kinjutsu, 5º Portão. Perde 20% da vida.'],['corpo','Mikazuki no Mai','A','Kenjutsu: 3 cortes ao mesmo tempo, defende os 3.'],['corpo','Silent Killing','B','Kenjutsu na névoa ou no Oculto: conta como Oculto.'],
['gen','Kai','D','Quebra genjutsu (seu, ou de um aliado com toque).'],['gen','Narakumi','C','Visão de pesadelo. Amedrontado.'],['gen','Kasumi Jūsha','C','Cópias: os 2 próximos ataques do alvo têm 50% de mirar numa.'],['gen','Kokuangyō','B','Escuridão total. Cego.'],['gen','Nehan Shōja','B','Penas do sono em área. Atordoado 2 turnos.'],['gen','Jubaku Satsu','A','Árvore ilusória: Preso, e o golpe é crítico.'],
['med','Shōsen','C','Cura um aliado tocado.'],['med','Chakra no Mesu','C','Bisturi: ignora toda a resistência. Sangrando.'],['med','Saikan Chūshutsu','B','Tira veneno. Precisa de água.'],['med','Ranshinshō','A','Embaralha os nervos: o alvo erra a próxima ação.'],
['fuu','Papel Explosivo','D','Item: dano de rank C em área pequena.'],['fuu','Pergaminho de Armazenamento','D','Guarda e tira itens de um pergaminho selado.'],['fuu','Kekkai','B','Barreira: ninguém entra nem sai por 3 turnos.'],['fuu','Fuuja Hōin','A','Sela um poder (Selo Amaldiçoado). Custa 30% da vida.'],
['yy','Yin — Selo Mental','C','+2 contra genjutsu e controle por 3 turnos num aliado.'],['yy','Yin — Projeção','B','Telepatia com aliado já tocado, na mesma região.'],['yy','Yang — Vitalidade','C','Recupera 15% da própria vida e tira Exausto.'],['yy','Yang — Corpo Reforçado','B','+50% de resistência por 3 turnos.']];

/* jutsus iniciais: todo mundo já tem Kawarimi (regra de combate). Hiden de clã começam no Iniciante. */
const INI={uchiha:['Gōkakyū','Kai'],uzumaki:['Bunshin','Pergaminho de Armazenamento','Papel Explosivo'],senju:['Doryūheki','Shōsen'],kaguya:['Konoha Reppu','Tsubaki no Mai'],yuki:['Mizu Bunshin','Hyōhari'],chinoike:['Narakumi','Kai'],hyuuga:['Jūken','Kai'],namikaze:['Shunshin','Konoha Reppu'],sarutobi:['Gōkakyū'],haruno:['Shōsen','Chakra no Mesu'],aburame:['Kikaichū Kyūshū','Mushi Bunshin','Kikaichū no Jutsu'],inuzuka:['Dynamic Entry','Tsūga'],nara:['Bunshin','Yin — Selo Mental'],akimichi:['Konoha Reppu','Dynamic Entry'],yamanaka:['Yin — Selo Mental','Kai'],kazekage:['Shunshin','Satetsu Dan'],hoshigaki:['Mizu Bunshin','Suirō'],semcla:[]};
/* escolhas além dos fixos: {D:n,C:n} de jutsus de rank D / C (livres, sem jutsu de clã) */
const INI_ESC={semcla:{D:2,C:1},sarutobi:{C:1}};
/* jutsu extra de toda ficha: 1 de rank D ou C, de qualquer tipo, fora os de clã e o Kawarimi */
const jtExtra=()=>JT.filter(j=>!j[4]&&['D','C'].includes(j[2])&&j[1]!=='Kawarimi');
const jtIniciais=id=>(INI[id]||[]).map(n=>({n,m:'Iniciante',a:0,ma:0,ini:1}));
/* como cada jutsu de clã entra na calculadora da arena */
const JT_FX={'Kikaichū Kyūshū':{tipo:'jutsu'},'Mushi Bunshin':{tipo:'jutsu'},'Kikaichū no Jutsu':{tipo:'jutsu'},'Kikaichū Kabe':{tipo:'jutsu'},'Kidaichū':{tipo:'jutsu'},'Jūken':{tipo:'tecnica',ignora:.5},'Tsubaki no Mai':{tipo:'tecnica',conds:['Sangrando']},'Hyōhari':{tipo:'jutsu'},'Tsūga':{tipo:'tecnica'},'Satetsu Dan':{tipo:'jutsu'}};
const ABURAME={dreno:100,drenoGrande:200,dura:3};

const COND=[['Atordoado','Perde as ações do próximo turno, mas ainda se defende.','Passa depois de 1 turno.'],['Preso','Não se move nem esquiva. Pode bloquear, Kawarimi ou jutsu sem selo de mão.','1 ação num teste resistido.'],['Derrubado','O próximo ataque é raspão no mínimo, empate vira acerto.','Gasta o movimento.'],['Sangrando','Perde 3% da vida por turno.','1 ação e Medicina.'],['Envenenado','Perde 5% da vida por turno, por 3 turnos.','Antídoto, Medicina ou médico.'],['Cego','Só esquiva contra quem ouve ou sente. Sensor ignora.','Fim do efeito ou tratamento.'],['Exausto','Sem ação extra da Agilidade. Jutsus +25% de custo.','Descanso longo.'],['Chakra bloqueado','Não usa jutsu (ou naquela parte do corpo).','Tempo do efeito ou médico.'],['Amedrontado','Não ataca quem causou o medo.','Teste no começo do turno.'],['Em genjutsu','Age como a ilusão manda (Camadas).','Kai, teste, toque de aliado ou dor.'],['Marcado','Insetos do Aburame drenam 100 de chakra no começo do turno do alvo. Não se esconde (anula Furtivo e Oculto).','3 turnos, ou quando um Katon acerta o Aburame.'],['Queimado (Katon)','Igual a Sangrando, por 2 turnos.','Passa sozinho.'],['Paralisado (Raiton)','Perde 1 ação no próximo turno.','Passa sozinho.'],['Encharcado (Suiton)','O próximo Raiton causa +0,3x.','Ao levar o Raiton.']];

const DJ_BASE=[
 {id:'sharingan',n:'Sharingan → Mangekyō',cla:'uchiha',cor:'#d63a3a',obs:'Cada uso do Mangekyō dá 1 marca de cegueira.',est:[
  {n:'I — 1 tomoe',ef:'Lê o movimento do alvo.',c:'chakra por turno',f:''},
  {n:'II — 2 tomoes',ef:'Prevê 1 ataque por luta.',c:'chakra por turno',f:''},
  {n:'III — 3 tomoes',ef:'Copia técnicas e lança genjutsu pelo olhar.',c:'chakra por turno',f:''},
  {n:'IV — Mangekyō',ef:'Amaterasu, Tsukuyomi ou Kamui (escolhe uma).',c:'chakra alto por uso',f:'1 marca de cegueira por uso'},
  {n:'V — Susanoo',ef:'Armadura de chakra gigante.',c:'chakra e vida por turno',f:'1 marca de cegueira por uso'}]},
 {id:'byakugan',n:'Byakugan',cla:'hyuuga',cor:'#b9c7ff',obs:'Gasta chakra a cada turno ligado.',est:[
  {n:'I — Visão 360°',ef:'Vê quase em volta toda e a rede de chakra.',c:'chakra por turno',f:''},
  {n:'II — Kaiten',ef:'Giro de chakra que repele ataques.',c:'chakra por uso',f:''},
  {n:'III — 64 Shō',ef:'Sequência de 64 golpes nos tenketsu.',c:'chakra alto',f:''},
  {n:'IV — 128 Shō',ef:'128 golpes e Kaiten em área.',c:'chakra muito alto',f:''}]},
 {id:'ketsuryugan',n:'Ketsuryūgan',cla:'chinoike',cor:'#9b1c3a',obs:'O olho drena vida.',est:[
  {n:'I — Genjutsu de sangue',ef:'Genjutsu pelo olhar e sensor de sangue.',c:'5% da vida por ativação',f:''},
  {n:'II — Controle de ferro',ef:'Manipula o ferro do sangue de quem está ferido.',c:'5% da vida por ativação',f:''},
  {n:'III — Explosão de sangue',ef:'Faz o sangue do alvo explodir.',c:'5% da vida por ativação',f:''},
  {n:'IV — Genjutsu em massa',ef:'Genjutsu em vários alvos de uma vez.',c:'5% da vida por ativação',f:''}]},
 {id:'kiirogan',n:'Kiirogan',cla:'namikaze',cor:'#e8c53a',obs:'Fica oculto. Ligado ao Chaos.',est:[
  {n:'Olho direito',ef:'Poder do portador (mestre define).',c:'mestre define',f:''},
  {n:'Olho esquerdo',ef:'Poder do portador (mestre define).',c:'mestre define',f:''}]}];
const ALEM=[['Sharingan → Mangekyō','Uchiha','I 1 tomoe · II 2 tomoes, prevê 1 ataque · III 3 tomoes, copia · IV Mangekyō (Amaterasu, Tsukuyomi ou Kamui) · V Susanoo. Cada uso do MS dá 1 marca de cegueira.'],['Byakugan','Hyuuga','I 360° · II Kaiten · III 64 Shō · IV 128 Shō e Kaiten em área.'],['Ketsuryūgan','Chinoike','Genjutsu de sangue, controle de ferro, explosão de sangue, genjutsu em massa. 5% da vida por ativação.'],['Kiirogan','Namikaze (oculto)','Poderes do portador, olho direito e esquerdo. Ligado ao Chaos.'],['Kekkei Genkai elemental','Sangue','I afinidade · II forma (+50% resistência) · III assinatura · IV domínio do campo.'],['Selo Amaldiçoado','Orochimaru','Nível 1 = II · Nível 2 = III. +2 na DT de Controle. Falhou: ataca o mais próximo.'],['Oito Portões','Taijutsu (secreto)','Cada portão um degrau, vida drenada por turno. O 8º é o V e mata.'],['Modo Sábio','Contrato','III. 2 turnos meditando. Sensor 1 km. Falhar 3x vira pedra.'],['Jinchūriki','Bijuu (só por história)','1–2 caudas I … 9 caudas V. Manto: dano em quem toca, regenera 5%. Falhou: a Bijuu toma o corpo.'],['Chaos','Bênção de outro mundo','Baixo III · médio IV · alto V. A Yuuma sente, a Termure caça.'],['Percursor','Hina','Acima do V. Final da história.']];
const ESTAGIO=[['I','+0,2x','10%','—',12],['II','+0,4x','20%','1 imunidade',14],['III','+0,7x','35%','+1 ação',16],['IV','+1x','50%','+1 ação e área',18],['V','+1,5x','100%','mestre define',20]];
const TIERS=[[1,10,'Academia'],[11,25,'Genin'],[26,45,'Chunin'],[46,65,'Jounin'],[66,80,'Elite / ANBU'],[81,100,'Kage']];

/* rolagem de nível e afinidades na criação */
const ROLA={nvLados:20,nvTent:3,
 chance:[25,10,3],            /* % do 2º, 3º e 4º elemento */
 natBonus:[15,5,2],           /* clãs com afinidade natural somam isso */
 nat:['uchiha','senju','sarutobi','hoshigaki','yuki','kazekage'],
 trava:{uchiha:[['Katon']],sarutobi:[['Katon']],hoshigaki:[['Suiton']],senju:[['Suiton','Doton']]},
 garante:{sarutobi:1,cls_nin:1}, /* +1 elemento garantido, sem rolar chance */
 els:['Katon','Fuuton','Raiton','Doton','Suiton']};

/* resumo de classe pra tela limpa */
const CLS_UI={
 ken:['剣','Lâmina na mão: dano de arma e aparar golpes.'],
 tai:['拳','Corpo a corpo em sequência, quanto mais acerta mais bate.'],
 nin:['術','Jutsus e elementos, a classe mais versátil.'],
 gen:['幻','Ilusões que prendem, enfraquecem e controlam.'],
 shi:['盾','Tanque: segura o golpe e protege o grupo.'],
 chi:['知','Estrategista: prepara planos e lê o inimigo.'],
 iya:['医','Ninja médico: cura, tira condições e corta chakra.'],
 bar:['均','Equilibrado: 40 pontos onde quiser, +1 em tudo.'],
 kag:['影','Assassino: some, rastreia e acerta o ponto vital.'],
 kug:['傀','Marionetista: luta por meio dos bonecos.']};
