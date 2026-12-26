import {chromium} from 'playwright';
import c from '@sparticuz/chromium';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const b=await chromium.launch({args:c.args.filter(s=>s!=='--disable-web-security'),executablePath:await c.executablePath()});
try{
 const p=await b.newPage({ignoreHTTPSErrors:true,viewport:{width:1440,height:1050}});
 p.setDefaultTimeout(15000);
 p.on('pageerror',err=>console.log(err.message.slice(0,90)));
 p.on('console',e=>{if(e.text().startsWith('KP:'))console.log(e.text().split('?')[0].slice(0,100))});
 const url='https://krasnayapanda.shop/members/basket/tcart?kp_preview=4';
 const offline=process.argv.includes('--offline');
 if(offline){
   const read=u=>execFileSync('curl',['-LsS','--max-time','20',u],{maxBuffer:3e6,encoding:'utf8'});
   const html=read(url.split('?')[0]).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
   const prices=read('https://store.tildacdn.com/api/getproductslist/?storepartuid=526060387462&size=100');
   await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.request().url().includes('getproductslist')?r.fulfill({contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:prices}):r.abort());
 }
 await p.goto(url);
 if(offline)await p.evaluate(()=>{document.querySelector('.kp-co-addresses .tn-atom').innerHTML='<form><select></select><button class="t-submit">edit</button></form>';document.addEventListener('click',e=>{if(e.target.closest('a')?.hash==='#zeropopup_map'){e.preventDefault();document.querySelector('[data-tooltip-hook="#zeropopup_map"]').classList.add('t-popup_show');}});});
 else await p.waitForSelector('.kp-co-addresses select',{timeout:35000});
 await p.evaluate(()=>{
  const products=[['698142712713','stor3431-3838-4238-b333-366464366164/d0377950ca095bc9560048954a537d19.jpg'],['255442881913','stor3633-3462-4530-b663-643563626565/0cbc4e03c6308ec679cff7c3d925ff31.jpg']].map(([uid,url])=>({uid,price:11500,amount:11500,quantity:1,amount_withdiscount:10350,discountid:15,img:'https://static.tildacdn.com/'+url}));
  window.tcart__getLoyaltyDiscount=()=>({id:15,rules:{value:10}});
  window.tcart__auth__getMauserFromLS=()=>({token:true,name:'Анна',phone:'+7 000 000 00 00',email:'test@example.com'});
  Object.assign(window.tcart||={}, {products,prodamount:23000,dyndiscount:true,prodamount_withdyndiscount:20700,prodamount_discountsum:1000,prodamount_withdiscount:19700,promocode:{promocode:'PANDA1000'}});
 });
 for(const file of ['T123-checkout-v1.txt','T123-delivery-v4.txt'])await p.addScriptTag({content:readFileSync(file,'utf8').split('<script>')[1].split('</script>')[0]});
 await p.waitForTimeout(3000);
 const height=()=>p.locator('.kp-co-consent').evaluate(e=>e.getBoundingClientRect().top);
 const y=await height();await p.locator('.kp-co-discount-arrow').evaluate(el=>el.click());await p.waitForTimeout(600);
 console.log('height',y,await height(),await p.locator('#rec6862404501').innerText());
 if(!offline)await p.screenshot({path:'kp-preview.png',animations:'disabled'});
 await p.locator('.kp-co-addresses .t-submit').evaluate(el=>el.click());
 await p.waitForTimeout(800);console.log('popup',await p.locator('.t-popup_show').count());
 assert.equal(await p.locator('.kp-co-discount-details').getAttribute('data-kp-hidden'),null);
 assert.equal(await p.locator('.kp-co-discount').innerText().then(s=>s.replace(/\s/g,'')),'37100');
 assert.equal(await p.locator('.t-popup_show').count(),1);
 assert.equal(await p.locator('.kp-co-product').count(),2);
 for(const [n,word] of [[1,'товар'],[11,'товаров'],[22,'товара']]){
   await p.evaluate(n=>{const p=tcart.products[0];Object.assign(tcart,{products:[{...p,quantity:n,amount:n*11500,amount_withdiscount:null}],prodamount:n*11500,prodamount_discountsum:0,dyndiscount:false});document.dispatchEvent(new Event('fullscreenCartOpened'))},n);
   assert.equal((await p.locator('.kp-co-count-label').textContent()).trim(),word+' на сумму');
 }
}finally{await b.close()}
