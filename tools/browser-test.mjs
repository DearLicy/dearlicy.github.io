import {mode,origin as providerOrigin,themes,stock,worker,workerThemes,hostedThemes,previewKey} from './comment-provider.mjs';
import {chromium} from 'playwright';import {createServer} from 'node:http';import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
const root=path.resolve('public');const server=createServer((req,res)=>{let pathname;try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{res.writeHead(400).end();return}let f=path.resolve(root,'.'+pathname);if(f!==root&&!f.startsWith(root+path.sep)){res.writeHead(403).end();return}if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f)) {res.writeHead(404).end();return}res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.xml':'text/xml','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'})[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const loader=providerOrigin+'/client.js';
async function stubProvider(page,provider){
 const fixture=provider+'/__contract_widget';
 await page.route(provider+'/client.js',r=>r.fulfill({contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:
  '(()=>{const f=document.createElement("iframe");f.className="giscus-frame";f.src='+JSON.stringify(fixture)+';document.currentScript.parentNode.appendChild(f)})()'}));
 await page.route(fixture,r=>r.fulfill({contentType:'text/html',body:
  '<div id="messages">waiting</div><script>addEventListener("message",e=>{if(e.source===parent&&e.data?.giscus?.setConfig?.theme)document.getElementById("messages").textContent=e.data.giscus.setConfig.theme})</script>'}));
}
try{for(const [name,viewport] of [['desktop',{width:1365,height:900}],['mobile',{width:390,height:844}]]){const page=await browser.newPage({viewport});
// Model public embed contracts locally; never log into GitHub or publish a test comment.
await stubProvider(page,providerOrigin);
let bad=[];page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400)bad.push(r.status()+' '+r.url());});page.on('pageerror',e=>{bad.push(e.message);console.error(name,e.message,e.stack?.split('\n')[1]);});await page.goto(origin+'/',{waitUntil:'load'});await page.locator('#recent-posts').waitFor();assert.equal(await page.title(),'李初一的博客 - DearLicy · 开源手记');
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
await script.waitFor({state:'attached'});assert.equal(await script.getAttribute('data-mapping'),'pathname');assert.equal(await script.getAttribute('data-strict'),'1');assert.equal(await script.getAttribute('data-reactions-enabled'),'1');assert.equal(await script.getAttribute('src'),loader);assert(Object.values(themes).includes(await script.getAttribute('data-theme')));
await page.locator('#giscus-wrap iframe.giscus-frame').waitFor({state:'attached'});
const frame=page.frameLocator('#giscus-wrap iframe.giscus-frame');
await frame.locator('#messages').waitFor();
for (const theme of ['dark','light']) {
  await page.evaluate(t=>window.globalFn.themeChange.giscus(t),theme);
  await frame.getByText(themes[theme],{exact:true}).waitFor();
}
// AnZhiYu's PJAX must build one iframe for the next page, remove it on non-comment pages,
// and remount without a duplicate handler or element on return.
await page.evaluate(()=>pjax.loadUrl('/posts/publishing/'));await page.waitForURL(origin+'/posts/publishing/');
await page.locator('#giscus-wrap').scrollIntoViewIfNeeded();await page.frameLocator('#giscus-wrap iframe.giscus-frame').locator('#messages').waitFor();
assert.equal(await page.locator('#giscus-wrap iframe.giscus-frame').count(),1);
await page.evaluate(()=>pjax.loadUrl('/projects/jmora/'));await page.waitForURL(origin+'/projects/jmora/');await page.getByRole('link',{name:'正式发布记录'}).waitFor();assert.equal(await page.locator('#giscus-wrap iframe.giscus-frame').count(),0);
await page.evaluate(()=>pjax.loadUrl('/comments/'));await page.waitForURL(origin+'/comments/');
await page.locator('#giscus-wrap').scrollIntoViewIfNeeded();await page.frameLocator('#giscus-wrap iframe.giscus-frame').locator('#messages').waitFor();
assert.equal(await page.locator('#giscus-wrap iframe.giscus-frame').count(),1);
console.log(name,mode,'cross-origin embed, theme and PJAX contract OK (mock provider)');
await page.unroute(loader);await page.route(loader,r=>r.abort('failed'));await page.goto(origin+'/comments/');
const direct=page.locator('#post-comment .giscus-links a').first();await direct.waitFor();assert.ok((await direct.getAttribute('href')).startsWith('https://github.com/DearLicy/dearlicy.github.io/discussions'));
assert(await page.locator('#article-container').isVisible());
await page.goto(origin+'/projects/jmora/');assert(await page.getByRole('link',{name:'正式发布记录'}).getAttribute('href')==='https://github.com/DearLicy/JMora/releases');assert.deepEqual([...new Set(bad)],[],name+' console or resource failure');console.log(name,'OK: carousel, short notes, menu, theme cards, search, article, project, gallery, KaTeX, Mermaid and QR code');await page.close();}
if (mode==='worker') {
 // Hold back the theme's visibility callback for this widget: OAuth resumes even
 // if an article leaves the comment box far below the viewport on return.
 for(const viewport of [{width:1365,height:900},{width:390,height:844}]){
  const page=await browser.newPage({viewport});
  await page.addInitScript(()=>{
   const observe=IntersectionObserver.prototype.observe;
   IntersectionObserver.prototype.observe=function(target){
    if(target.id==='giscus-wrap')return;
    return observe.call(this,target);
   };
  });
  await stubProvider(page,worker);
  const article=origin+'/posts/publishing/';
  await page.goto(article);
  assert.equal(await page.locator('#giscus-wrap script[data-repo]').count(),0);
  await page.unroute(worker+'/client.js');
  let releaseLoader, loaderRequested;
  const waitForExecution=new Promise(resolve=>{releaseLoader=resolve});
  const waitForRequest=new Promise(resolve=>{loaderRequested=resolve});
  await page.route(worker+'/client.js',async r=>{
    loaderRequested();
    await waitForExecution;
    await r.fulfill({contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:
      `document.currentScript.dataset.observedCallback=String(new URLSearchParams(location.hash.slice(1)).has('giscus_code'));history.replaceState(history.state,'',location.pathname);`});
  });
  await page.route(worker+'/__contract_return',r=>r.fulfill({status:302,headers:{location:article+'#giscus_code=fixture-only'}}));
  await page.goto(worker+'/__contract_return',{waitUntil:'domcontentloaded'});
  try{
    await Promise.race([waitForRequest,page.waitForFunction(()=>document.querySelector('#giscus-wrap script[data-repo]'))]);
    await page.evaluate(()=>anzhiyu.updateAnchor('#would-clobber-the-callback'));
    assert.equal(new URL(page.url()).hash,'#giscus_code=fixture-only');
  }finally{releaseLoader()}
  await page.locator('#giscus-wrap script[data-observed-callback="true"]').waitFor({state:'attached'});
  assert.equal(await page.locator('#giscus-wrap script[data-repo]').count(),1);
  await page.close();
 }
 console.log('OAuth return mounts comments without a visibility callback on desktop and phone');
}
if (mode==='preview'){
 for(const [name,viewport] of [['desktop',{width:1365,height:900}],['mobile',{width:390,height:844}]]){
  const context=await browser.newContext({viewport});
  const page=await context.newPage();let seen=[];
  await stubProvider(page,stock);await stubProvider(page,worker);
  page.on('request',r=>{if(r.url()===stock+'/client.js'||r.url()===worker+'/client.js')seen.push(r.url());});
  async function assertProvider(expected){
   const wrap=page.locator('#giscus-wrap');await wrap.scrollIntoViewIfNeeded();
   const frame=wrap.frameLocator('iframe.giscus-frame');await frame.locator('#messages').waitFor();
   assert.equal(await wrap.locator('iframe.giscus-frame').count(),1);
   assert.equal(await wrap.locator('script[data-repo]').count(),1);
   assert.equal(await wrap.locator('script[data-repo]').getAttribute('src'),expected+'/client.js');
   assert.deepEqual([...new Set(seen)],[expected+'/client.js']);seen=[];
   const expectedThemes=expected===worker?workerThemes:hostedThemes;
   for(const tone of ['dark','light']){
    await page.evaluate(t=>window.globalFn.themeChange.giscus(t),tone);
    await frame.getByText(expectedThemes[tone],{exact:true}).waitFor();
   }
  }
  const saved=()=>page.evaluate(key=>[sessionStorage.getItem(key),localStorage.getItem(key)],previewKey);
  await page.goto(origin+'/comments/?comments-preview=1&comments-preview=0');await assertProvider(stock);assert.deepEqual(await saved(),[null,null]);
  await page.goto(origin+'/projects/jmora/?comments-preview=1');assert.equal(await page.locator('#giscus-wrap').count(),0);assert.deepEqual(await saved(),[null,null]);
  await page.goto(origin+'/comments/');await assertProvider(stock);
  await page.goto(origin+'/comments/?comments-preview=1');await page.waitForURL(origin+'/comments/');await assertProvider(worker);assert.deepEqual(await saved(),['1',null]);
  await page.route(worker+'/__contract_return',r=>r.fulfill({status:302,headers:{location:origin+'/comments/#callback-contract'}}));
  await page.goto(worker+'/__contract_return');await page.waitForURL(origin+'/comments/#callback-contract');await assertProvider(worker);assert.deepEqual(await saved(),['1',null]);
  await page.evaluate(()=>pjax.loadUrl('/posts/publishing/'));await page.waitForURL(origin+'/posts/publishing/');await assertProvider(worker);
  const other=await context.newPage();await stubProvider(other,stock);await other.goto(origin+'/comments/');
  await other.locator('#giscus-wrap').scrollIntoViewIfNeeded();await other.frameLocator('#giscus-wrap iframe').locator('#messages').waitFor();
  assert.equal(await other.locator('#giscus-wrap script[data-repo]').getAttribute('src'),stock+'/client.js');
  await other.close();
  await page.evaluate(()=>pjax.loadUrl('/comments/?comments-preview=0'));await page.waitForURL(origin+'/comments/');await assertProvider(stock);assert.deepEqual(await saved(),[null,null]);
  assert.equal(await page.evaluate(()=>history.state?.url),origin+'/comments/');
  await page.goto(origin+'/posts/publishing/?comments-preview=1');await page.waitForURL(origin+'/posts/publishing/');await assertProvider(worker);
  await page.unroute(worker+'/client.js');await page.route(worker+'/client.js',r=>r.abort('failed'));
  await page.reload();await page.locator('#giscus-wrap').scrollIntoViewIfNeeded();assert(await page.locator('#post-comment .giscus-links a').first().isVisible());
  assert(await page.locator('#article-container').isVisible());assert.equal(await page.locator('iframe.giscus-frame').count(),0);
  seen=[];await page.goto(origin+'/posts/publishing/?comments-preview=0');await page.waitForURL(origin+'/posts/publishing/');await assertProvider(stock);assert.deepEqual(await saved(),[null,null]);
  await context.close();console.log(name,'preview tabs: exact opt-in, mock cross-origin return, PJAX, opt-out, fallback and stock in separate tab OK');
 }
}
const quiet=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
await quiet.goto(origin+'/');await quiet.waitForFunction(()=>document.querySelector('#home-project-deck')?.swiper?.initialized);
assert.equal(await quiet.locator('#loading-box').isVisible(),false);assert.equal(await quiet.locator('#home-project-deck').evaluate(e=>e.swiper.autoplay.running),false);
await quiet.close();
const basic=await browser.newPage({javaScriptEnabled:false});await basic.goto(origin+'/');
assert.equal(await basic.locator('#loading-box').isVisible(),false);assert.equal(await basic.locator('#todayCard').getAttribute('href'),'/projects/dramora/');
assert(await basic.locator('#recent-posts .recent-post-item').first().isVisible());await basic.goto(origin+'/comments/');assert(await basic.locator('#post-comment .giscus-links a').first().isVisible());assert.equal(await basic.locator('iframe.giscus-frame').count(),0);await basic.close();
}
finally{await browser.close();await new Promise(r=>server.close(r));}