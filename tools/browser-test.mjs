import {chromium} from 'playwright';import {createServer} from 'node:http';import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
const root=path.resolve('public');const server=createServer((req,res)=>{let pathname;try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{res.writeHead(400).end();return}let f=path.resolve(root,'.'+pathname);if(f!==root&&!f.startsWith(root+path.sep)){res.writeHead(403).end();return}if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f)) {res.writeHead(404).end();return}res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.xml':'text/xml','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'})[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try{for(const [name,viewport] of [['desktop',{width:1365,height:900}],['mobile',{width:390,height:844}]]){const page=await browser.newPage({viewport});let bad=[];page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400)bad.push(r.status()+' '+r.url());});page.on('pageerror',e=>{bad.push(e.message);console.error(name,e.message,e.stack?.split('\n')[1]);});await page.goto(origin+'/',{waitUntil:'load'});await page.locator('#recent-posts').waitFor();assert.equal(await page.title(),'李初一的博客 - DearLicy · 开源手记');
assert(await page.locator('#home-project-deck .todayCard').count()>=2);await page.waitForFunction(()=>document.querySelector('#home-project-deck')?.swiper?.initialized);
assert.equal(await page.locator('#home_top').evaluate(e=>[...e.parentElement.children].filter(n=>n.id).map(n=>n.id).slice(0,2).join(',')),'bbTimeList,home_top');
assert.equal(await page.locator('#loading-box .loading-img').getAttribute('src'),'/art/avatar.jpg');
await page.waitForFunction(()=>document.querySelector('#loading-box')?.classList.contains('loaded'));
await page.waitForFunction(()=>getComputedStyle(document.querySelector('#loading-box .loading-bg')).visibility==='hidden');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
assert(await page.locator('#bbtalk .swiper-slide').count()>=3);await page.waitForFunction(()=>document.querySelector('#bbtalk')?.swiper?.initialized);
await page.locator('#footer_deal').waitFor({state:'attached'});assert.equal(await page.locator('#anzhiyu-footer .footer-group').count(),4);
if(name==='desktop'){await page.locator('.card-announcement').waitFor();assert(await page.locator('.card-recent-post a.title').count()>=3);await page.locator('#runtimeshow').waitFor({state:'attached'});await page.locator('[for="center-console"]').click();await page.locator('#card-newest-comments a[href="/comments/"]').waitFor();await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('#center-console').checked);await page.keyboard.down('Shift');await page.locator('#keyboard-tips.show').waitFor();await page.keyboard.up('Shift');}
else{await page.locator('#toggle-menu').click();await page.waitForFunction(()=>document.querySelector('#sidebar-menus')?.classList.contains('open'));await page.locator('#menu-mask').click({position:{x:30,y:30}});}
{
 assert.match(await page.locator('#home-project-deck .swiper-slide-active img').getAttribute('src'),/home-(cinema|reader)\.svg$/);
 await page.locator('#home-project-deck').scrollIntoViewIfNeeded();
 const first=await page.locator('#home-project-deck').evaluate(e=>e.swiper.realIndex);
 await page.mouse.move(0,0);await page.waitForFunction(i=>document.querySelector('#home-project-deck').swiper.realIndex!==i,first,{timeout:8500});
 const left=await page.locator('#bannerGroup').boundingBox(), right=await page.locator('#home_top .topGroup').boundingBox();
 if(name==='desktop')assert(Math.abs(left.width-right.width)<4 && Math.abs(left.y-right.y)<2,'balanced AnZhiYu panels');
 await page.getByRole('button',{name:'更多推荐'}).click();assert(await page.locator('#topPostGroup').isVisible());
 if(name==='mobile'){const r=page.locator('#topPostGroup');assert(await r.evaluate(e=>e.scrollWidth>e.clientWidth));await r.evaluate(e=>e.scrollTo({left:e.scrollWidth,behavior:'instant'}));assert(await r.evaluate(e=>e.scrollLeft>0));}
 await page.keyboard.press('Escape');await page.getByRole('button',{name:'下一个项目'}).click();assert(await page.locator('#home-project-deck').isVisible());
}
if(name==='mobile'){
 assert(await page.locator('#random-banner').isVisible());assert(!(await page.locator('#aside-content').isVisible()));
 const banner=await page.locator('#random-banner').boundingBox(), project=await page.locator('#home-project-deck').boundingBox();
 assert(Math.abs(banner.width-project.width)<2,'mobile banners fill the same column');

}
if(!(await page.locator('#pagination a.page-number,#pagination a.extend').count())){
const totalCards=await page.locator('#recent-posts > .recent-post-item').count();
const projectCards=await page.locator('#recent-posts > .recent-post-item .article-categories-original').allTextContents();
await page.locator('#catalog-list a[data-topic="项目推荐"]').click();
assert.equal(await page.locator('#recent-posts > .recent-post-item:visible').count(),projectCards.filter(x=>x.trim()==='项目推荐').length);
await page.locator('#catalog-list a[data-topic=""]').click();assert.equal(await page.locator('#recent-posts > .recent-post-item:visible').count(),totalCards);}
await page.locator('#search-button > .search').click();await page.locator('#local-search-input input').fill('Dramora');const result=page.locator('#local-search-results a.search-result-title[href="/posts/dramora/"]');await result.waitFor({timeout:8000});console.log(name,'search result',await result.getAttribute('href'));await result.click();await page.waitForURL(/\/(posts|projects)\/dramora\//);if((await page.url()).includes('/projects/'))await page.getByRole('link',{name:'阅读项目手记'}).click();await page.locator('#article-container').waitFor();console.log(name,'article',page.url());assert(await page.locator('#article-container').innerText().then(t=>t.includes('项目')&&t.includes('Flutter')));
// Navigate back through the actual theme/PJAX navigation, not just the direct URL.
await page.locator('#site-name, #site-title').first().click();
await page.waitForURL(origin+'/');await page.waitForFunction(()=>document.querySelector('.dear-home')?.dataset.ready==='yes');
assert(await page.locator('#random-banner').isVisible());
console.log(name,'checking gallery');await page.goto(origin+'/album/covers/');await page.locator('.gallery img').first().waitFor({timeout:8000});await page.goto(origin+'/categories/技术教程/');assert(await page.locator('a[href="/posts/publishing/"]').count()>0);
await page.goto(origin+'/about/');assert(await page.locator('#about-page .author-content-item.skills').count()===1);assert.equal(await page.locator('#about-page .personalities').count(),0);
await page.goto(origin+'/toolbox/');assert.equal(await page.locator('#equipment .equipment-item-content-item').count(),3);
await page.goto(origin+'/posts/publishing/');await page.locator('.katex').waitFor({state:'attached'});await page.locator('.mermaid-wrap svg').waitFor({state:'attached',timeout:13000});assert(await page.locator('#qrcode img,#qrcode canvas').count()>0);
// Check actual theme shell and data contract without touching any public discussion.
await page.goto(origin+'/comments/');await page.locator('#post-comment .comment-headline').waitFor();
assert(await page.locator('#post-comment .giscus-links a').count()===2);
const giscusShell=await page.locator('#post-comment').evaluate(e=>{const r=e.getBoundingClientRect();const c=getComputedStyle(e);return {left:r.left,right:innerWidth-r.right,radius:parseFloat(c.borderRadius),padding:parseFloat(c.paddingLeft)};});
assert(giscusShell.left>=8&&giscusShell.right>=8&&giscusShell.radius>=12&&giscusShell.padding>=12,name+' comment panel: '+JSON.stringify(giscusShell));
const script=page.locator('#giscus-wrap script[data-repo]');
await script.waitFor({state:'attached'});assert.equal(await script.getAttribute('data-mapping'),'pathname');assert.equal(await script.getAttribute('data-reactions-enabled'),'1');assert.match(await script.getAttribute('data-theme'),/giscus-anzhiyu-(light|dark)\.css$/);
await page.goto(origin+'/projects/jmora/');assert(await page.getByRole('link',{name:'正式发布记录'}).getAttribute('href')==='https://github.com/DearLicy/JMora/releases');assert.deepEqual([...new Set(bad)],[],name+' console or resource failure');console.log(name,'OK: carousel, short notes, menu, theme cards, search, article, project, gallery, KaTeX, Mermaid and QR code');await page.close();}
const quiet=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
await quiet.goto(origin+'/');await quiet.waitForFunction(()=>document.querySelector('#home-project-deck')?.swiper?.initialized);
assert.equal(await quiet.locator('#loading-box').isVisible(),false);assert.equal(await quiet.locator('#home-project-deck').evaluate(e=>e.swiper.autoplay.running),false);
await quiet.close();
const basic=await browser.newPage({javaScriptEnabled:false});await basic.goto(origin+'/');
assert.equal(await basic.locator('#loading-box').isVisible(),false);assert.equal(await basic.locator('#todayCard').getAttribute('href'),'/projects/dramora/');
assert(await basic.locator('#recent-posts .recent-post-item').first().isVisible());await basic.close();
}
finally{await browser.close();await new Promise(r=>server.close(r));}