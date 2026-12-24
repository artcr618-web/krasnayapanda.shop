<!-- Блок 1 · V48 · Карта ПВЗ -->
<style>
/* V48: высота поля сохранённых адресов всегда 40px. При рендере zero-формы Тильда временно даёт обёртке 80px — страница прыгала вниз уже после загрузки. Блок 1 парсится раньше Блока 4, поэтому пин дублируем здесь. */
.kp-co-addresses{height:40px!important;min-height:0!important;max-height:40px!important}
/* обёртка zero-формы — display:table, поэтому height на ней работает как минимум; корень всплеска — inputsbox: Тильда рендерит его стопкой (инпут+кнопка=80px) и только потом применяет inrow. Ставим flex сразу + клампы высоты. */
.kp-co-addresses .t-form__inputsbox{display:flex!important}
.kp-co-addresses .t-form__inputsbox,.kp-co-addresses .t-form,.kp-co-addresses .tn-atom{height:40px!important;max-height:40px!important}
/* блок скидки — скрыт с парсинга Блока 1 (в Блоке 2 тот же пин; открытие по клику — класс .kp-co-open там же) */
.kp-co-discount-details{display:none!important}
[data-kp-hidden]{display:none!important}
[data-kp-empty],.kp-co-picked-photo:not([data-kp-photo-ready]){opacity:0!important;pointer-events:none!important}
:is(.kp-co-pickup-details,.kp-co-pickup-details-mob):not([data-kp-point="yes"]){opacity:0!important;pointer-events:none!important}
</style>
<script>
(() => {
  const endpoint='https://functions.yandexcloud.net/d4e35j254oural86rtq2';
  if(!/^\/members\/basket\/tcart\/?$/.test(location.pathname))return;
  // V48: страховой кламп на случай, если рендер zero-формы начался раньше парсинга CSS выше:
  // пока высота обёртки больше 40px — держим её инлайн-приоритетом; устаканилось — снимаем.
  const kpAddrClampIv=setInterval(()=>{
    const el=document.querySelector('.kp-co-addresses');
    if(!el)return;
    if(el.getBoundingClientRect().height>40.5){el.style.setProperty('height','40px','important');el.style.setProperty('min-height','0px','important');}
    else if(el.style.getPropertyPriority('height')==='important'){el.style.removeProperty('height');el.style.removeProperty('min-height');}
  },10);
  setTimeout(()=>{clearInterval(kpAddrClampIv);const el=document.querySelector('.kp-co-addresses');if(el&&el.style.getPropertyPriority('height')==='important'){el.style.removeProperty('height');el.style.removeProperty('min-height');}},12000);
  function init(){
    const panel=document.querySelector('.kp-co-map')?.closest('.t-rec');
    const popup=document.querySelector('[data-tooltip-hook="#zeropopup_map"]');
    const find=s=>panel?.querySelector(s);
    const box=find('.kp-co-map'), search=find('.kp-co-address-search');
    const label=find('.kp-co-picked-address .tn-atom'), confirm=find('.kp-co-confirm');
    const addresses=document.querySelector('.kp-co-addresses');
    if(!box||!search||!popup||!label||!confirm||!addresses||box.dataset.kpLiveV16)return;
    box.dataset.kpLiveV16='1';

    function openMap(e){
      e.preventDefault();e.stopImmediatePropagation();
      const link=document.createElement('a');link.href=popup.dataset.tooltipHook;
      document.body.append(link);link.click();link.remove();
    }
    addresses.addEventListener('click',e=>{if(e.target.closest('.t-submit'))openMap(e);},true);
    addresses.addEventListener('submit',openMap,true);
    const names={yandex:'Яндекс',ozon:'Ozon'};
    let provider='ozon',access='pending',opening=0;
    const tabs=Object.keys(names).map(key=>[key,find('.kp-co-tab-'+key)]);
    function icon(key,root=main){
      const logo=find('.kp-co-tab-'+key+' [data-original]')?.dataset.original;
      for(const el of root.querySelectorAll('.kp-co-provider-icon .tn-atom')){
      if(el&&logo){el.dataset.original=logo;el.style.setProperty('background-image',`url("${logo}")`,'important');}
    }
    }
    const name=find('.kp-co-picked-name .tn-atom');
    const all=cls=>Array.from(panel.querySelectorAll('.kp-co-'+cls+' .tn-atom'));
    const labels=all('picked-address'),titles=all('picked-name'),buttons=panel.querySelectorAll('.kp-co-confirm');
    const initial=new Map([...labels,...titles].map(el=>[el,el.textContent]));
    const STREET_PREFIX=/^(?:улица|ул\.?|проспект|пр-т|проезд|переулок|набережная|бульвар|шоссе|площадь|тупик|аллея|линия|наб\.?|пр\.?|пер\.?|б-р|ш\.?|пл\.?|туп\.?|алл\.?|лин\.?)\s+/i;
    const STREET_SUFFIX=/\s+(?:улица|проспект|проезд|переулок|набережная|бульвар|шоссе|площадь|тупик|аллея|линия)$/i;
    function plainSettlement(s){
      const c=String(s||'').trim().replace(/^(?:пос[её]лок(?:\s+городского\s+типа)?|пгт\.?|город|г\.?|село|с\.?|деревня|д\.?|станица|ст-ца\.?)\s+/i,'').trim();
      return /район|область|край|республика/i.test(c)?'':c;
    }
    function settlementName(p){
      return plainSettlement(p?.city)||plainSettlement(p?.delivery_method?.address_details?.city)||plainSettlement(p?.address_details?.city);
    }
    function splitHouse(h){
      let m=h.match(/^(.+?)\s+(?:корпус|корп\.?)\s*([A-Za-zА-Яа-я0-9-]+)$/i);if(m)return[m[1].trim(),m[2].trim(),''];
      m=h.match(/^(.+?)\s+(?:строение|стр\.?)\s*([A-Za-zА-Яа-я0-9-]+)$/i);if(m)return[m[1].trim(),'',m[2].trim()];
      m=h.match(/^(.+?)\s+к\.?\s*([A-Za-zА-Яа-я0-9-]+)$/i);if(m)return[m[1].trim(),m[2].trim(),''];
      return[h.trim(),'',''];
    }
    function addressParts(p){
      const det=p?.delivery_method?.address_details||p?.address_details||{};
      const parts={city:settlementName(p),street:'',house:String(p?.house||det.house||'').trim(),corpus:String(p?.corpus||'').trim(),str:String(p?.str||'').trim(),zip:String(p?.zip||'').trim()||(String(p?.address||'').match(/\b\d{6}\b/)?.[0]||'')};
      let street=String(p?.street||det.street||'').trim();
      if(parts.house){const[hh,cc,ss]=splitHouse(parts.house);parts.house=hh;if(cc&&!parts.corpus)parts.corpus=cc;if(ss&&!parts.str)parts.str=ss;}
      const raw=String(p?.address||'').trim();
      const segs=raw.split(',').map(x=>x.trim()).filter(Boolean);
      if(!parts.house){
        let seg=segs.find(x=>/^(?:д\.|дом)\s+/i.test(x))||[...segs].reverse().find(x=>/\d/.test(x)&&!/^(?:корпус|корп\.?|строение|стр\.?)\s+/i.test(x))||'';
        let h=seg.replace(/^(?:д\.|дом)\s+/i,'').trim();
        if(h){
          const sm=h.match(/((?:улица|ул\.?|проспект|пр-т|проезд|переулок|набережная|бульвар|шоссе|площадь|тупик|аллея|линия|наб\.?|пр\.?|пер\.?)\s+[A-Za-zА-Яа-яЁё0-9-]+(?:\s+[A-Za-zА-Яа-яЁё0-9-]+)?)\s+(\d[^\s,)]*)/i);
          if(sm&&/[A-Za-zА-Яа-я]/.test(h)){
            if(!street)street=sm[1];
            parts.house=sm[2];
            const[hh,cc,ss]=splitHouse(parts.house);parts.house=hh;if(cc&&!parts.corpus)parts.corpus=cc;if(ss&&!parts.str)parts.str=ss;
          }else{
            let[hh,cc,ss]=splitHouse(h);
            if(hh&&/[A-Za-zА-Яа-я]/.test(hh)){
              const hm=hh.match(/^(.+?)\s+(\d[^\s]*)$/);if(hm){if(!street)street=hm[1].trim();hh=hm[2];}
            }
            parts.house=hh;if(cc&&!parts.corpus)parts.corpus=cc;if(ss&&!parts.str)parts.str=ss;
          }
        }
      }
      if(!parts.corpus){const m=raw.match(/(?:^|,)\s*(?:корпус|корп\.?)\s*([A-Za-zА-Яа-я0-9-]+)/i);if(m)parts.corpus=m[1];}
      if(!parts.str){const m=raw.match(/(?:^|,)\s*(?:строение|стр\.?)\s*([A-Za-zА-Яа-я0-9-]+)/i);if(m)parts.str=m[1];}
      if(!parts.house&&raw&&!raw.includes(',')){
        const toks=raw.split(/\s+/).filter(Boolean);let hi=-1,corp='';
        if(toks.length&&/^\d/.test(toks.at(-1)))hi=toks.length-1;
        else if(toks.length>1&&/^\d/.test(toks.at(-2))&&/^(?:к\.?|корпус|корп\.?)\s*\d/i.test(toks.at(-1))){hi=toks.length-2;corp=toks.at(-1).replace(/^(?:к\.?|корпус|корп\.?)\s*/i,'');}
        if(hi>=0){
          parts.house=toks[hi];if(corp&&!parts.corpus)parts.corpus=corp;
          if(!street){let st=toks.slice(0,hi);if(parts.city&&st[0]?.toLowerCase()===parts.city.toLowerCase())st=st.slice(1);street=st.join(' ');}
        }
      }
      const streetSeg=segs.find(x=>STREET_PREFIX.test(x)||STREET_SUFFIX.test(x))||'';
      if(!street){
        if(streetSeg)street=streetSeg;
        else{
          const m=raw.match(/((?:улица|ул\.?|проспект|пр-т|проезд|переулок|набережная|бульвар|шоссе|площадь|тупик|аллея|линия|наб\.?|пр\.?|пер\.?)\s+[A-Za-zА-Яа-яЁё0-9-]+(?:\s+[A-Za-zА-Яа-яЁё0-9-]+)?)\s+\d/i);
          if(m)street=m[1];
        }
      }
      if(!parts.city){
        const typedSeg=segs.find(x=>/^(?:пос[её]лок|пгт\.?|город|г\.?|село|д\.?|деревня|станица|ст-ца\.?)\s+/i.test(x));
        if(typedSeg){const c=plainSettlement(typedSeg);if(/^[A-Za-zА-Яа-яЁё]/.test(c))parts.city=c;}
        if(!parts.city&&streetSeg){
          const i=segs.indexOf(streetSeg);
          if(i>0){const c=plainSettlement(segs[i-1]);if(/^[A-Za-zА-Яа-яЁё]/.test(c))parts.city=c;}
        }
      }
      if(parts.city&&street.toLowerCase().startsWith(parts.city.toLowerCase()+' '))street=street.slice(parts.city.length).trim();
      if(parts.city&&street.toLowerCase()===parts.city.toLowerCase())street='';
      parts.street=street;
      return parts;
    }
    function fmtShort(p){
      const a=addressParts(p);
      if(!a.city&&!a.street)return '';
      const house=[a.house,a.corpus,a.str].filter(Boolean).join('/');
      return [a.city,a.street,house].filter(Boolean).join(', ');
    }
    function fullAddress(p){return typeof p?.address==='string'?p.address:'';}
    const field=()=>search.querySelector('input.t-input:not([type=hidden])');
    labels.forEach(el=>el.setAttribute('aria-live','polite'));
    let map,badges,clusterer,layer,chosen,confirmed,draft,draftProvider,delay,wait,request,homeCenter,homeZoom;
    let opened=false,mapReady=false,pending=false,version=0,revision=0,firstPoints=true,viewportSynced=false;
    const main=addresses.closest('.t-rec');
    const fields=new Map();
    const detailsCache=new Map();
    function pointPhone(raw){
      const text=raw.trim(),m=text.match(/^(?:\+?7|8)?[\s().-]*(\d[\d\s().-]*)(\s*(?:доб\.?|ext\.?)\s*\d+)?$/i);
      if(!m)return text;
      let d=text.slice(0,text.length-(m[2]||'').length).replace(/\D/g,'');
      if(d.length===11&&/^[78]/.test(d))d=d.slice(1);else if(d.length!==10||text.startsWith('+'))return text;
      return d.replace(/^(\d{3})(\d{3})(\d{2})(\d{2})$/,'+7 ($1) $2-$3-$4')+(m[2]?' '+m[2].trim():'');
    }
    const pickedCache=new Map();
    function pickedFields(root){
      let o=pickedCache.get(root);
      if(!o){o={};for(const key of ['schedule','fitting','storage','phone'])o[key]=[...root.querySelectorAll('.kp-co-picked-'+key+' .tn-atom')];pickedCache.set(root,o);}
      return o;
    }
    function details(root,p){
      const picked=pickedFields(root);
      for(const key of ['schedule','fitting','storage','phone']){
        for(const el of picked[key]){
        if(!fields.has(el))fields.set(el,el.textContent);
        const storage=Number(p?.storage);
        const value=key==='schedule'?p?.schedule:
          key==='fitting'&&typeof p?.fitting==='boolean'?(p.fitting?'Есть':'Нет'):
          key==='storage'&&Number.isInteger(storage)&&storage>0?storage+' '+({one:'день',few:'дня',many:'дней',other:'дня'}[new Intl.PluralRules('ru').select(storage)]):
          key==='phone'&&typeof p?.phone==='string'?pointPhone(p.phone):null;
        const original=fields.get(el).trim();
        const prefix=root===panel?(/:$/.test(original)?original+' ':original+': '):'';
        el.textContent=value?prefix+value:fields.get(el);
        if(root===panel)el.toggleAttribute('data-kp-empty',!value);
        else{const row=el.closest('.uc-kp-row')||el.closest('.tn-group')||el;row.toggleAttribute('data-kp-hidden',!value&&original.toLowerCase()==='данные');if(row!==el)el.removeAttribute('data-kp-hidden');}
        }
      }
    }
    details(main,null);
    function notice(text,error=false){
      if(draft)return;
      labels.forEach(el=>el.title=text);
      const status=find('.kp-co-status .tn-atom');
      if(status)status.textContent=error?text:'';
      else if(error)labels.forEach(el=>el.textContent=text);
    }
    function cachedAccess(){
      try{
        const m=window.tcart__auth__getMauserFromLS?.();if(!m?.token)return 'unknown';
        let digits=String(m.phone||'').replace(/\D/g,'');if(digits.length===10)digits='7'+digits;if(digits.startsWith('8'))digits='7'+digits.slice(1);
        if(!/^7\d{10}$/.test(digits))return 'unavailable';
        const cache=window.__kpOzonAccess?.cache?.();
        if(cache?.phone===digits&&['available','unavailable'].includes(cache.status))return cache.status;
        try{const rec=JSON.parse(localStorage.getItem('kp:ozon-access:v1')||'null');if(rec?.phone===digits&&['available','unavailable'].includes(rec.status))return rec.status;}catch{}
        const ds=document.documentElement.dataset.kpOzonAccess;
        if(window.__kpOzonAccess?.phone?.()===digits&&['available','unavailable'].includes(ds))return ds;
        return 'unknown';
      }catch{return 'unknown'}
    }
    function markTabs(){
      for(const [key,tab] of tabs){
        const locked=key==='ozon'&&access!=='available';tab.tabIndex=locked?-1:0;tab.setAttribute('aria-disabled',String(locked));tab.setAttribute('aria-pressed',String(access!=='pending'&&key===provider));
      }
    }
    for(const [key,tab] of tabs){
      tab.tabIndex=0;tab.setAttribute('role','button');const logos=tab.querySelectorAll('[data-original]');if(logos.length>1)logos[logos.length-1].classList.add('kp-inactive-logo');
      const activate=e=>{
        e.preventDefault();
        if(!opened||access==='pending'||(key==='ozon'&&access!=='available'))return;
        if(key!==provider){revision++;provider=key;markTabs();if(badges)draw([]);}
        schedule();
      };
      tab.addEventListener('click',activate);
      tab.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key))activate(e);});
    }
    function select(point){
      panel.toggleAttribute('data-kp-selected',!!point);draft=point;draftProvider=point?provider:null;
      labels.forEach(el=>{const full=point?fullAddress(point):'';el.title=full;el.textContent=point?full:initial.get(el);});
      titles.forEach(el=>el.textContent=initial.get(el)+(point?' '+names[provider]:''));
      for(const group of panel.querySelectorAll('.kp-co-pickup-details,.kp-co-pickup-details-mob')){
        group.dataset.kpPoint=point?'yes':'no';group.setAttribute('aria-hidden',String(!point));
      }
      if(point)icon(provider,panel);
      details(panel,point);
      window.dispatchEvent(new CustomEvent('kp:pickup-preview',{detail:point?{provider,id:point.id}:null}));
      const photos=panel.querySelectorAll('.kp-co-picked-photo');
      photos.forEach(photo=>photo.removeAttribute('data-kp-photo-ready'));
      const urls=[...(point?.photos||[])];
      function next(){if(!urls.length||draft!==point)return;
        const tmp=new Image();tmp.fetchPriority='high';tmp.referrerPolicy='no-referrer';
        tmp.onload=()=>{if(draft!==point)return;for(const photo of photos){const img=photo.querySelector('img');if(img){img.referrerPolicy='no-referrer';img.src=tmp.src;photo.setAttribute('data-kp-photo-ready','1')}}};
        tmp.onerror=next;tmp.src=urls.shift();
      }
      next();
      buttons.forEach(el=>el.setAttribute('aria-disabled',String(!point)));
    }
    function normalPinOptions(key){
      const style=getComputedStyle(box),color=style.getPropertyValue('--kp-'+key).trim(),d=parseFloat(style.getPropertyValue('--kp-dot'))||24;
      const svg='<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="7" fill="'+color+'" stroke="white" stroke-width="3"/></svg>';
      return {iconLayout:'default#image',iconImageHref:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg),iconImageSize:[d,d],iconImageOffset:[-d/2,-d/2],iconShape:{type:'Circle',coordinates:[0,0],radius:d/2}};
    }
    function activeOpts(key){
      const f=parseFloat(getComputedStyle(box).getPropertyValue('--kp-flag'))||48;
      return {iconLayout:'default#image',iconImageHref:flags[key],iconImageSize:[f,f],iconImageOffset:[-f/2,-f],iconShape:{type:"Rectangle",coordinates:[[-f/2,-f],[f/2,0]]},openBalloonOnClick:false};
    }
    const flags={ozon:'data:image/png;base64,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',yandex:'data:image/png;base64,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'};

    const flagImages={},flagReady={};
    function preloadFlag(href){
      if(flagImages[href])return flagImages[href];
      const img=new Image();img.src=href;
      const ready=img.decode?img.decode().catch(()=>new Promise(r=>{img.onload=r;img.onerror=r;})):new Promise(r=>{img.onload=r;img.onerror=r;});
      flagImages[href]=ready;
      ready.then(()=>{flagReady[href]=true;});
      return ready;
    }
    preloadFlag(flags.ozon);preloadFlag(flags.yandex);
    function setPinActive(pin,active,key){
      if(!pin)return;
      if(active){
        try{clusterer?.remove(pin);}catch{}
        pin.options.set(activeOpts(key));
        try{layer?.add(pin);}catch{}
      }else{
        try{layer?.remove(pin);}catch{}
        pin.options.set(normalPinOptions(key));
        try{clusterer?.add(pin);}catch{}
      }
    }
    let lastQuery='';
    let lastPoints=[],lastRemote=[];
    function resetPins(){detailsCache.clear();lastQuery='';lastPoints=[];lastRemote=[];badges?.removeAll();clusterer?.removeAll();layer?.removeAll();chosen=null;}
    // Отрисовка ровно того, что дал сервер:
    //   points   — одиночные пункты (нативный кластеризатор Яндекса группирует их сам);
    //   clusters — кластеры Ozon (count≥2), по клику вписываем их область на экран.
    function draw(points,remote=[]){
      lastPoints=Array.isArray(points)?points:[];
      lastRemote=Array.isArray(remote)?remote:[];
      if(!lastPoints.length&&!lastRemote.length)lastQuery='';
      chosen=null;
      badges?.removeAll();layer?.removeAll();try{map?.balloon.close();}catch{}
      for(const c of remote){
        if(!c||!(Number(c.count)>1)||!Number.isFinite(c.lat)||!Number.isFinite(c.lon))continue;
        const marker=new ymaps.Placemark([c.lat,c.lon],{iconContent:String(c.count),hintContent:'Приблизить группу'},{preset:provider==='ozon'?'islands#blueStretchyIcon':'islands#redStretchyIcon',openBalloonOnClick:false});
        marker.events.add('click',()=>{
          revision++;stop();
          const vp=c.viewport;
          if(!vp)return;
          const padLat=Math.max((vp.north-vp.south)*.06,.0001),padLon=Math.max((vp.east-vp.west)*.06,.0001);
          map.setBounds([[vp.south-padLat,vp.west-padLon],[vp.north+padLat,vp.east+padLon]],{checkZoomRange:true,duration:250,useMapMargin:false});
        });
        badges.add(marker);
      }
      clusterer?.removeAll();
      const list=(points||[]).filter(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon));
      list.sort((a,b)=>String(a.id)<String(b.id)?-1:String(a.id)>String(b.id)?1:0);
      const objs=[];
      for(let i=0;i<list.length;i++){
        const p=list[i];
        // Точки с одинаковыми координатами — одна метка с переключением (два пункта в одном здании).
        let stack=null;
        if(!i||list[i-1].lat!==p.lat||list[i-1].lon!==p.lon){
          let j=i+1;while(j<list.length&&list[j].lat===p.lat&&list[j].lon===p.lon)j++;
          if(j-i>1)stack=list.slice(i,j);
        }
        if(stack)i+=stack.length-1;
        const members=stack||[p];
        const first=detailsCache.get(provider+':'+members[0].id)||members[0];
        const addr=fullAddress(first)||'Пункт выдачи';
        const isChosen=!!draft&&draftProvider===provider&&members.some(x=>x.id===draft.id);
        const pin=new ymaps.Placemark([p.lat,p.lon],
          stack?{hintContent:members.length+' ПВЗ',balloonContent:members.map(m=>fullAddress(m)||'Пункт выдачи').join('<br>')}:{hintContent:addr,balloonContent:addr},
          {...normalPinOptions(provider),openBalloonOnClick:false});
        let idx=draft&&draftProvider===provider?members.findIndex(x=>x.id===draft.id):-1;
        pin.events.add('click',async()=>{
          revision++;
          const token=revision;const prevChosen=chosen;
          if(prevChosen&&prevChosen!==pin)setPinActive(prevChosen,false,provider);
          if(prevChosen!==pin){chosen=pin;setPinActive(pin,true,provider);}
          idx=(idx+1)%members.length;
          let target=detailsCache.get(provider+':'+members[idx].id)||members[idx];
          if(provider==='ozon'&&!target.address){
            notice('Загружаем пункт…');
            try{
              const r=await fetch(endpoint+'?action=point_info&provider=ozon&point_id='+encodeURIComponent(target.id),{credentials:'omit',referrerPolicy:'origin'});
              const d=await r.json();
              if(revision!==token||!opened)return;
              if(d.status!=='ok'||!Array.isArray(d.points)||!d.points[0])throw Error();
              target={...target,...d.points[0],id:members[idx].id,lat:p.lat,lon:p.lon,provider:'ozon'};
              detailsCache.set(provider+':'+members[idx].id,target);
            }catch{if(revision===token){if(prevChosen&&prevChosen!==pin){setPinActive(pin,false,provider);chosen=prevChosen;setPinActive(prevChosen,true,provider);}else if(!prevChosen){setPinActive(pin,false,provider);chosen=null;}notice('Не удалось загрузить пункт',true);}return;}
          }
          if(revision!==token||!opened)return;
          const pointAddress=fullAddress(target)||'Пункт выдачи';
          const balloon=members.map(m=>fullAddress(detailsCache.get(provider+':'+m.id)||m)||'Пункт выдачи').join('<br>');
          pin.properties.set('hintContent',members.length>1?members.length+' ПВЗ':pointAddress);
          pin.properties.set('balloonContent',balloon);
          select(target);
          if(members.length>1)labels.forEach(el=>el.textContent+=` (${idx+1}/${members.length})`);
        });
        if(isChosen){chosen=pin;setPinActive(pin,true,provider);}else objs.push(pin);
      }
      if(objs.length&&clusterer)for(const o of objs)clusterer.add(o);
    }
    function stop(){clearTimeout(delay);request?.abort();version++;}
    function readPvzCache(query){
      try{
        const all=JSON.parse(localStorage.getItem('kp:pvz-points:v1')||'{}');
        const rec=all[query];
        if(rec&&rec.data&&Date.now()-rec.at<15*60*1000)return rec.data;
      }catch{}
      return null;
    }
    function writePvzCache(query,data){
      try{
        const all=JSON.parse(localStorage.getItem('kp:pvz-points:v1')||'{}');
        all[query]={at:Date.now(),data};
        let keys=Object.keys(all).sort((a,b)=>(all[a].at||0)-(all[b].at||0));
        let text=JSON.stringify(all);
        while(text.length>3000000&&keys.length){delete all[keys[0]];keys.shift();text=JSON.stringify(all);}
        localStorage.setItem('kp:pvz-points:v1',text);
      }catch{try{localStorage.removeItem('kp:pvz-points:v1');}catch{}}
    }
    function schedule(immediate){
      stop();if(access==='pending'||!opened||!map||!mapReady)return;
      const seq=version;
      const imm=!!immediate&&firstPoints;if(imm)firstPoints=false;
      const run=async()=>{
        const [[s,w],[n,e]]=map.getBounds();
        if(map.getZoom()<Number(getComputedStyle(box).getPropertyValue('--kp-minzoom').trim()||0)||e-w>18||n-s>10||w>=e){far();return;}
        box.removeAttribute('data-kp-far');
        const params=new URLSearchParams({region:1,provider,zoom:Math.round(map.getZoom()),west:w.toFixed(7),east:e.toFixed(7),south:s.toFixed(7),north:n.toFixed(7)});
        const query=params.toString();
        if(lastQuery===query)return;
        const cached=readPvzCache(query);
        if(cached&&cached.provider===provider&&Array.isArray(cached.points)){
          draw(cached.points,cached.clusters||[]);lastQuery=query;
          notice(cached.points.length||cached.clusters?.length?'Выберите пункт выдачи':'Здесь нет ПВЗ. Передвиньте карту',!cached.points.length);
          return;
        }
        notice('Загружаем ПВЗ…');
        const controller=new AbortController();request=controller;
        const timeout=setTimeout(()=>controller.abort(),12000);
        try{
          const res=await fetch(endpoint+'?'+params,{signal:controller.signal,credentials:'omit',referrerPolicy:'origin'});
          const data=await res.json();if(seq!==version)return;
          if(provider==='ozon'&&['invalid_provider','not_configured','authorization_required'].includes(data.status)){draw([]);notice('Пункты Ozon пока недоступны. Выберите Яндекс.',true);return;}
          if(data.status==='zoom_in'){far();return;}
          if(res.status===429){notice('Через минуту повторите поиск',true);return;}
          if(!res.ok||data.status!=='ok'||data.provider!==provider||!Array.isArray(data.points))throw Error();
          writePvzCache(query,data);
          draw(data.points,data.clusters||[]);lastQuery=query;
          notice(data.points.length||data.clusters?.length?'Выберите пункт выдачи':'Здесь нет ПВЗ. Передвиньте карту',!data.points.length);
        }catch{if(seq===version){notice('ПВЗ не загрузились. Повторите поиск или сдвиньте карту',true);}}
        finally{clearTimeout(timeout);}
      };
      if(imm)run();else delay=setTimeout(run,550);
    }
    let curtainTimer;
    const reveal=()=>{clearTimeout(curtainTimer);box.setAttribute('data-kp-ready','1');};
    const far=()=>{draw([]);box.setAttribute('data-kp-far','1');};

    async function syncMapViewport(seq){
      const current=map;
      const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      await frame();
      if(seq!==opening||!opened||current!==map)return;
      try{current.container?.fitToViewport();}catch{}
      if(viewportSynced){
        await new Promise(resolve=>setTimeout(resolve,80));
        if(seq!==opening||!opened||current!==map)return;
        try{current.container?.fitToViewport();}catch{}
        if(seq!==opening||!opened||current!==map)return;
        mapReady=true;reveal();
        if(pending){pending=false;searchAddress();return;}
        schedule(true);return;
      }
      await new Promise(resolve=>setTimeout(resolve,220));
      if(seq!==opening||!opened||current!==map)return;
      try{current.container?.fitToViewport();}catch{}
      if(Array.isArray(homeCenter)&&homeCenter.length===2&&homeCenter.every(Number.isFinite)&&Number.isFinite(homeZoom)){
        try{await current.setCenter(homeCenter,homeZoom,{duration:0});}catch{}
      }
      if(seq!==opening||!opened||current!==map)return;
      viewportSynced=true;mapReady=true;reveal();
      if(pending){pending=false;searchAddress();return;}
      schedule(true);
    }
    // Не используем геолокацию и не привязываем карту к выбранному ПВЗ:
    // при первом открытии восстанавливаются исходные центр и масштаб карты Tilda.
    for(const type of ['pointerdown','wheel','keydown'])box.addEventListener(type,e=>{if(e.target.closest('button'))return;revision++;reveal();},true);
    async function searchAddress(){
      const input=field();if(!input||!opened)return;
      const text=input.value.trim();if(!text){input.focus();return;}
      if(!map||!mapReady){pending=true;return;}
      search.dispatchEvent(new Event('kp-searching'));const seq=++revision;
      stop();draw([]);notice('Ищем адрес…');
      try{
        const result=await ymaps.geocode(text,{results:1,boundedBy:map.getBounds(),strictBounds:false});
        if(seq!==revision||!opened)return;
        const item=result.geoObjects.get(0);
        if(!item)return notice('Адрес не найден. Уточните город или улицу',true);
        input.value=item.getAddressLine();search.dispatchEvent(new Event('kp-found'));
        const bounds=item.properties.get('boundedBy')||item.geometry.getBounds?.();
        if(bounds&&bounds[1][0]>bounds[0][0]&&bounds[1][1]>bounds[0][1])await map.setBounds(bounds,{checkZoomRange:true,duration:450});
        else await map.setCenter(item.geometry.getCoordinates(),map.getZoom(),{duration:450});
        schedule(true);
      }catch{if(seq===revision)notice('Поиск недоступен. Переместите карту вручную',true);}
    }
    search.addEventListener('kp-address',searchAddress);
    function runSearch(e){e.preventDefault();e.stopImmediatePropagation();searchAddress();}
    search.addEventListener('input',()=>{revision++;pending=false;reveal();notice('Для поиска нажмите на лупу');},true);
    search.addEventListener('submit',runSearch,true);
    search.addEventListener('click',e=>{if(!e.target.closest('.t-submit'))return;runSearch(e);},true);
    search.addEventListener('keydown',e=>{if(!e.defaultPrevented&&e.key==='Enter'&&!e.isComposing&&e.target===field())runSearch(e);},true);
    function commit(e){
      e.preventDefault();if(!draft||!draftProvider||(draftProvider==='ozon'&&access!=='available'))return;
      applyPickup({...draft,provider:draftProvider},'map');
      popup.querySelector('.t-popup__close-wrapper')?.click();
    }
    function applyPickup(point,source){
      confirmed={...point};
      const addrFull=fullAddress(confirmed),addrShort=fmtShort(confirmed)||addrFull,addrZip=addressParts(confirmed).zip;
      const el=addresses.querySelector('select');
      if(el){
        addresses.removeAttribute('data-kp-empty-list');el.querySelector('[data-kp-prompt]')?.remove();
        el.querySelector('option[data-kp-current]')?.remove();
        const item=new Option(addrShort,addrFull,false,true); // в списке — короткий адрес, в значение формы — полный
        item.dataset.kpCurrent=confirmed.id;item.dataset.provider=confirmed.provider;
        el.add(item,0);el.selectedIndex=0;el.title=addrShort;
        el.dispatchEvent(new Event('change',{bubbles:true}));
        if(el.selectedOptions[0]?.dataset.kpCurrent===confirmed.id)el.selectedOptions[0].textContent=addrShort;
      }
      const savedTextInput=addresses.querySelector('input.t-input:not([type=hidden])')||addresses.querySelector('input:not([type=hidden]):not(.js-form-spec-comments)');if(savedTextInput){savedTextInput.setAttribute('autocomplete','off');savedTextInput.value=addrShort;}
      icon(confirmed.provider);
      for(const [key,value] of [['name',names[confirmed.provider]+' ПВЗ'],['address',addrFull]]){
        main.querySelectorAll('.kp-co-picked-'+key+' .tn-atom').forEach(el=>{el.textContent=value;const row=el.closest('.uc-kp-row');if(row)row.toggleAttribute('data-kp-hidden',!value);});
      }
      details(main,confirmed);
      for(const group of main.querySelectorAll('.kp-co-pickup-details,.kp-co-pickup-details-mob')){
        group.dataset.kpPoint='yes';group.setAttribute('aria-hidden','false');
      }
      const form=document.querySelector('.t706 form');
      if(form)for(const [key,value] of Object.entries({PVZ_Service:names[confirmed.provider]+' ПВЗ',PVZ_ID:confirmed.id,PVZ_City:settlementName(confirmed),PVZ_Address:addrFull,PVZ_Index:addrZip})){
        let input=form.elements.namedItem(key);
        if(!input){input=document.createElement('input');input.type='hidden';input.name=key;form.append(input);}
        input.value=value;
      }
      window.dispatchEvent(new CustomEvent('kp:pickup-selected',{detail:{...confirmed,source}}));
    }
    window.addEventListener('kp:pickup-restore',e=>{
      const p=e.detail;
      if(!p?.id||!p.address||!['ozon','yandex'].includes(p.provider)||!['browser','history','default'].includes(p.source))return;
      applyPickup(p,p.source);
    });
    function emptyList(){
      const el=addresses.querySelector('select');if(!el)return;
      if(confirmed||el.querySelector('[data-kp-current]'))return;
      if(!el.querySelector('[data-kp-prompt]')){
        const hint=new Option('Выберите способ доставки','',true,true);hint.disabled=true;hint.dataset.kpPrompt='';el.replaceChildren(hint);
      }
      addresses.setAttribute('data-kp-empty-list','');
    }
    addresses.addEventListener('click',e=>{if(addresses.hasAttribute('data-kp-empty-list')&&e.target.closest('.t-select__wrapper'))openMap(e)},true);
    addresses.addEventListener('keydown',e=>{if(addresses.hasAttribute('data-kp-empty-list')&&e.target.matches('select')&&['Enter',' ','ArrowDown'].includes(e.key))openMap(e)},true);
    new MutationObserver(emptyList).observe(addresses,{childList:true,subtree:true});emptyList();
    let savedSelected=null,savedSeq=0,savedAccount='',savedKey='',savedHistory=[];
    function savedOwner(){try{const m=window.tcart__auth__getMauserFromLS?.();return m?.token?String(m.login||m.email||m.id||'').trim().toLowerCase():'';}catch{return '';}}
    async function savedKeyFor(user){const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(user));return 'kp:pvz:1:'+Array.from(new Uint8Array(h),v=>v.toString(16).padStart(2,'0')).join('');}
    function savedSafe(p){
      const pid=String(p?.id??'').trim();
      if(!p||!['ozon','yandex'].includes(p.provider)||(pid&&!/^[\w-]{1,80}$/.test(pid))||typeof p.address!=='string'||!p.address.trim())return null;
      const d={provider:p.provider,id:pid,address:p.address,city:String(p.city||'')};
      for(const k of ['street','house','corpus','str','zip','area'])if(typeof p[k]==='string')d[k]=p[k];
      for(const k of ['lat','lon','storage'])if(Number.isFinite(p[k]))d[k]=p[k];
      if(typeof p.fitting==='boolean')d.fitting=p.fitting;
      if(typeof p.phone==='string')d.phone=p.phone.trim().slice(0,100);
      if(typeof p.schedule==='string')d.schedule=p.schedule;
      return d;
    }
    function savedNative(row){
      const label=String(row?.PVZ_Service||row?.['pickup-name']||row?.name||row?.['service-name']||row?.service||'');
      const address=row?.PVZ_Address||row?.['pickup-address']||row?.onelineaddress||row?.address||[row?.street,row?.house].filter(Boolean).join(', ');
      const hay=label+' '+(typeof address==='string'?address:'');
      const provider=/ozon|озон/i.test(hay)?'ozon':/yandex|яндекс/i.test(hay)?'yandex':'';
      return savedSafe({provider,id:row?.PVZ_ID||row?.['pickup-id'],address,city:row?.PVZ_City||row?.city,street:row?.street,house:row?.house});
    }
    window.addEventListener('kp:pickup-selected',async e=>{
      const p=savedSafe(e.detail);if(!p)return;savedSelected=p;
      if(!['map','history'].includes(e.detail.source))return;
      const user=savedOwner(),n=++savedSeq;if(!user)return;
      try{const k=savedKey||await savedKeyFor(user);if(n===savedSeq&&savedOwner()===user&&(!savedAccount||savedAccount===user))localStorage.setItem(k,JSON.stringify(p));}catch{}
    });
    function savedClear(){savedSeq++;try{if(savedKey&&savedSelected){const p=JSON.parse(localStorage.getItem(savedKey)||'null');if(p?.provider===savedSelected.provider&&p?.id===savedSelected.id)localStorage.removeItem(savedKey);}}catch{}}
    window.addEventListener('kp:order-created',savedClear);
    document.addEventListener('tildaform:aftersuccess',e=>{if(e.target?.matches?.('.t706 form')&&e.target.tildaOrderId)savedClear();},true);
    function savedChanged(){if(savedAccount&&savedOwner()!==savedAccount)location.reload();}
    window.addEventListener('pageshow',savedChanged);
    window.addEventListener('storage',e=>{if(!e.key||e.key.startsWith('tilda_members_profile'))savedChanged();});
    addresses.addEventListener('change',e=>{
      const opt=e.target?.selectedOptions?.[0];if(!opt||opt.dataset.kpCurrent)return;
      const p=opt.dataset.kpHistoryIndex!==undefined?savedHistory[Number(opt.dataset.kpHistoryIndex)]:savedHistory.find(x=>x.provider===opt.dataset.kpHistoryProvider&&String(x.id)===opt.dataset.kpHistoryId);
      if(p&&savedOwner()===savedAccount)applyPickup(p,'history');
    });
    async function savedStart(){
      const selectEl=addresses.querySelector('select');savedAccount=savedOwner();if(!savedAccount)return false;
      const user=savedAccount;let saved;
      try{savedKey=await savedKeyFor(user);saved=savedSafe(JSON.parse(localStorage.getItem(savedKey)||'null'));}catch{}
      if(savedOwner()!==user)return true;
      if(saved&&!confirmed)applyPickup(saved,'browser');
      try{
        const info=await window.t_cart__loadBuyerInfo?.();if(savedOwner()!==user)return true;
        const rows=info?.deliveries||info?.data?.deliveries;if(!Array.isArray(rows))return true;
        savedHistory=rows.map(savedNative).filter(Boolean).slice(0,5);if(!savedHistory.length)return true;
        if(selectEl){
          addresses.querySelectorAll('[data-kp-history]').forEach(o=>o.remove());
          savedHistory.forEach((p,idx)=>{
            const short=fmtShort(p)||p.address;
            const o=new Option((p.provider==='ozon'?'Ozon':'Яндекс')+' · '+short,p.address);
            o.dataset.kpHistory='1';o.dataset.kpHistoryProvider=p.provider;o.dataset.kpHistoryId=String(p.id);o.dataset.kpHistoryIndex=String(idx);
            selectEl.add(o);
          });
        }
        if(!confirmed)applyPickup(savedHistory[0],'default');
      }catch{}
      return true;
    }
    let savedTries=0;
    function savedReady(){savedStart().then(ok=>{if(!ok&&++savedTries<80)setTimeout(savedReady,250);}).catch(()=>{});}
    savedReady();
    // --- сохранённые адреса: свой выпадающий список на поле ввода (стиль .kp-suggest из Блока 4 §4.7) ---
    // V37: геометрия как у списка с карт (Блок 3 V10) — ширина по полю, высота 10 строк, дальше прокрутка внутри; выше свободного места окна панель не растёт.
    // V38: берём именно видимое поле (input.t-input не hidden): первым <input> в форме Tilda стоит служебный hidden, на него раньше вешались слушатели. Перепривязка при перерисовке поля.
    // V39: панель списка — по ширине самого верхнего родителя (артборда, в котором лежат все элементы): левый край и ширина берутся с артборда, а не с поля.
    // V40: артборд ищем с запасным вариантом (сама запись .t-rec), чтобы ширина панели гарантированно была по верхнему объекту целиком.
    // V41: ширину панели меряем по карточке (верхней группе .t396__group, где лежат логотип, поле и детали): артборд на десктопе во всю ширину окна (контент по центру уже), из-за этого панель растягивалась на весь экран.
    // V42: меряем по самой верхней группе артборда (карточке целиком, включая паддинги), а не по внутренней группе строки поля.
    // V43: строго по карточке-объекту: ширина = её ширина, левый край = её левый край; запасного артборда нет, окно — только ограничение (за границы не выходит).
    // V44: шрифт списка = шрифт поля (computed), отступы текста пунктов — чтобы левый/правый края текста совпадали с краями текста поля.
    // V45: ширина панели = объект «Форма» (289px — вложенная группа карточки, не вся карточка 350): вторая снаружи группа-предок поля; края панели = края этого объекта.
    // V46: отступы текста от краёв панели — как в эталоне (padding:13px из CSS списка, Блок 4 §4.7): инлайн-выравнивание под поле убрано.
    // V47: панель плавно раскрывается/закрывается анимацией высоты (300ms ease, WAAPI) — копия механизма штатного zero-аккордеона Tilda.
    // Анимация раскрытия панели — копия механизма штатного zero-аккордеона Tilda (tilda-zero-accordion-1.0):
    // высота анимируется через WAAPI (300ms ease, fill forwards), на время анимации — overflow:hidden; прерывание и reduced-motion — как в оригинале.
    function kpReveal(panel){
      const DUR=300,ANIMATING='kp-drop-animating';
      let animation=null,hideDone=null;
      const reduced=()=>typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      function stop(){
        if(animation){animation.cancel();animation=null;}
        panel.classList.remove(ANIMATING);
      }
      function play(from,to,open){
        panel.classList.add(ANIMATING);
        const anim=panel.animate([{height:from+'px'},{height:to+'px'}],{duration:DUR,easing:'ease',fill:'forwards'});
        animation=anim;anim._open=open;
        anim.finished.then(()=>{
          if(animation===anim){
            stop();
            if(!open){panel.hidden=true;const d=hideDone;hideDone=null;if(d)d();}
          }
        }).catch(()=>{});
      }
      return {
        stop,
        show(place){
          const wasHidden=panel.hidden;
          const from=wasHidden?0:(parseFloat(getComputedStyle(panel).height)||0);
          stop();hideDone=null;
          panel.hidden=false;
          if(place)place();
          if(typeof panel.animate!=='function'||reduced())return;
          const to=panel.getBoundingClientRect().height;
          if(Math.abs(to-from)<1)return;
          play(from,to,true);
        },
        hide(done){
          hideDone=done||null;
          if(panel.hidden){const d=hideDone;hideDone=null;if(d)d();return;}
          if(animation&&animation._open===false)return;
          if(typeof panel.animate!=='function'||reduced()){stop();panel.hidden=true;const d=hideDone;hideDone=null;if(d)d();return;}
          const from=parseFloat(getComputedStyle(panel).height)||panel.getBoundingClientRect().height;
          stop();
          play(from,0,false);
        },
        instantHide(){
          stop();hideDone=null;panel.hidden=true;
        }
      };
    }
    const savedMenu=document.createElement('div');savedMenu.className='kp-suggest';savedMenu.hidden=true;document.body.append(savedMenu);
    const savedReveal=kpReveal(savedMenu);
    {const st=document.createElement('style');st.textContent='.kp-suggest.kp-drop-animating{overflow:hidden!important}';document.head.append(st);}
    let savedInput=null,savedIdx=-1,savedInitDone=false,savedBound=null,savedGlobalBound=false;
    function savedField(){const el=addresses.querySelector('input.t-input:not([type=hidden])')||addresses.querySelector('input:not([type=hidden]):not(.js-form-spec-comments)');if(el)savedInput=el;return savedInput;}
    function savedFakeEvent(){return {preventDefault(){},stopImmediatePropagation(){}};}
    function savedItems(){
      const items=[];
      if(confirmed){const v=fmtShort(confirmed)||fullAddress(confirmed);items.push({label:(confirmed.provider==='ozon'?'Ozon':'Яндекс')+' · '+v,value:v,point:{...confirmed}});}
      for(const p of savedHistory){
        if(confirmed&&p.provider===confirmed.provider&&String(p.id)===String(confirmed.id))continue;
        const v=fmtShort(p)||p.address;items.push({label:(p.provider==='ozon'?'Ozon':'Яндекс')+' · '+v,value:v,point:p});
      }
      return items;
    }
    function savedPlace(){
      const inp=savedField();if(savedMenu.hidden||!inp)return;
      const r=inp.getBoundingClientRect(),v=window.visualViewport,bottom=(v?.height||innerHeight)+(v?.offsetTop||0),up=bottom-r.bottom<120&&r.top>160,avail=up?r.top-12:bottom-r.bottom-10;
      const gs=[];for(let n=inp;n=n.parentElement;)if(n.classList?.contains('t396__group')&&gs[gs.length-1]!==n)gs.push(n);
      const outer=gs.length?gs[gs.length-1].getBoundingClientRect():null,tgtEl=gs.length>1?gs[gs.length-2]:gs[gs.length-1],tgt=tgtEl?.getBoundingClientRect();
      const grp=tgt&&tgt.width>r.width?tgt:outer&&outer.width>r.width?outer:r,boxW=Math.min(grp.width,innerWidth-12),boxL=boxW<grp.width?(innerWidth-boxW)/2:Math.max(6,Math.min(grp.left,innerWidth-6-boxW));
      const cs=getComputedStyle(inp);
      savedMenu.style.fontSize=cs.fontSize;savedMenu.style.fontFamily=cs.fontFamily;savedMenu.style.fontWeight=cs.fontWeight;
      savedMenu.querySelectorAll('button').forEach(b=>{b.style.paddingLeft='';b.style.paddingRight='';});
      const rowH=savedMenu.querySelectorAll('button')[0]?.getBoundingClientRect().height||45;
      Object.assign(savedMenu.style,{left:boxL+'px',width:boxW+'px',top:up?'auto':r.bottom+4+'px',bottom:up?innerHeight-r.top+4+'px':'auto',maxHeight:Math.max(70,Math.min(avail,rowH*10))+'px'});
    }
    function savedClose(){savedReveal.hide(()=>{savedMenu.replaceChildren();savedIdx=-1;});}
    function savedOpen(){
      const inp=savedField();if(!inp)return false;
      const items=savedItems();if(!items.length)return false;
      savedReveal.instantHide();savedMenu.replaceChildren();savedIdx=-1;
      for(const it of items){
        const b=document.createElement('button');b.type='button';b.textContent=it.label;
        b.onclick=()=>{inp.value=it.value;savedClose();applyPickup(it.point,'history');inp.blur();};
        savedMenu.append(b);
      }
      savedReveal.show(()=>savedPlace());
      return true;
    }
    function savedMark(i){
      const rows=[...savedMenu.querySelectorAll('button')];if(!rows.length)return;
      savedIdx=(i+rows.length)%rows.length;
      rows.forEach((b,j)=>b.classList.toggle('kp-current',j===savedIdx));
      rows[savedIdx].scrollIntoView({block:'nearest'});
    }
    function savedInit(){
      const inp=savedField();if(!inp||inp===savedBound)return;
      savedBound=inp;savedInitDone=true;
      if(confirmed)inp.value=fmtShort(confirmed)||fullAddress(confirmed);
      // V36: поле — не настоящее поле формы: запрещаем браузерную подсказку автозаполнения
      // (ранее введённые значения из других полей страницы), иначе она висит поверх нашего списка.
      inp.setAttribute('autocomplete','off');inp.setAttribute('autocorrect','off');inp.setAttribute('autocapitalize','off');inp.setAttribute('spellcheck','false');inp.setAttribute('data-lpignore','true');inp.setAttribute('data-1p-ignore','true');
      inp.closest('form')?.setAttribute('autocomplete','off');
      inp.addEventListener('focus',()=>{if(!savedOpen())openMap(savedFakeEvent());});
      inp.addEventListener('click',()=>{if(savedMenu.hidden&&!savedOpen())openMap(savedFakeEvent());});
      inp.addEventListener('input',()=>savedClose());
      inp.addEventListener('keydown',e=>{
        if(savedMenu.hidden){
          if(['ArrowDown','ArrowUp'].includes(e.key)&&savedOpen()){e.preventDefault();savedMark(e.key==='ArrowDown'?0:-1);}
          return;
        }
        if(e.key==='Escape'){savedClose();return;}
        if(e.key==='Enter'){e.preventDefault();const rows=savedMenu.querySelectorAll('button');(rows[Math.max(0,savedIdx)]||rows[0])?.click();return;}
        if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();savedMark(savedIdx+(e.key==='ArrowDown'?1:-1));}
      });
      if(!savedGlobalBound){savedGlobalBound=true;
      savedMenu.addEventListener('pointerover',e=>{
        const b=e.target.closest?e.target.closest('button'):null;if(!b||savedMenu.hidden)return;
        const rows=[...savedMenu.querySelectorAll('button')];savedIdx=rows.indexOf(b);if(savedIdx<0)return;
        rows.forEach((x,j)=>x.classList.toggle('kp-current',j===savedIdx));
      });
      document.addEventListener('pointerdown',e=>{const cur=savedField();if(e.target!==cur&&!savedMenu.contains(e.target))savedClose();},true);
      window.addEventListener('resize',savedPlace);window.addEventListener('scroll',savedPlace,true);
      window.visualViewport?.addEventListener?.('resize',savedPlace);}
    }
    savedInit();
    new MutationObserver(()=>{savedInit();}).observe(addresses,{childList:true,subtree:true});

    buttons.forEach(confirm=>{
    confirm.setAttribute('role','button');confirm.tabIndex=0;confirm.onclick=commit;
    confirm.onkeydown=e=>{if(['Enter',' '].includes(e.key))commit(e);};
    });
    function makeClusterer(){
      // Нативный кластеризатор Яндекса: сам группирует и сам зумит по клику (все точки кластера — на экран).
      try{if(typeof ymaps.Clusterer==='function'){const c=new ymaps.Clusterer();if(c.add&&c.removeAll)return c;}}catch{}
      return new ymaps.GeoObjectCollection(); // запасной вариант: без клиентской кластеризации
    }
    async function toggle(){
      const visible=popup.classList.contains('t-popup_show');if(visible===opened)return;
      opened=visible;clearTimeout(wait);stop();revision++;
      const seq=++opening;
      if(!opened){mapReady=false;box.removeAttribute('data-kp-far');reveal();pending=false;map?.events.remove('boundschange',schedule);resetPins();return;}
      mapReady=false;firstPoints=true;access='pending';markTabs();select(null);resetPins();
      const status=cachedAccess();
      if(seq!==opening||!opened)return;
      access=status;provider=status==='available'?'ozon':'yandex';
      box.removeAttribute('data-kp-ready');curtainTimer=setTimeout(reveal,5500);
      markTabs();notice('Открываем карту…');const until=Date.now()+20000;
      function ready(){
        const current=box.querySelector('.t-map')?.tildaMap?.map;
        if(!current?.geoObjects||!box.offsetWidth||!window.ymaps?.Placemark){
          if(Date.now()<until)wait=setTimeout(ready,200);else notice('Закройте и откройте карту ещё раз');return;
        }
        if(map!==current){
          resetPins();map=current;viewportSynced=false;
          const center=map.getCenter?.();homeCenter=Array.isArray(center)?center.slice():null;
          homeZoom=Number(map.getZoom?.());if(!Number.isFinite(homeZoom))homeZoom=null;
          badges=new ymaps.GeoObjectCollection();map.geoObjects.add(badges);clusterer=makeClusterer();map.geoObjects.add(clusterer);layer=new ymaps.GeoObjectCollection();map.geoObjects.add(layer);
        }
        map.behaviors?.enable('scrollZoom');
        map.events.add('boundschange',schedule);
        syncMapViewport(seq);
      }
      wait=setTimeout(ready,0);
    }
    window.addEventListener('kp:ozon-access',e=>{
      const st=e.detail?.status;if(!opened||access==='pending')return;
      if(st==='available'){access='available';if(!draft&&provider==='yandex'){provider='ozon';revision++;draw([]);}markTabs();schedule(true);}
      else if(st==='unavailable'||st==='empty'){access='unavailable';markTabs();}
    });
    new MutationObserver(toggle).observe(popup,{attributes:true,attributeFilter:['class']});toggle();
  }
  if(document.readyState==='complete')init();else window.addEventListener('load',init,{once:true});
})();
</script>
