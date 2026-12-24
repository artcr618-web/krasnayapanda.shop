import base64, os

HERE = os.path.dirname(os.path.abspath(__file__))
base = os.path.join(HERE, 'lookbook')

LOOKS = [
    ('01_street_athleisure.jpg', '01', 'Стрит · athleisure',
     'Оверсайз-худи и багги-джоггеры в песке, чанки-кроссовки, наушники, спортивный шейкер.'),
    ('02_denim_y2k.jpg', '02', 'Деним · Y2K',
     'Багги-джинсы с низкой посадкой, кроп-топ, короткая джинсовка, кроссовки, мини-сумка, кольца.'),
    ('03_cocktail.jpg', '03', 'Коктейль',
     'Атласное изумрудное платье с плиссировкой и тонкими бретелями, плотные колготки, лакированные Мэри-Джейн.'),
    ('04_school_jk.jpg', '04', 'Школа · JK',
     'Морской воротник с платком-треугольником, синяя плиссированная юбка, гольфы, лоферы, рюкзак.'),
    ('05_suit.jpg', '05', 'Костюм',
     'Серый двубортный костюм с широкими брюками, белый топ, чанки, кожаная сумка, серьги-кольца.'),
    ('06_school_tracksuit.jpg', '06', 'Школа · спортивная форма',
     'Синий спортивный костюм-тройка с лампасами, оверсайз-посадка, кроссовки.'),
    ('07_winter_jacket.jpg', '07', 'Зима',
     'Стеганый пуховик в лесу, объёмный шарф, вязаная шапка-бини, серые джинсы, тяжёлые ботинки.'),
]

def b64(p):
    with open(p, 'rb') as f:
        return base64.b64encode(f.read()).decode()

cards = []
for f, num, title, desc in LOOKS:
    p = os.path.join(base, f)
    if not os.path.exists(p):
        continue
    src = 'data:image/jpeg;base64,' + b64(p)
    cards.append(f'''
  <figure class="look">
    <a class="shot" href="{src}" data-cap="{num} · {title}">
      <img src="{src}" alt="{title}" loading="lazy">
    </a>
    <figcaption>
      <span class="n">{num}</span>
      <span class="t">{title}</span>
      <span class="d">{desc}</span>
    </figcaption>
  </figure>''')

body = ''.join(cards)

HTML = f'''<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Мия Ортега — лукбук</title>
<style>
  *,*::before,*::after {{ box-sizing:border-box; }}
  html, body {{ margin:0; padding:0; background:#0e0e0f; }}
  body {{ font-family:"Helvetica Neue",Helvetica,Arial,sans-serif; color:#e8e6e2;
          -webkit-font-smoothing:antialiased; }}
  .wrap {{ max-width:1540px; margin:0 auto; padding:56px 40px 40px; }}
  .kicker {{ font-size:11px; letter-spacing:.34em; text-transform:uppercase; color:#8b8b8f; margin:0 0 16px; }}
  h1 {{ font-size:clamp(28px,3.6vw,48px); font-weight:300; letter-spacing:-.02em; margin:0 0 12px; line-height:1.05; }}
  .sub {{ font-size:13px; color:#8f8f93; letter-spacing:.05em; margin:0 0 8px; max-width:900px; line-height:1.7; }}
  .grid {{ display:grid; grid-template-columns:repeat(4,1fr); gap:22px; max-width:1540px; margin:38px auto 0; padding:0 40px 60px; }}
  .look {{ margin:0; }}
  .shot {{ display:block; cursor:zoom-in; line-height:0; }}
  .shot img {{ display:block; width:100%; height:auto; transition:opacity .15s ease; }}
  .shot:hover img {{ opacity:.9; }}
  figcaption {{ padding:13px 2px 0; display:flex; flex-direction:column; gap:6px; }}
  .n {{ font-size:10.5px; letter-spacing:.22em; color:#6f6f74; }}
  .t {{ font-size:13px; color:#e8e6e2; font-weight:500; letter-spacing:.02em; }}
  .d {{ font-size:11.5px; color:#8f8f93; line-height:1.65; }}
  @media (max-width:1200px) {{ .grid {{ grid-template-columns:repeat(3,1fr); }} }}
  @media (max-width:860px) {{ .grid {{ grid-template-columns:repeat(2,1fr); }} }}
  @media (max-width:560px) {{
    .wrap {{ padding:34px 18px 18px; }} .grid {{ grid-template-columns:1fr; padding:0 18px 40px; }}
  }}
  #lb {{ position:fixed; inset:0; display:none; align-items:center; justify-content:center;
         background:rgba(8,8,9,.94); z-index:99; cursor:zoom-out; padding:32px; }}
  #lb.on {{ display:flex; }}
  #lb img {{ max-width:100%; max-height:calc(100vh - 96px); width:auto; height:auto;
             object-fit:contain; box-shadow:0 20px 60px rgba(0,0,0,.6); }}
  #cap {{ position:fixed; left:0; right:0; bottom:26px; text-align:center; font-size:11.5px;
          letter-spacing:.22em; text-transform:uppercase; color:#8b8b8f; pointer-events:none; display:none; }}
  #cap.on {{ display:block; }}
  #x {{ position:fixed; top:18px; right:22px; width:40px; height:40px; border:0; padding:0;
        background:transparent; color:#d6d4d0; font-size:26px; line-height:1; cursor:pointer; }}
</style>
</head>
<body>
<div class="wrap">
  <p class="kicker">Lookbook · Mia Ortega</p>
  <h1>Мия Ортега</h1>
  <p class="sub"><b>10 лет · 140 см · худощавое модельное телосложение</b></p>
  <p class="sub">Семь образов по трендам детской моды 2026: оверсайз и athleisure, багги-деним, коктейльный выход, школьная классика в двух подачах, брючный костюм и зимний стрит.</p>
</div>
<div class="grid">{body}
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

out = os.path.join(HERE, 'Mia_Ortega_lookbook.html')
with open(out, 'w') as f:
    f.write(HTML)
print('written', out, round(os.path.getsize(out) / 1e6, 2), 'MB')
