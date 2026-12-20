import c from '@sparticuz/chromium';
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import server from './index.js';
const b=await chromium.launch({args:c.args,executablePath:await c.executablePath()});
try{
 const p=await b.newPage({ignoreHTTPSErrors:true,viewport:{width:1440,height:960}});
 p.setDefaultTimeout(25000);
 const origin='https://krasnayapanda.shop';
  const script=readFileSync('T123-pvz-v2.txt','utf8').split('<script>')[1].split('</script>')[0];
  const url=script.match(/https:\/\/functions\.yandexcloud\.net\/[a-z0-9]+/)[0];
 let requests=0;
 process.env.YANDEX_DELIVERY_TOKEN='mock';
  global.fetch=async()=>Response.json({points:[
    [55.775393,37.585709,'Москва 1-я Тверская-Ямская улица 25 стр2'],
    [55.778735,37.614069,'Москва 3-й Самотёчный переулок 11 стр1'],
    [55.772193,37.592904,'Москва 1-я Тверская-Ямская улица 10'],
    [55.755718,37.59895,'Москва Никитский бульвар 15/16'],
    [55.759124755859375,37.58091735839844,'Москва Кудринская площадь 1'],
    [55.767995,37.586177,'Москва улица Красина 17'],
    [55.77205657958984,37.581764221191406,'Москва Грузинский переулок 6'],
    [55.771064,37.588637,'Москва улица Юлиуса Фучика 11-13'],
    [55.7768,37.599995,'Москва Долгоруковская улица 29'],
    [55.764633,37.582592,'Москва Зоологическая улица 12 к1']
  ].map(([latitude,longitude,full_address],i)=>({type:'pickup_point',position:{latitude,longitude},id:i===2?'0195dbd41e3674958f956ed6f0d5ff92':String(i+1),address:{locality:'Москва',full_address}}))});
 await p.route(url+'**',async route=>{
   requests++;
   const result=await server.handler({httpMethod:'GET',headers:{origin},queryStringParameters:Object.fromEntries(new URL(route.request().url()).searchParams)});
   console.log(requests,result.statusCode,JSON.parse(result.body).count);
   await route.fulfill({status:result.statusCode,headers:result.headers,body:result.body});
 });
 await p.goto(origin+'/members/basket/tcart?kp_map=2');
  await p.addScriptTag({content:script});
 await p.evaluate(()=>window.addEventListener('kp:pickup-selected',e=>window.testPoint=e.detail));
 const open=()=>p.locator('a[href="#zeropopup"]').first().click();
 const marker=async()=>{
    await p.waitForFunction(()=>document.querySelector('.kp-co-map button[aria-live]')?.textContent.includes('ПВЗ на карте: 10'));
   return p.evaluate(()=>{
     const el=document.querySelector('.kp-co-map .t-map');const m=el.tildaMap.map;
     const [x,y]=m.converter.globalToPage(m.options.get('projection').toGlobalPixels([55.772193,37.592904],m.getZoom()));
     return {x,y,layers:m.geoObjects.getLength()};
   });
 };
 await open();const pt=await marker();console.log(pt);
 await p.mouse.click(pt.x,pt.y);await p.waitForTimeout(600);
 console.log(await p.locator('.kp-co-picked-address .tn-atom').textContent());
 await p.mouse.move(40,40);await p.waitForTimeout(2000);
 console.log(await p.evaluate(()=>{let el=document.querySelector('.kp-co-map');const a=[];while(el){const st=getComputedStyle(el);a.push([el.className.slice(0,40),st.opacity,st.visibility,el.getBoundingClientRect().y]);el=el.parentElement}return a}));
 await p.screenshot({path:'map-v2.png',animations:'disabled'});
 await p.locator('#rec6450342401 .kp-co-confirm').click({timeout:3000});
  await p.waitForTimeout(800);assert.equal(await p.evaluate(()=>window.testPoint?.id),'0195dbd41e3674958f956ed6f0d5ff92');
  assert.equal(await p.locator('[data-elem-id="1797272660365000014"] .tn-atom').textContent(),'Москва 1-я Тверская-Ямская улица 10');
 await open();await p.waitForTimeout(1800);
 console.log(await p.locator('.kp-co-picked-address .tn-atom').textContent());
 assert.equal(await p.evaluate(()=>document.querySelector('.kp-co-map .t-map').tildaMap.map.geoObjects.getLength()),pt.layers);
 await p.evaluate(()=>document.querySelector('.kp-co-map .t-map').tildaMap.map.setCenter([55.65,37.4],15));
 await p.waitForFunction(()=>document.querySelector('.kp-co-map button[aria-live]')?.textContent.includes('Здесь нет ПВЗ'));
 console.log('confirmed, reopened, moved');
}finally{await b.close()}
