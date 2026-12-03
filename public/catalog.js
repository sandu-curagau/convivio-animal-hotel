export const roomTypes = [
  {id:'olive', name:'Quarto Oliveira', rate:85, capacity:2, pets:1, area:22, image:'room-olive-angle', photos:[['room-olive','roomAlternate'],['room-olive-bath','roomBathroom']], description:'Luz suave, roupa de cama em linho e vista para as oliveiras.', amenities:'Wi-Fi · Ar condicionado · Cama para animal'},
  {id:'montado', name:'Quarto Montado', rate:105, capacity:3, pets:2, area:29, image:'room-montado-angle', photos:[['room-montado','roomAlternate'],['room-montado-terrace','roomTerrace']], description:'Um refúgio espaçoso com terraço para as manhãs sem pressa.', amenities:'Wi-Fi · Terraço · Cama para animal'},
  {id:'reguengos', name:'Suite Reguengos', rate:125, capacity:4, pets:2, area:38, image:'room-suite-angle', photos:[['room-suite','roomAlternate'],['room-suite-garden','roomGarden']], description:'Uma suite familiar com espaço para todos e acesso ao jardim.', amenities:'Wi-Fi · Jardim · Duas camas para animais'}
];

export const rooms = roomTypes.flatMap((type, i) => Array.from({length:5}, (_, j) => ({
  id: String(101 + i * 5 + j), type:type.id, rate:type.rate, active:true
})));

export const services = [
  ['stay','Alojamento pet-friendly','Quartos preparados para receber hóspedes de duas e quatro patas.',0,'room-montado',false],
  ['breakfast','Pequeno-almoço local','Pão alentejano, compotas, fruta da época e produtos de produtores locais.',12,'breakfast',true],
  ['daycare','Creche e acompanhamento','Horas de companhia e brincadeira orientada num espaço confortável.',18,'care',true],
  ['walk','Passeios acompanhados','Percursos tranquilos adaptados ao ritmo de cada animal.',10,'trail',true],
  ['play','Atividades recreativas','Jogos de estímulo e descoberta acompanhados pela equipa.',8,'play',false],
  ['groom','Banhos e higiene','Banho, escovagem e cuidados básicos de higiene por marcação.',16,'groom',true],
  ['nature','Experiências na natureza','Atividades ao ar livre para descobrir a paisagem e abrandar.',0,'trail',false],
  ['vet','Encaminhamento veterinário','Ajudamos a contactar clínicas veterinárias parceiras. A assistência médica é prestada por parceiros externos.',0,'vet',false]
].map(([id,name,description,price,image,extra]) => ({id,name,description,price,image,extra}));

export const experiences = [
  ['grove','Passeio pelo olival','Um passeio descontraído por caminhos rurais e olivais.',0,'trail',true,false],
  ['hike','Trilhos de Monsaraz','Caminhe entre montado, muros de pedra e vistas abertas sobre a região.',15,'trail',true,false],
  ['games','Jogos ao ar livre','Brincadeiras e exercícios de enriquecimento num espaço amplo.',8,'play',true,false],
  ['wine','Adegas do Alentejo','Uma visita e prova de vinhos com produtores da região.',28,'wine',false,true],
  ['stars','Noites de estrelas','Uma sessão de observação do céu conduzida por um guia local.',22,'stars',false,true],
  ['picnic','Piquenique alentejano','Um cesto com produtos regionais para partilhar à sombra das oliveiras.',24,'breakfast',true,false],
  ['heritage','Património de Monsaraz','Descubra as ruas caiadas e as histórias da vila com um guia local.',16,'village',true,true]
].map(([id,name,description,price,image,pets,partner]) => ({id,name,description,price,image,pets,partner}));

export const partners = [
  {id:'pat',name:'Patas do Alentejo',description:'Acolhimento e adoção responsável de cães.'},
  {id:'big',name:'Bigodes de Monsaraz',description:'Proteção de gatos, esterilização e acolhimento temporário.'},
  {id:'mon',name:'Amigos do Montado',description:'Rede de famílias de acolhimento e apoio veterinário.'}
];

const petSeeds = [
  ['bento','Bento','dog',3,'male','medium','Carinhoso e brincalhão','Foi acolhido perto de um olival e reencontrou a confiança com a sua família de acolhimento. Adora passeios tranquilos.','pat','available',true,true,'Passeios regulares.','Bom estado geral.','Ganhou confiança a passear com outros cães.'],
  ['luna','Luna','cat',2,'female','small','Curiosa e tranquila','Chegou ainda jovem à associação. Gosta de sonos demorados ao sol e aproxima-se quando se sente segura.','big','available',true,true,'Introdução gradual a novos espaços.','Bom estado geral.','Já explora as divisões novas com curiosidade.'],
  ['nero','Nero','dog',4,'male','medium','Leal e reservado','Nero foi acolhido depois de passar meses sozinho. Descobre aos poucos o prazer de brincar e de estar em companhia.','mon','available',true,false,'Ambiente calmo e rotina previsível.','Acompanhamento de rotina.','Já aceita passear com trela.'],
  ['pipa','Pipa','dog',1,'female','small','Enérgica e curiosa','Foi encontrada numa estrada rural. Hoje fica radiante quando chega a hora dos jogos de farejar.','pat','available',true,true,'Atividades de enriquecimento diárias.','Bom estado geral.','Aprendeu a procurar brinquedos pelo pátio.'],
  ['mimo','Mimo','cat',5,'male','small','Dócil e observador','Passou de uma colónia para uma casa de acolhimento e descobriu as alegrias de uma almofada quente.','big','process',false,true,'Lar sossegado.','Avaliação dentária periódica.','Adaptou-se bem à alimentação húmida.'],
  ['neve','Neve','dog',6,'female','large','Meiga e paciente','Passou a viver com uma família voluntária enquanto recuperava de uma lesão. Gosta de se deitar perto das pessoas.','mon','available',true,true,'Passeios curtos e frequentes.','Lesão antiga recuperada.','Mantém-se confortável em passeios curtos.'],
  ['simão','Simão','dog',2,'male','large','Sociável e ativo','Chegou ao abrigo com um irmão e tornou-se o primeiro a cumprimentar quem chega para passear.','pat','available',true,true,'Espaço para brincar e correr.','Bom estado geral.','Está a aprender a esperar junto ao portão.'],
  ['avelã','Avelã','cat',3,'female','small','Independente e afetuosa','Uma voluntária ganhou-lhe a confiança com pequenas rotinas. Agora Avelã procura colo ao fim do dia.','big','available',false,true,'Casa com janelas protegidas.','Bom estado geral.','Dorme tranquilamente perto dos outros gatos.'],
  ['tico','Tico','dog',2,'male','small','Animado e atento','Foi encontrado perto de uma aldeia e rapidamente fez amigos no abrigo. É pequeno e acompanha bem os passeios.','mon','adopted',true,true,'Rotina de exercício moderado.','Bom estado geral.','Foi recebido pela família adotante.'],
  ['bruma','Bruma','cat',7,'female','small','Serena e gentil','Mudou-se para uma família de acolhimento depois de perder a sua casa. Procura sempre um canto com boa luz.','big','available',true,false,'Escovagem frequente.','Acompanhamento devido à idade.','Aceita sessões curtas de escovagem.'],
  ['caju','Caju','dog',9,'male','large','Calmo e sociável','Caju adora ficar no pátio ao fim da tarde. Passou meses em recuperação e hoje dá passeios leves com os voluntários.','pat','available',true,true,'Alimentação adaptada e passeios suaves.','Acompanhamento das articulações.','A rotina de mobilidade tem corrido bem.'],
  ['iris','Íris','cat',1,'female','small','Brincalhona e confiante','Foi acolhida com a ninhada e cresceu a brincar com caixas de cartão. Gosta de companhia e de explorar.','big','adopted',true,true,'Brinquedos e espaço protegido.','Bom estado geral.','Já se adaptou à nova casa.']
].map(([id,name,species,age,sex,size,personality,story,partner,status,children,other,needs,health,news], i) => ({
  id,name,species,age,sex,size,personality,story,partner,status,children,other,needs,health,news,
  image:'animal-'+(i+1), vaccinated:true, neutered:i!==3
}));

const adoptionProfiles = {
  "bento": {
    "story": "Um trabalhador de um olival deu com o Bento enroscado junto a um muro de pedra, à saída de um caminho perto de Monsaraz. Deixou-lhe água e chamou a associação. Nos primeiros dias de acolhimento, o Bento ficava a observar do fundo do pátio. Um dia apareceu à porta com um brinquedo na boca e esperou que alguém o convidasse a brincar.",
    "personality": "O Bento é meigo e brincalhão. Gosta de passeios sem pressa e, quando quer companhia, traz o seu brinquedo e pousa-o aos pés de quem conhece. Depois da brincadeira, é capaz de passar a tarde inteira deitado por perto."
  },
  "luna": {
    "story": "A Luna foi encontrada ainda nova no pátio de um armazém, debaixo de umas paletes onde se abrigava à noite. Uma voluntária começou a passar por lá todos os dias até conseguir levá-la para uma casa de acolhimento. O primeiro sítio onde a Luna se atreveu a dormir fora do esconderijo foi uma cadeira onde batia o sol.",
    "personality": "A Luna é curiosa e tranquila. Primeiro observa de longe, depois aproxima-se para cheirar a mão que lhe estendem. Quando se sente em casa, gosta de brincar com uma fita e de se esticar ao sol depois da brincadeira."
  },
  "nero": {
    "story": "Durante meses, vizinhos viram o Nero junto a um celeiro devoluto. Um voluntário começou a ir lá à mesma hora e a sentar-se a alguma distância. Ao fim de várias visitas, o Nero aproximou-se por iniciativa própria e pôde ser acolhido. Em casa de acolhimento, aprendeu que o som da trela podia anunciar um passeio tranquilo.",
    "personality": "O Nero é reservado com desconhecidos e meigo com quem já conhece. Gosta de companhia calma e de saber o que esperar do dia. Quando ganha confiança, encosta-se de mansinho à perna da sua pessoa e fica ali a fazer companhia."
  },
  "pipa": {
    "story": "Encontraram a Pipa à beira de uma estrada rural, abrigada junto a um muro baixo. Uma automobilista parou e pediu ajuda à associação. No acolhimento, a Pipa descobriu os jogos de farejar. Assim que aprendeu a procurar brinquedos escondidos no pátio, passou a esperar pelo jogo junto à porta.",
    "personality": "A Pipa é uma cadela pequena, meiga e cheia de energia. Gosta de descobrir cheiros novos e de aprender jogos curtos. Quando fica cansada, acomoda-se ao lado de quem brincou com ela."
  },
  "mimo": {
    "story": "O Mimo vivia numa colónia junto a uns quintais. Uma voluntária reparou que ele esperava que os outros gatos comessem antes de se aproximar. Levou-o para uma casa de acolhimento, onde ele começou por observar tudo debaixo de uma cadeira. Hoje, a sua almofada junto à janela é o primeiro sítio onde o procuram.",
    "personality": "O Mimo é dócil e observador. Aproxima-se ao seu ritmo e gosta de companhia sossegada, sem ter de passar o tempo todo ao colo. É daqueles gatos que acabam por se instalar na divisão onde estão as pessoas de quem gostam."
  },
  "neve": {
    "story": "A Neve foi encontrada num caminho de terra, onde uma pessoa reparou que ela tinha dificuldade em apoiar uma pata. A associação acolheu-a e uma família voluntária recebeu-a durante a recuperação. No início, os passeios acabavam junto ao portão. Hoje a Neve reconhece o seu percurso curto e espera, tranquila, pela próxima saída.",
    "personality": "A Neve é meiga e paciente. Gosta de estar perto das pessoas e é capaz de se deitar ao lado de quem lê ou trabalha. Prefere passeios curtos e frequentes e aprecia as festas quando já se sente à vontade."
  },
  "simão": {
    "story": "O Simão e o irmão foram encontrados junto a um barracão desocupado. Chegaram juntos ao abrigo e, pouco depois, os voluntários já reconheciam o Simão por ser o primeiro a levantar-se quando alguém pegava numa trela. Tem aprendido a esperar pelo sinal antes de sair pelo portão, por mais contente que esteja.",
    "personality": "O Simão é sociável, afetuoso e cheio de vontade de brincar. Adora passear e procurar uma bola na relva. Dá-se bem com rotinas em que há tempo para correr, aprender e descansar ao lado de alguém."
  },
  "avelã": {
    "story": "A Avelã aparecia ao anoitecer num quintal, sempre junto ao mesmo muro. Uma voluntária começou a deixar-lhe comida num lugar sossegado e esperava sem se aproximar. A confiança cresceu devagar. Já em casa de acolhimento, a Avelã escolheu uma cadeira para dormir e, mais tarde, começou a subir ao colo ao fim do dia.",
    "personality": "A Avelã é independente e muito afetuosa quando toma a iniciativa. Gosta de observar pela janela e de se aproximar ao fim do dia, quando a casa está calma. Prefere que lhe deem tempo para escolher quando quer companhia."
  },
  "bruma": {
    "story": "Quando a Bruma perdeu a casa onde vivia, chegou ao acolhimento com a sua manta. Essa manta ficou durante dias no canto mais sossegado da divisão. Aos poucos, a Bruma começou a deixá-la para ir dormir na cadeira junto à janela quando o sol entrava na sala.",
    "personality": "A Bruma é serena e gentil, com gostos bem definidos. Procura os recantos com luz, aprecia uma escovagem curta e gosta de companhia sossegada. Fica mais à vontade num lar calmo onde possa ter os seus próprios espaços."
  },
  "caju": {
    "story": "Encontraram o Caju abrigado junto ao telheiro de uma quinta, a repousar longe do calor. A associação acompanhou-o durante meses de recuperação. Os primeiros passeios eram só uns passos até ao pátio. Agora faz pequenas voltas com os voluntários e gosta de acabar o dia naquele mesmo pátio, sentado à sombra.",
    "personality": "O Caju é meigo, tranquilo e sociável. Gosta de fazer companhia, de passear devagar e de parar para cheirar pelo caminho. Ao fim do dia, aprecia um sítio fresco onde se possa deitar perto de alguém."
  }
};

export const pets=petSeeds.map(pet=>({...pet,...adoptionProfiles[pet.id]}));
export const previousPetProfiles=Object.fromEntries(petSeeds
  .filter(pet=>Object.hasOwn(adoptionProfiles,pet.id))
  .map(({id,story,personality})=>[id,{story,personality}]));

export const campaigns = [
  {id:'care', name:'Cuidados para recomeçar', description:'Consultas e tratamentos para animais que acabaram de chegar à rede de acolhimento.', goal:1200, raised:780, partner:'mon', image:'care', destination:'vet'},
  {id:'food', name:'Tigelas cheias', description:'Alimentação para cães e gatos durante o período de acolhimento.', goal:850, raised:570, partner:'pat', image:'animal-6', destination:'food'},
  {id:'shelter', name:'Um lugar quente', description:'Camas e mantas para preparar os espaços de acolhimento no inverno.', goal:650, raised:650, partner:'big', image:'animal-2', destination:'shelter'}
];

export const projection = [[2027,20,3298,4800],[2028,30,4947,4896],[2029,40,6596,4993.92],[2030,50,8245,5093.80],[2031,60,9894,5195.67]];
export const destinations = ['food','vet','vaccines','shelter','emergency','general'];
export const sustainability = [
 ['Painéis solares','Produzir parte da energia utilizada nas zonas comuns.'],
 ['Eficiência energética','Utilizar iluminação eficiente e equipamentos de baixo consumo.'],
 ['Águas pluviais','Recolher água da chuva para rega sempre que possível.'],
 ['Separação e reciclagem','Separar resíduos na operação e nas zonas acessíveis a hóspedes.'],
 ['Menos plástico descartável','Preferir recipientes reutilizáveis e dispensadores recarregáveis.'],
 ['Produtos locais','Dar preferência aos produtores do Alentejo.'],
 ['Proteção da natureza','Respeitar os habitats e manter os percursos assinalados.'],
 ['Turismo responsável','Promover visitas em pequenos grupos e apoiar o comércio local.'],
 ['Bem-estar animal','Adaptar as atividades à saúde, ao descanso e ao ritmo de cada animal.']
];