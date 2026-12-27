<!-- КОД 26 · Проверка номера в Озон -->
<script>
(() => {
  if (window.__kpOzonAccess) return;
  const ENDPOINT = 'https://functions.yandexcloud.net/d4e3vs84n086da2de4bh';
  const STORAGE_KEY = 'kp:ozon-access:v1';
  const origFetch = window.fetch.bind(window);
  let record = null;
  try { record = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch { record = null; }
  if (record && !(record.phone && record.status)) record = null;
  let baselinePhone = '';
  let lastStatus = record ? record.status : '';
  const inflight = new Map();

  function digitsOf(raw) {
    let d = String(raw || '').replace(/\D/g, '');
    if (d.length === 10) d = '7' + d;
    return /^7\d{10}$/.test(d) ? d : '';
  }
  function mauserPhone() {
    try {
      const m = window.tcart__auth__getMauserFromLS?.();
      return m?.token ? digitsOf(m.phone) : '';
    } catch { return ''; }
  }
  function hasMauser() {
    try { return !!window.tcart__auth__getMauserFromLS?.()?.token; } catch { return false; }
  }
  function saveRecord(phone, status) {
    record = { phone, status, at: Date.now() };
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(record)); } catch { /* noop */ }
  }
  function publish(status, phone) {
    lastStatus = status;
    const root = document.documentElement;
    root.dataset.kpOzonAccess = status;
    root.dataset.kpOzonAccessMasked = phone ? '+7 *** ***-**-' + phone.slice(-2) : '';
    window.dispatchEvent(new CustomEvent('kp:ozon-access', { detail: { status, phone: phone || '' } }));
  }
  function checkPhone(digits, force) {
    digits = digitsOf(digits);
    if (!digits) return Promise.resolve('unknown');
    if (!force && record && record.phone === digits && record.status) {
      publish(record.status, digits);
      return Promise.resolve(record.status);
    }
    if (inflight.has(digits)) return inflight.get(digits);
    const task = origFetch(ENDPOINT, {
      method: 'POST', credentials: 'omit', referrerPolicy: 'origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'map_access', phone: '+' + digits })
    })
      .then(r => r.json())
      .then(d => {
        const st = ['available', 'unavailable'].includes(d?.status) ? d.status : 'unknown';
        if (st !== 'unknown') saveRecord(digits, st);
        publish(st, digits);
        return st;
      })
      .catch(() => { publish('unknown', digits); return 'unknown'; })
      .finally(() => inflight.delete(digits));
    inflight.set(digits, task);
    return task;
  }
  function checkCurrent(force) {
    const phone = mauserPhone();
    if (!phone) {
      if (hasMauser()) {
        publish('empty', '');
        return Promise.resolve('empty');
      }
      lastStatus = '';
      document.documentElement.removeAttribute('data-kp-ozon-access');
      document.documentElement.removeAttribute('data-kp-ozon-access-masked');
      return Promise.resolve('unknown');
    }
    if (!baselinePhone) baselinePhone = phone;
    return checkPhone(phone, force);
  }
  function watch() {
    const phone = mauserPhone();
    if (!phone) return;
    if (!baselinePhone) baselinePhone = phone;
    if (phone !== baselinePhone) {
      baselinePhone = phone;
      checkPhone(phone);
      return;
    }
    if (!record || record.phone !== phone) checkPhone(phone);
  }
  function installFetchCache() {
    if (window.__kpOzonAccessFetch) return;
    window.__kpOzonAccessFetch = true;
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : (input?.url || '');
      const isAccess = url.includes(ENDPOINT) && init?.method === 'POST' && typeof init.body === 'string' && init.body.includes('map_access');
      if (!isAccess) return origFetch(input, init);
      let phone = '';
      try { phone = digitsOf(JSON.parse(init.body).phone); } catch { phone = ''; }
      if (phone && record && record.phone === phone && record.status) {
        return new Response(JSON.stringify({ status: record.status }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      const res = await origFetch(input, init);
      try {
        const d = await res.clone().json();
        if (phone && ['available', 'unavailable'].includes(d?.status)) {
          saveRecord(phone, d.status);
          publish(d.status, phone);
        }
      } catch { /* noop */ }
      return res;
    };
  }
  function boot() {
    const phone = mauserPhone();
    if (phone && !baselinePhone) baselinePhone = phone;
    installFetchCache();
    checkCurrent(false);
    let tries = 0;
    const timer = setInterval(() => {
      const p = mauserPhone();
      if (p) {
        if (!baselinePhone) baselinePhone = p;
        checkCurrent(false);
        if (record || inflight.size) clearInterval(timer);
        return;
      }
      if (++tries >= 20) clearInterval(timer);
    }, 1000);
    document.addEventListener('membersLogin', () => {
      baselinePhone = mauserPhone() || baselinePhone;
      checkCurrent(true);
    });
    document.addEventListener('membersLogout', () => {
      lastStatus = '';
      document.documentElement.removeAttribute('data-kp-ozon-access');
      document.documentElement.removeAttribute('data-kp-ozon-access-masked');
      window.dispatchEvent(new CustomEvent('kp:ozon-access', { detail: { status: 'unknown', phone: '' } }));
    });
    window.addEventListener('storage', e => {
      if (!e.key || e.key.startsWith('tilda_members_profile')) {
        const p = mauserPhone();
        if (p && p !== baselinePhone) baselinePhone = p;
        checkCurrent(false);
      }
    });
    setInterval(watch, 5000);
  }
  boot();
  window.__kpOzonAccess = {
    status: () => lastStatus || 'unknown',
    phone: () => record?.phone || baselinePhone || '',
    cache: () => record,
    check: force => checkCurrent(!!force),
    checkPhone: digits => checkPhone(digits)
  };
})();
</script>
