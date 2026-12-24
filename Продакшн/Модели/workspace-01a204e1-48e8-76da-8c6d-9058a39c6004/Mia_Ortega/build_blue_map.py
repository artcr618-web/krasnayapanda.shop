import base64, os

HERE = os.path.dirname(os.path.abspath(__file__))
base = os.path.join(HERE, 'blue_dress_map')

SHOTS = [
    ('01_full_front.jpg', '01', 'Полный рост · фас',
     'Два слоя: сетка-«болеро» вшита в платье, под ней атласный корсаж. Пояса нет.'),
    ('02_full_back_no_train.jpg', '02', 'Спина · без шлейфа',
     'Пуговка у горловины, сетка свисает спокойно, сквозь неё видна шнуровка нижнего корсажа.'),
    ('03_full_back_with_train.jpg', '03', 'Спина · со шлейфом',
     'Шлейф из-под рук одним полотном: закрывает спину и ложится позади мягким низким веером.'),
    ('04_mid_three_quarter.jpg', '04', 'Три четверти',
     'Посадка корсажа и вшитой сетки, юбка идёт сразу от талии.'),
    ('05_detail_back.jpg', '05', 'Деталь · спинка',
     'Крупно оба слоя: пуговка на сетке сверху, шнуровка атласного корсажа под ней.'),
]

CANON = [
    ('Силуэт', 'Бальное платье в пол, чуть велико на её тонкой фигуре — сидит свободно, не облегает.'),
    ('Фигура', 'Астеничная: узкие плечи, тонкие руки, плоский живот, узкая талия, тонкие ноги.'),
    ('Конструкция', 'Два слоя. Основа — атласное платье. Сверху сетка-«болеро»: вшита в платье и в юбку, как вшитое болеро, не отдельная вещь.'),
    ('Нижний слой', 'Атласный корсаж с вертикальными швами. По центру спинки шнуровка, затянута плотно, идёт до талии.'),
    ('Шнуровка', 'Сплошной атлас за шнуровкой — кожа не видна. Спереди шнуровки нет, там гладкий корсаж.'),
    ('Верхний слой', 'Прозрачная сетка с блёстками: плечи, спина, длинные рукава до запястья. Сквозь неё нижний корсаж виден мягко, как сквозь дымку.'),
    ('Застёжка', 'Одна круглая пуговичка в цвет на узкой планке у горловины сзади. Сетка сходится ровно и свисает спокойно, верх не расходится.'),
    ('Талия', 'Пояса НЕТ ни спереди, ни сзади. Корсаж переходит в юбку обычным тонким швом.'),
    ('Юбка', 'Тюль с серебряными глиттерными волнами, чуть длиннее нужного — подол собирается у пола.'),
    ('Шлейф', 'Съёмный, одно полотно. Крепится под мышками, идёт от талии вниз по спине и ложится позади мягким низким веером примерно на длину юбки.'),
    ('Образ', 'Романтичный, нежный — по типу Эльзы: лёгкость, прохладные тона, мягкий свет.'),
]

def b64(p):
    with open(p, 'rb') as f:
        return base64.b64encode(f.read()).decode()

cards = []
for f, num, title, desc in SHOTS:
    p = os.path.join(base, f)
    if not os.path.exists(p):
        continue
    src = 'data:image/jpeg;base64,' + b64(p)
    cards.append(f'''
  <figure class="card">
    <a class="shot" href="{src}" data-cap="{num} · {title}">
      <img src="{src}" alt="{title}" loading="lazy">
    </a>
    <figcaption><span class="n">{num}</span><span class="t">{title}</span><span class="d">{desc}</span></figcaption>
  </figure>''')

body = ''.join(cards)
rows = ''.join(f'<tr><th>{k}</th><td>{v}</td></tr>' for k, v in CANON)

HTML = f'''<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Мия Ортега — карта голубого платья</title>
<style>
  *,*::before,*::after {{ box-sizing:border-box; }}
  html, body {{ margin:0; padding:0; background:#f4f5f7; }}
  body {{ font-family:"Helvetica Neue",Helvetica,Arial,sans-serif; color:#1d2126;
          -webkit-font-smoothing:antialiased; }}
  .wrap {{ max-width:1540px; margin:0 auto; padding:56px 40px 40px; }}
  .kicker {{ font-size:11px; letter-spacing:.34em; text-transform:uppercase; color:#8a94a3; margin:0 0 16px; }}
  h1 {{ font-size:clamp(28px,3.6vw,48px); font-weight:300; letter-spacing:-.02em; margin:0 0 12px; line-height:1.05; }}
  .sub {{ font-size:13px; color:#5d6875; letter-spacing:.05em; margin:0 0 8px; max-width:940px; line-height:1.75; }}
  .spec {{ display:flex; flex-wrap:wrap; gap:10px; margin:22px 0 0; }}
  .chip {{ font-size:11px; letter-spacing:.12em; text-transform:uppercase; color:#3c4553;
           border:1px solid #ccd3dc; padding:7px 12px; background:#fff; }}
  h2 {{ font-size:12px; letter-spacing:.26em; text-transform:uppercase; color:#8a94a3;
        font-weight:500; margin:52px 0 16px; }}
  table {{ width:100%; max-width:940px; border-collapse:collapse; background:#fff; }}
  th {{ text-align:left; font-weight:500; font-size:11.5px; letter-spacing:.14em;
        text-transform:uppercase; color:#8a94a3; padding:14px 18px; width:170px;
        border-bottom:1px solid #e6eaef; vertical-align:top; }}
  td {{ font-size:13px; line-height:1.7; color:#2b333d; padding:14px 18px;
        border-bottom:1px solid #e6eaef; }}
  tr:last-child th, tr:last-child td {{ border-bottom:0; }}
  .grid {{ display:grid; grid-template-columns:repeat(3,1fr); gap:22px; margin:0; }}
  .card {{ margin:0; }}
  .shot {{ display:block; cursor:zoom-in; line-height:0; background:#fff; }}
  .shot img {{ display:block; width:100%; height:auto; transition:opacity .15s ease; }}
  .shot:hover img {{ opacity:.9; }}
  figcaption {{ padding:13px 2px 0; display:flex; flex-direction:column; gap:6px; }}
  .n {{ font-size:10.5px; letter-spacing:.22em; color:#9aa4b2; }}
  .t {{ font-size:13px; color:#1d2126; font-weight:500; }}
  .d {{ font-size:11.5px; color:#5d6875; line-height:1.65; }}
  @media (max-width:1000px) {{ .grid {{ grid-template-columns:repeat(2,1fr); }} }}
  @media (max-width:620px) {{
    .wrap {{ padding:34px 18px 18px; }} .grid {{ grid-template-columns:1fr; }}
    th {{ width:118px; }}
  }}
  #lb {{ position:fixed; inset:0; display:none; align-items:center; justify-content:center;
         background:rgba(10,12,15,.94); z-index:99; cursor:zoom-out; padding:32px; }}
  #lb.on {{ display:flex; }}
  #lb img {{ max-width:100%; max-height:calc(100vh - 96px); width:auto; height:auto;
             object-fit:contain; box-shadow:0 20px 60px rgba(0,0,0,.5); }}
  #cap {{ position:fixed; left:0; right:0; bottom:26px; text-align:center; font-size:11.5px;
          letter-spacing:.22em; text-transform:uppercase; color:#9aa4b2; pointer-events:none; display:none; }}
  #cap.on {{ display:block; }}
  #x {{ position:fixed; top:18px; right:22px; width:40px; height:40px; border:0; padding:0;
        background:transparent; color:#dfe4ea; font-size:26px; line-height:1; cursor:pointer; }}
</style>
</head>
<body>
<div class="wrap">
  <p class="kicker">Dress map · Two layers · No belt</p>
  <h1>Карта голубого платья</h1>
  <p class="sub"><b>Мия Ортега · 10 лет · астеничная фигура</b></p>
  <p class="sub">Конструкция простая, детское платье из двух слоёв. Основа — атласное платье с корсажем на шнуровке. Сверху вшитая сетка-«болеро» с длинными рукавами и застёжкой на одну пуговичку у горловины. Сетка прозрачная, поэтому нижний корсаж виден сквозь неё. Пояса нет. Шлейф съёмный, одно полотно.</p>
  <div class="spec">
    <span class="chip">пудрово-голубой атлас</span>
    <span class="chip">сетка с блёстками</span>
    <span class="chip">пуговичка + шнуровка</span>
    <span class="chip">без пояса</span>
  </div>

  <h2>Канон костюма</h2>
  <table>{rows}</table>

  <h2>Кадры</h2>
  <div class="grid">{body}
  </div>
</div>

<div id="lb"><img alt=""><button id="x" aria-label="Закрыть">&times;</button></div>
<div id="cap"></div>
<script>
  (function () {{
    var lb = document.getElementById('lb'),
        big = lb.querySelector('img'),
        cap = document.getElementById('cap'),
        x = document.getElementById('x');
    function open(href, label) {{
      big.src = href; cap.textContent = label || '';
      cap.classList.add('on'); lb.classList.add('on');
      document.body.style.overflow = 'hidden';
    }}
    function close() {{
      lb.classList.remove('on'); cap.classList.remove('on');
      big.removeAttribute('src'); cap.textContent = '';
      document.body.style.overflow = '';
    }}
    document.querySelectorAll('a.shot').forEach(function (a) {{
      a.addEventListener('click', function (e) {{
        e.preventDefault(); open(a.getAttribute('href'), a.getAttribute('data-cap'));
      }});
    }});
    lb.addEventListener('click', function (e) {{ if (e.target !== x) close(); }});
    x.addEventListener('click', close);
    document.addEventListener('keydown', function (e) {{ if (e.key === 'Escape') close(); }});
  }})();
</script>
</body></html>'''

out = os.path.join(HERE, 'Mia_Ortega_blue_dress_map.html')
with open(out, 'w') as f:
    f.write(HTML)
print('written', out, round(os.path.getsize(out) / 1e6, 2), 'MB')
