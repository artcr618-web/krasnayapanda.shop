// Облако 6 · V4 · Доступ Ozon
'use strict';
exports.handler=async(e={})=>{
 if(e.httpMethod||e.requestContext)return {statusCode:403,body:'Forbidden'};
 e={...e,action:typeof e.action==='string'?e.action.trim():''};
 if(!['check_access','check_points','check_eta','check_setup','check_cart'].includes(e.action))return {version:'4',status:'unknown_action'};
 if(e.action==='check_setup')return {version:'4',phone:/^\+7[0-9]{10}$/.test(process.env.KP_TEST_PHONE?.trim()||'')?'format_ok':'check_test_phone',credentialsPresent:!!(process.env.KP_DELIVERY_ID&&process.env.KP_DELIVERY_SECRET)};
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
 async function post(stage,body){let url=stage==='checkout'?'https://api-delivery.ozon.ru/v1/order/checkout':'https://api-delivery.ozon.ru/v1/delivery-point/'+stage;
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
 if(action==='check_cart'){
 const phone=process.env.KP_TEST_PHONE?.trim();if(!/^\+7\d{10}$/.test(phone||''))return {status:'check_test_phone'};
 if(!Number.isSafeInteger(e.point)||e.point<1||!Array.isArray(e.boxes)||!e.boxes.length||e.boxes.length>100||!e.boxes.every(b=>Array.isArray(b)&&b.length===5&&b.every(x=>Number.isSafeInteger(x)&&x>0)))return {status:'invalid_cart'};
 const postings=e.boxes.map(([weight_g,length_mm,width_mm,height_mm,cents],i)=>({request_id:i+1,shipment_method_id:1020005039105380,dimensions:{weight_g,length_mm,width_mm,height_mm},declared_value:{amount:(cents/100).toFixed(2),currency_code:'RUB'}}));
 const d=await post('checkout',JSON.stringify({recipient:{phone_number:phone},postings,delivery:{delivery_point:{delivery_point_id:e.point}}}));
 if(!Array.isArray(d.results))return {status:'checkout_failed',http:d.http,error:d.error?.code||'no_results'};
 const days=postings.map(p=>{const r=d.results.find(x=>Number(x.request_id)===p.request_id);const v=r?.posting?.estimated_delivery_days;return !r?.error&&!r?.posting?.error&&/^\d+$/.test(String(v))?Number(v):null});
 return {point:e.point,packages:days.length,...(days.includes(null)?{status:'incomplete'}:new Set(days).size===1?{status:'ok',days:days[0]}:{status:'different_dates',days})};
 }
 if(action==='check_eta'){
 const phone=process.env.KP_TEST_PHONE?.trim();if(!/^\+7\d{10}$/.test(phone||''))return {status:'check_test_phone'};
 const results=[];
 for(const method of [1020005039105380,1020005039105540]){
 const d=await post('checkout',JSON.stringify({recipient:{phone_number:phone},postings:[{request_id:1,shipment_method_id:method,declared_value:{amount:'5000',currency_code:'RUB'},dimensions:{weight_g:800,length_mm:350,width_mm:250,height_mm:150}}],delivery:{delivery_point:{delivery_point_id:5627}}}));
 const r=d.results?.[0],err=r?.posting?.error||r?.error||d.error;
 const p=r?.posting||r; const days=p?.estimated_delivery_days??r?.estimated_delivery_days; const amounts={}; for(const k of ["estimated_delivery_cost","estimated_insurance_cost"]){const m=p?.[k];if(m?.amount!=null)amounts[k]={amount:m.amount,currency:m.currency_code}}
 const clean=x=>String(x||'').split(token).join('[hidden]').replace(/\+?\d[\d ()-]{9,}/g,'[hidden]').slice(0,320);
 results.push({method:String(method),http:d.http,days:err?undefined:days,error:err?clean(err.message||d.message||err.code||JSON.stringify(err)):undefined,...amounts,fields:days==null?Object.keys(p||d):undefined});
 }
 return {point:5627,results};
 }
 const list=await post('list',JSON.stringify({pagination:{limit:20}}));if(list.error)return {stage:'list',...list};
 const ids=new Set(),methods=new Set();function walk(o,k=''){if(o&&typeof o==='object'){for(const [key,v] of Object.entries(o))walk(v,Array.isArray(o)?k:key)}else if(/^\d{1,19}$/.test(String(o))){if(/shipment_method_ids?$/.test(k))methods.add(String(o));if(/delivery_point_ids?$/.test(k))ids.add(String(o))}}
 walk(list);const result={methods:[...methods].slice(0,10),sampleCount:ids.size};
 if(!ids.size)return {...result,status:'inspect_list',sample:JSON.stringify(list).slice(0,500)};
 const info=await post('info','{"delivery_point_ids":['+[...ids].slice(0,5).join(',')+']}');if(info.error)return {...result,stage:'info',...info};
 const sample=[];function find(o){if(o&&typeof o==='object'){if(o.full_address)sample.push({id:o.delivery_point_id||o.id,address:o.full_address});for(const v of Object.values(o))find(v)}}find(info);return {...result,status:'points_received',sample:sample.length?sample:JSON.stringify(info).slice(0,500)}
}
}
