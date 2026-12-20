// Keep native AnZhiYu show/reward-show state; extend keyboard, focus and PJAX handling.
(() => {
 let observer, opener;
 function watch() {
  observer?.disconnect();
  const panel=document.getElementById('console');
  if(!panel)return;
  const sync=()=>{
   const open=panel.matches('.show,.reward-show');
   panel.inert=!open;
   panel.setAttribute('aria-hidden',String(!open));
   if(open && panel.contains(document.activeElement)===false)panel.querySelector('[data-console-close]').focus({preventScroll:true});
   if(!open && opener?.isConnected){opener.focus({preventScroll:true});opener=undefined;}
  };
  observer=new MutationObserver(sync);
  observer.observe(panel,{attributes:true,attributeFilter:['class']});
  sync();
 }
 document.addEventListener('click',e=>{
  if(e.target.closest('[data-console-close]'))anzhiyu.hideConsole();
  else if(e.target.closest('[data-reward-console],label[for="center-console"]'))opener=e.target.closest('[data-reward-console],label[for="center-console"]');
 });
 document.addEventListener('keydown',e=>{
  const launch=e.target.closest('label[for="center-console"]');
  if(launch && (e.key==='Enter'||e.key===' ')){e.preventDefault();launch.click();}
  const panel=document.querySelector('#console:is(.show,.reward-show)');
  if(!panel)return;
  if(e.key==='Escape'){e.preventDefault();anzhiyu.hideConsole();return;}
  if(e.key==='Tab'){
   const stops=[...panel.querySelectorAll('a[href],button,[tabindex]')].filter(n=>n.tabIndex>=0&&n.getClientRects().length&&getComputedStyle(n).visibility==='visible');
   if(!stops.length)return;
   const index=stops.indexOf(document.activeElement);
   if(index===-1||(!e.shiftKey&&index===stops.length-1)||(e.shiftKey&&index===0)){
    e.preventDefault();stops[e.shiftKey?stops.length-1:0].focus();
   }
  }
 });
 document.addEventListener('pjax:send',()=>{opener=undefined;if(document.querySelector('#console:is(.show,.reward-show)'))anzhiyu.hideConsole();});
 document.addEventListener('pjax:complete',watch);
 watch();
})();
