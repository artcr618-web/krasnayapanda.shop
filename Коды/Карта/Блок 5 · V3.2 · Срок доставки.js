<!-- Блок 5 · V3.2 · Срок доставки -->
<script>
(() => {
  if (!/^\/members\/basket\/tcart\/?$/.test(location.pathname) || window.__kpEta) return;
  window.__kpEta = true;
  const target = {
    preview: '.tn-elem[data-elem-id="1797576628254000006"] .tn-atom,.tn-elem[data-elem-id="1797606196947000012"] .tn-atom',
    order: '.kp-co-delivery-date .tn-atom'
  };
  const originals = new Map();
  function eachTarget(area, fn) {
    document.querySelectorAll(target[area]).forEach(el => {
      if (!originals.has(el)) originals.set(el, el.textContent);
      fn(el);
    });
  }
  const write = (area, text) => eachTarget(area, el => { el.textContent = text; });
  const restore = area => eachTarget(area, el => { el.textContent = originals.get(el); });
  const fmt = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', timeZone: 'Europe/Moscow' });
  const cache = new Map(), current = {}, timers = {};
  function load(id) {
    const prev = cache.get(id);
    if (prev && prev.until > Date.now()) return prev.task;
    const params = new URLSearchParams({ action: 'estimate', provider: 'yandex', id });
    const task = fetch('https://functions.yandexcloud.net/d4e35j254oural86rtq2?' + params, { credentials: 'omit', referrerPolicy: 'origin', signal: AbortSignal.timeout(8500) })
      .then(r => r.json())
      .then(data => {
        const t = Date.parse(data.intervalsUTC?.[0]?.from);
        if (data.status !== 'ok' || !Number.isFinite(t)) throw Error();
        return fmt.format(t);
      })
      .catch(() => { cache.delete(id); return null; });
    cache.set(id, { task, until: Date.now() + 180000 });
    return task;
  }
  let last;
  function recipient() {
    const m = window.tcart__auth__getMauserFromLS?.();
    if (!m?.token) return '';
    let digits = String(m.phone || '').replace(/\D/g, '');
    if (digits.length === 10) digits = '7' + digits;
    return /^[78]\d{10}$/.test(digits) ? '+7' + digits.slice(1) : '';
  }
  function ozon(point, boxes, phone) {
    const body = JSON.stringify({ action: 'estimate', point, boxes, phone });
    if (last?.body === body && last.until > Date.now()) return last.task;
    const task = fetch('https://functions.yandexcloud.net/d4e3vs84n086da2de4bh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit',
      referrerPolicy: 'origin',
      signal: AbortSignal.timeout(15500),
      body
    })
      .then(r => r.json())
      .then(d => {
        if (d.status !== 'ok' || !Number.isSafeInteger(d.days) || d.days < 0) throw Error();
        return fmt.format(Date.now() + d.days * 86400000);
      })
      .catch(() => { if (last?.body === body) last = null; return null; });
    last = { body, task, until: Date.now() + 180000 };
    return task;
  }
  const selected = {};
  function snapshot() {
    try { return JSON.stringify([recipient(), window.kpPackOrder?.()?.boxes]); }
    catch { return '["",null]'; }
  }
  function update(area, p) {
    if (area === 'order') {
      const prefix = document.querySelector('[data-elem-id="1797272680333000018"]');
      if (prefix) {
        if (p?.id) prefix.style.removeProperty('display');
        else prefix.style.setProperty('display', 'none', 'important');
      }
    }
    selected[area] = p;
    clearTimeout(timers[area]);
    const n = current[area] = (current[area] || 0) + 1;
    const ya = p?.provider === 'yandex', point = Number(p?.id);
    if (area === 'order' && !p?.id) { write(area, 'Способ доставки не выбран'); return; }
    if (!p?.id || (!ya && (p.provider !== 'ozon' || !Number.isSafeInteger(point) || point <= 0))) { restore(area); return; }
    timers[area] = setTimeout(async () => {
      let text = null;
      try {
        if (ya) text = await load(String(p.id));
        else {
          const state = snapshot(), [phone, boxes] = JSON.parse(state);
          if (phone && boxes) {
            const result = await ozon(point, boxes, phone);
            if (state === snapshot()) text = result;
          }
        }
      } catch {}
      if (current[area] === n) {
        if (text) write(area, text);
        else restore(area);
      }
    }, area === 'preview' ? 400 : 0);
  }
  let prior;
  function watch() {
    if (!Object.values(selected).some(p => p?.provider === 'ozon')) { prior = undefined; return; }
    const next = snapshot();
    if (prior !== undefined && prior !== next) {
      last = null;
      for (const [a, p] of Object.entries(selected)) if (p?.provider === 'ozon') update(a, p);
    }
    prior = next;
  }
  function choose(area, p) { watch(); update(area, p); if (p?.provider === 'ozon') prior = snapshot(); }
  setInterval(() => { if (!document.hidden) watch(); }, 1200);
  window.addEventListener('pagehide', () => { last = null; });
  window.addEventListener('pageshow', watch);
  window.addEventListener('kp:pickup-preview', e => choose('preview', e.detail));
  window.addEventListener('kp:pickup-selected', e => { choose('order', e.detail); selected.preview = null; });
  update('order', null);
})();
</script>
