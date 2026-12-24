<!-- Блок 3 · V10 · Поиск адреса -->
<html lang="ru">
<head>
<meta charset="utf-8">
<title>Блок 3 V10</title>
</head>
<body>
<div data-kp-package style="display:none;font:15px/1.5 -apple-system,'Segoe UI',Roboto,Arial,sans-serif;background:#f5f6f8;color:#1f2328;padding:28px 32px;border-radius:12px;max-width:720px;margin:24px auto">
<div style="font-size:20px;font-weight:600;margin-bottom:8px">Блок 3 V10 — установочный пакет</div>
<p style="margin:6px 0">Вставляй <b>всё содержимое этого файла</b> в HTML-блок с заголовком «Блок 3 · Поиск адреса» — целиком, вместо старого скрипта.</p>
<p style="margin:6px 0"><b>Что меняется:</b> пункты списка — короткие («город, улица»), в поле по клику — полный адрес; выделение всегда одно (мышь и стрелки); кнопка поиска всегда «лупа», повторный клик в поле очищает строку, браузерная подсказка автозаполнения в поле отключена; <b>ширина панели — по ширине поля, высота — 10 строк</b> (дальше прокрутка внутри панели; выше свободного места окна панель не растёт); пунктов выводится столько, сколько отдаёт Яндекс (просим максимум — 20, больше сервис не возвращает).</p>
<p style="margin:6px 0;color:#57606a">Эта подсказка видна только в превью и на живой странице не отображается.</p>
</div>
<script>
if(/(^|\.)e2b\.app$/.test(location.hostname)){var n=document.querySelector('[data-kp-package]');if(n)n.style.display='block';}
</script>
<script>
(()=>{
 function init(){
 const root=document.querySelector('.kp-co-address-search'),popup=document.querySelector('[data-tooltip-hook="#zeropopup_map"]');if(!root||!popup||root.dataset.kpSuggest)return;root.dataset.kpSuggest='1';
 const api=document.querySelector('.kp-co-map')?.getAttribute('data-field-map-apikey-value');
 const menu=document.createElement('div');menu.className='kp-suggest';menu.hidden=true;document.body.append(menu);
 for(const [attr,prop] of [['icon','--kp-lens'],['iconhover','--kp-cross']]){
 const url=root.getAttribute('data-field-form_btn_'+attr+'-value');if(url&&url.startsWith('https://'))root.style.setProperty(prop,'url('+JSON.stringify(url)+')');}
 // V4: убран режим «Очистить» — кнопка всегда «лупа».
 // Повторный фокус в поле ввода очищает строку (весь набранный/выбранный адрес исчезает).
 // V5: пункт списка — короткая форма «Subtitle, Title» (как на Яндекс Картах); в поле по клику — полный formatted_address. Панель ×1.25 ширины поля.
 // V6: выделение всегда одно — kp-current ставят и стрелки, и мышь (pointerover переносит класс).
 // V7: потолка высоты у панели нет — тянется до края окна; прокрутка внутри только если весь список не помещается в свободное место.
 // V8: число пунктов не ограничиваем — в запросе просим максимум (results=20; пробами: сервис отдаёт до 20, запрос 50 тоже даёт 20) и выводим все полученные результаты.
 // V9: ширина панели — по ширине поля; видимая высота — 10 строк (высота строки меряется по первой строке), дальше прокрутка внутри; выше свободного места окна панель не растёт.
 // V10: полю поиска запрещаем браузерную подсказку автозаполнения (autocomplete=off, и форме целиком) — без этого браузер подмешивает ранее введённые значения со страницы поверх нашего списка.
 let timer,id=0,field,idx=-1,controller;
 function close(){clearTimeout(timer);controller?.abort();id++;idx=-1;menu.hidden=true;menu.replaceChildren()}
 function noBrowserHints(inp){if(!inp)return;inp.setAttribute('autocomplete','off');inp.setAttribute('autocorrect','off');inp.setAttribute('autocapitalize','off');inp.setAttribute('spellcheck','false');inp.setAttribute('data-lpignore','true');inp.setAttribute('data-1p-ignore','true');inp.closest('form')?.setAttribute('autocomplete','off');}
 noBrowserHints(root.querySelector?.('input.t-input'));
 root.addEventListener('focusin',e=>{
 const i=e.target;if(!i||!i.matches('input.t-input'))return;
 field=i;noBrowserHints(i);if(i.value){i.value='';i.dispatchEvent(new Event('input',{bubbles:true}));}
 },true);
 root.addEventListener('kp-searching',()=>close());
 function place(){if(!field||menu.hidden)return;const r=root.getBoundingClientRect(),v=window.visualViewport,bottom=(v?.height||innerHeight)+(v?.offsetTop||0),up=bottom-r.bottom<120&&r.top>160,avail=up?r.top-12:bottom-r.bottom-10,rowH=menu.querySelectorAll('button')[0]?.getBoundingClientRect().height||45;Object.assign(menu.style,{left:Math.max(6,r.left)+'px',width:Math.min(innerWidth-r.left-8,r.width)+'px',top:up?'auto':r.bottom+4+'px',bottom:up?innerHeight-r.top+4+'px':'auto',maxHeight:Math.max(70,Math.min(avail,rowH*10))+'px'})}
 function row(text,action){const b=document.createElement('button');b.type='button';b.textContent=text;b.disabled=!action;b.onclick=action;menu.append(b);menu.hidden=false;place()}
 root.addEventListener('input',e=>{if(!e.target.matches('input.t-input'))return;close();field=e.target;noBrowserHints(field);const q=field.value.trim(),seq=id;if(q.length<3)return;
 timer=setTimeout(async()=>{try{if(!api)throw Error();controller=new AbortController();const p=new URLSearchParams({apikey:api,text:q,lang:'ru_RU',results:20,types:'geo',print_address:1});const map=document.querySelector('.kp-co-map .t-map')?.tildaMap?.map;
 if(map){const [[s,w],[n,e]]=map.getBounds();if(e>w)p.set('bbox',`${w},${s}~${e},${n}`);p.set('ll',map.getCenter().slice().reverse().join(','));}
 const res=await fetch('https://suggest-maps.yandex.ru/v1/suggest?'+p,{signal:controller.signal});if(!res.ok)throw Error();const data=await res.json();if(seq!==id)return;
 for(const it of data.results||[]){const full=it.address?.formatted_address||'',s=it.subtitle?.text||'',t=it.title?.text||'';let text=s&&t&&s.toLowerCase().includes(t.toLowerCase())?s:[s,t].filter(Boolean).join(', ');if(!text||text.length>full.length)text=full||text;if(!text)continue;row(text,()=>{field.value=full||text;close();field.blur();root.dispatchEvent(new CustomEvent('kp-address'))})}
 }catch{if(seq===id)row('Подсказки недоступны. Введите адрес и нажмите на лупу.',null)}},350)});
 menu.addEventListener('pointerover',e=>{const b=e.target.closest?e.target.closest('button'):null;if(!b||b.disabled||menu.hidden)return;const rows=[...menu.querySelectorAll('button:not(:disabled)')];idx=rows.indexOf(b);if(idx<0)return;rows.forEach((x,i)=>x.classList.toggle('kp-current',i===idx))});
 document.addEventListener('keydown',e=>{if(menu.hidden||e.target!==field)return;if(e.key==='Escape'){close();return}const rows=menu.querySelectorAll('button:not(:disabled)');if(!rows.length)return;if(e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();rows[Math.max(0,idx)].click();return}if(!['ArrowDown','ArrowUp'].includes(e.key))return;e.preventDefault();idx=(idx+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length;rows.forEach((b,i)=>b.classList.toggle('kp-current',i===idx));rows[idx].scrollIntoView({block:'nearest'})},true);
 document.addEventListener('pointerdown',e=>{if(e.target!==field&&!menu.contains(e.target))close()},true);new MutationObserver(()=>{noBrowserHints(root.querySelector?.('input.t-input'));if(!popup.classList.contains('t-popup_show'))close()}).observe(popup,{attributes:true,attributeFilter:['class']});window.addEventListener('resize',place);window.addEventListener('scroll',place,true);window.visualViewport?.addEventListener('resize',place);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
</script>
</body>
</html>
