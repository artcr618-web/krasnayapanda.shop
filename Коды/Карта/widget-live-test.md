# Тестовый HTML: выпадающий список как сейчас на сайте (живой код Блок 3 V4 + Блок 4 V4.3, с поправками)

Код взят из живых блоков страницы оформления: отрисовка — Блок 3 V4, стили — §4.7 Блока 4 V4.3. Поправки: ширина списка — всегда по ширине поля, в том числе на узких экранах; прокрутки нет — панель тянется до края экрана по мере добавления пунктов, прокрутка только если список не помещается целиком; скругление углов панели 5px; тень панели: цвет #000000, непрозрачность 5%, смещение 10px/10px, размытие 30px; выделение и разделители между пунктами — #F3F3F4.

```html
<!doctype html>
<meta charset="utf-8">
<title>Тестовый HTML: выпадающий список как сейчас на сайте</title>
<style>
  body{margin:0;font:16px/1.45 system-ui,Arial,sans-serif;background:#f3f1ec;color:#222}
  .wrap{max-width:560px;margin:40px auto;padding:0 16px}
  h1{font-size:20px;margin:0 0 6px}
  .sub{color:#666;font-size:14px;margin:0 0 18px}
  .field{width:320px;box-sizing:border-box;border:1px solid #c9c2b2;border-radius:10px;background:#fff;padding:12px 16px;font:15px Arial,sans-serif;color:#222;outline:none}
  .field:focus{border-color:#8a8271}
  .picked{margin-top:18px;font-size:14px;color:#555;min-height:21px}
  .foot{font-size:13px;color:#888;margin-top:26px;line-height:1.5}
  /* === живой код: Блок 4 V4.3, §4.7 (дословно) === */
  .kp-suggest{position:fixed;z-index:2147483646;overflow-y:auto;overflow-x:hidden;background:#fff;color:#222;border-radius:5px;box-shadow:10px 10px 30px rgba(0,0,0,.05);font:15px Arial;overscroll-behavior:contain}
  .kp-suggest button{display:block;width:100%;box-sizing:border-box;white-space:normal;overflow-wrap:anywhere;text-align:left;background:white;color:#222;border:none;border-bottom:1px solid #F3F3F4;padding:13px;cursor:pointer;font:inherit}
  .kp-suggest button:hover,.kp-suggest button.kp-current{background:#F3F3F4}
</style>
<div class="wrap">
  <h1>Тестовый HTML: выпадающий список как сейчас на сайте</h1>
  <p class="sub">Код взят дословно из живых блоков: отрисовка — Блок 3 V4, стили — §4.7 Блока 4 V4.3. Поле предзаполнено «пале», список открыт сразу, первый пункт подсвечен для наглядности. Наберите «Иваново» или «Москва» — список перерисуется так же, как сейчас.</p>
  <input id="addr" class="field" type="text" value="пале" placeholder="Адрес" autocomplete="off">
  <div id="menu" class="kp-suggest" hidden></div>
  <div class="picked" id="picked">Пока ничего не выбрано.</div>
  <p class="foot">Поправки к живому коду: ширина списка — всегда по ширине поля, в том числе на узких экранах; прокрутки нет — панель тянется до края экрана по мере добавления пунктов, прокрутка только если список не помещается целиком; скругление углов панели 5px; тень панели: цвет #000000, непрозрачность 5%, смещение 10px/10px, размытие 30px. Остальное как сейчас: пункт — formatted_address целиком, разделитель и выделение #F3F3F4 при наведении и стрелками. Данные пунктов в тесте подменены примерами.</p>
</div>
<script>
const input = document.getElementById('addr'), menu = document.getElementById('menu'), picked = document.getElementById('picked');
const DATA = [
  { q: 'пале', items: [
    'Палестина',
    'Ивановская область, посёлок Палех',
    'Россия, г. Москва, Палехская улица, дом 21, 119296',
    'Россия, г. Москва, Палехская улица, дом 11, 119296',
    'Россия, г. Москва, Палехская улица, дом 128к1, 119296',
    'Россия, Ивановская обл., Иваново, Лежневская улица, дом 160А, 153000',
  ]},
  { q: 'иваново', items: [
    'Россия, Ивановская обл., Иваново, Лежневская улица, дом 160А, 153000',
    'Россия, Ивановская обл., Иваново, Лежневская улица, дом 118, 153000',
    'Россия, Ивановская обл., Иваново, проспект Строителей, дом 35, 153000',
    'Россия, Ивановская обл., Иваново, улица Громобоя, дом 54, 153020',
  ]},
  { q: 'москва', items: [
    'Россия, г. Москва, Палехская улица, дом 11, 119296',
    'Россия, г. Москва, Палехская улица, дом 21, 119296',
    'Россия, г. Москва, Тверская улица, дом 1, 125009',
  ]},
];
function findItems(q) {
  q = q.toLowerCase();
  const d = DATA.find(d => q.includes(d.q) || d.q.includes(q));
  return d ? d.items : [];
}
let timer, id = 0, idx = -1;
function close() { clearTimeout(timer); id++; idx = -1; menu.hidden = true; menu.replaceChildren(); }
function place() {
  if (menu.hidden) return;
  const r = input.getBoundingClientRect(), v = window.visualViewport;
  const bottom = (v?.height || innerHeight) + (v?.offsetTop || 0);
  const up = bottom - r.bottom < 120 && r.top > 160;
  Object.assign(menu.style, {
    left: Math.max(6, r.left) + 'px',
    width: Math.min(innerWidth - r.left - 8, r.width) + 'px',
    top: up ? 'auto' : r.bottom + 4 + 'px',
    bottom: up ? innerHeight - r.top + 4 + 'px' : 'auto',
    maxHeight: Math.max(70, up ? r.top - 12 : bottom - r.bottom - 10) + 'px'
  });
}
function row(text) {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = text; b.disabled = false;
  b.onclick = () => { input.value = text; picked.textContent = 'Выбрано: ' + text; close(); input.blur(); };
  menu.append(b); menu.hidden = false; place();
}
input.addEventListener('focusin', () => { if (input.value) input.value = ''; });
input.addEventListener('input', () => {
  close(); const q = input.value.trim(), seq = id; if (q.length < 3) return;
  timer = setTimeout(() => {
    if (seq !== id) return;
    const items = findItems(q);
    if (!items.length) return row('Подсказки недоступны. Введите «пале», «Иваново» или «Москва».');
    for (const text of items) row(text);
  }, 350);
});
document.addEventListener('keydown', e => {
  if (menu.hidden || e.target !== input) return;
  if (e.key === 'Escape') { close(); return; }
  const rows = menu.querySelectorAll('button:not(:disabled)');
  if (!rows.length) return;
  if (e.key === 'Enter') { e.preventDefault(); rows[Math.max(0, idx)].click(); return; }
  if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
  e.preventDefault();
  idx = (idx + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
  rows.forEach((b, i) => b.classList.toggle('kp-current', i === idx));
  rows[idx].scrollIntoView({ block: 'nearest' });
});
document.addEventListener('pointerdown', e => { if (e.target !== input && !menu.contains(e.target)) close(); });
window.addEventListener('resize', place); window.addEventListener('scroll', place, true);
if (window.visualViewport) window.visualViewport.addEventListener('resize', place);
// тест: при открытии сразу показываем список по предзаполненному запросу
window.addEventListener('load', () => {
  input.dispatchEvent(new Event('input'));
  setTimeout(() => {
    const f = menu.querySelector('button:not(:disabled)');
    if (f && !menu.hidden) { f.classList.toggle('kp-current', true); idx = 0; }
  }, 600);
});
</script>
```
