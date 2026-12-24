import base64, os

HERE = os.path.dirname(os.path.abspath(__file__))
base = os.path.join(HERE, 'frames')

CAPS = {
    '01_full_front.jpg': 'Полный рост · фронт',
    '02_full_threequarter.jpg': 'Полный рост · три четверти',
    '03_full_profile.jpg': 'Полный рост · профиль',
    '04_full_back.jpg': 'Полный рост · спина',
    '05_face_front.jpg': 'Лицо · фронт',
    '06_face_threequarter.jpg': 'Лицо · три четверти',
    '07_face_profile.jpg': 'Лицо · профиль',
    '08_face_back.jpg': 'Лицо · затылок',
    '09_emotion_smile.jpg': 'Эмоция · улыбка',
    '10_emotion_sad.jpg': 'Эмоция · грусть',
    '11_emotion_anger.jpg': 'Эмоция · гнев',
}

CAPS3 = {
    '01_full_front.jpg': 'Распущенные · рост фронт',
    '02_full_threequarter.jpg': 'Распущенные · рост три четверти',
    '03_full_profile.jpg': 'Распущенные · рост профиль',
    '04_full_back.jpg': 'Распущенные · рост спина',
    '05_face_front.jpg': 'Распущенные · лицо фронт',
    '06_face_threequarter.jpg': 'Распущенные · лицо три четверти',
    '07_face_profile.jpg': 'Распущенные · лицо профиль',
    '08_face_back.jpg': 'Распущенные · затылок',
}

GROUPS3 = [
    ['01_full_front.jpg', '02_full_threequarter.jpg', '03_full_profile.jpg', '04_full_back.jpg'],
    ['05_face_front.jpg', '06_face_threequarter.jpg', '07_face_profile.jpg', '08_face_back.jpg'],
]

CAPS2 = {
    '01_emotion_confident.jpg': 'Доп. серия · уверенная',
    '02_three_quarter.jpg': 'Доп. серия · три четверти',
    '03_profile.jpg': 'Доп. серия · профиль',
    '04_emotion_thoughtful.jpg': 'Доп. серия · задумчивая',
    '05_emotion_sad.jpg': 'Доп. серия · грусть',
    '06_back.jpg': 'Доп. серия · спина',
}

GROUPS2 = [
    ['01_emotion_confident.jpg', '02_three_quarter.jpg', '03_profile.jpg'],
    ['04_emotion_thoughtful.jpg', '05_emotion_sad.jpg', '06_back.jpg'],
]

GROUPS = [
    ['01_full_front.jpg', '02_full_threequarter.jpg', '03_full_profile.jpg', '04_full_back.jpg'],
    ['05_face_front.jpg', '06_face_threequarter.jpg', '07_face_profile.jpg', '08_face_back.jpg'],
    ['09_emotion_smile.jpg', '10_emotion_sad.jpg', '11_emotion_anger.jpg'],
]

def b64(p):
    with open(p, 'rb') as f:
        return base64.b64encode(f.read()).decode()

def imgs(names, folder=None, caps=None):
    folder = folder or base
    caps = caps or CAPS
    out = []
    for n in names:
        p = os.path.join(folder, n)
        if not os.path.exists(p):
            continue
        src = 'data:image/jpeg;base64,' + b64(p)
        cap = caps.get(n, n)
        out.append(f'<a class="shot" href="{src}" data-cap="{cap}">'
                   f'<img src="{src}" alt="{cap}" loading="lazy"></a>')
    return '\n'.join(out)

base2 = os.path.join(HERE, 'frames2')
base3 = os.path.join(HERE, 'frames3')
blocks = '\n'.join(f'<div class="row r{len(g)}">{imgs(g)}</div>' for g in GROUPS)
blocks2 = '\n'.join(f'<div class="row r{len(g)}">{imgs(g, base2, CAPS2)}</div>' for g in GROUPS2)
blocks3 = '\n'.join(f'<div class="row r{len(g)}">{imgs(g, base3, CAPS3)}</div>' for g in GROUPS3)

HTML = f'''<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Мия Ортега — карта модели</title>
<style>
  *,*::before,*::after {{ box-sizing:border-box; }}
  html, body {{ margin:0; padding:0; background:#0e0e0f; }}
  body {{ font-family:"Helvetica Neue",Helvetica,Arial,sans-serif; color:#e8e6e2;
          -webkit-font-smoothing:antialiased; }}
  .wrap {{ max-width:1540px; margin:0 auto; padding:56px 40px 24px; }}
  .kicker {{ font-size:11px; letter-spacing:.34em; text-transform:uppercase; color:#8b8b8f; margin:0 0 16px; }}
  h1 {{ font-size:clamp(28px,3.6vw,48px); font-weight:300; letter-spacing:-.02em; margin:0 0 10px; line-height:1.05; }}
  .sub {{ font-size:13px; color:#8f8f93; letter-spacing:.05em; margin:0 0 40px; }}
  h2 {{ font-size:11px; font-weight:600; letter-spacing:.30em; text-transform:uppercase;
        color:#d6d4d0; margin:0 0 18px; padding-bottom:11px; border-bottom:1px solid #232325; }}
  .params {{ display:grid; grid-template-columns:repeat(4,1fr); gap:22px 34px; margin:0 0 44px; }}
  .p .k {{ font-size:10px; letter-spacing:.22em; text-transform:uppercase; color:#6f6f74; margin:0 0 6px; }}
  .p .v {{ font-size:13.5px; color:#dcdad6; line-height:1.55; margin:0; }}
  .cols {{ display:grid; grid-template-columns:1fr 1fr; gap:44px; margin:0 0 46px; }}
  .text p {{ font-size:13.5px; line-height:1.85; color:#b6b4b0; margin:0 0 15px; }}
  .text p b {{ color:#e8e6e2; font-weight:500; }}
  .text p:last-child {{ margin-bottom:0; }}
  .gallery {{ padding:0 40px 40px; max-width:1540px; margin:0 auto; }}
  .row {{ display:grid; gap:12px; margin:0 0 12px; }}
  .r4 {{ grid-template-columns:repeat(4,1fr); }}
  .r3 {{ grid-template-columns:repeat(3,1fr); }}
  .shot {{ display:block; cursor:zoom-in; line-height:0; }}
  .shot img {{ display:block; width:100%; height:auto; transition:opacity .15s ease; }}
  .shot:hover img {{ opacity:.9; }}
  @media (max-width:1100px) {{
    .params {{ grid-template-columns:repeat(2,1fr); }}
    .cols {{ grid-template-columns:1fr; gap:34px; }}
  }}
  @media (max-width:900px) {{ .r4 {{ grid-template-columns:repeat(2,1fr); }} .r3 {{ grid-template-columns:repeat(2,1fr); }} }}
  @media (max-width:640px) {{
    .wrap {{ padding:34px 18px 18px; }} .gallery {{ padding:0 18px 28px; }}
    .r4,.r3 {{ grid-template-columns:1fr; }}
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
  <p class="kicker">Character sheet · Model reference</p>
  <h1>Мия Ортега</h1>
  <p class="sub">Карта модели · базовая одежда · нейтральное лицо и эмоции</p>

  <h2>Параметры</h2>
  <div class="params">
    <div class="p"><p class="k">Имя</p><p class="v">Мия Ортега</p></div>
    <div class="p"><p class="k">Возраст · рост</p><p class="v">10 лет · 140 см</p></div>
    <div class="p"><p class="k">Телосложение</p><p class="v">Худощавое, модельное: тонкие кости, узкие плечи, выступающие ключицы, длинные тонкие ноги</p></div>
    <div class="p"><p class="k">Типаж</p><p class="v">Смешанный — латиноамериканские черты с европейскими: тёплая золотисто-загорелая кожа, тонкий нос, мягкий овал лица</p></div>
    <div class="p"><p class="k">Волосы</p><p class="v">Каштановые кудри, высокий пучок, локоны у лица</p></div>
    <div class="p"><p class="k">Глаза</p><p class="v">Карие, крупные, широко посажены</p></div>
    <div class="p"><p class="k">Брови</p><p class="v">Густые, низкие, почти без излома</p></div>
    <div class="p"><p class="k">Одежда в кадре</p><p class="v">Чёрная футболка, чёрные легинсы, чёрные лодочки на шпильке</p></div>
  </div>

  <h2>Характер</h2>
  <div class="cols">
    <div class="text">
      <p><b>Замкнутая, но не робкая.</b> С незнакомыми держится настороженно, разглядывает молча, в разговор не идёт. Через полчаса на площадке оттаивает — и тогда становится совсем другой: любопытной, озорной, с быстрым смехом.</p>
      <p><b>Упрямая.</b> Если не согласна — не спорит и не капризничает, а просто перестаёт делать. Молча, спокойно, глядя прямо. Переубедить можно только по-хорошему; давлением — никогда.</p>
      <p><b>Не кокетничает.</b> Не строит рожицы, не наклоняет голову «мило», не играет на камеру. Просто стоит и смотрит. Именно из-за этого в кадре выглядит старше своих десяти — в ней есть спокойное чувство собственного достоинства.</p>
    </div>
    <div class="text">
      <p><b>Телом собрана.</b> Держит спину прямо без напоминаний, стоя ставит ноги ровно, руки не теребит. Двигается экономно и точно — не суетится, не ёрзает. Ей идёт статика: длинная выдержка, спокойная поза, взгляд в объектив.</p>
      <p><b>Терпеливая.</b> Выдерживает долгие съёмки без нытья, понимает команды с первого раза, запоминает поправки. Устаёт тихо — становится ещё более замкнутой, и это единственный сигнал, что пора заканчивать.</p>
      <p><b>Эмоции даются точно, но по-разному.</b> Гнев у неё выразительный — брови сходятся, взгляд тяжелеет. Грусть сдержанная, без слёз: только опущенные уголки губ и повлажневшие глаза. А улыбка редкая и настоящая — открытая, во все зубы, сразу меняющая всё лицо.</p>
    </div>
  </div>
</div>

<div class="gallery">
{blocks}
</div>

<div class="wrap" style="padding-top:8px; padding-bottom:0">
  <h2 style="margin-top:0">Дополнительная серия</h2>
</div>
<div class="gallery">
{blocks2}
</div>

<div class="wrap" style="padding-top:8px; padding-bottom:0">
  <h2 style="margin-top:0">Распущенные волосы · до лопаток</h2>
</div>
<div class="gallery">
{blocks3}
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
        e.preventDefault();
        open(a.getAttribute('href'), a.getAttribute('data-cap'));
      }});
    }});
    lb.addEventListener('click', function (e) {{ if (e.target !== x) close(); }});
    x.addEventListener('click', close);
    document.addEventListener('keydown', function (e) {{ if (e.key === 'Escape') close(); }});
  }})();
</script>
</body></html>'''

out = os.path.join(HERE, 'Mia_Ortega_character_sheet.html')
with open(out, 'w') as f:
    f.write(HTML)
print('written', out, round(os.path.getsize(out) / 1e6, 2), 'MB')
