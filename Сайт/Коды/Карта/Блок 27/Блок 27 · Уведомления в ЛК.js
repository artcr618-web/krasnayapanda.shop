<!-- КОД 27 · Уведомления в ЛК -->
<style>
.kp-co-ozon-notice:not([data-kp-visible="yes"]),.uc-kp-co-ozon-notice:not([data-kp-visible="yes"]){display:none!important}
</style>
<script>
(() => {
  if (window.__kpOzonNotice || !/^\/members(\/|$)/.test(location.pathname)) return;
  function accessStatus() {
    const s = window.__kpOzonAccess?.status?.() || document.documentElement.dataset.kpOzonAccess || '';
    if (['available', 'unavailable', 'empty'].includes(s)) return s;
    try {
      const rec = JSON.parse(localStorage.getItem('kp:ozon-access:v1') || 'null');
      const m = window.tcart__auth__getMauserFromLS?.();
      if (!m?.token) return 'unknown';
      let d = String(m.phone || '').replace(/\D/g, '');
      if (!d) return 'empty';
      if (d.length === 10) d = '7' + d;
      if (d.startsWith('8')) d = '7' + d.slice(1);
      if (!/^7\d{10}$/.test(d)) return 'unavailable';
      if (rec?.phone === d && ['available', 'unavailable'].includes(rec.status)) return rec.status;
      if (window.__kpOzonAccess?.phone?.() === d && ['available', 'unavailable', 'empty'].includes(document.documentElement.dataset.kpOzonAccess)) return document.documentElement.dataset.kpOzonAccess;
    } catch {}
    return 'unknown';
  }
  function phoneEmpty() {
    return accessStatus() === 'empty' || document.documentElement.dataset.kpPhoneEmpty === '1' || !!window.__kpContactPhone?.empty?.();
  }
  function apply() {
    const st = accessStatus();
    const show = st === 'unavailable' || st === 'empty' || document.documentElement.dataset.kpPhoneEmpty === '1' || !!window.__kpContactPhone?.empty?.();
    document.querySelectorAll('.kp-co-ozon-notice,.uc-kp-co-ozon-notice').forEach(el => {
      if (show) {
        if (el.dataset.kpVisible !== 'yes') el.dataset.kpVisible = 'yes';
        if (el.getAttribute('aria-hidden') !== 'false') el.setAttribute('aria-hidden', 'false');
      } else {
        if (el.dataset.kpVisible) delete el.dataset.kpVisible;
        if (el.getAttribute('aria-hidden') !== 'true') el.setAttribute('aria-hidden', 'true');
      }
    });
  }
  let queued = false;
  function queueApply() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; apply(); });
  }
  function boot() {
    apply();
    new MutationObserver(queueApply).observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-kp-ozon-access', 'data-kp-phone-empty']
    });
    window.addEventListener('kp:ozon-access', queueApply);
    window.addEventListener('storage', e => {
      if (!e.key || e.key.startsWith('kp:ozon-access') || e.key.startsWith('tilda_members_profile')) queueApply();
    });
    document.addEventListener('membersLogin', queueApply);
    document.addEventListener('membersLogout', queueApply);
    setInterval(apply, 5000);
  }
  boot();
  window.__kpOzonNotice = {
    apply,
    state: () => ({ ozon: accessStatus(), empty: phoneEmpty() })
  };
})();
</script>