'use strict';
const origins = new Set(['https://krasnayapanda.shop','https://krasnayapanda-shop.tilda.ws']);
const upstream = 'https://b2b-authproxy.taxi.yandex.net/api/b2b/platform/pickup-points/list';
const calls = new Map();
const recent = [];

// Best-effort limits within one warm instance; not a global quota.
function allowed(source) {
  const now=Date.now();
  while(recent.length && recent[0]<=now-60000) recent.shift();
  if(recent.length>=120)return false;
  for(const [key,times] of calls)if(times.at(-1)<=now-60000)calls.delete(key);
  const times=(calls.get(source)||[]).filter(t=>t>now-60000);
  if(times.length>=30)return false;
  times.push(now);calls.set(source,times);recent.push(now);return true;
}

exports.handler=async (event={})=>{
  const origin=event?.headers?.Origin||event?.headers?.origin;
  const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',Vary:'Origin'};
  const reply=(statusCode,status,extra={})=>({statusCode,headers,body:JSON.stringify({status,...extra})});
  if(!origins.has(origin))return reply(403,'origin_denied');
  headers['Access-Control-Allow-Origin']=origin;
  if(event.httpMethod!=='GET')return reply(405,'get_only');
  const q=event.queryStringParameters||{};
  if(q.provider!=='yandex')return reply(400,'invalid_provider');
  const coords=[q.west,q.south,q.east,q.north];
  if(!coords.every(x=>typeof x==='string' && /^-?\d{1,3}(\.\d{1,8})?$/.test(x)))return reply(400,'invalid_bounds');
  const [west,south,east,north]=coords.map(Number);
  if(west< -180||east>180||south< -85||north>85||east<=west||north<=south)return reply(400,'invalid_bounds');
  if(east-west>0.35||north-south>0.18)return reply(422,'zoom_in');
  const token=process.env.YANDEX_DELIVERY_TOKEN?.trim();
  if(!token)return reply(503,'not_configured');
  if(!allowed(event.requestContext?.identity?.sourceIp||'unknown'))return reply(429,'rate_limit');
  try{
    const response=await fetch(upstream,{
      method:'POST',redirect:'manual',signal:AbortSignal.timeout(9000),
      headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},
      body:JSON.stringify({latitude:{from:south,to:north},longitude:{from:west,to:east},type:'pickup_point',operator_ids:['market_l4g'],payment_methods:['already_paid']})
    });
    if(!response.ok)return reply(response.status===429?429:502,response.status===429?'rate_limit':'provider_error',{http:response.status});
    const data=await response.json();
    if(!Array.isArray(data?.points))return reply(502,'invalid_response');
    const points=new Map();
    for(const row of data.points){
      if(row?.type!=='pickup_point'||(row.operator_id&&row.operator_id!=='market_l4g'))continue;
      if(Array.isArray(row.payment_methods)&&!row.payment_methods.includes('already_paid'))continue;
      if(Date.parse(row.deactivation_date)<=Date.now())continue;
      const id=row.id,city=row.address?.locality,address=row.address?.full_address;
      const {latitude:lat,longitude:lon}=row.position||{};
      if(![id,city,address].every(x=>typeof x==='string'&&x.trim()&&x.length<=600))continue;
      if(!Number.isFinite(lat)||!Number.isFinite(lon)||lat<south||lat>north||lon<west||lon>east)continue;
      points.set(id,{id,city:city.trim(),address:address.trim(),lat,lon});
      if(points.size>200)return reply(422,'zoom_in');
    }
    return reply(200,'ok',{provider:'yandex',count:points.size,points:[...points.values()]});
  }catch(e){return reply(502,e?.name==='TimeoutError'?'timeout':'provider_error');}
};
