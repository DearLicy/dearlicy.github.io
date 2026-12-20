(() => {
  const home=document.querySelector('.dear-home');
  if(!home || home.dataset.ready==='yes') return;
  const panel=home.querySelector('#home_top .topGroup'), deck=panel.querySelector('#home-project-deck'), rail=panel.querySelector('#topPostGroup');
  const more=panel.querySelector('[data-hero=more]'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let swiper, cleanup=false;
  const focused=()=>panel.contains(document.activeElement), hovered=()=>matchMedia('(hover:hover)').matches&&panel.matches(':hover');
  const play=()=>{if(!swiper?.autoplay || swiper.destroyed)return;
    if(document.hidden || reduced.matches || focused() || hovered() || panel.dataset.mode!=='cover') swiper.autoplay.stop();
    else swiper.autoplay.start();};
  const grid=(isGrid,focus=false)=>{
    panel.dataset.mode=isGrid?'grid':'cover';more?.setAttribute('aria-expanded',String(isGrid));
    if(rail)rail.inert=!isGrid;deck.inert=isGrid;
    if(focus)(isGrid?panel.querySelector('[data-hero=back]'):more)?.focus();
    play();
  };
  const setActive=(s)=>{for(const slide of s.slides)slide.inert=!slide.classList.contains('swiper-slide-active');};
  function start(){
    if(!home.isConnected||cleanup||typeof window.Swiper!=='function')return;
    swiper=new Swiper(deck,{loop:true,speed:reduced.matches?0:380,effect:'fade',fadeEffect:{crossFade:true},allowTouchMove:true,a11y:{enabled:false},
      autoplay:{delay:5500,disableOnInteraction:false},on:{init(){this.el.querySelectorAll('.swiper-slide-duplicate[id]').forEach(x=>x.removeAttribute('id'));setActive(this);},slideChangeTransitionEnd(){setActive(this);}}});
    if(typeof anzhiyu!=='undefined')anzhiyu.initIndexEssay?.();
    home.dataset.carousel='ready';play();
  }
  panel.addEventListener('click',e=>{
    switch(e.target.closest('[data-hero]')?.dataset.hero){
      case 'more':grid(true,true);break;case 'back':grid(false,true);break;
    }
  });
  panel.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&panel.dataset.mode==='grid'){e.preventDefault();grid(false,true);return;}
    if(!swiper||panel.dataset.mode!=='cover'||!deck.contains(e.target)||e.metaKey||e.altKey||e.ctrlKey||e.shiftKey)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();if(e.key==='ArrowLeft')swiper.slidePrev();else swiper.slideNext();}
  });
  ['mouseenter','mouseleave','focusin'].forEach(type=>panel.addEventListener(type,play));
  panel.addEventListener('focusout',()=>requestAnimationFrame(play));
  const motion=()=>{if(swiper)swiper.params.speed=reduced.matches?0:380;play();};
  const cast=panel.parentElement.querySelector('.home-grok-cast');
  let castVisible=false;
  const syncCast=()=>cast?.classList.toggle('is-moving',castVisible&&!document.hidden&&!reduced.matches);
  const castObserver=cast&&typeof IntersectionObserver==='function'?new IntersectionObserver(([entry])=>{
    castVisible=entry.isIntersecting;syncCast();
  },{threshold:.08}):null;
  if(castObserver)castObserver.observe(cast);
  else if(cast){castVisible=true;syncCast();}
  document.addEventListener('visibilitychange',syncCast);
  reduced.addEventListener('change',syncCast);
  document.addEventListener('visibilitychange',play);reduced.addEventListener('change',motion);
  document.addEventListener('pjax:send',()=>{cleanup=true;castObserver?.disconnect();cast?.classList.remove('is-moving');document.removeEventListener('visibilitychange',syncCast);reduced.removeEventListener('change',syncCast);document.removeEventListener('visibilitychange',play);reduced.removeEventListener('change',motion);swiper?.destroy(true,true);},{once:true});
  home.dataset.ready='yes';grid(false);
  home.querySelector('#random-hover')?.addEventListener('click',e=>{
    if(!e.currentTarget.dataset.friendCircle&&typeof window.toRandomPost==='function'&&!e.button&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){e.preventDefault();e.stopPropagation();window.toRandomPost();}
  });
  const greeting=home.querySelector('#author-info__sayhi');
  if(greeting){greeting.setAttribute('role','button');greeting.tabIndex=0;greeting.addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();greeting.click();}
  });}
  if(window.Swiper)start();else{const v=document.createElement('script');v.src='/vendor/swiper.js';v.onload=start;document.head.appendChild(v);}
  // Complete single-page feeds can be filtered instantly; paginated archives use the real category route.
  const tabs=home.querySelector('.home-topic-list'), feed=home.querySelector('#recent-posts');
  const posts=[...feed.querySelectorAll(':scope > .recent-post-item')];
  const paged=!!feed.querySelector('#pagination a.page-number,#pagination a.extend');
  if(tabs&&posts.length) {
    tabs.addEventListener('click',e=>{
      const a=e.target.closest('a[data-topic]');if(!a||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      if(paged && a.dataset.topic && !a.hasAttribute('data-empty'))return;
      e.preventDefault();e.stopPropagation();
      const from=tabs.querySelector('[aria-current=true]')?.getBoundingClientRect(), to=a.getBoundingClientRect();
      const topic=a.dataset.topic;
      if (from && !reduced.matches && Math.abs(from.left-to.left)>1 && typeof a.animate==='function') {
        const marker=document.createElement('span');marker.className='home-tab-marker';marker.setAttribute('aria-hidden','true');
        const boundary=tabs.getBoundingClientRect();
        Object.assign(marker.style,{left:(to.left-boundary.left+tabs.scrollLeft)+'px',top:(to.top-boundary.top)+'px',width:to.width+'px',height:to.height+'px'});
        tabs.querySelector('.home-tab-marker')?.remove();tabs.appendChild(marker);tabs.classList.add('is-sliding');
        const anim=marker.animate([{transform:'translateX('+(from.left-to.left)+'px) scaleX('+from.width/to.width+')'},{transform:'none'}],{duration:210,easing:'cubic-bezier(.2,.75,.25,1)'});
        anim.onfinish=()=>{if(marker.isConnected){marker.remove();tabs.classList.remove('is-sliding');}};
      }
      for(const t of tabs.querySelectorAll('a[data-topic]')) {if(t===a)t.setAttribute('aria-current','true');else t.removeAttribute('aria-current');}
      for(const p of posts)p.hidden=!!topic&&(a.hasAttribute('data-empty')||![...p.querySelectorAll('.article-categories-original')].some(c=>c.textContent.trim()===topic));
      feed.querySelector('#home-topic-empty').hidden=posts.some(p=>!p.hidden);
      feed.querySelector('#pagination')?.toggleAttribute('hidden',!!topic);
    },true);
  }
})();
