// Keep AnZhiYu's banner branch and actual data-backed article recommendations.
// Augment its TodayCard with a second real project; do not replace it with another theme.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {load} from 'cheerio';
import {emptyState} from './empty-state.mjs';
import {renderHomeGrokBots} from './home-grok-bots.mjs';
const file='public/index.html', $=load(fs.readFileSync(file,'utf8'));
const hero=$('#home_top'), home=$('#blog-container').addClass('dear-home');
const panel=hero.find('.topGroup'), cover=panel.find('#todayCard');
const hasArticles=$('#recent-posts > .recent-post-item').length>0;
if(cover.length!==1 || !$('#recent-posts').length)
  throw Error('AnZhiYu original TodayCard or recommendations missing');
hero.attr('aria-label','首页推荐');
const asset=name=>'/assets/'+name+'?v='+createHash('sha256').update(fs.readFileSync('public/assets/'+name)).digest('hex').slice(0,12);
hero.prepend($('<link>').attr({rel:'stylesheet',href:asset('home-layout.css')}));
hero.find('#random-hover').attr({'aria-label':'随便逛逛：阅读随机文章',href:$('#recent-posts .recent-post-item .article-title').first().attr('href')||'/archives/'});
hero.find('#skills-tags-group-all').replaceWith(renderHomeGrokBots());
if(!hasArticles){
 hero.find('#random-hover').attr({'aria-label':'浏览朋友圈',href:'/fcircle/','data-friend-circle':'true'}).find('.bannerText').text('浏览朋友圈');
 const feed=$('#recent-posts');
 // Hexo still emits the default category bar and pager with zero posts.
 feed.find('#categoryBar,#pagination').remove();
 feed.prepend(emptyState('暂无文章','articles','可以先看看项目，或者逛逛朋友圈。','<a href="/projects/">查看项目</a><a href="/fcircle/">逛朋友圈</a>','site-home-empty'));
}

const rail=$('<div id="topPostGroup" role="region" aria-label="推荐文章" tabindex="-1"></div>');
for(const card of panel.children('.recent-post-item').toArray()) rail.append($(card).removeAttr('onclick'));
panel.prepend(rail);
cover.find('.banner-button-group').remove(); // Keep all controls outside the project link.
// The visible headlines are typeset into the artwork; retain the same copy as the accessible link name.
const poster='/art/project-posters/';
const coverImg=cover.find('img');
coverImg.attr({src:poster+'dramora-editorial.webp',alt:'',fetchpriority:'high',decoding:'async',width:1440,height:810}).removeAttr('data-lazy-src');
cover.removeAttr('style').addClass('swiper-slide project-editorial').attr('aria-label','果幕 Dramora：黄果短剧第三方客户端，基于 Flutter 的竖屏短剧体验');
cover.find('.todayCard-tips').text('黄果短剧第三方客户端');
cover.find('.todayCard-info').attr('aria-hidden','true');
const second=cover.clone().removeAttr('id').attr({href:'/projects/jmora/','aria-label':'JMora：禁漫天堂第三方客户端，手机与桌面自适应漫画阅读'});
second.find('.todayCard-title').text('JMora');
second.find('.todayCard-tips').text('禁漫天堂第三方客户端');
second.find('img').attr({src:poster+'jmora-editorial.webp',alt:''}).removeAttr('data-lazy-src fetchpriority');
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
if(hasArticles){
 const nav=$('<nav id="categoryBar" aria-label="按分类浏览文章"><div class="home-topic-list"></div></nav>');
 const list=nav.find('.home-topic-list');
 for(const label of ['全部','技术教程','项目推荐','AI相关']){
  const main=label==='全部';
  const categoryFile='public/categories/'+label+'/index.html';
  const exists=main||fs.existsSync(categoryFile);
  const empty=!main&&(!exists||load(fs.readFileSync(categoryFile,'utf8'))('.site-collection-empty').length>0);
  const tab=$('<a>').attr({href:main?'/':exists?'/categories/'+label+'/':'/categories/','data-topic':main?'':label}).text(label);
  if(main)tab.attr('aria-current','true');
  if(empty)tab.attr('data-empty','');
  list.append(tab);
 }
 $('#categoryBar').replaceWith(nav);
 nav.after('<div id="home-topic-empty" role="status" hidden>这个分类还没有文章。</div>');
}
home.append($('<script>').attr({src:asset('home-layout.js'),defer:'','data-pjax':''}));
// PJAX starts at #blog-container. These styles are required on a direct hit and on navigation back.
fs.writeFileSync(file,$.html());
