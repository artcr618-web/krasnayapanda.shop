<!-- Блок 4 · V4.15 · Стили карты -->
<style>/* 4.1 · Метки ПВЗ — размеры в px */
.kp-co-map{--kp-minzoom:8;--kp-dot:36px;--kp-flag:96px;--kp-ozon:#0055ff;--kp-yandex:#ff4038}
/* 4.2 · Состояния карты */
.kp-co-map:not([data-kp-ready]) .t-map{opacity:0;animation:kpFallback 0s 8s forwards}
@keyframes kpFallback{to{opacity:1}}
.kp-co-map[data-kp-far]::after{content:'Приблизьте карту, чтобы увидеть пункты выдачи';position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:22px;background:#17203644;color:white;text-shadow:0 1px 4px #111;font:600 17px/1.35 Arial;z-index:100;pointer-events:none}

/* 4.3 · Выбор службы */
:is(.kp-co-tab-ozon,.kp-co-tab-yandex){cursor:pointer}
.t-rec :is(.kp-co-tab-ozon,.kp-co-tab-yandex)[aria-pressed=true] .tn-elem[data-elem-type=text] .tn-atom{color:#333333!important}
.t-rec [aria-pressed=true] .kp-inactive-logo{opacity:0!important}
.t-rec [aria-pressed=false] .kp-inactive-logo{opacity:1!important}
/* 4.4 · Панели. Размеры, адаптивность и размещение задаются только в Tilda. */
:is(.kp-co-pickup-details,.kp-co-pickup-details-mob):not([data-kp-point="yes"]){opacity:0!important;pointer-events:none!important}
[data-kp-empty],.kp-co-picked-photo:not([data-kp-photo-ready]){opacity:0!important;pointer-events:none!important}
/* 4.5 · Подтверждение. Оба состояния используют цвета Tilda. */
.kp-co-confirm:not([aria-disabled="false"]){pointer-events:none!important}
.kp-co-confirm[aria-disabled="false"] .tn-atom{background-color:var(--t396-bgcolor-hover-color,var(--t396-bgcolor-color))!important}
/* 4.6 · Лупа и очистка: оба изображения из Tilda */
.kp-co-address-search .t-submit{position:relative; background-image:none!important}
.kp-co-address-search .t-submit>*{opacity:0!important}
.kp-co-address-search .t-submit:before{display:none!important}
.kp-co-address-search .t-submit:after{content:''!important;position:absolute!important;inset:0!important;width:auto!important;height:auto!important;opacity:1!important;background:var(--kp-lens) center/30px auto no-repeat!important;pointer-events:none;transform:none!important}
.kp-co-address-search[data-kp-clear] .t-submit:after{background-image:var(--kp-cross)!important}
/* 4.7 · Выпадающий список подсказок адреса (карта, .kp-suggest) */
.kp-suggest{position:fixed;z-index:2147483646;overflow-y:auto;overflow-x:hidden;background:#fff;color:#222;border-radius:5px;box-shadow:10px 10px 30px rgba(0,0,0,.05);font:15px Arial;overscroll-behavior:contain}
.kp-suggest button{display:block;width:100%;box-sizing:border-box;white-space:normal;overflow-wrap:anywhere;text-align:left;background:white;color:#222;border:none;border-bottom:1px solid #F3F3F4;padding:13px;cursor:pointer;font:inherit}
.kp-suggest button:hover,.kp-suggest button.kp-current{background:#F3F3F4}
.kp-suggest button:disabled{cursor:default;color:#888}
/* 4.7б · Второй выпадающий список: сохранённые адреса (.kp-co-addresses select) — тот же стиль */
.kp-co-addresses .t-select__wrapper{background:transparent;border:none;box-shadow:none}
.kp-co-addresses select.t-select{width:100%;height:auto;box-sizing:border-box;background:#fff;color:#222;border:1px solid #e5e5e5;border-radius:5px;font:15px Arial;padding:10px 13px;cursor:pointer}
.kp-co-addresses select.t-select option{font:inherit;color:#222}
@supports (appearance:base-select){
.kp-co-addresses select.t-select{appearance:base-select!important}
.kp-co-addresses select.t-select::picker(select){background:#fff!important;color:#222;border:none;border-radius:5px;box-shadow:10px 10px 30px rgba(0,0,0,.05);font:15px Arial;padding:0;overflow:hidden}
.kp-co-addresses select.t-select::picker-icon{display:none}
.kp-co-addresses select.t-select option{padding:13px!important;background:#fff!important}
.kp-co-addresses select.t-select option:hover,.kp-co-addresses select.t-select option:checked{background:#F3F3F4!important}
}
/* 4.8 · Логотип службы — фон штатного шейпа */
.kp-co-provider-icon[data-elem-type="shape"] .tn-atom {
  background-size:contain!important;
  background-position:center!important;
  background-repeat:no-repeat!important;
}
/* 4.9 · Поле сохранённых адресов: во всю ширину артборда (самого верхнего родителя). V4.15: height фиксирована 40px — при рендере zero-формы Тильда временно даёт обёртке высоту 80px, от этого карточка и страница прыгали вниз после загрузки */
#rec7105163201 .kp-co-addresses{flex:1 1 auto!important;width:auto!important;min-width:0;height:40px!important;min-height:0!important;max-height:40px!important}
/* inputsbox: Тильда при рендере zero-формы сначала ставит стопку (инпут+кнопка=80px), inrow — позже; flex сразу + кламп высоты убирают послезагрузочный прыжок вниз (обёртка — display:table, её height — минимум) */
#rec7105163201 .kp-co-addresses .t-form__inputsbox{display:flex!important}
#rec7105163201 .kp-co-addresses .t-form__inputsbox,#rec7105163201 .kp-co-addresses .t-form,#rec7105163201 .kp-co-addresses .tn-atom{height:40px!important;max-height:40px!important}
.kp-co-addresses .tn-atom,.kp-co-addresses .t-form,.kp-co-addresses .t-form__inputsbox,.kp-co-addresses .t-input-group{min-width:0}
.kp-co-addresses .t-form__inputsbox_inrow .t-input-group{flex:1 1 auto;min-width:0}
.kp-co-addresses .t-input{width:100%}
[data-kp-hidden]{display:none!important}
</style>
