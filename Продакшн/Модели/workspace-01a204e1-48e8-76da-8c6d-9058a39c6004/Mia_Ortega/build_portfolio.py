import base64, os

HERE = os.path.dirname(os.path.abspath(__file__))

def b64(p):
    with open(p, 'rb') as f:
        return base64.b64encode(f.read()).decode()

def shot(folder, fname, cap, aspect='portrait'):
    p = os.path.join(HERE, folder, fname)
    if not os.path.exists(p):
        return None
    src = 'data:image/jpeg;base64,' + b64(p)
    return f'<a class="shot" href="{src}" data-cap="{cap}"><img src="{src}" alt="{cap}" loading="lazy"></a>'

# ---------- SECTION 1: character sheet (hero + rows) ----------
SHEET_ROWS = [
    ('frames', [
        ('01_full_front.jpg', '01 · Полный рост · фронт'),
        ('02_full_threequarter.jpg', '02 · Полный рост · три четверти'),
        ('03_full_profile.jpg', '03 · Полный рост · профиль'),
        ('04_full_back.jpg', '04 · Полный рост · спина'),
    ]),
    ('frames', [
        ('05_face_front.jpg', '05 · Лицо · фронт'),
        ('06_face_threequarter.jpg', '06 · Лицо · три четверти'),
        ('07_face_profile.jpg', '07 · Лицо · профиль'),
        ('08_face_back.jpg', '08 · Лицо · затылок'),
    ]),
    ('frames', [
        ('09_emotion_smile.jpg', '09 · Улыбка'),
        ('10_emotion_sad.jpg', '10 · Грусть'),
        ('11_emotion_anger.jpg', '11 · Гнев'),
    ]),
]

SHEET2_ROWS = [
    ('frames2', [
        ('01_emotion_confident.jpg', 'Уверенная'),
        ('02_three_quarter.jpg', 'Три четверти'),
        ('03_profile.jpg', 'Профиль'),
    ]),
    ('frames2', [
        ('04_emotion_thoughtful.jpg', 'Задумчивая'),
        ('05_emotion_sad.jpg', 'Грусть'),
        ('06_back.jpg', 'Спина'),
    ]),
]

SHEET3_ROWS = [
    ('frames3', [
        ('01_full_front.jpg', 'Рост · фронт'),
        ('02_full_threequarter.jpg', 'Рост · три четверти'),
        ('03_full_profile.jpg', 'Рост · профиль'),
        ('04_full_back.jpg', 'Рост · спина'),
    ]),
    ('frames3', [
        ('05_face_front.jpg', 'Лицо · фронт'),
        ('06_face_threequarter.jpg', 'Лицо · три четверти'),
        ('07_face_profile.jpg', 'Лицо · профиль'),
        ('08_face_back.jpg', 'Затылок'),
    ]),
]

LOOKS = [
    ('01_street_athleisure.jpg', 'Стрит · athleisure', 'Оверсайз-худи и багги-джоггеры, чанки, наушники, шейкер.'),
    ('02_denim_y2k.jpg', 'Деним · Y2K', 'Багги-джинсы, кроп-топ, короткая джинсовка, кольца.'),
    ('03_cocktail.jpg', 'Коктейль', 'Изумрудный атлас, плиссировка, лакированные Мэри-Джейн.'),
    ('04_school_jk.jpg', 'Школа · JK', 'Морской воротник, платок-треугольник, плиссировка, гольфы, лоферы.'),
    ('05_suit.jpg', 'Костюм', 'Серый двубортный, широкие брюки, чанки, серьги-кольца.'),
    ('06_school_tracksuit.jpg', 'Школа · спортивная форма', 'Синий спортивный костюм с лампасами, оверсайз-посадка.'),
    ('07_winter_jacket.jpg', 'Зима', 'Стеганый пуховик, объёмный шарф, шапка-бини, ботинки.'),
]

SOCIAL = [
    ('01_mirror_selfie.jpg', 'Зеркалка в комнате', 'Тёплая гирлянда, полки, постеры.'),
    ('07_phone_portrait.jpg', 'Селфи крупным планом', 'Оранжевое худи, наушники, подбородок на руке.'),
    ('03_cafe_friends.jpg', 'Кафе на улице', 'Солнечный день, ледяной напиток, смех.'),
    ('04_top_down_flatlay.jpg', 'Съёмка сверху', 'Пастельный ковёр, журнал, наушники.'),
    ('02_neon_night.jpg', 'Ночной город', 'Неон, мокрый асфальт, отражения.'),
    ('06_park_laugh.jpg', 'Парк, случайный кадр', 'Лаймовая ветровка, движение, солнце.'),
    ('05_golden_hour.jpg', 'Золотой час', 'Контровой свет в кудрях, город на фоне.'),
]

def row(folder, items, cls='r4'):
    out = []
    for fname, cap in items:
        s = shot(folder, fname, cap)
        if s:
            out.append(s)
    return f'<div class="row {cls}">' + ''.join(out) + '</div>'

def look_cards():
    out = []
    for fname, title, desc in LOOKS:
        p = os.path.join(HERE, 'lookbook', fname)
        if not os.path.exists(p):
            continue
        src = 'data:image/jpeg;base64,' + b64(p)
        out.append(f'''<figure class="card">
  <a class="shot" href="{src}" data-cap="{title}"><img src="{src}" alt="{title}" loading="lazy"></a>
  <figcaption><span class="t">{title}</span><span class="d">{desc}</span></figcaption>
</figure>''')
    return ''.join(out)

def social_cards():
    out = []
    for fname, title, desc in SOCIAL:
        p = os.path.join(HERE, 'social', fname)
        if not os.path.exists(p):
            continue
        src = 'data:image/jpeg;base64,' + b64(p)
        out.append(f'''<figure class="card">
  <a class="shot" href="{src}" data-cap="{title}"><img src="{src}" alt="{title}" loading="lazy"></a>
  <figcaption><span class="t">{title}</span><span class="d">{desc}</span></figcaption>
</figure>''')
    return ''.join(out)

sheet_rows = ''.join(row(f, i) for f, i in SHEET_ROWS)
sheet2_rows = ''.join(row(f, i, 'r3') for f, i in SHEET2_ROWS)
sheet3_rows = ''.join(row(f, i) for f, i in SHEET3_ROWS)
hero = shot('frames', '05_face_front.jpg', '01 · Лицо · фронт')

HTML = f'''<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Мия Ортега — портфолио</title>
<style>
  *,*::before,*::after {{ box-sizing:border-box; }}
  html, body {{ margin:0; padding:0; background:#0e0e0f; }}
  body {{ font-family:"Helvetica Neue",Helvetica,Arial,sans-serif; color:#e8e6e2;
          -webkit-font-smoothing:antialiased; }}
  .wrap {{ max-width:1540px; margin:0 auto; padding:56px 40px 24px; }}
  .kicker {{ font-size:11px; letter-spacing:.34em; text-transform:uppercase; color:#8b8b8f; margin:0 0 16px; }}
  h1 {{ font-size:clamp(30px,4vw,56px); font-weight:300; letter-spacing:-.02em; margin:0 0 14px; line-height:1.02; }}
  .sub {{ font-size:13px; color:#8f8f93; letter-spacing:.05em; margin:0 0 6px; max-width:900px; line-height:1.75; }}
  h2 {{ font-size:11px; font-weight:600; letter-spacing:.30em; text-transform:uppercase;
        color:#d6d4d0; margin:0 0 20px; padding-bottom:12px; border-bottom:1px solid #232325; }}
  .params {{ display:grid; grid-template-columns:repeat(4,1fr); gap:22px 34px; margin:0 0 46px; }}
  .p .k {{ font-size:10px; letter-spacing:.22em; text-transform:uppercase; color:#6f6f74; margin:0 0 6px; }}
  .p .v {{ font-size:13.5px; color:#dcdad6; line-height:1.55; margin:0; }}
  .cols {{ display:grid; grid-template-columns:1fr 1fr; gap:44px; margin:0 0 46px; }}
  .text p {{ font-size:13.5px; line-height:1.85; color:#b6b4b0; margin:0 0 15px; }}
  .text p b {{ color:#e8e6e2; font-weight:500; }}
  .text p:last-child {{ margin-bottom:0; }}

  .hero {{ display:grid; grid-template-columns:340px 1fr; gap:36px; align-items:start; margin:0 0 52px; }}
  .hero .shot img {{ display:block; width:100%; height:auto; }}
  .hero-copy p {{ font-size:13.5px; line-height:1.85; color:#b6b4b0; margin:0 0 15px; }}
  .hero-copy p b {{ color:#e8e6e2; font-weight:500; }}

  section {{ max-width:1540px; margin:0 auto 60px; padding:0 40px; }}
  .sec {{ display:flex; align-items:baseline; gap:16px; margin:0 0 22px;
          border-bottom:1px solid #232325; padding-bottom:12px; }}
  .sec h2 {{ border:0; padding:0; margin:0; }}
  .sec span {{ font-size:11.5px; color:#6f6f74; letter-spacing:.06em; }}

  .row {{ display:grid; gap:12px; margin:0 0 12px; }}
  .r4 {{ grid-template-columns:repeat(4,1fr); }}
  .r3 {{ grid-template-columns:repeat(3,1fr); }}
  .grid-cards {{ display:grid; grid-template-columns:repeat(4,1fr); gap:22px; }}
  .card {{ margin:0; }}
  .shot {{ display:block; cursor:zoom-in; line-height:0; }}
  .shot img {{ display:block; width:100%; height:auto; transition:opacity .15s ease; }}
  .shot:hover img {{ opacity:.9; }}
  figcaption {{ padding:12px 2px 0; display:flex; flex-direction:column; gap:5px; }}
  .t {{ font-size:12.5px; color:#e8e6e2; font-weight:500; letter-spacing:.02em; }}
  .d {{ font-size:11.5px; color:#8f8f93; line-height:1.6; }}

  @media (max-width:1200px) {{
    .params {{ grid-template-columns:repeat(2,1fr); }}
    .cols {{ grid-template-columns:1fr; gap:30px; }}
    .grid-cards {{ grid-template-columns:repeat(3,1fr); }}
    .hero {{ grid-template-columns:1fr; gap:24px; }}
  }}
  @media (max-width:900px) {{
    .r4, .r3 {{ grid-template-columns:repeat(2,1fr); }}
    .grid-cards {{ grid-template-columns:repeat(2,1fr); }}
  }}
  @media (max-width:640px) {{
    .wrap {{ padding:34px 18px 18px; }}
    section {{ padding:0 18px; }}
    .r4, .r3, .grid-cards {{ grid-template-columns:1fr; }}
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
  #x:hover {{ color:#fff; }}
</style>
</head>
<body>

<div class="wrap">
  <p class="kicker">Portfolio · Model reference · Lookbook · Social</p>
  <h1>Мия Ортега</h1>
  <p class="sub"><b>10 лет · 140 см · худощавое модельное телосложение · тёплый золотистый тон кожи</b></p>
  <p class="sub">Карта модели в трёх подачах, лукбук по трендам 2026 и живая соцсерия, снятая «на телефон».</p>
</div>

<div class="wrap" style="padding-top:0">
  <div class="hero">
    <div>{hero if hero else ''}</div>
    <div class="hero-copy">
      <p><b>Внешность.</b> Смешанный типаж — латиноамериканские черты с европейскими. Тёплая золотисто-загорелая кожа, крупные широко посаженные карие глаза, густые низкие брови, полные губы с чёткой «чашей», мягкий овал лица, каштановые кудри.</p>
      <p><b>Фигура.</b> Худая и длинная: тонкие кости, узкие плечи, выступающие ключицы, плоский торс, длинные тонкие ноги. Выглядит старше своих десяти из-за спокойной осанки, но остаётся ребёнком.</p>
      <p><b>В кадре.</b> Держится собранно, не кокетничает, не суетится. Ей идёт статика и прямой взгляд в объектив. Эмоции точные: гнев выразительный, грусть сдержанная, улыбка редкая и настоящая.</p>
    </div>
  </div>

  <h2>Параметры</h2>
  <div class="params">
    <div class="p"><p class="k">Имя</p><p class="v">Мия Ортега</p></div>
    <div class="p"><p class="k">Возраст · рост</p><p class="v">10 лет · 140 см</p></div>
    <div class="p"><p class="k">Телосложение</p><p class="v">Худощавое, модельное: тонкие кости, узкие плечи, ключицы, длинные ноги</p></div>
    <div class="p"><p class="k">Типаж</p><p class="v">Смешанный — латиноамериканские черты с европейскими</p></div>
    <div class="p"><p class="k">Волосы</p><p class="v">Каштановые кудри: высокий пучок или распущенные до лопаток</p></div>
    <div class="p"><p class="k">Глаза</p><p class="v">Карие, крупные, широко посажены</p></div>
    <div class="p"><p class="k">Брови</p><p class="v">Густые, низкие, почти без излома</p></div>
    <div class="p"><p class="k">Одежда в базе</p><p class="v">Чёрная футболка, чёрные легинсы, чёрные лодочки на шпильке</p></div>
  </div>

  <h2>Характер</h2>
  <div class="cols">
    <div class="text">
      <p><b>Замкнутая, но не робкая.</b> С незнакомыми держится настороженно, разглядывает молча. Через полчаса оттаивает — становится любопытной, озорной, с быстрым смехом.</p>
      <p><b>Упрямая.</b> Если не согласна — не спорит и не капризничает, а просто перестаёт делать. Молча, спокойно, глядя прямо. Переубедить можно только по-хорошему.</p>
      <p><b>Не кокетничает.</b> Не строит рожицы, не наклоняет голову «мило», не играет на камеру. Просто стоит и смотрит — отсюда спокойное чувство собственного достоинства.</p>
    </div>
    <div class="text">
      <p><b>Телом собрана.</b> Держит спину прямо без напоминаний, руки не теребит. Двигается экономно и точно — не суетится. Ей идёт статика: спокойная поза, прямой взгляд.</p>
      <p><b>Терпеливая.</b> Выдерживает долгие съёмки без нытья, понимает команды с первого раза. Устаёт тихо — становится ещё более замкнутой, и это единственный сигнал, что пора заканчивать.</p>
      <p><b>Эмоции даются точно, но по-разному.</b> Гнев выразительный, грусть сдержанная без слёз, улыбка редкая и настоящая — открытая, во все зубы, сразу меняющая всё лицо.</p>
    </div>
  </div>
</div>

<section>
  <div class="sec"><h2>Карта модели · базовая одежда</h2><span>11 кадров · пучок</span></div>
  {sheet_rows}
</section>

<section>
  <div class="sec"><h2>Дополнительная серия</h2><span>6 кадров</span></div>
  {sheet2_rows}
</section>

<section>
  <div class="sec"><h2>Распущенные волосы · до лопаток</h2><span>8 кадров</span></div>
  {sheet3_rows}
</section>

<section>
  <div class="sec"><h2>Лукбук · тренды 2026</h2><span>7 образов</span></div>
  <div class="grid-cards">{look_cards()}</div>
</section>

<section>
  <div class="sec"><h2>Соцсети · съёмка на телефон</h2><span>7 кадров</span></div>
  <div class="grid-cards">{social_cards()}</div>
</section>

<div style="height:40px"></div>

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

out = os.path.join(HERE, 'Mia_Ortega_portfolio.html')
with open(out, 'w') as f:
    f.write(HTML)
print('written', out, round(os.path.getsize(out) / 1e6, 2), 'MB')
