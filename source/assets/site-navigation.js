// Its href is deliberately local: hovering an unopened station never contacts a friend.
if(!window.dearSiteNavigation){
 window.dearSiteNavigation=true;
 const enhance=()=>document.querySelectorAll('[data-dear-copy]').forEach(b=>{b.hidden=!navigator.clipboard?.writeText;});
 enhance();document.addEventListener('pjax:complete',enhance);
 document.addEventListener('click',event=>{
  if(!(event.target instanceof Element))return;
  const depart=event.target.closest('a[data-dear-depart]');
  if(depart&&!event.defaultPrevented&&event.button===0&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){
   let urls=[];try{urls=JSON.parse(depart.dataset.dearDepart).map(x=>new URL(x)).filter(u=>u.protocol==='https:'&&!u.search&&!u.hash&&!u.port&&!u.username&&!u.password&&u.origin!==location.origin);}catch{}
   if(urls.length){event.preventDefault();event.stopImmediatePropagation();location.assign(urls[Math.floor(Math.random()*urls.length)].href);}
   return;
  }
  const top=event.target.closest('[data-dear-top]');
  if(top){
   window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
   return;
  }
  const copy=event.target.closest('[data-dear-copy]');
  if(copy){
   const box=copy.closest('.dear-exchange'), code=box?.querySelector('code'), notice=box?.querySelector('[role=status]');
   if(!code||!notice)return;
   Promise.resolve().then(()=>navigator.clipboard.writeText(code.textContent)).then(()=>{notice.textContent='已复制';},()=>{
    notice.textContent='请手动选中上方资料复制。';
   });
  }
 },true);
}
