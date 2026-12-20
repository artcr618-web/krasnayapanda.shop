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
test('Ozon preview: enabled PVZ only, no fallback to Yandex',async t=>{
  process.env.OZON_SELLER_ACCESS_TOKEN='mock-ozon';process.env.OZON_PICKUP_TYPES='ПВЗ';
  const use=async()=>JSON.parse((await handler({httpMethod:'GET',headers:{origin:'https://krasnayapanda.shop'},requestContext:{identity:{sourceIp:'test'}},queryStringParameters:{provider:'ozon',zoom:'14',west:'37.58',east:'37.62',south:'55.755',north:'55.78'}})).body);
  t.mock.method(global,'fetch',async(url,opts)=>{
    assert.equal(opts.headers.Authorization,'Bearer mock-ozon');
    if(url.endsWith('/delivery/map'))return Response.json({clusters:[{map_point_ids:['1','2','3']}]});
    assert.ok(url.endsWith('/delivery/point/info'));
     return Response.json({points:[1,2,3].map(i=>({enabled:i!==3,delivery_method:{map_point_id:i,address_details:{city:'Москва'},address:'Москва, улица, 1',delivery_type:{name:i===2?'Постамат':'ПВЗ'},coordinates:{lat:55.77,long:37.61},fitting_rooms_count:i===1?2:0,storage_period:5,working_hours:[18,19,20].map(day=>({date:`2026-12-${day}T00:00:00Z`,periods:[{min:{hours:9,minutes:0},max:{hours:21,minutes:0}}]}))}}))});
  });
  assert.deepEqual((await use()).points.map(x=>x.id),['1']);
  assert.equal((await use()).points[0].fitting,true);
  assert.equal((await use()).points[0].storage,5);
  assert.equal((await use()).points[0].schedule,'18–20.12 09:00–21:00');
  fetch.mock.mockImplementation(async()=>Response.json({clusters:[{points_count:8}]}));
  assert.equal((await use()).status,'zoom_in');
  fetch.mock.mockImplementation(async()=>new Response('secret',{status:403}));
  assert.equal((await use()).status,'authorization_required');
});

test('Ozon: resolve available IDs from partial clusters and retain remainder',async t=>{
  process.env.OZON_SELLER_ACCESS_TOKEN='mock-ozon';process.env.OZON_PICKUP_TYPES='ПВЗ';
  const event={httpMethod:'GET',headers:{origin:'https://krasnayapanda.shop'},requestContext:{identity:{sourceIp:'mixed-test'}},queryStringParameters:{provider:'ozon',region:'1',zoom:'9',west:'41.3',east:'42.3',south:'56.5',north:'57.1'}};
  const calls=[];
  t.mock.method(global,'fetch',async(url,opts)=>{
    calls.push(String(url));
    if(String(url).endsWith('/delivery/map'))return Response.json({clusters:[
      {map_point_ids:['101','102'],points_count:3,coordinate:{lat:56.801, long:41.852}}, 
      {map_point_ids:[],points_count:4,coordinate:{lat:56.849, long:41.377},viewport:{left_bottom:{lat:56.82,long:41.33},right_top:{lat:56.88,long:41.42}}}
    ]});
    assert.ok(String(url).endsWith('/delivery/point/info'));
    return Response.json({points:[101,102].map(id=>({enabled:true,delivery_method:{map_point_id:id,address_details:{city:'Палех'},address:'ул. Тестовая, 1',delivery_type:{name:'ПВЗ'},coordinates:{lat:56.801,long:41.852}}}))});
  });
  const result=JSON.parse((await handler(event)).body);
  assert.equal(result.status,'ok');
  assert.deepEqual(result.points.map(x=>x.id),['101','102']);
  assert.equal(result.clusters.length,2);
  assert.deepEqual(result.clusters.map(x=>x.count).sort(),[1,4]);
  assert.equal(calls.filter(x=>x.endsWith('/delivery/point/info')).length,1);
});
