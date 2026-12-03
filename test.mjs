import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import pt from './public/pt.js';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { createHotelApi } from './hotel.mjs';
import { pets, previousPetProfiles } from './public/catalog.js';

let runtime;
let base;
before(async () => {
  runtime = spawn(process.execPath, ['server.mjs'], {
    cwd:new URL('.', import.meta.url),
    env:{ ...process.env, PORT:'0', HOTEL_DB:':memory:' },
    stdio:['ignore','pipe','inherit'],
    windowsHide:true
  });
  const [message] = await once(runtime.stdout,'data');
  base = /http:\/\/127\.0\.0\.1:\d+\//.exec(message.toString())?.[0];
  assert.ok(base,'O servidor de teste tem um endereço local');
});
after(() => runtime?.kill());

async function api(endpoint,payload,cookie) {
  const headers = { ...(cookie ? {cookie} : {}), ...(payload ? {'Content-Type':'application/json'} : {}) };
  const response = await fetch(base+'api/'+endpoint,{method:payload?'POST':'GET',headers,body:payload?JSON.stringify(payload):undefined});
  return {status:response.status, data:await response.json(), cookie:response.headers.get('set-cookie')?.split(';')[0]};
}
const dateIn = offset => new Date(Date.now()+offset*86400000).toISOString().slice(0,10);

test('O catálogo contém os dados de demonstração e os oito idiomas', async () => {
  const result = await api('catalog');
  assert.equal(result.status,200);
  assert.equal(result.data.roomCount,15);
  assert.deepEqual(result.data.rooms.map(room=>room.id),Array.from({length:15},(_,index)=>String(101+index)));
  assert.equal(result.data.pets.length,12);
  assert.equal(result.data.campaigns.length,3);
  for (const locale of ['en','es','fr','it','pl','zh-CN','ko']) {
    const {ui,copy} = JSON.parse(await readFile(new URL('./public/lang-'+locale+'.json',import.meta.url),'utf8'));
    for (const [key] of Object.entries(pt)) assert.ok(ui[key],locale+' '+key);
    for (const pet of pets.filter(item=>item.status!=='adopted')) {
      assert.ok(copy[pet.story],locale+' '+pet.id+' história');
      assert.ok(copy[pet.personality],locale+' '+pet.id+' personalidade');
    }
  }
});

test('As reservas simultâneas respeitam a capacidade e o preço é calculado no servidor', async () => {
  const stay={checkin:dateIn(60),checkout:dateIn(62),adults:2,children:0,pets:1,type:'olive',extras:['breakfast']};
  const quote=await api('quote',stay);
  assert.equal(quote.data.options.length,5);
  assert.equal(quote.data.options[0].amount,218);
  const guest={name:'Teste de reserva',email:'teste@convivio.example',consent:true};
  const results=await Promise.all(Array.from({length:6},()=>api('booking',{...stay,...guest,amount:1})));
  assert.equal(results.filter(x=>x.status===409).length,1);
  assert.equal(results.filter(x=>x.status===200 && x.data.amount===218).length,5);
  const full=(await api('quote',stay)).data;
  assert.equal(full.options.length,0);
  assert.deepEqual(full.availability.map(room=>[room.type,room.count]),[['olive',0],['montado',5],['reguengos',5]]);
});

test('A gestão aplica permissões por conta e associação',async()=>{
  assert.equal((await api('admin')).status,403);
  const association=await api('login',{email:'associacao@convivio.example',password:'Demo2027!'});
  const view=await api('admin',undefined,association.cookie);
  assert.equal(view.status,200);
  assert.ok(view.data.groups.pets.every(pet=>pet.partner==='pat'));
  assert.equal((await api('admin',{kind:'rooms',key:'101',rate:88,active:true},association.cookie)).status,403);
});

test('A disponibilidade considera o grupo e usa o mesmo quarto durante toda a estadia',async()=>{
  const admin=await api('login',{email:'gestao@convivio.example',password:'Demo2027!'});
  const checkin=dateIn(80), middle=dateIn(81), checkout=dateIn(82);
  const stay={checkin,checkout,adults:2,children:0,pets:1};
  const montado=['106','107','108','109','110'];
  for(const [index,key] of montado.entries()){
    const response=await api('admin',{
      kind:'rooms',key,active:true,rate:105,
      blockedFrom:index<2?checkin:middle,
      blockedUntil:index<2?middle:checkout
    },admin.cookie);
    assert.equal(response.status,200);
  }
  const wholeStay=await api('quote',stay);
  assert.deepEqual(wholeStay.data.availability.find(room=>room.type==='montado'),{
    type:'montado',total:5,count:0,fits:true
  });
  assert.equal(wholeStay.data.options.filter(room=>room.type==='montado').length,0);
  const firstNight=await api('quote',{...stay,checkout:middle});
  const secondNight=await api('quote',{...stay,checkin:middle});
  assert.equal(firstNight.data.availability.find(room=>room.type==='montado').count,3);
  assert.equal(secondNight.data.availability.find(room=>room.type==='montado').count,2);
  const afterBlock=await api('quote',{...stay,checkin:checkout,checkout:dateIn(83),adults:4});
  assert.deepEqual(afterBlock.data.availability.map(room=>[room.type,room.count,room.fits]),[
    ['olive',0,false],['montado',0,false],['reguengos',5,true]
  ]);
});

test('Uma reserva mantém o número selecionado e não é transferida para outro quarto',async()=>{
  const customer=await api('login',{email:'visitante@convivio.example',password:'Demo2027!'});
  const stay={checkin:dateIn(95),checkout:dateIn(97),adults:2,children:0,pets:0,type:'montado'};
  const guest={name:'Teste de reserva por número',email:'teste@convivio.example',consent:true};
  const requested={...stay,...guest,room:'109'};
  const before=await api('quote',stay);
  assert.ok(before.data.options.some(option=>option.room==='106'));
  const reserved=await api('booking',requested,customer.cookie);
  assert.equal(reserved.status,200);
  assert.equal(reserved.data.room,'109');
  const account=await api('account',undefined,customer.cookie);
  assert.equal(account.data.records.find(record=>record.id===reserved.data.id).room,'109');
  assert.equal((await api('booking',requested,customer.cookie)).status,409);
  assert.equal((await api('booking',{...requested,room:'111'},customer.cookie)).status,409);
  const after=await api('quote',stay);
  assert.equal(after.data.options.some(option=>option.room==='109'),false);
  assert.ok(after.data.options.some(option=>option.room==='106'));
});

test('Os dois livros aceitam registos distintos e a gestão protege as mensagens',async()=>{
  const entry={name:'Cliente de teste',email:'teste@convivio.example',subject:'Atendimento',message:'Mensagem de demonstração para a equipa.',consent:true};
  assert.equal((await api('complaint',{...entry,subject:'  '})).status,400);
  assert.equal((await api('compliment',{...entry,consent:false})).status,400);
  assert.equal((await api('complaint',{...entry,message:'curta'})).status,400);
  const complaint=await api('complaint',entry);
  const compliment=await api('compliment',{...entry,subject:'Agradecimento'});
  assert.equal(complaint.status,200);
  assert.equal(compliment.status,200);
  assert.notEqual(complaint.data.id,compliment.data.id);
  assert.equal((await api('complaint')).status,404);
  assert.equal((await api('admin')).status,403);
  const partner=await api('login',{email:'associacao@convivio.example',password:'Demo2027!'});
  const partnerArea=await api('admin',undefined,partner.cookie);
  assert.equal(partnerArea.data.groups.complaint,undefined);
  assert.equal(partnerArea.data.groups.compliment,undefined);
  assert.equal((await api('admin',{kind:'complaint',key:complaint.data.id,status:'completed'},partner.cookie)).status,403);
  const administrator=await api('login',{email:'gestao@convivio.example',password:'Demo2027!'});
  const adminArea=await api('admin',undefined,administrator.cookie);
  const saved=adminArea.data.groups.complaint.find(row=>row.id===complaint.data.id);
  assert.equal(saved.message,entry.message);
  assert.equal(saved.status,'pending');
  assert.equal(adminArea.data.groups.compliment.find(row=>row.id===compliment.data.id).subject,'Agradecimento');
  assert.equal((await api('admin',{kind:'complaint',key:complaint.data.id,status:'review'},administrator.cookie)).status,200);
  const updated=await api('admin',undefined,administrator.cookie);
  assert.equal(updated.data.groups.complaint.find(row=>row.id===complaint.data.id).status,'review');
});

test('A atualização das fichas troca os textos iniciais e preserva as edições da gestão',()=>{
  const db=new DatabaseSync(':memory:');
  const services={uuid:randomUUID,hash:()=> 'hash-de-teste'};
  const session={token:null};
  try {
    const request=createHotelApi(db,services);
    const original=request('catalog',undefined,session).pets;
    const stories=original.filter(pet=>pet.status!=='adopted');
    assert.equal(stories.length,10);
    assert.ok(stories.every(pet=>pet.story.length>180 && pet.personality.length>100));
    assert.equal(new Set(stories.map(pet=>pet.story)).size,10);

    db.exec("DELETE FROM settings WHERE key='pet-profiles-v2'");
    const update=db.prepare("UPDATE catalog SET body=? WHERE kind='pets' AND id=?");
    const bento=original.find(pet=>pet.id==='bento');
    update.run(JSON.stringify({...bento,...previousPetProfiles.bento,personality:'Descrição revista pela gestão.',status:'process'}),'bento');
    const luna=original.find(pet=>pet.id==='luna');
    update.run(JSON.stringify({...luna,...previousPetProfiles.luna}),'luna');

    const upgraded=createHotelApi(db,services)('catalog',undefined,session).pets;
    assert.equal(upgraded.find(pet=>pet.id==='bento').story,bento.story);
    assert.equal(upgraded.find(pet=>pet.id==='bento').personality,'Descrição revista pela gestão.');
    assert.equal(upgraded.find(pet=>pet.id==='bento').status,'process');
    assert.equal(upgraded.find(pet=>pet.id==='luna').story,luna.story);
    assert.equal(upgraded.find(pet=>pet.id==='luna').personality,luna.personality);
    assert.ok(db.prepare("SELECT 1 FROM settings WHERE key='pet-profiles-v2'").get());
  } finally { db.close(); }
});
