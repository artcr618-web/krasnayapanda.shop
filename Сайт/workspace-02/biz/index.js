// Облако 6 · V1 · Доступ Ozon
'use strict';
exports.handler=async(e={})=>{
 if(e.httpMethod||e.requestContext||e.action!=='check_access')return {statusCode:403,body:'Forbidden'};
 const {KP_DELIVERY_ID:client_id,KP_DELIVERY_SECRET:client_secret}=process.env;
 if(!client_id||!client_secret)return {status:'missing_credentials'};
 const scope=['delivery-api.delivery','delivery-api.delivery-point','delivery-api.order'];
 const url='https://xapi.ozon.ru/oauth/token';const headers={'Content-Type':'application/json'};
 try{const signal=AbortSignal.timeout(9000);
 for(let i=0;i<2;i++){
 const r=await fetch(url,{method:'POST',headers,redirect:'manual',signal,body:JSON.stringify({client_id,client_secret,grant_type:'client_credentials',scope})});
 if([302,307].includes(r.status)&&!i){const c=r.headers.getSetCookie?.().map(v=>v.split(';')[0]).filter(v=>v.startsWith('__Secure-ETC='));if(c?.length){headers.Cookie=c.join('; ');continue}}
 const data=await r.json().catch(()=>null);
 if(r.ok&&data?.access_token)return {status:'token_received',http:r.status};
 return {status:'not_authorized',http:r.status,reason:['invalid_scope','invalid_client','invalid_request','unauthorized_client','unsupported_grant_type'].includes(data?.error)?data.error:'unclassified'};
 }}catch{return {status:'network_or_timeout'}}
};
