import c from '@sparticuz/chromium';
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
const b=await chromium.launch({args:c.args,executablePath:await c.executablePath()});
try{
const p=await b.newPage({viewport:{width:1440,height:850},ignoreHTTPSErrors:true});
p.setDefaultTimeout(15000);
p.on('console',m=>{if(m.text().includes('KP checkout'))console.log(m.text())});
await p.goto('https://krasnayapanda.shop/members/basket/?kp_popup=1',{waitUntil:'domcontentloaded'});
await p.waitForFunction(()=>window.tcart?.products);
await p.addScriptTag({content:readFileSync('T123-popup.html','utf8').split('<script>')[1].split('</script>')[0]});
await p.evaluate(()=>{
 const products=['stor3634-3363-4162-a464-383238623565/7ea131de01e8b088077a0cd0df2a7a5b.webp','stor3633-3462-4530-b663-643563626565/0cbc4e03c6308ec679cff7c3d925ff31.jpg'].map((url,i)=>({name:i?'Детское платье':'Вечернее платье',quantity:1,price:11500,options:[{option:'Размер',variant:i?128:44}],img:'https://static.tildacdn.com/'+url}));
 Object.assign(tcart,{products,prodamount:23000,prodamount_discountsum:2300,prodamount_withdiscount:20700});
 const button=document.querySelector('.uc-kp-bk-checkout');button.removeAttribute('aria-disabled');button.click();
});
await p.waitForFunction(()=>document.querySelector('#kp-checkout-dialog span').textContent!=='Загружаем оформление…',null,{timeout:21000});
console.log(await p.locator('#kp-checkout-dialog span').textContent());
await p.waitForTimeout(2500);
await p.screenshot({path:'popup-result.png'});
const f=p.frameLocator('#kp-checkout-dialog iframe');
await f.locator('#rec6862404501 a[href="#zeropopup"]').click({timeout:3000});
await p.waitForTimeout(900);
console.log('popup',await f.locator('.t-popup_show').count());
await p.keyboard.press('Escape');await p.waitForTimeout(500);
console.log('after Esc',await f.locator('.t-popup_show').count(),await p.locator('dialog[open]').count());
await p.keyboard.press('Escape');console.log('closed',await p.locator('dialog[open]').count());
}finally{await b.close()}
