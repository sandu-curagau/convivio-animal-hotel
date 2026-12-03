export const browserDemo=false;

export async function api(endpoint,payload){
  let response;
  try {
    response=await fetch('./api/'+endpoint,payload===undefined?{}:{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify(payload)
    });
  } catch { throw Error('network'); }
  const result=await response.json().catch(()=>({error:'serverError'}));
  if(!response.ok) throw Error(result.error||'serverError');
  return result;
}
