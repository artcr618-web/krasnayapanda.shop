const {handler}=require('./index');
const test=require('node:test');
const assert=require('node:assert/strict');
test('Bounded, read-only delivery lookup',async t=>{
  const event={httpMethod:'GET',headers:{Origin:'https://krasnayapanda.shop'},queryStringParameters:{provider:'yandex',west:'37.58',east:'37.62',south:'55.755',north:'55.78'}};
  const point={id:'1',type:'pickup_point',address:{locality:'Москва',full_address:'Москва, улица, 1'},position:{latitude:55.76,longitude:37.60},contact:{phone:'private'}};
  point.pickup_services={is_fitting_allowed:false};
  point.schedule={restrictions:[{days:[1,2,3,4,5,6,7],time_from:{hours:9},time_to:{hours:21,minutes:30}}]};
  const get=q=>handler({...event,queryStringParameters:{...event.queryStringParameters,...q}});
  process.env.YANDEX_DELIVERY_TOKEN='test-only';
  t.mock.method(global,'fetch',async()=>Response.json({points:[point,point,{...point,id:'2',type:'terminal'},{...point,id:'3',operator_id:'5post'},{...point,id:'4',payment_methods:['postpay']},{...point,id:'5',deactivation_date:'2020-01-01'}]}));
  assert.equal((await handler({})).statusCode,403);
  assert.equal((await get({west:''})).statusCode,400);
  assert.equal((await get({south:'54'})).statusCode,422);
  delete process.env.OZON_SELLER_ACCESS_TOKEN;
  assert.equal((await get({provider:'ozon'})).statusCode,503);
  assert.equal(fetch.mock.callCount(),0);
  const result=await get();
  assert.equal(result.headers['Access-Control-Allow-Origin'],event.headers.Origin);
  assert.equal(JSON.parse(result.body).count,1);
  assert.equal(JSON.parse(result.body).points[0].schedule,'Ежедневно 09:00–21:30');
  assert.equal(JSON.parse(result.body).points[0].fitting,false);
  assert.doesNotMatch(result.body,/test-only|private/);
  assert.equal(JSON.parse(fetch.mock.calls[0].arguments[1].body).longitude.from,37.58);
  fetch.mock.mockImplementation(async()=>new Response('private',{status:401}));
  assert.doesNotMatch((await get()).body,/private/);
  for(let i=0;i<28;i++)await get();
  assert.equal((await get()).statusCode,429);
});
test('Ozon pass-through: return every info record, regardless of eligibility fields',async t=>{
  process.env.OZON_SELLER_ACCESS_TOKEN='mock-ozon';delete process.env.OZON_PICKUP_TYPES;
  const event={httpMethod:'GET',headers:{origin:'https://krasnayapanda.shop'},requestContext:{identity:{sourceIp:'pass-through'}},queryStringParameters:{region:'1',provider:'ozon',zoom:'14',west:'41.5',east:'42.2',south:'56.5',north:'57.1'}};
  const calls=[];
  t.mock.method(global,'fetch',async(url,opts)=>{
    calls.push({url:String(url),body:opts?.body});
    if(String(url).endsWith('/delivery/map'))return Response.json({clusters:[
      {map_point_ids:['101','102'],points_count:3,coordinate:{lat:56.801,long:41.852},vendor_note:'kept'},
      {map_point_ids:[],points_count:1,coordinate:{lat:56.81,long:41.86}}
    ],meta:{source:'Ozon'}});
    assert.ok(String(url).endsWith('/delivery/point/info'));
    return Response.json({points:[
      {enabled:false,delivery_method:{map_point_id:101,address_details:{city:'Palekh'},address:'Point 1',delivery_type:{name:'Postamat'},coordinates:{lat:56.801,long:41.852},extra_field:'preserved'}},
      {enabled:true,delivery_method:{map_point_id:102,address_details:{city:'Palekh'},address:'Point 2',delivery_type:{name:'Other'},coordinates:{lat:56.802,long:41.853}}}
    ]});
  });
  const result=JSON.parse((await handler(event)).body);
  assert.equal(result.status,'ok');
  assert.equal(result.points.length,2);
  assert.equal(result.points[0].enabled,false);
  assert.equal(result.points[0].delivery_method.delivery_type.name,'Postamat');
  assert.equal(result.points[0].delivery_method.extra_field,'preserved');
  assert.deepEqual(result.clusters.map(x=>x.count).sort(),[1,1]);
  assert.equal(result.ozonRaw.map.meta.source,'Ozon');
  assert.equal(result.ozonRaw.pointInfo.length,2);
  assert.equal(JSON.parse(calls.find(x=>x.url.endsWith('/delivery/point/info')).body).map_point_ids.length,2);
});

test('Ozon pass-through: keep raw clusters if details endpoint fails',async t=>{
  process.env.OZON_SELLER_ACCESS_TOKEN='mock-ozon';delete process.env.OZON_PICKUP_TYPES;
  const event={httpMethod:'GET',headers:{origin:'https://krasnayapanda.shop'},requestContext:{identity:{sourceIp:'details-fail'}},queryStringParameters:{region:'1',provider:'ozon',zoom:'14',west:'41.5',east:'42.2',south:'56.5',north:'57.1'}};
  t.mock.method(global,'fetch',async(url)=>{
    if(String(url).endsWith('/delivery/map'))return Response.json({clusters:[{map_point_ids:['101'],points_count:1,coordinate:{lat:56.8,long:41.8}}]});
    return new Response('upstream error',{status:503});
  });
  const result=JSON.parse((await handler(event)).body);
  assert.equal(result.status,'ok');
  assert.equal(result.pointInfoStatus,'unavailable');
  assert.equal(result.points.length,0);
  assert.equal(result.clusters.length,1);
  assert.equal(result.clusters[0].count,1);
  assert.equal(result.ozonRaw.map.clusters.length,1);
});
