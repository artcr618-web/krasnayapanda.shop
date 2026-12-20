const test=require('node:test');
const assert=require('node:assert/strict');
const auth=require('./ozon-auth').handler,points=require('./kp-pvz').handler;
test('offline callback, encrypted storage, rotation, map and access isolation',async t=>{
  const ctx={token:{access_token:'iam-mock'}};
  Object.assign(process.env,{OZON_CLIENT_ID:'id',OZON_CLIENT_SECRET:'mock-client-secret',OZON_START_KEY:'s'.repeat(48),KP_ACCESS_KEY:'k'.repeat(48),KP_BUCKET:'test123',OZON_REDIRECT_URI:'https://functions.yandexcloud.net/abcdefghijklmnopqrst',OZON_PICKUP_TYPES:'Самовывоз'});
  let now=Date.now(),body,revision=0;
  t.mock.method(Date,'now',()=>now);
  t.mock.method(global,'fetch',async(url,o)=>{
    if(url.startsWith('https://storage.yandexcloud.net/')){
      assert.equal(o.headers.Authorization,'Bearer iam-mock');
      if(o.method==='PUT'){
        if(revision)assert.equal(o.headers['If-Match'],String(revision));else assert.equal(o.headers['If-None-Match'],'*');
        body=o.body;revision++;return new Response();
      }
      return body?new Response(body,{headers:{etag:String(revision)}}):new Response('',{status:404});
    }
    if(url.endsWith('/oauth/token')){
      if(revision)assert.equal(JSON.parse(o.body).refresh_token,'secret-refresh0');
      return Response.json({access_token:'secret-access'+revision,refresh_token:'secret-refresh'+revision});
    }
    if(url.endsWith('/ozon-logistics/info'))return Response.json({ozon_logistics_enabled:true});
    assert.equal(o.headers.Authorization,'Bearer secret-access1');
    if(url.endsWith('/delivery/map'))return Response.json({clusters:[{map_point_ids:['1429382','361864']}]});
    assert.ok(url.endsWith('/point/info'));
    return Response.json({points:['1429382','361864'].map((map_point_id,i)=>({enabled:true,delivery_method:{map_point_id,name:i?'Постамат':'Пункт выдачи',delivery_type:{name:'Самовывоз'},address_details:{city:'Москва'},address:'Тверская',coordinates:{lat:55.76,long:37.61}}}))});
  });
  const run=async event=>JSON.parse((await auth(event,ctx)).body);
  assert.equal((await run({action:'check'})).status,'empty_vault');
  const link=new URL((await run({action:'start',startKey:process.env.OZON_START_KEY})).url);
  assert.equal(link.searchParams.get('access_type'),'offline');
  const result=await run({httpMethod:'GET',queryStringParameters:{code:'code',state:link.searchParams.get('state')}});
  assert.equal(result.status,'authorized_and_stored');
  assert.doesNotMatch(body+JSON.stringify(result),/secret-/);
  assert.equal((await run({action:'refresh'})).status,'stored');
  now+=45*60000;
  assert.equal((await run({messages:[{event_metadata:{event_type:'yandex.cloud.events.serverless.triggers.TimerMessage'}}]})).status,'refreshed');
  const data=await points({httpMethod:'GET',headers:{origin:'https://krasnayapanda.shop'},queryStringParameters:{provider:'ozon',zoom:'15',west:'37.58',south:'55.755',east:'37.62',north:'55.78'}},ctx);
  assert.deepEqual(JSON.parse(data.body).points.map(p=>p.id),['1429382']);
  assert.doesNotMatch(data.body+body,/secret-/);
});
