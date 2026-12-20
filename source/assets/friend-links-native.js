document.addEventListener('click', event=>{
 const random=event.target.closest('[data-dear-random-friend]');
 if(random && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey){
  const all=[...document.querySelectorAll('#friend-list a.cf-friends-link')];
  const options=all.filter(item=>item.closest('.anzhiyu-flink-list:not(.cf-friends-lost-contact)')!==null);
  const pool=options.length?options:all.filter(item=>!item.closest('.cf-friends-lost-contact'));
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

function revealFriendForm(){
 document.querySelectorAll('form[data-friend-apply]').forEach(form=>{form.hidden=false;});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',revealFriendForm);
else revealFriendForm();
document.addEventListener('pjax:complete',revealFriendForm);

document.addEventListener('submit',event=>{
 const form=event.target.closest('form[data-friend-apply]');
 if(!form)return;
 event.preventDefault();
 const field=form.querySelector('input'), feedback=form.querySelector('[role="status"]'), raw=field.value.trim();
 let address;
 try{
  if(raw.length>768||/\s|[<>"'\x60\\?#]/.test(raw)||/%(?:0[a-f0-9]|1[a-f0-9]|7f)/i.test(raw))throw Error();
  address=new URL(raw);
  if(address.protocol!=='https:'||address.port||address.username||address.password||
     !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(address.hostname)||
     /\.(?:localhost|local|internal|home\.arpa|test|invalid|onion)$/.test(address.hostname)||
     address.href.length>768)throw Error();
 }catch{
  feedback.textContent='请填写公开的 HTTPS 首页，例如 https://example.com/。不要使用参数或私密链接。';
  field.setAttribute('aria-invalid','true');field.focus();return;
 }
 field.removeAttribute('aria-invalid');
 feedback.textContent='即将打开已填好的 GitHub 草稿。确认提交后才会进入审核。';
 const issue=new URL('https://github.com/DearLicy/dearlicy.github.io/issues/new');
 issue.searchParams.set('title','[友链] 网站申请');
 issue.searchParams.set('body','### 网站地址\n\n'+address.href+'\n');
 location.assign(issue.href);
});
