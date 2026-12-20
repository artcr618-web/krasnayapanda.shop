'use strict';
const {randomBytes, createHmac, timingSafeEqual} = require('node:crypto');
const {ozon, probe, readPoints} = require('./points');

async function logistics(token) {
  const info=await readPoints(token,'https://api-seller.ozon.ru/v1/seller/ozon-logistics/info',{},'logistics/info');
  const enabled=info?.ozon_logistics_enabled;
  return typeof enabled==='boolean'?{status:'ok',enabled}:{status:'unexpected_info_format'};
}

function reply(status, fields = {}, statusCode = 200) {
  return {statusCode,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer'},body:JSON.stringify({status,...fields})};
}
function same(a,b) {
  if(typeof a!=='string'||typeof b!=='string')return false;
  const x=Buffer.from(a),y=Buffer.from(b);
  return x.length===y.length && timingSafeEqual(x,y);
}

exports.handler = async (event={},context) => {
  const {OZON_REDIRECT_URI:uri,OZON_CLIENT_ID:id,OZON_CLIENT_SECRET:secret,OZON_START_KEY:key}=process.env;
  if(!/^https:\/\/functions\.yandexcloud\.net\/[a-z0-9]{20}$/.test(uri||''))return reply('check_redirect_uri');
  if(!id&&!secret&&!key)return reply('setup_ok',{oauth:'not_configured'});
  if(!id||!secret||!key||key.length<32||key===secret)return reply('check_config');
  const persistent=Boolean(process.env.KP_BUCKET);
  if(persistent && !event.httpMethod && (event.action==='check'||event.action==='refresh'||event.messages?.[0]?.event_metadata?.event_type==='yandex.cloud.events.serverless.triggers.TimerMessage')){
    try{
      const store=require('./vault')(context,true);
      const saved=await store.read();
      if(!saved)return reply('empty_vault');
      if(event.action==='check'||saved.expires>Date.now()+25*60000)return reply('stored',{validSeconds:Math.floor((saved.expires-Date.now())/1000)});
      const res=await fetch('https://xapi.ozon.ru/oauth/token',{method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),headers:{'Content-Type':'application/json'},body:JSON.stringify({grant_type:'refresh_token',client_id:id,client_secret:secret,refresh_token:saved.refresh})});
      if(!res.ok)return reply('refresh_failed',{http:res.status},502);
      await store.write(await res.json(),saved);
      return reply('refreshed');
    }catch{return reply('vault_or_refresh_error',{},502);}
  }
  const sign=value=>createHmac('sha256',key).update(JSON.stringify([uri,id,value,process.env.KP_BUCKET||''])).digest('base64url');
  if(event?.action==='start' && same(event.startKey,key)){
    const value=`${Date.now()}.${randomBytes(24).toString('hex')}`;
    const url=new URL('https://seller.ozon.ru/app/appstore/oauth/authorize');
    url.search=new URLSearchParams({response_type:'code',access_type:persistent?'offline':'online',client_id:id,redirect_uri:uri,
      prompt:'select_company',scope:'seller-api.ozon-logistics',state:`${value}.${sign(value)}`});
    return reply('open_in_your_browser',{url:url.href});
  }
  const q=event?.queryStringParameters||{};
  const state=typeof q.state==='string'?q.state:'';
  const [time,nonce,signature]=state.split('.');
  const age=Date.now()-Number(time);
  if(event?.httpMethod!=='GET'||!/^\d{13}\.[a-f0-9]{48}\.[\w-]{43}$/.test(state)||age<0||age>600000||!same(signature,sign(`${time}.${nonce}`)))return reply('invalid_or_expired_state',{},403);
  if(q.error||typeof q.code!=='string'||!q.code||q.code.length>4096)return reply('authorization_not_completed',{},400);
  try {
    const res=await fetch('https://xapi.ozon.ru/oauth/token',{
      method:'POST',redirect:'manual',signal:AbortSignal.timeout(8000),headers:{'Content-Type':'application/json'},
      body:JSON.stringify({grant_type:'authorization_code',client_id:id,client_secret:secret,redirect_uri:uri,code:q.code})
    });
    if(!res.ok)return reply('token_exchange_failed',{http:res.status});
    const data=await res.json();
    if(typeof data.access_token!=='string'||!data.access_token)return reply('missing_access_token');
    if(persistent){
      if(!data.refresh_token)return reply('no_refresh_token');
      const service=await probe(logistics,data.access_token);
      if(!service.enabled)return reply('logistics_unavailable',{logistics:service});
      try{
        const store=require('./vault')(context,true);
        await store.write(data,await store.read());
        return reply('authorized_and_stored');
      }catch{return reply('vault_error',{},502);}
    }
    const [map,service]=await Promise.all([probe(ozon,data.access_token),probe(logistics,data.access_token)]);
    return reply('authorized',{ozon:map,logistics:service});
  } catch {return reply('token_network_or_format_error');}
};
