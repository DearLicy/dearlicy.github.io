import {emptyState} from './empty-state.mjs';
const arrow='<i class="anzhiyufont anzhiyu-icon-arrow-circle-right" aria-hidden="true"></i>';
export function renderAbout($,profile){
 const page=$('#article-container');if(page.length!==1)throw Error('Missing About container');
 $('#page > h1').first().remove();
 page.html(`<section class="site-about" aria-labelledby="about-profile-name">
  <header class="about-hero">
   <img src="/art/avatar.jpg" width="160" height="160" alt="">
   <div><p class="about-kicker">关于我</p><h1 id="about-profile-name"></h1>
   <a class="about-handle" href="https://github.com/DearLicy">@DearLicy ↗</a><p class="about-bio"></p></div>
  </header>
  <div class="about-grid">
   <section class="about-card"><h2>我的开源手记</h2>
   <p>这里记录在做的项目、解决过的技术问题，以及用 AI 做过的尝试。</p>
   <div class="about-projects"><a href="/projects/">看项目</a><a href="/archives/">读文章</a><a href="/essay/">逛逛站点短记</a></div></section>
   <section class="about-card"><h2>GitHub 足迹</h2><dl class="about-stats"></dl>
   <p><a href="https://github.com/DearLicy">查看 GitHub 主页 ↗</a></p></section>
  </div>
 </section>`);
 page.find('#about-profile-name').text(profile.name);
 if(profile.bio)page.find('.about-bio').text(profile.bio);else page.find('.about-bio').remove();
 for(const [key,label] of [['public_repos','公开仓库'],['followers','关注者'],['following','正在关注']]){
  if(Number.isSafeInteger(profile[key])&&profile[key]>=0)
   page.find('.about-stats').append($('<div>').append($('<dt>').text(label),$('<dd>').text(String(profile[key]))));
 }
 if(!page.find('.about-stats dt').length)page.find('.about-stats').remove();
}
export function renderCircle($,{count,entries}){
 const page=$('#article-container');if(page.length!==1)throw Error('Missing Friends container');
 $('#page > h1').first().remove();
 page.html(`<section class="fcircle_page" aria-label="朋友圈">
  <header class="author-content author-content-item fcirclePage single">
   <svg class="fcircle-art" aria-hidden="true" viewBox="0 0 550 350" fill="none" stroke="currentColor"><ellipse cx="370" cy="210" rx="345" ry="90"/><ellipse cx="370" cy="210" rx="265" ry="70"/><ellipse cx="370" cy="210" rx="190" ry="52"/><ellipse cx="370" cy="210" rx="115" ry="30"/><path d="M200 105c54-50 120-50 175 0-55 50-121 50-175 0zm175 0 65-47v94z"/><circle cx="235" cy="103" r="7"/></svg>
   <div class="fcircle-title"><p class="fcircle-kicker">友链 · 朋友圈</p><h1>最新文章订阅</h1></div>
   <div class="fcircle-intro"><p>订阅友人博客，读读朋友们的近况。</p><a href="/about/">${arrow} 关于本人</a></div>
  </header>
  <section aria-labelledby="friend-circle-fishing">
   <div class="fcircle-section-title"><div class="fcircle-heading"><h2 id="friend-circle-fishing">🎣 钓鱼</h2></div><a href="/link/">全部友链</a></div>
   <div class="fcircle-draw" aria-live="polite"></div>
  </section>
  <section aria-labelledby="friend-circle-latest">
   <div class="fcircle-section-title"><h2 id="friend-circle-latest">🐟 鱼塘</h2></div>
   <div class="fcircle-items"></div>
  </section>
 </section>`);
 if(!entries.length){
  page.find('.fcircle-draw').append($('<p>').text(count?'暂时没有可推荐的文章。':'还没有可推荐的文章。'));
  page.find('.fcircle-items').append(emptyState('暂时没有新动态','fish',count?'暂时没有读到更新，稍后再来看看。':'订阅源接入后，朋友们的新文章会显示在这里。','<a href="/link/">查看友人帐</a>'));
  return;
 }
 const card=entry=>{
  const [day]=entry.date.split('T');
  return $('<article>').addClass('fcircle-entry')
   .append($('<a>').attr('href',entry.url).text(entry.title),
     $('<div>').addClass('fcircle-entry-meta').append($('<a>').attr('href',entry.site).text(entry.name),' · ',$('<time>').attr('datetime',entry.date).text(day)));
 };
 for(const entry of entries)page.find('.fcircle-items').append(card(entry));
 for(const [i,entry] of entries.entries()){
  const el=card(entry).removeClass('fcircle-entry');if(i)el.attr('hidden','');
  page.find('.fcircle-draw').append(el);
 }
 if(entries.length>1)page.find('.fcircle-heading').append('<button type="button" class="fcircle-redraw" data-fcircle-draw aria-label="再钓一篇"><i class="anzhiyufont anzhiyu-icon-arrow-rotate-right" aria-hidden="true"></i></button>');
}
