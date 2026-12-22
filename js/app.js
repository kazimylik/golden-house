const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const img = id => 'media/' + id + '.jpg';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rub = n => n.toLocaleString('ru-RU') + ' ₽';
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const add = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
const nights = (a, b) => { const o = []; for (let d = a; d < b; d = add(d, 1)) o.push(d); return o; };
const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const MGEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const fmt = s => day(s).getDate() + ' ' + MGEN[day(s).getMonth()];
const range = (a, b) => day(a).getMonth() === day(b).getMonth() ? day(a).getDate() + '–' + fmt(b) : fmt(a) + ' – ' + fmt(b);
const plural = (n, a, b, c) => { const x = n % 10, y = n % 100; return x === 1 && y !== 11 ? a : x > 1 && x < 5 && (y < 12 || y > 14) ? b : c; };
const nText = n => n + ' ' + plural(n, 'ночь', 'ночи', 'ночей');
const gText = n => n + ' ' + plural(n, 'гость', 'гостя', 'гостей');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TODAY = iso(new Date());
const LAST = (() => { const d = day(TODAY); return iso(new Date(d.getFullYear(), d.getMonth() + SITE.horizonMonths + 1, 0)); })();
const MAX = Math.max(...Object.values(TYPES).map(t => t.max));
const house = n => HOUSES.find(h => h.n === n);
const type = h => TYPES[h.t];
function season(s) {
  const md = s.slice(5);
  if (md >= '12-28' || md <= '01-09') return 3;
  if (md >= '12-16' || md <= '03-31') return 2;
  if (md >= '05-01' && md <= '08-31') return 1;
  return 0;
}
const price = (h, s) => type(h).price[season(s)];
const BUSY = {};
HOUSES.forEach((h, i) => {
  const set = BUSY[h.n] = new Set(), t = day(TODAY);
  for (let m = 0; m <= SITE.horizonMonths; m++) [[(m * 5 + i * 4) % 13 + 1, 2 + (m + i) % 2], [(m * 3 + i * 4) % 11 + 16, 2 + (m + i) % 3]]
    .forEach(([d, len]) => { for (let k = 0; k < len; k++) set.add(iso(new Date(t.getFullYear(), t.getMonth() + m, d + k))); });
});
const isFree = (h, s) => s >= TODAY && s <= LAST && !BUSY[h.n].has(s);
const canBook = (h, a, b) => !!a && !!b && b > a && nights(a, b).every(n => isFree(h, n));
const fits = h => S.guests <= type(h).max;
function quote(h, a, b) {
  const list = nights(a, b), groups = new Map(); let gross = 0;
  list.forEach(n => { const p = price(h, n); gross += p; groups.set(p, (groups.get(p) || 0) + 1); });
  const disc = list.length >= SITE.discount.nights ? Math.round(gross * SITE.discount.pct / 100) : 0;
  const promo = S.promo ? Math.round(gross * SITE.promo[S.promo] / 100) : 0, total = gross - disc - promo;
  return { n: list.length, groups: [...groups], disc, promo, total, pre: Math.round(total * SITE.prepay / 100) };
}
function nearest(a, b, g) {
  const len = nights(a, b).length;
  for (let i = 1; i < 45; i++) for (const k of [i, -i]) {
    const x = add(a, k), y = add(x, len);
    if (HOUSES.some(h => type(h).max >= g && canBook(h, x, y))) return [x, y];
  }
  return null;
}
function nearestFor(h, a, b) {
  const len = nights(a, b).length;
  for (let i = 1; i < 60; i++) for (const k of [i, -i]) { const x = add(a, k), y = add(x, len); if (canBook(h, x, y)) return [x, y]; }
  return null;
}
const S = { moved: '', want: null, house: null, only: null, from: null, to: null, guests: 2, off: 0, step: 'pick', extras: new Set(), promo: '', promoErr: '', pay: 'Перевод', f: {} };
const lastOff = SITE.horizonMonths - 1;
{ const d = day(TODAY); if (new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate() < 5) S.off = 1; }
const street = () => HOUSES;
const cur = () => S.house && house(S.house);
const pool = () => cur() ? [cur()] : street().filter(fits);
const dayFree = d => pool().some(h => isFree(h, d));
const canEnd = d => !!S.from && !S.to && d > S.from && pool().some(h => canBook(h, S.from, d));
const state = h => !fits(h) ? 'small' : S.from && S.to ? (canBook(h, S.from, S.to) ? 'free' : 'busy') : S.from ? (isFree(h, S.from) ? 'free' : 'busy') : 'free';
const SCENE = { w: 2400, h: 1675, l: 40, r: 2056 };
const pct = (v, of) => (v / of * 100).toFixed(3) + '%';
const status = state;
const glow = (h, src, W, H, [x, y, w]) => '<img class="glow glow-' + h.n + '" src="media/' + src + '.jpg?v=7" alt="" loading="lazy" style="left:' + pct(x, W) + ';top:' + pct(y, H) + ';width:' + pct(w, W) + '">';
const ownShot = h => !h.own.light ? '<img class="lamp glow-' + h.n + '" src="media/house-' + h.n + '-night.jpg?v=7" alt="" loading="lazy">' : '<img src="media/house-' + h.n + '-night.jpg?v=7" alt="" loading="lazy">' + glow(h, 'house-' + h.n + '-light', h.own.w, h.own.h, h.own.light);
const onScene = HOUSES.filter(h => !h.own), apart = HOUSES.filter(h => h.own);
function scene() {
  const src = innerWidth < 700 ? 'scene-night-sm' : 'scene-night';
  return '<div class="cam" id="cam"><img src="media/' + src + '.jpg?v=7" alt="Дома Golden House в снегу, за ними хребет">' + onScene.map(h => glow(h, 'light-' + h.n, SCENE.w, SCENE.h, h.light)).join('') +
    onScene.map(h => '<div class="hit" data-hit="' + h.n + '" style="left:' + pct(h.x[0], SCENE.w) + ';width:' + pct(h.x[1] - h.x[0], SCENE.w) + '"></div>').join('') + '</div>' +
    apart.map(h => '<div class="solo-shot" id="solo-' + h.n + '"><div>' + ownShot(h) + '</div></div>').join('');
}
function houseTag(h) {
  const st = status(h), t = type(h);
  const near = st === 'busy' && S.from && S.to && nearestFor(h, S.from, S.to);
  const note = st === 'busy' ? (near ? 'свободен ' + range(...near) : 'занят') : st === 'small' ? 'до ' + t.max + ' гостей' : S.from && S.to ? rub(quote(h, S.from, S.to).total) : 'до ' + t.max + ' гостей';
  return { st, note, near, label: 'Дом ' + h.n + ', ' + t.short.toLowerCase() + ', ' + (st === 'busy' ? 'занят на эти даты' + (near ? ', ' + note : '') : st === 'small' ? 'вмещает только до ' + t.max + ' гостей' : note) };
}
function paintStreet() {
  const box = $('#tags'); if (!box) return;
  const tag = h => '<button type="button" class="tag" data-house="' + h.n + '">' + (h.own ? '<span class="pano"><span style="aspect-ratio:' + h.own.w + '/' + h.own.h + ';transform:translateY(-' + h.own.shift + '%)">' + ownShot(h) + '</span></span>' : '') + '<img src="' + img(h.pic) + '" alt="" loading="lazy"><b>' + h.n + '</b><span class="cap"><em></em><small></small></span></button>';
  if (!box.children.length) box.innerHTML = onScene.map(tag).join('') + (apart.length ? '<p class="apart">И ещё ' + apart.length + ' ' + plural(apart.length, 'дом', 'дома', 'домов') + ' на территории</p>' : '') + '<div class="apart-row">' + apart.map(tag).join('') + '</div>';
  HOUSES.forEach(h => {
    const { st, note, near, label } = houseTag(h), b = $('[data-house="' + h.n + '"]', box), on = S.house === h.n;
    b.className = 'tag ' + st + (h.own ? ' own' : '') + (st === 'free' ? '' : ' dim'); b.disabled = st !== 'free' && !near; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', label); $('.cap small', b).textContent = note; $('.cap em', b).textContent = type(h).short + (on ? ', выбран' : st === 'busy' ? ', занят' : '');
    $$('.glow-' + h.n).forEach(g => { g.classList.toggle('on', st === 'free'); g.classList.toggle('picked', on); });
    const hit = $('[data-hit="' + h.n + '"]'); if (hit) hit.classList.toggle('can', st === 'free' || !!near);
  });
  camera();
}
let camAt = 3;
const isPhone = () => innerWidth < 700;
function camera() {
  const c = $('#cam'); if (!c) return; const b = c.parentElement, w = b.clientWidth, h = b.clientHeight, phone = isPhone(), f = house(camAt);
  const gap = innerWidth <= 1200 ? 90 : 150, k = Math.max(w / (SCENE.r - SCENE.l), h / SCENE.h) * (phone ? 1.02 : 1), fx = phone && f.x ? (f.x[0] + f.x[1]) / 2 : phone ? SCENE.r : (SCENE.l + SCENE.r) / 2;
  const x = Math.min(-SCENE.l * k, Math.max(w - SCENE.r * k, w / 2 - fx * k));
  const y = Math.min(0, Math.max(h - SCENE.h * k, h - gap - 1210 * k));
  c.style.width = SCENE.w * k + 'px'; c.style.height = SCENE.h * k + 'px'; c.style.transform = 'translate(' + x + 'px,' + y + 'px)';
  apart.forEach(a => {
    const box = $('#solo-' + a.n), el = box.firstElementChild, q = Math.max(w / a.own.w, h / a.own.h);
    box.classList.toggle('on', phone && camAt === a.n);
    el.style.width = a.own.w * q + 'px'; el.style.height = a.own.h * q + 'px'; el.style.transform = 'translate(' + (w - a.own.w * q) / 2 + 'px,' + Math.min(0, Math.max(h - a.own.h * q, h - 64 - a.own.base * q)) + 'px)';
  });
}
function followTags() {
  const box = $('#tags'); if (!box || !isPhone()) return; const mid = box.scrollLeft + box.clientWidth / 2;
  const near = $$('.tag', box).reduce((a, b) => Math.abs(b.offsetLeft + b.offsetWidth / 2 - mid) < Math.abs(a.offsetLeft + a.offsetWidth / 2 - mid) ? b : a);
  if (+near.dataset.house !== camAt) { camAt = +near.dataset.house; camera(); }
}
const showTag = n => { const box = $('#tags'), b = box && $('[data-house="' + n + '"]', box); if (b && isPhone()) box.scrollTo({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' }); };
function calendar() {
  const t = day(TODAY), ref = cur() || pool().slice().sort((a, b) => type(a).price[0] - type(b).price[0])[0] || street()[0];
  const months = [0, 1].map(i => {
    const first = new Date(t.getFullYear(), t.getMonth() + S.off + i, 1), y = first.getFullYear(), m = first.getMonth();
    let cells = '<i></i>'.repeat((first.getDay() + 6) % 7);
    for (let n = 1; n <= new Date(y, m + 1, 0).getDate(); n++) {
      const d = iso(new Date(y, m, n)), past = d < TODAY, free = dayFree(d), end = canEnd(d), p = price(ref, d);
      const cls = ['d', !past && !free && !end ? 'busy' : '', d === S.from ? 'from' : '', d === S.to ? 'to' : '', S.to && d > S.from && d < S.to ? 'mid' : ''].join(' ');
      const note = past ? '' : free ? p.toLocaleString('ru-RU') : end ? 'выезд' : 'занято';
      cells += '<button type="button" class="' + cls + '" data-day="' + d + '"' + (free || end ? '' : ' disabled') + (d === S.from || d === S.to ? ' aria-pressed="true"' : '') +
        ' aria-label="' + fmt(d) + (past ? '' : free ? ', ' + (cur() ? '' : 'от ') + rub(p) + ' за ночь' : end ? ', только выезд' : ', занято') + '"><b>' + n + '</b><small>' + note + '</small></button>';
    }
    return '<div class="month"><h4>' + MONTHS[m] + ' ' + y + '</h4><div class="week" aria-hidden="true">' + ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'].map(x => '<span>' + x + '</span>').join('') + '</div><div class="days">' + cells + '</div></div>';
  }).join('');
  const hint = !S.from ? 'Когда заезжаете?' : !S.to ? 'Когда уезжаете?' : range(S.from, S.to) + ', ' + nText(nights(S.from, S.to).length);
  const n = S.from && S.to ? street().filter(h => state(h) === 'free').length : 0;
  return '<button type="button" class="round close" data-act="close" aria-label="Закрыть календарь">×</button><div class="cal-top"><button type="button" class="round" data-act="prev" aria-label="Предыдущий месяц"' + (S.off <= 0 ? ' disabled' : '') + '>‹</button><p aria-live="polite">' + hint +
    (S.from ? ' <button type="button" class="link" data-act="clear">Сбросить</button>' : '') + '</p><button type="button" class="round" data-act="next" aria-label="Следующий месяц"' + (S.off >= lastOff ? ' disabled' : '') + '>›</button></div><div class="months">' + months +
    '</div><p class="fine">Под числом цена в рублях за ночь' + (cur() ? ', дом № ' + S.house : ', самый доступный дом') + '.</p><div class="cal-foot">' + stepper() + '<button type="button" class="btn" data-act="show"' + (n ? '' : ' disabled') + '>' + (S.from && S.to ? 'Показать ' + n + ' ' + plural(n, 'свободный дом', 'свободных дома', 'свободных домов') : 'Выберите даты') + '</button></div>';
}
function stepper() {
  const max = MAX;
  return '<div class="guests"><span>' + gText(S.guests) + '</span><span><button type="button" class="round" data-act="less" aria-label="Меньше гостей"' + (S.guests < 2 ? ' disabled' : '') + '>−</button><button type="button" class="round" data-act="more" aria-label="Больше гостей"' + (S.guests >= max ? ' disabled' : '') + '>+</button></span></div>';
}
function bill(q) {
  const row = (a, b, k) => '<div' + (k ? ' class="' + k + '"' : '') + '><dt>' + a + '</dt><dd>' + b + '</dd></div>';
  return '<dl class="bill">' + q.groups.map(([p, n]) => row(nText(n) + ' по ' + rub(p), rub(p * n))).join('') +
    (q.disc ? row('Скидка ' + SITE.discount.pct + '% от ' + SITE.discount.nights + ' ночей', '−' + rub(q.disc), 'good') : '') +
    (q.promo ? row('Промокод ' + esc(S.promo), '−' + rub(q.promo), 'good') : '') +
    row('Итого', rub(q.total), 'total') + row('Предоплата ' + SITE.prepay + '%', rub(q.pre)) + '</dl>';
}
function message(q) {
  const x = EXTRAS.filter(e => S.extras.has(e.id)).map(e => e.t);
  return ['Новая бронь с сайта', 'Дом № ' + S.house + ', ' + type(cur()).short.toLowerCase(), 'Заезд: ' + fmt(S.from) + ', выезд: ' + fmt(S.to) + ' (' + nText(q.n) + ')', 'Гостей: ' + S.guests,
    'Итого: ' + rub(q.total) + ', предоплата: ' + rub(q.pre) + ' (' + S.pay.toLowerCase() + ')', x.length ? 'Пожелания: ' + x.join(', ') : '', 'Имя: ' + S.f.name, 'Телефон: ' + S.f.tel, S.f.note ? 'Комментарий: ' + S.f.note : ''].filter(Boolean).join('\n');
}
function order() {
  const h = cur(); if (!h) return '';
  const t = type(h), q = canBook(h, S.from, S.to) ? quote(h, S.from, S.to) : null;
  const left = '<div class="or-house"><h2>Дом № ' + h.n + '</h2><p class="lead">' + t.text + '</p><div class="or-pics">' + (t.id === 'big' ? [0, 2, 3, 6] : [0, 1, 2, 3]).map(i => '<button type="button" data-photo="' + i + '" data-of="' + t.id + '" aria-label="Открыть фото: ' + t.photos[i][1] + '"><img src="' + img(t.photos[i][0]) + '" alt="' + t.photos[i][1] + '"></button>').join('') + '</div><p class="fine">Номера домов, занятые даты, цены весны, лета и Нового года, скидка и предоплата показаны для примера.</p></div>';
  const dates = '<div class="pair"><div><small>Заезд с ' + SITE.checkIn + '</small><b>' + (S.from ? fmt(S.from) : 'не выбран') + '</b></div><div><small>Выезд до ' + SITE.checkOut + '</small><b>' + (S.to ? fmt(S.to) : 'не выбран') + '</b></div></div>';
  let right;
  if (S.step === 'done' && q) right = '<div class="done"><h3>' + (SITE.demo ? 'Так заявку увидит администратор' : 'Заявка готова') + '</h3><p>' + (SITE.demo ? 'Это концепт: дом не забронирован, данные никуда не отправлены.' : 'Отправьте сообщение в WhatsApp, и мы подтвердим даты.') + '</p><pre class="bubble">' + esc(message(q)) + '</pre>' +
    (SITE.demo ? '' : '<a class="btn wide" target="_blank" rel="noopener" href="' + SITE.wa + '?text=' + encodeURIComponent(message(q)) + '">Открыть WhatsApp</a>') + '<button type="button" class="btn ghost wide" data-act="again">Новое бронирование</button></div>';
  else if (!q) right = dates + '<p>Дом выбран. Осталось указать даты, и мы посчитаем стоимость.</p><button type="button" class="btn wide" data-act="open">Выбрать даты</button>';
  else if (S.step === 'form') right = dates + bill(q) + '<form id="form"><label>Имя<input name="name" required autocomplete="name" value="' + esc(S.f.name || '') + '"></label><label>Телефон<input name="tel" type="tel" required autocomplete="tel" placeholder="+7 (___) ___-__-__" value="' + esc(S.f.tel || '') + '"></label><label>Комментарий<textarea name="note" rows="2">' + esc(S.f.note || '') + '</textarea></label>' +
    '<fieldset><legend>Как внести предоплату</legend>' + ['Перевод', 'СБП'].map(p => '<label class="opt"><input type="radio" name="pay" value="' + p + '"' + (S.pay === p ? ' checked' : '') + '>' + p + '</label>').join('') + '</fieldset>' +
    '<label class="opt"><input type="checkbox" name="ok" required' + (S.f.ok ? ' checked' : '') + '>Согласен на обработку персональных данных</label>' + (SITE.demo ? '<p class="fine">Это концепт: бронь не создаётся, введённые данные никуда не уходят.</p>' : '') + '<button class="btn wide">Забронировать</button><button type="button" class="btn ghost wide" data-act="back">Назад</button></form>';
  else right = dates + '<fieldset class="ex"><legend>Что учесть</legend>' + EXTRAS.map(x => '<label class="opt"><input type="checkbox" data-extra="' + x.id + '"' + (S.extras.has(x.id) ? ' checked' : '') + '><span>' + x.t + '<small>' + x.x + '</small></span></label>').join('') + '</fieldset>' + bill(q) +
    (S.promo ? '<p class="fine">Промокод применён. <button type="button" class="link" data-act="nopromo">Убрать</button></p>' : '<div class="promo"><input id="promo" aria-label="Промокод" placeholder="Промокод" autocomplete="off"><button type="button" class="btn ghost" data-act="promo">Применить</button></div>' + (S.promoErr ? '<p class="err" role="alert">' + S.promoErr + '</p>' : '')) +
    '<button type="button" class="btn wide" data-act="form">Перейти к оформлению</button>';
  return '<div class="in or">' + left + '<aside class="sum">' + right + '</aside></div>';
}
function litText() {
  if (S.moved) return S.moved;
  if (!S.from || !S.to) return 'Укажите даты, и в занятых домах погаснет свет.';
  const n = street().filter(h => state(h) === 'free').length, r = range(S.from, S.to);
  if (n) return (n === 1 ? 'Свободен 1 дом' : (n < 5 ? 'Свободны ' : 'Свободно ') + n + ' ' + plural(n, 'дом', 'дома', 'домов')) + ' на ' + r + '. ' + (S.house ? 'Ваш дом № ' + S.house + '.' : n === 1 ? 'Нажмите на него, чтобы выбрать.' : 'Выберите любой, где горит свет.');
  const x = nearest(S.from, S.to, S.guests);
  return 'На ' + r + ' всё занято.' + (x ? ' <button type="button" class="link" data-near="' + x + '">Показать ' + range(...x) + '</button>' : ' Попробуйте меньше ночей.');
}
function bar() {
  const h = cur(), q = h && canBook(h, S.from, S.to) ? quote(h, S.from, S.to) : null;
  return '<button type="button" class="dates" data-act="open"><small>Даты</small><b>' + (S.from && S.to ? range(S.from, S.to) : 'Выбрать') + '</b></button>' + stepper() +
    (q ? '<button type="button" class="btn" data-act="order">Оформить за ' + rub(q.total) + '</button>' : S.from && S.to ? '' : '<button type="button" class="btn" data-act="open">Узнать, что свободно</button>');
}
const KEYS = ['data-day', 'data-act', 'data-extra'];
function refresh() {
  const el = document.activeElement, k = el && KEYS.find(a => el.hasAttribute && el.hasAttribute(a)), sel = k && '[' + k + '="' + el.getAttribute(k) + '"]';
  paintStreet();
  const put = (id, html) => { const e = $(id); if (e) e.innerHTML = html; };
  put('#cal', calendar()); put('#bar', bar()); put('#order', order()); put('#lit', litText());
  $$('.hero-dates').forEach(e => { e.innerHTML = '<span><small>Заезд</small><b>' + (S.from ? fmt(S.from) : 'Дата') + '</b></span><span><small>Выезд</small><b>' + (S.to ? fmt(S.to) : 'Дата') + '</b></span>'; });
  const g = $('#search select'); if (g) g.value = S.guests;
  const h = cur(), q = h && canBook(h, S.from, S.to) ? quote(h, S.from, S.to) : null, dates = S.from && S.to;
  $('#fab p').innerHTML = q ? '<b>' + rub(q.total) + '</b><small>дом № ' + h.n + ', ' + range(S.from, S.to) + '</small>' : dates ? '<b>' + range(S.from, S.to) + '</b><small>' + gText(S.guests) + ', <button type="button" class="link" data-act="open">изменить</button></small>' : '<b>от ' + rub(Math.min(...street().map(x => minPrice(type(x))))) + '</b><small>за дом, за ночь</small>';
  const fb = $('#fab .btn'); fb.dataset.act = q ? 'order' : dates ? 'street' : 'open'; fb.textContent = q ? 'Оформить' : dates ? 'Выбрать дом' : 'Выбрать даты';
  if (sel) { const n = $(sel); if (n) n.focus({ preventScroll: true }); }
}
const reset = () => { S.from = S.to = null; S.step = 'pick'; };
const minPrice = t => Math.min(...t.price);
const vid = (name, label) => '<video src="media/' + name + '.mp4" poster="media/' + name + '.jpg" muted loop playsinline preload="none" aria-label="' + label + '"></video>';
const ROOFS = '0,1107 62,1112 76,1120 246,986 262,990 864,1091 1138,957 1164,959 1500,1067 1500,2000 0,2000';
function hero() {
  const src = innerWidth < 700 ? 'hero-sm' : 'hero';
  return '<svg id="sky" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><defs><clipPath id="roofs"><polygon points="' + ROOFS + '"/></clipPath><linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2530" stop-opacity=".6"/><stop offset="1" stop-color="#1c2530" stop-opacity="0"/></linearGradient><linearGradient id="low" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d130c" stop-opacity="0"/><stop offset="1" stop-color="#1d130c" stop-opacity=".85"/></linearGradient></defs>' +
    '<image href="media/' + src + '.jpg" width="1500" height="2000"/><rect class="shade" width="1500" height="420" fill="url(#shade)"/><g id="sun"><g class="rise"><text class="wide" x="750" text-anchor="middle">Golden House</text><text class="tall" x="750" text-anchor="middle"><tspan x="750" y="0">Golden</tspan><tspan x="750" dy=".84em">House</tspan></text></g></g>' +
    '<image href="media/' + src + '.jpg" width="1500" height="2000" clip-path="url(#roofs)"/><rect y="1240" width="1500" height="760" fill="url(#low)"/></svg>';
}
function frameSky() {
  const v = $('#sky'); if (!v) return; const r = v.clientWidth / v.clientHeight, tall = r < 1;
  v.classList.toggle('is-tall', tall);
  const h = tall ? 1500 : Math.min(1500 / r, 1050), y = tall ? 330 : 1000 - Math.min(h * .53, 500);
  const x = Math.max(0, Math.min(560, 1500 - h * r));
  v.setAttribute('viewBox', tall ? x + ' ' + y + ' ' + Math.round(h * r) + ' ' + h : '0 ' + y + ' 1500 ' + h);
  $('.shade', v).setAttribute('y', y); $('#sun').dataset.y = tall ? 775 : 1022;
  $$('text', v).forEach(t => { t.setAttribute('transform', tall ? 'translate(' + (x + h * r / 2 - 750) + ' 0)' : ''); }); sink();
}
function sink() { const g = $('#sun'); if (g) g.setAttribute('transform', 'translate(0 ' + (+g.dataset.y + (calm ? 0 : Math.min(scrollY, 900) * .42)) + ')'); }
function countText(t) {
  const l = HOUSES.filter(h => h.t === t.id).map(h => h.n);
  return 'На базе ' + l.length + ' ' + plural(l.length, 'такой дом', 'таких дома', 'таких домов') + ': № ' + l.slice(0, -1).join(', ') + ' и ' + l.slice(-1) + '.';
}
function houseBlock(t, solo) {
  return '<article class="house" id="h-' + t.id + '"><div class="in house-top"><div><h' + (solo ? '1' : '3') + '>' + t.name + '</h' + (solo ? '1' : '3') + '><p class="lead">' + t.text + '</p><p class="count">' + countText(t) + '</p></div><div class="cost"><p><small>за дом, за ночь</small><b>от ' + rub(minPrice(t)) + '</b></p><button type="button" class="btn" data-choose="' + t.id + '">Выбрать даты</button></div></div>' +
    '<div class="film" tabindex="0" role="group" aria-label="' + t.name + ': фотографии, лента листается">' + t.photos.map((p, i) => '<button type="button" data-photo="' + i + '" data-of="' + t.id + '" aria-label="Открыть фото: ' + p[1] + '"><img src="' + img(p[0]) + '" alt="' + p[1] + '"' + (i > 2 ? ' loading="lazy"' : '') + '></button>').join('') + '</div>' +
    '<div class="in house-foot"><dl>' + t.spec.map(x => '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>').join('') + '</dl><div class="arrows"><button type="button" class="round" data-film="-1" aria-label="Предыдущие фото">‹</button><button type="button" class="round" data-film="1" aria-label="Следующие фото">›</button></div></div></article>';
}
const bookingBlock = () => '<section class="booking" id="booking"><div class="in bk-top"><div class="sky"><h2>Где горит свет, там&nbsp;свободно</h2><p id="lit" aria-live="polite"></p></div><div class="bar" id="bar"></div></div><div class="scene">' + scene() + '</div><div class="tags" id="tags" role="group" aria-label="Выбор дома"></div></section><section class="order" id="order"></section>';
const stars = n => '<span class="stars" style="--n:' + n + '" role="img" aria-label="' + String(n).replace('.', ',') + ' из 5"></span>';
function reviewsBlock() {
  const place = (url, name, n, c) => '<a href="' + url + '" target="_blank" rel="noopener">' + stars(n) + '<span><b>' + String(n).replace('.', ',') + '</b> ' + name + ' <small>' + c + ' оценок</small></span></a>';
  return '<section class="reviews" id="reviews"><div class="in rev-top"><h2>Отзывы гостей</h2><div class="rate">' + place(SITE.gis, '2ГИС', 5, 59) + place(SITE.yandex, 'Яндекс Карты', 4.5, 10) + '</div></div>' +
    '<div class="revs" id="revs" tabindex="0" role="group" aria-label="Карусель отзывов">' + REVIEWS.map(r => '<article class="rev"><img src="' + img(r.p) + '" alt="" loading="lazy" style="object-position:' + r.pos + '"><div><p class="who"><i aria-hidden="true">' + r.n[0] + '</i><span><b>' + r.n + '</b><small>Отзыв ' + (r.s === '2ГИС' ? 'из 2ГИС' : 'с Яндекс Карт') + ', ' + r.d + '</small></span></p><h3>' + r.h + '</h3><p class="what">' + r.t + '</p><a href="' + (r.s === '2ГИС' ? SITE.gis : SITE.yandex) + '" target="_blank" rel="noopener">Открыть в ' + (r.s === '2ГИС' ? '2ГИС' : 'Яндекс Картах') + '</a></div></article>').join('') + '</div>' +
    '<div class="in rev-nav"><p class="fine">Отзывы кратко пересказаны, на фото база.</p><div class="dots">' + REVIEWS.map((r, i) => '<button type="button" data-dot="' + i + '" aria-label="Отзыв ' + (i + 1) + ', ' + r.n + '"></button>').join('') + '</div><div class="arrows"><button type="button" class="round" data-rev="-1" aria-label="Предыдущий отзыв">‹</button><button type="button" class="round" data-rev="1" aria-label="Следующий отзыв">›</button></div></div></section>';
}
let revAt = 0;
const revTo = i => { const l = $('#revs'), c = l.children[Math.max(0, Math.min(REVIEWS.length - 1, i))]; l.scrollTo({ left: c.offsetLeft - (l.clientWidth - c.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' }); };
function syncRevs() {
  const l = $('#revs'); if (!l) return; const mid = l.scrollLeft + l.clientWidth / 2, cs = [...l.children];
  revAt = cs.reduce((a, c, i) => Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid) < Math.abs(cs[a].offsetLeft + cs[a].offsetWidth / 2 - mid) ? i : a, 0);
  cs.forEach((c, i) => c.classList.toggle('now', i === revAt)); $$('[data-dot]').forEach((d, i) => d.setAttribute('aria-current', i === revAt));
  const [a, b] = $$('[data-rev]'); a.disabled = revAt === 0; b.disabled = revAt === cs.length - 1;
}
function home() {
  const opts = Array.from({ length: MAX }, (_, i) => i + 1).map(n => '<option value="' + n + '"' + (n === S.guests ? ' selected' : '') + '>' + gText(n) + '</option>').join('');
  return '<section class="hero">' + hero() + '<div class="in hero-low"><h1><span class="vh">Golden House. </span>Отдельные дома с&nbsp;террасами в&nbsp;горах Архыза</h1>' +
    '<form class="search" id="search"><button type="button" class="hero-dates" data-act="open" aria-label="Выбрать даты"></button><label>Гости<select name="guests">' + opts + '</select></label><button class="btn">Найти свободный дом</button></form></div></section>' +
    '<section class="intro"><div class="in"><img class="i1" src="media/breakfast.jpg" alt="Завтрак на улице с видом на заснеженный хребет"><p>Завтракать можно на&nbsp;улице с&nbsp;видом на&nbsp;хребет. Вечером на&nbsp;террасах горят гирлянды, а&nbsp;во&nbsp;дворе разводят костёр.</p><img class="i2" src="media/night.jpg" alt="Ряд домов с гирляндами на террасах ночью"></div></section>' +
    '<section class="stay" id="houses"><div class="in"><h2>Дома на&nbsp;четверых и&nbsp;на&nbsp;семерых</h2></div>' + houseBlock(TYPES.std) + houseBlock(TYPES.big) + '</section>' + bookingBlock() +
    '<section class="yard" id="yard"><img src="media/yard.jpg" alt="Лужайка с шезлонгами, гамаком и соснами на фоне гор" loading="lazy"><div class="in yard-top"><h2>Общий двор с&nbsp;костром и&nbsp;мангалами</h2></div><ul class="in">' + YARD.map(y => '<li><h3>' + y[1] + '</h3><p>' + y[2] + '</p></li>').join('') + '</ul></section>' +
    '<section class="fun" id="fun"><div class="in fun-top"><h2>Чем заняться в&nbsp;Архызе</h2><p>Зимой до подъёмников около десяти минут на машине, прокаты лыж рядом. В тёплое время гости ездят к водопадам, на квадроциклах и верхом.</p></div><div class="in fun-row"><figure class="snow"><img src="media/winter.jpg" alt="Дома в снегу под белым хребтом на рассвете" loading="lazy"><figcaption><h3>Лыжи и сноуборд</h3><p>Вид с базы зимним утром.</p></figcaption></figure>' +
    FUN.map(f => '<figure>' + vid(f[0], f[1]) + '<figcaption><h3>' + f[1] + '</h3><p>' + f[2] + '</p>' + (f[3] ? '<label class="opt"><input type="checkbox" data-extra="' + f[3] + '"' + (S.extras.has(f[3]) ? ' checked' : '') + '>Добавить к брони</label>' : '') + '</figcaption></figure>').join('') + '</div></section>' +
    reviewsBlock() +
    '<section class="end" id="contacts"><div class="end-pic"><img src="media/autumn.jpg" alt="Крыши домов на фоне осеннего леса" loading="lazy"></div><div class="end-txt"><h2>Как нас найти</h2><p>' + SITE.address + '. Шестьсот метров до остановки «Архыз».</p><a class="tel" href="tel:' + SITE.tel + '">' + SITE.phone + '</a><p>Принимаем гостей круглосуточно. <a href="' + SITE.yandex + '" target="_blank" rel="noopener">Построить маршрут</a></p><iframe title="Golden House на карте" loading="lazy" src="https://yandex.ru/map-widget/v1/?ll=' + SITE.ll + '&z=17&ol=biz&oid=' + SITE.org + '"></iframe><div id="faq"><h3>Перед поездкой</h3>' + FAQ.map(f => '<details><summary>' + f[0] + '</summary><p>' + f[1] + '</p></details>').join('') + '</div></div></section>';
}
function typePage(t) {
  return '<section class="stay solo"><div class="in"><a class="link" href="#home" data-to="houses">Все дома</a></div>' + houseBlock(t, true) + '<div class="in"><ul class="inside">' + INSIDE.map(x => '<li>' + x + '</li>').join('') + '</ul><p class="fine">Дома одного вида немного отличаются цветом мебели и отделкой.</p></div></section>' +
    bookingBlock() + '<section class="stay">' + houseBlock(t.id === 'std' ? TYPES.big : TYPES.std) + '</section>';
}
let pending = null, io;
const scrollToId = (id, smooth) => { const e = document.getElementById(id); if (e) e.scrollIntoView({ behavior: smooth && !calm ? 'smooth' : 'auto' }); };
function render() {
  const m = /^#dom\/(\w+)/.exec(location.hash), t = m && Object.hasOwn(TYPES, m[1]) && TYPES[m[1]];
  only(t ? t.id : null);
  $('#app').innerHTML = t ? typePage(t) : home();
  document.title = t ? t.name + ', концепт сайта Golden House' : 'Концепт сайта Golden House, Архыз';
  refresh(); watch();
  frameSky(); topBar(); syncRevs();
  if ($('#revs')) $('#revs').addEventListener('scroll', syncRevs, { passive: true });
  if ($('#tags')) { $('#tags').addEventListener('scroll', followTags, { passive: true }); camAt = S.house || (S.only === 'big' ? 1 : 3); camera(); requestAnimationFrame(() => showTag(camAt)); }
  if (pending) { const id = pending; pending = null; requestAnimationFrame(() => scrollToId(id)); } else scrollTo(0, 0);
}
function only(id) {
  S.only = id;
  if (cur() && !fits(cur())) S.house = null;
  if (S.step === 'form') S.step = 'pick';
}
function go(id) { if (S.only && id !== 'booking') { pending = id; if (location.hash === '#home') render(); else location.hash = 'home'; } else scrollToId(id, true); }
const vio = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause()), { threshold: .35 });
const topBar = () => $('.top').classList.toggle('over', !!$('.hero') && scrollY < 40);
function watch() {
  if (io) io.disconnect(); const seen = new Set();
  io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)); $('#fab').classList.toggle('away', seen.size > 0); }, { rootMargin: '-90px 0px -45% 0px' });
  $$('video').forEach(v => { if (!calm) vio.observe(v); else v.controls = true; });
  $$('.hero, .stay, #order').forEach(e => io.observe(e));
}
let lbI = 0, lbT = 'std';
function lightbox() {
  const p = TYPES[lbT].photos, d = $('#lb');
  d.innerHTML = '<figure><img src="' + img(p[lbI][0]) + '" alt="' + p[lbI][1] + '"><figcaption>' + p[lbI][1] + ', ' + (lbI + 1) + ' из ' + p.length + '</figcaption></figure><button type="button" class="round prev" data-lb="-1" aria-label="Предыдущее фото">‹</button><button type="button" class="round next" data-lb="1" aria-label="Следующее фото">›</button><button type="button" class="round close" data-lb="0" aria-label="Закрыть">×</button>';
  if (!d.open) d.showModal();
}
let swipeX = null;
$('#lb').addEventListener('touchstart', e => { swipeX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
$('#lb').addEventListener('touchend', e => { if (swipeX === null) return; const dx = e.changedTouches[0].clientX - swipeX; swipeX = null; if (Math.abs(dx) > 45) lbMove(dx < 0 ? 1 : -1); }, { passive: true });
const lbMove = n => { const len = TYPES[lbT].photos.length; lbI = (lbI + n + len) % len; lightbox(); };
$('#lb').addEventListener('keydown', e => { if (e.key === 'ArrowRight') lbMove(1); if (e.key === 'ArrowLeft') lbMove(-1); });
const digits = v => { let d = v.replace(/\D/g, ''); if (/^[78]/.test(d)) d = d.slice(1); return d.slice(0, 10); };
function maskTel(el) {
  const n = digits(el.value);
  el.value = n ? '+7 (' + n.slice(0, 3) + (n.length > 3 ? ') ' + n.slice(3, 6) : '') + (n.length > 6 ? '-' + n.slice(6, 8) : '') + (n.length > 8 ? '-' + n.slice(8) : '') : el.value.startsWith('+') ? '+7' : '';
  el.setCustomValidity(/^[3-9]\d{9}$/.test(n) ? '' : 'Введите номер полностью: +7 и 10 цифр');
}
function setMenu(open) { $('#nav').classList.toggle('open', open); $('#burger').setAttribute('aria-expanded', open); $('#burger').textContent = open ? 'Закрыть' : 'Меню'; }
const dropHouse = () => { if (cur() && (!fits(cur()) || (S.from && S.to && !canBook(cur(), S.from, S.to)))) S.house = null; };
function lightUp() { const free = street().filter(h => status(h) === 'free'), n = free.find(h => h.t === S.want) || free[0]; if (n && !S.house) { camAt = n.n; camera(); showTag(n.n); } }
const ACT = {
  open() { $('#cal').showModal(); }, close() { $('#cal').close(); },
  show() { $('#cal').close(); const top = $('#booking').getBoundingClientRect().top; if (Math.abs(top) > 200) scrollToId('booking', true); setTimeout(lightUp, calm ? 0 : 500); },
  street() {
    if (!isPhone() || Math.abs($('#booking').getBoundingClientRect().top) > 160) return void setTimeout(() => scrollToId('booking', true));
    if (state(house(camAt)) === 'free') S.house = camAt; else setTimeout(lightUp);
  },
  order() { setTimeout(() => scrollToId('order', true)); },
  prev() { S.off--; }, next() { S.off++; }, clear() { reset(); }, less() { S.guests--; }, more() { S.guests++; dropHouse(); if (S.from && !pool().some(h => S.to ? canBook(h, S.from, S.to) : isFree(h, S.from))) reset(); },
  form() { S.step = 'form'; }, back() { S.step = 'pick'; }, nopromo() { S.promo = ''; },
  again() { reset(); S.house = null; S.extras.clear(); S.promo = ''; },
  promo() { const v = $('#promo').value.trim().toUpperCase(); if (Object.hasOwn(SITE.promo, v)) { S.promo = v; S.promoErr = ''; } else S.promoErr = v ? 'Такого промокода нет. Проверьте написание.' : 'Введите промокод.'; }
};
const saveForm = () => { const f = $('#form'); if (f) S.f = { name: f.elements.name.value.trim(), tel: f.elements.tel.value, note: f.elements.note.value.trim(), ok: f.elements.ok.checked }; };
const monthOff = s => { const t = day(TODAY), x = day(s); return Math.max(0, Math.min(lastOff, (x.getFullYear() - t.getFullYear()) * 12 + x.getMonth() - t.getMonth())); };
document.addEventListener('click', e => {
  if (e.target.closest('[data-day],[data-act],[data-house],[data-near]')) S.moved = '';
  if (e.target.id === 'cal') { e.target.close(); return; }
  if (e.target.dataset.hit) { const b = $('.tag[data-house="' + e.target.dataset.hit + '"]'); if (b && !b.disabled) b.click(); return; }
  if (e.target.id === 'lb') { e.target.close(); return; }
  const t = e.target.closest('button,a'); if (!t) return; const d = t.dataset;
  if (t.id === 'burger') return setMenu(!$('#nav').classList.contains('open'));
  if (d.film) { const f = $('.film', t.closest('.house')); f.scrollBy({ left: d.film * f.clientWidth * .7, behavior: calm ? 'auto' : 'smooth' }); return; }
  if (d.to) { e.preventDefault(); setMenu(false); return go(d.to); }
  if (d.lb !== undefined) return +d.lb ? lbMove(+d.lb) : $('#lb').close();
  if (d.photo !== undefined) { lbI = +d.photo; lbT = d.of; return lightbox(); }
  if (d.choose) { S.want = d.choose; return ACT.open(); }
  if (d.rev) return revTo(revAt + +d.rev);
  if (d.dot) return revTo(+d.dot);
  if (d.near) { [S.from, S.to] = d.near.split(','); S.house = null; S.off = monthOff(S.from); refresh(); return lightUp(); }
  if (d.house && state(house(+d.house)) === 'busy') {
    const h = house(+d.house), was = range(S.from, S.to), x = nearestFor(h, S.from, S.to); if (!x) return;
    [S.from, S.to] = x; S.house = camAt = h.n; S.step = 'pick'; S.off = monthOff(x[0]); S.moved = 'Дом № ' + h.n + ' занят на ' + was + '. Поставили его ближайшие свободные даты: ' + range(...x) + '.';
    refresh(); return showTag(h.n);
  }
  if (d.house) { S.house = S.house === +d.house ? null : +d.house; S.step = 'pick'; if (cur() && S.from && !S.to && !isFree(cur(), S.from)) reset(); if (S.house) camAt = S.house; refresh(); return showTag(+d.house); }
  if (d.day) {
    if (canEnd(d.day)) S.to = d.day; else if (dayFree(d.day)) { S.from = d.day; S.to = null; }
    S.step = 'pick'; return refresh();
  }
  if (d.act) { saveForm(); ACT[d.act](); refresh(); if (d.act === 'form') { $('.sum').scrollIntoView({ block: innerWidth <= 1200 ? 'start' : 'nearest', behavior: calm ? 'auto' : 'smooth' }); $('#form [name=name]').focus({ preventScroll: true }); } }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.extra) { t.checked ? S.extras.add(t.dataset.extra) : S.extras.delete(t.dataset.extra); $$('[data-extra="' + t.dataset.extra + '"]').forEach(x => { x.checked = t.checked; }); }
  if (t.name === 'pay') S.pay = t.value;
  if (t.name === 'guests') { S.guests = +t.value; dropHouse(); refresh(); }
});
document.addEventListener('input', e => { if (e.target.name === 'tel') maskTel(e.target); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'promo') { e.preventDefault(); $('[data-act=promo]').click(); } if (e.key === 'Escape') setMenu(false); });
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target;
  if (f.id === 'form') { saveForm(); S.step = 'done'; refresh(); $('.sum').scrollIntoView({ block: innerWidth <= 1200 ? 'start' : 'nearest' }); return; }
  if (f.id === 'search') { if (S.from && S.to) ACT.show(); else ACT.open(); }
});
addEventListener('scroll', () => { sink(); topBar(); }, { passive: true });
addEventListener('resize', () => { frameSky(); camera(); syncRevs(); });
addEventListener('hashchange', render);
render();
