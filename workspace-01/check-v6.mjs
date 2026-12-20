import c from '@sparticuz/chromium';
import {chromium} from 'playwright';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const b=await chromium.launch({args:c.args.filter(s=>s!=='--disable-web-security'),executablePath:await c.executablePath()});
try{
 const p=await b.newPage({ignoreHTTPSErrors:true,viewport:{width:1440,height:1050}});
 p.setDefaultTimeout(16000);
 const read=url=>execFileSync('curl',['-LsS','--max-time','18',url],{maxBuffer:3e6,encoding:'utf8'});
 const html=read('https://krasnayapanda.shop/members/basket/tcart');
 const catalog=JSON.parse(read('https://store.tildacdn.com/api/getproductslist/?storepartuid=526060387462&size=100'));
 await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'')}):r.request().url().includes('getproductslist')?r.fulfill({contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(catalog)}):r.abort());
  const live=process.argv.includes('--live');
  await p.goto('https://krasnayapanda.shop/members/basket/tcart'+(live?'':'?kp_preview=6'));
 await p.evaluate(()=>{
   const products=[['698142712713','d0377950ca095bc9560048954a537d19.jpg',140],['255442881913','0cbc4e03c6308ec679cff7c3d925ff31.jpg',128]].map(([uid,img,size])=>({uid,price:11500,amount:11500,quantity:1,amount_withdiscount:10350,discountid:15,img:'https://static.tildacdn.com/'+img,options:[{option:'Размер',variant:size}]}));
   window.tcart={products,prodamount:23000,dyndiscount:true,prodamount_withdyndiscount:20700,prodamount_discountsum:1000,prodamount_withdiscount:19700,promocode:{promocode:'PANDA1000'}};
  window.tcart__getLoyaltyDiscount=()=>({id:15,rules:{value:10}});
  window.tcart__auth__getMauserFromLS=()=>({token:true,name:'Анна',phone:'+7 900 000 00 00',email:'test@example.com'});
  window.t_input_promocode_init=()=>{};
  const custom=document.querySelector('.kp-co-promo .tn-atom__form');
  if(custom)custom.innerHTML='<input class="t-input" placeholder="Промокод"><button type="submit" class="t-submit">✓</button>';
  const native=document.querySelector('.t706 form');
  if(native&&!native.querySelector('.t-inputpromocode'))native.insertAdjacentHTML('beforeend','<div class="t-inputpromocode__wrapper"><input class="t-inputpromocode"><button type="button" class="t-inputpromocode__btn">✓</button></div>');
  native?.querySelector('.t-inputpromocode__btn')?.addEventListener('click',()=>window.kpPromoSent=native.querySelector('.t-inputpromocode').value,true);
   document.querySelector('.kp-co-addresses .tn-atom').innerHTML='<form><select><option>Последний адрес Tilda</option></select><button type="submit" class="t-submit">edit</button></form>';
 });
  await p.addScriptTag({content:readFileSync(live?'T123-KP-live-v8.txt':'T123-KP-preview-6.txt','utf8').replace(/<script>|<\/script>/g,'')});
 await p.waitForTimeout(1800);
 const toggle=p.locator('.kp-co-discount-toggle');
 const details=p.locator('.kp-co-discount-details');
 assert.equal(await p.locator('.kp-co-name').innerText(),'Анна');
 assert.equal((await p.locator('.kp-co-subtotal').innerText()).replace(/[\s\u00a0]/g,''),'56800');
 assert.equal((await p.locator('.kp-co-discount').innerText()).replace(/[\s\u00a0]/g,''),'37100');
 assert.equal(await p.locator('.kp-co-product').count(),2);
 assert.match(await p.locator('.kp-co-product-qty').first().innerText(),/140/);
 assert.equal(await details.isVisible(),false);
 const before=await p.locator('.kp-co-consent').evaluate(e=>e.getBoundingClientRect().top);
 console.log('toggle before',await toggle.getAttribute('aria-disabled'),await toggle.getAttribute('aria-expanded'),await details.getAttribute('data-kp-hidden'),await toggle.innerText());
 await toggle.evaluate(el=>el.click());await p.waitForTimeout(300);
 const after=await p.locator('.kp-co-consent').evaluate(e=>e.getBoundingClientRect().top);
 console.log('toggle after',await toggle.getAttribute('aria-disabled'),await toggle.getAttribute('aria-expanded'),await details.getAttribute('data-kp-hidden'),before,after);
  const promoBridge=await p.locator('.t706 form .t-inputpromocode').count();
  if(promoBridge){
    await p.evaluate(()=>{window.tcart.promocode=null;window.kpPromoSent=null;});
    await p.locator('.t706 form .t-inputpromocode__btn').evaluate(el=>el.addEventListener('click',()=>window.kpPromoSent=document.querySelector('.t706 form .t-inputpromocode').value,true));
    const input=p.locator('.kp-co-promo input.t-input');await input.fill('PANDATEST');
    await p.locator('.kp-co-promo .t-submit').evaluate(el=>el.click());
    assert.equal(await p.locator('.t706 form .t-inputpromocode').inputValue(),'PANDATEST');
    assert.equal(await p.evaluate(()=>window.kpPromoSent),'PANDATEST');
 }
 console.log({subtotal:await p.locator('.kp-co-subtotal').innerText(),benefit:await p.locator('.kp-co-discount').innerText(),countLabel:await p.locator('.kp-co-count-label').innerText(),gallery:await p.locator('.kp-co-product').count(),collapseBefore:before,expandAfter:after,promoBridge:promoBridge>0});
 await p.screenshot({path:'kp-v6-preview.png',animations:'disabled'});
}finally{await b.close()}
