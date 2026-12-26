import c from '@sparticuz/chromium';
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
const b=await chromium.launch({args:c.args,executablePath:await c.executablePath()});
try{
const p=await b.newPage({viewport:{width:1440,height:880},ignoreHTTPSErrors:true});
p.setDefaultTimeout(18000);
p.on('pageerror',err=>console.log(err.message.slice(0,100)));
await p.goto('https://krasnayapanda.shop/members/basket/?kp_native=1',{waitUntil:'domcontentloaded'});
await p.waitForFunction(()=>window.tcart?.products && window.tcart__openCartFullscreen);
if(process.argv[2])await p.addScriptTag({content:readFileSync('T123-native.html','utf8').split('<script>')[1].split('</script>')[0]});
await p.evaluate(()=>{
 const products=['stor3634-3363-4162-a464-383238623565/7ea131de01e8b088077a0cd0df2a7a5b.webp','stor3633-3462-4530-b663-643563626565/0cbc4e03c6308ec679cff7c3d925ff31.jpg'].map((url,i)=>({name:i?'Детское платье':'Вечернее платье',quantity:1,price:11500,amount:11500,options:[{option:'Размер',variant:i?128:44}],img:'https://static.tildacdn.com/'+url}));
 Object.assign(tcart,{products,total:2,amount:23000,prodamount:23000});tcart__saveLocalObj();
});
await p.waitForTimeout(800);
await p.locator('.uc-kp-bk-checkout:visible').first().evaluate(el=>el.click());
await p.waitForTimeout(2500);
console.log(p.url(),await p.locator('.t706__cartpage-products').innerText());
await p.locator('.t972__btn').first().click({timeout:800}).catch(()=>{});
await p.waitForTimeout(500);
await p.screenshot({path:process.argv[2]?'native-result.png':'native-before.png'});
await p.locator('.t706__cartpage-products .t706__product-plus').first().click({timeout:3000});await p.waitForTimeout(600);
console.log('updated',await p.locator('.t706__cartpage-totals').innerText());
await p.keyboard.press('Escape');await p.waitForTimeout(500);
console.log('after Esc',await p.locator('.t706__cartpage_showed').count(),await p.evaluate(()=>tcart.total));
await p.locator('.uc-kp-bk-checkout:visible').first().evaluate(el=>el.click());await p.waitForTimeout(600);
console.log('reopened',await p.locator('.t706__cartpage-totals').innerText());
console.log(await p.evaluate(()=>[document.elementFromPoint(40,350).outerHTML.slice(0,140),getComputedStyle(document.querySelector('.t706__cartpage')).zIndex,document.querySelector('.t706__cartpage').previousElementSibling.outerHTML.slice(0,170)]));
await p.mouse.click(40,350);await p.waitForTimeout(550);
console.log('after backdrop',await p.locator('.t706__cartpage_showed').count());
}finally{await b.close()}
