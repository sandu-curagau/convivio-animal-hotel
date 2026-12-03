import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import pt from './public/pt.js';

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
  assert.equal(result.data.pets.length,12);
  assert.equal(result.data.campaigns.length,3);
  for (const locale of ['en','es','fr','it','pl','zh-CN','ko']) {
    const {ui} = JSON.parse(await readFile(new URL('./public/lang-'+locale+'.json',import.meta.url),'utf8'));
    for (const [key] of Object.entries(pt)) assert.ok(ui[key],locale+' '+key);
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
  assert.equal((await api('quote',stay)).data.options.length,0);
});

test('A gestão aplica permissões por conta e associação',async()=>{
  assert.equal((await api('admin')).status,403);
  const association=await api('login',{email:'associacao@convivio.example',password:'Demo2027!'});
  const view=await api('admin',undefined,association.cookie);
  assert.equal(view.status,200);
  assert.ok(view.data.groups.pets.every(pet=>pet.partner==='pat'));
  assert.equal((await api('admin',{kind:'rooms',key:'101',rate:88,active:true},association.cookie)).status,403);
});