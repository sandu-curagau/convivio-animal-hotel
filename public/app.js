import pt from './pt.js';
import { roomTypes, projection, sustainability, destinations } from './catalog.js';
import { icons } from './icons.js';
import { api, browserDemo } from './transport.js';

const languages={'pt-PT':['PT','Português (Portugal)'],en:['EN','English'],it:['IT','Italiano'],fr:['FR','Français'],'zh-CN':['中文','简体中文'],ko:['KO','한국어'],pl:['PL','Polski'],es:['ES','Español']};
const pathNames={home:'inicio',hotel:'hotel',rooms:'quartos',services:'servicos',experiences:'experiencias',adoption:'adocao',sponsor:'apadrinhamento',donation:'donativos',impact:'impacto',about:'sobre',contact:'contactos',complaint:'reclamacoes',compliment:'elogios',account:'conta',admin:'gestao',privacy:'privacidade',cookies:'cookies',terms:'termos'};
const routeByPath=Object.fromEntries(Object.entries(pathNames).map(([k,v])=>[v,k]));
const officialComplaintsUrl='https://www.livroreclamacoes.pt/Inicio/';
const feedbackBooks=[
  {route:'complaint',label:'complaintsBook',description:'complaintsIntro',cta:'sendComplaint',message:'complaintMessage',glyph:'bookOpen'},
  {route:'compliment',label:'complimentsBook',description:'complimentsIntro',cta:'sendCompliment',message:'complimentMessage',glyph:'heart'}
];
const catalogKeys={booking:'reservations',users:'users',pets:'adoption',adoption:'applications',sponsor:'sponsorships',donation:'donation',goods:'goods',request:'requests',complaint:'complaints',compliment:'compliments',expense:'fundedExpenses','hotel-support':'hotelContribution'};
const esc = value => String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const $=(selector,parent=document)=>parent.querySelector(selector);
const readPreference=()=>{try{return localStorage.getItem('hotel-language')}catch{return null}};
let lang=readPreference()||'pt-PT';
if (!languages[lang]) lang='pt-PT';
let dict={ui:pt,copy:{}}, data=null, user=null, accountData=null, adminData=null;
const main=$('#main'), dialog=$('#dialog'), toast=$('#toast');
const draft={checkin:'',checkout:'',adults:2,children:0,pets:0,extras:[]};
let quoteResult=null, roomSelection='', quoteVersion=0, quoteTimer, filters={}, accountTab='reservations', adminTab='', sponsorPet='', campaignId='', authMode='login', current='', epoch=0, toastTimer;
const browserCopy=browserDemo?{demo:'browserDemoLabel',demoNotice:'browserDemoNotice',privacyBody:'browserPrivacyBody',cookiesBody:'browserCookiesBody',network:'browserNetwork'}:{};
const t=key=>{
  const label=browserCopy[key]||key;
  return dict.ui[label]||pt[label]||label;
};
const tr=key=>esc(t(key));
const copy=value=>esc(dict.copy[value]||value);
const href=(route,detail='')=>'#/'+pathNames[route]+(detail?'/'+encodeURIComponent(detail):'');
const money=(value,prec=false)=>new Intl.NumberFormat(lang,{style:'currency',currency:'EUR',minimumFractionDigits:prec?2:0,maximumFractionDigits:2}).format(value??0);
const formatDate=value=>value?new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(value.length===10?value+'T12:00:00Z':value)):'';
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Lisbon'});
const animalAge=value=>esc(new Intl.NumberFormat(lang,{style:'unit',unit:'year',unitDisplay:'long'}).format(value));
const shortId=value=>esc(value?.slice(0,8).toUpperCase());
const roomLabel=id=>t('room')+' '+id;
const item=(kind,id)=>data?.[kind]?.find(x=>x.id===id);
const icon=name=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+(icons[name]||'')+'</svg>';
const img=(name,alt='',classes='')=>'<img class="'+classes+'" src="./assets/'+encodeURIComponent(name)+'.jpg" alt="'+esc(alt)+'" '+(name==='hero'?'fetchpriority="high"':'loading="lazy" decoding="async"')+'>';
const action=(route,label,style='',glyph='',detail='')=>'<a class="btn '+style+'" href="'+href(route,detail)+'">'+(glyph?icon(glyph):'')+tr(label)+'</a>';
const button=(label,cmd,style='',payload='',glyph='')=>'<button type="button" class="btn '+style+'" data-action="'+cmd+'" data-value="'+esc(payload)+'">'+(glyph?icon(glyph):'')+tr(label)+'</button>';
const submit=(label,style='')=>'<button class="btn '+style+'" type="submit">'+tr(label)+'</button>';
const tag=(label,style='')=>'<span class="tag '+style+'">'+tr(label)+'</span>';
const eyebrow=(label,glyph='')=>'<div class="eyebrow">'+(glyph?icon(glyph):'<i class="line" aria-hidden="true"></i>')+tr(label)+'</div>';
const notice=(key,kind='')=>'<p class="notice '+kind+'">'+tr(key)+'</p>';
const empty=()=>notice('empty');
const pageHead=(route,body,image='',title=route,kicker='place')=>'<header class="page-head'+(image?' picture':'')+'">'+(image?img(image):'')+'<div class="wrap">'+eyebrow(kicker,'pin')+'<h1>'+tr(title)+'</h1>'+(body?'<p>'+tr(body)+'</p>':'')+'</div></header>';
const section=(body,classes='')=>'<section class="section '+classes+'"><div class="wrap">'+body+'</div></section>';
const sectionHead=(label,title,body='',cta='')=>'<header class="section-head"><div>'+(label?eyebrow(label):'')+'<h2>'+tr(title)+'</h2>'+(body?'<p>'+tr(body)+'</p>':'')+'</div>'+cta+'</header>';
const panel=(body,classes='')=>'<div class="panel '+classes+'">'+body+'</div>';
const label=(key,body,classes='')=>'<label class="'+classes+'"><span>'+tr(key)+'</span>'+body+'</label>';
const input=(name,value='',attrs='')=>'<input name="'+name+'" value="'+esc(value)+'" '+attrs+'>';
const select=(name,options,current='',attrs='')=>'<select name="'+name+'" '+attrs+'>'+options.map(([id,text])=>'<option value="'+esc(id)+'"'+(String(id)===String(current)?' selected':'')+'>'+esc(text)+'</option>').join('')+'</select>';
const options=keys=>keys.map(key=>[key,t(key)]);
const check=(name,key,checked=false,attrs='')=>'<label class="check"><input type="checkbox" name="'+name+'" '+(checked?'checked ':'')+attrs+'><span>'+tr(key)+'</span></label>';
const area=(name,value='',attrs='')=>'<textarea name="'+name+'" '+attrs+'>'+esc(value)+'</textarea>';
const emailInput=value=>input('email',value,'type="email" autocomplete="email" maxlength="160" required');
const passwordInput=register=>input('password','','type="password" autocomplete="'+(register?'new-password':'current-password')+'" minlength="8" maxlength="128" required');
const consent=()=>'<div class="full">'+check('consent','consent',false,'required')+'<a class="small" href="'+href('privacy')+'">'+tr('privacy')+'</a></div>';
const form=(kind,contents,cta,style='',classes='')=>'<form data-form="'+kind+'" class="'+classes+'">'+contents+'<div class="actions">'+submit(cta,style)+'</div><div class="form-message" aria-live="polite"></div></form>';
const hidden=(key,value)=>input(key,value,'type="hidden"');
const contactFields=(message='',includeIdentity=true)=> (includeIdentity?label('name',input('name',user?.name,'required minlength="2" maxlength="120" autocomplete="name"'))+label('email',emailInput(user?.email)):'')+(message?label(message,area('message','','required minlength="10" maxlength="2000"'),'full'):'');
const dayLabel=(key,name,value,attrs='')=>label(key,input(name,value,'type="date" min="'+today()+'" required '+attrs));
const bools=(name,key,value)=>label(key,select(name,[['yes',t('yes')],['no',t('no')]],value?'yes':'no'));
const rating=(value,max,labelText)=>'<progress value="'+Math.min(value,max)+'" max="'+max+'" aria-label="'+esc(labelText)+'"></progress>';
function message(content){toast.textContent=content;clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.textContent='',5500);}
async function setLanguage(next){
  const translated=next==='pt-PT'?null:await fetch('./lang-'+encodeURIComponent(next)+'.json').then(response=>{
    if(!response.ok) throw Error('network');
    return response.json();
  });
  lang=next;
  dict=translated||{ui:pt,copy:{}};
  document.documentElement.lang=lang;
  try{localStorage.setItem('hotel-language',lang);}catch{}
}
const navLink=(key,route)=>'<a href="'+href(key)+'"'+(route===key?' aria-current="page"':'')+'>'+tr(key==='rooms'?'roomsNav':key)+'</a>';
function feedbackLink(book,route){
  return '<a class="feedback-link" href="'+href(book.route)+'"'+(route===book.route?' aria-current="page"':'')+'>'+
    icon(book.glyph)+'<span>'+tr(book.label)+'</span></a>';
}
function chrome(route){
  const animal=['adoption','sponsor','donation','impact'], more=['services','about','contact'];
  const drop=(label,keys)=>'<details class="menu" name="main-navigation"><summary class="'+(keys.includes(route)?'current':'')+'">'+tr(label)+icon('down')+'</summary><div class="menu-panel">'+keys.map(k=>navLink(k,route)).join('')+'</div></details>';
  const brand='<a class="brand" href="'+href('home')+'"><img src="./assets/logo.png" alt="Convívio Animal Hotel"></a>';
  $('#skip').textContent=t('skip');
  $('#site-header').innerHTML='<div class="utility"><div class="wrap"><span>'+icon('pin')+tr('place')+'</span><span>'+icon('info')+tr('demo')+'</span></div></div><div class="main-nav"><div class="wrap nav-inner">'+brand+
    '<nav id="primary-menu" class="nav-links" aria-label="'+tr('menu')+'">'+['home','hotel','rooms','experiences'].map(k=>navLink(k,route)).join('')+drop('support',animal)+drop('about',more)+'</nav><div class="nav-actions">'+
    '<div class="language-control">'+icon('globe')+select('locale',Object.entries(languages).map(([key,[short,full]])=>[key,key===lang?short:full]),lang,'id="locale" aria-label="'+tr('language')+'"')+'</div>'+
    '<a class="nav-account" href="'+href('account')+'" aria-label="'+tr('account')+'">'+icon('user')+'<span class="account-text">'+tr('account')+'</span></a>'+
    action('rooms','book','gold desktop-book')+'<button type="button" class="nav-toggle" aria-controls="primary-menu" aria-expanded="false" aria-label="'+tr('menu')+'" data-action="menu">'+icon('menu')+'</button></div></div></div>';
  $('#site-footer').className='site-footer';
  $('#site-footer').innerHTML='<div class="wrap"><div class="footer-grid"><div>'+brand+'<p>'+tr('place')+' · '+tr('country')+'</p><p>'+tr('hero1')+' '+tr('hero2')+'</p></div><div><h3>'+tr('hotel')+'</h3>'+['hotel','rooms','services','experiences','contact'].map(k=>navLink(k,route)).join('')+'</div><div><h3>'+tr('support')+'</h3>'+animal.map(k=>navLink(k,route)).join('')+'<br>'+['account','admin'].map(k=>navLink(k,route)).join('')+'</div></div><nav class="footer-books" aria-label="'+tr('guestFeedback')+'">'+feedbackBooks.map(book=>feedbackLink(book,route)).join('')+'</nav><div class="footer-bottom"><span>© '+new Date().getFullYear()+' Convívio Animal Hotel · '+tr('demo')+'</span><div>'+['privacy','cookies','terms'].map(k=>navLink(k,route)).join('')+'</div></div></div>';
}
function roomPhoto(room){
  const name=dict.copy[room.name]||room.name;
  return '<button class="room-photo" type="button" data-action="room-gallery" data-value="'+esc(room.id)+'" aria-haspopup="dialog" aria-label="'+esc(t('viewRoomPhotos')+' · '+name)+'">'+
    img(room.image,name)+'<span class="room-photo-label">'+tr('viewRoomPhotos')+'</span></button>';
}
function roomPreview(room){
  if(!room) return '';
  return '<div class="room-preview">'+roomPhoto(room)+'<p class="room-photo-note">'+tr('roomPhotoNote')+'</p></div>';
}
function roomCard(unit){
  const offer=quoteResult?.options.find(option=>option.room===unit.id);
  const unavailable=!offer && (!unit.active || Boolean(quoteResult));
  const price=offer?.rate??(!unavailable?unit.rate:null);
  const state=offer?tag('roomAvailable','stock-available'):unavailable?tag('roomUnavailable','stock-unavailable'):'';
  const cta=offer?'bookThisRoom':'chooseRoom';
  return '<article class="card room-card" data-room-id="'+esc(unit.id)+'"><div class="card-body"><h4>'+esc(roomLabel(unit.id))+'</h4>'+state+
    (price!==null?'<p class="room-unit-rate"><strong>'+money(price)+'</strong> <small>'+tr('perNight')+'</small></p>':'')+
    (!unavailable?'<div class="actions"><button type="button" class="btn '+(offer?'gold':'outline')+'" data-action="choose-room" data-value="'+esc(unit.id)+'">'+
      tr(cta)+'<span class="sr-only"> · '+esc(roomLabel(unit.id))+'</span></button></div>':'')+'</div></article>';
}
function roomCards(){
  return roomTypes.map(room=>{
    const availability=quoteResult?.availability.find(type=>type.type===room.id);
    const stock=availability?'<p class="room-stock">'+(availability.fits?
      esc(t('roomStock').replace('{count}',availability.count).replace('{total}',availability.total)):tr('roomGroupMismatch'))+'</p>':'';
    const units=data.rooms.filter(unit=>unit.type===room.id);
    return '<section class="room-group" aria-labelledby="room-group-'+room.id+'"><div class="room-group-heading"><div>'+
      '<h3 id="room-group-'+room.id+'">'+copy(room.name)+'</h3><p>'+copy(room.description)+'</p>'+
      '<div class="tags"><span class="tag">'+room.area+' m²</span><span class="tag">'+room.capacity+' '+esc(t('guests').toLocaleLowerCase(lang))+'</span><span class="tag">'+room.pets+' '+esc(t(room.pets===1?'oneRoomPet':'petsShort').toLocaleLowerCase(lang))+'</span></div>'+
      '<p class="small">'+copy(room.amenities)+'</p>'+stock+'</div><div class="room-group-photo">'+roomPhoto(room)+'</div></div>'+
      '<div class="room-units">'+units.map(roomCard).join('')+'</div></section>';
  }).join('');
}
function availabilityStatus(error){
  if(error) return notice(error,'error');
  if(!quoteResult) return '<p>'+tr('roomAvailabilityHint')+'</p>';
  const {checkin,checkout,options}=quoteResult;
  return '<p class="room-stay-dates"><strong>'+formatDate(checkin)+' – '+formatDate(checkout)+'</strong></p>'+
    (!options.length?notice('noRooms','warning'):'');
}
function animalCard(animal){
  return '<article class="card animal">'+img(animal.image,animal.name)+'<div class="card-body"><div class="card-top"><h3>'+esc(animal.name)+'</h3></div><div class="tags">'+tag(animal.status,animal.status==='available'?'':'warm')+'</div><p class="small">'+tr(animal.species)+' · '+animalAge(animal.age)+' · '+tr(animal.size)+'</p>'+
    (animal.status!=='adopted'?'<p class="animal-temperament">'+copy(animal.personality)+'</p>':'')+
    '<a class="link-btn" href="'+href('adoption',animal.id)+'">'+tr('viewPet')+'<span class="sr-only"> '+esc(animal.name)+'</span></a></div></article>';
}
function activityCard(value,kind){
  const experience=kind==='experiences';
  return '<article class="card">'+img(value.image)+'<div class="card-body"><div class="card-top"><h3>'+copy(value.name)+'</h3>'+(value.price?'<span class="price">'+money(value.price)+'</span>':'')+'</div><p>'+copy(value.description)+'</p>'+
    (experience?'<div class="tags">'+tag(value.pets?'animalsAllowed':'animalsNotAllowed',value.pets?'':'warm')+tag(value.partner?'partnersRun':'hotelRun','neutral')+'</div>':'')+
    button('request','request','outline',kind+':'+value.id)+'</div></article>';
}
function campaignCard(c){
  return '<article class="card">'+img(c.image)+'<div class="card-body"><h3>'+copy(c.name)+'</h3><p>'+copy(c.description)+'</p><p class="small">'+tr('partner')+' · '+esc(item('partners',c.partner)?.name)+'</p>'+rating(c.raised,c.goal,t('raised'))+'<div class="small"><strong>'+money(c.raised)+'</strong> '+tr('raised')+' · '+tr('goal')+' '+money(c.goal)+'</div>'+(c.raised>=c.goal?tag('finished'):button('donate','campaign','earth',c.id))+'</div></article>';
}
function summaryBar(){
  return '<form class="wrap booking-bar" data-form="quick">'+[['checkin','calendar','date'],['checkout','calendar','date'],['adults','user','number'],['pets','paw','number']].map(([key,glyph,type])=>
    '<label><span>'+icon(glyph)+tr(key==='pets'?'petsShort':key)+'</span>'+input(key,draft[key],type==='date'?'type="date" min="'+today()+'" required':'type="number" min="'+(key==='adults'?1:0)+'" max="'+(key==='adults'?4:2)+'" required')+'</label>').join('')+
    submit('availableSearch','gold')+'</form>';
}
function home(){
  return '<section class="hero">'+img('hero',t('heroAlt'),'hero-image')+'<div class="wrap hero-inner">'+eyebrow('heroTag','pin')+'<h1>'+tr('hero1')+' <em>'+tr('hero2')+'</em></h1><p>'+tr('heroBody')+'</p><div class="actions">'+action('rooms','book','gold','calendar')+action('adoption','adopt','onhero','paw')+action('sponsor','sponsorAction','sage','hand')+action('donation','donate','earth','heart')+'</div></div></section>'+summaryBar()+
    section('<div class="feature"><div>'+eyebrow('retreat')+'<h2>'+tr('retreatTitle')+'</h2><p class="intro">'+tr('retreatBody')+'</p><div class="features-mini"><span>'+icon('paw')+tr('petFriendly')+'</span><span>'+icon('cup')+tr('localBreakfast')+'</span><span>'+icon('leaf')+tr('natureWalks')+'</span></div>'+action('hotel','seeHotel','outline')+'</div>'+img('room-montado',t('retreatAlt'))+'</div>')+
    section(sectionHead('animalsTag','animalsTitle','animalsBody',action('adoption','seeAnimals','outline'))+'<div class="cards four">'+data.pets.filter(x=>x.status==='available').slice(0,4).map(animalCard).join('')+'</div>','surface')+
    section(sectionHead('explore','experiencesTitle','experiencesBody',action('experiences','allExperiences','outline'))+'<div class="cards">'+data.experiences.filter(x=>['hike','wine','stars'].includes(x.id)).map(value=>activityCard(value,'experiences')).join('')+'</div>')+
    section('<div class="feature reverse">'+img('care')+'<div>'+eyebrow('social')+'<h2>'+tr('socialTitle')+'</h2><p class="intro">'+tr('socialBody')+'</p>'+action('impact','seeImpact','ghost')+'</div></div>','dark');
}
function sustainabilityList(){
  return section(sectionHead('hotel','sustainability','sustainabilityIntro')+'<div class="cards">'+sustainability.map(([name,desc])=>panel('<h3>'+copy(name)+'</h3><p>'+copy(desc)+'</p>')).join('')+'</div>','surface');
}
function hotel(){
  return pageHead('hotel','hotelIntro','hero')+section('<div class="feature">'+img('room-olive',t('retreatAlt'))+'<div>'+eyebrow('retreat')+'<h2>'+tr('retreatTitle')+'</h2><p class="intro">'+tr('retreatBody')+'</p><p class="features-mini"><span>'+icon('bed')+data.roomCount+' '+tr('roomCount').toLowerCase()+'</span><span>'+icon('leaf')+tr('natureWalks')+'</span></p><div class="actions">'+action('rooms','roomDetail','gold')+action('services','services','outline')+'</div></div></div>')+sustainabilityList();
}
function about(){
  return pageHead('about','aboutIntro','village')+section('<div class="feature"><div>'+eyebrow('social')+'<h2>'+tr('socialTitle')+'</h2><p class="intro">'+tr('aboutBody')+'</p><div class="actions">'+action('impact','seeImpact','outline')+action('contact','contact')+'</div></div>'+img('care')+'</div>')+sustainabilityList();
}
function activityPage(kind){
  return pageHead(kind,kind==='services'?'servicesIntro':'experiencesBody',kind==='services'?'breakfast':'trail')+section('<div class="cards">'+data[kind].map(value=>activityCard(value,kind)).join('')+'</div>');
}
function booking(){
  const extras=data.services.filter(x=>x.extra);
  return pageHead('rooms','roomIntro','room-montado')+
    section('<div class="panel booking-search" id="booking"><h2>'+tr('roomAvailability')+'</h2>'+
    '<form data-form="quote"><div class="form-grid booking-fields">'+dayLabel('checkin','checkin',draft.checkin)+dayLabel('checkout','checkout',draft.checkout)+
    label('adults',input('adults',draft.adults,'type="number" min="1" max="4" required'))+label('children',input('children',draft.children,'type="number" min="0" max="3" required'))+label('petsShort',input('pets',draft.pets,'type="number" min="0" max="2" required'))+
    '</div><div class="actions">'+submit('availableSearch','gold')+'</div>'+
    '<details class="booking-extras"'+(draft.extras.length?' open':'')+'><summary>'+tr('extras')+icon('down')+'</summary><fieldset class="extra-list"><legend class="sr-only">'+tr('extras')+'</legend>'+
    extras.map(extra=>'<label class="check"><input type="checkbox" name="extras" value="'+esc(extra.id)+'" '+(draft.extras.includes(extra.id)?'checked':'')+'><span>'+copy(extra.name)+' · '+money(extra.price)+' <span class="small">('+tr(extra.id==='breakfast'?'breakfastUnit':'oneService')+')</span></span></label>').join('')+'</fieldset></details></form></div>','section-tight')+
    section(sectionHead('retreat','roomDetail','roomPhotoNote')+'<p class="room-inventory-total">'+data.roomCount+' '+esc(t('roomCount').toLocaleLowerCase(lang))+'</p>'+
    '<div id="stay-status" role="status">'+availabilityStatus()+'</div><div class="room-groups" id="room-cards">'+roomCards()+'</div>'+
    '<div class="panel sand booking-quote" id="quote-result" hidden></div>','surface section-tight');
}
function quoteMarkup(selected){
  const result=quoteResult;
  const room=roomTypes.find(type=>type.id===selected.type);
  return '<h3 id="stay-summary" tabindex="-1">'+tr('summary')+' · '+esc(roomLabel(selected.room))+'</h3><p>'+copy(room.name)+'</p><div class="dual equal stay-summary">'+
    roomPreview(room)+'<div><dl class="keyvals"><dt>'+tr('checkin')+'</dt><dd>'+formatDate(result.checkin)+'</dd><dt>'+tr('checkout')+'</dt><dd>'+formatDate(result.checkout)+'</dd><dt>'+tr('nights')+'</dt><dd>'+result.nights+'</dd><dt>'+tr('perNight')+'</dt><dd>'+money(selected.rate)+'</dd><dt>'+tr('extras')+'</dt><dd>'+money(selected.extraTotal)+'</dd><dt>'+tr('total')+'</dt><dd><strong>'+money(selected.amount,true)+'</strong></dd></dl>'+button('bookConfirm','confirm-book','gold')+'</div></div>';
}
function adoption(){
  const opts=(key,keys)=>label(key,select(key,[['',t('any')],...options(keys)],filters[key]||''));
  return pageHead('adoption','adoptionIntro','banner-adoption','adoption','animalsTag')+section('<form id="filters" class="filter-bar" aria-label="'+tr('adoption')+'">'+opts('species',['dog','cat'])+opts('age',['young','adult','senior'])+opts('size',['small','medium','large'])+opts('status',['available','process','adopted'])+opts('childrenOk',['yes','no'])+opts('otherOk',['yes','no'])+'</form><div id="animal-results" aria-live="polite">'+filterAnimals()+'</div>','section-tight');
}
function filterAnimals(){
  const animals=data.pets.filter(x=>(!filters.species||x.species===filters.species)&&(!filters.size||x.size===filters.size)&&(!filters.status||x.status===filters.status)&&(!filters.age||(x.age<=2?'young':x.age<=6?'adult':'senior')===filters.age)&&(!filters.childrenOk||x.children===(filters.childrenOk==='yes'))&&(!filters.otherOk||x.other===(filters.otherOk==='yes')));
  return '<p class="small"><strong>'+animals.length+'</strong> '+tr('seeMatches').toLowerCase()+'</p>'+ (animals.length?'<div class="cards four">'+animals.map(animalCard).join('')+'</div>':notice('none'));
}
function petDetail(pet){
  if(!pet) return pageHead('adoption')+section(notice('missing','error'));
  const kv=(key,value)=>'<dt>'+tr(key)+'</dt><dd>'+value+'</dd>';
  const association=item('partners',pet.partner);
  return '<header class="page-head"><div class="wrap">'+eyebrow('animalsTag','paw')+'<h1>'+esc(pet.name)+'</h1><div class="tags">'+tag(pet.status)+'</div></div></header>'+
   section('<div class="dual equal"><div class="panel pet-profile">'+img(pet.image,pet.name)+'<p class="small muted">'+tr('petStoryDemo')+'</p>'+
    '<section><h2>'+tr('story')+'</h2><p>'+copy(pet.story)+'</p></section>'+
    '<section><h2>'+tr('personality')+'</h2><p>'+copy(pet.personality)+'</p></section><div class="actions">'+(pet.status==='available'?button('apply','apply','',pet.id):'')+(pet.status!=='adopted'?action('sponsor','sponsorAction','sage','hand',pet.id):'')+action('adoption','backToAnimals','outline')+'</div></div>'+
   panel('<h2>'+tr('details')+'</h2><dl class="keyvals">'+kv('species',tr(pet.species))+kv('age',animalAge(pet.age))+kv('sex',tr(pet.sex))+kv('size',tr(pet.size))+kv('health',copy(pet.health))+kv('vaccinated',tr(pet.vaccinated?'yes':'no'))+kv('neutered',tr(pet.neutered?'yes':'no'))+kv('childrenOk',tr(pet.children?'yes':'no'))+kv('otherOk',tr(pet.other?'yes':'no'))+kv('needs',copy(pet.needs))+kv('partner',esc(association?.name))+kv('status',tr(pet.status))+'</dl>')+'</div>','section-tight');
}
function amountChoices(amounts,preset,tiers=[]){
  return '<fieldset><legend>'+tr('chooseAmount')+'</legend><div class="amounts">'+[...amounts,'custom'].map((value,index)=>'<label><input type="radio" name="amountChoice" value="'+value+'" '+(value===preset?'checked':'')+'><span>'+ (value==='custom'?tr('custom'):money(value)+(tiers[index]?'<small>'+tr(tiers[index])+'</small>':''))+'</span></label>').join('')+'</div><div class="custom-amount" hidden>'+label('amount',input('amount','','type="number" step=".01" min="1" max="10000" inputmode="decimal"'))+'</div></fieldset>';
}
function sponsor(){
  const animals=data.pets.filter(x=>x.status!=='adopted');
  const animal=animals.find(x=>x.id===sponsorPet)||animals[0];
  return pageHead('sponsor','sponsorIntro','banner-care','sponsor','social')+section('<div class="dual equal"><div id="sponsor-preview">'+sponsorPreview(animal)+'</div><div class="panel sand"><h2>'+tr('sponsorAction')+'</h2><p>'+tr('sponsorBenefit')+'</p>'+
    (!animals.length?notice('notAvailable','warning'):form('sponsor','<div class="stack">'+label('choosePet',select('pet',animals.map(x=>[x.id,x.name]),animal?.id,'required'))+amountChoices([5,10,20],10,['sponsorFriend','sponsorProtector','sponsorHero'])+'<p class="small">'+tr('perMonth')+'</p>'+notice('paymentNotice')+'<div class="form-grid">'+consent()+'</div>'+(!user?'<div class="actions">'+action('account','login','outline')+'</div>':'')+'</div>','sponsorAction','sage'))+
    '</div></div>','section-tight');
}
function sponsorPreview(animal){
  return animal?panel(img(animal.image,animal.name)+'<h3>'+esc(animal.name)+'</h3><p>'+copy(animal.story)+'</p><p class="small">'+tr('partner')+' · '+esc(item('partners',animal.partner)?.name)+'</p><p class="small">'+tr('sharedSponsor')+'</p><a class="link-btn" href="'+href('adoption',animal.id)+'">'+tr('viewPet')+'</a>'):empty();
}
function donation(){
  const chosen=item('campaigns',campaignId);
  return pageHead('donation','donationIntro','banner-care','donation','social')+section('<div class="dual equal"><div class="stack">'+panel(img('care')+'<h2>'+tr('goods')+'</h2><p>'+tr('goodsIntro')+'</p>'+button('goods','goods','outline'))+'</div><div class="panel sand"><h2>'+tr('donate')+'</h2>'+
    form('donation','<div class="stack">'+amountChoices([5,10,20,50,100],20)+'<div class="form-grid">'+
      label('destination',select('destination',destinations.map(x=>[x,t('dest_'+x)]),chosen?.destination||'general'))+
      label('frequency',select('frequency',options(['once','monthly']),'once'))+
      label('campaign',select('campaign',[['',t('campaignNone')],...data.campaigns.map(x=>[x.id,dict.copy[x.name]||x.name])],campaignId),'full')+
      '<div class="full">'+check('anonymous','anonymous')+'</div><div class="form-grid full donation-identity">'+contactFields()+'</div>'+consent()+'</div>'+notice('paymentNotice')+'</div>','donate','earth')+
    '</div></div>','section-tight')+section(sectionHead('social','campaigns')+'<div class="cards">'+data.campaigns.map(campaignCard).join('')+'</div>','surface');
}
function impact(){
  const i=data.impact;
  const stats=(key,value)=>'<div class="stat"><strong>'+value+'</strong><span>'+tr(key)+'</span></div>';
  const rows=projection.map(([y,s,p,c])=>[y,s,money(p,true),money(c,true)]);
  const partnerCards=data.partners.map(x=>panel('<h3>'+esc(x.name)+'</h3><p>'+copy(x.description)+'</p>')).join('');
  return pageHead('impact','impactIntro','trail','impact','social')+section(sectionHead('demoData','impact')+
    '<div class="statistics">'+stats('animalsSupported',i.animals)+stats('completedAdoptions',i.adoptions)+stats('activeSponsors',i.sponsors)+stats('totalDonations',money(i.donations))+stats('sponsorFunds',money(i.sponsorshipFunds))+stats('hotelContribution',money(i.support))+stats('fundedExpenses',money(i.expenses))+stats('closedCampaigns',i.completed)+'</div>','section-tight')+
    section(sectionHead('social','forecast','forecastText')+'<div class="dual equal">'+panel('<h3>'+tr('forecastTotal')+'</h3><p class="value"><strong>'+money(projection.reduce((total,x)=>total+x[2]+x[3],0),true)+'</strong></p><div class="scroll-table" tabindex="0">'+table(['year','forecastSponsors','publicFunds','hotelContribution'].map(tr),rows)+'</div>')+
      panel('<h3>'+tr('combined')+'</h3><div class="stack">'+projection.map(([year,,publicAmount,contribution])=>'<div class="chart-row"><span>'+year+'</span><meter min="0" max="16000" value="'+(publicAmount+contribution)+'" aria-label="'+year+'"></meter><strong>'+money(publicAmount+contribution,true)+'</strong></div>').join('')+'</div>')+'</div>','surface')+
    section(sectionHead('social','campaigns')+'<div class="cards">'+data.campaigns.map(campaignCard).join('')+'</div>')+
    section(sectionHead('social','partners','partnersDemo')+'<div class="cards">'+partnerCards+'</div>'+(i.spending.length?'<div class="panel expense-list"><h3>'+tr('fundedExpenses')+'</h3>'+i.spending.map(x=>'<div class="list-record">'+copy(x.name)+'<strong>'+money(x.amount)+'</strong></div>').join('')+'</div>':''),'surface');
}
function table(headers,rows){
  return '<table><thead><tr>'+headers.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}
function contact(){
  const bookCards=feedbackBooks.map(book=>panel('<h3>'+feedbackLink(book)+'</h3><p>'+tr(book.description)+'</p>','feedback-card')).join('');
  return pageHead('contact','contactIntro','village','contactTitle')+section('<div class="dual equal">'+panel('<h2>'+tr('contactTitle')+'</h2><p>'+icon('pin')+' '+tr('place')+', '+tr('country')+'</p>'+notice('demoNotice'))+
    panel(form('contact','<div class="form-grid">'+contactFields('message')+consent()+'</div>','send'))+'</div>','section-tight')+
    section(sectionHead('','guestFeedback')+'<div class="dual equal">'+bookCards+'</div>','surface section-tight');
}
function feedbackPage(kind){
  const book=feedbackBooks.find(entry=>entry.route===kind);
  const fields='<div class="form-grid">'+contactFields()+
    label('feedbackSubject',input('subject','','required minlength="3" maxlength="120"'),'full')+
    label(book.message,area('message','','required minlength="10" maxlength="2000"'),'full')+consent()+'</div>';
  const content=panel('<h2>'+tr(book.message)+'</h2>'+
    notice(browserDemo?'feedbackBrowserDemo':'feedbackDemo')+
    form(kind,fields,book.cta,'gold'),'feedback-form');
  const official=kind==='complaint'?panel('<h3>'+tr('officialComplaintsBook')+'</h3><p>'+tr('officialComplaintsIntro')+'</p>'+
    '<a class="btn outline" href="'+officialComplaintsUrl+'" target="_blank" rel="noopener noreferrer external">'+
    tr('officialComplaintsLink')+'<span class="sr-only"> ('+tr('opensInNewTab')+')</span></a>'):'';
  return pageHead(kind,book.description,'',book.label)+
    section('<div class="'+(official?'dual feedback-layout':'feedback-single')+'">'+content+official+'</div>','section-tight');
}
function showRoomGallery(room){
  const photos=[[room.image,'roomMainView'],...room.photos];
  const name=dict.copy[room.name]||room.name;
  const figure='<figure class="room-gallery-figure"><img data-gallery-image src="./assets/'+encodeURIComponent(room.image)+'.jpg" alt="'+esc(name+' · '+t('roomMainView'))+'">'+
    '<figcaption data-gallery-caption aria-live="polite">'+tr('roomMainView')+'</figcaption></figure>';
  const items=photos.map(([asset,caption],index)=>
    '<button type="button" class="room-gallery-thumb" data-gallery-asset="'+esc(asset)+'" data-gallery-caption-key="'+esc(caption)+'" aria-pressed="'+(index===0)+'" aria-label="'+tr(caption)+'">'+img(asset)+'</button>').join('');
  openDialog(name,figure+'<div class="room-gallery-thumbs" role="group" aria-label="'+tr('viewRoomPhotos')+'">'+items+'</div><p class="room-photo-note">'+tr('roomPhotoNote')+'</p>',true);
}
function pickRoomPhoto(thumb){
  const photo=$('[data-gallery-image]',dialog);
  const caption=t(thumb.dataset.galleryCaptionKey);
  photo.src='./assets/'+encodeURIComponent(thumb.dataset.galleryAsset)+'.jpg';
  photo.alt=$('#dialog-title',dialog).textContent+' · '+caption;
  $('[data-gallery-caption]',dialog).textContent=caption;
  for(const item of thumb.parentElement.children) item.setAttribute('aria-pressed',String(item===thumb));
}
function legal(route){
  return pageHead(route)+section(panel('<p>'+tr(route+'Body')+'</p>'),'section-tight');
}

const titleForRecord=row=>{
  if(row.pet) return item('pets',row.pet)?.name||row.pet;
  if(row.type) {
    const name=roomTypes.find(x=>x.id===row.type)?.name;
    const title=dict.copy[name]||name||row.type;
    return row.room?title+' · '+roomLabel(row.room):title;
  }
  if(row.item) {
    const name=item(row.category,row.item)?.name;
    return dict.copy[name]||name||row.item;
  }
  return row.name||t(row.destination?'dest_'+row.destination:(catalogKeys[row.kind]||row.kind));
};
function tabs(keys,selected,actionKey){
  return '<div class="tabs">'+keys.map(([id,text])=>'<button type="button" class="btn outline'+(id===selected?' active':'')+'" aria-pressed="'+(id===selected)+'" data-action="'+actionKey+'" data-value="'+esc(id)+'">'+esc(text)+'</button>').join('')+'</div>';
}
function loginCards(){
  const register=authMode==='register';
  const fields=(register?label('name',input('name','','required minlength="2" maxlength="120" autocomplete="name"'),'full'):'')+label('email',emailInput(''),'full')+label('password',passwordInput(register),'full')+(register?consent():'');
  return '<div class="dual equal">'+panel('<h2>'+tr(register?'register':'login')+'</h2>'+tabs(options(['login','register']),authMode,'auth-tab')+form(register?'register':'login','<div class="form-grid">'+fields+'</div>',register?'register':'login'))+
    panel('<h2>'+tr('demoProfiles')+'</h2>'+notice('demoNotice')+'<div class="stack">'+['demoLogin','adminLogin','staffLogin','partnerLogin'].map((key,i)=>button(key,'demo-login',i?'outline':'',i)).join('')+'</div>','sand')+'</div>';
}
function sponsorAccount(row){
  const pet=item('pets',row.pet);
  const transfers=(row.transfers||[]).map(x=>'<div class="small">'+formatDate(x.date)+' · '+esc(item('pets',x.from)?.name)+' / '+esc(item('pets',x.to)?.name)+'</div>').join('');
  return '<article class="panel"><div class="list-record"><div><h3>'+esc(titleForRecord(row))+'</h3>'+tag(row.status)+' <strong>'+money(row.amount)+'</strong> <span class="small">'+tr('perMonth')+'</span></div></div>'+
    (pet?'<div class="dual equal"><div>'+img(pet.image,pet.name)+'</div><div><h4>'+tr('updates')+'</h4><p>'+copy(pet.news)+'</p><h4>'+tr('health')+'</h4><p>'+copy(pet.health)+'</p></div></div>':'')+
    '<h4>'+tr('fundUse')+'</h4><p>'+tr('fundBody')+'</p><h4>'+tr('history')+'</h4>'+ (row.payments||[]).map(x=>'<div class="list-record"><span>'+formatDate(x.date)+'</span><strong>'+money(x.amount)+'</strong></div>').join('')+transfers+
    (row.status==='active'?'<div class="actions">'+(pet?.status==='adopted'?button('moveSponsor','move-sponsor','sage',row.id):'')+button('stopSponsor','cancel-sponsor','outline',row.id)+'</div>':'')+'</article>';
}
function genericRecord(row){
  const when=row.checkin?formatDate(row.checkin)+' · '+formatDate(row.checkout):formatDate(row.created);
  return '<div class="list-record"><div><strong>'+esc(titleForRecord(row))+'</strong><div class="small">'+when+' · '+tr('reference')+' '+shortId(row.id)+'</div></div><div>'+tag(row.status)+(row.amount?'<div><strong>'+money(row.amount)+'</strong></div>':'')+'</div></div>';
}
function accountBody(){
  if(!accountData) return empty();
  const records=accountData.records;
  if(accountTab==='profile'){
    const profile=accountData.user.profile;
    return panel('<h3>'+tr('profile')+'</h3>'+form('profile','<div class="form-grid">'+label('name',input('name',user.name,'required minlength="2" maxlength="120"'))+label('email',input('email',user.email,'type="email" readonly'))+label('namePets',input('pets',(profile.pets||[]).join(', '),'maxlength="400"'),'full')+'<fieldset class="full"><legend>'+tr('preferences')+'</legend>'+check('updates','chooseUpdates',profile.updates)+'</fieldset></div>','save')+'<div class="actions profile-account-actions">'+button('removeAccount','delete-account','outline')+'</div>');
  }
  if(accountTab==='sponsorships'){
    const rows=records.filter(x=>x.kind==='sponsor');
    return rows.length?'<div class="stack">'+rows.map(sponsorAccount).join('')+'</div>':panel(empty()+action('sponsor','sponsorAction','sage'));
  }
  if(accountTab==='notifications') {
    return panel('<h3>'+tr('notifications')+'</h3>'+(records.length?records.slice(0,8).map(genericRecord).join(''):empty()));
  }
  const key={reservations:'booking',applications:'adoption',donation:'donation'}[accountTab];
  const rows=records.filter(x=>x.kind===key);
  if(key==='booking'){
    const future=rows.filter(x=>x.checkout>=today()&&x.status==='confirmed');
    const past=rows.filter(x=>!future.includes(x));
    return '<div class="stack">'+panel('<h3>'+tr('future')+'</h3>'+(future.length?future.map(genericRecord).join(''):empty())+action('rooms','book','gold'))+
      panel('<h3>'+tr('past')+'</h3>'+(past.length?past.map(genericRecord).join(''):empty()))+'</div>';
  }
  return panel('<h3>'+tr(accountTab)+'</h3>'+(rows.length?rows.map(genericRecord).join(''):empty()));
}
function account(){
  return pageHead('account','accountIntro')+section(!user?loginCards():
    '<div class="section-head"><div><h2>'+tr('welcome')+', '+esc(user.name)+'</h2></div><div class="actions">'+(user.role!=='customer'?action('admin','openAdmin','outline'):'')+button('logout','logout','outline')+'</div></div>'+
    tabs(options(['reservations','applications','sponsorships','donation','notifications','profile']),accountTab,'account-tab')+'<div id="account-body">'+accountBody()+'</div>','section-tight');
}
const creatable=['pets','campaigns','services','experiences','partners','expense','hotel-support'];
function adminArea(){
  if(!user || user.role==='customer') return pageHead('admin','adminIntro')+section(notice('adminRestricted','warning')+'<div class="actions">'+action('account','login')+'</div>','section-tight');
  const groups=adminData?.groups||{};
  if(!Object.hasOwn(groups,adminTab)) adminTab=Object.keys(groups)[0]||'';
  const i=adminData?.impact;
  const stats=i?'<div class="statistics"><div class="stat"><strong>'+money(i.donations+i.support+i.sponsorshipFunds)+'</strong>'+tr('solidarity')+'</div>'+
    (adminData.commercial!==null?'<div class="stat"><strong>'+money(adminData.commercial)+'</strong>'+tr('commercial')+'</div>':'')+
    '<div class="stat"><strong>'+money(i.expenses)+'</strong>'+tr('fundedExpenses')+'</div><div class="stat"><strong>'+i.adoptions+'</strong>'+tr('completedAdoptions')+'</div></div>':'';
  return pageHead('admin','adminIntro')+section('<div class="stack">'+stats+'<div class="panel"><div id="admin-tabs">'+tabs(Object.keys(groups).map(x=>[x,t(catalogKeys[x]||x)]),adminTab,'admin-tab')+'</div><div id="admin-body">'+adminBody()+'</div></div></div>','section-tight');
}
function adminBody(){
  const group=adminData?.groups[adminTab]||[];
  const rowOf=row=>[
    esc(row.kind?titleForRecord(row):(row.name||row.id)),
    (row.status?tag(row.status):row.role?tag(row.role==='admin'?'administrator':row.role==='partner'?'partnerRole':row.role):typeof row.active==='boolean'?tag(row.active?'active':'cancelled'):row.created?formatDate(row.created):''),
    row.amount!==undefined?money(row.amount):row.rate!==undefined?money(row.rate):row.price!==undefined?money(row.price):row.goal!==undefined?money(row.goal):row.email?esc(row.email):shortId(row.id),
    button('edit','admin-edit','outline',row.id)
  ];
  return '<div class="section-head"><h3>'+tr(catalogKeys[adminTab]||adminTab)+'</h3>'+(creatable.includes(adminTab)?button('add','admin-edit','', ''):'')+'</div>'+
    (group.length?'<div class="scroll-table" tabindex="0">'+table(['name','status','details','manage'].map(tr),group.map(rowOf))+'</div>':empty());
}
function adminFields(kind,row){
  const field=(key,labelKey=key,attrs='')=>label(labelKey,input(key,row?.[key],attrs));
  const price=(key,labelKey=key,minimum=0)=>field(key,labelKey,'type="number" step=".01" required min="'+minimum+'" max="1000000"');
  const name=()=>field('name','name','required minlength="2" maxlength="120"');
  const long=(key,labelKey=key)=>label(labelKey,area(key,row?.[key],'maxlength="2000"'),'full');
  const partner=()=>label('partner',select('partner',(data.partners||[]).filter(x=>!user.partner||user.partner===x.id).map(x=>[x.id,x.name]),row?.partner||user.partner,'required'));
  if(kind==='rooms') return '<p class="full">'+tr('internalRef')+' '+esc(row.id)+' · '+copy(roomTypes.find(t=>t.id===row.type)?.name)+'</p>'+price('rate','baseRate',1)+bools('active','active',row.active)+field('blockedFrom','blockedFrom','type="date"')+field('blockedUntil','blockedUntil','type="date"');
  if(kind==='users') return '<p class="full">'+esc(row.name)+' · '+esc(row.email)+'</p>'+label('role',select('role',[['customer',t('customer')],['staff',t('staff')],['admin',t('administrator')],['partner',t('partnerRole')]],row.role))+partner();
  if(kind==='pets') return name()+label('species',select('species',options(['dog','cat']),row?.species))+field('age','age','type="number" required min="0" max="40"')+
    label('sex',select('sex',options(['female','male']),row?.sex))+label('size',select('size',options(['small','medium','large']),row?.size))+label('status',select('status',options(['available','process','adopted']),row?.status))+
    partner()+field('personality')+bools('children','childrenOk',row?.children)+bools('other','otherOk',row?.other)+bools('vaccinated','vaccinated',row?.vaccinated)+bools('neutered','neutered',row?.neutered)+long('story')+long('health')+long('needs')+long('news','updates');
  if(kind==='campaigns') return name()+partner()+price('goal','goal',1)+price('raised')+label('destination',select('destination',destinations.map(x=>[x,t('dest_'+x)]),row?.destination))+long('description');
  if(kind==='services') return name()+price('price')+bools('extra','includeExtra',row?.extra)+long('description');
  if(kind==='experiences') return name()+price('price')+bools('pets','animalsAllowed',row?.pets)+bools('partner','partnersRun',row?.partner)+long('description');
  if(kind==='partners') return name()+long('description');
  if(kind==='expense'||kind==='hotel-support') return name()+price('amount','amount',.01)+partner();
  return '<div class="full"><p><strong>'+esc(titleForRecord(row))+'</strong> · '+shortId(row.id)+'</p>'+
    (row.email?'<p>'+esc(row.email)+'</p>':'')+
    (row.subject?'<p><strong>'+tr('feedbackSubject')+'</strong> '+esc(row.subject)+'</p>':'')+
    (row.message?'<p class="feedback-message">'+esc(row.message)+'</p>':'')+
    (row.checkin?'<p>'+formatDate(row.checkin)+' · '+formatDate(row.checkout)+' · '+tr('room')+' '+esc(row.room)+'</p>':'')+
    (row.date?'<p>'+formatDate(row.date)+'</p>':'')+'</div>'+label('status',select('status',options(adminData.statusOptions[kind]||[]),row.status,'required'));
}
function openDialog(title,body,plain=false){
  if(dialog.open) dialog.close();
  dialog.innerHTML='<header class="dialog-top"><h2 id="dialog-title">'+(plain?esc(title):tr(title))+'</h2><button class="icon-button" type="button" data-action="close" aria-label="'+tr('close')+'">'+icon('close')+'</button></header>'+body;
  dialog.showModal();
}
function confirmation(key,result,style='success'){
  openDialog(key,(result?.room?'<p><strong>'+esc(roomLabel(result.room))+'</strong></p>':'')+
    (result?.id?'<p>'+tr('reference')+' <strong>'+shortId(result.id)+'</strong>'+(result.amount?' · '+money(result.amount,true):'')+'</p>':'')+
    '<div class="actions">'+button('close','close',style==='success'?'':'outline')+(user?action('account','account','outline'):'')+'</div>');
}
async function render(focus=false){
  const token=++epoch;
  const [path,encoded]=location.hash.replace(/^#\/?/,'').split('/');
  let detail='';
  try { detail=decodeURIComponent(encoded||''); } catch {}
  const route=routeByPath[path]||'home';
  current=route;
  if(dialog.open && focus) dialog.close();
  chrome(route);
  const title=feedbackBooks.find(book=>book.route===route)?.label||route;
  document.title=(route==='home'?'Convívio Animal Hotel · Monsaraz, Alentejo':t(title)+' · Convívio Animal Hotel');
  try{
    if(!data) data=await api('catalog');
    if(route==='account' && user) accountData=await api('account');
    if(route==='admin' && user && user.role!=='customer') adminData=await api('admin');
    if(token!==epoch) return;
    if(route==='sponsor' && detail) sponsorPet=detail;
    const views={home,hotel,rooms:booking,services:()=>activityPage('services'),experiences:()=>activityPage('experiences'),
      adoption:()=>detail?petDetail(item('pets',detail)):adoption(),sponsor,donation,impact,about,contact,complaint:()=>feedbackPage('complaint'),compliment:()=>feedbackPage('compliment'),account,admin:adminArea,
      privacy:()=>legal('privacy'),cookies:()=>legal('cookies'),terms:()=>legal('terms')};
    main.innerHTML=views[route]();
    if(route==='rooms' && draft.checkin && draft.checkout) await updateQuote();
    if(focus && token===epoch){
      if(route==='rooms' && detail==='reservar') focusBooking();
      else {window.scrollTo({top:0,behavior:'instant'});main.focus({preventScroll:true});}
    }
  } catch(error) {
    if(token===epoch) main.innerHTML=pageHead(route)+section(notice(pt[error.message]?error.message:'serverError','error'));
  }
}
function focusBooking(){
  $('form[data-form="quote"] input')?.focus({preventScroll:true});
  $('#booking')?.scrollIntoView();
}
function fields(f){
  const d=new FormData(f);
  return {...Object.fromEntries(d.entries()),consent:d.has('consent')};
}
function formProblem(f,key){
  const error=f.querySelector('.form-message');
  if(error) error.innerHTML=notice(pt[key]?key:'formFailure','error');
  else message(t(pt[key]?key:'formFailure'));
}
function draftFrom(f){
  const values=fields(f);
  const extras=new FormData(f).getAll('extras');
  Object.assign(draft,{...values,extras});
  delete draft.consent;
  quoteResult=null;
  quoteVersion++;
}
function updateSummary(){
  const target=$('#quote-result');
  const selected=quoteResult?.options.find(room=>room.room===roomSelection);
  target.hidden=!selected;
  target.innerHTML=selected?quoteMarkup(selected):'';
}
function updateAvailability(error){
  $('#room-cards').innerHTML=roomCards();
  $('#stay-status').innerHTML=availabilityStatus(error);
  updateSummary();
}
async function updateQuote(){
  const target=$('#room-cards'), version=++quoteVersion;
  if(!target) return;
  if(!draft.checkin || !draft.checkout || draft.checkout<=draft.checkin) {
    quoteResult=null;
    updateAvailability(draft.checkin&&draft.checkout?'dateRange':undefined);
    return;
  }
  try{
    const result=await api('quote',draft);
    if(version!==quoteVersion||!target.isConnected) return;
    quoteResult=result;
    updateAvailability();
  } catch(error) {
    if(version===quoteVersion&&target.isConnected) {
      quoteResult=null;
      updateAvailability(pt[error.message]?error.message:'invalid');
    }
  }
}
function bookingDialog(){
  const picked=quoteResult?.options.find(x=>x.room===roomSelection);
  if(!picked) return;
  const room=roomTypes.find(x=>x.id===picked.type);
  const name=dict.copy[room.name]||room.name;
  openDialog('bookConfirm',img(room.image,name,'room-confirmation-photo')+'<p class="room-photo-note">'+tr('roomPhotoNote')+'</p>'+
    '<p><strong>'+esc(roomLabel(picked.room))+'</strong> · '+esc(name)+'<br>'+formatDate(quoteResult.checkin)+' / '+formatDate(quoteResult.checkout)+' · '+money(picked.amount,true)+'</p>'+
    notice('demoNotice')+form('booking',hidden('room',picked.room)+hidden('type',picked.type)+'<div class="form-grid">'+contactFields()+consent()+'</div>','bookConfirm','gold'));
}
function sponsorDialog(id,move){
  const choices=data.pets.filter(x=>x.status!=='adopted').map(x=>[x.id,x.name]);
  openDialog(move?'moveSponsor':'stopSponsor',form('sponsor-action',hidden('id',id)+(move?label('choosePet',select('pet',choices,'','required')):notice('confirmCancel','warning')),move?'moveSponsor':'stopSponsor',move?'sage':''));
}
const demoEmails=['visitante','gestao','equipa','associacao'].map(x=>x+'@convivio.example');
const doneLabels={booking:'bookingDone',adoption:'adoptionConfirm',sponsor:'sponsorDone',donation:'donationDone',goods:'goodsDone',request:'requestDone',contact:'contactDone',complaint:'complaintDone',compliment:'complimentDone'};
async function submitForm(event){
  const f=event.target;
  const kind=f.dataset.form;
  if(!kind) return;
  event.preventDefault();
  const b=fields(f);
  if(kind==='quick'){
    Object.assign(draft,{checkin:b.checkin,checkout:b.checkout,adults:b.adults,pets:b.pets,children:0,extras:[]});
    roomSelection='';
    quoteResult=null;
    location.hash=href('rooms','reservar');
    return;
  }
  if(kind==='quote'){
    clearTimeout(quoteTimer);
    draftFrom(f);
    updateAvailability();
    await updateQuote();
    return;
  }
  const trigger=f.querySelector('button[type=submit]');
  if(trigger?.disabled) return;
  if(trigger) trigger.disabled=true;
  try {
    if(kind==='booking') Object.assign(b,draft);
    if(['donation','sponsor'].includes(kind)) b.amount=b.amountChoice==='custom'?b.amount:b.amountChoice;
    if(kind==='donation') b.anonymous=new FormData(f).has('anonymous');
    if(kind==='profile') b.updates=new FormData(f).has('updates');
    if(kind==='admin') {
      const flags=b.kind==='experiences'?['partner','pets']:b.kind==='rooms'?['active']:b.kind==='services'?['extra']:b.kind==='pets'?['children','other','vaccinated','neutered']:[];
      for(const field of flags) b[field]=b[field]==='yes';
    }
    const result=await api(kind,b);
    if(kind==='login'||kind==='register'){
      user=result.user;accountTab='reservations';await render();return;
    }
    if(kind==='delete-account'){user=null;dialog.close();await render();message(t('done'));return;}
    if(kind==='profile'||kind==='sponsor-action'){
      dialog.close();await render();message(t(b.pet?'moveDone':'done'));return;
    }
    if(kind==='admin'){
      dialog.close();data=await api('catalog');await render();message(t('done'));return;
    }
    if(['booking','donation'].includes(kind)){
      data=await api('catalog');
      if(kind==='booking') await updateQuote();
      if(kind==='donation'){campaignId='';await render();}
    }
    if(['contact','sponsor','complaint','compliment'].includes(kind)) f.reset();
    confirmation(doneLabels[kind]||'done',result);
  }catch(error){
    formProblem(f,error.message);
    if(kind==='booking' && error.message==='noRooms') await updateQuote();
  }
  finally{if(trigger?.isConnected) trigger.disabled=false;}
}
async function clickAction(event){
  const thumb=event.target.closest('[data-gallery-asset]');
  if(thumb){pickRoomPhoto(thumb);return;}
  const anchor=event.target.closest('a[href^="#/"]');
  if(anchor && dialog.open) dialog.close();
  if(anchor?.closest('#primary-menu')){
    anchor.closest('details.menu')?.removeAttribute('open');
    $('.nav-links')?.classList.remove('open');
    $('.nav-toggle')?.setAttribute('aria-expanded','false');
  }
  const target=event.target.closest('[data-action]');
  if(!target){
    if(!event.target.closest('details.menu')) document.querySelectorAll('details.menu[open]').forEach(x=>x.open=false);
    return;
  }
  const {action:cmd,value}=target.dataset;
  if(cmd==='menu'){
    const open=$('.nav-links').classList.toggle('open');target.setAttribute('aria-expanded',String(open));return;
  }
  if(cmd==='close'){dialog.close();return;}
  if(cmd==='confirm-book'){bookingDialog();return;}
  if(cmd==='room-gallery'){
    const room=roomTypes.find(type=>type.id===value);
    if(room) showRoomGallery(room);
    return;
  }
  if(cmd==='choose-room'){
    roomSelection=value;
    if(quoteResult?.options.some(room=>room.room===value)){
      updateSummary();
      const summary=$('#stay-summary');
      summary.focus({preventScroll:true});
      summary.scrollIntoView();
    } else focusBooking();
    return;
  }
  if(cmd==='apply'){
    const pet=item('pets',value);
    openDialog('application','<p><strong>'+esc(pet?.name)+'</strong></p>'+notice('animalsBody')+
      form('adoption',hidden('pet',value)+'<div class="form-grid">'+contactFields('applicationWhy')+consent()+'</div>','apply'));
    return;
  }
  if(cmd==='request'){
    const [category,id]=value.split(':');const selected=item(category,id);
    if(!selected) return;
    openDialog('request','<p><strong>'+copy(selected.name)+'</strong></p>'+form('request',hidden('item',id)+hidden('category',category)+'<div class="form-grid">'+contactFields()+dayLabel('requestDate','date','')+consent()+'</div>','send'));return;
  }
  if(cmd==='goods'){
    openDialog('goods','<p>'+tr('goodsIntro')+'</p>'+form('goods','<div class="form-grid">'+contactFields('message')+consent()+'</div>','send','earth'));return;
  }
  if(cmd==='campaign'){
    campaignId=value;
    if(current==='donation') {main.innerHTML=donation();$('form[data-form="donation"] select')?.focus();}
    else location.hash=href('donation');
    return;
  }
  if(cmd==='auth-tab'){authMode=value;await render();$('form input:not([type=hidden])',main)?.focus();return;}
  if(cmd==='demo-login'){
    target.disabled=true;
    try{const result=await api('login',{email:demoEmails[Number(value)],password:'Demo2027!'});user=result.user;accountTab='reservations';
      if(user.role==='customer') await render();
      else location.hash=href('admin');
    }catch(error){message(t(error.message));target.disabled=false;}
    return;
  }
  if(cmd==='logout'){
    try{await api('logout',{});user=null;await render();}catch(error){message(t(error.message));}
    return;
  }
  if(cmd==='account-tab'){
    accountTab=value;const body=$('#account-body');body.innerHTML=accountBody();
    for(const btn of target.parentElement.children){btn.classList.toggle('active',btn===target);btn.setAttribute('aria-pressed',String(btn===target));}
    return;
  }
  if(cmd==='admin-tab'){
    adminTab=value;$('#admin-body').innerHTML=adminBody();
    for(const btn of target.parentElement.children){btn.classList.toggle('active',btn===target);btn.setAttribute('aria-pressed',String(btn===target));}
    return;
  }
  if(cmd==='admin-edit'){
    const row=adminData.groups[adminTab].find(x=>x.id===value);
    if(!row&&!creatable.includes(adminTab)) return;
    openDialog(row?'edit':'add',form('admin',hidden('kind',adminTab)+hidden('key',row?.id||'')+'<div class="form-grid">'+adminFields(adminTab,row)+'</div>','save'));
    return;
  }
  if(cmd==='cancel-sponsor'||cmd==='move-sponsor'){sponsorDialog(value,cmd==='move-sponsor');return;}
  if(cmd==='delete-account'){
    openDialog('removeAccount','<p>'+tr('removeIntro')+'</p>'+form('delete-account',label('password',passwordInput(false)),'removeAccount'));
  }
}
async function handleChange(event){
  const el=event.target, f=el.form;
  if(el.id==='locale'){
    try{await setLanguage(el.value);await render();$('#locale')?.focus();}catch(error){el.value=lang;message(t(error.message));}
    return;
  }
  if(f?.id==='filters'){
    filters=Object.fromEntries(new FormData(f).entries());
    $('#animal-results').innerHTML=filterAnimals();
  }
  if(f?.dataset.form==='quote'){
    draftFrom(f);
    if(el.name==='checkin') f.elements.checkout.min=draft.checkin||today();
    updateAvailability();
    clearTimeout(quoteTimer);quoteTimer=setTimeout(updateQuote,160);
  }
  if(!f) return;
  if(el.name==='amountChoice'){
    const custom=$('.custom-amount',f);
    custom.hidden=el.value!=='custom';
    const amount=$('input',custom);
    amount.required=!custom.hidden;
    if(!custom.hidden) amount.focus();
  }
  if(f.dataset.form==='sponsor' && el.name==='pet'){
    sponsorPet=el.value;$('#sponsor-preview').innerHTML=sponsorPreview(item('pets',el.value));
  }
  if(f.dataset.form==='donation' && el.name==='campaign'){
    campaignId=el.value;
    const selected=item('campaigns',el.value);
    if(selected) f.elements.destination.value=selected.destination;
  }
  if(f.dataset.form==='donation' && el.name==='anonymous'){
    const identity=$('.donation-identity',f);
    identity.hidden=el.checked;
    for(const input of identity.querySelectorAll('input')) input.disabled=el.checked;
  }
}
document.addEventListener('submit',submitForm);
document.addEventListener('click',clickAction);
document.addEventListener('change',handleChange);
$('#skip').addEventListener('click',event=>{event.preventDefault();main.focus();});
document.addEventListener('keydown',event=>{
  if(event.key!=='Escape' || dialog.open) return;
  const open=$('details.menu[open]');
  if(open){open.open=false;$('summary',open)?.focus();}
  const toggle=$('.nav-toggle');
  if($('.nav-links.open')){$('.nav-links').classList.remove('open');toggle.setAttribute('aria-expanded','false');toggle.focus();}
});
window.addEventListener('hashchange',()=>render(true));
try{await setLanguage(lang);}catch{lang='pt-PT';}
try{[data,{user}]=await Promise.all([api('catalog'),api('session')]);}catch{}
await render();
