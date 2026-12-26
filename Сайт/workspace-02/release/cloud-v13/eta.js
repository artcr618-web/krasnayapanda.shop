'use strict';
module.exports=async (context,article,compare=false)=>{
 if(!compare)if(typeof article!=="string"||!article.trim()||article.length>200)return {status:"offer_id_required"};
 let stage='authorization';
 try{
 let token=process.env.OZON_SELLER_ACCESS_TOKEN?.trim();
 if(process.env.KP_BUCKET){const t=await require('./vault')(context).read();token=t?.expires>Date.now()+15000?t.access:null}
 if(!token)return {status:'authorization_required'};
 const signal=AbortSignal.timeout(8500);
 async function post(path,body){stage=path;const r=await fetch('https://api-seller.ozon.ru/'+path,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:typeof body==='string'?body:JSON.stringify(body),redirect:'error',signal});
 const text=await r.text();if(!r.ok){let err={};try{err=JSON.parse(text)||{}}catch{}
 const clean=v=>typeof v==='string'?v.split(token).join('[hidden]').replace(/(?:Bearer|authorization|access_token|api.key|secret|cookie)\b.*/gi,'[hidden]').replace(/[\w+=./-]{32,}|\d{9,}/g,'[hidden]').slice(0,800):undefined;
 const errors=[];
 function visit(o,n=0){if(!o||typeof o!=='object'||n>5||errors.length>=8)return;
 const field=clean(o.field||o.path||o.property),reason=clean(o.description||o.message||o.reason||o.error_description||o.error);
 if(field||reason)errors.push({field,reason});
 for(const v of Object.values(o))if(typeof v==='object')visit(v,n+1)}
 visit(err);throw {failure:{status:'rejected',stage,http:r.status,apiCode:Number.isInteger(err.code)?err.code:clean(err.code),errors}}}
 return JSON.parse(text.replace(/([\[,:]\s*)(\d{16,})(?=\s*[,\]}])/g,'$1"$2"'))}
 if(compare){const ids=["5627","5644","5652","5732","5743"];const data=await post("v1/delivery/point/info",{map_point_ids:ids});const rows=(data.points||[]).map(p=>p.delivery_method).filter(Boolean);return {seller:ids.map(id=>({id,address:rows.find(d=>String(d.map_point_id)===id)?.address||null}))}}
 const m=await post('v1/delivery/map',{zoom:16,viewport:{left_bottom:{lat:55.755,long:37.58},right_top:{lat:55.78,long:37.62}}});
 const ids=(m.clusters||[]).flatMap(c=>c.map_point_ids||[]).map(String).filter(x=>/^\d{1,19}$/.test(x)).slice(0,50);
 if(!ids.length)return {status:'no_points'};
 const info=await post('v1/delivery/point/info',{map_point_ids:ids});
 const d=info.points.find(p=>p.enabled&&ids.includes(String(p.delivery_method?.map_point_id))&&(process.env.OZON_PICKUP_TYPES||'ПВЗ').split('|').map(x=>x.trim()).includes(p.delivery_method?.delivery_type?.name))?.delivery_method;
 if(!d)return {status:'no_staffed_point',types:[...new Set(info.points.map(p=>p.delivery_method?.delivery_type?.name))].slice(0,8)};
 const result=await post('v2/delivery/checkout',`{"delivery_schema":"FBS","delivery_type":{"pick_up":{"map_point_id":${d.map_point_id}}},"items":[{"offer_id":${JSON.stringify(article.trim())},"quantity":1}]}`);
 const splits=(result.splits||[]).slice(0,5).map(s=>({warehouse:s.warehouse_id,reason:s.unavailable_reason,dates:(s.delivery_method?.timeslots||[]).map(t=>t.client_date_range).filter(Boolean).slice(0,3)}));
 return {status:splits.some(s=>s.dates.length)?'dates_received':'no_dates',destination:d.address,splits};
 }catch(e){return e.failure||{stage,status:e.name==='TimeoutError'?'timeout':'request_failed'}}
};
