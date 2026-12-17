(() => {
  'use strict';
  const qs=(s,n=document)=>n.querySelector(s), qa=(s,n=document)=>[...n.querySelectorAll(s)];
  const products=window.VK_CATALOG||[], byId=new Map(products.map(p=>[p.id,p]));
  const root=document.body.dataset.root||'', fmt=n=>new Intl.NumberFormat('ru-RU').format(n), unit=n=>{let m=n%100,k=n%10;return k===1&&m!==11?'материал':k>=2&&k<=4&&!(m>=12&&m<=14)?'материала':'материалов'};
  const clamp=(n,lo=1,hi=9999)=>Math.max(lo,Math.min(hi,Math.floor(Number(n)||lo)));
  const storageKey='vk-demo-worksheet-1', counts=Object.create(null); let storeOK=true, toastTimer;
  try {const saved=JSON.parse(localStorage.getItem(storageKey)||'{}'); if(saved && typeof saved==='object') for(const [id,n] of Object.entries(saved)){if(byId.has(id)&&Number.isInteger(n)&&n>0)counts[id]=clamp(n)}} catch{storeOK=false}
  function toast(s){const el=qs('#toast');if(!el)return;el.textContent=s;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2100)}
  function showCounts(){const n=Object.keys(counts).length;qa('[data-count]').forEach(x=>{x.textContent=n;x.parentElement.setAttribute('aria-label','Ведомость: '+n+' '+unit(n))})}
  function saveCounts(){try{localStorage.setItem(storageKey,JSON.stringify(counts))}catch{storeOK=false}showCounts();updateStorageNote()}
  function updateStorageNote(){if(!storeOK){const p=qs('.privacy-note');if(p)p.textContent='Хранилище браузера недоступно: список сохранится только до ухода со страницы. Ничего не отправляется.'}}
  function add(id,n){if(!byId.has(id))return;counts[id]=clamp((counts[id]||0)+clamp(n));saveCounts();renderList();toast('В ведомости: '+byId.get(id).name+' × '+counts[id])}
  showCounts();
  const fig=qs('#figure');
  if(fig){
    const choices={masonry:['01','КЛАДКА','Кладка: монтажный клей и кладочная смесь.','Смеси для кладки',323],screed:['02','СТЯЖКА','Стяжка: пескобетон и наливной пол.','Материалы для пола',252],plaster:['03','ШТУКАТУРКА','Штукатурка: цементная или гипсовая.','Смеси для стен',193],tile:['04','ПЛИТКА','Укладка плитки: клеевые смеси для облицовки.','Плиточные клеи',132]};
    const order=Object.keys(choices);
    let active='screed',timer;
    function select(k){
      if(!choices[k])return;const changed=active!==k;active=k;const [idx,label,desc,link,y]=choices[k];
      qa('[data-sel]').forEach(el=>{let yes=el.dataset.sel===k;el.classList.toggle('selected',yes);el.setAttribute('aria-pressed',String(yes))});
      qs('#sel-desc').textContent=desc;let sel=qs('#sel-link');sel.firstChild.nodeValue=link+' ';sel.href='catalog.html?task='+k;qs('#pick').href=sel.href;
      qs('#lead-line').setAttribute('d','M390 '+y+' 465 '+(y+16)+' 487 '+(y+16));qs('#lead-dot').setAttribute('cy',y);qs('#lead-tag').setAttribute('transform','translate(480 '+(y+4)+')');qs('#lead-label').textContent=idx+' / '+label;
      if(changed){fig.classList.remove('fig-arrive','changed');void fig.getBoundingClientRect();fig.classList.add('changed');clearTimeout(timer);timer=setTimeout(()=>fig.classList.remove('changed'),680)}
    }
    fig.classList.add('fig-arrive');setTimeout(()=>fig.classList.remove('fig-arrive'),1500);
    qa('[data-sel]').forEach(el=>{
      el.addEventListener('click',()=>select(el.dataset.sel));
      el.addEventListener('keydown',e=>{if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Home','End'].includes(e.key)){e.preventDefault();const step=e.key==='Home'?0:e.key==='End'?3:(order.indexOf(el.dataset.sel)+(['ArrowLeft','ArrowUp'].includes(e.key)?3:1))%4;select(order[step]);qs((el.matches('button')?'button':'g.layer')+'[data-sel="'+order[step]+'"]').focus()}else if(!el.matches('button')&&(e.key===' '||e.key==='Enter')){e.preventDefault();select(el.dataset.sel)}})
    });
  }
  const normalized=s=>s.toLowerCase().replace(/ё/g,'е').replace(/(?<=[мm])-+(?=\d)/g,'').replace(/m(?=\d)/g,'м');
  const queryInput=qs('#find');let current='all';
  function filters(){
    if(!queryInput)return;const tokens=normalized(queryInput.value).trim().split(/\s+/).filter(Boolean),compact=s=>s.replace(/[^\p{L}\p{N}]+/gu,'');let n=0;
    qa('.prod-row').forEach(el=>{const p=byId.get(el.dataset.product),h=compact(normalized([p.name,p.brand,p.id,String(p.kg)+'кг'].join(' ')));const ok=(current==='all'||p.cat===current)&&tokens.every(t=>h.includes(compact(t)));el.hidden=!ok;if(ok)n++});
    qs('#results').textContent=n+' '+unit(n);qs('#no-results').hidden=n!==0;qa('[data-filter]').forEach(b=>{b.classList.toggle('active',b.dataset.filter===current);b.setAttribute('aria-pressed',String(b.dataset.filter===current))})
  }
  function changeFilter(v){current=v;const url=new URL(location.href);if(v==='all')url.searchParams.delete('task');else url.searchParams.set('task',v);try{history.replaceState(null,'',url)}catch{}filters()}
  const listRoot=qs('#list-rows'), controls=qs('#list-controls');
  function e(tag,cl,txt){let x=document.createElement(tag);if(cl)x.className=cl;if(txt!==undefined)x.textContent=txt;return x}
  function makeItem(id){
    const p=byId.get(id),n=counts[id],outer=e('div','ws-item');outer.dataset.item=id;
    const top=e('div','ws-item-top'),link=e('a','',p.name),rem=e('button','remove-item','×');link.href=root+'materials/'+id+'.html';rem.type='button';rem.dataset.remove=id;rem.setAttribute('aria-label','Удалить '+p.name+' из ведомости');top.append(link,rem);
    const meta=e('p','ws-item-meta',p.brand+' / '+id+' / фасовка '+fmt(p.kg)+' кг'), bottom=e('div','ws-item-actions'),q=e('div','quantity');const minus=e('button','','−'),input=e('input'),plus=e('button','','+');
    minus.type=plus.type='button';minus.dataset.step='-1';plus.dataset.step='1';minus.setAttribute('aria-label','Уменьшить количество: '+p.name);plus.setAttribute('aria-label','Увеличить количество: '+p.name);
    input.type='number';input.inputMode='numeric';input.min=1;input.max=9999;input.step=1;input.value=n;input.setAttribute('aria-label','Количество фасовок: '+p.name);input.dataset.lineQty=id;minus.disabled=n===1;plus.disabled=n===9999;q.append(minus,input,plus);
    bottom.append(q,e('span','line-mass',fmt(p.kg*n)+' кг'));outer.append(top,meta,bottom);return outer;
  }
  function summary(){if(!listRoot)return;const ids=Object.keys(counts);qs('#empty-list').hidden=ids.length>0;controls.hidden=ids.length===0;qs('#mass').textContent=fmt(ids.reduce((s,id)=>s+counts[id]*byId.get(id).kg,0))+' кг';}
  function renderList(){if(!listRoot)return;const frag=document.createDocumentFragment();Object.keys(counts).forEach(id=>frag.append(makeItem(id)));listRoot.replaceChildren(frag);summary();updateStorageNote()}
  function setLine(id,n){
    const p=byId.get(id);if(!p||!Object.hasOwn(counts,id))return;counts[id]=clamp(n);saveCounts();let row=qs('[data-item="'+id+'"]');if(row){qs('input',row).value=counts[id];qs('[data-step="-1"]',row).disabled=counts[id]===1;qs('[data-step="1"]',row).disabled=counts[id]===9999;qs('.line-mass',row).textContent=fmt(p.kg*counts[id])+' кг'}summary()
  }
  if(queryInput){
    let param=new URL(location.href).searchParams.get('task');if(qa('[data-filter]').some(x=>x.dataset.filter===param))current=param;filters();queryInput.addEventListener('input',filters);qa('[data-filter]').forEach(b=>b.onclick=()=>changeFilter(b.dataset.filter));qs('#reset').onclick=()=>{queryInput.value='';changeFilter('all');queryInput.focus()};
    document.addEventListener('keydown',ev=>{if(ev.key==='/'&&!ev.altKey&&!ev.ctrlKey&&!ev.metaKey&&!ev.target.closest('input,textarea,dialog')){ev.preventDefault();queryInput.focus()}});
    qa('[data-add]').forEach(b=>b.onclick=()=>{add(b.dataset.add,1);b.classList.add('added');b.firstElementChild.textContent='✓';setTimeout(()=>{b.classList.remove('added');b.firstElementChild.textContent='+'},700)});
    renderList();
    listRoot.addEventListener('click',ev=>{const btn=ev.target.closest('button');if(!btn)return;const id=btn.closest('[data-item]').dataset.item;if(btn.dataset.remove){delete counts[id];saveCounts();renderList();toast('Материал удалён из ведомости');const next=qs('.remove-item',listRoot);if(next)next.focus();else qs('#list').focus({preventScroll:true})}else if(btn.dataset.step)setLine(id,counts[id]+Number(btn.dataset.step))});
    listRoot.addEventListener('change',ev=>{const i=ev.target;if(i.matches('[data-line-qty]'))setLine(i.dataset.lineQty,i.value)});
    listRoot.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target.matches('[data-line-qty]')){ev.preventDefault();setLine(ev.target.dataset.lineQty,ev.target.value);ev.target.blur()}});
    const dialog=qs('#draft-dialog'),draftText=qs('#draft-text'),status=qs('#copy-status');const refreshDraft=()=>{const ids=Object.keys(counts);let a=['Здравствуйте! Прошу рассчитать стоимость и срок поставки:',''];ids.forEach((id,i)=>{const p=byId.get(id),n=counts[id];a.push((i+1)+'. '+p.name+' · '+p.brand+' (арт. '+id+'): '+n+' × '+fmt(p.kg)+' кг = '+fmt(n*p.kg)+' кг.')});a.push('','Общая масса: '+qs('#mass').textContent+'.');const dest=qs('#delivery').value.trim();if(dest)a.push('Доставка: '+dest+'.');a.push('Пожалуйста, подтвердите наличие и стоимость доставки.');draftText.value=a.join('\n')};
    qs('#make-draft').onclick=()=>{if(!Object.keys(counts).length)return;refreshDraft();status.textContent='';dialog.showModal();qs('#close-draft').focus()};qs('#close-draft').onclick=()=>dialog.close();dialog.addEventListener('click',ev=>{if(ev.target===dialog){const b=dialog.getBoundingClientRect();if(ev.clientX<b.left||ev.clientX>b.right||ev.clientY<b.top||ev.clientY>b.bottom)dialog.close()}});
    qs('#copy-draft').onclick=async()=>{let ok=false;try{await navigator.clipboard.writeText(draftText.value);ok=true}catch{draftText.focus();draftText.select();try{ok=document.execCommand('copy')}catch{}}status.textContent=ok?'Текст скопирован.':'Текст выделен. Выберите «Копировать» на устройстве.'};
    qs('#download-draft').onclick=()=>{const b=new Blob(['\uFEFF'+draftText.value],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(b),a=document.createElement('a');a.href=url;a.download='Ведомость-Веккерле.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);status.textContent='Текстовый файл подготовлен.'};
  }
  const pass=qs('#add-pass'); if(pass){let p=byId.get(pass.dataset.id),q=qs('#product-qty');function sync(normalize=true){const n=clamp(q.value);if(normalize)q.value=n;qs('#pass-mass').textContent=n+' × '+fmt(p.kg)+' кг = '+fmt(n*p.kg)+' кг';qs('[data-q="-"]').disabled=n===1;qs('[data-q="+"]').disabled=n===9999}qa('[data-q]').forEach(b=>b.onclick=()=>{q.value=clamp(clamp(q.value)+(b.dataset.q==='+'?1:-1));sync()});q.oninput=()=>sync(false);q.onchange=()=>sync();pass.onclick=()=>{sync();add(p.id,q.value)};sync()}
})();
