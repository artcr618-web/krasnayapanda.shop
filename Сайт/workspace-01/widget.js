// Test page only: the search service currently returns fixtures.
(() => {
  const base = new URL(document.currentScript.src).origin;
  function mount() {
    const form = document.querySelector('#form6654653301');
    if (!form || form.querySelector('.kp-point')) return;
    const box = document.createElement('section');
    box.className = 'kp-point';
    box.innerHTML = `<style>
      .kp-point{font:16px/1.5 Arial,sans-serif;color:#252422;margin:24px 0}
      .kp-point input,.kp-point button{box-sizing:border-box;font:inherit;width:100%;padding:14px;border-radius:10px;border:1px solid #dedad7;background:white;color:inherit;text-align:left}
      .kp-point button{cursor:pointer;margin-top:8px;display:grid;gap:4px}
      .kp-point button:hover,.kp-point button[aria-pressed=true]{background:#fff5ef;border-color:#bc4327}
      .kp-point small{color:#686361;font-size:14px}.kp-point p{margin:12px 0}
    </style><strong>Доставка в пункт выдачи Ozon</strong>
    <p><label>Город или улица<input type="search" placeholder="Например, Москва" autocomplete="off"></label></p>
    <div role="status"></div><div class="choices"></div>
    <input type="hidden" name="ozon_point_id"><input type="hidden" name="ozon_address">`;
    const anchor = form.querySelector('.t-form__submit');
    if (anchor) anchor.before(box); else form.prepend(box);
    const [query, id, address] = box.querySelectorAll('input');
    const status = box.querySelector('[role=status]'), list = box.querySelector('.choices');
    let revision = 0, timer;
    function search() {
      const current = ++revision;
      clearTimeout(timer);
      id.value = address.value = '';
      list.replaceChildren();
      status.textContent = 'Поиск пунктов…';
      timer = setTimeout(async () => {
        try {
          const response = await fetch(base + '/points?q=' + encodeURIComponent(query.value.trim()));
          if (!response.ok) throw Error();
          const points = await response.json();
          if (current !== revision) return;
          status.textContent = points.length ? 'Выберите пункт выдачи' : 'Нет совпадений. Измените запрос.';
          for (const point of points) {
            const button = document.createElement('button');
            button.type = 'button';
            const details = document.createElement('small');
            details.textContent = point.hours;
            button.append(point.address, details);
            button.onclick = () => {
              for (const option of list.children) option.setAttribute('aria-pressed', String(option === button));
              id.value = point.id;
              address.value = point.address;
              status.textContent = 'Выбрано: ' + point.address;
            };
            list.append(button);
          }
        } catch {
          if (current === revision) status.textContent = 'Не удалось загрузить пункты. Повторите поиск.';
        }
      }, 250);
    }
    query.oninput = search;
    form.addEventListener('reset', () => setTimeout(search));
    form.addEventListener('submit', event => {
      if (!id.value) {
        event.preventDefault(); event.stopImmediatePropagation();
        status.textContent = 'Сначала выберите пункт выдачи Ozon.';
        query.focus();
      }
    }, true);
    search();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
