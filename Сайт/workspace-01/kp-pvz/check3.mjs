import c from '@sparticuz/chromium';
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
const b=await chromium.launch({args:c.args.filter(s=>s!=='--disable-web-security'),executablePath:await c.executablePath()});
try{
 const p=await b.newPage({ignoreHTTPSErrors:true,viewport:{width:1440,height:960}});
 p.setDefaultTimeout(22000);
 p.on('response',async r=>{if(r.url().includes('functions.yandexcloud.net'))console.log(r.request().headers().origin,r.headers()['access-control-allow-origin'],await r.text().then(t=>t.slice(0,100)).catch(()=>'-'))});
 p.on('response',r=>{if(r.url().includes('functions.yandexcloud.net')||r.url().includes('geocode'))console.log(new URL(r.url()).host,r.status())});
 await p.goto('https://krasnayapanda.shop/members/basket/tcart');
 await p.addScriptTag({content:readFileSync('T123-pvz-v3.txt','utf8').split('<script>')[1].split('</script>')[0]});
 await p.locator('a[href="#zeropopup"]').first().click();
 await p.waitForFunction(()=>document.querySelector('.kp-co-map .t-map')?.tildaMap?.map);
 const status=()=>p.evaluate(()=>{const m=document.querySelector('.kp-co-map .t-map').tildaMap.map;return [m.getCenter(),m.geoObjects.get(1)?.getLength(),document.querySelector('.kp-co-picked-address .tn-atom').textContent]});
 await p.waitForTimeout(4900);console.log(await status());
 const input=p.locator('.kp-co-address-search input.t-input');
 await input.fill('Казань, улица Баумана, 10');await p.locator('.kp-co-address-search .t-submit').click();
 await p.waitForTimeout(3700);console.log(await status());
 await input.fill('Москва, Тверская, 15');await input.press('Enter');await p.waitForFunction(()=>{const m=document.querySelector('.kp-co-map .t-map').tildaMap.map;return m.getCenter()[1]<38&&m.geoObjects.get(1)?.getLength()>0});console.log(await status());
 if((await status())[1]){
 const [x,y]=await p.evaluate(()=>{const m=document.querySelector('.kp-co-map .t-map').tildaMap.map;const point=m.geoObjects.get(1).get(0).geometry.getCoordinates();return m.converter.globalToPage(m.options.get('projection').toGlobalPixels(point,m.getZoom()))});
 await p.mouse.click(x,y);await p.waitForTimeout(450);console.log(await status());
 await p.mouse.move(50,50);await p.waitForTimeout(500);
 await p.screenshot({path:'pvz-v3.png',animations:'disabled'});
 await p.locator('#rec6450342401 .kp-co-confirm').click();await p.waitForTimeout(600);console.log(await p.locator('[data-elem-id="1797272660365000014"] select').inputValue());
 }
}finally{await b.close()}
