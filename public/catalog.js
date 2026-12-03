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

export const pets = [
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