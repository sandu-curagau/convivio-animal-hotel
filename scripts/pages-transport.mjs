import initSqlJs from 'sql.js';
import { scrypt } from '@noble/hashes/scrypt.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import { createHotelApi } from '../hotel.mjs';

export const browserDemo=true;

const storageName='convivio-animal-hotel-demo';
const sessionKey=storageName+'-session';
const attempts=new Map();
const randomHex=size=>bytesToHex(crypto.getRandomValues(new Uint8Array(size)));
const hash=(password,salt=randomHex(16))=>salt+':'+bytesToHex(scrypt(
  utf8ToBytes(password),utf8ToBytes(salt),{N:16384,r:8,p:1,dkLen:64}
));
const credentials={
  uuid:()=>crypto.randomUUID(),
  randomHex,
  hash,
  match(password,saved) {
    const actual=hash(password,saved.split(':')[0]);
    let difference=actual.length^saved.length;
    for(let i=0;i<actual.length;i++) difference|=actual.charCodeAt(i)^saved.charCodeAt(i);
    return difference===0;
  },
  digest:value=>bytesToHex(sha256(utf8ToBytes(value)))
};

function openStorage(){
  return new Promise((resolve,reject)=>{
    const opening=indexedDB.open(storageName,1);
    opening.onupgradeneeded=()=>opening.result.createObjectStore('state');
    opening.onsuccess=()=>resolve(opening.result);
    opening.onerror=()=>reject(opening.error);
  });
}

function connection(sqlite){
  function query(sql,params,limit=Infinity){
    const statement=sqlite.prepare(sql);
    try {
      statement.bind(params);
      const rows=[];
      while(rows.length<limit && statement.step()) rows.push(statement.getAsObject());
      return rows;
    } finally { statement.free(); }
  }
  return {
    exec:sql=>sqlite.run(sql),
    prepare:sql=>({
      get:(...params)=>query(sql,params,1)[0],
      all:(...params)=>query(sql,params),
      run(...params){
        sqlite.run(sql,params);
        return {changes:sqlite.getRowsModified()};
      }
    })
  };
}

let initialization;
function runtime(){
  initialization??=Promise.all([
    initSqlJs({locateFile:filename=>new URL('./vendor/'+filename,import.meta.url).href}),
    openStorage()
  ]);
  return initialization;
}

function simulate(SQL,storage,endpoint,payload,token){
  return new Promise((resolve,reject)=>{
    const transaction=storage.transaction('state','readwrite');
    const store=transaction.objectStore('state');
    const stored=store.get('sqlite');
    let value, failure, session;
    transaction.onabort=()=>reject(failure||transaction.error);
    transaction.oncomplete=()=>resolve({value,session});
    stored.onsuccess=()=>{
      let sqlite;
      try {
        sqlite=new SQL.Database(stored.result);
        const db=connection(sqlite);
        const request=createHotelApi(db,credentials,attempts);
        value=request(endpoint,payload,{
          token,
          setToken:next=>{session=next||'';},
          clientKey:'browser'
        });
        if(db.prepare('SELECT total_changes() AS changes').get().changes>0) store.put(sqlite.export(),'sqlite');
      } catch(error) {
        failure=error;
        transaction.abort();
      } finally { sqlite?.close(); }
    };
  });
}

export async function api(endpoint,payload){
  try {
    const [SQL,storage]=await runtime();
    const result=await simulate(SQL,storage,endpoint,payload,sessionStorage.getItem(sessionKey));
    if(result.session!==undefined) {
      if(result.session) sessionStorage.setItem(sessionKey,result.session);
      else sessionStorage.removeItem(sessionKey);
    }
    return result.value;
  } catch(error) {
    if(error.status) throw Error(error.code);
    console.error('Unable to access the browser demo.',error);
    throw Error('browserStorageError');
  }
}
