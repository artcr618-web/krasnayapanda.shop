import c from '@sparticuz/chromium';
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const b=await chromium.launch({args:c.args.filter(s=>s!=='--disable-web-security'),executablePath:await c.executablePath()});
try{
  const p=await b.newPage({ignoreHTTPSErrors:true,viewport:{width:1440,height:1050}});
  p.setDefaultTimeout(20000);
  p.on('pageerror',e=>console.log('pageerror',e.message.slice(0,100)));
  await p.route('https://static.tildacdn.com/**',r=>r.continue({url:r.request().url().replace('static.tildacdn.com','static.tildacdn.net')}));
  const endpoint='https://functions.yandexcloud.net/d4e35j254oural86rtq2';
  await p.route('https://static.tildacdn.com/**',r=>r.continue({url:r.request().url().replace('static.tildacdn.com','static.tildacdn.net')}));
  await p.route('**/members/basket/tcart*',async r=>{
    const response=await r.fetch();
    const html=(await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,tag=>/kpV5|kp_preview/.test(tag)?'':tag);
    await r.fulfill({response,body:html});
  });
  await p.route(endpoint+'**',async r=>{
    const provider=new URL(r.request().url()).searchParams.get('provider');
    const points=[{id:'1429382',city:'Москва',address:'Россия, Москва, Тверская улица, 9 строение 5',lat:55.759527,lon:37.609934,fitting:true,storage:14,schedule:'17–19.12 09:00–21:00'}];
    await r.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'https://krasnayapanda.shop'},json:{status:'ok',provider,count:points.length,points}});
  });
  await p.goto('https://krasnayapanda.shop/members/basket/tcart?kp_preview=7',{waitUntil:'domcontentloaded'});
  await p.waitForSelector('.kp-co-addresses select',{timeout:30000});
  await p.addScriptTag({content:readFileSync('T123-KP-preview-7.txt','utf8').replace(/<script>|<\/script>/g,'')});
  await p.waitForFunction(()=>document.querySelector('.kp-co-map')?.dataset.kpV7==='1');
  await p.locator('.kp-co-addresses .t-submit').click();
  await p.waitForFunction(()=>document.querySelector('.t-popup_show')&&document.querySelector('.kp-co-map .t-map')?.tildaMap?.map,{timeout:25000});
  await p.evaluate(()=>document.querySelector('.kp-co-map .t-map').tildaMap.map.setCenter([55.76,37.61],15));
   await p.locator('.kp-co-tab-ozon').evaluate(e=>e.click());
   await p.waitForFunction(()=>document.querySelector('.kp-co-map .t-map').tildaMap.map.geoObjects.get(1)?.getLength()===1);
   const styleSnapshot=()=>p.evaluate(()=>{
     const props=['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','color','textAlign'];
     return Object.fromEntries(['.kp-co-picked-name .tn-atom','.kp-co-picked-address .tn-atom','.kp-co-picked-schedule .tn-atom','.kp-co-picked-fitting .tn-atom','.kp-co-picked-storage .tn-atom'].map(sel=>{
       const e=document.querySelector(sel);if(!e)return [sel,null];const c=getComputedStyle(e);
       return [sel,Object.fromEntries(props.map(k=>[k,c[k]]))];
     }));
   });
   const before=await styleSnapshot();
  const [x,y]=await p.evaluate(()=>{
    const m=document.querySelector('.kp-co-map .t-map').tildaMap.map;
    const point=m.geoObjects.get(1).get(0).geometry.getCoordinates();
    return m.converter.globalToPage(m.options.get('projection').toGlobalPixels(point,m.getZoom()));
  });
  await p.mouse.click(x,y);await p.waitForTimeout(250);
  console.log('Map detail:',await p.locator('#rec6450342401 .kp-co-picked-schedule').innerText(),await p.locator('#rec6450342401 .kp-co-picked-fitting').innerText(),await p.locator('#rec6450342401 .kp-co-picked-storage').innerText());
  await p.mouse.move(40,40);await p.waitForTimeout(500);await p.screenshot({path:'kp-v7-map.png',animations:'disabled'});
  await p.locator('#rec6450342401 .kp-co-confirm').click();await p.waitForTimeout(350);
   const after=await styleSnapshot();
  console.log('Checkout detail:',await p.locator('#rec6862404501 .kp-co-picked-schedule').innerText(),await p.locator('#rec6862404501 .kp-co-picked-fitting').innerText(),await p.locator('#rec6862404501 .kp-co-picked-storage').innerText());
  console.log('Saved PVZ:',await p.locator('.kp-co-addresses select').inputValue(),await p.locator('.kp-co-addresses select option:checked').textContent());
  assert.match(await p.locator('#rec6862404501 .kp-co-picked-schedule').innerText(),/09:00/);
  assert.match(await p.locator('#rec6862404501 .kp-co-picked-fitting').innerText(),/Есть/);
  assert.match(await p.locator('#rec6862404501 .kp-co-picked-storage').innerText(),/14 дней/);
  assert.match(await p.locator('.kp-co-addresses select').inputValue(),/Тверская/);
  assert.match(await p.locator('.kp-co-addresses select option:checked').textContent(),/^Москва, Тверская/);
  await p.screenshot({path:'kp-v7-main.png',animations:'disabled'});
   assert.deepEqual(after,before);
}finally{await b.close()}
