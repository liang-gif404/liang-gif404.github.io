
(function(){
  const wrap=document.querySelector('body>.wrap');if(!wrap)return;
  const mast=document.querySelector('.masthead')||document.querySelector('.wrap>header');
  const home=!!document.querySelector('.masthead .nav');
  const root=document.documentElement;
  const params=new URLSearchParams(location.search);
  const lang=()=>document.body.classList.contains('show-en')?'en':'zh';
  let scale=1;
  function offset(){
    root.style.setProperty('--v28-offset',((mast?mast.getBoundingClientRect().height:0)+12)+'px');
  }
  function fit(){
    const width=root.clientWidth;
    scale=1;
    wrap.style.removeProperty('zoom');
    offset();
  }
  fit();
  window.addEventListener('resize',fit,{passive:true});
  if(window.ResizeObserver&&mast)new ResizeObserver(offset).observe(mast);
  function jump(y){
    const old=root.style.scrollBehavior;root.style.scrollBehavior='auto';
    window.scrollTo(0,Math.max(0,y));root.style.scrollBehavior=old;
  }
  function setLanguage(l){
    if(typeof window.setLang==='function')window.setLang(l);
    offset();
  }
  if(params.get('lang')==='zh'||params.get('lang')==='en')setLanguage(params.get('lang'));
  document.querySelectorAll('[data-switch-lang]').forEach(b=>b.onclick=()=>{
    const top=mast?mast.getBoundingClientRect().bottom:0;
    const list=[...document.querySelectorAll(home?'.hero,.honors,.section-title,.work':'.detail h1,.detail h2,.article-intro,.article-body .pair')];
    const anchor=list.find(e=>{const r=e.getBoundingClientRect();return r.height>0&&r.bottom>top+2;});
    const pos=anchor?anchor.getBoundingClientRect().top:0;
    setLanguage(lang()==='en'?'zh':'en');
    if(anchor&&anchor.getBoundingClientRect().height>0)jump(scrollY+anchor.getBoundingClientRect().top-pos);
  });
  if(home){
    const nav=[...document.querySelectorAll('.masthead .nav a[href^="#"]')];
    function heading(a){return document.querySelector(a.getAttribute('href'))?.querySelector('.section-title');}
    let lastActive=null;
    function active(){
      let item=null;const top=(mast?mast.getBoundingClientRect().bottom:0)+22;
      for(const a of nav){const s=heading(a);if(s&&s.getBoundingClientRect().top<=top)item=a;}
      for(const a of nav){if(a===item)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');}
      if(!item && lastActive && nav[0]) nav[0].parentElement.scrollLeft=0;
      if(item && item!==lastActive && item.parentElement.scrollWidth>item.parentElement.clientWidth){
        const n=item.parentElement, r=item.getBoundingClientRect(), nr=n.getBoundingClientRect();
        if(r.left<nr.left||r.right>nr.right)n.scrollLeft+=r.left-nr.left-(nr.width-r.width)/2;
      }
      lastActive=item;
    }
    window.addEventListener('scroll',active,{passive:true});active();
    // Give the final category enough scrolling room to align its heading too.
    const finalSection=document.querySelector('#sec-9');
    function reserveEnd(){
      if(finalSection)finalSection.style.minHeight=Math.max(0,(innerHeight-(mast?.getBoundingClientRect().height||0)-24)/scale)+'px';
    }
    reserveEnd();window.addEventListener('resize',reserveEnd,{passive:true});
    function goHeading(a,writeHash){
      const h=heading(a);if(!h)return;
      const offset=(mast?mast.getBoundingClientRect().height:0)+12;
      jump(scrollY+h.getBoundingClientRect().top-offset);
      if(writeHash){try{history.replaceState(history.state,'',a.getAttribute('href'));}catch(_){}}
      active();
    }
    nav.forEach(a=>a.addEventListener('click',e=>{
      if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();goHeading(a,true);
    }));
    window.addEventListener('hashchange',()=>{
      const a=nav.find(a=>a.getAttribute('href')===location.hash);
      if(a)goHeading(a,false);
    });
    const initial=nav.find(a=>a.getAttribute('href')===location.hash);
    if(initial&&!params.has('restore')){
      let cancelled=false;
      ['pointerdown','wheel','touchstart','keydown'].forEach(type=>addEventListener(type,()=>{cancelled=true;},{once:true,passive:true}));
      const align=()=>{if(!cancelled)goHeading(initial,false);};
      requestAnimationFrame(align);
      if(document.readyState!=='complete')addEventListener('load',align,{once:true});
    }

    document.addEventListener('click',e=>{
      const a=e.target.closest('a[href]');
      if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      const href=a.getAttribute('href')||'';
      if(!/^articles\/[^?#]+\.html(?:[?#].*)?$/.test(href))return;
      const u=new URL(a.href),card=a.closest('.work');
      u.searchParams.set('from',String(Math.round(scrollY)));
      u.searchParams.set('lang',lang());
      u.searchParams.set('scale',String(scale));
      if(card)u.searchParams.set('cardTop',String(Math.round(card.getBoundingClientRect().top)));
      e.preventDefault();location.href=u.href;
    });
    if(/^\d+$/.test(params.get('restore')||'')){
      const y=Number(params.get('restore')),oldScale=Number(params.get('scale'))||scale;
      const card=[...document.querySelectorAll('.work a[href]')].find(a=>a.getAttribute('href')===params.get('article'))?.closest('.work');
      let cancelled=false;
      const cancel=()=>{cancelled=true;};
      for(const event of ['wheel','touchstart','pointerdown','keydown'])addEventListener(event,cancel,{once:true,passive:true});
      const restore=()=>{
        if(cancelled)return;
        let target=y*scale/oldScale;
        if(card&&params.has('cardTop'))target=scrollY+card.getBoundingClientRect().top-Number(params.get('cardTop'))*scale/oldScale;
        jump(target);active();
      };
      document.querySelectorAll('img[loading="lazy"]').forEach(i=>i.loading='eager');
      restore();requestAnimationFrame(restore);
      if(document.readyState!=='complete')addEventListener('load',restore,{once:true});
      if(document.fonts)document.fonts.ready.then(restore);
      try{history.replaceState(history.state,'',location.pathname+location.hash);}catch(_){}
    }
  }else if(/^\d+$/.test(params.get('from')||'')){
    const updateBack=()=>{
      for(const a of document.querySelectorAll('a[href]')){
        const href=a.getAttribute('href')||'';
        if(!href.startsWith('../index.html'))continue;
        const u=new URL('../index.html',location.href);
        u.searchParams.set('restore',params.get('from'));
        u.searchParams.set('lang',lang());
        u.searchParams.set('scale',params.get('scale')||'1');
        u.searchParams.set('article','articles/'+location.pathname.split('/').pop());
        if(params.has('cardTop'))u.searchParams.set('cardTop',params.get('cardTop'));
        a.href=u.href;
      }
    };
    // Update immediately, and again before a return link is followed.
    updateBack();
    document.addEventListener('click',e=>{
      const a=e.target.closest('a[href]');
      if(a&&a.href.includes('index.html?restore=')){
        const u=new URL(a.href);u.searchParams.set('lang',lang());a.href=u.href;
      }
    });
  }
})();
