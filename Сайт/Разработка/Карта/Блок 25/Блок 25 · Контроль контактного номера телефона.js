<!-- КОД 25 · Контроль контактного номера телефона -->
<style>
.kp-phone-empty-alert{border-color:#FF0000!important;box-shadow:0 0 0 1px #FF0000!important}
.kp-contact-change{display:inline-flex;align-items:center;gap:6px;margin-top:6px;font-size:13px;line-height:1.2;cursor:pointer;color:#333}
.kp-contact-change input{accent-color:#FF0000}
</style>
<script>
(() => {
  if (window.__kpContactPhone) return;
  const PHONE_SEL = 'input[name="Phone"], input[name="tildaspec-phone-part[]"], input[type="tel"], input[autocomplete="tel"], input[name="phone"], input[name="tel"]';
  let modalEl = null;
  let modalResolve = null;

  function digitsOf(raw) {
    let d = String(raw || '').replace(/\D/g, '');
    if (d.length === 10) d = '7' + d;
    return /^7\d{10}$/.test(d) ? d : '';
  }
  function formatPhone(d) {
    return '+7 (' + d.slice(1, 4) + ') ' + d.slice(4, 7) + '-' + d.slice(7, 9) + '-' + d.slice(9, 11);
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
  function phoneInputs(scope) {
    return [...(scope || document).querySelectorAll(PHONE_SEL)];
  }
  function digitsForScope(scope) {
    const inputs = phoneInputs(scope);
    const parts = inputs.filter(i => i.name === 'tildaspec-phone-part[]').map(i => i.value || '').join('');
    const direct = inputs.find(i => i.name !== 'tildaspec-phone-part[]');
    return digitsOf((direct?.value || '') || parts);
  }
  function scopeForInput(input) {
    return input.closest('form') || input.closest('.t-input-group_ph') || input.parentElement || document;
  }
  function skipPath() {
    return /\/(login|signup)(\/|$)/.test(location.pathname);
  }
  function checkoutPath() {
    return location.pathname.includes('/basket/tcart');
  }
  function paintPhoneInputs() {
    document.documentElement.dataset.kpPhoneEmpty = hasMauser() && !mauserPhone() ? '1' : '';
    if (skipPath()) return;
    phoneInputs(document).forEach(input => {
      if (input.type === 'hidden' || input.disabled || input.closest('[data-kp-contact-popup]')) return;
      input.classList.toggle('kp-phone-empty-alert', !digitsForScope(scopeForInput(input)));
    });
  }
  function setInputValue(target, digits) {
    const inputs = phoneInputs(scopeForInput(target));
    const direct = inputs.find(i => i.name !== 'tildaspec-phone-part[]') || target;
    direct.value = formatPhone(digits);
    direct.dispatchEvent(new InputEvent('input', { bubbles: true }));
    direct.dispatchEvent(new Event('change', { bubbles: true }));
    if (direct !== target) target.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function closePopup(result) {
    if (modalEl) { modalEl.remove(); modalEl = null; }
    const r = modalResolve;
    modalResolve = null;
    if (r) r(result);
  }
  function openPopup(target) {
    return new Promise(resolve => {
      modalResolve = resolve;
      const overlay = document.createElement('div');
      overlay.dataset.kpContactPopup = '1';
      overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:999999;display:flex;align-items:center;justify-content:center;padding:16px';
      const card = document.createElement('div');
      card.style.cssText = 'background:#fff;color:#222;max-width:440px;width:100%;border-radius:12px;padding:20px 22px;font-family:inherit;box-shadow:0 12px 40px rgba(0,0,0,.25)';
      const title = document.createElement('div');
      title.textContent = 'Смена контактного номера';
      title.style.cssText = 'font-size:18px;font-weight:700;margin-bottom:8px';
      const text = document.createElement('div');
      text.textContent = 'Номер будет подставлен в поле профиля после подтверждения.';
      text.style.cssText = 'font-size:14px;line-height:1.45;margin-bottom:14px;color:#555';
      const phoneLabel = document.createElement('label');
      phoneLabel.textContent = 'Новый номер телефона';
      phoneLabel.style.cssText = 'display:block;font-size:13px;font-weight:700;margin-bottom:6px';
      const phoneInput = document.createElement('input');
      phoneInput.type = 'tel';
      phoneInput.autocomplete = 'tel';
      phoneInput.placeholder = '+7 (___) ___-__-__';
      phoneInput.value = target.value || (mauserPhone() ? formatPhone(mauserPhone()) : '');
      phoneInput.style.cssText = 'width:100%;box-sizing:border-box;border:1px solid #bbb;border-radius:8px;padding:11px 12px;font-size:16px;margin-bottom:12px';
      const codeLabel = document.createElement('label');
      codeLabel.textContent = 'Код подтверждения';
      codeLabel.style.cssText = 'display:block;font-size:13px;font-weight:700;margin-bottom:6px';
      const codeInput = document.createElement('input');
      codeInput.type = 'text';
      codeInput.inputMode = 'numeric';
      codeInput.maxLength = 4;
      codeInput.placeholder = 'Код из звонка';
      codeInput.style.cssText = 'width:100%;box-sizing:border-box;border:1px solid #bbb;border-radius:8px;padding:11px 12px;font-size:16px;margin-bottom:12px';
      const status = document.createElement('div');
      status.style.cssText = 'font-size:14px;line-height:1.4;margin-bottom:14px;color:#b3261e;min-height:20px';
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:10px;justify-content:flex-end';
      const cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.textContent = 'Отмена';
      cancel.style.cssText = 'border:1px solid #ccc;background:#fff;color:#222;border-radius:8px;padding:10px 18px;font-size:15px;cursor:pointer';
      const apply = document.createElement('button');
      apply.type = 'button';
      apply.textContent = 'Применить';
      apply.style.cssText = 'border:0;background:#222;color:#fff;border-radius:8px;padding:10px 18px;font-size:15px;cursor:pointer';
      cancel.addEventListener('click', () => closePopup(false));
      overlay.addEventListener('click', e => { if (e.target === overlay) closePopup(false); });
      apply.addEventListener('click', () => {
        const digits = digitsOf(phoneInput.value);
        const code = codeInput.value.replace(/\D/g, '');
        if (!digits) {
          status.textContent = 'Введите номер полностью.';
          phoneInput.focus();
          return;
        }
        if (code.length !== 4) {
          status.textContent = 'Введите 4 цифры кода из звонка.';
          codeInput.focus();
          return;
        }
        setInputValue(target, digits);
        closePopup(true);
      });
      row.append(cancel, apply);
      card.append(title, text, phoneLabel, phoneInput, codeLabel, codeInput, status, row);
      overlay.append(card);
      document.body.append(overlay);
      modalEl = overlay;
      phoneInput.focus();
      if (phoneInput.value) phoneInput.select();
    });
  }
  function enhancePhoneInputs() {
    if (skipPath() || checkoutPath()) return;
    phoneInputs(document).forEach(input => {
      if (input.type === 'hidden' || input.disabled || input.dataset.kpContactControl || input.closest('[data-kp-contact-popup]')) return;
      input.dataset.kpContactControl = '1';
      input.readOnly = true;
      const label = document.createElement('label');
      label.className = 'kp-contact-change';
      const box = document.createElement('input');
      box.type = 'checkbox';
      const text = document.createElement('span');
      text.textContent = 'Сменить номер';
      label.append(box, text);
      input.after(label);
      box.addEventListener('change', async () => {
        if (!box.checked) return;
        const ok = await openPopup(input);
        box.checked = false;
        if (ok) paintPhoneInputs();
      });
    });
  }
  function dirtyWatch(event) {
    if (!event.target?.matches?.(PHONE_SEL)) return;
    if (event.target.closest?.('[data-kp-contact-popup]')) return;
    paintPhoneInputs();
  }
  function watch() {
    paintPhoneInputs();
    enhancePhoneInputs();
  }
  function boot() {
    paintPhoneInputs();
    enhancePhoneInputs();
    let tries = 0;
    const timer = setInterval(() => {
      paintPhoneInputs();
      enhancePhoneInputs();
      if (hasMauser()) { clearInterval(timer); return; }
      if (++tries >= 20) clearInterval(timer);
    }, 1000);
    document.addEventListener('membersLogin', () => { paintPhoneInputs(); enhancePhoneInputs(); });
    document.addEventListener('membersLogout', () => {
      document.documentElement.removeAttribute('data-kp-phone-empty');
      paintPhoneInputs();
    });
    window.addEventListener('storage', e => {
      if (!e.key || e.key.startsWith('tilda_members_profile')) { paintPhoneInputs(); enhancePhoneInputs(); }
    });
    setInterval(watch, 5000);
    let queued = false;
    new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; paintPhoneInputs(); enhancePhoneInputs(); });
    }).observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener('input', dirtyWatch, true);
    document.addEventListener('change', dirtyWatch, true);
  }
  boot();
  window.__kpContactPhone = {
    empty: () => document.documentElement.dataset.kpPhoneEmpty === '1',
    phone: () => mauserPhone(),
    refresh: () => { paintPhoneInputs(); enhancePhoneInputs(); },
    open: () => {
      const input = phoneInputs(document).find(i => !i.closest('[data-kp-contact-popup]'));
      return input ? openPopup(input) : Promise.resolve(false);
    }
  };
})();
</script>
