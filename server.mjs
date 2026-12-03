import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomUUID, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { assert, fail, createHotelApi } from './hotel.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const publicDir = resolve(root, 'public');
const dbFile = process.env.HOTEL_DB || resolve(root, 'data', 'hotel.sqlite');
if (dbFile !== ':memory:') await mkdir(resolve(dbFile, '..'), {recursive:true});
const db = new DatabaseSync(dbFile, {timeout:3000});
db.exec('PRAGMA journal_mode=WAL');
const hash = (password,salt=randomBytes(16).toString('hex')) => salt+':'+scryptSync(password,salt,64).toString('hex');
const match = (password, saved) => timingSafeEqual(Buffer.from(hash(password,saved.split(':')[0])),Buffer.from(saved));
const digest = value => createHash('sha256').update(value).digest('hex');
const hotel=createHotelApi(db,{uuid:randomUUID,hash,match,digest,randomHex:bytes=>randomBytes(bytes).toString('hex')});
const getToken = request => /(?:^|;\s*)hotel_session=([a-f0-9]{64})(?:;|$)/.exec(request.headers.cookie||'')?.[1];
function cookie(response, token='', expires=0) {
  const secure = process.env.HOTEL_SECURE_COOKIE==='1' ? '; Secure' : '';
  response.setHeader('Set-Cookie','hotel_session='+token+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+expires+secure);
}
async function json(request) {
  assert(request.headers['content-type']?.startsWith('application/json'),'invalid',415);
  const chunks=[];
  let size=0;
  for await (const chunk of request) {
    size+=chunk.length;
    assert(size<=32768,'invalid',413);
    chunks.push(chunk);
  }
  try {
    const value=JSON.parse(Buffer.concat(chunks).toString());
    assert(value && typeof value==='object' && !Array.isArray(value));
    return value;
  } catch { fail(400,'invalid'); }
}
async function api(request,response,url) {
  assert(['GET','POST'].includes(request.method),'missing',405);
  let body;
  if (request.method==='POST') {
    const origin=request.headers.origin;
    const site=request.headers['sec-fetch-site'];
    assert(!origin || (origin==='http://'+request.headers.host || origin===process.env.HOTEL_ORIGIN),'forbidden',403);
    assert(!['cross-site','same-site'].includes(site),'forbidden',403);
    body=await json(request);
  }
  return hotel(url.pathname.slice(5),body,{
    token:getToken(request),
    setToken:(token,expires)=>cookie(response,token,expires),
    clientKey:request.socket.remoteAddress
  });
}
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2','.svg':'image/svg+xml'};
const server=createServer(async (request,response)=>{
  response.setHeader('X-Content-Type-Options','nosniff');
  response.setHeader('Referrer-Policy','no-referrer');
  response.setHeader('X-Frame-Options','DENY');
  response.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self'; style-src 'self'; font-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  let status=200;
  try {
    const url=new URL(request.url,'http://127.0.0.1');
    if (url.pathname.startsWith('/api/')) {
      response.setHeader('Content-Type',mime['.json']);
      response.setHeader('Cache-Control','no-store');
      const value=await api(request,response,url);
      response.end(JSON.stringify(value));
      return;
    }
    assert(['GET','HEAD'].includes(request.method),'missing',405);
    const path=resolve(publicDir,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
    assert(path.startsWith(publicDir+sep) && mime[extname(path)],'missing',404);
    const file=await readFile(path);
    response.setHeader('Content-Type',mime[extname(path)]);
    response.setHeader('Cache-Control',path.includes(sep+'assets'+sep)?'public, max-age=86400':'no-cache');
    response.end(request.method==='HEAD'?undefined:file);
  } catch (error) {
    status=error.status || (error.code==='ENOENT'?404:500);
    if (status===500) console.error(error);
    response.writeHead(status,{'Content-Type':mime['.json'],'Cache-Control':'no-store'});
    response.end(JSON.stringify({error:error.status?error.code:status===404?'missing':'serverError'}));
  }
});
const port=Number(process.env.PORT??4173);
server.listen(port,'127.0.0.1',()=>console.log('Local: http://127.0.0.1:'+server.address().port+'/'));
