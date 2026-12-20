// ===================================================================
//  BANCO DE PERGUNTAS — Quiz do Carnaval
//
//  Campos de cada pergunta:
//    id          código único (ex.: "rj200", "sp200")
//    estado      "RJ" ou "SP" (o jogo nunca mistura os dois)
//    nivel       "facil" | "medio" | "dificil" | "extremo"
//    ano         ano do desfile a que a pergunta se refere (opcional).
//                Serve para o filtro de época: até 1983 / 1984–2009 / 2010–2026 / 2027
//    tipo        "texto"    pergunta comum
//                "complete" completar a letra (use ____ no "trecho" onde fica a parte que falta)
//                "foto"     pergunta com imagem (campo "imagem")
//                "melodia"  trecho tocado sem letra (campo "audio" ou "notas")
//    categoria   Campeãs, Enredos, Julgamento, História, Escolas, Personagens, Sambas, 2027...
//    pergunta    o texto da pergunta
//    opcoes      4 respostas. Para facilitar, a CERTA fica sempre em primeiro
//                (o jogo embaralha a ordem na hora de mostrar).
//    correta     posição da certa em "opcoes" (0 = primeira)
//    curiosidade aparece no “Você sabia?” depois da resposta
//    fonte       de onde veio a informação
//    conferir    true = ainda precisa ser checada numa fonte confiável
//
//  FOTO:    imagem:"fotos/arquivo.jpg", credito:"Autor / licença"
//  MELODIA: audio:"audios/arquivo.mp3" (trecho tocado por você, sem letra e sem voz)
//           ou notas:"C4 D4 E4:2 - G4", bpm:100  (":2" = 2 tempos, "-" = pausa)
//
//  Nas perguntas de letra, as alternativas erradas foram escritas de propósito
//  para parecer com o verso verdadeiro. Elas NÃO são versos reais.
// ===================================================================
window.PERGUNTAS = [];
function Q(o){ o.correta = o.correta ?? 0; o.tipo = o.tipo || "texto"; window.PERGUNTAS.push(o); }

/* =====================================================================
   RIO DE JANEIRO
   ===================================================================== */
const RJ = "RJ";

/* ---------- Origens (até 1950) ---------- */
Q({id:"rj001",estado:RJ,nivel:"facil",categoria:"História",
 pergunta:"Qual é considerada a primeira escola de samba, fundada em 1928 no bairro do Estácio?",
 opcoes:["Deixa Falar","Vai Como Pode","Estação Primeira","Prazer da Serrinha"],
 curiosidade:"O nome “escola” é atribuído à proximidade com a Escola Normal, que formava professores: os sambistas diziam que ali estavam os “professores do samba”.",fonte:"Histórico do samba carioca (Deixa Falar)"});
Q({id:"rj002",estado:RJ,nivel:"medio",categoria:"Personagens",
 pergunta:"Qual sambista é apontado como um dos fundadores da Deixa Falar e criador da expressão “escola de samba”?",
 opcoes:["Ismael Silva","Cartola","Paulo da Portela","Heitor dos Prazeres"],
 fonte:"Histórico do samba carioca",conferir:true});
Q({id:"rj003",estado:RJ,nivel:"medio",ano:1932,categoria:"Campeãs",
 pergunta:"Qual escola venceu o primeiro concurso de escolas de samba, em 1932, na Praça Onze?",
 opcoes:["Estação Primeira de Mangueira","Portela","Deixa Falar","Unidos da Tijuca"],
 curiosidade:"O desfile foi na noite de 7 de fevereiro de 1932. A Mangueira venceu de novo em 1933.",fonte:"Resultados do Carnaval de 1932; MultiRio"});
Q({id:"rj004",estado:RJ,nivel:"dificil",ano:1932,categoria:"História",
 pergunta:"Qual jornal organizou o primeiro concurso de escolas de samba, em 1932?",
 opcoes:["Mundo Sportivo","O Globo","Jornal do Brasil","Correio da Manhã"],
 curiosidade:"Com o fim do Mundo Sportivo, o jornal O Globo assumiu o concurso em 1933.",fonte:"Resultados do Carnaval de 1932; MultiRio"});
Q({id:"rj005",estado:RJ,nivel:"extremo",ano:1932,categoria:"Personagens",
 pergunta:"O jornalista que criou o concurso de 1932 hoje dá nome a qual lugar famoso do Rio?",
 opcoes:["Estádio do Maracanã","Sambódromo","Praça da Apoteose","Cidade do Samba"],
 curiosidade:"Mário Filho, irmão do dramaturgo Nelson Rodrigues, dá nome oficial ao Maracanã: Estádio Jornalista Mário Filho.",fonte:"Resultados do Carnaval de 1932"});
Q({id:"rj006",estado:RJ,nivel:"extremo",ano:1932,categoria:"Escolas",
 pergunta:"No concurso de 1932, a futura Portela desfilou com qual nome?",
 opcoes:["Vai Como Pode","Conjunto Oswaldo Cruz","Quem Nos Faz É o Capricho","Baianinhas de Oswaldo Cruz"],
 curiosidade:"A escola dividiu o 2º lugar de 1932 com a Segunda Linha do Estácio.",fonte:"Resultados do Carnaval de 1932"});
Q({id:"rj007",estado:RJ,nivel:"extremo",ano:1929,categoria:"História",
 pergunta:"O primeiro concurso de sambas conhecido, em 1929, foi organizado na casa de quem?",
 opcoes:["Zé Espinguela","Tia Ciata","Paulo da Portela","Donga"],
 curiosidade:"Zé Espinguela era pai de santo. Participaram a Deixa Falar, o Conjunto de Oswaldo Cruz (futura Portela) e a Estação Primeira (Mangueira).",fonte:"Deixa Falar (Wikipédia, en)"});
Q({id:"rj008",estado:RJ,nivel:"medio",categoria:"História",
 pergunta:"Na casa de qual “tia” baiana, na Praça Onze, nasceu “Pelo Telefone”, considerado o primeiro samba gravado?",
 opcoes:["Tia Ciata","Tia Surica","Tia Doca","Tia Maria do Jongo"],
 curiosidade:"A região da Praça Onze era chamada de “Pequena África”. Em 2027 a Paraíso do Tuiuti homenageia Tia Ciata.",fonte:"História do samba"});
Q({id:"rj009",estado:RJ,nivel:"facil",categoria:"Escolas",
 pergunta:"Qual escola foi fundada em 1928 com participação de Cartola e Carlos Cachaça?",
 opcoes:["Estação Primeira de Mangueira","Portela","Império Serrano","Salgueiro"],
 fonte:"Estação Primeira de Mangueira"});
Q({id:"rj010",estado:RJ,nivel:"dificil",categoria:"Escolas",
 pergunta:"Segundo a tradição, quem escolheu as cores verde e rosa da Mangueira?",
 opcoes:["Cartola","Carlos Cachaça","Jamelão","Nelson Cavaquinho"],
 fonte:"Estação Primeira de Mangueira",conferir:true});
Q({id:"rj011",estado:RJ,nivel:"medio",categoria:"Campeãs",
 pergunta:"A Portela tem a maior sequência de títulos da história. Quantos foram seguidos, entre 1941 e 1947?",
 opcoes:["7","5","4","6"],
 curiosidade:"Depois a Portela ainda foi tetracampeã, de 1957 a 1960.",fonte:"Portela (escola de samba); Billboard Brasil"});
Q({id:"rj012",estado:RJ,nivel:"dificil",categoria:"Personagens",
 pergunta:"Qual fundador é considerado o grande organizador da Portela nos anos 1920 e 1930?",
 opcoes:["Paulo da Portela","Natal da Portela","Monarco","Candeia"],
 curiosidade:"Natal foi patrono da escola. Monarco e Candeia foram grandes compositores portelenses.",fonte:"Portela"});
Q({id:"rj013",estado:RJ,nivel:"dificil",ano:1935,categoria:"Campeãs",
 pergunta:"Qual escola venceu em 1935, ano do primeiro desfile oficializado pela prefeitura?",
 opcoes:["Portela","Mangueira","Unidos da Tijuca","Vizinha Faladeira"],
 fonte:"Lista de títulos da Portela"});
Q({id:"rj014",estado:RJ,nivel:"extremo",ano:1936,categoria:"Campeãs",
 pergunta:"Antes de ganhar em 2010, a Unidos da Tijuca tinha só um título. De que ano?",
 opcoes:["1936","1948","1964","1979"],
 fonte:"Unidos da Tijuca"});
Q({id:"rj015",estado:RJ,nivel:"extremo",ano:1942,categoria:"História",
 pergunta:"A Praça Onze, berço dos desfiles, foi demolida para a construção de qual avenida?",
 opcoes:["Avenida Presidente Vargas","Avenida Rio Branco","Avenida Brasil","Marquês de Sapucaí"],
 curiosidade:"O samba “Praça Onze”, de Herivelto Martins e Grande Otelo (1942), lamentava: “Vão acabar com a Praça Onze”.",fonte:"História do Rio"});
Q({id:"rj016",estado:RJ,nivel:"medio",ano:1948,categoria:"Escolas",
 pergunta:"O Império Serrano foi fundado em 1947 e venceu logo no primeiro ano no grupo principal. Quantos títulos seguidos conquistou a partir de 1948?",
 opcoes:["4","2","3","5"],
 curiosidade:"Os títulos foram de 1948 a 1951, mas de 1949 a 1951 havia desfiles de entidades rivais, cada uma com sua campeã. O Império tem 9 títulos: 1948–51, 1955, 1956, 1960, 1972 e 1982.",fonte:"Billboard Brasil (ranking de títulos)"});
Q({id:"rj017",estado:RJ,nivel:"dificil",categoria:"Escolas",
 pergunta:"De qual bairro é o Império Serrano?",
 opcoes:["Madureira (Serrinha)","Oswaldo Cruz","Tijuca","Ramos"],
 curiosidade:"Madureira abriga duas gigantes: Império Serrano e Portela (a Portela é de Oswaldo Cruz/Madureira).",fonte:"Império Serrano"});

/* ---------- 1950–1983 ---------- */
Q({id:"rj020",estado:RJ,nivel:"medio",categoria:"Escolas",
 pergunta:"Qual é o lema do Salgueiro?",
 opcoes:["“Nem melhor nem pior, apenas uma escola diferente”","“O samba agoniza mas não morre”","“Quem não gosta de samba bom sujeito não é”","“A escola que é uma raça”"],
 fonte:"Acadêmicos do Salgueiro"});
Q({id:"rj021",estado:RJ,nivel:"dificil",categoria:"Escolas",
 pergunta:"Em que ano foi fundado o Acadêmicos do Salgueiro, a partir da fusão de escolas do morro?",
 opcoes:["1953","1928","1947","1966"],fonte:"Acadêmicos do Salgueiro",conferir:true});
Q({id:"rj022",estado:RJ,nivel:"dificil",ano:1960,categoria:"Enredos",
 pergunta:"O Salgueiro de Fernando Pamplona revolucionou os enredos em 1960, trazendo a história negra para o centro do desfile. Qual era o tema?",
 opcoes:["Quilombo dos Palmares","Chica da Silva","Zumbi, rei de Palmares","A Abolição"],fonte:"Acadêmicos do Salgueiro"});
Q({id:"rj023",estado:RJ,nivel:"extremo",ano:1960,categoria:"Julgamento",
 pergunta:"O carnaval de 1960 terminou de forma inédita. O que aconteceu?",
 opcoes:["Cinco escolas foram declaradas campeãs","O desfile foi cancelado pela chuva","Não houve campeã","A campeã foi desclassificada"],
 curiosidade:"Portela, Império Serrano, Mangueira, Salgueiro e Unidos da Capela dividiram o título.",fonte:"Listas de títulos (Portela e Império incluem 1960)"});
Q({id:"rj024",estado:RJ,nivel:"dificil",ano:1963,categoria:"Enredos",
 pergunta:"Em 1963 o Salgueiro foi campeão contando a história de qual personagem do Brasil colonial, que volta como enredo da escola em 2027?",
 opcoes:["Xica da Silva","Bárbara Heliodora","Anastácia","Marília de Dirceu"],
 curiosidade:"O carnavalesco de 1963 foi Arlindo Rodrigues. Em 2027 o enredo é “Laroyê Xica da Silva: A História por trás da História”, de Jorge Silveira.",fonte:"Lista de campeãs (Wikipédia); Liesa (2027)"});
Q({id:"rj025",estado:RJ,nivel:"extremo",ano:1965,categoria:"Personagens",
 pergunta:"Quem foi a primeira mulher a assinar um samba-enredo de escola do grupo principal, “Os Cinco Bailes da História do Rio” (Império Serrano, 1965)?",
 opcoes:["Dona Ivone Lara","Clementina de Jesus","Tia Surica","Jovelina Pérola Negra"],fonte:"Império Serrano / biografia de Dona Ivone Lara"});
Q({id:"rj026",estado:RJ,nivel:"dificil",ano:1964,categoria:"Sambas",
 pergunta:"“Aquarela Brasileira”, um dos sambas-enredo mais regravados da história, foi composto por quem?",
 opcoes:["Silas de Oliveira","Cartola","Martinho da Vila","Candeia"],
 curiosidade:"Silas de Oliveira, do Império Serrano, também compôs “Heróis da Liberdade” (1969).",fonte:"Império Serrano",conferir:true});
Q({id:"rj027",estado:RJ,nivel:"medio",ano:1971,categoria:"Campeãs",
 pergunta:"“Festa para um Rei Negro”, o samba do “Pega no ganzê”, deu o título de 1971 a qual escola?",
 opcoes:["Salgueiro","Portela","Império Serrano","Mangueira"],fonte:"Salgueiro 1971"});
Q({id:"rj028",estado:RJ,nivel:"dificil",ano:1972,categoria:"Enredos",
 pergunta:"Em 1972 o Império Serrano foi campeão homenageando qual cantora?",
 opcoes:["Carmen Miranda","Aracy de Almeida","Dalva de Oliveira","Elizeth Cardoso"],
 curiosidade:"O enredo era “Alô, alô, taí Carmen Miranda”.",fonte:"Império Serrano 1972"});
Q({id:"rj029",estado:RJ,nivel:"dificil",ano:1974,categoria:"Personagens",
 pergunta:"Joãosinho Trinta foi bicampeão em 1974 e 1975 por qual escola, antes de ir para a Beija-Flor?",
 opcoes:["Salgueiro","Portela","Mangueira","Mocidade"],
 curiosidade:"Os enredos foram “O Rei de França na Ilha da Assombração” (1974) e “As Minas do Rei Salomão” (1975).",fonte:"Salgueiro 1974–1975"});
Q({id:"rj030",estado:RJ,nivel:"dificil",categoria:"Personagens",
 pergunta:"Joãosinho Trinta nasceu em qual estado?",
 opcoes:["Maranhão","Bahia","Pernambuco","Pará"],
 curiosidade:"Natural de São Luís, chegou ao Rio como bailarino do Theatro Municipal.",fonte:"Biografia de Joãosinho Trinta"});
Q({id:"rj031",estado:RJ,nivel:"medio",ano:1976,categoria:"Campeãs",
 pergunta:"A Beija-Flor ganhou seu primeiro título em 1976. Quantos títulos seguidos conquistou naquela fase?",
 opcoes:["3 (1976–1978)","2 (1976–1977)","4 (1976–1979)","Apenas 1"],fonte:"Beija-Flor"});
Q({id:"rj032",estado:RJ,nivel:"extremo",ano:1976,categoria:"Enredos",
 pergunta:"O primeiro título da Beija-Flor (1976) teve um enredo sobre um jogo popular. Qual era o nome?",
 opcoes:["Sonhar com Rei Dá Leão","O Bicho Vai Pegar","Deu Zebra na Avenida","Palpite Infeliz"],
 curiosidade:"O enredo falava do jogo do bicho, que tinha laços conhecidos com a escola de Nilópolis.",fonte:"Beija-Flor 1976"});
Q({id:"rj033",estado:RJ,nivel:"extremo",ano:1978,categoria:"Personagens",
 pergunta:"A passista Pinah, da Beija-Flor, ficou famosa no mundo todo em 1978 ao sambar com quem?",
 opcoes:["Príncipe Charles","Rainha Elizabeth II","Papa João Paulo II","Frank Sinatra"],fonte:"Imprensa (1978)",conferir:true});
Q({id:"rj034",estado:RJ,nivel:"medio",ano:1979,categoria:"Campeãs",
 pergunta:"A Mocidade Independente ganhou seu primeiro título em 1979 com qual enredo?",
 opcoes:["O Descobrimento do Brasil","Ziriguidum 2001","Criador e Criatura","Vira, Virou, a Mocidade Chegou"],
 curiosidade:"O carnavalesco era Arlindo Rodrigues.",fonte:"Mocidade 1979"});
Q({id:"rj035",estado:RJ,nivel:"extremo",ano:1980,categoria:"Julgamento",
 pergunta:"Em 1980 o título foi dividido entre três escolas. Quais?",
 opcoes:["Portela, Beija-Flor e Imperatriz","Portela, Mangueira e Salgueiro","Beija-Flor, Mocidade e Império","Imperatriz, Mangueira e Vila Isabel"],
 fonte:"Listas de títulos (Portela inclui 1980)"});
Q({id:"rj036",estado:RJ,nivel:"dificil",ano:1981,categoria:"Enredos",
 pergunta:"Em 1981 a Imperatriz foi bicampeã homenageando qual compositor, autor de marchinhas como “O Teu Cabelo Não Nega”?",
 opcoes:["Lamartine Babo","Braguinha","Ary Barroso","Noel Rosa"],fonte:"Imperatriz 1981"});
Q({id:"rj037",estado:RJ,nivel:"medio",ano:1982,categoria:"Campeãs",
 pergunta:"Qual escola venceu em 1982 com “Bum Bum Paticumbum Prugurundum”, samba que criticava o gigantismo dos desfiles?",
 opcoes:["Império Serrano","Mangueira","União da Ilha","Salgueiro"],
 curiosidade:"Foi o último título do Império Serrano até hoje.",fonte:"Império Serrano 1982"});
Q({id:"rj038",estado:RJ,nivel:"medio",ano:1978,categoria:"Sambas",
 pergunta:"“O Amanhã” (“A cigana leu o meu destino…”), um dos sambas mais famosos que nunca venceram, é de qual escola?",
 opcoes:["União da Ilha","Caprichosos de Pilares","São Clemente","Estácio de Sá"],fonte:"União da Ilha 1978"});
Q({id:"rj039",estado:RJ,nivel:"medio",ano:1982,categoria:"Sambas",
 pergunta:"O samba “É Hoje” (“É hoje o dia da alegria…”), regravado por Caetano Veloso, é de qual escola?",
 opcoes:["União da Ilha","Império Serrano","Mocidade","Unidos da Tijuca"],fonte:"União da Ilha 1982"});
Q({id:"rj040",estado:RJ,nivel:"dificil",ano:1983,categoria:"Campeãs",
 pergunta:"Qual escola foi campeã em 1983, último carnaval antes do Sambódromo?",
 opcoes:["Beija-Flor","Portela","Mangueira","Imperatriz"],
 curiosidade:"O enredo era “A Grande Constelação das Estrelas Negras”.",fonte:"Beija-Flor 1983"});
Q({id:"rj041",estado:RJ,nivel:"dificil",categoria:"História",
 pergunta:"Em que ano os desfiles passaram para a Rua Marquês de Sapucaí, ainda com arquibancadas provisórias?",
 opcoes:["1978","1984","1968","1990"],fonte:"História dos desfiles",conferir:true});

/* ---------- Sambódromo (1984–2009) ---------- */
Q({id:"rj050",estado:RJ,nivel:"facil",ano:1984,categoria:"História",
 pergunta:"Quem projetou o Sambódromo da Marquês de Sapucaí, inaugurado em 1984?",
 opcoes:["Oscar Niemeyer","Lucio Costa","Burle Marx","Affonso Reidy"],fonte:"Prefeitura do Rio"});
Q({id:"rj051",estado:RJ,nivel:"medio",ano:1984,categoria:"História",
 pergunta:"O nome oficial do Sambódromo homenageia qual vice-governador que defendeu a obra?",
 opcoes:["Darcy Ribeiro","Leonel Brizola","Chagas Freitas","Moreira Franco"],
 curiosidade:"Darcy Ribeiro é o tema da estreante União de Maricá em 2027.",fonte:"Passarela Professor Darcy Ribeiro"});
Q({id:"rj052",estado:RJ,nivel:"dificil",ano:1984,categoria:"Julgamento",
 pergunta:"Em 1984 houve campeãs por dia e um “supercampeonato”. Quem foi a supercampeã?",
 opcoes:["Mangueira","Portela","Beija-Flor","Imperatriz"],
 curiosidade:"A Mangueira venceu o desfile de segunda com “Yes, Nós Temos Braguinha” (Max Lopes); a Portela venceu o de domingo com “Contos de Areia”.",fonte:"Carnaval de 1984"});
Q({id:"rj053",estado:RJ,nivel:"extremo",ano:1984,categoria:"Enredos",
 pergunta:"Qual foi o enredo da Portela em 1984, seu último título antes do jejum de 33 anos?",
 opcoes:["Contos de Areia","Lendas e Mistérios da Amazônia","Macunaíma","Das Maravilhas do Mar"],fonte:"Portela 1984"});
Q({id:"rj054",estado:RJ,nivel:"medio",categoria:"História",
 pergunta:"A Liga Independente das Escolas de Samba (Liesa) foi criada em qual ano?",
 opcoes:["1984","1932","1972","1999"],fonte:"Liesa",conferir:true});
Q({id:"rj055",estado:RJ,nivel:"dificil",ano:1985,categoria:"Personagens",
 pergunta:"“Ziriguidum 2001, um Carnaval nas Estrelas” (Mocidade, 1985) foi obra de qual carnavalesco, morto num acidente em 1987?",
 opcoes:["Fernando Pinto","Arlindo Rodrigues","Renato Lage","Max Lopes"],fonte:"Mocidade 1985"});
Q({id:"rj056",estado:RJ,nivel:"dificil",ano:1986,categoria:"Enredos",
 pergunta:"Em 1986 a Mangueira foi campeã homenageando qual compositor baiano?",
 opcoes:["Dorival Caymmi","Gilberto Gil","Caetano Veloso","João Gilberto"],fonte:"Mangueira 1986"});
Q({id:"rj057",estado:RJ,nivel:"extremo",ano:1987,categoria:"Enredos",
 pergunta:"A Mangueira foi bicampeã em 1987 com “O Reino das Palavras”, homenagem a qual poeta?",
 opcoes:["Carlos Drummond de Andrade","Manuel Bandeira","Vinicius de Moraes","João Cabral de Melo Neto"],fonte:"Mangueira 1987"});
Q({id:"rj058",estado:RJ,nivel:"medio",ano:1988,categoria:"Campeãs",
 pergunta:"“Kizomba, Festa da Raça”, no centenário da Abolição, deu o primeiro título a qual escola?",
 opcoes:["Unidos de Vila Isabel","Mangueira","Beija-Flor","Salgueiro"],
 curiosidade:"Martinho da Vila foi o idealizador do enredo.",fonte:"Vila Isabel 1988"});
Q({id:"rj059",estado:RJ,nivel:"facil",ano:1989,categoria:"História",
 pergunta:"Em 1989 a Beija-Flor levou um Cristo Redentor vestido de mendigo, que a Justiça proibiu. Como ele desfilou?",
 opcoes:["Coberto de plástico preto, com a faixa “Mesmo proibido, olhai por nós!”","Foi retirado do desfile","Desfilou pintado de dourado","Foi trocado por um santo"],
 curiosidade:"O enredo era “Ratos e Urubus, Larguem Minha Fantasia”.",fonte:"Beija-Flor 1989"});
Q({id:"rj060",estado:RJ,nivel:"medio",ano:1989,categoria:"Campeãs",
 pergunta:"No ano de “Ratos e Urubus” (1989), quem ganhou o título?",
 opcoes:["Imperatriz Leopoldinense","Beija-Flor","Mangueira","Vila Isabel"],
 curiosidade:"A Imperatriz venceu com “Liberdade! Liberdade! Abre as Asas Sobre Nós”, sobre o centenário da República.",fonte:"Carnaval de 1989"});
Q({id:"rj061",estado:RJ,nivel:"medio",categoria:"Personagens",
 pergunta:"Quem disse “O povo gosta de luxo. Quem gosta de miséria é intelectual”?",
 opcoes:["Joãosinho Trinta","Fernando Pamplona","Laíla","Rosa Magalhães"],fonte:"Frase atribuída a Joãosinho Trinta"});
Q({id:"rj062",estado:RJ,nivel:"dificil",ano:1990,categoria:"Personagens",
 pergunta:"Qual carnavalesco deu à Mocidade os títulos de 1990, 1991 e 1996?",
 opcoes:["Renato Lage","Fernando Pinto","Paulo Barros","Max Lopes"],
 curiosidade:"Os enredos foram “Vira, Virou, a Mocidade Chegou” (1990), “Chuê, Chuá, as Águas Vão Rolar” (1991) e “Criador e Criatura” (1996).",fonte:"Mocidade"});
Q({id:"rj063",estado:RJ,nivel:"dificil",ano:1992,categoria:"Campeãs",
 pergunta:"Qual escola conquistou seu único título em 1992 com “Paulicéia Desvairada: 70 Anos de Modernismo”?",
 opcoes:["Estácio de Sá","São Clemente","Caprichosos de Pilares","União da Ilha"],
 curiosidade:"O enredo lembrava os 70 anos da Semana de Arte Moderna de 1922.",fonte:"Estácio de Sá 1992"});
Q({id:"rj064",estado:RJ,nivel:"facil",ano:1993,categoria:"Campeãs",
 pergunta:"Qual escola foi campeã em 1993 com o samba do “Explode coração”?",
 opcoes:["Salgueiro","Mangueira","Portela","Imperatriz"],
 curiosidade:"O enredo era “Peguei um Ita no Norte”.",fonte:"Salgueiro 1993"});
Q({id:"rj065",estado:RJ,nivel:"dificil",ano:1994,categoria:"Enredos",
 pergunta:"Em 1994 a Mangueira homenageou o grupo Doces Bárbaros. Quem NÃO fazia parte dele?",
 opcoes:["Chico Buarque","Gal Costa","Gilberto Gil","Maria Bethânia"],
 curiosidade:"Os Doces Bárbaros eram Caetano, Gil, Gal e Bethânia. O enredo era “Atrás da Verde-e-Rosa Só Não Vai Quem Já Morreu”.",fonte:"Mangueira 1994"});
Q({id:"rj066",estado:RJ,nivel:"medio",categoria:"Personagens",
 pergunta:"Qual carnavalesca deu cinco títulos à Imperatriz, incluindo o tricampeonato de 1999 a 2001?",
 opcoes:["Rosa Magalhães","Maria Augusta","Lilian Rabello","Márcia Lage"],fonte:"Imperatriz"});
Q({id:"rj067",estado:RJ,nivel:"extremo",ano:1995,categoria:"Campeãs",
 pergunta:"A Imperatriz foi campeã em 1994 e 1995 e depois tricampeã em 1999, 2000 e 2001. Qual destes anos NÃO é título dela?",
 opcoes:["1997","1995","2000","1994"],
 curiosidade:"Em 1997 a campeã foi a Viradouro, com “Trevas! Luz! A Explosão do Universo”.",fonte:"Imperatriz; Viradouro 1997"});
Q({id:"rj068",estado:RJ,nivel:"medio",ano:1997,categoria:"Campeãs",
 pergunta:"A Viradouro ganhou seu primeiro título em 1997 com qual carnavalesco?",
 opcoes:["Joãosinho Trinta","Renato Lage","Paulo Barros","Rosa Magalhães"],fonte:"Viradouro 1997"});
Q({id:"rj069",estado:RJ,nivel:"dificil",ano:1998,categoria:"Julgamento",
 pergunta:"Em 1998 o título foi dividido. A Mangueira homenageou Chico Buarque. Quem dividiu o título com ela?",
 opcoes:["Beija-Flor","Imperatriz","Salgueiro","Viradouro"],
 curiosidade:"A Beija-Flor falou do Pará e dos caruanas.",fonte:"Carnaval de 1998"});
Q({id:"rj070",estado:RJ,nivel:"dificil",ano:2000,categoria:"Enredos",
 pergunta:"No ano dos 500 anos do Descobrimento (2000), a Imperatriz foi campeã com um enredo sobre qual personagem?",
 opcoes:["Pedro Álvares Cabral","Pero Vaz de Caminha","Dom Manuel","Vasco da Gama"],
 curiosidade:"O enredo era “Quem Descobriu o Brasil Foi Seu Cabral, no Dia 22 de Abril, Dois Meses Depois do Carnaval”.",fonte:"Imperatriz 2000"});
Q({id:"rj071",estado:RJ,nivel:"dificil",ano:2002,categoria:"Enredos",
 pergunta:"“Brasil com Z é pra cabra da peste, Brasil com S é nação do Nordeste” deu o título de 2002 a qual escola?",
 opcoes:["Mangueira","Beija-Flor","Imperatriz","Grande Rio"],fonte:"Mangueira 2002"});
Q({id:"rj072",estado:RJ,nivel:"medio",ano:2003,categoria:"Campeãs",
 pergunta:"Qual escola foi tricampeã em 2003, 2004 e 2005?",
 opcoes:["Beija-Flor","Imperatriz","Unidos da Tijuca","Mangueira"],fonte:"Beija-Flor"});
Q({id:"rj073",estado:RJ,nivel:"medio",ano:2004,categoria:"Desfiles",
 pergunta:"O famoso “carro do DNA” (2004), com pessoas formando a escultura, foi de qual escola?",
 opcoes:["Unidos da Tijuca","Beija-Flor","Viradouro","Grande Rio"],
 curiosidade:"Criação de Paulo Barros. A Tijuca foi vice naquele ano.",fonte:"Unidos da Tijuca 2004"});
Q({id:"rj074",estado:RJ,nivel:"dificil",ano:2006,categoria:"Polêmicas",
 pergunta:"A Vila Isabel foi campeã em 2006 com “Soy Loco por Ti, América”. Qual país foi associado ao patrocínio do enredo?",
 opcoes:["Venezuela","Cuba","Argentina","Bolívia"],fonte:"Imprensa (2006)",conferir:true});
Q({id:"rj075",estado:RJ,nivel:"dificil",ano:2006,categoria:"História",
 pergunta:"Inaugurada em 2006 na Gamboa, a Cidade do Samba reúne o quê?",
 opcoes:["Os barracões das escolas do Grupo Especial","Os ensaios técnicos","O museu do carnaval","A apuração das notas"],
 curiosidade:"Um incêndio em fevereiro de 2011 destruiu alegorias e fantasias de Grande Rio, Portela e União da Ilha.",fonte:"Cidade do Samba"});
Q({id:"rj076",estado:RJ,nivel:"dificil",ano:2007,categoria:"Enredos",
 pergunta:"Qual continente foi tema do título da Beija-Flor em 2007?",
 opcoes:["África","América","Ásia","Europa"],
 curiosidade:"O enredo era “Áfricas: do Berço Real à Corte Brasiliana”.",fonte:"Beija-Flor 2007"});
Q({id:"rj077",estado:RJ,nivel:"extremo",ano:2008,categoria:"Enredos",
 pergunta:"O título da Beija-Flor em 2008, “Macapaba”, homenageava qual estado?",
 opcoes:["Amapá","Pará","Amazonas","Roraima"],
 curiosidade:"“Macapaba: Equinócio Solar, Viagens Fantásticas ao Meio do Mundo” fazia referência à linha do Equador, que passa por Macapá.",fonte:"Beija-Flor 2008"});
Q({id:"rj078",estado:RJ,nivel:"medio",ano:2009,categoria:"Campeãs",
 pergunta:"Qual escola foi campeã em 2009 com o enredo “Tambor”?",
 opcoes:["Salgueiro","Mocidade","Portela","Unidos da Tijuca"],fonte:"Salgueiro 2009"});

/* ---------- 2010–2026 ---------- */
Q({id:"rj090",estado:RJ,nivel:"medio",ano:2010,categoria:"Desfiles",
 pergunta:"A comissão de frente da Unidos da Tijuca em 2010, campeã com “É Segredo!”, ficou famosa por quê?",
 opcoes:["Os bailarinos trocavam de roupa num piscar de olhos","Os bailarinos voavam com cabos","A comissão desfilou no escuro","Usava robôs"],fonte:"Unidos da Tijuca 2010"});
Q({id:"rj091",estado:RJ,nivel:"facil",ano:2011,categoria:"Enredos",
 pergunta:"Em 2011 a Beija-Flor foi campeã homenageando qual cantor?",
 opcoes:["Roberto Carlos","Caetano Veloso","Zeca Pagodinho","Martinho da Vila"],fonte:"Beija-Flor 2011"});
Q({id:"rj092",estado:RJ,nivel:"medio",ano:2012,categoria:"Enredos",
 pergunta:"A Unidos da Tijuca foi campeã em 2012 homenageando qual artista?",
 opcoes:["Luiz Gonzaga","Dorival Caymmi","Jackson do Pandeiro","Dominguinhos"],fonte:"Unidos da Tijuca 2012"});
Q({id:"rj093",estado:RJ,nivel:"dificil",ano:2012,categoria:"História",
 pergunta:"Em 2012 o Sambódromo foi reformado para completar o projeto original de Niemeyer. O que foi demolido?",
 opcoes:["O prédio de uma antiga fábrica de cerveja","A Praça da Apoteose","Os camarotes do setor 1","A torre de TV"],fonte:"Reforma do Sambódromo (2012)"});
Q({id:"rj094",estado:RJ,nivel:"medio",ano:2013,categoria:"Enredos",
 pergunta:"A Vila Isabel foi campeã em 2013 com um enredo sobre qual tema?",
 opcoes:["A agricultura e o homem do campo","O petróleo","A Amazônia","O café"],
 curiosidade:"A carnavalesca era Rosa Magalhães.",fonte:"Vila Isabel 2013"});
Q({id:"rj095",estado:RJ,nivel:"facil",ano:2014,categoria:"Enredos",
 pergunta:"Em 2014 a Unidos da Tijuca foi campeã homenageando qual ídolo do esporte?",
 opcoes:["Ayrton Senna","Pelé","Garrincha","Guga"],fonte:"Unidos da Tijuca 2014"});
Q({id:"rj096",estado:RJ,nivel:"medio",ano:2015,categoria:"Polêmicas",
 pergunta:"O título da Beija-Flor em 2015 foi polêmico porque o enredo homenageava qual país, governado havia décadas por Teodoro Obiang?",
 opcoes:["Guiné Equatorial","Angola","Gabão","Camarões"],fonte:"Imprensa (2015)"});
Q({id:"rj097",estado:RJ,nivel:"facil",ano:2016,categoria:"Enredos",
 pergunta:"Em 2016 a Mangueira foi campeã homenageando qual cantora?",
 opcoes:["Maria Bethânia","Elza Soares","Alcione","Beth Carvalho"],
 curiosidade:"O enredo era “A Menina dos Olhos de Oyá”. Em 2027 a Mangueira volta a Oyá com “Oyá Por Nós”.",fonte:"Mangueira 2016"});
Q({id:"rj098",estado:RJ,nivel:"medio",ano:2017,categoria:"Julgamento",
 pergunta:"O título de 2017 ficou dividido entre a Portela e qual escola, depois de a Liesa rever uma nota?",
 opcoes:["Mocidade","Salgueiro","Mangueira","Beija-Flor"],fonte:"Liesa / imprensa (2017)"});
Q({id:"rj099",estado:RJ,nivel:"dificil",ano:2017,categoria:"Enredos",
 pergunta:"O enredo da Portela campeã em 2017 falava de quê?",
 opcoes:["Rios","Águias","Madureira","A Velha Guarda"],
 curiosidade:"O título era “Quem Nunca Sentiu o Corpo Arrepiar ao Ver Esse Rio Passar…”. A Portela não vencia desde 1984.",fonte:"Portela 2017"});
Q({id:"rj100",estado:RJ,nivel:"dificil",ano:2017,categoria:"História",
 pergunta:"O carnaval de 2017 teve dois acidentes graves com carros alegóricos. Quais escolas estavam envolvidas?",
 opcoes:["Paraíso do Tuiuti e Unidos da Tijuca","Mangueira e Portela","Beija-Flor e Grande Rio","Salgueiro e Vila Isabel"],fonte:"Imprensa (2017)"});
Q({id:"rj101",estado:RJ,nivel:"medio",ano:2018,categoria:"Enredos",
 pergunta:"“Monstro É Aquele que Não Sabe Amar”, título da Beija-Flor em 2018, partia de qual personagem da literatura?",
 opcoes:["Frankenstein","Drácula","O Corcunda de Notre-Dame","O Médico e o Monstro"],fonte:"Beija-Flor 2018"});
Q({id:"rj102",estado:RJ,nivel:"dificil",ano:2018,categoria:"Desfiles",
 pergunta:"A Paraíso do Tuiuti foi vice em 2018 com “Meu Deus, Meu Deus, Está Extinta a Escravidão?”. Que figura satírica marcou o desfile?",
 opcoes:["Um “vampiro neoliberalista”","Um palhaço engravatado","Um robô","Um rato gigante"],fonte:"Paraíso do Tuiuti 2018"});
Q({id:"rj103",estado:RJ,nivel:"medio",ano:2019,categoria:"Enredos",
 pergunta:"“História pra Ninar Gente Grande”, título de 2019, é de qual escola?",
 opcoes:["Mangueira","Portela","Salgueiro","Vila Isabel"],
 curiosidade:"O samba cita Marielle Franco, os Malês e Luísa Mahin.",fonte:"Mangueira 2019"});
Q({id:"rj104",estado:RJ,nivel:"medio",ano:2020,categoria:"Enredos",
 pergunta:"A Viradouro foi campeã em 2020 homenageando as Ganhadeiras de qual lugar?",
 opcoes:["Itapuã","Cachoeira","Pelourinho","Ilha de Maré"],fonte:"Viradouro 2020"});
Q({id:"rj105",estado:RJ,nivel:"medio",ano:2020,categoria:"Enredos",
 pergunta:"Em 2020 a Mangueira causou polêmica ao mostrar Jesus de que forma?",
 opcoes:["Como um jovem negro da favela","Como um palhaço","Como um político","Como um samurai"],
 curiosidade:"O enredo era “A Verdade Vos Fará Livre”.",fonte:"Mangueira 2020"});
Q({id:"rj106",estado:RJ,nivel:"facil",ano:2021,categoria:"História",
 pergunta:"Por que não houve desfile do Grupo Especial em 2021?",
 opcoes:["Pandemia de Covid-19","Reforma do Sambódromo","Greve das escolas","Falta de patrocínio"],fonte:"Liesa"});
Q({id:"rj107",estado:RJ,nivel:"medio",ano:2022,categoria:"História",
 pergunta:"Em que mês aconteceram os desfiles do carnaval de 2022 no Rio?",
 opcoes:["Abril","Fevereiro","Março","Julho"],fonte:"Liesa (2022)"});
Q({id:"rj108",estado:RJ,nivel:"medio",ano:2022,categoria:"Enredos",
 pergunta:"A Grande Rio ganhou seu primeiro título em 2022 com um enredo sobre qual entidade?",
 opcoes:["Exu","Oxóssi","Ogum","Xangô"],
 curiosidade:"“Fala, Majeté! Sete Chaves de Exu”, dos carnavalescos Gabriel Haddad e Leonardo Bora.",fonte:"Grande Rio 2022"});
Q({id:"rj109",estado:RJ,nivel:"medio",ano:2023,categoria:"Enredos",
 pergunta:"A Imperatriz foi campeã em 2023 com uma saga de cordel sobre qual personagem?",
 opcoes:["Lampião","Antônio Conselheiro","Padre Cícero","Maria Bonita"],fonte:"Imperatriz 2023"});
Q({id:"rj110",estado:RJ,nivel:"dificil",categoria:"Personagens",
 pergunta:"Qual carnavalesco foi campeão pela Mangueira em 2016 e 2019 e pela Imperatriz em 2023?",
 opcoes:["Leandro Vieira","Paulo Barros","Renato Lage","Tarcísio Zanon"],fonte:"Mangueira e Imperatriz"});
Q({id:"rj111",estado:RJ,nivel:"dificil",ano:2024,categoria:"Enredos",
 pergunta:"A Viradouro venceu em 2024 com o culto à serpente Dangbé. De qual antigo reino africano vem esse culto?",
 opcoes:["Daomé (atual Benin)","Reino do Congo","Império do Mali","Reino de Axum"],
 curiosidade:"O enredo “Arroboboi, Dangbé” falava do culto vodum em Uidá e das guerreiras que o protegiam.",fonte:"Viradouro 2024"});
Q({id:"rj112",estado:RJ,nivel:"medio",ano:2025,categoria:"Enredos",
 pergunta:"A Beija-Flor foi campeã em 2025 homenageando qual figura histórica da própria escola?",
 opcoes:["Laíla","Joãosinho Trinta","Anísio Abraão David","Neguinho da Beija-Flor"],
 curiosidade:"Laíla foi diretor de carnaval da Beija-Flor por décadas.",fonte:"Beija-Flor 2025"});
Q({id:"rj113",estado:RJ,nivel:"facil",ano:2026,categoria:"Campeãs",
 pergunta:"Qual escola foi campeã em 2026, homenageando um mestre de bateria?",
 opcoes:["Viradouro","Beija-Flor","Vila Isabel","Mangueira"],
 curiosidade:"O homenageado foi o Mestre Ciça, regente da própria bateria da Viradouro.",fonte:"Apuração Liesa, 18/02/2026"});
Q({id:"rj114",estado:RJ,nivel:"dificil",ano:2026,categoria:"Julgamento",
 pergunta:"Por quanto a Viradouro venceu Beija-Flor e Vila Isabel em 2026?",
 opcoes:["0,1 ponto","0,5 ponto","1 ponto","Empate, decidido no desempate"],
 curiosidade:"A Viradouro fez 270 pontos e só teve duas notas 9,9 descartadas.",fonte:"Apuração Liesa, 18/02/2026"});
Q({id:"rj115",estado:RJ,nivel:"extremo",ano:2026,categoria:"Campeãs",
 pergunta:"A Viradouro tem 4 títulos. Em quais anos?",
 opcoes:["1997, 2020, 2024 e 2026","1997, 2018, 2020 e 2026","1999, 2020, 2024 e 2026","1997, 2004, 2020 e 2026"],
 fonte:"Imprensa (fev/2026)"});
Q({id:"rj116",estado:RJ,nivel:"medio",ano:2026,categoria:"História",
 pergunta:"Qual escola foi rebaixada em 2026, num ano em que homenageou o presidente Lula?",
 opcoes:["Acadêmicos de Niterói","São Clemente","Império Serrano","União da Ilha"],fonte:"Apuração Liesa, 2026"});

/* ---------- Escolas, símbolos, personagens e julgamento ---------- */
Q({id:"rj130",estado:RJ,nivel:"facil",categoria:"Escolas",
 pergunta:"Qual escola tem mais títulos na história do carnaval carioca?",
 opcoes:["Portela","Mangueira","Beija-Flor","Salgueiro"],curiosidade:"São 22 títulos.",fonte:"Portela; Billboard Brasil"});
Q({id:"rj131",estado:RJ,nivel:"facil",categoria:"Escolas",
 pergunta:"Qual é o símbolo da Portela?",opcoes:["Águia","Coroa","Estrela","Pavão"],fonte:"Portela"});
Q({id:"rj132",estado:RJ,nivel:"facil",categoria:"Escolas",
 pergunta:"A coroa é o símbolo de qual escola?",
 opcoes:["Imperatriz Leopoldinense","Portela","Mocidade","Beija-Flor"],
 curiosidade:"O Império Serrano também tem uma coroa no símbolo.",fonte:"Imperatriz"});
Q({id:"rj133",estado:RJ,nivel:"facil",categoria:"Escolas",
 pergunta:"A estrela é o símbolo de qual escola?",
 opcoes:["Mocidade Independente de Padre Miguel","Salgueiro","Viradouro","Unidos da Tijuca"],fonte:"Mocidade"});
Q({id:"rj134",estado:RJ,nivel:"facil",categoria:"Escolas",
 pergunta:"De qual cidade é a Beija-Flor?",opcoes:["Nilópolis","Duque de Caxias","Nova Iguaçu","São João de Meriti"],fonte:"Beija-Flor"});
Q({id:"rj135",estado:RJ,nivel:"facil",categoria:"Escolas",
 pergunta:"De qual cidade é a Grande Rio?",opcoes:["Duque de Caxias","Niterói","Nilópolis","São Gonçalo"],fonte:"Grande Rio"});
Q({id:"rj136",estado:RJ,nivel:"facil",categoria:"Escolas",
 pergunta:"De qual cidade é a Viradouro?",opcoes:["Niterói","São Gonçalo","Maricá","Duque de Caxias"],fonte:"Viradouro"});
Q({id:"rj137",estado:RJ,nivel:"medio",categoria:"Escolas",
 pergunta:"De qual bairro é a Imperatriz Leopoldinense?",opcoes:["Ramos","Padre Miguel","Vila Isabel","Madureira"],fonte:"Imperatriz"});
Q({id:"rj138",estado:RJ,nivel:"medio",categoria:"Escolas",
 pergunta:"Qual escola é do bairro de Noel Rosa e de Martinho da Vila?",
 opcoes:["Unidos de Vila Isabel","Unidos da Tijuca","São Clemente","Salgueiro"],fonte:"Vila Isabel"});
Q({id:"rj139",estado:RJ,nivel:"medio",categoria:"Personagens",
 pergunta:"Qual canção de Paulinho da Viola é uma declaração de amor à Portela?",
 opcoes:["Foi um Rio que Passou em Minha Vida","Sinal Fechado","Pecado Capital","Coração Leviano"],fonte:"Paulinho da Viola"});
Q({id:"rj140",estado:RJ,nivel:"facil",categoria:"Personagens",
 pergunta:"De qual escola Jamelão foi intérprete por décadas?",opcoes:["Mangueira","Portela","Salgueiro","Império Serrano"],
 curiosidade:"Jamelão detestava ser chamado de “puxador”: dizia que era intérprete.",fonte:"Mangueira"});
Q({id:"rj141",estado:RJ,nivel:"facil",categoria:"Personagens",
 pergunta:"Qual intérprete ficou famoso pelo grito “Olha a Beija-Flor aí, gente!”?",
 opcoes:["Neguinho da Beija-Flor","Jamelão","Dominguinhos do Estácio","Quinho"],fonte:"Beija-Flor"});
Q({id:"rj142",estado:RJ,nivel:"medio",categoria:"Personagens",
 pergunta:"Quem foi o patrono histórico da Mocidade Independente?",
 opcoes:["Castor de Andrade","Anísio Abraão David","Capitão Guimarães","Natal da Portela"],
 curiosidade:"Anísio Abraão David é ligado à Beija-Flor, e o Capitão Guimarães à Vila Isabel e à Liesa.",fonte:"Mocidade"});
Q({id:"rj143",estado:RJ,nivel:"dificil",categoria:"Bateria",
 pergunta:"Qual mestre de bateria da Mocidade criou a famosa “paradinha”?",
 opcoes:["Mestre André","Mestre Ciça","Mestre Jorjão","Mestre Odilon"],fonte:"Mocidade"});
Q({id:"rj144",estado:RJ,nivel:"medio",categoria:"Bateria",
 pergunta:"“Não Existe Mais Quente” é o apelido da bateria de qual escola?",
 opcoes:["Mocidade","Salgueiro","Viradouro","Grande Rio"],fonte:"Mocidade"});
Q({id:"rj145",estado:RJ,nivel:"medio",categoria:"Bateria",
 pergunta:"“Furiosa” é o apelido da bateria de qual escola?",opcoes:["Salgueiro","Mocidade","Portela","Beija-Flor"],fonte:"Salgueiro"});
Q({id:"rj146",estado:RJ,nivel:"dificil",categoria:"Bateria",
 pergunta:"“Pura Cadência” é o apelido da bateria de qual escola?",opcoes:["Unidos da Tijuca","Vila Isabel","Imperatriz","São Clemente"],fonte:"Unidos da Tijuca"});
Q({id:"rj147",estado:RJ,nivel:"dificil",categoria:"Bateria",
 pergunta:"“Swingueira de Noel” é o apelido da bateria de qual escola?",opcoes:["Vila Isabel","Mangueira","Estácio de Sá","Portela"],fonte:"Vila Isabel"});
Q({id:"rj148",estado:RJ,nivel:"dificil",categoria:"Bateria",
 pergunta:"“Tabajara do Samba” é o apelido da bateria de qual escola?",opcoes:["Portela","Império Serrano","Mangueira","Salgueiro"],fonte:"Portela"});
Q({id:"rj149",estado:RJ,nivel:"dificil",categoria:"Bateria",
 pergunta:"“Invocada” é o apelido da bateria de qual escola?",opcoes:["Grande Rio","Viradouro","Beija-Flor","Imperatriz"],fonte:"Grande Rio"});
Q({id:"rj150",estado:RJ,nivel:"extremo",categoria:"Bateria",
 pergunta:"A bateria da Mangueira é famosa por uma característica rara. Qual?",
 opcoes:["Toca com um só surdo marcador, sem o surdo de resposta","Não usa tamborins","Desfila sem cuíca","Toca sempre em andamento lento"],
 fonte:"Mangueira",conferir:true});
Q({id:"rj151",estado:RJ,nivel:"facil",categoria:"Desfiles",
 pergunta:"Quem carrega a bandeira (o pavilhão) da escola no desfile?",
 opcoes:["A porta-bandeira","A rainha de bateria","A madrinha da escola","A primeira baiana"],fonte:"Regulamento"});
Q({id:"rj152",estado:RJ,nivel:"medio",categoria:"Desfiles",
 pergunta:"Qual ala é obrigatória nos desfiles e homenageia as “tias” do início do samba?",
 opcoes:["Ala das baianas","Ala das crianças","Velha guarda","Ala dos compositores"],fonte:"Regulamento Liesa",conferir:true});
Q({id:"rj153",estado:RJ,nivel:"medio",categoria:"Julgamento",
 pergunta:"Quantos quesitos são julgados no Grupo Especial do Rio?",
 opcoes:["9","7","10","12"],
 curiosidade:"Bateria, samba-enredo, harmonia, evolução, enredo, alegorias e adereços, fantasias, comissão de frente e mestre-sala e porta-bandeira.",fonte:"Regulamento Liesa",conferir:true});
Q({id:"rj154",estado:RJ,nivel:"dificil",categoria:"Julgamento",
 pergunta:"Na apuração do Rio, o que acontece com a menor nota de cada quesito?",
 opcoes:["É descartada","Vale em dobro","Vira critério de desempate","É trocada pela média"],fonte:"Regulamento Liesa",conferir:true});
Q({id:"rj155",estado:RJ,nivel:"dificil",categoria:"Julgamento",
 pergunta:"Qual destes NÃO é um quesito julgado no Rio?",
 opcoes:["Rainha de bateria","Comissão de frente","Evolução","Harmonia"],fonte:"Regulamento Liesa"});
Q({id:"rj156",estado:RJ,nivel:"medio",categoria:"História",
 pergunta:"Em que dia acontece o Desfile das Campeãs?",
 opcoes:["No sábado depois do carnaval","Na Quarta-Feira de Cinzas","No domingo de carnaval","Na sexta antes do carnaval"],fonte:"Liesa"});
Q({id:"rj157",estado:RJ,nivel:"dificil",categoria:"Personagens",
 pergunta:"Qual porta-bandeira da Portela ficou conhecida como “Cisne da Passarela”?",
 opcoes:["Vilma Nascimento","Selminha Sorriso","Lucinha Nobre","Rute Alves"],fonte:"Portela"});
Q({id:"rj158",estado:RJ,nivel:"medio",categoria:"Personagens",
 pergunta:"Qual cantora, morta em 1983, era uma das portelenses mais famosas?",
 opcoes:["Clara Nunes","Elis Regina","Beth Carvalho","Clementina de Jesus"],fonte:"Portela"});
Q({id:"rj159",estado:RJ,nivel:"dificil",categoria:"Personagens",
 pergunta:"Quem foi o mestre de bateria homenageado pela Viradouro no título de 2026?",
 opcoes:["Mestre Ciça","Mestre Casagrande","Mestre Odilon","Mestre Fafá"],fonte:"Apuração Liesa, 2026"});
Q({id:"rj160",estado:RJ,nivel:"extremo",categoria:"Escolas",
 pergunta:"Qual destas escolas tem MENOS títulos no Grupo Especial?",
 opcoes:["Grande Rio","Vila Isabel","Unidos da Tijuca","Viradouro"],
 curiosidade:"A Grande Rio tem 1 título (2022), a Vila Isabel tem 3 (1988, 2006, 2013), a Tijuca 4 (1936, 2010, 2012, 2014) e a Viradouro 4.",fonte:"Títulos das escolas"});
Q({id:"rj161",estado:RJ,nivel:"medio",categoria:"Escolas",
 pergunta:"Qual escola ficou conhecida nos anos 1980 por enredos irreverentes e satíricos?",
 opcoes:["Caprichosos de Pilares","Imperatriz","Beija-Flor","Mocidade"],fonte:"Caprichosos de Pilares"});


/* ---------- Curiosidades confirmadas na lista oficial de campeãs ---------- */
Q({id:"rj170",estado:RJ,nivel:"extremo",ano:1938,categoria:"Julgamento",
 pergunta:"O que aconteceu com o julgamento do desfile de 1938?",
 opcoes:["As escolas desfilaram, mas não foram julgadas","Houve empate entre todas","A campeã foi decidida no sorteio","O desfile foi cancelado"],fonte:"Lista de campeãs do carnaval do Rio (Wikipédia)"});
Q({id:"rj171",estado:RJ,nivel:"extremo",ano:1952,categoria:"Julgamento",
 pergunta:"Por que o carnaval de 1952 não tem campeã?",
 opcoes:["A apuração não foi realizada","Choveu e o desfile foi cancelado","Todas as escolas foram desclassificadas","As escolas boicotaram o desfile"],fonte:"Lista de campeãs do carnaval do Rio (Wikipédia)"});
Q({id:"rj172",estado:RJ,nivel:"extremo",ano:1982,categoria:"Personagens",
 pergunta:"O título do Império Serrano em 1982 foi o primeiro de qual carnavalesca, que depois seria pentacampeã pela Imperatriz?",
 opcoes:["Rosa Magalhães","Maria Augusta","Lilian Rabello","Márcia Lage"],
 curiosidade:"Ela dividiu o carnaval de 1982 com Lícia Lacerda.",fonte:"Lista de campeãs do carnaval do Rio (Wikipédia)"});
Q({id:"rj173",estado:RJ,nivel:"dificil",ano:1943,categoria:"História",
 pergunta:"Durante a Segunda Guerra, quem aparece como autor dos enredos campeões da Portela de 1943 a 1945 (“Carnaval de Guerra”, “Brasil Glorioso”, “Motivos Patrióticos”)?",
 opcoes:["A Liga da Defesa Nacional","Paulo da Portela","O Departamento de Imprensa e Propaganda","O jornal O Globo"],fonte:"Lista de campeãs do carnaval do Rio (Wikipédia)"});
Q({id:"rj174",estado:RJ,nivel:"extremo",ano:2015,categoria:"Enredos",
 pergunta:"O enredo da Beija-Flor campeã em 2015 sobre a Guiné Equatorial começava com qual expressão — a mesma palavra que é o enredo da Viradouro em 2027?",
 opcoes:["“Um Griô Conta a História”","“Um Orixá Conta a História”","“Um Rei Conta a História”","“Um Tambor Conta a História”"],fonte:"Lista de campeãs do carnaval do Rio (Wikipédia); Liesa (2027)"});

/* ---------- Completar a letra ---------- */
Q({id:"rj200",estado:RJ,nivel:"dificil",ano:1989,tipo:"complete",categoria:"Sambas",
 pergunta:"Imperatriz 1989: complete os versos.",
 trecho:"Liberdade, liberdade!\nAbre as asas sobre nós\n____",
 opcoes:["E que a voz da igualdade\nSeja sempre a nossa voz","E que a luz da liberdade\nIlumine a nossa voz","E que a força da igualdade\nSeja a nossa união","E que o canto da verdade\nSeja sempre a nossa voz"],
 fonte:"Samba-enredo Imperatriz 1989"});
Q({id:"rj201",estado:RJ,nivel:"medio",ano:1993,tipo:"complete",categoria:"Sambas",
 pergunta:"Salgueiro 1993: complete os versos.",
 trecho:"Explode coração\nNa maior felicidade\n____",
 opcoes:["É lindo o meu Salgueiro\nContagiando, sacudindo essa cidade","É lindo o meu Salgueiro\nBalançando, sacudindo essa cidade","Vermelho e branco é o Salgueiro\nContagiando, sacudindo essa cidade","É lindo ver o Salgueiro\nContagiando a alegria da cidade"],
 fonte:"Samba-enredo Salgueiro 1993"});
Q({id:"rj202",estado:RJ,nivel:"dificil",ano:2019,tipo:"complete",categoria:"Sambas",
 pergunta:"Mangueira 2019: complete os versos.",
 trecho:"Brasil, meu nego\nDeixa eu te contar\n____",
 opcoes:["A história que a história não conta\nO avesso do mesmo lugar","A história que o livro não conta\nO outro lado do mesmo lugar","A história que ninguém te contou\nO avesso do mesmo lugar","A história que a escola não conta\nO verso do mesmo lugar"],
 fonte:"Samba-enredo Mangueira 2019"});
Q({id:"rj203",estado:RJ,nivel:"dificil",ano:1988,tipo:"complete",categoria:"Sambas",
 pergunta:"Vila Isabel 1988 (Kizomba): complete os versos.",
 trecho:"Valeu, Zumbi!\nO grito forte dos Palmares\n____",
 opcoes:["Que correu terras, céus e mares\nInfluenciando a abolição","Que ecoou por terras e mares\nAnunciando a abolição","Que cruzou os sete mares\nInspirando a abolição","Que correu terra, céu e mar\nProclamando a libertação"],
 fonte:"Samba-enredo Vila Isabel 1988"});
Q({id:"rj204",estado:RJ,nivel:"extremo",ano:1988,tipo:"complete",categoria:"Sambas",
 pergunta:"Mangueira 1988 (“100 Anos de Liberdade, Realidade ou Ilusão?”): complete os versos.",
 trecho:"Será que já raiou a liberdade\nOu se foi tudo ilusão\nSerá, oh, será\n____",
 opcoes:["Que a Lei Áurea tão sonhada\nHá tanto tempo assinada\nNão foi o fim da escravidão","Que a Lei Áurea assinada\nPela princesa tão sonhada\nFoi o fim da escravidão","Que a liberdade tão sonhada\nHá cem anos proclamada\nNão passou de ilusão","Que a Lei Áurea tão falada\nHá tanto tempo esperada\nNão libertou nossa nação"],
 fonte:"Samba-enredo Mangueira 1988"});
Q({id:"rj205",estado:RJ,nivel:"medio",ano:1971,tipo:"complete",categoria:"Sambas",
 pergunta:"Salgueiro 1971 (“Festa para um Rei Negro”): complete o refrão.",
 trecho:"Olelê, olalá\n____",
 opcoes:["Pega no ganzê\nPega no ganzá","Bate no ganzê\nToca o ganzá","Pega no agogô\nToca o ganzá","Bate o tambor\nPega no ganzá"],
 fonte:"Samba-enredo Salgueiro 1971"});
Q({id:"rj206",estado:RJ,nivel:"dificil",ano:1982,tipo:"complete",categoria:"Sambas",
 pergunta:"União da Ilha 1982 (“É Hoje”): complete os versos.",
 trecho:"É hoje o dia da alegria\nE a tristeza nem pode pensar em chegar\n____",
 opcoes:["Diga espelho meu\nSe há na avenida alguém mais feliz que eu","Diga espelho meu\nSe há na cidade alguém mais feliz que eu","Me diga, espelho meu\nQuem na avenida é mais feliz do que eu","Diga, coração\nSe há na avenida alguém mais feliz que eu"],
 fonte:"Samba-enredo União da Ilha 1982"});
Q({id:"rj207",estado:RJ,nivel:"extremo",ano:1978,tipo:"complete",categoria:"Sambas",
 pergunta:"União da Ilha 1978 (“O Amanhã”): complete os versos.",
 trecho:"Como será o amanhã?\nResponda quem puder\n____",
 opcoes:["O que irá me acontecer\nO meu destino será como Deus quiser","O que vai me acontecer\nMeu destino é o que Deus quiser","O que irá acontecer\nO meu destino é só Deus quem vai dizer","Quem é que vai saber\nO meu destino será como Deus quiser"],
 fonte:"Samba-enredo União da Ilha 1978",conferir:true});
Q({id:"rj208",estado:RJ,nivel:"extremo",ano:1964,tipo:"complete",categoria:"Sambas",
 pergunta:"Império Serrano 1964 (“Aquarela Brasileira”): complete os versos.",
 trecho:"Vejam esta maravilha de cenário\nÉ um episódio relicário\n____",
 opcoes:["Que o artista num sonho genial\nEscolheu para este carnaval","Que o poeta num sonho genial\nEscolheu para este carnaval","Que o artista num sonho real\nTrouxe para este carnaval","Que o sambista num sonho genial\nPintou para este carnaval"],
 fonte:"Samba-enredo Império Serrano 1964",conferir:true});
Q({id:"rj209",estado:RJ,nivel:"dificil",ano:1982,tipo:"complete",categoria:"Sambas",
 pergunta:"Império Serrano 1982: complete o refrão.",
 trecho:"Bum bum paticumbum prugurundum\nO nosso samba, minha gente, é isso aí, é isso aí\nBum bum paticumbum prugurundum\n____",
 opcoes:["Contagiando a Marquês de Sapucaí","Sacudindo a Marquês de Sapucaí","Contagiando a passarela do Império","Balançando a Marquês de Sapucaí"],
 fonte:"Samba-enredo Império Serrano 1982",conferir:true});

/* ---------- Carnaval 2027 ---------- */
Q({id:"rj300",estado:RJ,nivel:"medio",ano:2027,categoria:"2027",
 pergunta:"Qual escola estreia no Grupo Especial em 2027, com um enredo sobre Darcy Ribeiro?",
 opcoes:["União de Maricá","Acadêmicos de Niterói","Império Serrano","Unidos de Padre Miguel"],
 curiosidade:"A União de Maricá foi campeã da Série Ouro em 2026. O enredo é “Utopia Brasil: Darcy Ribeiro”.",fonte:"Carnaval.rio; Correio (2026)"});
Q({id:"rj301",estado:RJ,nivel:"dificil",ano:2027,categoria:"2027",
 pergunta:"A Portela homenageia em 2027 um de seus maiores baluartes, com o enredo “Ao Mestre, com Carinho”. Quem?",
 opcoes:["Monarco","Paulinho da Viola","Candeia","Zé Kéti"],
 curiosidade:"O enredo é assinado por Paulo Barros.",fonte:"SRzd (2026)"});
Q({id:"rj302",estado:RJ,nivel:"medio",ano:2027,categoria:"2027",
 pergunta:"A Paraíso do Tuiuti homenageia em 2027 a “mãe preta do samba”. Quem?",
 opcoes:["Tia Ciata","Dona Ivone Lara","Clementina de Jesus","Tia Surica"],fonte:"Carnaval.rio (2026)"});
Q({id:"rj303",estado:RJ,nivel:"dificil",ano:2027,categoria:"2027",
 pergunta:"A Vila Isabel adapta em 2027 qual romance de Itamar Vieira Junior?",
 opcoes:["Torto Arado","Salvar o Fogo","Vidas Secas","Grande Sertão: Veredas"],fonte:"Carnaval.rio (2026)"});
Q({id:"rj304",estado:RJ,nivel:"extremo",ano:2027,categoria:"2027",
 pergunta:"A Unidos da Tijuca leva em 2027 “A Cabeça do Santo”, inspirado no livro de qual autora?",
 opcoes:["Socorro Acioli","Conceição Evaristo","Ana Maria Gonçalves","Carolina Maria de Jesus"],fonte:"Carnaval.rio (2026)"});
Q({id:"rj305",estado:RJ,nivel:"extremo",ano:2027,categoria:"2027",
 pergunta:"O enredo da Mocidade para 2027, “Latinamente Independente”, parte de qual obra do uruguaio Joaquín Torres García?",
 opcoes:["América Invertida","Abaporu","Guernica","Operários"],
 curiosidade:"No desenho, o mapa da América do Sul aparece de cabeça para baixo. O título completo é “Latinamente Independente – Nosso Norte é o Sul em Remanifesto”, de Jack Vasconcelos.",fonte:"Liesa (2027)"});
Q({id:"rj306",estado:RJ,nivel:"dificil",ano:2027,categoria:"2027",
 pergunta:"A Imperatriz conta em 2027 “A Memória do Rei e o Sumiço de Dona Júlia”. Quem é Dona Júlia?",
 opcoes:["Uma boneca sagrada do maracatu","Uma rainha de bateria","Uma escrava fugida","A primeira porta-bandeira"],fonte:"Carnaval.rio (2026)"});
Q({id:"rj307",estado:RJ,nivel:"medio",ano:2027,categoria:"2027",
 pergunta:"A Viradouro, atual campeã, leva em 2027 o enredo “Griô”. O que é um griô?",
 opcoes:["Um guardião da memória e das histórias, na tradição oral da África Ocidental","Um tipo de tambor sagrado","Um guerreiro do antigo Daomé","Uma dança de roda"],
 curiosidade:"O carnavalesco é Tarcísio Zanon.",fonte:"SRzd (2026)"});
Q({id:"rj308",estado:RJ,nivel:"extremo",ano:2027,categoria:"2027",
 pergunta:"O enredo da Grande Rio para 2027, “Sankofa Tabon”, fala de quem?",
 opcoes:["Africanos libertos no Brasil que voltaram à África","Indígenas da Amazônia","Imigrantes japoneses","Quilombolas do Maranhão"],
 curiosidade:"O título completo é “Sankofa Tabon: Os Retornados da Costa do Ouro e a Estrela Negra da Liberdade”.",fonte:"SRzd (2026)"});
Q({id:"rj309",estado:RJ,nivel:"medio",ano:2027,categoria:"2027",
 pergunta:"Qual orixá é o tema da Mangueira em 2027, com “Oyá Por Nós”?",
 opcoes:["Iansã","Iemanjá","Oxum","Nanã"],
 curiosidade:"Oyá é outro nome de Iansã. Em 2016 a Mangueira já havia sido campeã com “A Menina dos Olhos de Oyá”.",fonte:"Carnaval.rio (2026)"});
Q({id:"rj310",estado:RJ,nivel:"dificil",ano:2027,categoria:"2027",
 pergunta:"A Beija-Flor conta em 2027 a trajetória de Zeneida Lima. De que região do Brasil ela é?",
 opcoes:["Amazônia (Marajó, Pará)","Sertão nordestino","Pantanal","Pampa gaúcho"],
 curiosidade:"O enredo oficial é “Zeneida – O Sopro do Pó de Louro”, do carnavalesco João Vitor Araújo.",fonte:"Liesa (2027)",conferir:true});
Q({id:"rj311",estado:RJ,nivel:"medio",ano:2027,categoria:"2027",
 pergunta:"Qual escola revisita em 2027 a história de Xica da Silva, tema de um de seus títulos?",
 opcoes:["Salgueiro","Portela","Mangueira","Beija-Flor"],curiosidade:"O enredo é “Laroyê Xica da Silva: A História por trás da História”.",fonte:"Liesa (2027)"});

/* =====================================================================
   SÃO PAULO
   ===================================================================== */
const SP = "SP";

/* ---------- História ---------- */
Q({id:"sp001",estado:SP,nivel:"facil",categoria:"História",
 pergunta:"Onde desfilam hoje as escolas de samba de São Paulo?",
 opcoes:["Sambódromo do Anhembi","Avenida Paulista","Vale do Anhangabaú","Avenida Tiradentes"],fonte:"Liga-SP"});
Q({id:"sp002",estado:SP,nivel:"medio",ano:1991,categoria:"História",
 pergunta:"Em que ano foi inaugurado o Sambódromo do Anhembi?",
 opcoes:["1991","1984","1968","2000"],fonte:"Liga-SP; Redalyc (Cortejos na avenida)"});
Q({id:"sp003",estado:SP,nivel:"dificil",ano:1991,categoria:"História",
 pergunta:"Quem projetou o Sambódromo do Anhembi?",
 opcoes:["Oscar Niemeyer","Paulo Mendes da Rocha","Lina Bo Bardi","Ruy Ohtake"],
 curiosidade:"Niemeyer também assinou o Sambódromo do Rio (1984).",fonte:"Prefeitura de SP",conferir:true});
Q({id:"sp004",estado:SP,nivel:"dificil",ano:1968,categoria:"História",
 pergunta:"Em que ano o desfile das escolas de samba de São Paulo virou uma competição oficial?",
 opcoes:["1968","1935","1950","1991"],
 curiosidade:"Por lei, o carnaval só foi oficializado em 1990 (Lei Municipal 10.831), que passou a organização à prefeitura.",fonte:"Redalyc – Cortejos na avenida (1968–1990)"});
Q({id:"sp005",estado:SP,nivel:"extremo",ano:1970,categoria:"História",
 pergunta:"Qual foi o primeiro local dos desfiles oficiais em São Paulo, de 1968 a 1972?",
 opcoes:["Vale do Anhangabaú","Avenida São João","Avenida Tiradentes","Parque do Ibirapuera"],fonte:"Redalyc – Cortejos na avenida"});
Q({id:"sp006",estado:SP,nivel:"dificil",ano:1985,categoria:"História",
 pergunta:"Antes do Anhembi, entre 1977 e 1990, as escolas paulistanas desfilavam em qual avenida?",
 opcoes:["Avenida Tiradentes","Avenida São João","Avenida Ipiranga","Avenida Paulista"],
 curiosidade:"Entre 1973 e 1977 o desfile foi na Avenida São João.",fonte:"Redalyc – Cortejos na avenida"});
Q({id:"sp007",estado:SP,nivel:"extremo",ano:1991,categoria:"História",
 pergunta:"Quem era a secretária municipal de Cultura quando as escolas ganharam o Anhembi, em 1991?",
 opcoes:["Marilena Chaui","Marta Suplicy","Luiza Erundina","Ruth Cardoso"],
 curiosidade:"A prefeita era Luiza Erundina.",fonte:"Outra Cidade – Roteiro da folia em SP"});
Q({id:"sp008",estado:SP,nivel:"facil",categoria:"História",
 pergunta:"Em quais noites desfila o Grupo Especial de São Paulo?",
 opcoes:["Sexta e sábado","Domingo e segunda","Segunda e terça","Sábado e domingo"],
 curiosidade:"Em 2027 os desfiles serão nos dias 5 e 6 de fevereiro.",fonte:"Liga-SP"});
Q({id:"sp009",estado:SP,nivel:"dificil",categoria:"Escolas",
 pergunta:"Qual é a escola de samba mais antiga em atividade em São Paulo, fundada em 1937 por Madrinha Eunice?",
 opcoes:["Lavapés","Vai-Vai","Camisa Verde e Branco","Nenê de Vila Matilde"],fonte:"Lavapés",conferir:true});
Q({id:"sp010",estado:SP,nivel:"dificil",categoria:"Escolas",
 pergunta:"A Vai-Vai começou, em 1930, como o quê?",
 opcoes:["Um cordão carnavalesco","Uma torcida de futebol","Um time de várzea","Um bloco de sujos"],
 curiosidade:"Só décadas depois virou escola de samba.",fonte:"Vai-Vai",conferir:true});
Q({id:"sp011",estado:SP,nivel:"extremo",categoria:"Escolas",
 pergunta:"A Camisa Verde e Branco tem origem num antigo cordão de qual bairro?",
 opcoes:["Barra Funda","Bixiga","Casa Verde","Vila Matilde"],fonte:"Camisa Verde e Branco",conferir:true});
Q({id:"sp012",estado:SP,nivel:"dificil",categoria:"Personagens",
 pergunta:"Quem foi o fundador da Nenê de Vila Matilde, que deu nome à escola?",
 opcoes:["Seu Nenê (Alberto Alves da Silva)","Geraldo Filme","Madrinha Eunice","Seu Carlão"],fonte:"Nenê de Vila Matilde",conferir:true});

/* ---------- Escolas ---------- */
Q({id:"sp020",estado:SP,nivel:"facil",categoria:"Escolas",
 pergunta:"Qual é a maior campeã do carnaval de São Paulo?",
 opcoes:["Vai-Vai","Mocidade Alegre","Nenê de Vila Matilde","Rosas de Ouro"],
 curiosidade:"São 15 títulos. Em 2027 a escola busca o 16º.",fonte:"Jovem Pan; Wikipédia (lista de campeãs)"});
Q({id:"sp021",estado:SP,nivel:"facil",categoria:"Escolas",
 pergunta:"De qual bairro é a Vai-Vai?",opcoes:["Bixiga (Bela Vista)","Barra Funda","Casa Verde","Limão"],fonte:"Vai-Vai"});
Q({id:"sp022",estado:SP,nivel:"facil",categoria:"Escolas",
 pergunta:"Quais são as cores da Vai-Vai?",opcoes:["Preto e branco","Verde e branco","Azul e rosa","Vermelho e branco"],fonte:"Vai-Vai"});
Q({id:"sp023",estado:SP,nivel:"facil",categoria:"Escolas",
 pergunta:"A Gaviões da Fiel nasceu da torcida de qual clube?",opcoes:["Corinthians","Palmeiras","São Paulo","Santos"],fonte:"Gaviões da Fiel"});
Q({id:"sp024",estado:SP,nivel:"facil",categoria:"Escolas",
 pergunta:"A Mancha Verde é ligada à torcida de qual clube?",opcoes:["Palmeiras","Corinthians","São Paulo","Portuguesa"],fonte:"Mancha Verde"});
Q({id:"sp025",estado:SP,nivel:"medio",categoria:"Escolas",
 pergunta:"A Dragões da Real é ligada à torcida de qual clube?",opcoes:["São Paulo","Corinthians","Palmeiras","Santos"],fonte:"Dragões da Real"});
Q({id:"sp026",estado:SP,nivel:"medio",categoria:"Escolas",
 pergunta:"Qual destas escolas NÃO nasceu de uma torcida organizada?",
 opcoes:["Vai-Vai","Gaviões da Fiel","Mancha Verde","Dragões da Real"],fonte:"Vai-Vai"});
Q({id:"sp027",estado:SP,nivel:"medio",categoria:"Escolas",
 pergunta:"De qual bairro é a Mocidade Alegre?",opcoes:["Limão","Casa Verde","Brasilândia","Pompeia"],fonte:"Mocidade Alegre"});
Q({id:"sp028",estado:SP,nivel:"medio",categoria:"Escolas",
 pergunta:"Quais são as cores da Rosas de Ouro?",opcoes:["Azul e rosa","Verde e rosa","Vermelho e branco","Preto e branco"],fonte:"Rosas de Ouro",conferir:true});
Q({id:"sp029",estado:SP,nivel:"dificil",categoria:"Escolas",
 pergunta:"De qual bairro é a Águia de Ouro?",opcoes:["Pompeia","Tatuapé","Vila Maria","Limão"],fonte:"Águia de Ouro",conferir:true});
Q({id:"sp030",estado:SP,nivel:"dificil",categoria:"Escolas",
 pergunta:"Segundo o ranking de títulos, qual é a 3ª maior campeã de São Paulo?",
 opcoes:["Nenê de Vila Matilde","Camisa Verde e Branco","Rosas de Ouro","Gaviões da Fiel"],
 curiosidade:"Vai-Vai 15, Mocidade Alegre 13, Nenê de Vila Matilde 11, Camisa Verde e Branco 9, Rosas de Ouro 8.",fonte:"Jovem Pan (2025) + título da Mocidade Alegre em 2026"});
Q({id:"sp031",estado:SP,nivel:"extremo",categoria:"Escolas",
 pergunta:"Quantos títulos tem a Camisa Verde e Branco?",opcoes:["9","5","11","13"],fonte:"Jovem Pan (ranking 2025)"});
Q({id:"sp032",estado:SP,nivel:"dificil",categoria:"Escolas",
 pergunta:"Quantos títulos tem a Gaviões da Fiel no Grupo Especial?",
 opcoes:["4","1","2","7"],curiosidade:"1995, 1999, 2002 e 2003.",fonte:"Wikipédia (lista de campeãs); Jovem Pan"});

/* ---------- Campeãs: anos antigos ---------- */
Q({id:"sp040",estado:SP,nivel:"extremo",ano:1956,categoria:"Campeãs",
 pergunta:"Qual escola tem títulos em 1956, 1958, 1959 e 1960, a era de ouro dos primeiros concursos paulistanos?",
 opcoes:["Nenê de Vila Matilde","Lavapés","Vai-Vai","Camisa Verde e Branco"],fonte:"Wikipédia (lista de campeãs de SP)"});
Q({id:"sp041",estado:SP,nivel:"dificil",ano:1969,categoria:"Campeãs",
 pergunta:"Qual escola foi tricampeã em 1968, 1969 e 1970, nos primeiros anos da competição oficial?",
 opcoes:["Nenê de Vila Matilde","Vai-Vai","Mocidade Alegre","Camisa Verde e Branco"],fonte:"Wikipédia (lista de campeãs de SP)"});
Q({id:"sp042",estado:SP,nivel:"dificil",ano:1976,categoria:"Campeãs",
 pergunta:"Qual escola foi tetracampeã de 1974 a 1977?",
 opcoes:["Camisa Verde e Branco","Vai-Vai","Nenê de Vila Matilde","Mocidade Alegre"],fonte:"Lista de campeãs de SP"});
Q({id:"sp043",estado:SP,nivel:"dificil",ano:1978,categoria:"Campeãs",
 pergunta:"Em que ano a Vai-Vai conquistou seu primeiro título?",
 opcoes:["1978","1968","1986","1993"],fonte:"Wikipédia; Jovem Pan"});
Q({id:"sp044",estado:SP,nivel:"extremo",ano:1981,categoria:"Campeãs",
 pergunta:"Os títulos da Vai-Vai em 1981 e 1982 vieram numa disputa acirrada com qual rival?",
 opcoes:["Nenê de Vila Matilde","Camisa Verde e Branco","Rosas de Ouro","Mocidade Alegre"],fonte:"Wikipédia (lista de campeãs de SP)"});
Q({id:"sp045",estado:SP,nivel:"dificil",ano:1983,categoria:"Campeãs",
 pergunta:"Qual escola foi bicampeã em 1983 e 1984?",
 opcoes:["Rosas de Ouro","Vai-Vai","Camisa Verde e Branco","Nenê de Vila Matilde"],fonte:"Terra; CNN Brasil"});
Q({id:"sp046",estado:SP,nivel:"extremo",ano:1985,categoria:"Campeãs",
 pergunta:"Qual escola venceu em 1985, entre o bi da Rosas de Ouro e o tri da Vai-Vai?",
 opcoes:["Nenê de Vila Matilde","Camisa Verde e Branco","Mocidade Alegre","Unidos do Peruche"],fonte:"Wikipédia (títulos da Nenê)"});
Q({id:"sp047",estado:SP,nivel:"dificil",ano:1987,categoria:"Campeãs",
 pergunta:"A Vai-Vai foi tricampeã em quais anos?",
 opcoes:["1986, 1987 e 1988","1981, 1982 e 1983","1996, 1997 e 1998","1977, 1978 e 1979"],fonte:"Wikipédia; Jovem Pan"});
Q({id:"sp048",estado:SP,nivel:"extremo",ano:1989,categoria:"Campeãs",
 pergunta:"Qual escola foi campeã em 1989, ainda na Avenida Tiradentes?",
 opcoes:["Camisa Verde e Branco","Vai-Vai","Rosas de Ouro","Nenê de Vila Matilde"],fonte:"Band (campeãs desde 1968)"});
Q({id:"sp049",estado:SP,nivel:"medio",ano:1991,categoria:"Campeãs",
 pergunta:"Qual escola foi tricampeã em 1990, 1991 e 1992, os primeiros anos do Anhembi?",
 opcoes:["Rosas de Ouro","Vai-Vai","Gaviões da Fiel","Camisa Verde e Branco"],curiosidade:"Em 1990 e 1991 o título foi dividido com a Camisa Verde e Branco.",fonte:"Lista de campeãs de SP"});
Q({id:"sp050",estado:SP,nivel:"extremo",ano:1993,categoria:"Julgamento",
 pergunta:"Em 1993 o título foi dividido. Entre quais escolas?",
 opcoes:["Vai-Vai e Camisa Verde e Branco","Vai-Vai e Rosas de Ouro","Rosas de Ouro e Nenê","Gaviões e Vai-Vai"],fonte:"Band (campeãs desde 1968)"});
Q({id:"sp051",estado:SP,nivel:"dificil",ano:1994,categoria:"Campeãs",
 pergunta:"Qual foi o último título da Rosas de Ouro antes de um jejum que só terminou em 2010?",
 opcoes:["1994","1992","1999","2004"],fonte:"Terra; CNN Brasil"});
Q({id:"sp052",estado:SP,nivel:"medio",ano:1995,categoria:"Campeãs",
 pergunta:"Em que ano a Gaviões da Fiel ganhou seu primeiro título?",
 opcoes:["1995","1999","2002","1988"],fonte:"Wikipédia; Jovem Pan"});
Q({id:"sp053",estado:SP,nivel:"dificil",ano:1999,categoria:"Campeãs",
 pergunta:"A Vai-Vai conquistou quatro títulos seguidos. De que ano a que ano?",
 opcoes:["1998 a 2001","1986 a 1989","1996 a 1999","2000 a 2003"],fonte:"Wikipédia; Jovem Pan"});
Q({id:"sp054",estado:SP,nivel:"extremo",ano:2001,categoria:"Julgamento",
 pergunta:"Em 2001 o título foi dividido entre a Vai-Vai e qual escola?",
 opcoes:["Nenê de Vila Matilde","Gaviões da Fiel","X-9 Paulistana","Rosas de Ouro"],
 curiosidade:"Foi o último título da Nenê de Vila Matilde.",fonte:"Wikipédia (títulos da Nenê e da Vai-Vai)"});

/* ---------- Campeãs: 2002 em diante ---------- */
Q({id:"sp060",estado:SP,nivel:"medio",ano:2002,categoria:"Campeãs",
 pergunta:"Qual escola foi bicampeã em 2002 e 2003?",
 opcoes:["Gaviões da Fiel","Vai-Vai","Império de Casa Verde","Mocidade Alegre"],fonte:"Wikipédia; Jovem Pan"});
Q({id:"sp061",estado:SP,nivel:"dificil",ano:2004,categoria:"Campeãs",
 pergunta:"Qual escola foi campeã em 2004?",opcoes:["Mocidade Alegre","Império de Casa Verde","Vai-Vai","X-9 Paulistana"],fonte:"Correio Braziliense"});
Q({id:"sp062",estado:SP,nivel:"medio",ano:2006,categoria:"Campeãs",
 pergunta:"Qual escola foi bicampeã em 2005 e 2006?",opcoes:["Império de Casa Verde","Mocidade Alegre","Vai-Vai","Gaviões da Fiel"],fonte:"Imprensa (2006)"});
Q({id:"sp063",estado:SP,nivel:"dificil",ano:2008,categoria:"Campeãs",
 pergunta:"Quais são os três últimos títulos da Vai-Vai?",
 opcoes:["2008, 2011 e 2015","2001, 2008 e 2011","2011, 2015 e 2019","2000, 2001 e 2008"],fonte:"Wikipédia; Jovem Pan"});
Q({id:"sp064",estado:SP,nivel:"dificil",ano:2011,categoria:"Enredos",
 pergunta:"A Vai-Vai venceu em 2011 com “A Música Venceu”, homenagem a qual músico?",
 opcoes:["O maestro João Carlos Martins","Adoniran Barbosa","Tom Jobim","Villa-Lobos"],fonte:"Vai-Vai 2011",conferir:true});
Q({id:"sp065",estado:SP,nivel:"dificil",ano:2015,categoria:"Enredos",
 pergunta:"A Vai-Vai conquistou seu 15º título em 2015 homenageando qual cantora?",
 opcoes:["Elis Regina","Gal Costa","Clara Nunes","Rita Lee"],fonte:"Vai-Vai 2015"});
Q({id:"sp066",estado:SP,nivel:"medio",ano:2013,categoria:"Campeãs",
 pergunta:"Qual escola foi tricampeã em 2012, 2013 e 2014?",opcoes:["Mocidade Alegre","Vai-Vai","Império de Casa Verde","Rosas de Ouro"],fonte:"Imprensa (2014)"});
Q({id:"sp067",estado:SP,nivel:"medio",ano:2010,categoria:"Campeãs",
 pergunta:"Qual escola foi campeã em 2010 e só voltou a vencer 15 anos depois, em 2025?",
 opcoes:["Rosas de Ouro","Mocidade Alegre","Vai-Vai","Águia de Ouro"],fonte:"Terra; Agência Brasil (2025)"});
Q({id:"sp068",estado:SP,nivel:"medio",ano:2018,categoria:"Campeãs",
 pergunta:"Qual escola foi bicampeã em 2017 e 2018?",opcoes:["Acadêmicos do Tatuapé","Mocidade Alegre","Mancha Verde","Império de Casa Verde"],fonte:"Liga-SP"});
Q({id:"sp069",estado:SP,nivel:"medio",ano:2019,categoria:"Enredos",
 pergunta:"A Mancha Verde ganhou seu primeiro título em 2019 contando a história de qual princesa africana?",
 opcoes:["Aqualtune","Dandara","Tereza de Benguela","Luísa Mahin"],
 curiosidade:"Aqualtune é apontada como avó de Zumbi dos Palmares.",fonte:"Imprensa (2019)"});
Q({id:"sp070",estado:SP,nivel:"medio",ano:2020,categoria:"Campeãs",
 pergunta:"Qual escola conquistou o primeiro título de sua história em 2020?",
 opcoes:["Águia de Ouro","Dragões da Real","Tom Maior","Unidos de Vila Maria"],
 curiosidade:"O enredo falava sobre conhecimento e educação.",fonte:"Imprensa (2020)"});
Q({id:"sp071",estado:SP,nivel:"medio",ano:2022,categoria:"Enredos",
 pergunta:"A Mancha Verde foi campeã em 2022 com um enredo sobre:",
 opcoes:["A água (“Planeta Água”)","O café paulista","O futebol","A Amazônia"],fonte:"IstoÉ Dinheiro (2022)"});
Q({id:"sp072",estado:SP,nivel:"dificil",ano:2022,categoria:"História",
 pergunta:"No ano do título da Mancha Verde (2022), qual escola tradicional foi rebaixada?",
 opcoes:["Vai-Vai","Camisa Verde e Branco","Nenê de Vila Matilde","Rosas de Ouro"],fonte:"IstoÉ Dinheiro (2022)"});
Q({id:"sp073",estado:SP,nivel:"medio",ano:2024,categoria:"Campeãs",
 pergunta:"Qual escola foi campeã em 2023 e em 2024?",opcoes:["Mocidade Alegre","Mancha Verde","Rosas de Ouro","Acadêmicos do Tatuapé"],curiosidade:"Os enredos foram “Yasuke” (2023) e “Brasiléia Desvairada: a busca de Mário de Andrade por um país” (2024), ambos de Jorge Silveira.",fonte:"Lista de campeãs de SP"});
Q({id:"sp074",estado:SP,nivel:"dificil",ano:2023,categoria:"Enredos",
 pergunta:"O título da Mocidade Alegre em 2023 contou a história de Yasuke. Quem foi ele?",
 opcoes:["Um africano que virou samurai no Japão","Um rei do Congo","Um imperador etíope","Um navegador português"],fonte:"Mocidade Alegre 2023"});
Q({id:"sp075",estado:SP,nivel:"facil",ano:2025,categoria:"Campeãs",
 pergunta:"Qual escola foi campeã em 2025?",opcoes:["Rosas de Ouro","Mocidade Alegre","Acadêmicos do Tatuapé","Águia de Ouro"],fonte:"Band; Agência Brasil (2025)"});
Q({id:"sp076",estado:SP,nivel:"extremo",ano:2025,categoria:"Julgamento",
 pergunta:"A Rosas de Ouro venceu em 2025 no desempate, só na nota do último jurado. Contra qual escola?",
 opcoes:["Acadêmicos do Tatuapé","Mocidade Alegre","Mancha Verde","Gaviões da Fiel"],fonte:"Jovem Pan (2025)"});
Q({id:"sp077",estado:SP,nivel:"medio",ano:2025,categoria:"Escolas",
 pergunta:"Com o título de 2025, a Rosas de Ouro chegou a quantos títulos?",opcoes:["8","5","10","12"],fonte:"CNN Brasil; Jovem Pan (2025)"});
Q({id:"sp078",estado:SP,nivel:"facil",ano:2026,categoria:"Campeãs",
 pergunta:"Qual escola foi campeã em 2026 com “Malunga Léa, Rapsódia de uma Deusa Negra”, homenagem à atriz Léa Garcia?",
 opcoes:["Mocidade Alegre","Rosas de Ouro","Mancha Verde","Gaviões da Fiel"],
 curiosidade:"Foi o 13º título da Mocidade Alegre. O enredo sobre Mário de Andrade (“Brasiléia Desvairada”) foi o do título de 2024.",fonte:"Liga-SP; Lista de campeãs de SP"});
Q({id:"sp079",estado:SP,nivel:"dificil",ano:2026,categoria:"Escolas",
 pergunta:"Com o título de 2026, quantos títulos tem a Mocidade Alegre?",opcoes:["13","10","12","15"],fonte:"SBT News; Correio da Manhã (2026)"});


/* ---------- Curiosidades confirmadas na lista oficial de campeãs ---------- */
Q({id:"sp120",estado:SP,nivel:"extremo",ano:1968,categoria:"História",
 pergunta:"Quando o desfile paulistano foi oficializado, em 1968, o regulamento passou a copiar o do Rio. O que foi PROIBIDO?",
 opcoes:["Instrumentos de sopro","Carros alegóricos","Mulheres na bateria","Enredos sobre política"],
 curiosidade:"A figura do baliza foi extinta, o estandarte virou bandeira e a ala das baianas tornou-se obrigatória. O prefeito era Faria Lima.",fonte:"Lista de campeãs de SP (Wikipédia, cita Revista Histórica/Arquivo do Estado)"});
Q({id:"sp121",estado:SP,nivel:"extremo",ano:1950,categoria:"Campeãs",
 pergunta:"Qual escola foi tetracampeã nos concursos não oficiais de 1950 a 1953?",
 opcoes:["Lavapés Pirata Negro","Nenê de Vila Matilde","Unidos do Peruche","Vai-Vai"],
 curiosidade:"Os enredos eram assinados por Deolinda Madre, a Madrinha Eunice.",fonte:"Lista de campeãs de SP (Wikipédia)"});
Q({id:"sp122",estado:SP,nivel:"extremo",ano:1954,categoria:"Campeãs",
 pergunta:"Em 1954, uma escola de fora da capital ganhou o concurso paulistano. Qual?",
 opcoes:["Brasil de Santos","Garotos do Itaim","Unidos do Peruche","Lavapés"],fonte:"Lista de campeãs de SP (Wikipédia)"});
Q({id:"sp123",estado:SP,nivel:"extremo",ano:2004,categoria:"Campeãs",
 pergunta:"Qual é o maior jejum entre dois títulos de uma escola paulistana: 24 anos, de 1980 a 2004?",
 opcoes:["Mocidade Alegre","Rosas de Ouro","Nenê de Vila Matilde","Camisa Verde e Branco"],fonte:"Lista de campeãs de SP (Wikipédia)"});
Q({id:"sp124",estado:SP,nivel:"extremo",ano:1966,categoria:"Personagens",
 pergunta:"Qual sambista assinou enredos campeões da Unidos do Peruche nos anos 1960, como “Exaltação a Carlos Gomes” (1966)?",
 opcoes:["Geraldo Filme","Adoniran Barbosa","Seu Nenê","Pato N'Água"],fonte:"Lista de campeãs de SP (Wikipédia)"});
Q({id:"sp125",estado:SP,nivel:"dificil",ano:2027,categoria:"2027",
 pergunta:"A Mancha Verde vai homenagear em 2027 o universo literário de qual escritora?",
 opcoes:["Ruth Rocha","Ana Maria Machado","Cecília Meireles","Clarice Lispector"],
 curiosidade:"O enredo é “Ruth Rocha: a Palavra que Ensina a Criança a Voar!”. Em 2027 a Mancha desfila no Acesso 1.",fonte:"Liga-SP (2027)"});
Q({id:"sp126",estado:SP,nivel:"extremo",ano:1970,categoria:"Enredos",
 pergunta:"“Paulicéia Desvairada” deu título à Estácio de Sá no Rio em 1992. Qual escola paulistana já tinha vencido com um enredo de mesmo nome, em 1970?",
 opcoes:["Nenê de Vila Matilde","Vai-Vai","Mocidade Alegre","Camisa Verde e Branco"],fonte:"Listas de campeãs do Rio e de SP (Wikipédia)"});

/* ---------- Carnaval 2027 ---------- */
Q({id:"sp100",estado:SP,nivel:"medio",ano:2027,categoria:"2027",
 pergunta:"Quantas escolas desfilam no Grupo Especial de São Paulo em 2027?",opcoes:["14","12","16","10"],fonte:"Canal do Carnaval; SRzd (2026)"});
Q({id:"sp101",estado:SP,nivel:"dificil",ano:2027,categoria:"2027",
 pergunta:"Quais escolas subiram para o Grupo Especial de SP para 2027?",
 opcoes:["Acadêmicos do Tucuruvi e Pérola Negra","Vai-Vai e Nenê de Vila Matilde","Unidos do Peruche e X-9 Paulistana","Camisa Verde e Branco e Lavapés"],fonte:"SRzd (2026)"});
Q({id:"sp102",estado:SP,nivel:"medio",ano:2027,categoria:"2027",
 pergunta:"Qual escola homenageia Jovelina Pérola Negra no carnaval de 2027?",
 opcoes:["Pérola Negra","Acadêmicos do Tucuruvi","Barroca Zona Sul","Tom Maior"],
 curiosidade:"O enredo é “Sem Vacilar, Sem me Exibir: Sou Jovelina, a Pérola…”. A Tucuruvi leva “Ogbódirin, Ògbóni”.",fonte:"Liga-SP (2027)"});
Q({id:"sp103",estado:SP,nivel:"medio",ano:2027,categoria:"2027",
 pergunta:"Qual orixá é o tema da Gaviões da Fiel em 2027, com “É Noite de Gira na Casa de Ogum”?",
 opcoes:["Ogum","Xangô","Oxóssi","Exu"],fonte:"SRzd (2026)"});
Q({id:"sp104",estado:SP,nivel:"dificil",ano:2027,categoria:"2027",
 pergunta:"A Dragões da Real homenageia em 2027 qual cantor e compositor do pagode, chamado de “Príncipe”?",
 opcoes:["Reinaldo","Zeca Pagodinho","Arlindo Cruz","Jorge Aragão"],fonte:"SRzd (2026)"});
Q({id:"sp105",estado:SP,nivel:"dificil",ano:2027,categoria:"2027",
 pergunta:"Qual escola leva em 2027 o enredo “Eu Sou o Pão da Vida”, sobre pão, fé e partilha?",
 opcoes:["Tom Maior","Rosas de Ouro","Águia de Ouro","Colorado do Brás"],fonte:"SRzd (2026)"});
Q({id:"sp106",estado:SP,nivel:"extremo",ano:2027,categoria:"2027",
 pergunta:"A Camisa Verde e Branco fala da fauna brasileira em 2027, em “Ajuruetês – O Voo da Terra Brazil”. Por meio de qual ave?",
 opcoes:["O papagaio","A arara-azul","O tucano","O sabiá"],fonte:"SRzd (2026)"});
Q({id:"sp107",estado:SP,nivel:"dificil",ano:2027,categoria:"2027",
 pergunta:"Qual orixá aparece no enredo da Vai-Vai para 2027, “Três Obás de ___, A Mãe Bahia em Cantos, Cores e Memórias”?",
 opcoes:["Xangô","Ogum","Oxalá","Omolu"],
 curiosidade:"Os carnavalescos são Alexandre Louzada e Victor Santos. A Vai-Vai busca o 16º título.",fonte:"SRzd (2026)"});
Q({id:"sp108",estado:SP,nivel:"extremo",ano:2027,categoria:"2027",
 pergunta:"Qual escola paulistana tem enredo assinado por Paulo Barros em 2027?",
 opcoes:["Estrela do Terceiro Milênio","Mancha Verde","Gaviões da Fiel","Barroca Zona Sul"],
 curiosidade:"No Rio, Paulo Barros assina o enredo da Portela.",fonte:"SRzd (2026)"});
Q({id:"sp109",estado:SP,nivel:"dificil",ano:2027,categoria:"2027",
 pergunta:"Qual escola fala da liderança feminina em 2027 com “Elekô Obá Xirê – A Força da Mulher que Não se Curva”?",
 opcoes:["Barroca Zona Sul","Mocidade Alegre","Pérola Negra","Tom Maior"],fonte:"SRzd (2026)"});
Q({id:"sp110",estado:SP,nivel:"medio",ano:2027,categoria:"2027",
 pergunta:"Qual escola defende o título em 2027 com o enredo “Sete Anos de Mar, Sete Léguas de Encanto…”?",
 opcoes:["Mocidade Alegre","Rosas de Ouro","Vai-Vai","Mancha Verde"],fonte:"Canal do Carnaval (2026)"});
