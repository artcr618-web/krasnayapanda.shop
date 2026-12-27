<!-- КОД 28 · Неполные данные профиля -->
<style>
.uc-kp-nodata:not([data-kp-visible="yes"]){display:none!important}
</style>
<script>
(() => {
  if (window.__kpProfileData || !/^\/members(\/|$)/.test(location.pathname) || /\/(login|signup)(\/|$)/.test(location.pathname)) return;
  const pick = (o, ...keys) => {
    for (const k of keys) {
      const v = o?.[k];
      if (typeof v === 'string' && v.trim()) return v.trim();
    }
    return '';
  };
  const digits = v => String(v || '').replace(/\D/g, '');
  function state() {
    const m = window.tcart__auth__getMauserFromLS?.() || null;
    const pIn = document.querySelector('input[name="Phone"],input[type="tel"]');
    const eIn = document.querySelector('input[name="Email"],input[type="email"]');
    let phone = pick(m, 'phone', 'phone_number', 'tel');
    let email = pick(m, 'email', 'e_mail', 'mail');
    if (pIn && String(pIn.value || '').trim()) phone = String(pIn.value).trim();
    if (eIn && String(eIn.value || '').trim()) email = String(eIn.value).trim();
    let nd = digits(phone);
    if (nd.length === 10) nd = '7' + nd;
    if (nd.startsWith('8')) nd = '7' + nd.slice(1);
    return {
      logged: !!m?.token,
      hasData: !!m?.token || !!pIn || !!eIn,
      phone,
      email,
      phoneEmpty: !nd,
      emailEmpty: !email,
      phoneValid: /^7\d{10}$/.test(nd),
      emailValid: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    };
  }
  function apply() {
    const s = state();
    const show = s.hasData && (s.phoneEmpty || s.emailEmpty);
    document.documentElement.dataset.kpProfileIncomplete = show ? '1' : '0';
    document.querySelectorAll('.uc-kp-nodata').forEach(el => {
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
    new MutationObserver(queueApply).observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener('input', queueApply, true);
    document.addEventListener('change', queueApply, true);
    document.addEventListener('membersLogin', queueApply);
    document.addEventListener('membersLogout', queueApply);
    window.addEventListener('storage', e => {
      if (!e.key || e.key.startsWith('tilda_members_profile')) queueApply();
    });
    setInterval(apply, 5000);
  }
  boot();
  window.__kpProfileData = {
    apply,
    state: () => { const s = state(); return { ...s, show: s.hasData && (s.phoneEmpty || s.emailEmpty) }; }
  };
})();
</script>
