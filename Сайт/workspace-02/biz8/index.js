// Облако 6 · V8 · Срок Ozon
'use strict';
const origin='https://krasnayapanda.shop', limits=new Map();
function allow(key,max){const now=Date.now();for(const [k,v] of limits)if(v.end<=now)limits.delete(k);const v=limits.get(key)||{end:now+60000,n:0};limits.set(key,v);return ++v.n<=max}
exports.handler=async(e={})=>{
 const h={'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'POST, OPTIONS'};
 const reply=(statusCode,status,days)=>({statusCode,headers:h,body:JSON.stringify({status,days})});
 const headers=Object.fromEntries(Object.entries(e.headers||{}).map(([k,v])=>[k.toLowerCase(),v]));
 if(headers.origin!==origin||!e.requestContext)return reply(403,'forbidden');
 if(e.httpMethod==='OPTIONS')return reply(200,'ok');
 if(e.httpMethod!=='POST'||!/^application\/json(;|$)/i.test(headers['content-type']||'')||typeof e.body!=='string'||e.body.length>12000)return reply(400,'invalid');
 let input;try{input=JSON.parse(e.isBase64Encoded?Buffer.from(e.body,'base64').toString():e.body)}catch{return reply(400,'invalid')}
 if(input?.action==='map_access'){
 if(typeof input.phone!=='string'||!/^\+7\d{10}$/.test(input.phone))return reply(400,'invalid');
 if(!allow('map-all',40)||!allow('map:'+e.requestContext.identity?.sourceIp,6))return reply(429,'limit');
 const v=await calculate({action:'map_access',phone:input.phone});
 return reply(200,['available','unavailable'].includes(v.status)?v.status:'unknown');
 }
 if(typeof input?.phone!=='string'||!/^\+7\d{10}$/.test(input.phone)||input?.action!=='estimate'||!Number.isSafeInteger(input.point)||input.point<1||!Array.isArray(input.boxes)||!input.boxes.length||input.boxes.length>100||!input.boxes.every(b=>Array.isArray(b)&&b.length===5&&b.every((x,i)=>Number.isSafeInteger(x)&&x>0&&x<=[125000,2500,2500,2500,50000000][i])))return reply(400,'invalid');
 if(!allow('all',60)||!allow('ip:'+e.requestContext.identity?.sourceIp,15))return reply(429,'limit');
 const r=await calculate({action:'estimate',phone:input.phone,point:input.point,boxes:input.boxes});
 return r.status==='ok'&&Number.isSafeInteger(r.days)?reply(200,'ok',r.days):reply(200,'unavailable');
};
async function calculate(e){
 const {KP_DELIVERY_ID:client_id,KP_DELIVERY_SECRET:client_secret}=process.env;
 if(!client_id||!client_secret)return {status:'missing_credentials'};
 const scope=['delivery-api.delivery','delivery-api.delivery-point','delivery-api.order'];
 const url='https://xapi.ozon.ru/oauth/token';const headers={'Content-Type':'application/json'};
 try{const signal=AbortSignal.timeout(13000);
 for(let i=0;i<2;i++){
 const r=await fetch(url,{method:'POST',headers,redirect:'manual',signal,body:JSON.stringify({client_id,client_secret,grant_type:'client_credentials',scope})});
 if([302,307].includes(r.status)&&!i){const c=r.headers.getSetCookie?.().map(v=>v.split(';')[0]).filter(v=>v.startsWith('__Secure-ETC='));if(c?.length){headers.Cookie=c.join('; ');continue}}
 const data=await r.json().catch(()=>null);
 if(r.ok&&data?.access_token)return e.action!=='check_access'?await points(data.access_token,signal,e.action,e):{status:'token_received',http:r.status};
 return {status:'not_authorized',http:r.status,reason:['invalid_scope','invalid_client','invalid_request','unauthorized_client','unsupported_grant_type'].includes(data?.error)?data.error:'unclassified'};
 }}catch{return {status:'network_or_timeout'}}
};
async function points(token,signal,action,e){
 const headers={'Content-Type':'application/json',Authorization:'Bearer '+token};
 const https=require('node:https'),agent=new https.Agent({keepAlive:true,maxSockets:1});
 try{return await run()}finally{agent.destroy()}
 async function run(){
 const jar=new Map(),trace=[];
 async function post(stage,body){let url=stage==='recipient'?'https://api-delivery.ozon.ru/v1/delivery/check-client':stage==='checkout'?'https://api-delivery.ozon.ru/v1/order/checkout':'https://api-delivery.ozon.ru/v1/delivery-point/'+stage;
 for(let n=0;n<5;n++){
 const r=await new Promise((resolve,reject)=>{
 const req=https.request(url,{agent,method:'POST',headers:{...headers,'Content-Length':Buffer.byteLength(body)},signal},res=>{
 const chunks=[];res.on('data',x=>chunks.push(x));res.on('error',reject);res.on('end',()=>resolve({status:res.statusCode,ok:res.statusCode===200,headers:res.headers,reused:req.reusedSocket,text:()=>Buffer.concat(chunks).toString()}))});req.on('error',reject);req.end(body)});
 const cookies=r.headers['set-cookie']||[];
 trace.push({http:r.status,reused:r.reused,sent:!!headers.Cookie,received:cookies.length,traceId:r.headers['x-o3-trace-id']});
 for(const raw of cookies){const pair=raw.split(';')[0],i=pair.indexOf('=');if(i<1)continue;const k=pair.slice(0,i),v=pair.slice(i+1);if(!v||/;\s*max-age=0(?:;|$)/i.test(raw))jar.delete(k);else jar.set(k,v)}
 if(jar.size)headers.Cookie=[...jar].map(([k,v])=>k+'='+v).join('; ');else delete headers.Cookie;
 if([302,307,308].includes(r.status)){
 const loc=r.headers.location;
 const next=new URL(loc||url,url),current=new URL(url);
 const safe=next.origin===current.origin&&next.pathname===current.pathname&&!next.username&&!next.password;
 if(!safe||n===4||(!loc&&!jar.size))return {error:'redirect',http:r.status,attempts:n+1,cookies:jar.size,location:!!loc,sameEndpoint:safe,trace};
 url=next.href;continue}
 let d;try{d=JSON.parse(await r.text(),(k,v,c)=>typeof v==='number'&&!Number.isSafeInteger(v)&&Number.isInteger(v)?(c?.source||null):v)}catch{return {error:'format',http:r.status}}
 if(!r.ok)return {error:'request',http:r.status,message:String(d?.error?.message||d?.message||'').split(token).join('[hidden]').slice(0,350)};return d}}
 if(action==='map_access'){
 const d=await post('recipient',JSON.stringify({phone_number:e.phone}));
 const ok=d?.can_be_delivered??d?.result?.can_be_delivered;
 return {status:ok===true?'available':ok===false?'unavailable':'unknown'};
 }
 if(action==='estimate'){
 const phone=e.phone;if(!/^\+7\d{10}$/.test(phone||''))return {status:'invalid_phone'};
 if(!Number.isSafeInteger(e.point)||e.point<1||!Array.isArray(e.boxes)||!e.boxes.length||e.boxes.length>100||!e.boxes.every(b=>Array.isArray(b)&&b.length===5&&b.every(x=>Number.isSafeInteger(x)&&x>0)))return {status:'invalid_cart'};
 const postings=e.boxes.map(([weight_g,length_mm,width_mm,height_mm,cents],i)=>({request_id:i+1,shipment_method_id:1020005039105380,dimensions:{weight_g,length_mm,width_mm,height_mm},declared_value:{amount:(cents/100).toFixed(2),currency_code:'RUB'}}));
 const d=await post('checkout',JSON.stringify({recipient:{phone_number:phone},postings,delivery:{delivery_point:{delivery_point_id:e.point}}}));
 if(!Array.isArray(d.results))return {status:'checkout_failed',http:d.http,error:d.error?.code||'no_results'};
 const days=postings.map(p=>{const r=d.results.find(x=>Number(x.request_id)===p.request_id);const v=r?.posting?.estimated_delivery_days;return !r?.error&&!r?.posting?.error&&/^\d+$/.test(String(v))?Number(v):null});
 return {point:e.point,packages:days.length,...(days.includes(null)?{status:'incomplete'}:new Set(days).size===1?{status:'ok',days:days[0]}:{status:'different_dates',days})};
 }
}
}
