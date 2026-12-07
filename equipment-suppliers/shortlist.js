/* Personal shortlist held in page memory. The catalogue adds no requests or storage. */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const items = new Map(), saved = new Map();
  const list = byId('saved-items'), count = byId('list-count'), status = byId('announce');
  if (!list || !count || !status) return;
  const make = (tag, cls, value) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (value !== undefined) node.textContent = value;
    return node;
  };
  document.querySelectorAll('article.item').forEach(article => {
    const button = article.querySelector('button.save');
    const name = article.querySelector('h3').textContent.trim();
    const links = Array.from(article.querySelectorAll('.source-links a')).map(link => ({
      href:link.href, title:link.childNodes[0].textContent.trim()
    }));
    const price = article.querySelector('[data-unit-price]');
    const priceNote = article.querySelector('.price-note').textContent.trim();
    const priceDate = document.querySelector('.catalogue-note time')?.textContent.trim();
    items.set(article.id, {id:article.id, name, supplier:article.dataset.supplier, links, button,
      printPrice: price ? price.textContent.trim()+'. '+priceNote+' Retail price checked '+priceDate+'.' : 'No public price recorded.'});
    button.setAttribute('aria-label','Save to shortlist: '+name);
  });
  const singular = n => n === 1 ? 'item' : 'items';
  function report(message) { status.textContent = message; }
  function updateProgress() {
    const total = saved.size;
    const verified = [...saved.values()].filter(Boolean).length;
    const pct = total ? Math.round(100 * verified / total) : 0;
    byId('progress-count').textContent = verified + ' of ' + total + ' prices checked';
    byId('percent').textContent = pct + '%';
    const bar = byId('price-progress');
    bar.max = Math.max(total,1); bar.value = verified;
    bar.setAttribute('aria-valuetext', verified + ' of ' + total + ' prices checked');
  }
  function draw() {
    count.textContent = String(saved.size);
    byId('empty-list').hidden = saved.size > 0;
    byId('list-active').hidden = saved.size === 0;
    const fragment = document.createDocumentFragment();
    for (const [id, checked] of saved) {
      const item = items.get(id), row = make('li');
      const info = make('div','saved-info');
      info.append(make('p','saved-title',item.name + ' · ' + item.supplier), make('p','print-only',item.printPrice));
      item.links.forEach((source, index) => {
        const a = make('a',index === 0 ? 'saved-source' : 'saved-source print-only');
        a.href=source.href; a.target='_blank'; a.rel='noopener noreferrer';
        const mark=make('span','ext');mark.setAttribute('aria-hidden','true');
        a.append(document.createTextNode(source.title),mark,make('span','sr',' (opens in a new tab)'));
        info.append(a);
      });
      const printChecked = make('p','print-only',checked ? 'Marked price checked.' : 'Price not marked as checked.');
      const label = make('label','saved-check'), box = make('input');
      box.type='checkbox'; box.checked=checked;
      box.setAttribute('aria-label','Price checked: '+item.name);
      box.addEventListener('change',() => {
        saved.set(id,box.checked);
        printChecked.textContent = box.checked ? 'Marked price checked.' : 'Price not marked as checked.';
        updateProgress();
        report(byId('progress-count').textContent + '. ' + byId('percent').textContent + '.');
      });
      label.append(box,document.createTextNode('Price checked'));
      const remove = make('button','plain-btn saved-remove','Remove');
      remove.type='button'; remove.dataset.id=id; remove.setAttribute('aria-label','Remove '+item.name+' from your shortlist');
      remove.addEventListener('click',() => {
        const ids = [...saved.keys()], pos = ids.indexOf(id);
        saved.delete(id); draw(); report(item.name+' removed.');
        const remaining = list.querySelectorAll('button.saved-remove');
        if (remaining.length) remaining[Math.min(pos,remaining.length-1)].focus();
        else byId('shortlist-title').focus();
      });
      row.append(info,label,remove,printChecked);fragment.append(row);
    }
    list.replaceChildren(fragment);
    for(const [id,item] of items) {
      const inList=saved.has(id);
      item.button.setAttribute('aria-pressed',String(inList));
      item.button.querySelector('.save-sign').textContent=inList ? '✓' : '+';
    }
    updateProgress();
  }
  for(const [id,item] of items) {
    item.button.addEventListener('click',() => {
      const adding=!saved.has(id);
      if(adding) saved.set(id,false); else saved.delete(id);
      draw();
      report(item.name+(adding?' added. ':' removed. ')+saved.size+' '+singular(saved.size)+' in your shortlist.');
    });
  }
  byId('clear-list').addEventListener('click',() => {
    saved.clear();draw();byId('shortlist-title').focus();report('Shortlist cleared.');
  });
  byId('print-list').addEventListener('click',() => window.print());
  draw();
  document.querySelectorAll('.js-only').forEach(node => {node.hidden=false;});

  const rail=byId('equipment-rail'), prev=byId('rail-prev'), next=byId('rail-next');
  const cards=[...rail.querySelector('.items').children];
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const maxScroll=()=>Math.max(0,rail.scrollWidth-rail.clientWidth);
  function cardStart(card) {
    return card.getBoundingClientRect().left - rail.getBoundingClientRect().left + rail.scrollLeft;
  }
  function syncControls() {
    prev.setAttribute('aria-disabled',String(rail.scrollLeft<2));
    next.setAttribute('aria-disabled',String(rail.scrollLeft>=maxScroll()-2));
  }
  function go(x,smooth=true) {
    rail.scrollTo({left:Math.max(0,Math.min(x,maxScroll())),behavior:smooth&&!reduced.matches?'smooth':'auto'});
    syncControls();
  }
  function step(direction) {
    const x=rail.scrollLeft, starts=cards.map(cardStart);
    if(direction>0) go(starts.find(start=>start>x+2)??maxScroll());
    else go(starts.reverse().find(start=>start<x-2)??0);
  }
  prev.addEventListener('click',()=>{if(prev.getAttribute('aria-disabled')!=='true')step(-1);});
  next.addEventListener('click',()=>{if(next.getAttribute('aria-disabled')!=='true')step(1);});
  rail.addEventListener('scroll',syncControls,{passive:true});
  rail.addEventListener('focusin',event=>{
    const item=event.target.closest('article.item'); if(!item) return;
    const rect=item.getBoundingClientRect(), viewport=rail.getBoundingClientRect();
    if(rect.left<viewport.left-2||rect.right>viewport.right+2)go(cardStart(item.parentElement),false);
  });
  window.addEventListener('resize',syncControls,{passive:true});
  rail.addEventListener('keydown',event=>{
    if(event.target!==rail||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
    const actions={ArrowLeft:()=>step(-1),ArrowRight:()=>step(1),Home:()=>go(0),End:()=>go(maxScroll())};
    if(Object.hasOwn(actions,event.key)){event.preventDefault();actions[event.key]();}
  });
  document.querySelectorAll('details.fold').forEach(section => {section.open=false;});
  function openFragment() {
    const target=byId(location.hash.slice(1));
    const section=target&&target.closest('details'); if(section) section.open=true;
    const product=target&&target.closest('article.item');
    if(product)go(cardStart(product.parentElement),false);
  }
  openFragment();syncControls();
  window.addEventListener('hashchange',openFragment);
})();
