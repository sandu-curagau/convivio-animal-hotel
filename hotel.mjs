import * as seed from './public/catalog.js';

export const fail = (status,code) => { throw Object.assign(new Error(code),{status,code}); };
export const assert = (condition,code='invalid',status=400) => { if (!condition) fail(status,code); };

export function createHotelApi(db,{uuid,hash,match,digest,randomHex},attempts=new Map()) {
  db.exec(`
    PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL, name TEXT NOT NULL, role TEXT NOT NULL, partner TEXT, profile TEXT NOT NULL DEFAULT '{}', created TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY, kind TEXT NOT NULL, owner TEXT REFERENCES users(id) ON DELETE SET NULL, partner TEXT, status TEXT NOT NULL, body TEXT NOT NULL, created TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS records_lookup ON records(kind, owner, status);
    CREATE TABLE IF NOT EXISTS catalog(kind TEXT NOT NULL, id TEXT NOT NULL, body TEXT NOT NULL, PRIMARY KEY(kind,id));
    CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY);
  `);

  const now = () => new Date().toISOString();
  const day = 86400000;
  const id = uuid;
  const demoAccounts = [
    ['guest-demo','visitante@convivio.example','Demo2027!','Marta Silva','customer',null],
    ['admin-demo','gestao@convivio.example','Demo2027!','Equipa de gestão','admin',null],
    ['staff-demo','equipa@convivio.example','Demo2027!','Receção','staff',null],
    ['partner-demo','associacao@convivio.example','Demo2027!','Patas do Alentejo','partner','pat']
  ];
  const putUser = (key,email,password,name,role,partner) =>
    db.prepare('INSERT INTO users(id,email,password,name,role,partner,created) VALUES(?,?,?,?,?,?,?)').run(key,email,hash(password),name,role,partner,now());
  const catalog = kind => db.prepare('SELECT body FROM catalog WHERE kind=? ORDER BY rowid').all(kind).map(row=>JSON.parse(row.body));
  const item = (kind,key) => JSON.parse(db.prepare('SELECT body FROM catalog WHERE kind=? AND id=?').get(kind,key)?.body || 'null');
  const saveItem = (kind,value) => db.prepare('INSERT INTO catalog VALUES(?,?,?) ON CONFLICT(kind,id) DO UPDATE SET body=excluded.body').run(kind,value.id,JSON.stringify(value));
  function record(kind, owner, status, body, partner=null, created=now(), key=id()) {
    db.prepare('INSERT INTO records VALUES (?,?,?,?,?,?,?)').run(key,kind,owner,partner,status,JSON.stringify(body),created);
    return {id:key,kind,status,created,...body};
  }
  const decode = ({body,...row}) => ({...row,...JSON.parse(body)});
  const entries = kind => db.prepare('SELECT * FROM records WHERE kind=? ORDER BY created DESC').all(kind).map(decode);
  const localDate = () => new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Lisbon'});
  if (!db.prepare("SELECT 1 FROM settings WHERE key='seed-v1'").get()) {
    db.exec('BEGIN IMMEDIATE');
    try {
      for (const kind of ['rooms','pets','services','experiences','campaigns','partners']) for (const value of seed[kind]) saveItem(kind,value);
      for (const account of demoAccounts) putUser(...account);
      db.prepare('UPDATE users SET profile=? WHERE id=?').run(JSON.stringify({pets:['Kiko'],updates:true}), 'guest-demo');
      const september = '2027-09-10';
      record('booking','guest-demo','confirmed',{room:'101',type:'olive',checkin:september,checkout:'2027-09-12',adults:2,children:0,pets:1,extras:[],nights:2,amount:170});
      record('booking','guest-demo','completed',{room:'108',type:'montado',checkin:'2026-07-12',checkout:'2026-07-15',adults:2,children:1,pets:1,extras:[],nights:3,amount:315});
      for (const pet of ['tico','iris']) record('adoption',null,'approved',{pet,name:'Família de demonstração'},item('pets',pet).partner);
      record('adoption','guest-demo','pending',{pet:'mimo',name:'Marta Silva'},'big');
      record('sponsor','guest-demo','active',{pet:'bento',amount:10,payments:[{date:now().slice(0,10),amount:10}]},'pat');
      record('sponsor','guest-demo','active',{pet:'tico',amount:5,payments:[{date:now().slice(0,10),amount:5}]},'mon');
      record('donation','guest-demo','simulated',{amount:20,destination:'food',anonymous:false},'pat');
      record('donation',null,'simulated',{amount:50,destination:'vet',anonymous:true},'mon');
      record('expense',null,'completed',{name:'Alimentação',amount:280},'pat');
      record('expense',null,'completed',{name:'Cuidados veterinários',amount:420},'mon');
      record('hotel-support',null,'completed',{name:'Apoio a acolhimento',amount:400},'big');
      db.exec("INSERT INTO settings VALUES ('seed-v1'), ('pet-profiles-v2'); COMMIT");
    } catch (error) { db.exec('ROLLBACK'); throw error; }
  }

  const profileUpgrade=db.prepare("SELECT 1 FROM settings WHERE key='pet-profiles-v2'");
  if(!profileUpgrade.get()){
    db.exec('BEGIN IMMEDIATE');
    try {
      if(!profileUpgrade.get()){
        for(const pet of seed.pets){
          const previous=seed.previousPetProfiles[pet.id];
          if(!previous) continue;
          const saved=item('pets',pet.id);
          if(!saved) continue;
          const changes=Object.fromEntries(Object.keys(previous)
            .filter(field=>saved[field]===previous[field])
            .map(field=>[field,pet[field]]));
          if(Object.keys(changes).length) saveItem('pets',{...saved,...changes});
        }
        db.exec("INSERT INTO settings VALUES ('pet-profiles-v2')");
      }
      db.exec('COMMIT');
    } catch (error) { db.exec('ROLLBACK'); throw error; }
  }

  const text = (value,max=160) => typeof value==='string' ? value.trim().slice(0,max) : '';
  const integer = (value,min,max) => Number.isInteger(Number(value)) && Number(value)>=min && Number(value)<=max;
  const number = (value,min,max) => ['string','number'].includes(typeof value) && String(value).trim()!=='' && Number.isFinite(Number(value)) && Number(value)>=min && Number(value)<=max;
  const mail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length<=160;
  const date = value => typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value;
  const money = value => Math.round(Number(value)*100)/100;

  function sessionUser(token) {
    return token && db.prepare('SELECT users.* FROM sessions JOIN users ON sessions.user=users.id WHERE token=? AND expires>?').get(digest(token),Date.now());
  }
  function startSession(previous,userId) {
    if (previous) db.prepare('DELETE FROM sessions WHERE token=?').run(digest(previous));
    db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());
    const token=randomHex(32);
    db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(digest(token),userId,Date.now()+day*7);
    return token;
  }
  function publicCatalog() {
    const rooms=catalog('rooms').map(({id,type,rate,active})=>({id,type,rate,active}));
    const available=rooms.filter(room=>room.active);
    const roomRates=Object.fromEntries(seed.roomTypes.map(type=>{
      const rates=available.filter(room=>room.type===type.id).map(room=>room.rate);
      return [type.id,rates.length?Math.min(...rates):null];
    }));
    const items=Object.fromEntries(catalogKinds.filter(kind=>kind!=='rooms').map(kind=>[kind,kind==='campaigns'?campaignProgress():catalog(kind)]));
    return {...items,rooms,capacity:available.length,roomCount:rooms.length,roomRates,impact:impact()};
  }

  function publicUser(user) {
    if (!user) return null;
    const {id,email,name,role,partner,profile} = user;
    return {id,email,name,role,partner,profile:JSON.parse(profile)};
  }

  function note(b,user,withMessage=false) {
    const name=text(b.name || user?.name), email=text(b.email || user?.email).toLowerCase(), message=text(b.message,2000);
    assert(name.length>=2 && mail(email) && b.consent===true && (!withMessage || message.length>=10));
    return {name,email,message};
  }
  function roomFits(type, guests, animals) {
    return type.capacity>=guests && type.pets>=animals;
  }
  function openRooms(rooms, checkin, checkout) {
    const taken = new Set(db.prepare(`SELECT json_extract(body,'$.room') AS room FROM records WHERE kind='booking' AND status='confirmed'
      AND json_extract(body,'$.checkin') < ? AND json_extract(body,'$.checkout') > ?`).all(checkout,checkin).map(r=>r.room));
    return rooms.filter(room=>room.active && !taken.has(room.id) &&
      !(room.blockedFrom && checkin<room.blockedUntil && checkout>room.blockedFrom));
  }
  function activeRooms(type, checkin, checkout, guests, animals) {
    const roomType=seed.roomTypes.find(room=>room.id===type);
    if(!roomType || !roomFits(roomType,guests,animals)) return [];
    return openRooms(catalog('rooms').filter(room=>room.type===type),checkin,checkout);
  }
  function quote(b) {
    const {checkin,checkout,type}=b;
    assert(date(checkin) && date(checkout) && checkin>=localDate() && checkout>checkin,'dateRange');
    const nights=(Date.parse(checkout)-Date.parse(checkin))/day;
    assert(!type || seed.roomTypes.some(value=>value.id===type));
    assert(integer(b.adults,1,4) && integer(b.children??0,0,3) && integer(b.pets??0,0,2),'invalid');
    const adults=Number(b.adults), children=Number(b.children??0), pets=Number(b.pets??0);
    const extraIds = Array.isArray(b.extras) ? [...new Set(b.extras)] : [];
    const offered = catalog('services').filter(x=>x.extra);
    assert(extraIds.every(value=>offered.some(service=>service.id===value)));
    const extras=offered.filter(x=>extraIds.includes(x.id));
    const inventory=catalog('rooms');
    const vacant=openRooms(inventory,checkin,checkout);
    const addon=extras.reduce((total,x)=>total+x.price*(x.id==='breakfast' ? (adults+children)*nights : 1),0);
    const availability=seed.roomTypes.map(roomType=>{
      const fits=roomFits(roomType,adults+children,pets);
      const total=inventory.filter(room=>room.type===roomType.id).length;
      const count=fits?vacant.filter(room=>room.type===roomType.id).length:0;
      return {type:roomType.id,total,count,fits};
    });
    const compatible=new Set(availability.filter(room=>room.fits).map(room=>room.type));
    const options=vacant.filter(room=>(!type || room.type===type) && compatible.has(room.type))
      .map(room=>({room:room.id,type:room.type,rate:room.rate,extraTotal:money(addon),amount:money(room.rate*nights+addon)}))
      .sort((a,b)=>a.amount-b.amount);
    return {checkin,checkout,adults,children,pets,nights,extras:extraIds,options,availability};
  }
  const sum = rows => money(rows.reduce((total,row)=>total+(row.amount||0),0));
  function campaignProgress() {
    const donations=entries('donation');
    return catalog('campaigns').map(c=>({...c,raised:money(c.raised+sum(donations.filter(d=>d.status==='simulated' && d.campaign===c.id)))}));
  }
  function impact() {
    const available=campaignProgress(), animals=catalog('pets'), sponsorships=entries('sponsor');
    return {animals:animals.length,adoptions:animals.filter(x=>x.status==='adopted').length,
      sponsors:new Set(sponsorships.filter(x=>x.status==='active').map(x=>x.owner)).size,
      sponsorshipFunds:sum(sponsorships.flatMap(x=>x.payments||[])),
      donations:money(sum(catalog('campaigns').map(x=>({amount:x.raised})))+sum(entries('donation').filter(x=>x.status==='simulated'))),
      support:sum(entries('hotel-support')),expenses:sum(entries('expense')),completed:available.filter(x=>x.raised>=x.goal).length,
      spending:entries('expense').map(({name,amount})=>({name,amount}))};
  }
  const mustUser = user => assert(user,'signInFirst',401);
  const allowed = {
    admin:['rooms','booking','users','services','experiences','pets','adoption','sponsor','donation','goods','campaigns','partners','request','contact','complaint','compliment','expense','hotel-support'],
    staff:['rooms','booking','services','experiences','request','contact','complaint','compliment'],
    partner:['pets','adoption','sponsor','donation','goods','campaigns']
  };
  const catalogKinds=['rooms','services','experiences','pets','campaigns','partners'];
  const statusOptions={booking:['confirmed','completed','cancelled'],adoption:['pending','review','approved','declined'],sponsor:['active','cancelled'],donation:['simulated','cancelled'],goods:['pending','completed','cancelled'],request:['pending','confirmed','completed','cancelled'],contact:['pending','completed'],complaint:['pending','review','completed'],compliment:['pending','completed']};
  function backoffice(user) {
    const tabs=allowed[user?.role];
    assert(tabs,'forbidden',403);
    const groups={};
    for (const kind of tabs) {
      if (kind==='users') groups[kind]=db.prepare('SELECT * FROM users ORDER BY name').all().map(publicUser);
      else if (catalogKinds.includes(kind)) groups[kind]=catalog(kind).filter(row=>!user.partner || row.partner===user.partner);
      else groups[kind]=entries(kind).filter(row=>!user.partner || row.partner===user.partner).map(row=>{
        if (user.partner && (kind==='donation' || kind==='sponsor')) {
          const {id,created,status,amount,destination,pet,campaign}=row;
          return {id,created,status,amount,destination,pet,campaign};
        }
        return row;
      });
    }
    const commercial = tabs.includes('booking') ? sum(groups.booking.filter(x=>['confirmed','completed'].includes(x.status))) : null;
    return {groups,statusOptions,commercial,impact:impact()};
  }
  function adminUpdate(user,b) {
    assert(allowed[user?.role]?.includes(b.kind),'forbidden',403);
    const {kind,key}=b;
    if (kind==='users') {
      assert(user.role==='admin' && ![user.id,'admin-demo'].includes(key),'forbidden',403);
      assert(['customer','staff','admin','partner'].includes(b.role) && (b.role!=='partner' || item('partners',b.partner)));
      assert(db.prepare('UPDATE users SET role=?,partner=? WHERE id=?').run(b.role,b.role==='partner'?b.partner:null,key).changes,'missing',404);
      return {};
    }
    if (catalogKinds.includes(kind)) {
      const previous=item(kind,key);
      assert(!user.partner || (previous ? previous.partner===user.partner : b.partner===user.partner),'forbidden',403);
      assert(previous || (kind!=='rooms' && text(b.name).length>=2),'invalid');
      const defaults={id:id(),image:kind==='pets'?'animal-1':'care',status:'available',species:'dog',sex:'female',size:'medium',age:1,children:false,other:false,vaccinated:false,neutered:false,raised:0,pets:false,price:0,partner:false,extra:false,destination:'general'};
      const row={...(previous||defaults)};
      for (const field of ['name','description','story','personality','health','news','needs']) if (Object.hasOwn(b,field)) row[field]=text(b[field],field==='name'?120:2000);
      if (kind==='rooms') {
        assert(number(b.rate,1,10000) && typeof b.active==='boolean');
        assert((!b.blockedFrom && !b.blockedUntil) || (date(b.blockedFrom) && date(b.blockedUntil) && b.blockedUntil>b.blockedFrom),'dateRange');
        row.rate=money(b.rate); row.active=b.active;
        if (b.blockedFrom!==undefined || b.blockedUntil!==undefined) {
          row.blockedFrom=b.blockedFrom||''; row.blockedUntil=b.blockedUntil||'';
        }
      }
      if (kind==='campaigns') {
        assert(number(b.goal,1,1000000) && number(b.raised,0,1000000) && seed.destinations.includes(b.destination));
        row.goal=money(b.goal); row.raised=money(b.raised); row.destination=b.destination;
      }
      if (kind==='pets') {
        assert(['available','process','adopted'].includes(b.status) && ['dog','cat'].includes(b.species) && ['female','male'].includes(b.sex) && ['small','medium','large'].includes(b.size) && integer(b.age,0,40));
        for (const field of ['status','species','sex','size']) row[field]=b[field];
        for (const field of ['children','other','vaccinated','neutered']) row[field]=b[field]===true;
        row.age=Number(b.age);
      }
      if (kind==='pets' || kind==='campaigns') {
        assert(item('partners',b.partner));
        row.partner=b.partner;
      }
      if (kind==='services' || kind==='experiences') {
        assert(number(b.price,0,10000));
        row.price=money(b.price);
        if (kind==='experiences') { row.partner=b.partner===true; row.pets=b.pets===true; }
        else row.extra=b.extra===true;
      }
      saveItem(kind,row);
      return {id:row.id};
    }
    if (['expense','hotel-support'].includes(kind)) {
      assert(number(b.amount,0.01,1000000) && text(b.name).length>=2 && item('partners',b.partner));
      if (key) assert(db.prepare('UPDATE records SET body=?,partner=? WHERE id=? AND kind=?').run(JSON.stringify({name:text(b.name),amount:money(b.amount)}),b.partner,key,kind).changes,'missing',404);
      else record(kind,null,'completed',{name:text(b.name),amount:money(b.amount)},b.partner);
      return {};
    }
    const row=db.prepare('SELECT * FROM records WHERE id=? AND kind=?').get(key,kind);
    assert(row,'missing',404);
    assert(!user.partner || row.partner===user.partner,'forbidden',403);
    assert(statusOptions[kind]?.includes(b.status),'invalid');
    db.exec('BEGIN IMMEDIATE');
    try {
      const value=decode(row);
      if (kind==='booking' && b.status==='confirmed' && row.status!=='confirmed') {
        assert(activeRooms(value.type,value.checkin,value.checkout,value.adults+value.children,value.pets).some(x=>x.id===value.room),'noRooms',409);
      }
      if (kind==='adoption') {
        const pet=item('pets',value.pet);
        if (pet) {
          const approved = entries('adoption').some(entry=>entry.id!==key && entry.pet===value.pet && entry.status==='approved');
          assert(!(b.status==='approved' && approved),'duplicate',409);
          const reviewing=entries('adoption').some(entry=>entry.id!==key && entry.pet===value.pet && entry.status==='review');
          pet.status=b.status==='approved' || approved ? 'adopted' : b.status==='review' || reviewing ? 'process' : ['approved','review'].includes(row.status) ? 'available' : pet.status;
          saveItem('pets',pet);
        }
      }
      db.prepare('UPDATE records SET status=? WHERE id=?').run(b.status,key);
      db.exec('COMMIT');
    } catch (error) { db.exec('ROLLBACK'); throw error; }
    return {};
  }
  const payment = {
    simulate(amount) { return {processor:'demo',reference:id(),amount,status:'simulated'}; }
  };

  let dummyHash;

  function request(p,b,{token,setToken,clientKey}) {
    const user=sessionUser(token);
    if (b===undefined) {
      if (p==='catalog') return publicCatalog();
      if (p==='session') return {user:publicUser(user)};
      if (p==='account') {
        mustUser(user);
        return {user:publicUser(user),records:db.prepare('SELECT * FROM records WHERE owner=? ORDER BY created DESC').all(user.id).map(decode)};
      }
      if (p==='admin') return backoffice(user);
      fail(404,'missing');
    }
    assert(b && typeof b==='object' && !Array.isArray(b));
    const owner=user?.id||null;
    if (p==='login' || p==='register') {
      const email=text(b.email).toLowerCase(), password=typeof b.password==='string'?b.password:'';
      assert(mail(email) && password.length>=8 && password.length<=128);
      const key=clientKey + '|' + email;
      const time=Date.now();
      for (const [k,v] of attempts) if (v.until<time) attempts.delete(k);
      const attempt=attempts.get(key)||{tries:0,until:time+5*60*1000};
      assert(attempt.tries<12,'rateLimit',429);
      attempts.set(key,{...attempt,tries:attempt.tries+1});
      let target=db.prepare('SELECT * FROM users WHERE email=?').get(email);
      if (p==='register') {
        assert(!target,'duplicate',409);
        const name=text(b.name);
        assert(name.length>=2 && b.consent===true);
        const key=id();
        putUser(key,email,password,name,'customer',null);
        target=db.prepare('SELECT * FROM users WHERE id=?').get(key);
      } else {
        if (!target && !dummyHash) dummyHash=hash(uuid());
        assert(match(password,target?.password || dummyHash) && target,'badLogin',401);
      }
      attempts.delete(key);
      setToken(startSession(token,target.id),604800);
      return {user:publicUser(target)};
    }
    if (p==='logout') {
      if (token) db.prepare('DELETE FROM sessions WHERE token=?').run(digest(token));
      setToken();
      return {};
    }
    if (p==='quote') return quote(b);
    if (p==='booking') {
      const contact=note(b,user);
      db.exec('BEGIN IMMEDIATE');
      try {
        const {checkin,checkout,adults,children,pets,nights,extras,options}=quote(b);
        const selection=options.find(x=>Object.hasOwn(b,'room')?x.room===b.room:x.type===b.type);
        assert(selection,'noRooms',409);
        const result=record('booking',owner,'confirmed',{...contact,checkin,checkout,adults,children,pets,nights,extras,...selection});
        db.exec('COMMIT');
        return {id:result.id,amount:result.amount,room:selection.room};
      } catch (error) { db.exec('ROLLBACK'); throw error; }
    }
    if (p==='adoption' || p==='sponsor') {
      const animal=item('pets',text(b.pet));
      assert(animal && (p==='adoption'?animal.status==='available':animal.status!=='adopted'),'notAvailable',409);
      const contact=note(b,user,p==='adoption');
      if (p==='adoption') {
        assert(!entries('adoption').some(x=>x.email===contact.email && x.pet===animal.id && ['pending','review','approved'].includes(x.status)),'duplicate',409);
        return {id:record(p,owner,'pending',{...contact,pet:animal.id},animal.partner).id};
      }
      mustUser(user);
      assert(number(b.amount,1,10000));
      const amount=money(b.amount);
      return {id:record(p,owner,'active',{...contact,pet:animal.id,amount,payments:[{date:localDate(),amount,payment:payment.simulate(amount)}]},animal.partner).id};
    }
    if (p==='sponsor-action') {
      mustUser(user);
      const old=db.prepare("SELECT * FROM records WHERE id=? AND owner=? AND kind='sponsor' AND status='active'").get(text(b.id),owner);
      assert(old,'missing',404);
      if (b.pet) {
        const value=decode(old);
        const pet=item('pets',text(b.pet));
        assert(item('pets',value.pet)?.status==='adopted' && pet && pet.status!=='adopted','notAvailable',409);
        const body=JSON.parse(old.body);
        const transfers=[...(body.transfers||[]),{date:localDate(),from:body.pet,to:pet.id}];
        db.prepare('UPDATE records SET body=?,partner=? WHERE id=?').run(JSON.stringify({...body,pet:pet.id,transfers}),pet.partner,old.id);
      } else db.prepare("UPDATE records SET status='cancelled' WHERE id=?").run(old.id);
      return {};
    }
    if (p==='donation') {
      assert(number(b.amount,1,100000) && seed.destinations.includes(b.destination) && ['once','monthly'].includes(b.frequency));
      const selected=b.campaign?item('campaigns',text(b.campaign)):null;
      assert(!b.campaign || selected);
      const contact=b.anonymous===true ? (assert(b.consent===true),{}) : note(b,user);
      const amount=money(b.amount), destination=selected?.destination||b.destination;
      const partner=selected?.partner || ({food:'pat',shelter:'big',vaccines:'big'}[destination]||'mon');
      return {id:record(p,owner,'simulated',{...contact,amount,destination,anonymous:b.anonymous===true,campaign:selected?.id||null,frequency:b.frequency,payment:payment.simulate(amount)},partner).id};
    }
    if (p==='complaint' || p==='compliment') {
      const contact=note(b,user,true);
      const subject=text(b.subject,120);
      assert(subject.length>=3);
      return {id:record(p,owner,'pending',{...contact,subject}).id};
    }
    if (p==='goods' || p==='request' || p==='contact') {
      const contact=note(b,user,p!=='request');
      const details={...contact};
      if (p==='request') {
        const selection=['services','experiences'].includes(b.category) && item(b.category,text(b.item));
        assert(selection && date(b.date) && b.date>=localDate(),'dateRange');
        Object.assign(details,{item:selection.id,category:b.category,date:b.date});
      }
      return {id:record(p,owner,'pending',details,p==='goods'?'mon':null).id};
    }
    if (p==='profile') {
      mustUser(user);
      const name=text(b.name);
      assert(name.length>=2);
      const pets=typeof b.pets==='string'?b.pets.split(',').map(p=>text(p,40)).filter(Boolean).slice(0,12):[];
      db.prepare('UPDATE users SET name=?,profile=? WHERE id=?').run(name,JSON.stringify({pets,updates:b.updates===true}),owner);
      return {};
    }
    if (p==='delete-account') {
      mustUser(user);
      assert(!demoAccounts.some(a=>a[0]===owner),'demoAccount',409);
      assert(typeof b.password==='string' && b.password.length<=128 && match(b.password,user.password),'badLogin',401);
      db.exec('BEGIN IMMEDIATE');
      try {
        const owned=db.prepare('SELECT id,kind,body FROM records WHERE owner=?').all(owner);
        for (const row of owned) {
          if (row.kind==='donation') {
            const value=JSON.parse(row.body);
            delete value.name; delete value.email; delete value.message;
            db.prepare('UPDATE records SET body=? WHERE id=?').run(JSON.stringify({...value,anonymous:true}),row.id);
          } else db.prepare('DELETE FROM records WHERE id=?').run(row.id);
        }
        db.prepare('DELETE FROM users WHERE id=?').run(owner);
        db.exec('COMMIT');
      } catch (error) { db.exec('ROLLBACK'); throw error; }
      setToken();
      return {};
    }
    if (p==='admin') return adminUpdate(user,b);
    fail(404,'missing');
  }

  return request;
}
