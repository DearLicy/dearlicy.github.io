// Keep AnZhiYu's banner branch and actual data-backed article recommendations.
// Augment its TodayCard with a second real project; do not replace it with another theme.
import fs from 'node:fs';
import {load} from 'cheerio';
const file='public/index.html', $=load(fs.readFileSync(file,'utf8'));
const hero=$('#home_top'), home=$('#blog-container').addClass('dear-home');
const panel=hero.find('.topGroup'), cover=panel.find('#todayCard');
const hasArticles=$('#recent-posts > .recent-post-item').length>0;
if(cover.length!==1 || !$('#recent-posts').length)
  throw Error('AnZhiYu original TodayCard or recommendations missing');
hero.attr('aria-label','首页推荐');
hero.prepend('<link rel="stylesheet" href="/assets/home-layout.css">');
hero.find('#random-hover').attr({'aria-label':'随便逛逛：阅读随机文章',href:$('#recent-posts .recent-post-item .article-title').first().attr('href')||'/archives/'});
hero.find('#skills-tags-group-all').attr('aria-hidden','true');
if(!hasArticles){
 hero.find('#random-hover').attr({'aria-label':'浏览朋友圈',href:'/fcircle/','data-friend-circle':'true'}).find('.bannerText').text('浏览朋友圈');
 const feed=$('#recent-posts');
 // Hexo still emits the default category bar and pager with zero posts.
 feed.find('#categoryBar,#pagination').remove();
 feed.prepend('<section class="site-home-empty" aria-labelledby="site-home-empty-title"><div class="site-home-empty-copy"><h2 id="site-home-empty-title">暂无文章</h2><p>可以先看看项目，或者逛逛朋友圈。</p></div><div class="site-home-empty-actions"><a href="/projects/">查看项目</a><a href="/fcircle/">逛朋友圈</a></div></section>');
}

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
panel.attr('data-mode','cover');
const actions=$('<div class="home-actions banner-button-group"></div>');
const icon='<i class="anzhiyufont anzhiyu-icon-arrow-circle-right" aria-hidden="true"></i> ';
if(hasArticles){
  const toggle=$('<button type="button" class="native-more" data-hero="more" aria-controls="topPostGroup" aria-expanded="false"></button>');
  toggle.html(icon+'<span>更多推荐</span>');actions.append(toggle);
  panel.append('<button type="button" data-hero="back" aria-label="收起推荐文章">返回项目 ↩</button>');
}else{
  actions.append($('<a class="native-more" href="/projects/">').html(icon+'<span>更多推荐</span>'));
  rail.remove();
}
panel.append(actions);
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
