/*
 * ============================================================================
 * «Красная Панда» — бесшовное переключение цветов в попапе Тильды
 * Файл: colors-switch.js (ставится ОДИН раз на весь сайт)
 * ----------------------------------------------------------------------------
 * ЧТО ДЕЛАЕТ
 *   В попапе товара Тильды есть блок «Другие цвета этой модели:» со ссылками
 *   на карточки соседних цветов (ставит модуль при выгрузке CSV). Без этого
 *   скрипта клик по цвету перезагружает страницу. Скрипт перехватывает клик,
 *   находит плитку соседнего цвета в сетке текущей страницы и кликает её —
 *   Тильда сама переоткрывает попап на соседний товар (верные фото, цена,
 *   размеры и корзина) и меняет адрес, а сама страница НЕ перезагружается.
 *   Если плитки соседнего цвета на этой странице нет — скрипт ничего не
 *   делает, и ссылка работает как обычная (переход на карточку цвета).
 *
 * КУДА ВСТАВИТЬ (один раз на весь сайт)
 *   Тильда: Настройки сайта → «HTML-код» → вставить ВЕСЬ этот файл целиком
 *   в блок кода перед закрывающим </body> (или в head — скрипт сам дождётся
 *   готовности DOM). Альтернатива без кода сайта: блок «HTML» (T123) на
 *   страницах с каталогом и на страницах товаров.
 *
 * ТРЕБОВАНИЯ
 *   - Выгрузка «CSV активные» из модуля с помеченными ссылками
 *     (класс kp-color-link). Если Тильда при импорте срежет служебную
 *     разметку, скрипт всё равно найдёт ссылки по заголовку блока
 *     «Другие цвета этой модели:» и адресу /tproduct/<uid>-.
 *   - Цвета одной модели должны лежать в сетке той страницы, с которой
 *     открыт попап (обычно страница раздела каталога). На главной странице
 *     сработает, только если плитка соседнего цвета там есть.
 *
 * ОТКЛЮЧЕНИЕ: убрать этот код из настроек сайта — поведение вернётся
 * к обычным ссылкам. Скрипт не конфликтует с другими кастомными скриптами
 * попапа (своё уникальное имя __kpColorSwitch).
 * ============================================================================
 */
(function () {
  'use strict';
  if (window.__kpColorSwitch) return;
  window.__kpColorSwitch = true;

  var MARK = 'Другие цвета этой модели:';
  var lastUid = '';

  function uidFromHref(href) {
    if (!href) return '';
    var m = String(href).match(/\/tproduct\/(\d+)(?:[-?&#\/]|$)/);
    return m ? m[1] : '';
  }
  function uidFromLocation() { return uidFromHref(location.pathname); }
  function isRendered(el) { return !!(el && el.getClientRects && el.getClientRects().length); }

  /* блок «Другие цвета» вокруг ссылки (запасной способ найти наши ссылки,
     если Тильда срезала класс при импорте) */
  function colorContainerOf(a) {
    var el = a;
    for (var i = 0; i < 7 && el; i++) {
      var t = el.textContent || '';
      if (t.indexOf(MARK) !== -1 && t.length < 3000) return el;
      el = el.parentElement;
    }
    return null;
  }
  function isColorLink(a) {
    if (!a) return false;
    if (a.classList && a.classList.contains('kp-color-link')) return true;
    if (a.hasAttribute && a.hasAttribute('data-kp-uid')) return true;
    return !!colorContainerOf(a);
  }
  function linkUid(a) {
    var d = a.getAttribute && a.getAttribute('data-kp-uid');
    if (d && String(d).trim()) return String(d).trim();
    return uidFromHref(a.getAttribute('href') || '');
  }

  /* плитка (или ссылка в плитке) соседнего цвета в текущей сетке страницы */
  function findSiblingTile(uid, excludeEl) {
    if (!uid) return null;
    var popup = document.querySelector('.t-catalog__product-popup');
    var links = Array.prototype.slice
      .call(document.querySelectorAll('a[href*="/tproduct/"]'))
      .filter(function (a) {
        return a !== excludeEl && !isColorLink(a) &&
          uidFromHref(a.getAttribute('href') || '') === uid && isRendered(a);
      });
    function score(a) {
      var inPopup = popup && popup.contains(a);
      var inTile = !!a.closest('.js-product, [data-product-uid]');
      return (inPopup ? 2 : 0) + (inTile ? 0 : 1); // ниже — лучше: плитка сетки вне попапа
    }
    links.sort(function (x, y) { return score(x) - score(y); });
    if (links.length) return links[0];
    var tiles = Array.prototype.slice
      .call(document.querySelectorAll('[data-product-uid="' + uid + '"]'))
      .filter(isRendered);
    if (tiles.length) {
      var t = null;
      for (var i = 0; i < tiles.length; i++) {
        if (!popup || !popup.contains(tiles[i])) { t = tiles[i]; break; }
      }
      t = t || tiles[0];
      return t.querySelector('a[href*="/tproduct/"]') || t;
    }
    return null;
  }

  /* клик по цвету: плитка есть — открываем попутно, без перезагрузки;
     плитки нет — не мешаем обычной навигации по ссылке */
  document.addEventListener('click', function (e) {
    var a = (e.target && e.target.closest) ? e.target.closest('a[href*="/tproduct/"]') : null;
    if (!a || !isColorLink(a)) return;
    var uid = linkUid(a);
    if (!uid) return;
    if (uid === uidFromLocation()) { e.preventDefault(); return; } // уже этот цвет
    var tile = findSiblingTile(uid, a);
    if (!tile) return;
    e.preventDefault();
    e.stopPropagation();
    lastUid = uid;
    tile.click();
  }, true);

  /* кнопка «назад»: адрес product→product, а попап остался прежним —
     перекликиваем плитку адресата, чтобы попап догнал адрес */
  window.addEventListener('popstate', function () {
    setTimeout(function () {
      var popup = document.querySelector('.t-catalog__product-popup');
      var u = uidFromLocation();
      if (!popup || !u) return;
      if (u !== lastUid) {
        var tile = findSiblingTile(u);
        if (tile) { lastUid = u; tile.click(); }
      }
    }, 60);
  });

  /* подсветка активного цвета в блоке и синхронизация текущего uid */
  var markTimer = null;
  function refreshMarks() {
    var cur = uidFromLocation();
    if (cur) lastUid = cur;
    var popup = document.querySelector('.t-catalog__product-popup');
    if (!popup) return;
    Array.prototype.forEach.call(popup.querySelectorAll('a[href*="/tproduct/"]'), function (a) {
      if (!isColorLink(a)) return;
      var u = linkUid(a);
      if (u && u === cur) a.classList.add('kp-color-active');
      else a.classList.remove('kp-color-active');
    });
  }
  function scheduleRefresh() { clearTimeout(markTimer); markTimer = setTimeout(refreshMarks, 200); }

  function injectStyle() {
    if (document.getElementById('kp-color-switch-style')) return;
    var st = document.createElement('style');
    st.id = 'kp-color-switch-style';
    st.textContent = 'a.kp-color-link.kp-color-active{font-weight:700;text-decoration:underline}';
    (document.head || document.documentElement).appendChild(st);
  }
  function init() {
    injectStyle();
    refreshMarks();
    if (document.body) {
      new MutationObserver(scheduleRefresh).observe(document.body, { childList: true, subtree: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
