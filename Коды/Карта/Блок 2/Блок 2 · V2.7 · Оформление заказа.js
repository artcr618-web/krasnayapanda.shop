<!-- Блок 2 · V2.7 · Оформление заказа --> <style>
.kp-co-promo .t-submit{background:#dbdbdb!important;opacity:1!important;transition:background-color .2s ease!important}
.kp-co-promo:not([data-kp-valid]) .t-submit{pointer-events:none!important}
.kp-co-promo[data-kp-valid] .t-submit{background:#ff1111!important;cursor:pointer}
.kp-co-promo[data-kp-valid] .t-submit:hover{background:#e60000!important}
.kp-co-promo[data-kp-applied] input.t-input{color:var(--kp-edge)!important;-webkit-text-fill-color:var(--kp-edge)!important;pointer-events:none;caret-color:transparent;opacity:1!important}
/* V2.7: без скачка после загрузки — список скидок свёрнут с момента разбора страницы (раньше прятался только на window.load в init) */
.kp-co-discount-details{display:none!important}.kp-co-discount-details.kp-co-open{display:flex!important}
</style> <script>
(() => {
  if(!/^\/members\/basket\/tcart\/?$/.test(location.pathname))return;
   document.querySelector('.kp-co-discount-details')?.classList.add('t-zero-accordion__content_collapsed'); // V2.7: сразу, не дожидаясь load
  const cents=value=>Math.round(Number(String(value).replace(/[\s\u00a0]/g,'').replace(',','.'))*100);
  const money=n=>(n/100).toLocaleString('ru-RU',{maximumFractionDigits:2});
  const plural=new Intl.PluralRules('ru');
  function write(root,cls,value){
    root.querySelectorAll('.'+cls+' .tn-atom').forEach(el=>{
      if(el.textContent!==String(value))el.textContent=value;
    });
  }
    // V2.6: раскрытие скидок — копия штатного zero-аккордеона Tilda (tilda-zero-accordion-1.0):
    // крестик rotate45 (300ms ease), контент анимируется по высоте (WAAPI, 300ms), высота артборда — каждый кадр.
    function kpDiscountAccordion(toggle,content,icon,artboard){
      const DUR=300,COLLAPSED='t-zero-accordion__content_collapsed',ANIMATING='t-zero-accordion__content_animating',ICON='t-zero-accordion__icon',ICON45='t-zero-accordion__icon_rotate45',OPEN='kp-co-open';
      let animation=null,frame=null;
      function stop(){
        if(animation){animation.cancel();animation=null;}
        if(frame)cancelAnimationFrame(frame);frame=null;
        content.classList.remove(ANIMATING);
      }
      function pump(){
        if(window.t396__updateAutoHeight)window.t396__updateAutoHeight(artboard);
        frame=animation?requestAnimationFrame(pump):null;
      }
      function setOpen(open){
        stop();
        content.classList.toggle(COLLAPSED,!open);
        content.classList.toggle(OPEN,open);
        icon.classList.toggle(ICON45,open);
      }
      function animateTo(open){
        const collapsed=content.classList.contains(COLLAPSED);
        if(animation?animation._open===open:open===!collapsed){if(!animation)setOpen(open);return;}
        if(typeof content.animate!=='function'){setOpen(open);return;}
        const from=collapsed?0:parseFloat(getComputedStyle(content).height);
        stop();
        content.classList.remove(COLLAPSED);
        if(open)content.classList.add(OPEN);
        const to=open?parseFloat(getComputedStyle(content).height):0;
        content.classList.add(ANIMATING);
        const anim=content.animate([{height:from+'px'},{height:to+'px'}],{duration:DUR,easing:'ease',fill:'forwards'});
        animation=anim;anim._open=open;pump();
        anim.finished.then(()=>{if(animation===anim){stop();content.classList.toggle(COLLAPSED,!open);content.classList.toggle(OPEN,open);if(window.t396__updateAutoHeight)window.t396__updateAutoHeight(artboard);}}).catch(()=>{});
      }
      icon.classList.add(ICON);
      toggle.classList.add('t-zero-accordion_ready','t-zero-accordion__clickable');
      toggle.style.setProperty('--t-zero-accordion-duration',DUR+'ms');
      setOpen(false);
      return {expand(open,animate=true){
        toggle.setAttribute('aria-expanded',String(open));
        icon.classList.toggle(ICON45,open);
        if(animate&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)animateTo(open);else setOpen(open);
        toggle.dispatchEvent(new CustomEvent('zero:accordion-item-toggle',{bubbles:true,detail:{open,rootId:toggle.getAttribute('data-group-id'),itemId:content.getAttribute('data-group-id')}}));
      }};
    }
  function init(){
    const toggle=document.querySelector('.kp-co-discount-toggle');
    const details=document.querySelector('.kp-co-discount-details');
    if(!details||!toggle?.querySelector('.kp-co-discount-arrow')||toggle.dataset.kpBound)return;
    toggle.dataset.kpBound='1';
    const style=document.createElement('style');
    style.textContent=`.kp-co-discount-toggle{cursor:pointer}.kp-co-discount-toggle .t-zero-accordion__icon{transition:rotate var(--t-zero-accordion-duration,300ms) ease,scale var(--t-zero-accordion-duration,300ms) ease}.kp-co-discount-toggle .t-zero-accordion__icon_rotate45{rotate:45deg}.kp-co-discount-details.t-zero-accordion__content_collapsed{display:none!important}.kp-co-discount-details.t-zero-accordion__content_animating{overflow:hidden!important}.kp-co-discount-toggle.t-zero-accordion__clickable{cursor:pointer;-webkit-user-select:none;user-select:none}[data-kp-hidden]{display:none!important}.kp-co-discount-toggle:focus-visible{outline:2px solid currentColor}@media (prefers-reduced-motion:reduce){.kp-co-discount-toggle .t-zero-accordion__icon{transition:none}}`;
    document.head.append(style);
    const hide=(el,yes)=>el?.toggleAttribute('data-kp-hidden',yes);
    details.id ||= 'kp-benefit-breakdown';toggle.setAttribute('aria-controls',details.id);
    toggle.setAttribute('role','button');toggle.tabIndex=0;
    const accordion=kpDiscountAccordion(toggle,details,toggle.querySelector('.kp-co-discount-arrow'),toggle.closest('.t396__artboard'));
    function expand(open,animate=true){
      accordion.expand(open,animate);
    }
    expand(false,false);
    const flip=()=>{if(toggle.getAttribute('aria-disabled')!=='true')expand(toggle.getAttribute('aria-expanded')!=='true');};
    toggle.addEventListener('click',flip);
    toggle.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();flip();}});
    const template=document.querySelector('.kp-co-product');
    const rail=template?.parentElement;
    const prototype=template?.cloneNode(true);
    let lastItems='',prices=new Map();
    function gallery(items){
      const signature=JSON.stringify(items.map(p=>[p.uid,p.price,p.quantity,p.img,p.name]));
      if(!rail||lastItems===signature)return;
      lastItems=signature;
      rail.querySelectorAll(':scope > .kp-co-product').forEach(el=>el.remove());
      rail.style.overflowX='auto';
      for(const p of items){
        const card=prototype.cloneNode(true);
        card.classList.remove('t-animate');card.style.flexShrink='0';
        card.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
        const photo=card.querySelector('.kp-co-product-image .tn-atom');
        if(photo&&/^https:\/\//.test(p.img))Object.assign(photo.style,{backgroundImage:`url(${JSON.stringify(p.img)})`,backgroundRepeat:'no-repeat',backgroundPosition:'center',backgroundSize:'contain'});
        const options=Array.isArray(p.options)?p.options:[];
        const size=options.find(o=>/размер|size/i.test(o.option))?.variant;
        card.title=[p.name,...options.map(o=>o.variant)].filter(Boolean).join(' · ');
        card.setAttribute('aria-label',card.title);
        write(card,'kp-co-product-price',money(cents(p.price))+' ₽');
        write(card,'kp-co-product-qty',[size?'р. '+size:'',p.quantity+' шт.'].filter(Boolean).join(' · '));
        rail.append(card);
      }
    }
    for(const [dir,sign] of [['prev',-1],['next',1]]){
      document.querySelector('.kp-co-products-'+dir)?.addEventListener('click',()=>rail?.scrollBy({left:sign*rail.clientWidth*.8,behavior:'smooth'}));
    }
    function render(){
      const cart=window.tcart;
      if(!Array.isArray(cart?.products))return;
      const products=cart.products.filter(p=>p.deleted!=='yes'&&Number(p.quantity)>0);
      const count=products.reduce((sum,p)=>sum+Number(p.quantity),0);
      const base=cents(cart.prodamount||0);
      const promo=cents(cart.prodamount_discountsum||0);
      const final=promo>0?cents(cart.prodamount_withdiscount):cart.dyndiscount?cents(cart.prodamount_withdyndiscount):base;
      if(![base,final].every(Number.isSafeInteger)||final<0||final>base)return;
      const loyalty=window.tcart__getLoyaltyDiscount?.();
      const rows={catalog:0,loyalty:0,promo,dynamic:0};
      let known=true;
      for(const p of products){
        const edition=prices.get(String(p.uid));
        const price=cents(p.price);
        const old=cents(edition?.priceold);
        if(Number.isSafeInteger(old)&&cents(edition?.price)===price&&old>price)rows.catalog+=Math.round((old-price)*p.quantity);
        if(p.amount_withdiscount==null||p.discountid==null)continue;
        const reduction=cents(p.amount)-cents(p.amount_withdiscount);
        if(reduction<=0)continue;
        if(loyalty?.id!=null&&String(p.discountid)===String(loyalty.id))rows.loyalty+=reduction;
        else if(cart.dyndiscount&&typeof window.tcart__getLoyaltyDiscount==='function')rows.dynamic+=reduction;
        else known=false;
      }
      const original=base+rows.catalog,benefit=original-final;
      const exact=known&&Object.values(rows).every(n=>Number.isSafeInteger(n)&&n>=0)&&Object.values(rows).reduce((a,b)=>a+b,0)===benefit;
      gallery(products);
      const word={one:'товар',few:'товара',many:'товаров',other:'товара'}[plural.select(count)];
      write(document,'uc-kp-bk-sum-count',count);write(document,'kp-co-count-label',word+' на сумму');
      write(document,'uc-kp-bk-sum-final',money(final));write(document,'kp-co-subtotal',money(original));
      write(document,'kp-co-discount',money(benefit));
      for(const [key,n] of Object.entries(rows)){
        hide(details.querySelector('.kp-co-row-'+key),!exact||n<=0);
        write(details,'kp-co-discount-'+key,money(exact?n:0));
      }
      write(details,'kp-co-discount-promo-code',rows.promo&&cart.promocode?.promocode?'Промокод '+cart.promocode.promocode:'Промокод');
      hide(toggle,!benefit);hide(toggle.querySelector('.kp-co-discount-arrow'),!exact);
      toggle.setAttribute('aria-disabled',String(!exact));if(!exact||!benefit)expand(false);
    }
    const checkout=toggle.closest('.t-rec');
    checkout.addEventListener('submit',e=>{e.preventDefault();},true);
    const nativeForm=document.querySelector('.t706 form');
    nativeForm?.addEventListener('submit',e=>{e.preventDefault();e.stopImmediatePropagation();},true);
    const consent=document.querySelector('.kp-co-consent input[type=checkbox]');
    const original=nativeForm?.querySelector('input[type=checkbox][name="Checkbox"]');
    if(consent&&original)consent.addEventListener('change',()=>{
      original.checked=consent.checked;
      original.dispatchEvent(new Event('change',{bubbles:true}));
    });
    const sbp=document.querySelector('.kp-co-payment-sbp');
    if(sbp){sbp.inert=true;sbp.title='СБП · Предпросмотр без оплаты';}
    const order=document.querySelector('.uc-kp-bk-checkout');
    if(order){order.inert=true;order.setAttribute('aria-disabled','true');}
    const promoBox=document.querySelector('.kp-co-promo');
    const promoField=()=>promoBox?.querySelector('input.t-input:not([type=hidden])');
    function showPromoError(message){
      const field=promoField();if(!field)return;
      field.setCustomValidity(message);if(message)field.reportValidity();
    }
    let ticket=0,timer,valid='',seen='';
    const signature=()=>JSON.stringify([promoField()?.value.trim(),window.tcart?.promocode?.promocode,window.tcart?.products?.map(p=>[p.uid,p.gen_uid,p.quantity,p.deleted,p.price])]);
    function lock(ok){const b=promoBox?.querySelector('.t-submit');if(!b)return;b.disabled=!ok;b.setAttribute('aria-disabled',String(!ok));promoBox.toggleAttribute('data-kp-valid',ok)}
    function schedule(delay=250){
      const n=++ticket;clearTimeout(timer);valid='';lock(false);seen=signature();const snapshot=seen;
      const code=promoField()?.value.trim();if(!code||window.tcart?.promocode?.promocode)return;
      timer=setTimeout(async()=>{try{
        const id=Number(document.getElementById('allrecords')?.getAttribute('data-tilda-project-id'));
        if(!id||typeof window.t_promocode__activate!=='function'||typeof window.t_cart__getPromocodeValidProducts!=='function'){if(n===ticket)timer=setTimeout(()=>schedule(0),300);return}
        const result=await window.t_promocode__activate(code,id);
        if(n!==ticket||snapshot!==signature()||result?.message!=='OK')return;
        const rules=result.rules;
        if(rules?.parts?.uids?.length||rules?.parts_except?.uids?.length)await window.t_promocode__refreshProductParts(window.tcart.products);
        const rows=window.tcart.products.filter(p=>p.deleted!=='yes'&&+p.quantity>0);
        if(n===ticket&&snapshot===signature()&&window.t_cart__getPromocodeValidProducts(rows,result).length){valid=snapshot;lock(true)}
      }catch{if(n===ticket)lock(false)}},delay);
    }
    const activeCode=()=>window.tcart?.promocode?.promocode||window.cartCalculator?.appliedPromocode?.promocode||'';
    function syncPromo(){
      const field=promoField(),btn=promoBox.querySelector('.t-submit'),code=activeCode();if(!field||!btn)return;
      if(code){
        if(promoBox.hasAttribute('data-kp-applied')&&field.disabled&&btn.disabled&&field.value==='Промокод применён')return;
        if(!promoBox.hasAttribute('data-kp-applied')){ticket++;clearTimeout(timer);valid='';field.blur();field.setCustomValidity('')}
        promoBox.style.setProperty('--kp-edge',promoBox.getAttribute('data-field-inputbordercolor-value')||'#dbdbdb');
        promoBox.setAttribute('data-kp-applied','');field.value='Промокод применён';field.disabled=true;field.tabIndex=-1;
        btn.setAttribute('aria-label','Промокод применён');lock(false);seen=signature();return;
      }
      if(promoBox.hasAttribute('data-kp-applied')){
        promoBox.removeAttribute('data-kp-applied');field.disabled=false;field.removeAttribute('tabindex');field.value='';field.setCustomValidity('');btn.setAttribute('aria-label','Применить промокод');schedule();return;
      }
      if(signature()!==seen)schedule();else lock(!!valid&&valid===signature());
    }
    function applyPromo(e){
      e.preventDefault();e.stopImmediatePropagation();
      const field=promoField();if(!field)return;
      const code=field.value.trim();
      if(activeCode())return;
      if(!valid||valid!==signature())return;
      if(window.t_promocode_load==='y')return;
      
      const native=document.querySelector('.t706 form .t-inputpromocode');
      const activate=native?.closest('.t-inputpromocode__wrapper')?.querySelector('.t-inputpromocode__btn');
      if(!activate||typeof window.t_input_promocode_init!=='function')return showPromoError('Промокоды пока недоступны.');
      showPromoError('');native.value=code;native.dispatchEvent(new Event('input',{bubbles:true}));valid='';lock(false);activate.click();
    }
    if(promoBox){
      syncPromo();setInterval(()=>{if(!document.hidden)syncPromo()},250);
      promoBox.addEventListener('input',e=>{showPromoError('');schedule(e.inputType==='insertFromPaste'?0:250)},true);
      promoBox.addEventListener('click',e=>{if(e.target.closest('.t-submit'))applyPromo(e);},true);
      promoBox.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&!e.target.closest('.t-submit'))applyPromo(e);},true);
      promoBox.addEventListener('submit',applyPromo,true);
      const error=document.querySelector('.t706 form .t-inputpromocode')?.closest('.t-input-group')?.querySelector('.t-input-error');
      if(error)new MutationObserver(()=>{if(!activeCode())showPromoError(error.textContent.trim())}).observe(error,{childList:true,characterData:true,subtree:true});
    }
    const cartPage=document.querySelector('.t706__cartpage');
    if(cartPage)new MutationObserver(render).observe(cartPage,{childList:true,subtree:true,characterData:true});
    window.addEventListener('pageshow',render);
    document.addEventListener('fullscreenCartOpened',render);
    document.addEventListener('membersLogout',()=>location.reload());
    render();
    fetch('https://store.tildacdn.com/api/getproductslist/?storepartuid=526060387462&size=100',{credentials:'omit'})
      .then(r=>r.json()).then(data=>{
        for(const p of data.products){
          for(const v of p.editions?.length?p.editions:[p])prices.set(String(v.uid),v);
        }
        render();
      }).catch(()=>console.warn('KP: исходные цены не подтверждены.'));
  }
  if(document.readyState==='complete')init();else window.addEventListener('load',init,{once:true});
})();
</script> <script>
(() => {
  const form = document.querySelector('.kp-co-promo');
  if (!form || form.hasAttribute('data-kp-top-fixed')) return;
  const wrap = form.closest('[data-group-organism-role-value="accordion-content"]');
  if (!wrap) return;
  form.setAttribute('data-kp-top-fixed', '1');
  const wrapTopAt = (res) => {
    if (res === null) return wrap.getAttribute('data-group-top-value');
    const order = ['360', '480', '640', '960'];
    let i = order.indexOf(String(res));
    if (i < 0) return wrap.getAttribute('data-group-top-value');
    for (; i < order.length; i++) {
      const v = wrap.getAttribute('data-group-top-res-' + order[i] + '-value');
      if (v !== null) return v;
    }
    return wrap.getAttribute('data-group-top-value');
  };
  const top = wrapTopAt(null);
  if (top) form.setAttribute('data-field-top-value', top);
  ['360', '480', '640', '960'].forEach((r) => {
    const v = wrapTopAt(r);
    if (v) form.setAttribute('data-field-top-res-' + r + '-value', v);
  });
  window.addEventListener('load', () => {
    setTimeout(() => {
      const f = document.querySelector('.kp-co-promo');
      if (!f || f.classList.contains('zero-form-rendered')) return;
      if (typeof window.t_zeroForms__renderForm !== 'function') return;
      f.style.top = '0px';
      const ab = f.closest('.t396__artboard');
      window.t_zeroForms__renderForm(f, null, ab ? ab.getAttribute('data-artboard-recid') : '', 'published');
    }, 1200);
  });
})();
</script>