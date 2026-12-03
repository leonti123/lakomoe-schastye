/* Capture the original markup once, before app.js fills the dynamic sections. */
const siteContent = (() => {
  const fields = {texts: [], photos: [], links: []};
  const bindings = [];
  const destinations = new Map();
  function bind(group, key, title, label, value, apply) {
    fields[group].push({key, title, label, value});
    bindings.push(data => apply(data[group][key] ?? value));
  }

  bind('texts', 'page-title', 'Страница', 'Название вкладки', document.title, value => document.title = value);
  const description = document.querySelector('meta[name="description"]');
  bind('texts', 'page-description', 'Страница', 'Описание страницы', description.content, value => description.content = value);

  const regions = document.querySelectorAll('.mock, header.hd, main section, footer.ft, .fab, #dlg');
  for (const region of regions) {
    const prefix = region.id || region.classList[0];
    const title = region.querySelector('h2,h1')?.textContent.trim() || region.getAttribute('aria-label') ||
      ({mock:'Сообщение о макете', hd:'Шапка', ft:'Подвал', fab:'Плавающая кнопка', dlg:'Карточка товара'})[prefix];
    const walker = document.createTreeWalker(region, NodeFilter.SHOW_TEXT);
    let node, i = 0;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      const raw = node.nodeValue;
      if (!raw.trim() || parent.closest('#gwrite,#master-open,#kmore,#gopen,#form [type="submit"]')) continue;
      if (parent.closest('a[href^="tel:"]') && raw.includes('+7')) continue;
      if (parent.matches('option') && !parent.hasAttribute('value')) parent.value = raw.trim();
      // Preserve draft keys after retiring two contact labels.
      if (prefix === 'zakaz' && i === 29) i += 2;
      const textNode = node;
      bind('texts', prefix + '-' + i++, title, '', raw.trim(), value => {
        textNode.nodeValue = raw.replace(/\S[\s\S]*\S|\S/, () => value);
      });
    }
    region.querySelectorAll('[aria-label], img[alt]:not([alt=""])').forEach((element, j) => {
      const attr = element.hasAttribute('aria-label') ? 'aria-label' : 'alt';
      bind('texts', prefix + '-label-' + j, title, 'Описание · ' + element.getAttribute(attr),
        element.getAttribute(attr), value => element.setAttribute(attr, value));
    });
    for (const input of region.querySelectorAll('[placeholder],#gtext')) {
      const attr = input.hasAttribute('placeholder') ? 'placeholder' : 'value';
      bind('texts', input.id + '-' + attr, title, 'Подсказка · ' + (input.labels[0]?.textContent.trim() || ''),
        input.getAttribute(attr), value => input.setAttribute(attr, value));
    }
    region.querySelectorAll('img[src]').forEach((img, j) => {
      bind('photos', prefix + '-' + j, title, img.alt || 'Фото ' + (j + 1),
        img.getAttribute('src'), path => img.setAttribute('src', photoSrc(path)));
    });
    for (const link of region.querySelectorAll('a[href]:not([href^="#"]):not(#master-open)')) {
      const href = link.getAttribute('href');
      if (!destinations.has(href)) destinations.set(href, []);
      destinations.get(href).push(link);
    }
  }

  // Keep the existing editor keys when adding the MAX contact.
  const maxContact = document.getElementById("max-contact");
  const maxUrl = maxContact.getAttribute("href");
  destinations.delete(maxUrl);
  destinations.set(maxUrl, [maxContact]);

  for (const [href, anchors] of destinations) {
    const phone = href.startsWith('tel:');
    // url-5 belonged to a retired contact.
    const index = fields.links.length;
    const key = phone ? 'phone' : 'url-' + (index >= 5 ? index + 1 : index);
    const label = phone ? 'Телефон во всех разделах' : anchors[0].textContent.trim();
    bind('links', key, 'Контакты', label, phone ? anchors[0].textContent.trim() : href, value => {
      for (const anchor of anchors) {
        if (phone) {
          anchor.href = 'tel:' + value.replace(/[^+\d]/g, '');
          (anchor.querySelector('b') || anchor).textContent = value;
        } else if (/^https?:\/\//i.test(value)) anchor.href = value;
      }
    });
  }

  const defaults = {
    more:'Показать ещё', details:'Подробнее', quote:'по расчёту', from:'от',
    bento:'Бенто-торт', cake:'Торт на заказ', set:'Наборы и десерты',
    size:'Размер', filling:'Начинка', bentoBadge:'бенто',
    openBow:'Развязать бант', closeBow:'Завязать снова', inscription:'Ваша надпись',
    giftSummary:'Бенто {вес}, {диаметр}, на {порции}. Начинка {начинка}, лента {лента}. Ложечка, свечка и пакет с сердечками входят в цену.',
    cakeSummary:'Торт {вес} кг на {гости} гостей: {торт}. Коробку{печать} посчитаю отдельно.{декор} Перевес не доплачиваете.',
    print:' и сахарную картинку', berries:' Ягоды и декор посчитаю по эскизу.',
    giftUnavailable:'Сейчас нет вариантов для сборки подарка.', calcUnavailable:'Сейчас нет начинок для расчёта.',
    giftOrder:'Бенто {вес}, начинка {начинка}, лента {лента}{надпись}, {цена}', giftNote:', надпись «{текст}»',
    cakeOrder:'Торт {вес} кг на {гости} гостей, {начинка}{печать}{декор}, примерно {цена}',
    printOrder:', сахарная картинка', decorOrder:', декор по эскизу', itemFilling:'начинка {начинка}',
    invalidName:'Укажите имя.', invalidPhone:'Проверьте номер телефона.',
    reviewSource:'ВКонтакте', submit:'Отправить заявку', sending:'Отправляем…'
  };
  for (const [key, value] of Object.entries(defaults)) {
    fields.texts.push({key:'ui-' + key, title:'Подписи и результаты', value});
  }
  function text(key, values = {}) {
    const template = window.SITE_DATA.texts['ui-' + key] ?? defaults[key];
    return template.replace(/\{([^}]+)\}/g, (match, name) => values[name] ?? match);
  }
  let previews = {};
  function photoSrc(path) { return previews[path] ? 'data:image/jpeg;base64,' + previews[path] : path; }
  function apply(data, uploaded = {}) {
    previews = uploaded;
    for (const update of bindings) update(data);
  }
  return {fields, apply, text, photoSrc};
})();
