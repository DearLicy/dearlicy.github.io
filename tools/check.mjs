import {parseFriendFeed} from './friend-feeds.mjs';
import {mode,origin,stock,worker,themes,previewKey,legacyNoticeInSearch} from './comment-provider.mjs';
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {load} from 'cheerio';
const root='public',site='https://dearlicy.github.io';const routes=['','lab/grokbot/','lab/cf-node-launcher/','lab/cf-node-launcher/app.js','lab/cf-node-launcher/styles.css','lab/cf-node-launcher/qrcode.js','art/brand/cf-launcher.svg','posts/grok-bot-icon-tutorial/','art/grok-tutorial/cover.jpg','art/grok-tutorial/header.svg','art/grok-tutorial/eye-projection.svg','about/','privacy/','comments/','projects/','projects/dramora/','projects/jmora/','tags/','archives/','categories/','link/','fcircle/','essay/','404.html','atom.xml','sitemap.xml','search.xml','assets/comment-shell.css','assets/profile-card.css','assets/friend-circle.css','art/akucb.png','art/dramora-app.png','art/jmora-app.png','assets/giscus-anzhiyu-light.css','assets/giscus-anzhiyu-dark.css','robots.txt','.nojekyll'];
function exists(str){return fs.existsSync(path.join(root,str))||fs.existsSync(path.join(root,str,'index.html'))}for(const route of routes)assert(exists(route),route);
assert(fs.readFileSync(root+'/favicon.ico').equals(fs.readFileSync('source/favicon.ico')),'root ICO is the DearLicy icon');
const pages=fs.readdirSync(root,{recursive:true}).filter(x=>x.endsWith('.html'));const broken=new Set();for(const file of pages){const html=fs.readFileSync(path.join(root,file),'utf8'),$=load(html);
assert($('meta[name=viewport]').length===1,file);
if(file==='lab/grokbot/index.html'){
 assert.equal($('title').text(),'Grok Bot 交互实验室');
 assert.equal($('script[src],link[rel=stylesheet],iframe').length,0,'lab is self-contained');
 assert.equal($('#eyes,#shapes,#sphere mask,#export-eyes').length,4);
 assert.equal($('.console-card-group-reward,#giscus-wrap').length,0,'standalone lab has no host UI');
 continue;
}
if(file==='lab/cf-node-launcher/index.html'){
 assert.equal($('title').text(),'Cloudflare 节点一键部署 · 李初一');
 assert.equal($('link[rel=canonical]').attr('href'),'https://dearlicy.github.io/lab/cf-node-launcher/');
 assert.equal($('meta[name="cf-launcher-api"]').attr('content'),'https://dearlicy-cf-node-launcher.dearlicy.workers.dev');
 assert.equal($('link[rel="stylesheet"][href="./styles.css"]').length,1,'launcher uses its local stylesheet');
 assert.deepEqual($('script[src]').toArray().map(el=>$(el).attr('src')),['./qrcode.js','./app.js']);
 assert.equal($('script[src^="http"],iframe').length,0,'launcher loads no third-party scripts or frames');
 assert.equal($('#giscus-wrap,.console-card-group-reward,.site-support,#aside-content,#footer-wrap,.post-reward,.rewardMain').length,0,'standalone tool has no host blog chrome');
 assert.equal($('#apiStatus').length,1,'launcher exposes API status');
 assert.equal($('#btnRetryApi').length,1,'launcher can retry the API health check');
 assert.match($('#cfTokenLink').attr('href')||'',/^https:\/\/dash\.cloudflare\.com\/profile\/api-tokens\?permissionGroupKeys=/,'token creation uses the official pre-filled page');
 assert.equal($('#btnDeleteToken').attr('href'),'https://dash.cloudflare.com/profile/api-tokens','token deletion links to the same official token page');
 assert.equal($('#btnDeleteToken').attr('target'),'_blank');
 assert.equal($('#tokenReminder').length,1,'deployment result reminds users to delete their token');
 assert($('#tokenReminder').text().includes('请立即删除本次 Token'));
 assert.equal($('#btnForgetToken,#chkTokenDeleted,#btnReset,#btnSaveFastestKv').length,4);
 assert($('#step1PrivacyNote').text().includes('我们不收集你的 Token'));
 assert.equal($('#guide-title').text(),'开始前，先看这四件事');
 assert.equal($('#guide .guide-card').length,4,'launcher explains prerequisites and boundaries');
 assert.equal($('#guide .faq-item').length,6,'launcher includes troubleshooting FAQ');
 assert.equal($('#guide .faq-item summary').length,6);
 assert.equal($('.page-foot a[href*="docs/cf-node-launcher.md"]').length,1,'launcher links to full deployment docs');
 const launcherJs=fs.readFileSync(root+'/lab/cf-node-launcher/app.js','utf8');
 assert(!/sessionStorage|console\.(log|info|debug|warn|error)/.test(launcherJs),'launcher never logs or uses sessionStorage');
 assert.equal((launcherJs.match(/localStorage\.setItem/g)||[]).length,1,'only the theme preference is persisted');
 assert(launcherJs.includes("localStorage.setItem('cf-launcher-theme'"));
 assert(!/localStorage\.setItem\([^)]*token/i.test(launcherJs),'token is never persisted');
 for(const el of $('a[href],script[src],link[href],img[src]').toArray()){
  const attr=el.name==='script'?'src':el.name==='link'?'href':el.name==='img'?'src':'href';
  const value=$(el).attr(attr);
  if(!value||/^(#|javascript:|data:|mailto:|tel:)/.test(value))continue;
  let url;try{url=new URL(value,site+'/lab/cf-node-launcher/')}catch{continue}
  if(url.origin!==site)continue;
  const p=decodeURIComponent(url.pathname);
  if(!exists(p))broken.add(p+' ← '+file);
 }
 continue;
}
if(file==='posts/grok-bot-icon-tutorial/index.html'){
 assert.equal($('#post-top-bg').attr('src'),'/art/grok-tutorial/header.svg','article hero must not reuse the lettered cover');
 assert.match($('meta[property="og:image"]').attr('content')||'', /\/art\/grok-tutorial\/cover\.jpg$/, 'sharing still uses the editorial cover');
 const frame=$('#article-container iframe[src="/lab/grokbot/"]');
 assert.equal(frame.length,1,'tutorial embeds the interactive lab');
 assert.equal(frame.attr('sandbox'),'allow-scripts allow-downloads','lab sandbox');
 assert($('#article-container a[href^="/lab/grokbot/"]').length>=2,'tutorial links to lab independently of the iframe');
 assert.equal($('#article-container img[src="/art/grok-tutorial/eye-projection.svg"],#article-container img[data-lazy-src="/art/grok-tutorial/eye-projection.svg"]').length,1,'tutorial contains original geometry diagram');
}

assert.equal($('link[rel="icon"][type="image/svg+xml"][href="/art/brand/dearlicy.svg"]').length,1,file+' favicon');
assert.equal($('link[rel="apple-touch-icon"]').length,1,file+' touch icon');
if(file==='categories/index.html'){
 assert.equal($('.category-cover-grid .category-cover-card').length>=3,true);
 assert.equal($('.category-cover-grid .category-art').length,3);
 assert.equal($('.category-cover-grid .category-count').length,$('.category-cover-grid .category-cover-card').length);
}
if(/^categories\/(技术教程|项目推荐|AI相关)\/index\.html$/.test(file)){
 assert.equal($('.category-hero h1').text(),file.split('/')[1]);
 assert.match($('.category-hero .category-count').text(),/^\d+ 篇文章$/);
 assert.equal($('.category-hero .category-art').length,1);
}
if(file.startsWith('tags/'))assert.equal($('.category-cover-grid,.category-hero').length,0,'tag cloud keeps its native view');

if(file==='projects/index.html'){
 assert.equal($('#page.project-index-page').length,1,'only the project index is frameless');
 assert.equal($('#article-container .project-showcase > .project-owner').length,1);
 assert.equal($('#article-container .project-showcase > :not(.project-cards,.project-owner)').length,0,'index only contains the independent profile and project cards');
 assert.equal($('#article-container .project-owner-stats .project-stat').length,3);
 assert.equal($('#article-container .project-owner-avatar').attr('src'),'/art/avatar.jpg');

 const cards=$('#article-container .project-card');
 assert.deepEqual(cards.toArray().map(el=>$(el).attr('href')),['/projects/dramora/','/projects/jmora/']);
 assert.equal(cards.find('img[src$="-editorial.webp"]').length,2);
 assert.deepEqual(cards.find('.project-repo-stats dt').toArray().map(e=>$(e).text()),['Star','Fork','最新正式版','Star','Fork','最新正式版']);
 assert(cards.find('.project-repo-stats dd').toArray().every(e=>$(e).text().trim().length>0));
}
if(/^projects\/(?:dramora|jmora)\/index\.html$/.test(file)){
 const content=$('#article-container');
 assert.equal(content.find('.project-detail-hero img[src$="-editorial.webp"]').length,1);
 assert.equal(content.find('.project-detail-hero h1.project-article-title').length,1);
 assert.equal(content.find('.project-article-toc a').length,4);

 for(const label of ['用起来有什么不同','实现逻辑','技术栈','项目入口'])assert(content.find('h2').toArray().some(el=>$(el).text().includes(label)),file+' '+label);
}

const canSupport=file==='about/index.html'||file.startsWith('posts/');
assert.equal($('.site-support').length,canSupport?1:0,file+' support appears only on authorized pages');
assert.deepEqual($('img[src^="/art/support/"]').map((_,el)=>$(el).attr('src')).get(),['/art/support/wechat.png','/art/support/alipay.png'],file+' only contains the two owner-provided payment images');
assert.equal($('#console > .console-card-group-reward .reward-item img').length,2,file+' both codes belong to the native theme console');
assert.equal($('.post-reward,.rewardMain,.site-reward-dialog').length,0,file+' no duplicate payments');
if(canSupport)assert.equal($('[data-reward-console][aria-controls="console"]').length,1,file+' one entrance to the native reward console');

if($('#content-inner').length&&!$('#recent-posts,#post').length){
 assert.equal($('#aside-content,#hide-aside-btn').length,0,file+' does not render sidebar widgets');
 assert($('#content-inner').hasClass('hide-aside'),file+' uses the theme full-width layout');
}
if(file==='about/index.html'){
 assert.equal($('#about-page .author-box').length,1);
 assert.equal($('#about-page .hello-about').length,1);
 assert.equal($('#about-page .skills').length,1);
 assert.equal($('#about-page .about-reward #TA').text(),'为我充电');
 assert($('#about-page a[href="/lab/cf-node-launcher/"]').length>=1,'about introduces the CF launcher');
 assert.equal($('#about-page .skills .skill-name').toArray().some(el=>$(el).text().trim()==='Workers'),true,'about shows Cloudflare Workers tooling');
}
if(file==='link/index.html'){
 assert.equal($('#flink-banners .banner-button[href="#friend-apply"]').length,1);
 assert.equal($('#friend-apply a[href*="template=friend-link.yml"]').length,1);
 assert.equal($('#friend-apply form[data-friend-apply] input[type=url]').length,1);
 assert.equal($('#friend-list .cf-friends-lost-contact').length,1);
 const hasFriends=$('#friend-list a.cf-friends-link').toArray().some(a=>!$(a).closest('.cf-friends-lost-contact').length);
 assert.equal($('#flink-banners .dear-friend-row').length,hasFriends?2:0);
 assert.equal($('.site-friend-empty').length,hasFriends?0:1);
 assert.equal($('#friend-list img[src*="thum.io"],#friend-list img[data-lazy-src*="thum.io"]').length,0);
 assert.equal($('.dear-friend-fishing #random-post').length,1);
}
assert.equal($('head link[href="/assets/profile-card.css"]').length,1,file+' keeps profile styling available across PJAX');assert(!/qrcode-weichat|qrcode-alipay|cdn\.cbd\.int\/qrcodejs|安知鱼图床/.test(html),file+' contains demo payment or external script');assert($('html').attr('lang'),file); const shouldComment=file.startsWith('posts/') || file==='comments/index.html';assert.equal($('#giscus-wrap').length,shouldComment?1:0,file+' comment scope');if(shouldComment)for(const setting of ['R_kgDOWaD1jg','DIC_kwDOWaD1js4DN4bM','pathname','Announcements',themes.light,themes.dark,'giscus-links'])assert(html.includes(setting),file+' missing '+setting);
if(shouldComment){
 const bootstrap=$('script:not([src])').filter((_,s)=>$(s).text().includes('changeGiscusTheme'));
 assert.equal(bootstrap.length,1,file+' duplicate or missing comments bootstrap');
 if(mode==='preview'){
  assert(bootstrap.text().includes(`previewActive ? '${worker}' : '${stock}'`),file+' precise preview providers');
  assert(bootstrap.text().includes(`src: commentOrigin + '/client.js'`),file+' preview loader');
  assert(bootstrap.text().includes('}, commentOrigin)'),file+' preview theme origin');
  assert(bootstrap.text().includes(previewKey),file+' preview tab flag');
  assert($('link[rel=canonical]').attr('href')?.startsWith(site+'/'),file+' preview canonical');
 }else{
  assert(bootstrap.text().includes(origin+'/client.js'),file+' missing provider client');
  assert(!bootstrap.text().includes(mode==='hosted'?worker:stock),file+' mixed comment providers');
 }
 assert.equal($('#post-comment .giscus-links a[href^="https://github.com/DearLicy/dearlicy.github.io/discussions"]').length,1,file+' static fallback link');
}else{
 assert(!html.includes(worker+'/client.js')&&!html.includes(previewKey),file+' unexpected comments script');
}
assert.equal($('a[href*="comments-preview="],link[href*="comments-preview="]').length,0,file+' publicly advertised preview URL');
if(file==='privacy/index.html'){
 const notice=$('#article-container [data-discussion-provider]');
 assert.equal(notice.length,mode==='hosted'?0:1,'provider privacy notice');
 if(mode!=='hosted'){
  assert.equal(notice.attr('data-discussion-provider'),mode,'correct privacy mode');
  assert(notice.text().includes('Cloudflare Workers'));
  assert.equal(notice.text().includes('默认使用托管 Giscus'),mode==='preview');
  assert(!html.includes(legacyNoticeInSearch),'stale hosted privacy text');
 }
}
for(const el of $('a[href],script[src],link[href],img[src],img[data-lazy-src]').toArray()){const attr=el.name==='script'?'src':el.name==='img'?(el.attribs['data-lazy-src']?'data-lazy-src':'src'):'href';let v=el.attribs[attr];if(!v||/^(#|javascript:|data:|mailto:|tel:)/.test(v))continue;let u;try{u=new URL(v,site+'/'+file.replace(/index\.html$/,''))}catch{continue}if(u.origin!==site)continue;const p=decodeURIComponent(u.pathname);if(!exists(p))broken.add(p+' ← '+file);}
}
for(const file of ['search.xml','atom.xml','sitemap.xml']){
 const xml=fs.readFileSync(root+'/'+file,'utf8');
 assert(!xml.includes('comments-preview='),file+' exposes preview URL');
 if(mode!=='hosted')assert(!xml.includes(legacyNoticeInSearch),file+' stale hosted privacy excerpt');
 if(file==='search.xml')assert.equal(xml.includes('主动启用测试的标签页会改从 Cloudflare Workers'),mode==='preview','correct indexed preview notice');
}
assert.equal(broken.size,0,[...broken].join('\n'));assert(fs.readFileSync(root+'/search.xml','utf8').includes('GitHub Pages'));const homeNav=load(fs.readFileSync(root+'/index.html','utf8'));
const logoLinks=[['https://www.akucb.com/','/art/akucb.png'],['/projects/dramora/','/art/dramora-app.png'],['/projects/jmora/','/art/jmora-app.png'],['/lab/cf-node-launcher/','/art/brand/cf-launcher.svg']];
for(const [href,asset] of logoLinks){
 const icons=homeNav('#nav a[href="'+href+'"] img').toArray();
 assert(icons.some(el=>[homeNav(el).attr('src'),homeNav(el).attr('data-lazy-src')].includes(asset)),href+' uses the official favicon or launcher icon');
}
assert(homeNav('#nav a[href="/lab/cf-node-launcher/"]').length>=1,'desktop navigation links to the CF launcher');
assert(homeNav('#sidebar-menus a[href="/lab/cf-node-launcher/"]').length>=1,'mobile navigation links to the CF launcher');
assert(homeNav('a[href="/lab/cf-node-launcher/"]').toArray().every(el=>homeNav(el).attr('target')==='_blank'&&homeNav(el).attr('data-no-instant')===''),'launcher links bypass PJAX');
assert.equal(homeNav('#site-name').text().trim().replace(/\uE000-\uF8FF/g,'' ).startsWith('李初一'),true);
assert.equal(homeNav('.author-info__desc').text().includes('DearLicy · 开源手记'),false);
const postFiles=pages.filter(f=>f.startsWith('posts/'));
const feed=fs.readFileSync(root+'/atom.xml','utf8');
assert.equal(feed.includes('<entry>'),postFiles.length>0,'feed matches published article state');
if(!postFiles.length){
 const home=load(fs.readFileSync(root+'/index.html','utf8'));
 assert(home('.site-home-empty').text().includes('暂无文章'));
 assert.equal(home('#recent-posts #categoryBar,#recent-posts #pagination').length,0,'blank homepage has no taxonomy controls or pager');
 assert.equal(home('.site-home-empty-actions a').length,2,'useful empty state destinations');
 const tags=load(fs.readFileSync(root+'/tags/index.html','utf8'));
 assert(tags('.site-collection-empty').text().includes('暂无标签'));
 assert(!fs.readFileSync(root+'/search.xml','utf8').includes('<url>/posts/'));
}
for(const route of ['album/','album/covers/','toolbox/'])assert(!exists(route),'retired route '+route);
console.log('Verified',pages.length,'HTML pages, all mapped internal href/src, taxonomy, feed, sitemap and search.');
const sampleMeta={site:'https://friend.example',name:'Friend'};
const rss='<rss><channel><item><title>Hello</title><link>https://friend.example/post/</link><pubDate>Sat, 19 Dec 2026 09:00:00 GMT</pubDate></item><item><title>Outside</title><link>https://other.example/</link><pubDate>Sat, 19 Dec 2026 09:00:00 GMT</pubDate></item></channel></rss>';
assert.equal(parseFriendFeed(rss,sampleMeta).length,1);
const atom='<feed><entry><title>World</title><link rel="alternate" href="/new/" /><updated>2026-12-20T00:00:00Z</updated></entry></feed>';
assert.equal(parseFriendFeed(atom,sampleMeta)[0].url,'https://friend.example/new/');
assert.deepEqual(parseFriendFeed('<!DOCTYPE feed>'+atom,sampleMeta),[]);

const {partition}=await import('./friend-link-status.cjs').then(m=>m.default);
const groups=[{flink_style:'anzhiyu',link_list:[{link:'https://example.com/'},{link:'https://another.example.com/'}]}];
const reviewed=partition(groups,['https://example.com']);
assert.equal(reviewed[0].link_list.length,1);
assert.equal(reviewed[1].lost_contact,true);
assert.equal(reviewed[1].link_list[0].link,'https://example.com/');
assert.throws(()=>partition(groups,['https://absent.example.com/']));
