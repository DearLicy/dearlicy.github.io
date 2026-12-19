(() => {
  const home = document.querySelector('.dear-home');
  if (!home || home.dataset.ready === 'yes') return;
  home.dataset.ready = 'yes';
  const panel = home.querySelector('#swiper_container_blog'), rail = home.querySelector('#topPostGroup');
  const deck = home.querySelector('#swiper_container');
  const compact = matchMedia('(max-width: 992px)'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const back = panel.querySelector('[data-hero=back]'), more = panel.querySelector('[data-hero=more]');
  let swiper;
  function play() {
    if (!swiper?.autoplay || swiper.destroyed) return;
    if (document.hidden || reduced.matches || compact.matches || panel.dataset.mode !== 'cover' ||
        panel.matches(':hover') || panel.contains(document.activeElement)) swiper.autoplay.stop();
    else swiper.autoplay.start();
  }
  function showGrid(open, moveFocus=false) {
    panel.dataset.mode=open?'grid':'cover'; more.setAttribute('aria-expanded',String(open));
    const isGrid=compact.matches || open;
    rail.inert=!isGrid;
    deck.inert=isGrid;
    if(moveFocus) (open ? rail.querySelector('a') : more)?.focus();
    play();
  }
  panel.addEventListener('click',event=>{
    switch(event.target.closest('[data-hero]')?.dataset.hero) {
      case 'prev': swiper?.slidePrev(); break;
      case 'next': swiper?.slideNext(); break;
      case 'more': showGrid(true,true); break;
      case 'back': showGrid(false,true); break;
    }
  });
  panel.addEventListener('keydown',e=>{if(e.key==='Escape' && panel.dataset.mode==='grid')showGrid(false,true)});
  const refresh = () => { showGrid(false); swiper?.update(); };
  const visibility = () => play();
  if (typeof window.Swiper === 'function') start();
  else {
    const vendor=document.createElement('script');vendor.src='/vendor/swiper.js';vendor.onload=()=>{if(home.isConnected)start();};document.head.appendChild(vendor);
  }
  function setActive(s) {
    for (const slide of s.slides) slide.inert=!slide.classList.contains('swiper-slide-active');
  }
  function start(){
    if (!home.isConnected) return;
    swiper=new Swiper(deck,{loop:true,effect:'fade',fadeEffect:{crossFade:true},speed:reduced.matches?0:380,
      autoplay:{delay:5500,disableOnInteraction:false},allowTouchMove:true,keyboard:{enabled:false},
      on:{init(){setActive(this);},slideChangeTransitionEnd(){setActive(this);}}});
    refresh();
  }
  ['mouseenter','mouseleave','focusin'].forEach(type=>panel.addEventListener(type,play));
  panel.addEventListener('focusout',()=>requestAnimationFrame(play));
  document.addEventListener('visibilitychange',visibility);compact.addEventListener('change',refresh);reduced.addEventListener('change',play);
  document.addEventListener('pjax:send',()=>{document.removeEventListener('visibilitychange',visibility);compact.removeEventListener('change',refresh);reduced.removeEventListener('change',play);swiper?.destroy(true,true);},{once:true});
  refresh();
  // Complete single-page feeds can be filtered instantly; paginated archives use the real category route.
  const tabs=home.querySelector('#catalog-list'), feed=home.querySelector('#recent-posts');
  const posts=[...feed.querySelectorAll(':scope > .recent-post-item')];
  if(!feed.querySelector('#pagination a.page-number,#pagination a.extend')) {
    tabs.addEventListener('click',e=>{
      const a=e.target.closest('a[data-topic]');if(!a||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();e.stopPropagation();
      const topic=a.dataset.topic;
      for(const t of tabs.querySelectorAll('a[data-topic]')) {t.toggleAttribute('data-selected',t===a);if(t===a)t.setAttribute('aria-current','true');else t.removeAttribute('aria-current');t.parentElement.classList.remove('select');}
      for(const p of posts)p.hidden=!!topic&&p.querySelector('.article-categories-original')?.textContent.trim()!==topic;
    },true);
  }
})();
