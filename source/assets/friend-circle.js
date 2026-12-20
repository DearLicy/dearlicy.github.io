(() => {
  document.addEventListener('click', event => {
    const button=event.target.closest('[data-fcircle-draw]');
    if(!button)return;
    const entries=[...button.closest('.fcircle_page').querySelectorAll('.fcircle-draw article')];
    if(entries.length<2)return;
    const current=entries.findIndex(item=>!item.hidden);
    const next=(current+1+Math.floor(Math.random()*(entries.length-1)))%entries.length;
    entries.forEach((item,index)=>{item.hidden=index!==next;});
  });
})();
