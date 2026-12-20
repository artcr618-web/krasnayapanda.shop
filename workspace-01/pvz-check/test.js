const {handler}=require('./index');
const assert=require('node:assert/strict');
const test=require('node:test');
test('Private PVZ check, simulated responses only', async t=>{
  const run=async()=>JSON.parse((await handler()).body);
  delete process.env.YANDEX_DELIVERY_TOKEN;
  delete process.env.OZON_SELLER_ACCESS_TOKEN;
  assert.equal((await run()).ozon.status,'not_configured');
  process.env.YANDEX_DELIVERY_TOKEN='fake-y';
  process.env.OZON_SELLER_ACCESS_TOKEN='fake-o';
  const sample={city:'Москва',address:'Тестовая, 1'};
  t.mock.method(global,'fetch',async (url,opts)=>{
    assert.equal(opts.redirect,'manual');
    if(url.endsWith('/list'))return Response.json({points:[{type:'pickup_point',id:'ya',address:{locality:sample.city,full_address:sample.address},position:{latitude:55.77,longitude:37.61},contact:{phone:'private'}}]});
    if(url.endsWith('/map'))return new Response('{"clusters":[{"map_point_ids":[9007199254740993]}]}');
    assert.deepEqual(JSON.parse(opts.body).map_point_ids,['9007199254740993']);
    return Response.json({points:[{enabled:true,delivery_method:{map_point_id:'9007199254740993',address:sample.address,address_details:sample,coordinates:{lat:55.77,long:37.61}}}]});
  });
  const result=await run();
  assert.equal(result.ozon.sample[0].id,'9007199254740993');
  assert.equal(result.yandex.status,'ok');
  assert.doesNotMatch(JSON.stringify(result),/private|fake-/);
  fetch.mock.mockImplementation(async()=>new Response('private',{status:403}));
  assert.deepEqual((await run()).ozon,{status:'request_failed',stage:'map',http:403,reason:'other_response'});
  fetch.mock.mockImplementation(async()=>Response.json({clusters:[{}]}));
  assert.equal((await run()).ozon.status,'clusters_without_ids');
});
