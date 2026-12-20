// Облако V13 · Ozon-native clusters and lazy point details
'use strict';
const origins = new Set(['https://krasnayapanda.shop','https://krasnayapanda-shop.tilda.ws']);
const upstream = 'https://b2b-authproxy.taxi.yandex.net/api/b2b/platform/pickup-points/list';
const calls = new Map();
const recent = [];
let cachedAccess;

function scheduleText(schedule){
  const days=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
  const byDay=days.map(()=>[]);
  function time(t){
    if(!t)return '';
    const {hours:h=0,minutes:m=0}=t;
    if(!Number.isInteger(h)||!Number.isInteger(m)||h<0||h>23||m<0||m>59)return '';
    return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');
  }
  if(!Array.isArray(schedule?.restrictions))return null;
  for(const rule of schedule.restrictions){
    const from=time(rule?.time_from),to=time(rule?.time_to);
    if(!from||!to||from===to||!Array.isArray(rule.days))return null;
    for(const day of rule.days){
      if(!Number.isInteger(day)||day<1||day>7)return null;
      byDay[day-1].push(from+'–'+to);
    }
  }
  const lines=[],hours=byDay.map(list=>list.sort().join(', '));
  for(let start=0;start<7;){
    let end=start;
    while(end<6&&hours[end+1]===hours[start])end++;
    const label=end===start?days[start]:start===0&&end===6?'Ежедневно':days[start]+'–'+days[end];
    if(hours[start])lines.push(label+' '+hours[start]);
    start=end+1;
  }
  return lines.join('; ')||null;
}

function ozonTime(value){
  if(!value||!Number.isInteger(Number(value.hours))||!Number.isInteger(Number(value.minutes)))return null;
  const h=Number(value.hours),m=Number(value.minutes);
  if(h<0||h>23||m<0||m>59)return null;
  return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');
}
function ozonSchedule(rows){
  if(!Array.isArray(rows))return null;
  const entries=[];
  for(const row of rows){
    const ranges=(Array.isArray(row?.periods)?row.periods:[]).map(p=>{
      const from=ozonTime(p?.min??p?.from??p?.time_from),to=ozonTime(p?.max??p?.to??p?.time_to);
      return from&&to?from+'–'+to:null;
    }).filter(Boolean);
    if(!ranges.length)continue;
    const raw=String(row.date||'');
    const match=raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
    const date=match?`${match[3]}.${match[2]}`:'';
    const fullDate=match?Date.UTC(Number(match[1]),Number(match[2])-1,Number(match[3])):null;
    entries.push({date:date?`${match[3]}.${match[2]}`:'',fullDate,ranges:ranges.join(', ')});
    if(entries.length===7)break;
  }
  if(!entries.length)return null;
  const sameHours=entries.every(x=>x.ranges===entries[0].ranges);
  const consecutive=entries.every((x,i)=>!i||x.fullDate!==null&&entries[i-1].fullDate!==null&&x.fullDate-entries[i-1].fullDate===86400000);
  if(entries.length>1&&sameHours&&consecutive){
    const first=entries[0].date.split('.'),last=entries.at(-1).date.split('.');
    const span=first[1]===last[1]?`${first[0]}–${last[0]}.${first[1]}`:`${entries[0].date}–${entries.at(-1).date}`;
    return `${span} ${entries[0].ranges}`;
  }
  return entries.slice(0,3).map(x=>(x.date?x.date+' ':'')+x.ranges).join(' · ');
}
function ozonFitting(method){
  if(method?.fitting_rooms_count!==undefined&&method?.fitting_rooms_count!==null&&Number.isFinite(Number(method.fitting_rooms_count)))return Number(method.fitting_rooms_count)>0;
  const property=method?.properties?.find(p=>/пример|fitting/i.test(String(p?.name||'')));
  return typeof property?.enabled==='boolean'?property.enabled:null;
}

// Best-effort limits within one warm instance; not a global quota.
function ozonCluster(cluster){
  const ids=Array.isArray(cluster?.map_point_ids)?cluster.map_point_ids:[];
  const count=Number(cluster?.points_count??ids.length);
  const coordinate=cluster?.coordinate||{};
  const left=cluster?.viewport?.left_bottom||{};
  const right=cluster?.viewport?.right_top||{};
  const west=Number(left.long),south=Number(left.lat),east=Number(right.long),north=Number(right.lat);
  const viewport=[west,south,east,north].every(Number.isFinite)&&east>west&&north>south
    ?{west,south,east,north}:null;
  let lat=Number(coordinate.lat),lon=Number(coordinate.long);
  if((!Number.isFinite(lat)||!Number.isFinite(lon))&&viewport){
    lat=(south+north)/2;lon=(west+east)/2;
  }
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||!Number.isInteger(count)||count<1)return null;
  return {...cluster,lat,lon,count,viewport,_ozonRaw:cluster};
}
function allowed(source) {
  const now=Date.now();
  while(recent.length && recent[0]<=now-60000) recent.shift();
  if(recent.length>=120)return false;
  for(const [key,times] of calls)if(times.at(-1)<=now-60000)calls.delete(key);
  const times=(calls.get(source)||[]).filter(t=>t>now-60000);
  if(times.length>=30)return false;
  times.push(now);calls.set(source,times);recent.push(now);return true;
}

function extra(d,region){
 if(!region)return {};
 const photos=[];
 function collect(x,n=0){
   if(!x||n>4||photos.length>=6)return;
   if(Array.isArray(x)){for(const el of x.slice(0,12))collect(el,n+1);return;}
   if(typeof x==='object'){for(const k of ['url','src','image_url','image','original','link','large','preview','file_url'])collect(x[k],n+1);return;}
   if(typeof x!=='string'||x.length>2048)return;
   try{const u=new URL(x.startsWith('//')?'https:'+x:x);if(u.protocol==='https:'&&!u.username&&!u.password&&!photos.includes(u.href))photos.push(u.href)}catch{}
 }
 collect(d.images);collect(d.photos);
 const phone=[d.contact?.phone,d.phone].find(v=>typeof v==='string'&&v.trim());
 return {phone:phone?.trim()||null,photos};
}
async function checkRoute(){
 const token=process.env.YANDEX_DELIVERY_TOKEN?.trim();if(!token)return {status:'token_missing'};
 async function post(path,body){const r=await fetch(new URL('/api/b2b/platform/'+path,upstream),{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},redirect:'error',body:JSON.stringify(body),signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error('http_'+r.status);return r.json()}
 let stage='source';try{
 const list=(await post('pickup-points/list',{latitude:{from:56.88,to:57.08},longitude:{from:40.86,to:41.12},operator_ids:['market_l4g']})).points||[];
 const matches=list.filter(x=>/лежневск[^0-9]*114(?![0-9а-я])/i.test(x.address?.full_address||''));
 const candidates=matches.map(x=>({address:x.address.full_address,id:x.id,type:x.type}));
 const source=process.env.KP_YA_SOURCE|| (matches.length===1?matches[0].id:null);
 if(!source)return {status:'check_source',candidates};
 stage='destination';const dest=(await post('pickup-points/list',{latitude:{from:55.73,to:55.78},longitude:{from:37.58,to:37.65},type:'pickup_point',operator_ids:['market_l4g'],payment_methods:['already_paid']})).points?.find(x=>x.id&&x.type==='pickup_point');
 if(!dest)return {status:'no_test_destination',candidates};stage='offers';
 const data=await post('offers/info?last_mile_policy=self_pickup&send_unix=false',{source:{platform_station_id:source},destination:{platform_station_id:dest.id}});
 return {status:'ok',source,candidates,testDestination:dest.address?.full_address,intervalsUTC:(data.offers||[]).slice(0,3).map(({from,to})=>({from,to}))};
 }catch(e){return {stage,status:/^http_\d+$/.test(e.message)?e.message:'request_failed'}}
}
exports.handler=async (event={},context)=>{
 if(!event.httpMethod&&!event.requestContext&&event.action==="compare_points")return require("./eta")(context,null,true);
 if(!event.httpMethod&&!event.requestContext&&event.action==="check_ozon_eta")return require("./eta")(context,event.offer_id);
 if(!event.httpMethod&&!event.requestContext&&event.action==='check_route')return checkRoute();
  const origin=event?.headers?.Origin||event?.headers?.origin;
  const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',Vary:'Origin'};
  const reply=(statusCode,status,extra={})=>({statusCode,headers,body:JSON.stringify({status,...extra})});
  if(!origins.has(origin))return reply(403,'origin_denied');
  headers['Access-Control-Allow-Origin']=origin;
  if(event.httpMethod!=='GET')return reply(405,'get_only');
  const q=event.queryStringParameters||{};
  if(!['yandex','ozon'].includes(q.provider))return reply(400,'invalid_provider');
  if(q.action==='point_info'){
    if(q.provider!=='ozon'||typeof q.point_id!=='string'||!/^\d{1,20}$/.test(q.point_id))return reply(400,'invalid_point_id');
    if(!allowed(event.requestContext?.identity?.sourceIp||'unknown'))return reply(429,'rate_limit');
    let pointToken=process.env.OZON_SELLER_ACCESS_TOKEN?.trim();
    try{
      if(process.env.KP_BUCKET){
        if(!cachedAccess||cachedAccess.until<Date.now()){
          const saved=await require('./vault')(context).read();
          if(!saved||saved.expires<Date.now()+15000)return reply(503,'authorization_required');
          cachedAccess={token:saved.access,until:Math.min(saved.expires-15000,Date.now()+60000)};
        }
        pointToken=cachedAccess.token;
      }
      if(!pointToken)return reply(503,'not_configured');
      const r=await fetch('https://api-seller.ozon.ru/v1/delivery/point/info',{method:'POST',redirect:'manual',signal:AbortSignal.timeout(10000),headers:{Authorization:`Bearer ${pointToken}`,'Content-Type':'application/json'},body:JSON.stringify({map_point_ids:[q.point_id]})});
      if(!r.ok)return reply(502,'point_info_unavailable');
      const raw=JSON.parse(await r.text(),(key,v,ctx)=>{
        if(typeof v==='number'&&Number.isInteger(v)&&!Number.isSafeInteger(v)){if(!ctx?.source)throw Error('id');return ctx.source;}return v;
      });
      if(!Array.isArray(raw?.points))return reply(502,'invalid_response');
      const points=raw.points.map(item=>{
        const d=item?.delivery_method||{},co=d.coordinates||{},lat=Number(co.lat),lon=Number(co.long);
        return {...item,provider:'ozon',id:String(d.map_point_id??q.point_id),city:d.address_details?.city??null,address:d.address??null,
          ...(Number.isFinite(lat)&&Number.isFinite(lon)?{lat,lon}:{}),...extra(d,true),fitting:ozonFitting(d),storage:Number.isInteger(Number(d.storage_period))&&Number(d.storage_period)>0?Number(d.storage_period):null,
          schedule:ozonSchedule(d.working_hours),_ozonRaw:item};
      });
      return reply(200,'ok',{provider:'ozon',points,ozonRaw:raw});
    }catch{return reply(502,'point_info_unavailable');}
  }
  if(q.action==='estimate'){
    if(q.provider!=='yandex')return reply(200,'unavailable',{intervalsUTC:[]});
    if(!/^(?:[a-f0-9]{32}|[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})$/i.test(q.id||''))return reply(400,'invalid_id');
    if(!allowed(event.requestContext?.identity?.sourceIp||'unknown'))return reply(429,'rate_limit');
    const source=process.env.KP_YA_SOURCE?.trim()||'019999caa4e0719d8799a61206337df6';
    const token=process.env.YANDEX_DELIVERY_TOKEN?.trim();if(!token)return reply(503,'not_configured');
    try{
      const res=await fetch(new URL('/api/b2b/platform/offers/info?last_mile_policy=self_pickup&send_unix=false',upstream),{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({source:{platform_station_id:source},destination:{platform_station_id:q.id}}),redirect:'error',signal:AbortSignal.timeout(6000)});
      if(!res.ok)return reply(res.status===429?429:502,'no_estimate');
      const data=await res.json();const intervalsUTC=(data.offers||[]).filter(o=>Date.parse(o.to)>Date.now()&&Date.parse(o.from)<Date.parse(o.to)).sort((a,b)=>Date.parse(a.from)-Date.parse(b.from)).slice(0,3).map(({from,to})=>({from,to}));
      return reply(200,intervalsUTC.length?'ok':'unavailable',{intervalsUTC});
    }catch{return reply(502,'no_estimate')}
  }
  const coords=[q.west,q.south,q.east,q.north];
  if(!coords.every(x=>typeof x==='string' && /^-?\d{1,3}(\.\d{1,8})?$/.test(x)))return reply(400,'invalid_bounds');
  const [west,south,east,north]=coords.map(Number);
  if(west< -180||east>180||south< -85||north>85||east<=west||north<=south)return reply(400,'invalid_bounds');
  const region=q.region==="1"; if(region?(east-west>18||north-south>10):(east-west>0.35||north-south>0.18))return reply(422,'zoom_in');
  const ozon=q.provider==='ozon';
  let token=(ozon?process.env.OZON_SELLER_ACCESS_TOKEN:process.env.YANDEX_DELIVERY_TOKEN)?.trim();
  if(!token&&!(ozon&&process.env.KP_BUCKET))return reply(503,'not_configured');
  if(!allowed(event.requestContext?.identity?.sourceIp||'unknown'))return reply(429,'rate_limit');
  try{
    if(ozon){
      const zoom=Number(q.zoom);
      if(!Number.isInteger(zoom)||zoom<1||zoom>23)return reply(400,'invalid_zoom');
      if(process.env.KP_BUCKET){
        if(!cachedAccess||cachedAccess.until<Date.now()){
          const saved=await require('./vault')(context).read();
          if(!saved||saved.expires<Date.now()+15000)return reply(503,'authorization_required');
          cachedAccess={token:saved.access,until:Math.min(saved.expires-15000,Date.now()+60000)};
        }
        token=cachedAccess.token;
      }
      const r=await fetch('https://api-seller.ozon.ru/v1/delivery/map',{
        method:'POST',redirect:'manual',signal:AbortSignal.timeout(10000),
        headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},
        body:JSON.stringify({zoom,viewport:{left_bottom:{lat:south,long:west},right_top:{lat:north,long:east}}})
      });
      if(!r.ok)return reply(r.status===429?429:502,r.status===429?'rate_limit':'provider_error',{http:r.status});
      const raw=JSON.parse(await r.text(),(key,v,ctx)=>{
        if(typeof v==='number'&&Number.isInteger(v)&&!Number.isSafeInteger(v)){if(!ctx?.source)throw Error('id');return ctx.source;}return v;
      });
      if(!Array.isArray(raw?.clusters))return reply(502,'invalid_response');
      const clusters=[],unmappedClusters=[];
      for(const cluster of raw.clusters){const normalized=ozonCluster(cluster);if(normalized)clusters.push(normalized);else unmappedClusters.push(cluster);}
      return reply(200,'ok',{provider:'ozon',count:0,points:[],clusters,unmappedClusters,ozonRaw:raw});
    }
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
      const fitting=row.pickup_services?.is_fitting_allowed;
      points.set(id,{id,city:city.trim(),address:address.trim(),lat,lon,
        ...extra(row,region),...(region?{storage:Number.isInteger(+row.storage_period)&&+row.storage_period>0?+row.storage_period:7}:{}),fitting:typeof fitting==='boolean'?fitting:null,schedule:scheduleText(row.schedule)});
      if(points.size>(region?30000:200))return reply(422,'zoom_in');
    }
    if(region&&points.size>250){
      const cells=new Map();for(const p of points.values()){
        const k=Math.floor((p.lon-west)*18/(east-west))+':'+Math.floor((p.lat-south)*14/(north-south));
        if(!cells.has(k))cells.set(k,[]);cells.get(k).push(p);
      }
      const clusters=[],single=[];for(const a of cells.values()){
        if(a.length===1){single.push(a[0]);continue;}
        clusters.push({viewport:{south:Math.min(...a.map(p=>p.lat)),north:Math.max(...a.map(p=>p.lat)),west:Math.min(...a.map(p=>p.lon)),east:Math.max(...a.map(p=>p.lon))},count:a.length,lat:a.reduce((v,p)=>v+p.lat,0)/a.length,lon:a.reduce((v,p)=>v+p.lon,0)/a.length});
      }
      return reply(200,'ok',{provider:'yandex',points:single,clusters});
    }
    return reply(200,'ok',{provider:'yandex' ,count:points.size,points:[...points.values()]});
  }catch(e){
    if(e?.http===401||e?.http===403){cachedAccess=null;return reply(502,'authorization_required');}
    if(e?.http===429)return reply(429,'rate_limit');
    return reply(502,e?.name==='TimeoutError'?'timeout':'provider_error');
  }
};
