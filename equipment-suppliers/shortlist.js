/* Personal shortlist held in page memory. Saved selections are not transmitted or stored. */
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
    const printedPrice = article.querySelector('.price').textContent.trim() + '. ' + priceNote;
    items.set(article.id, {id:article.id, name, supplier:article.dataset.supplier, links, button,
      printPrice: price ? printedPrice + ' Retail price checked ' + priceDate + '.' : printedPrice});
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
      item.button.querySelector('.save-text').textContent=inList ? 'Saved' : 'Save';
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

  // Keep the local photograph visible until the publisher preview decodes.
  document.querySelectorAll('img[data-preview-src]').forEach(photo => {
    const preview = new Image();
    preview.referrerPolicy = 'no-referrer';
    preview.src = photo.dataset.previewSrc;
    preview.decode().then(() => {
      preview.className = photo.className;
      preview.width = photo.width;
      preview.height = photo.height;
      preview.alt = photo.dataset.previewAlt;
      const caption = photo.closest('figure').querySelector('figcaption span');
      caption.textContent = photo.dataset.previewCaption;
      photo.replaceWith(preview);
    }).catch(() => { /* The labelled category photograph remains available. */ });
  });

  function openFragment() {
    const target = byId(location.hash.slice(1));
    const section = target?.closest('details');
    if (section) section.open = true;
  }
  openFragment();
  window.addEventListener('hashchange', openFragment);
})();
