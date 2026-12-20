import {parseFriendFeed} from './friend-feeds.mjs';
import {mode,origin,stock,worker,themes,previewKey,legacyNoticeInSearch} from './comment-provider.mjs';
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {load} from 'cheerio';
const root='public',site='https://dearlicy.github.io';
const config=JSON.parse(fs.readFileSync('_config.yml','utf8'));
const fullTitle=config.subtitle?`${config.title} - ${config.subtitle}`:config.title;
const routes=['','lab/grokbot/','lab/edgetunnel/','assets/edgetunnel.css','assets/edgetunnel.js','assets/edgetunnel-qrcode.js','art/brand/edgetunnel.svg','posts/grok-bot-icon-tutorial/','art/grok-tutorial/cover.jpg','art/grok-tutorial/header.svg','art/grok-tutorial/eye-projection.svg','about/','privacy/','comments/','projects/','projects/dramora/','projects/jmora/','tags/','archives/','categories/','link/','fcircle/','essay/','404.html','atom.xml','rss.xml','feed.xml','sitemap.xml','search.xml','llms.txt','llms-full.txt','assets/comment-shell.css','assets/profile-card.css','assets/friend-circle.css','art/akucb.png','art/dramora-app.png','art/jmora-app.png','assets/giscus-anzhiyu-light.css','assets/giscus-anzhiyu-dark.css','robots.txt','.nojekyll'];
function exists(str){return fs.existsSync(path.join(root,str))||fs.existsSync(path.join(root,str,'index.html'))}for(const route of routes)assert(exists(route),route);
assert(fs.readFileSync(root+'/favicon.ico').equals(fs.readFileSync('source/favicon.ico')),'root ICO is the DearLicy icon');
const pages=fs.readdirSync(root,{recursive:true}).filter(x=>x.endsWith('.html'));const broken=new Set();for(const file of pages){const html=fs.readFileSync(path.join(root,file),'utf8'),$=load(html);
assert($('meta[name=viewport]').length===1,file);
 const isHome=file==='index.html'||/^page\/\d+\/index\.html$/.test(file);
 const isPost=file.startsWith('posts/');
 const is404=file==='404.html';
 const canonical=new URL(file==='index.html'?'/':file.endsWith('/index.html')?'/'+file.slice(0,-'index.html'.length):'/'+file,site+'/').href;
 for(const selector of ['title','meta[name=description]','meta[name=keywords]','meta[name=robots]','meta[name=referrer]','link[rel=canonical]','meta[property="og:title"]','meta[property="og:description"]','meta[property="og:url"]','meta[property="og:site_name"]','meta[property="og:image"]','meta[name="twitter:card"]','meta[name="twitter:title"]','meta[name="twitter:description"]','meta[name="twitter:image"]','script[data-tdk-jsonld]']){
  assert.equal($(selector).length,1,file+' has exactly one '+selector);
 }
 const pageTitle=$('title').text().trim(),pageDescription=$('meta[name=description]').attr('content')||'',pageKeywords=$('meta[name=keywords]').attr('content')||'';
 assert(pageTitle&&pageDescription&&pageKeywords,file+' has non-empty TDK');
 assert.equal($('link[rel=canonical]').attr('href'),canonical,file+' canonical');
 assert.equal($('meta[property="og:title"]').attr('content'),pageTitle,file+' og:title');
 assert.equal($('meta[property="og:description"]').attr('content'),pageDescription,file+' og:description');
 assert.equal($('meta[property="og:url"]').attr('content'),canonical,file+' og:url');
 assert.equal($('meta[property="og:site_name"]').attr('content'),config.title,file+' og:site_name');
 assert.equal($('meta[name="twitter:title"]').attr('content'),pageTitle,file+' twitter:title');
 assert.equal($('meta[name="twitter:description"]').attr('content'),pageDescription,file+' twitter:description');
 const ogImage=$('meta[property="og:image"]').attr('content')||'';
 assert.match(ogImage,/^https:\/\//,file+' absolute og:image');
 assert(!/\.svg(?:\?|$)/i.test(ogImage),file+' social image is raster');
 assert.equal($('meta[name="twitter:image"]').attr('content'),ogImage,file+' twitter:image');
 const schema=JSON.parse($('script[data-tdk-jsonld]').text());
 assert.equal(schema['@context'],'https://schema.org',file+' JSON-LD context');
 assert.equal(schema['@type'],isHome?'WebSite':isPost?'BlogPosting':'WebPage',file+' JSON-LD type');
 if(isHome){assert.equal(pageTitle,fullTitle,file+' homepage title');assert.equal(pageDescription,config.description,file+' homepage description');}
 if(is404){assert.match($('meta[name=robots]').attr('content')||'',/noindex/i,file+' stays out of search indexes');assert.equal($('meta[property="og:type"]').attr('content'),'website');}
 else{assert.match($('meta[name=robots]').attr('content')||'',/index/i,file+' is indexable');assert(!/noindex/i.test($('meta[name=robots]').attr('content')||''));}
 if(isPost){
  assert.equal($('meta[property="og:type"]').attr('content'),'article',file+' article type');
  assert.equal($('meta[name="twitter:card"]').attr('content'),'summary_large_image',file+' article card');
  assert($('meta[property="article:author"]').attr('content'),file+' article author');
  assert($('meta[property="article:published_time"]').attr('content'),file+' published time');
  assert($('meta[property="article:modified_time"]').attr('content'),file+' modified time');
  assert($('meta[property="article:section"]').attr('content'),file+' section');
  assert($('meta[property="article:tag"]').length>0,file+' tags');
 }else{
  assert.equal($('meta[property^="article:"]').length,0,file+' has no article metadata');
 }
 assert($('meta[name="google-site-verification"],meta[name="baidu-site-verification"],meta[name="msvalidate.01"]').toArray().every(el=>!/^(xxx|code-xxx)$/i.test(($(el).attr('content')||'').trim())),file+' verification placeholders');
 if(file==='lab/grokbot/index.html'){
 assert.equal(pageTitle,'Grok Bot 交互实验室 | DearLicy');
 assert.equal($('meta[name="description"]').attr('content'),'在浏览器中交互调整 Grok Bot 的转头、球面眼孔、轮廓凸包、表情与关键帧，并导出 SVG。');
 assert.equal($('script[src],link[rel=stylesheet],iframe').length,0,'lab is self-contained');
 assert.equal($('#eyes,#shapes,#sphere mask,#export-eyes').length,4);
 assert.equal($('.console-card-group-reward,#giscus-wrap').length,0,'standalone lab has no host UI');
 continue;
}
if(file==='lab/edgetunnel/index.html'){
 assert.equal(pageTitle,'EdgeTunnel 节点部署 | DearLicy');
 assert.equal(canonical,'https://dearlicy.github.io/lab/edgetunnel/');
 assert.equal($('meta[name="edgetunnel-api"]').attr('content'),'https://dearlicy-edgetunnel.pages.dev');
 assert.equal($('link[rel="stylesheet"][href^="/assets/edgetunnel.css"]').length,1,'launcher uses its local stylesheet');
 assert.deepEqual($('head script[src^="/assets/edgetunnel"]').toArray().map(el=>$(el).attr('src').split('?')[0]),['/assets/edgetunnel-qrcode.js','/assets/edgetunnel.js']);
 assert.equal($('script[src^="http"],iframe').length,0,'launcher loads no third-party scripts or frames');
 assert.equal($('#nav').length,1,'launcher stays inside the blog navigation');
 assert.equal($('#footer').length,1,'launcher stays inside the blog footer');
 assert($('#content-inner').hasClass('hide-aside')&&$('#content-inner').hasClass('edgetunnel-layout'),'launcher uses the embedded full-width layout');
 assert($('#page').hasClass('edgetunnel-page'),'launcher page is scoped to the blog article shell');
 assert.equal($('#article-container #edgetunnel').length,1,'launcher is embedded inside the article container');
 assert.equal($('#page > .page-title').length,1,'launcher keeps the native theme page title');
 assert.equal($('#page > .page-title').text().trim(),'EdgeTunnel 节点部署','native page title matches the launcher content');
 assert.equal($('#giscus-wrap,#aside-content,.site-support,.post-reward,.rewardMain,#rewardMain').length,0,'launcher has no comments, aside or reward UI');
 assert.equal($('.topbar,.page-foot,#themeToggle').length,0,'launcher has no standalone shell');
 assert($('.note').length>=6&&$('.folding-tag').length>=5&&$('.et-card').length>=8,'launcher uses the theme note, folding and card components');
 assert.equal($('#apiStatus').length,1,'launcher exposes API status');
 assert.equal($('#btnRetryApi').length,1,'launcher can retry the API health check');
 assert.match($('#cfTokenLink').attr('href')||'',/^https:\/\/dash\.cloudflare\.com\/profile\/api-tokens\?permissionGroupKeys=/,'token creation uses the official pre-filled page');
 const basicPermissions=JSON.parse(new URL($('#cfTokenLink').attr('href')).searchParams.get('permissionGroupKeys'));
 assert.deepEqual(basicPermissions.map(item=>item.key),['account_settings','page','workers_kv_storage'],'launcher uses the minimal token permissions');
 assert.equal($('#btnDeleteToken').attr('href'),'https://dash.cloudflare.com/profile/api-tokens','token deletion links to the same official token page');
 assert.equal($('#btnDeleteToken').attr('target'),'_blank');
 assert.equal($('#tokenReminder').length,1,'deployment result reminds users to delete their token');
 assert($('#tokenReminder').text().includes('请立即删除本次 Token'));
 assert.equal($('#btnForgetToken,#chkTokenDeleted,#btnReset,#btnSaveFastestKv').length,4);
 assert($('#step1PrivacyNote').text().includes('我们不收集你的 Token'));
 assert.equal($('#projectNameInput').attr('value'),'dearlicy-edge-kit','default project name');
 assert.equal($('#btnInspectProject,#btnRecoverDetected,#projectInspectStatus').length,3,'project ownership inspector');
 assert.equal($('#guide-title').text(),'开始前，先看这四件事');
 assert.equal($('#guide .et-guide-card').length,4,'launcher explains prerequisites and boundaries');
 assert.equal($('#guide .et-faq').length,6,'launcher includes troubleshooting FAQ');
 assert.equal($('#guide .et-faq > summary').length,6);
 assert.equal($('.et-footer a[href*="docs/edgetunnel.md"]').length,1,'launcher links to full deployment docs');
 const launcherJs=fs.readFileSync(root+'/assets/edgetunnel.js','utf8');
 assert(!/localStorage|sessionStorage|console\.(log|info|debug|warn|error)|edgetunnel-theme|cf-launcher-theme/.test(launcherJs),'launcher never persists or logs credentials');
 assert(launcherJs.includes("pjax:send")&&launcherJs.includes('requestController'),'launcher cleans up requests and listeners on PJAX navigation');
 assert(launcherJs.includes('/api/inspect-project')&&launcherJs.includes('btnRecoverDetected'),'launcher inspects and recovers managed projects');
 const launcherCss=fs.readFileSync(root+'/assets/edgetunnel.css','utf8');
 assert(launcherCss.includes('--et-radius: 20px')&&launcherCss.includes('--et-radius-sm: 12px'),'launcher follows the blog card and control radii');
 assert(launcherCss.includes('var(--anzhiyu-card-bg')&&launcherCss.includes('var(--anzhiyu-secondbg')&&launcherCss.includes('var(--anzhiyu-card-border'),'launcher uses the blog theme palette');
 assert(launcherCss.includes('#content-inner.layout #page.edgetunnel-page')&&launcherCss.includes('background: none')&&launcherCss.includes('box-shadow: none'),'launcher uses the open blog layout without a page background frame');
 for(const name of ['rise-in','panel-in','fade-in','modal-in','pulse-dot','bloom-drift','flow-travel','gradient-shift']){
  assert(launcherCss.includes('@keyframes edgetunnel-'+name),'launcher defines its own '+name+' animation');
  assert(launcherCss.includes('animation: edgetunnel-'+name),'launcher keeps its own '+name+' animation');
 }
 assert(launcherCss.includes('prefers-reduced-motion: reduce'),'launcher only degrades motion for reduced-motion users');
 assert(!/@keyframes\s+(?:rise-in|panel-in|fade-in|modal-in|pulse-dot|bloom-drift|flow-travel|gradient-shift)\b/.test(launcherCss),'launcher animations do not leak into the theme');
 const scopedCss=launcherCss.replace(/body\.modal-open\s*\{[^}]*\}/g,'');
 assert(!/(^|\})\s*(?:html|body|\*|:root)\s*\{/.test(scopedCss),'launcher styles remain scoped');
 for(const el of $('a[href],script[src],link[href],img[src]').toArray()){
  const attr=el.name==='script'?'src':el.name==='link'?'href':el.name==='img'?'src':'href';
  const value=$(el).attr(attr);
  if(!value||/^(#|javascript:|data:|mailto:|tel:)/.test(value))continue;
  let url;try{url=new URL(value,site+'/lab/edgetunnel/')}catch{continue}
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
assert.equal($('head link[rel="stylesheet"][href^="/assets/edgetunnel.css"]').length,1,file+' keeps launcher styling available across PJAX');
assert.equal($('head meta[name="edgetunnel-api"]').attr('content'),'https://dearlicy-edgetunnel.pages.dev',file+' keeps launcher API available across PJAX');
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
 assert($('#about-page a[href="/lab/edgetunnel/"]').length>=1,'about introduces EdgeTunnel');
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
const logoLinks=[['https://www.akucb.com/','/art/akucb.png'],['/projects/dramora/','/art/dramora-app.png'],['/projects/jmora/','/art/jmora-app.png'],['/lab/edgetunnel/','/art/brand/edgetunnel.svg']];
for(const [href,asset] of logoLinks){
 const icons=homeNav('#nav a[href="'+href+'"] img').toArray();
 assert(icons.some(el=>[homeNav(el).attr('src'),homeNav(el).attr('data-lazy-src')].includes(asset)),href+' uses the official favicon or launcher icon');
}
assert(homeNav('#nav a[href="/lab/edgetunnel/"]').length>=1,'desktop navigation links to EdgeTunnel');
assert(homeNav('#sidebar-menus a[href="/lab/edgetunnel/"]').length>=1,'mobile navigation links to EdgeTunnel');
assert(homeNav('a[href="/lab/edgetunnel/"]').toArray().every(el=>!homeNav(el).attr('target')&&!homeNav(el).attr('data-no-instant')),'launcher links stay in the blog and use PJAX');
assert.equal(homeNav('#site-name .title').text().trim(),'DearLicy');
assert.equal(homeNav('.author-info__desc').text().includes('DearLicy · 开源手记'),false);
const sitemapXml=fs.readFileSync(root+'/sitemap.xml','utf8');
assert(!sitemapXml.includes('/index.html</loc>')&&!sitemapXml.includes('/404.html</loc>'),'sitemap omits index aliases and 404');
for(const path of ['/lab/edgetunnel/','/lab/grokbot/','/projects/dramora/','/projects/jmora/'])assert(sitemapXml.includes(`<loc>${site}${path}</loc>`),'sitemap includes '+path);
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
for(const route of ['album/','album/covers/','toolbox/','lab/cf-node-launcher/','assets/cf-node-launcher.css','assets/cf-node-launcher.js','assets/cf-node-launcher-qrcode.js','art/brand/cf-launcher.svg'])assert(!exists(route),'retired route '+route);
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
