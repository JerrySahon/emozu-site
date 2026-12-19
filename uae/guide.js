(() => {
  'use strict';
  const views = [...document.querySelectorAll('[data-view]')];
  const directories = new Map();
  const clean = text => text.toLowerCase().replaceAll('ё','е').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const current = () => location.hash.slice(1) || 'start';
  const stepKeys = ['start','examples','routes'];
  const lanes = ['Для первой проверки идеи · места 1–25','Для отдельных задач · места 26–65','Для развития партнёрств · места 66–100'];
  const presets = {
    families: ['overview',null],
    science: ['overview',['Технологии','Исследования']],
    news: ['overview',['Новости','Практика DAC']],
    city: ['overview',['Город','Транспорт']],
    agenda: ['overview',['Календарь']],
    center: ['people',['Dubai Autism Center']],
    devices: ['people',['Разработчики устройств']],
    funds: ['people',['Инвесторы и фонды']]
  };
  const familyStories = new Set([11,14,16,18,19,23,24,25,28,39,65,68,69,70,73,74,75,76,77,78,79,80,81,91,99,105,106]);
  const chunk = 8;
  for (const section of document.querySelectorAll('.directory')) {
    const form = section.querySelector('form');
    const fields = form.elements;
    const list = section.querySelector('.records');
    const rows = [...list.children].map(el => ({
      id:el.id, el, rank:+el.dataset.number, followers:+(el.dataset.followers || 0),
      geo:el.dataset.geo, cat:el.dataset.cat, date:el.dataset.date || '', text:clean(el.textContent + ' ' + el.dataset.cat)
    }));
    const byId = new Map(rows.map(row => [row.id,row]));
    const more = section.querySelector('.more');
    const count = section.querySelector('[data-count]');
    const back = section.querySelector('.directory-back');
    const reset = section.querySelector('.reset');
    const empty = section.querySelector('.empty');
    let route = null, limit = chunk;
    const dateKey = (row, last) => !/^\d{4}/.test(row.date) ? (last ? '9999' : '') : row.date.length===4 && last ? row.date+'-99' : row.date;
    const compare = {
      rank:(a,b)=>a.rank-b.rank,
      audience:(a,b)=>b.followers-a.followers || a.rank-b.rank,
      recent:(a,b)=>dateKey(b,false).localeCompare(dateKey(a,false)) || a.rank-b.rank,
      calendar:(a,b)=>dateKey(a,true).localeCompare(dateKey(b,true)) || a.rank-b.rank
    };
    function render() {
      const words = clean(fields.q.value.trim()).split(/\s+/).filter(Boolean);
      const categorySet = presets[route]?.[1];
      const mode = fields.sort.value;
      const hits = rows.filter(row => (route!=='families' || familyStories.has(row.rank)) && (!categorySet || categorySet.includes(row.cat))
        && (!fields.cat.value || fields.cat.value===row.cat) && (!fields.geo.value || fields.geo.value===row.geo)
        && (mode!=='calendar' || row.cat==='Календарь') && words.every(word=>row.text.includes(word))).sort(compare[mode]);
      const shown = hits.slice(0,limit);
      const fragment = document.createDocumentFragment();
      let previous = -1;
      for (const row of shown) {
        if (section.id==='people' && mode==='rank') {
          const lane = row.rank<=25 ? 0 : row.rank<=65 ? 1 : 2;
          if (lane!==previous) {
            const heading = document.createElement('h2');
            heading.className='lane'; heading.textContent=lanes[lane]; fragment.append(heading); previous=lane;
          }
        }
        fragment.append(row.el);
      }
      list.replaceChildren(fragment);
      count.textContent = 'Показано '+shown.length+' из '+hits.length+(hits.length<rows.length ? ' · Всего в разделе '+rows.length : '');
      more.hidden = shown.length>=hits.length;
      more.textContent = 'Показать ещё '+Math.min(chunk,hits.length-shown.length);
      empty.hidden = hits.length>0;
      reset.hidden = route===section.id && !words.length && !fields.geo.value && !fields.cat.value && mode==='rank';
      for(const link of section.querySelectorAll('.shortcuts a')) {
        if(link.hash==='#'+route) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current');
      }
      return shown;
    }
    function resetFields() {
      form.reset(); limit=chunk;
      for(const option of fields.cat.options) option.hidden=false;
    }
    function show(key, entry, origin) {
      section.classList.toggle('is-reading',Boolean(entry));
      if (entry && byId.has(entry)) {
        const row = byId.get(entry);
        list.replaceChildren(row.el);
        row.el.querySelector('details').open=true;
        count.textContent=''; more.hidden=true; empty.hidden=true;
        const parent = origin || section.id;
        back.href='#'+parent;
        back.textContent = '← '+(parent==='examples'?'К трём примерам':parent.startsWith('material-')?'К материалу':parent.startsWith('person-')?'К контакту':section.id==='people'?'К списку контактов':'К списку материалов');
        return;
      }
      back.href='#routes'; back.textContent='← К выбору направления';
      if (key!==route) {
        resetFields(); route=key;
        const cats = key==='families' ? [...new Set(rows.filter(row=>familyStories.has(row.rank)).map(row=>row.cat))] : presets[key]?.[1];
        const calOption=fields.sort.querySelector('option[value=calendar]');
        if(calOption) {calOption.hidden=Boolean(presets[key]) && key!=='agenda'; calOption.disabled=calOption.hidden;}
        for(const option of fields.cat.options) option.hidden=!!(option.value && cats && !cats.includes(option.value));
        if (cats?.length===1) fields.cat.value=cats[0];
        if (key==='agenda') fields.sort.value='calendar';
      }
      render();
    }
    form.addEventListener('submit',event=>event.preventDefault());
    form.addEventListener('input', event=>{
      if (event.target===fields.sort && fields.sort.value==='calendar' && !presets[route]) fields.cat.value='Календарь';
      if (event.target===fields.cat && fields.cat.value!=='Календарь' && fields.sort.value==='calendar') fields.sort.value='rank';
      limit=chunk; render();
    });
    reset.addEventListener('click',()=>{
      resetFields();
      if(route!==section.id) go(section.id); else render();
      fields.q.focus();
    });
    more.addEventListener('click',()=>{
      const previous=limit; limit+=chunk;
      const shown=render();
      shown[previous]?.el.querySelector('h3 a').focus();
    });
    directories.set(section.id,{show,byId});
  }
  const positions=new Map();
  let lastKey='';
  function go(key) {
    if (key===current()) { navigate(true); return; }
    positions.set(current(),scrollY);
    history.pushState({from:current()},'','#'+key);
    navigate(true);
  }
  function navigate(focusView) {
    const key=current();
    const match=/^(material|person)-\d+$/.exec(key);
    const area=match ? (match[1]==='person'?'people':'overview') : presets[key]?.[0] || (directories.has(key)?key:null);
    const directory=directories.get(area);
    const entry=match && directory?.byId.has(key)?key:null;
    const view=document.getElementById(area || (stepKeys.includes(key)?key:'start'));
    for(const item of views) item.hidden=item!==view;
    directory?.show(entry?area:(presets[key]||key===area?key:area),entry,history.state?.from);
    for(const link of document.querySelectorAll('.sitehead nav a')) {
      if(link.hash==='#'+(area||'start')) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current');
    }
    const heading=entry?directory.byId.get(key).el.querySelector('h3'):view.querySelector('h1');
    document.title=heading.textContent+' · Emozu UAE Opportunities';
    if(focusView){heading.tabIndex=-1;heading.focus({preventScroll:true});}
    const backFromEntry=/^(material|person)-\d+$/.test(lastKey) && !entry;
    window.scrollTo(0,backFromEntry?(positions.get(key)||0):0);
    lastKey=key;
  }
  window.addEventListener('hashchange',()=>navigate(true));
  document.addEventListener('click',async event=>{
    const link=event.target.closest('a[href^="#"]');
    if(link && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && link.hash!=='#main') {
      event.preventDefault();
      if(link.classList.contains('directory-back') && /^(material|person)-/.test(current()) && history.state?.from===link.hash.slice(1)) history.back();
      else go(link.hash.slice(1));
      return;
    }
    const button=event.target.closest('.copy');
    if(!button) return;
    try {
      await navigator.clipboard.writeText(button.dataset.url);button.textContent='Ссылка скопирована ✓';
      setTimeout(()=>{button.textContent='Скопировать ссылку';},2300);
    } catch {
      let input=button.parentElement.querySelector('input');
      if(!input){input=document.createElement('input');input.className='url-field';input.readOnly=true;input.value=button.dataset.url;input.setAttribute('aria-label','Адрес LinkedIn');button.parentElement.append(input);}
      input.focus();input.select();
    }
  });
  navigate(false);
})();
