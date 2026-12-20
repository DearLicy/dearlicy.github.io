import {rewardDialog} from './site-support.mjs';
import {emptyState} from './empty-state.mjs';
const arrow='<i class="anzhiyufont anzhiyu-icon-arrow-circle-right" aria-hidden="true"></i>';
function chargeTubes(color){
 const strokes=['M1 77H234L307 24H790','M0 140H233L330 71H1028','M1 255H234L307 307H790','M0 305H233L330 375H1028','M0 198H236'];
 return `<svg viewBox="0 0 1028 385" fill="none" aria-hidden="true"><g stroke="${color}" stroke-width="20">${strokes.map(d=>`<path d="${d}"/>`).join('')}</g><circle cx="790" cy="25" r="25" fill="${color}"/><circle cx="790" cy="308" r="25" fill="${color}"/><circle cx="790" cy="25" r="14" fill="white"/><circle cx="790" cy="308" r="14" fill="white"/></svg>`;
}
export function renderAbout($,profile){
 const page=$('#about-page');
 if(page.length!==1)throw Error('Expected the native AnZhiYu About template');
 $('#page > .page-title').first().remove();
 page.find('.author-img img').attr({alt:profile.name+' 的 GitHub 头像',src:'/art/avatar.jpg'});
 page.find('.myInfoAndSayHello .inline-word').attr('id','about-profile-name').text(profile.name);
 page.find('p.p.center.small').text(profile.bio||'项目、技术教程与 AI 笔记。');
 const handle=$('<a>').attr({href:'https://github.com/DearLicy',rel:'me'}).addClass('native-about-github').text('@DearLicy');
 page.find('p.p.center.small').after(handle);
 page.find('.selfInfo .selfInfo-content').eq(1).text(profile.name);
 const mapGroup=page.find('.mapAndInfo');
 const stats=$('<section class="about-statistic author-content-item native-github-stats"><div class="card-content"><p class="author-content-item-tips">数据</p><h2 class="author-content-item-title">GitHub 足迹</h2><dl class="native-about-stats"></dl><a class="native-about-stat-link" href="https://github.com/DearLicy">在 GitHub 查看 ↗</a></div></section>');
 for(const [key,label] of [['public_repos','公开仓库'],['followers','关注者'],['following','正在关注']]){
  if(Number.isSafeInteger(profile[key])&&profile[key]>=0)
   stats.find('dl').append($('<div>').append($('<dt>').text(label),$('<dd>').text(String(profile[key]))));
 }
 if(stats.find('dt').length)mapGroup.before(stats);
 // Use AnZhiYu's charging motif/CSS with no placeholder people, payments, or totals.
 const panel=$('<div class="author-content"><section class="author-content-item single reward site-support native-about-reward" id="about-reward" aria-labelledby="native-about-reward-title"><div class="native-about-reward-header" id="support-about"><div><div class="author-content-item-tips">致谢</div><h2 class="author-content-item-title" id="native-about-reward-title">给博客充电</h2><p>感谢你读到这里。喜欢这些文章和项目的话，欢迎请我喝杯咖啡。</p></div></div></section></div>');
 const body=$('#console .console-card-group-reward > .reward-all').remove();
 const dialog=rewardDialog($,'about-reward-dialog','为我充电',body,'site-about-reward');
 panel.find('section').append($(`<div class="about-reward"><span id="con"></span><button type="button" id="TA-con" data-reward-dialog="about-reward-dialog" aria-haspopup="dialog"><span id="text-con"><span id="linght" aria-hidden="true"></span><span id="TA">为我充电</span></span></button><span id="tube-con" aria-hidden="true">${chargeTubes('#e5e9ef')}<span id="mask">${chargeTubes('#f25d8e')}</span><span id="orange-mask">${chargeTubes('#ffd52b')}</span></span></div>`),dialog);
 page.append(panel);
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
