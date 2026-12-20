const test=require('node:test');
const assert=require('node:assert/strict');
const {handler}=require('./index');
test('Setup, protected OAuth start, callback and read-only check',async t=>{
  const run=async e=>JSON.parse((await handler(e)).body);
  t.mock.method(global,'fetch',async url=>{
    if(url==='https://xapi.ozon.ru/oauth/token')return Response.json({access_token:'mock-access'});
    if(url.endsWith('/ozon-logistics/info'))return Response.json({ozon_logistics_enabled:false});
    if(url.endsWith('/delivery/map'))return Response.json({clusters:[{map_point_ids:['11']}]});
    if(url.endsWith('/delivery/point/info'))return Response.json({points:[{enabled:true,delivery_method:{map_point_id:11,address:'test',address_details:{city:'test'},coordinates:{lat:55.77,long:37.6}}}]});
    throw Error('unexpected endpoint');
  });
  process.env.OZON_REDIRECT_URI='https://functions.yandexcloud.net/abcdefghijklmnopqrst';
  assert.equal((await run({})).status,'setup_ok');
  Object.assign(process.env,{OZON_CLIENT_ID:'test',OZON_CLIENT_SECRET:'mock-secret',OZON_START_KEY:'x'.repeat(40)});
  assert.equal((await handler({action:'start'})).statusCode,403);
  const {url}=await run({action:'start',startKey:process.env.OZON_START_KEY});
  const state=new URL(url).searchParams.get('state');
  const cb=s=>({httpMethod:'GET',queryStringParameters:{state:s,code:'mock-code'}});
  assert.equal((await handler(cb(state+'x'))).statusCode,403);
  assert.equal(fetch.mock.callCount(),0);
  const result=await run(cb(state));
  assert.equal(result.ozon.status,'ok');
  assert.equal(fetch.mock.callCount(),4);
  assert.equal(result.logistics.enabled,false);
  fetch.mock.mockImplementation(async url=>{
    if(url.endsWith('/token'))return Response.json({access_token:'mock-access'});
    if(url.endsWith('/delivery/map'))return Response.json({code:7,message:'method is not allowed mock-access'},{status:403});
    return new Response('<html>mock-secret</html>',{status:403});
  });
  const failed=await run(cb(state));
  assert.equal(failed.ozon.reason,'method_or_permission');
  assert.equal(failed.ozon.apiCode,7);
  assert.equal(failed.logistics.reason,'html_response');
  assert.doesNotMatch(JSON.stringify(failed),/mock-/);
  assert.doesNotMatch(url+JSON.stringify(result),/mock-|xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx/);
  t.mock.method(Date,'now',()=>Number(state.split('.')[0])+600001);
  assert.equal((await handler(cb(state))).statusCode,403);
});
