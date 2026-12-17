import c from '@sparticuz/chromium';
import {chromium} from 'playwright';
const b=await chromium.launch({args:c.args.filter(s=>s!=='--disable-web-security'),executablePath:await c.executablePath()});
try {
 const p=await b.newPage({ignoreHTTPSErrors:true,viewport:{width:1440,height:1050}});
 p.setDefaultTimeout(13000);
 const origin='https://krasnayapanda.shop';
 const errors=new Set();
 p.on('pageerror',e=>errors.add(e.message.slice(0,70)));
 p.on('requestfailed',r=>errors.add(new URL(r.url()).hostname+' '+r.failure().errorText));
 p.on('response',r=>{if(/getproductslist|functions.yandexcloud/.test(r.url()))console.log(new URL(r.url()).hostname,r.status());});
 if(process.argv.includes('--mirror'))await p.route('https://static.tildacdn.com/**',r=>r.continue({url:r.request().url().replace('static.tildacdn.com','static.tildacdn.net')}));
 try{
 await p.goto(origin+'/',{waitUntil:'commit'});
 await p.waitForFunction(()=>window.tcart?.products&&document.querySelector('.js-product a[href="#order"]'),null,{timeout:20000});
 await p.waitForTimeout(3000);
 for(const i of [0,1]){
   await p.locator('.js-product a[href="#order"]').nth(i).evaluate(x=>x.click());
   await p.waitForTimeout(1000);
   console.log('added',await p.evaluate(()=>tcart.products.map(p=>[p.name,p.uid,p.quantity,p.price])));
   await p.keyboard.press('Escape');await p.waitForTimeout(450);
 }
 }catch(e){console.log('catalog',e.message.slice(0,110),[...errors]);}
 await p.goto(origin+'/members/basket/tcart?kp_preview=4',{waitUntil:'commit'});
 await p.waitForFunction(()=>document.querySelector('.kp-co-discount-toggle')?.dataset.kpBound,null,{timeout:30000}).catch(()=>{});
 await p.waitForSelector('.kp-co-discount-toggle:visible',{timeout:13000}).catch(()=>{});
 await p.waitForTimeout(800);
 console.log('state',await p.evaluate(()=>[document.readyState,typeof window.tcart,window.tcart?.products?.length,document.querySelector('.kp-co-map')?.dataset.kpV4,document.querySelector('.kp-co-discount-toggle')?.dataset.kpBound,document.querySelectorAll('.kp-co-addresses select').length]),[...errors]);
 const toggle=p.locator('.kp-co-discount-toggle');
 const height=()=>p.locator('.kp-co-consent').evaluate(el=>el.getBoundingClientRect().top);
 if(await toggle.isVisible()){
   const y=await height();await toggle.click({timeout:2500});await p.waitForTimeout(500);
   console.log('expand',y,await height(),await toggle.getAttribute('aria-expanded'));
 }
 console.log((await p.locator('#rec6862404501').innerText({timeout:2500})).slice(-430));
 await p.screenshot({path:'published-test.png',animations:'disabled'});
 if(await p.locator('.kp-co-map').getAttribute('data-kp-v4')){
 await p.locator('.kp-co-addresses .t-submit').click();await p.waitForTimeout(1400);
 console.log('popup',await p.locator('.t-popup_show').count());
 await p.waitForFunction(()=>document.querySelector('.kp-co-map .t-map')?.tildaMap?.map);
 await p.locator('.kp-co-address-search input.t-input').fill('Казань, улица Баумана, 10');
 await p.locator('.kp-co-address-search .t-submit').click();await p.waitForTimeout(15000);
 console.log('map',await p.evaluate(()=>{const m=document.querySelector('.kp-co-map .t-map').tildaMap.map;return [m.getCenter(),m.geoObjects.get(1)?.getLength(),document.querySelector('.kp-co-picked-address .tn-atom').title]}),[...errors]);
 await p.screenshot({path:'published-map.png',animations:'disabled'});
 }
}finally{await b.close()}
