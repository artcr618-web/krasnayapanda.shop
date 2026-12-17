// Test-only Zero Block integration. No payment or order requests.
(() => {
  if (new URLSearchParams(location.search).get('kp_test') !== '1') return;
  const path = location.pathname.replace(/\/$/, '');
  const basket = '/members/basket';
  const route = basket + '/tcart';
  const active = cart => (cart?.products || []).filter(p => p.deleted !== 'yes' && Number(p.quantity) > 0);
  if (path === basket) {
    function redirect(event) {
      if (event.type === 'keydown' && !['Enter',' '].includes(event.key)) return;
      const button = event.target.closest?.('.uc-kp-bk-checkout');
      if (!button || button.getAttribute('aria-disabled') === 'true' || !active(window.tcart).length) return;
      event.preventDefault(); event.stopImmediatePropagation();
      window.tcart__saveLocalObj?.();
      location.assign(route + '?kp_test=1');
    }
    for (const type of ['click','keydown']) window.addEventListener(type, redirect, true);
    return;
  }
  if (path !== route) return;
  function setup() {
    const panel = document.querySelector('#rec6450342401');
    if (!panel || document.querySelector('#kp-test')) return;
    const notice = document.createElement('div');
    notice.id = 'kp-test';
    notice.innerHTML = `<style>
      #kp-test{background:#242424;color:white;padding:16px;text-align:center;font:15px/1.5 Arial}
      #kp-test a{color:white!important;text-decoration:underline}
      #rec6450342401 .kp-co-address-search,#rec6431262101 [data-elem-id="1796153533859000083"],#rec6431262101 .uc-kp-bk-title,#rec6431262101 .uc-kp-bk-price{display:none!important}
      .kp-co-tab-ozon,.kp-co-tab-yandex{cursor:pointer;opacity:.55}
      #rec6450342401 [aria-pressed=true]{opacity:1;outline:2px solid #333;border-radius:12px}
      #kp-history{width:100%;height:100%;min-height:42px;border:1px solid #ddd;border-radius:10px;padding:0 12px;background:white;color:#222;font:16px Arial}
      #kp-test input{padding:8px;border-radius:6px;border:0;font:16px Arial;margin:6px}
      #kp-test output{display:block}#kp-ya{height:100%}
      .kp-co-map .kp-results{box-sizing:border-box;overflow:auto;height:100%;max-height:290px;padding:10px;background:white;font:16px Arial;text-align:left}
      .kp-results input,.kp-results button{display:block;width:100%;box-sizing:border-box;background:white;border:1px solid #ddd;padding:12px;border-radius:10px;margin-bottom:6px;text-align:left;font:inherit;color:#222}
      .kp-results button[aria-pressed=true]{border-color:#222;background:#eee}
      .kp-results button,.kp-co-confirm{cursor:pointer}
    </style>Проверка оформления без оплаты и отправки. <a href="/members/basket/?kp_test=1">В корзину</a><div></div><output aria-live="polite"></output>`;
    document.querySelector('#allrecords').prepend(notice);
    const status = notice.querySelector('output');
    const say = message => status.textContent = message;
    const read = () => {try {return JSON.parse(localStorage.getItem('tcart'));} catch {return null;}};
    const cart = read();
    const products = active(cart);
    const sum = Number(cart?.prodamount_discountsum > 0 ? cart.prodamount_withdiscount : cart?.dyndiscount ? cart.prodamount_withdyndiscount : cart?.prodamount);
    const count = products.reduce((n,p)=>n+Number(p.quantity),0);
    const money = n => Number(n).toLocaleString('ru-RU');
    const valid = count > 0 && Number.isFinite(sum) && sum >= 0;
    if (!valid) {
      say('Корзина недоступна. Вернитесь в корзину на этом же домене.');
      for (const r of document.querySelectorAll('.t-rec')) r.style.setProperty('display','none','important');
      return;
    }
    notice.querySelector('div').textContent = products.map(p=>`${p.name} × ${p.quantity}`).join(' · ') + ` | Итого: ${money(sum)} ₽`;
    function text(id,value) {
      const atom = document.querySelector(`[data-elem-id="${id}"] .tn-atom`);
      if (atom) atom.textContent = value;
    }
    text('1796152995363000019','Итого:'); text('1796152995363000018',money(sum));
    text('1796152995363000009',count); text('1796154208854000002',money(cart.prodamount));
    text('1796474953397000002',count); text('1796366653121000011',money(sum));
    text('1796152995363000015','Скидка'); text('1796148796679000002','Ваша скидка');
    text('1796149072488000008','Email:'); text('1796316609753000021','Проверить');
    const percent = cart.prodamount > 0 ? money(100*(cart.prodamount-sum)/cart.prodamount) : '0';
    text('1796152995363000014',percent); text('1796148851871000003',percent);
    const host = panel.querySelector('.kp-co-map .tn-atom');
    host.innerHTML = '<div id="kp-ya"></div><div class="kp-results" hidden></div>';
    const ya = host.firstElementChild, ozon = host.lastElementChild;
    const picked = panel.querySelector('.kp-co-picked-address .tn-atom');
    const form = document.querySelector('.t706 form');
    form?.addEventListener('submit',e=>{e.preventDefault();e.stopImmediatePropagation();say('В тесте отправка отключена.');},true);
    const member = window.tcart__auth__getMauserFromLS?.() || {};
    const [first,...last] = String(member.name||'').trim().split(/\s+/);
    text('1796148702606',first||'Имя');text('1796149534867000013',member.lastname||last.join(' ')||'');
    text('1796149100496000009',member.email||'Не указан');
    const phone = member.phone || form?.querySelector('[name="Phone"]')?.value;
    text('1796149021597000007',phone||'Добавьте телефон');
    const extra = document.createElement('input');
    if(!phone){extra.type='tel';extra.autocomplete='tel';extra.placeholder='Телефон получателя';extra.setAttribute('aria-label',extra.placeholder);notice.append(extra);}
    const history = document.createElement('select');
    history.id='kp-history';history.setAttribute('aria-label','Адрес пункта выдачи');
    history.add(new Option('Выберите пункт выдачи',''));
    document.querySelector('[data-elem-id="1796148325093"] .tn-atom').replaceChildren(history);
    const open = document.querySelector('#rec6416320801 a[href="#zeropopup"]');
    const names={yandex:'Яндекс ПВЗ',ozon:'Ozon ПВЗ'};
    let provider='yandex', selected, confirmed, loaded=false, city='';
    try{city=JSON.parse(sessionStorage.getItem('tCityFromGeo'))?.name||'';}catch{}
    function icon(id,key){
      const url=panel.querySelector('.kp-co-tab-'+key+' [data-original]')?.dataset.original;
      const target=document.querySelector(`[data-elem-id="${id}"] .tn-atom`);
      if(!target)return;
      target.style.visibility=url?'visible':'hidden';
      if(url){target.dataset.original=url;target.style.setProperty('background-image',`url("${url}")`,'important');}
    }
    function choose(p){
      selected=null;
      if(!p?.id||!p.city?.trim()||!p.address?.trim()) {picked.textContent='Выберите пункт с городом и полным адресом';return;}
      selected=p; picked.textContent=p.address;
    }
    function commit(p){
      confirmed=p;icon('1796187411296',p?.key);
      if(p){
        const label=names[p.key]+': '+p.address;
        if(history.options[0].value==='current') history.remove(0);
        history.add(new Option(label,'current'),0);history.value='current';
      }
      const values={PVZ_Service:names[p?.key],PVZ_City:p?.city,PVZ_Address:p?.address,PVZ_ID:p?.id};
      for(const [name,value] of Object.entries(values)){
        if(!form)break;
        let field=form.elements.namedItem(name);
        if(!field){field=document.createElement('input');field.type='hidden';field.name=name;form.append(field);}
        field.value=value||'';
      }
      say(p?`${names[p.key]} · ${p.city} · ${p.address} · ID ${p.id}`:'Выберите ПВЗ через «Выбрать другой».');
    }
    commit(null);
    const previous=[];
    async function loadHistory(){
      const rows=await window.t_cart__loadLastDeliveries?.();
      for(const row of (rows||[]).slice(0,5)){
        const key=Object.keys(names).find(k=>names[k]===row.name);
        const address=row['pickup-address']||row.onelineaddress||[row.street,row.house].filter(Boolean).join(', ');
        if(!address||!row.city)continue;
        const item={key,city:row.city,address,id:row['pickup-id']};
        previous.push(item);
        history.add(new Option(`${names[key]||'Адрес'}: ${row.city}, ${address}`,String(previous.length-1)));
      }
    }
    loadHistory().catch(()=>say('История недоступна. Выберите ПВЗ на карте.'));
    history.onchange=()=>{
      if(history.value==='current')return;
      const p=previous[parseInt(history.value,10)];
      commit(null);if(history.options[0].value==='current')history.remove(0);
      if(p){
        city=p.city;provider=p.key||'yandex';
        if(p.key==='yandex' && p.id){commit(p);return;}
        if(p.key==='ozon' && Array.isArray(window.KP_OZON_POINTS)){
          const matches=window.KP_OZON_POINTS.filter(row=>row.id && row.city===city && (p.id?String(row.id)===String(p.id):row.address===p.address));
          if(matches.length===1){commit({...matches[0],key:'ozon'});return;}
        }
        if(p.key)icon('1796187411296',provider);
      }
      open.click();
    };
    document.addEventListener('membersLogout',()=>location.reload());
    function startYa(){
      if(loaded||!window.YaDelivery||provider!=='yandex')return;
      loaded=true;
      window.YaDelivery.createWidget({containerId:'kp-ya',params:{...(city?{city}:{}),size:{height:'290px',width:'100%'},show_select_button:true,filter:{type:['pickup_point'],operator_ids:['market_l4g'],payment_methods:['already_paid']}}});
    }
    document.addEventListener('YaNddWidgetLoad',startYa);
    document.addEventListener('YaNddWidgetPointSelected',e=>{
      if(provider!=='yandex')return;
      const a=e.detail?.address;
      choose({key:provider,id:e.detail?.id,city:a?.locality,address:a?.full_address});
    });
    function show(key){
      provider=key;selected=null;picked.textContent='Пункт не выбран';
      icon('1796190495754000002',key);
      for(const k of Object.keys(names))panel.querySelector('.kp-co-tab-'+k).setAttribute('aria-pressed',String(k===key));
      ya.hidden=key!=='yandex';ozon.hidden=!ya.hidden;
      if(key==='ozon'){
        ozon.textContent='Справочник Ozon пока не подключён.';
        const points=window.KP_OZON_POINTS;
        if(!Array.isArray(points)||!points.length)return;
        ozon.innerHTML='<input type="search" aria-label="Поиск Ozon" placeholder="Город или улица"><div></div>';
        const input=ozon.firstElementChild,list=input.nextElementSibling;
        input.value=city;
        input.oninput=()=>{
          selected=null;picked.textContent='Пункт не выбран';list.replaceChildren();
          const q=input.value.toLowerCase().trim();
          for(const p of points.filter(p=>`${p.city} ${p.address}`.toLowerCase().includes(q)).slice(0,40)){
            const b=document.createElement('button');b.type='button';b.textContent=p.address;
            b.onclick=()=>choose({...p,key:'ozon'});list.append(b);
          }
          if(!list.children.length)list.textContent='Нет совпадений';
        };input.oninput();return;
      }
      if(window.YaDelivery)return startYa();
      if(document.querySelector('#kp-ya-script'))return;
      const s=document.createElement('script');s.id='kp-ya-script';s.src='https://widget-pvz.dostavka.yandex.net/widget.js?v=2';
      s.onerror=()=>{s.remove();picked.textContent='Карта недоступна. Нажмите «Яндекс» ещё раз.';};document.head.append(s);
    }
    function bind(button,action){
      button.setAttribute('role','button'); button.tabIndex=0;
      button.onclick=action;
      button.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();action();}};
    }
    open.addEventListener('click',()=>{
      const initial=provider;
      selected=null;
      setTimeout(()=>{if(provider===initial&&!selected)show(provider);},350);
    });
    for(const k of Object.keys(names))bind(panel.querySelector('.kp-co-tab-'+k),()=>show(k));
    bind(panel.querySelector('.kp-co-confirm'),()=>{
      if(!selected){picked.textContent='Сначала выберите ПВЗ';return;}
      commit(selected);
      document.querySelector('#rec6837593801 .t-popup__close-wrapper')?.click();
    });
    function check(){
      if(!confirmed){open.click();return;}
      if(!phone && !/^[78]\d{10}$/.test(extra.value.replace(/\D/g,''))){say('Укажите российский номер телефона с кодом страны.');extra.focus();return;}
      if(form?.elements.Phone&&!phone){form.elements.Phone.value=extra.value;form.elements.Phone.dispatchEvent(new Event('input',{bubbles:true}));}
      say(`${names[confirmed.key]}: ${confirmed.address}, ID ${confirmed.id}. ${form?'Поля подготовлены, отправка отключена.':'Для CRM подключите ST100.'}`);
      notice.scrollIntoView();
    }
    bind(document.querySelector('#rec6820449001 .uc-kp-bk-checkout'),check);
    const test=document.createElement('button');test.type='button';test.textContent='Проверить данные';test.onclick=check;notice.append(test);
    window.addEventListener('storage',e=>{if(!e.key||e.key==='tcart')location.reload();});
  }
  if(document.readyState==='complete')setup();else window.addEventListener('load',setup,{once:true});
})();
