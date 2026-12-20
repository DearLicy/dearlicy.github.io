// Extend the pinned theme's rendered markup, not its dependency files.
export function renderFriendLinks($,posts) {
 const box=$('#flink-banners');
 const list=$('#article-container > .flink').attr('id','friend-list');
 if(box.length!==1 || list.length!==1)throw Error('Expected AnZhiYu native friend-links template');
 $('#page').addClass('site-friend-links');
 const apply=list.find('a[href*="template=friend-link.yml"]');
 if(apply.length!==1)throw Error('Missing the approved repository Issue form');
 const circle=list.find('a.cf-friends-link').toArray().map(el=>{
  const a=$(el),img=a.find('img');
  return {url:a.attr('href'),img:img.attr('data-lazy-src')||img.attr('src'),name:a.attr('title')};
 }).filter(item=>item.url?.startsWith('https://')&&item.img?.startsWith('/art/'));
 if(!circle.length)throw Error('Missing the local friend-link artwork');
 const actions=box.find('.banner-button-group').empty();
 const icons={apply:'anzhiyu-icon-arrow-circle-right',random:'anzhiyu-icon-paper-plane1'};
 function action(href,kind,label){
  return $('<a>').addClass('banner-button no-text-decoration').attr('href',href).append(
   $('<i>').addClass('anzhiyufont '+icons[kind]).attr('aria-hidden','true'),
   $('<span>').addClass('banner-button-text').text(label));
 }
 actions.append(action(circle[0].url,'random','随机访问').addClass('secondary').attr('data-dear-random-friend',''),
                action(apply.attr('href'),'apply','申请友链'));
 const wall=box.find('#skills-tags-group-all').empty().addClass('dear-friend-wall').attr('aria-hidden','true');
 for(let row=0;row<2;row++){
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
