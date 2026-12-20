import fs from 'node:fs';
import status from './friend-link-status.cjs';

function renderLost($,list){
 const readFile=name=>JSON.parse(fs.readFileSync('source/_data/'+name,'utf8'));
 const lost=status.partition(readFile('link.yml'),readFile('friend-link-status.json')).at(-1);
 const offline=new Set(lost.link_list.map(link=>status.normalize(link.link)));
 const visible=list.find('.telescopic-site-card-group,.anzhiyu-flink-list,.flexcard-flink-list');
 for(const html of visible.toArray()){
  const group=$(html);
  for(const card of group.children().toArray()){
   const el=$(card),a=el.is('.cf-friends-link')?el:el.find('a.cf-friends-link').first();
   if(a.length&&offline.has(status.normalize(a.attr('href'))))el.remove();
  }
  const title=group.prevAll('h2').first();
  title.text(title.text().replace(/\(\d+\)\s*$/,'('+group.children().length+')'));
 }
 const section=$('<div>').addClass('friend-link-offline').attr('id','friend-link-offline');
 section.append($('<h2>').text(lost.class_name+'('+lost.link_list.length+')'),$('<div>').addClass('flink-desc').text(lost.class_desc));
 const cards=$('<div>').addClass('anzhiyu-flink-list cf-friends-lost-contact');
 for(const link of lost.link_list){
  const a=$('<a>').addClass('cf-friends-link').attr({href:link.link,title:link.name,target:'_blank',rel:'noopener noreferrer'});
  if(link.avatar?.startsWith('/art/')) a.append($('<img>').addClass('cf-friends-avatar no-lightbox').attr({src:link.avatar,alt:''}));
  a.append($('<div>').addClass('flink-item-info').append($('<div>').addClass('flink-item-name cf-friends-name-lost-contact').text(link.name)));
  cards.append($('<div>').addClass('flink-list-item').append(a));
 }
 list.find('#friend-apply').before(section.append(cards));
}
// Extend the pinned theme's rendered markup, not its dependency files.
export function renderFriendLinks($,posts) {
 const box=$('#flink-banners');
 const list=$('#article-container > .flink').attr('id','friend-list');
 if(box.length!==1 || list.length!==1)throw Error('Expected AnZhiYu native friend-links template');
 $('#page').addClass('site-friend-links');
 renderLost($,list);
 const apply=list.find('a[href*="template=friend-link.yml"]');
 if(apply.length!==1)throw Error('Missing the approved repository Issue form');
 const circle=list.find('a.cf-friends-link').toArray().filter(el=>!$(el).closest('.cf-friends-lost-contact').length).map(el=>{
  const a=$(el),img=a.find('img');
  return {url:a.attr('href'),img:img.attr('data-lazy-src')||img.attr('src'),name:a.attr('title')};
 }).filter(item=>item.url?.startsWith('https://')&&item.img?.startsWith('/art/'));

 if(!circle.length){
  list.prepend('<section class="site-empty site-friend-empty" aria-label="友链空态"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true"><path d="M10 14l4-4m-6 7-1 1a3.6 3.6 0 0 1-5-5l4-4a3.6 3.6 0 0 1 5 0m2 6a3.6 3.6 0 0 0 5 0l4-4a3.6 3.6 0 0 0-5-5l-1 1" stroke-linecap="round"/></svg><h2>暂无友链</h2><p>站长审核通过的友链会出现在这里。</p><div class="site-empty-actions"><a href="#friend-apply">申请友链</a></div></section>');
 }
 const actions=box.find('.banner-button-group').empty();
 const icons={apply:'anzhiyu-icon-arrow-circle-right',random:'anzhiyu-icon-paper-plane1'};
 function action(href,kind,label){
  return $('<a>').addClass('banner-button no-text-decoration').attr('href',href).append(
   $('<i>').addClass('anzhiyufont '+icons[kind]).attr('aria-hidden','true'),
   $('<span>').addClass('banner-button-text').text(label));
 }
 if(circle.length)actions.append(action(circle[0].url,'random','随机访问').addClass('secondary').attr('data-dear-random-friend',''));
 actions.append(action('#friend-apply','apply','申请友链'));
 const wall=box.find('#skills-tags-group-all').empty().addClass('dear-friend-wall').attr('aria-hidden','true');
 for(let row=0;circle.length&&row<2;row++){
  const strip=$('<div>').addClass('dear-friend-row'),half=$('<span>');
  for(let j=0;j<Math.max(11,Math.min(18,circle.length));j++){
   const item=circle[(j+row)%circle.length];
   half.append($('<a>').addClass('dear-friend-orb no-text-decoration').attr({href:item.url,title:item.name,tabindex:'-1','data-no-instant':''})
    .append($('<img>').addClass('no-lightbox').attr({src:item.img,alt:'',width:'120',height:'120',decoding:'async'})));
  }
  strip.append(half,half.clone());wall.append(strip);
 }
 const fishing=$('<section class="dear-friend-fishing" aria-labelledby="friend-fishing"><div class="title-h2-a"><div class="title-h2-a-left"><h2 id="friend-fishing" style="padding-top:0;margin:.6rem 0">🎣 钓鱼</h2></div><div class="title-h2-a-right"><a class="random-post-all no-text-decoration" href="#friend-list">全部友链</a></div></div><div id="random-post" aria-live="polite"></div></section>');
 if(posts.entries.length){
  for(const [i,x] of posts.entries.entries()){
   const row=$('<div>').attr('data-friend-draw','');
   if(i)row.attr('hidden','');
   row.append($('<a>').attr('href',x.url).text(x.title),' · ',$('<span>').text(x.name));
   fishing.find('#random-post').append(row);
  }
  if(posts.entries.length>1) fishing.find('.title-h2-a-left').append('<button type="button" class="fcircle-redraw" data-dear-friend-fish aria-label="再钓一篇"><i class="anzhiyufont anzhiyu-icon-arrow-rotate-right" aria-hidden="true"></i></button>');
 }else{
  fishing.find('#random-post').append($('<p>').text('暂时还没有可钓的文章。').append(' ', $('<a>').attr('href','/fcircle/').text('去朋友圈看看')));
 }
 box.after(fishing);
}
