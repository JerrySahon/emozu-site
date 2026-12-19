(() => {
  'use strict';
  const views = [...document.querySelectorAll('[data-view]')];
  const normalized = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('ё', 'е');
  const directories = new Map();
  const laneNames = ['Для первого пилота · 1–25', 'Для оценки отдельных задач · 26–65', 'Для развития партнёрств · 66–100'];
  for (const area of document.querySelectorAll('.directory')) {
    const form = area.querySelector('form');
    const container = area.querySelector('.records');
    const records = [...container.children].map(el => ({
      el, rank: Number(el.dataset.number), audience: Number(el.dataset.followers || 0),
      text: normalized(el.textContent), category: el.dataset.cat, geo: el.dataset.geo, date: el.dataset.date
    }));
    const sorters = {
      rank: (a, b) => a.rank - b.rank,
      audience: (a, b) => b.audience - a.audience || a.rank - b.rank,
      recent: (a, b) => dateKey(b.date, '').localeCompare(dateKey(a.date, '')) || a.rank - b.rank,
      calendar: (a, b) => dateKey(a.date, '9999').localeCompare(dateKey(b.date, '9999')) || a.rank - b.rank
    };
    function dateKey(date, unknown) {
      if (!/^\d{4}/.test(date)) return unknown;
      if (unknown && date.length === 4) return date + '-99';
      return date;
    }
    function render() {
      const fields = form.elements;
      const words = normalized(fields.q.value.trim()).split(/\s+/).filter(Boolean);
      const chosen = fields.sort.value;
      const visible = records.filter(row => (!fields.cat.value || fields.cat.value === row.category)
        && (!fields.geo.value || fields.geo.value === row.geo)
        && (chosen !== 'calendar' || row.category === 'Календарь')
        && words.every(word => row.text.includes(word))).sort(sorters[chosen]);
      const nodes = document.createDocumentFragment();
      let lastGroup = -1;
      for (const row of visible) {
        if (area.id === 'people' && chosen === 'rank') {
          const group = row.rank <= 25 ? 0 : row.rank <= 65 ? 1 : 2;
          if (group !== lastGroup) {
            const heading = document.createElement('h2');
            heading.className = 'lane';
            heading.textContent = laneNames[group];
            nodes.append(heading);
            lastGroup = group;
          }
        }
        nodes.append(row.el);
      }
      container.replaceChildren(nodes);
      area.querySelector('[data-count]').textContent = (area.id === 'people' ? 'Контакты' : 'Материалы') + ' · ' + visible.length + ' из ' + records.length;
      area.querySelector('.empty').hidden = visible.length > 0;
      area.querySelector('.reset').hidden = !(words.length || fields.cat.value || fields.geo.value || chosen !== 'rank');
    }
    function reset() { form.reset(); render(); }
    form.addEventListener('submit', e => e.preventDefault());
    form.addEventListener('input', event => {
      const fields = form.elements;
      if (fields.sort.value === 'calendar') {
        if (event.target === fields.sort) fields.cat.value = 'Календарь';
        else if (event.target === fields.cat && fields.cat.value !== 'Календарь') fields.sort.value = 'rank';
      }
      render();
    });
    area.querySelector('.reset').addEventListener('click', () => { reset(); form.elements.q.focus(); });
    directories.set(area.id, {reset});
    render();
  }

  function navigate(moveFocus) {
    const key = location.hash.slice(1);
    const entry = /^(person|material)-(\d+)$/.exec(key);
    const area = entry ? (entry[1] === 'person' ? 'people' : 'overview') : (directories.has(key) ? key : 'start');
    const view = document.getElementById(area);
    for (const v of views) v.hidden = v !== view;
    document.querySelectorAll('.sitehead nav a').forEach(a => {
      if (a.hash === '#' + area) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.title = (area === 'people' ? '100 контактов · ' : area === 'overview' ? 'Аутизм в Дубае · ' : '') + 'Emozu UAE Opportunities';
    if (entry) {
      if (!document.getElementById(key)) directories.get(area).reset();
      const item = document.getElementById(key);
      if (item) {
        item.querySelector('details').open = true;
        item.tabIndex = -1;
        item.focus({preventScroll:true});
        item.scrollIntoView({block:'start'});
        return;
      }
    }
    if (moveFocus) view.querySelector('h1').focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  window.addEventListener('hashchange', () => navigate(true));
  document.addEventListener('click', async event => {
    const anchor = event.target.closest('a[href^="#"]');
    if (anchor && anchor.hash === location.hash) navigate(true);
    const button = event.target.closest('.copy');
    if (!button) return;
    try {
      await navigator.clipboard.writeText(button.dataset.url);
      button.textContent = 'Ссылка скопирована ✓';
      setTimeout(() => { button.textContent = 'Скопировать ссылку'; }, 2300);
    } catch {
      let url = button.parentElement.querySelector('.url-field');
      if (!url) {
        url = document.createElement('input');
        url.className = 'url-field';
        url.readOnly = true;
        url.value = button.dataset.url;
        url.setAttribute('aria-label', 'Адрес LinkedIn для копирования');
        button.parentElement.append(url);
      }
      url.focus(); url.select();
    }
  });
  navigate(false);
})();
