document.addEventListener('click', event=>{
 const random=event.target.closest('[data-dear-random-friend]');
 if(random && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey){
  const all=[...document.querySelectorAll('#friend-list a.cf-friends-link')];
  const options=all.filter(item=>item.closest('.anzhiyu-flink-list')!==null);
  const pool=options.length?options:all;
  if(pool.length>0){event.preventDefault();location.assign(pool[Math.floor(Math.random()*pool.length)].href);}
 }
 const fish=event.target.closest('[data-dear-friend-fish]');
 if(fish){
  const draws=[...fish.closest('.dear-friend-fishing').querySelectorAll('#random-post [data-friend-draw]')];
  if(draws.length<2)return;
  const current=draws.findIndex(x=>!x.hidden);
  const next=(current+1+Math.floor(Math.random()*(draws.length-1)))%draws.length;
  draws.forEach((item,index)=>{item.hidden=(index!==next);});
 }
});
