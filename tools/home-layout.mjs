// Keep AnZhiYu's banner branch and actual data-backed article recommendations.
// Augment its TodayCard with a second real project; do not replace it with another theme.
import fs from 'node:fs';
import {load} from 'cheerio';
const file='public/index.html', $=load(fs.readFileSync(file,'utf8'));
const hero=$('#home_top'), home=$('#blog-container').addClass('dear-home');
const panel=hero.find('.topGroup'), cover=panel.find('#todayCard');
if(cover.length!==1 || !panel.children('.recent-post-item').length || !$('#recent-posts').length)
  throw Error('AnZhiYu original TodayCard or recommendations missing');
hero.attr('aria-label','首页推荐');
hero.prepend('<link rel="stylesheet" href="/assets/home-layout.css">');
hero.find('#random-hover').attr({'aria-label':'随便逛逛：阅读随机文章',href:$('#recent-posts .recent-post-item .article-title').first().attr('href')||'/archives/'});
hero.find('#skills-tags-group-all').attr('aria-hidden','true');
const rail=$('<div id="topPostGroup" role="region" aria-label="推荐文章" tabindex="-1"></div>');
for(const card of panel.children('.recent-post-item').toArray()) rail.append($(card).removeAttr('onclick'));
panel.prepend(rail);
cover.find('.banner-button-group').remove(); // Keep all controls outside the project link.
const coverImg=cover.find('img');
coverImg.attr({src:coverImg.attr('data-lazy-src')||coverImg.attr('src'),alt:'',fetchpriority:'high'}).removeAttr('data-lazy-src');
cover.removeAttr('style').addClass('swiper-slide');
const second=cover.clone().removeAttr('id').attr('href','/projects/jmora/');
second.find('.todayCard-title').text('JMora');
second.find('.todayCard-tips').text('项目推荐 · 阅读客户端');
second.find('img').attr({src:'/art/home-reader.svg',alt:''}).removeAttr('data-lazy-src fetchpriority');
const deck=$('<div id="home-project-deck" class="swiper-container" role="region" aria-label="项目精选"><div class="swiper-wrapper"></div></div>');
deck.children().append(cover,second);panel.append(deck);
panel.attr('data-mode','cover').append('<div class="home-actions"><button type="button" data-hero="prev" aria-label="上一个项目">‹</button><button type="button" data-hero="next" aria-label="下一个项目">›</button><button type="button" data-hero="more" aria-controls="topPostGroup" aria-expanded="false"><i class="anzhiyufont anzhiyu-icon-arrow-circle-right" aria-hidden="true"></i> 更多推荐</button></div><button type="button" data-hero="back" aria-label="收起推荐文章">返回项目 ↩</button>');
// Original order: bbTimeList → HomeTop → article feed. Source ordering is preserved.
const list=$('#catalog-list');
for(const label of ['首页','技术教程','项目推荐','AI相关']){
  const i=list.children().filter((_,el)=>$(el).find('a').text().trim()===label);
  i.find('a').attr('data-topic',label==='首页'?'':label).text(label==='首页'?'全部':label);list.append(i);
}
list.find('a[data-topic=""]').attr('aria-current','true');
$('#categoryBar').attr('aria-label','按分类浏览文章');
home.append('<script src="/assets/home-layout.js" defer data-pjax></script>');
// PJAX starts at #blog-container. These styles are required on a direct hit and on navigation back.
fs.writeFileSync(file,$.html());
