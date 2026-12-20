import {mode,origin as providerOrigin,themes,stock,worker} from './comment-provider.mjs';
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
try{
 const fsHome=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const empty=fsHome.includes('site-home-empty');
 for(const [name,viewport] of [['desktop',{width:1365,height:900}],['mobile',{width:390,height:844}]]){
  const page=await browser.newPage({viewport});
  await stubProvider(page,providerOrigin);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/');
  await page.waitForFunction(()=>document.querySelector('#home-project-deck')?.swiper?.initialized);
  const marquee=page.locator('#random-banner .grok-marquee');
  assert.equal(await marquee.getAttribute('aria-hidden'),'true');
  assert.equal(await marquee.locator('.tags-group-icon img').count(),0);
  const designs=await marquee.locator('.grok-marquee-bot').evaluateAll(nodes=>nodes.map(svg=>{
   const b=svg.querySelector('.grokbot-body');
   return {variant:svg.dataset.grokVariant,outline:b.getAttribute('d')||'circle',color:b.getAttribute('fill'),id:svg.querySelector('mask').id,eyes:svg.querySelectorAll('.grokbot-eye').length};
  }));
  assert.equal(designs.length,24);
  for(const k of ['variant','outline','color'])assert.equal(new Set(designs.map(x=>x[k])).size,6,k+' must be distinct');
  assert.equal(new Set(designs.map(x=>x.id)).size,24,'no SVG mask IDs collide at the loop seam');
  assert(designs.every(x=>x.eyes===2),'the marquee uses the footer’s two spherical eye holes');
  await marquee.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector('.grok-marquee')?.dataset.grokMotion==='running');
  const rail=marquee.locator('.tags-group-wrapper');
  assert.equal(await rail.evaluate(e=>getComputedStyle(e).animationName),'grok-row-loop');
  assert.equal(await rail.evaluate(e=>getComputedStyle(e).animationPlayState),'running');
  const loop=await rail.evaluate(el=>{
    const track=el.getAnimations()[0],duration=track.effect.getTiming().duration;
    const original=track.currentTime;track.pause();
    const box=el.closest('#random-banner').getBoundingClientRect();
    const tiles=[...el.querySelectorAll('.grok-marquee-bot')];
    const frame=phase=>{
     track.currentTime=duration*phase;
     return tiles.map(tile=>({rect:tile.getBoundingClientRect(),variant:tile.dataset.grokVariant})).filter(({rect:r})=>
      Math.max(0,Math.min(box.right,r.right)-Math.max(box.left+box.width*.65,r.left))*
      Math.max(0,Math.min(box.bottom,r.bottom)-Math.max(box.top,r.top))>r.width*r.height*.13
     ).map(({rect:r,variant})=>({x:r.left,y:r.top,variant})).sort((a,b)=>a.x-b.x);
    };
    const minimum=Math.min(...Array.from({length:32},(_,i)=>frame(i/32).length));
    const start=frame(0),end=frame(.99995);
    track.currentTime=original;track.play();
    return {minimum,start,end};
  });
  assert(loop.minimum>=1,'right side never runs out of icons within a lap');
  assert.deepEqual(loop.start.map(x=>x.variant),loop.end.map(x=>x.variant),'same artwork before and after the seam');
  assert(loop.start.every((a,i)=>Math.abs(a.x-loop.end[i].x)<.1&&Math.abs(a.y-loop.end[i].y)<.1),'no jump at the seam');

  await page.evaluate(()=>window.scrollTo(0,0));
  const posters='#home-project-deck .swiper-slide:not(.swiper-slide-duplicate) img';
  assert.deepEqual(await page.locator(posters).evaluateAll(els=>els.map(img=>[img.closest('a').getAttribute('href'), img.getAttribute('src'), img.closest('a').getAttribute('aria-label').split('，')[0]])),[
   ['/projects/dramora/','/art/project-posters/dramora-editorial.webp','果幕 Dramora：黄果短剧第三方客户端'],
   ['/projects/jmora/','/art/project-posters/jmora-editorial.webp','JMora：禁漫天堂第三方客户端'],
  ]);
  await page.waitForFunction(sel=>[...document.querySelectorAll(sel)].every(img=>img.complete && img.naturalWidth===1440),posters);
  const loadingLayers=await page.evaluate(()=>{
   const el=document.querySelector('#loading-box'), root=document.documentElement;
   const old=root.getAttribute('data-theme');
   el.classList.remove('loaded');
   root.setAttribute('data-theme','light');
   const bg=el.querySelector('.loading-bg'), a=getComputedStyle(bg), r=bg.getBoundingClientRect();
   const light={background:a.backgroundColor, width:r.width,height:r.height};
   root.setAttribute('data-theme','dark'); const dark=getComputedStyle(bg).backgroundColor;
   el.classList.add('loaded');
   if(old)root.setAttribute('data-theme',old);else root.removeAttribute('data-theme');
   return {light,dark,vw:innerWidth,vh:innerHeight};
  });
  assert.equal(loadingLayers.light.background,'rgb(255, 255, 255)');
  assert.equal(loadingLayers.dark,'rgb(24, 24, 27)');
  assert.equal(loadingLayers.light.width,loadingLayers.vw);
  assert.equal(loadingLayers.light.height,loadingLayers.vh);
  const palette=await page.evaluate(()=>{
   const doc=document.documentElement,previous=doc.getAttribute('data-theme');
   const card=document.querySelector('#random-banner'),priorTransition=card.style.transition;card.style.transition='none';
   const sample=()=>{const bg=getComputedStyle(document.querySelector('#web_bg')),c=getComputedStyle(card);return {bg:bg.backgroundColor,line:bg.backgroundImage,repeat:bg.backgroundRepeat,border:c.borderTopColor,card:c.backgroundColor};};
   doc.setAttribute('data-theme','light');const light=sample();
   doc.setAttribute('data-theme','dark');const dark=sample();
   if(previous)doc.setAttribute('data-theme',previous);else doc.removeAttribute('data-theme');
   sample();card.style.transition=priorTransition;
   return {light,dark};
  });
  assert.equal(palette.light.bg,'rgb(247, 248, 251)');
  assert.equal(palette.dark.bg,'rgb(14, 16, 20)');
  assert.equal(palette.dark.card,'rgb(23, 26, 32)');
  assert.equal(palette.dark.border,'rgb(48, 52, 62)');
  for(const mode of ['light','dark']){assert.deepEqual(palette[mode].repeat.split(',').map(v=>v.trim()),['repeat','repeat','no-repeat','no-repeat']);assert.equal((palette[mode].line.match(/linear-gradient/g)||[]).length,2);assert.equal((palette[mode].line.match(/radial-gradient/g)||[]).length,2);}


  assert.equal(await page.locator('.site-home-empty').count(),empty?1:0);
  if(empty){
   assert.equal(await page.locator('#recent-posts #categoryBar,#recent-posts #pagination').count(),0);
   const panel=await page.locator('#recent-posts').evaluate(e=>{
     const parent=e.getBoundingClientRect(),card=e.querySelector('.site-home-empty').getBoundingClientRect();
     const shell=e.querySelector('.site-home-empty'),css=getComputedStyle(shell);
     return {left:card.left-parent.left,width:parent.width-card.width, border:css.borderTopWidth, background:css.backgroundColor, aligned:css.textAlign, icon:shell.querySelector('svg').getBoundingClientRect().width};
   });
   assert(Math.abs(panel.left)<2&&Math.abs(panel.width)<2,name+' empty state spans the complete post column');
   assert.equal(panel.border,'0px');assert.equal(panel.background,'rgba(0, 0, 0, 0)');assert.equal(panel.aligned,'center');assert(panel.icon>=50);
  }
  if(name==='desktop'){
   const checkSocial=()=>page.locator('#aside-content .card-info-social-icons').evaluate(e=>{
     const profile=e.closest('.card-info').getBoundingClientRect();
     const copy=e.parentElement.querySelector('.author-info__bottom-group-left').getBoundingClientRect();
     const buttons=[...e.querySelectorAll('a')].map(x=>x.getBoundingClientRect());
     return buttons.length===2&&Math.abs(buttons[0].top-buttons[1].top)<2&&buttons[0].right<=buttons[1].left&&copy.right<=buttons[0].left+1&&buttons[1].right<=profile.right;
   });
   assert(await checkSocial(),'GitHub and RSS are in one non-overlapping row');
   const previous=await page.locator('html').getAttribute('data-theme');
   await page.evaluate(()=>document.documentElement.setAttribute('data-theme','dark'));
   assert(await checkSocial(),'GitHub and RSS remain aligned in dark mode');
   await page.evaluate(t=>t?document.documentElement.setAttribute('data-theme',t):document.documentElement.removeAttribute('data-theme'),previous);
  }

  if(name==='desktop'){
   const shape=await page.locator('#home_top').evaluate(e=>{
    const rect=q=>{const x=e.querySelector(q);return [x.getBoundingClientRect().width,x.getBoundingClientRect().height,getComputedStyle(x).borderRadius]};
    return {left:rect('#bannerGroup'),right:rect('#home-project-deck'),categories:e.querySelectorAll('.categoryItem').length};
   });
   assert(shape.left[0]>shape.right[0]&&shape.left[1]===340&&shape.right[1]===340&&shape.right[2]==='12px');
   assert.equal(shape.categories,3);
  }
  assert.equal(await page.locator('[data-hero="prev"],[data-hero="next"]').count(),0);
  if(!empty){
   const topics=page.getByRole('navigation',{name:'按分类浏览文章'});
   assert.deepEqual(await topics.getByRole('link').allTextContents(),['全部','技术教程','项目推荐','AI相关']);
   const shapes=await topics.locator('a').evaluateAll(els=>els.map(x=>({top:x.offsetTop,end:x.getBoundingClientRect().right, radius:getComputedStyle(x).borderRadius})));
   assert(shapes.every(s=>s.top===shapes[0].top&&s.end<=viewport.width&&s.radius==='20px'));
   assert.equal(await topics.locator('.category-bar-next,.catalog-more').count(),0);
   assert.equal(await topics.locator('a[aria-current=true]').count(),1);
   const nonempty=await topics.locator('a[data-topic="技术教程"]:not([data-empty])').count();
   const hasPages=await page.locator('#recent-posts #pagination :is(a.page-number,a.extend)').count();
   if(nonempty&&!hasPages){
    await topics.getByRole('link',{name:'技术教程'}).click();
    assert.equal(page.url(),origin+'/');
    assert.equal(await topics.getByRole('link',{name:'技术教程'}).getAttribute('aria-current'),'true');
    assert((await page.locator('#recent-posts > .recent-post-item:visible').count())>0);
   }
   const missing=topics.locator('a[data-empty]').first();
   if(await missing.count()){
    await missing.click();
    assert.equal(await page.locator('#recent-posts > .recent-post-item:visible').count(),0);
    assert(await page.getByText('这个分类还没有文章。',{exact:true}).isVisible());
    await topics.getByRole('link',{name:'全部'}).click();
    assert((await page.locator('#recent-posts > .recent-post-item:visible').count())>0);
    assert.equal(await page.locator('#home-topic-empty').isVisible(),false);
    assert.equal(await topics.getByRole('link',{name:'全部'}).getAttribute('aria-current'),'true');
   }
  }
  const nav=page.locator(name==='desktop'?'#nav':'#sidebar-menus');
  const sub=['友人帐','朋友圈','留言板'];
  for(const [i,href] of ['/link/','/fcircle/','/comments/'].entries()) {
   const links=await nav.locator(`a[href="${href}"]`).allTextContents();
   assert(links.some(x=>x.includes(sub[i])),name+' nav '+sub[i]);
  }
  assert((await nav.locator('a[href="/about/"]').allTextContents()).some(x=>x.includes('关于')));
  assert.equal(await nav.locator('a[href="/album/"],a[href="/toolbox/"],a[href="/atom.xml"]').count(),0);
  if(name==='mobile'){await page.locator('#toggle-menu').click();await page.waitForFunction(()=>document.querySelector('#sidebar-menus')?.classList.contains('open'));await page.locator('#menu-mask').click({position:{x:30,y:30}});}
  await page.locator('#search-button > .search').click();await page.locator('#local-search-input input').fill('Dramora');
  const result=page.locator('#local-search-results a.search-result-title[href^="/projects/dramora/"]');
  await result.waitFor({timeout:12000});await result.click();await page.waitForURL(new RegExp('/projects/dramora/(?:index\\.html)?$'));
  await page.locator('.project-detail-hero img[src$="dramora-editorial.webp"]').waitFor({state:'visible'});
  assert(await page.getByRole('link',{name:'项目仓库和 README'}).isVisible());
  assert.deepEqual((await page.locator('#article-container h2').allTextContents()).map(s=>s.trim()),['用起来有什么不同','实现逻辑','技术栈','项目入口']);
  await page.getByRole('link',{name:'返回项目页'}).click();
  await page.waitForURL('**/projects/');
  const projectCards=page.locator('.project-cards');
  await projectCards.waitFor({state:'visible'});
  const projectShell=await page.locator('#page.project-index-page').evaluate(el=>{
   const s=getComputedStyle(el);return [s.backgroundColor,s.borderTopWidth,s.boxShadow,s.paddingTop];
  });
  assert.deepEqual(projectShell,['rgba(0, 0, 0, 0)','0px','none','0px']);

  assert.equal(await projectCards.locator('.project-card').count(),2);
  assert.equal(await projectCards.evaluate(el=>getComputedStyle(el).gridTemplateColumns.trim().split(' ').length),1);
  const projectOwner=page.locator('.project-owner');
  await projectOwner.getByRole('link',{name:'查看 GitHub 主页'}).waitFor({state:'visible'});
  assert.equal(await projectOwner.locator('.project-owner-handle').innerText(),'@DearLicy');
  assert.equal(await projectOwner.locator('.project-stat').count(),3);
  assert.equal(await projectCards.locator('.project-repo-stats .project-release').count(),2);
  const ownerLayout=await projectOwner.evaluate(el=>{
   const a=el.getBoundingClientRect(),b=el.nextElementSibling.getBoundingClientRect();
   return {beside:a.right<=b.left,above:a.bottom<=b.top};
  });
  assert.equal(name==='desktop'?ownerLayout.beside:ownerLayout.above,true);
  await projectCards.getByRole('link',{name:'JMora',exact:true}).click();
  await page.waitForURL('**/projects/jmora/');
  await page.locator('.project-detail-hero img[src$="jmora-editorial.webp"]').waitFor({state:'visible'});
  assert.equal(await page.locator('.project-article-title').innerText(),'JMora');
  assert.equal(await page.locator('.project-article-toc a').count(),4);
  assert.equal(await page.locator('.project-article-body table').count(),1);
  await page.goto(origin+'/link/');assert(await page.getByRole('link',{name:'申请友情链接 →'}).isVisible());
  assert.equal(await page.locator('#aside-content').count(),0);
  assert(await page.locator('#content-inner').evaluate(e=>e.classList.contains('hide-aside')));
  const onlyEmpty=await page.locator('.site-friend-empty').count()>0;
  assert.equal(await page.locator('#flink-banners .dear-friend-row').count(),onlyEmpty?0:2);
  assert(await page.getByRole('heading',{name:'🎣 钓鱼'}).isVisible());
  if(name==='desktop')assert(await page.locator('#flink-banners a[href="#friend-apply"]').isVisible());
  await page.getByRole('link',{name:'全部友链',exact:true}).click();
  assert(await page.locator('#friend-list').isVisible());
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  const friendForm=page.locator('#friend-apply form');
  assert(await friendForm.isVisible(),name+' supports preparing a friend-link application in the site');
  const friendInput=friendForm.locator('input');
  await friendInput.fill('http://example.com/');
  await friendForm.getByRole('button',{name:'去 GitHub 确认'}).click();
  assert((await friendForm.locator('[role="status"]').innerText()).includes('公开的 HTTPS'));
  await page.route('https://github.com/DearLicy/dearlicy.github.io/issues/new?**',r=>{
    const args=new URL(r.request().url()).searchParams;
    assert.equal(args.get('title'),'[友链] 网站申请');
    assert.equal(args.get('body'),'### 网站地址\n\nhttps://example.com/blog/\n');
    return r.fulfill({body:'<h1>Prefilled draft fixture</h1>',contentType:'text/html'});
  });
  await friendInput.fill('https://example.com/blog/');
  await friendForm.getByRole('button',{name:'去 GitHub 确认'}).click();
  await page.getByRole('heading',{name:'Prefilled draft fixture'}).waitFor();

  await page.goto(origin+'/fcircle/');assert(await page.getByRole('heading',{name:'最新文章订阅',exact:true}).isVisible());
  assert(await page.locator('#friend-circle-latest').isVisible());
  assert(await page.getByRole('heading',{name:'🎣 钓鱼'}).isVisible());
  await page.goto(origin+'/about/');
  assert(await page.getByRole('heading',{name:'GitHub 足迹'}).isVisible());
  assert.equal(await page.locator('#about-page .author-img img').getAttribute('src'),'/art/avatar.jpg');
  assert((await page.locator('#about-profile-name').innerText()).trim());
  const footerButton=page.getByRole('button',{name:'返回顶部',exact:true}).filter({has:page.locator('.grokbot-mark')});
  const footer=footerButton.locator('svg.grokbot-mark');
  await footer.scrollIntoViewIfNeeded();
  assert.equal(await footer.getAttribute('viewBox'),'-1 -1 2 2');
  const botDimensions=await footer.evaluate(el=>{
   const css=getComputedStyle(el), box=el.getBoundingClientRect(), button=el.parentElement.getBoundingClientRect();
   return {size:[box.width,box.height],button:[button.width,button.height],border:css.borderTopWidth,background:css.backgroundColor,start:window.scrollY};
  });
  assert.deepEqual(botDimensions.size,[50,50]);
  assert.deepEqual(botDimensions.size,botDimensions.button,name+' footer mark fills previous circle footprint');
  assert.equal(botDimensions.border,'0px');
  assert.equal(botDimensions.background,'rgba(0, 0, 0, 0)');
  assert(botDimensions.start>0);
  if(name==='desktop')await footerButton.click();else await footerButton.press('Enter');
  await page.waitForFunction(()=>scrollY===0);
  await page.waitForFunction(()=>document.querySelector('.grokbot-mark')?.dataset.grokMotion==='paused');
  await footer.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector('.grokbot-mark')?.dataset.grokMotion==='running');
  const eyeSelector='.grokbot-mark mask .grokbot-eye';
  const previousEye=await page.locator(eyeSelector).first().getAttribute('d');
  await page.waitForFunction(({selector,old})=>document.querySelector(selector)?.getAttribute('d')!==old,{selector:eyeSelector,old:previousEye},{timeout:5000});
  assert.equal(await footer.locator('circle[mask="url(#footer-grok-eye-holes)"]').count(),1);
  const accent=await page.evaluate(()=>{
    const root=document.documentElement;
    const before=root.getAttribute('data-theme');
    const get=mode=>{root.setAttribute('data-theme',mode);return getComputedStyle(root).getPropertyValue('--anzhiyu-main').trim()};
    const tones=[get('light'),get('dark')];
    if(before)root.setAttribute('data-theme',before);else root.removeAttribute('data-theme');
    return tones;
  });
  assert.deepEqual(accent,['#0a0a0c','#454548']);
  const trigger=page.getByRole('button',{name:'为我充电',exact:true});
  const overlay=page.locator('#console');
  const qr=overlay.locator('.console-card-group-reward .reward-all');
  const navConsole=page.locator('label[for="center-console"]');
  const overlayClosed=()=>page.waitForFunction(()=>document.querySelector('#console').inert);
  const readQr=async()=>{
   await qr.locator('img').first().waitFor();
   assert.equal(await qr.locator('img').count(),2);
   assert(await qr.getByText('支付宝',{exact:true}).isVisible());
   return qr.locator('img').first().boundingBox();
  };
  const openReward=async button=>{
   await button.click();
   await overlay.getByRole('button',{name:'关闭中控台'}).waitFor();
   assert(await overlay.evaluate(el=>el.classList.contains('reward-show')&&!el.classList.contains('show')));
   assert.equal(await overlay.getAttribute('aria-hidden'),'false');
   const first=await readQr();
   assert.equal(first.width,name==='desktop'?230:130);
   const box=await qr.boundingBox();
   assert(box.x>=0&&box.x+box.width<=viewport.width&&box.y>=0&&box.y+box.height<=viewport.height);
   assert(Math.abs(box.x+box.width/2-viewport.width/2)<3);
   assert(Math.abs(box.y+box.height/2-viewport.height/2)<3);
   return box;
  };
  const aboutBox=await openReward(trigger);
  for(const pic of await qr.locator('img').all()){
   await page.waitForFunction(src=>[...document.querySelectorAll("#console .reward-item img")].some(img=>img.getAttribute("src")===src && img.naturalWidth>=408),await pic.getAttribute('src'),{timeout:8000});
  }
  await page.keyboard.press('Escape');
  await overlayClosed();
  assert(await trigger.evaluate(e=>document.activeElement===e));
  await page.evaluate(()=>window.scrollTo(0,0));
  await navConsole.click();
  await overlay.getByRole('button',{name:'关闭中控台'}).waitFor();
  assert(await overlay.evaluate(el=>el.classList.contains('show')&&!el.classList.contains('reward-show')));
  const sponsor=overlay.getByRole('button',{name:'打赏',exact:true});
  const theme=overlay.locator('.darkmode_switchbutton');
  const sponsorPanelHidden=()=>qr.waitFor({state:'hidden'});
  await sponsorPanelHidden();
  assert.equal(await sponsor.getAttribute('aria-expanded'),'false');
  assert(await sponsor.evaluate(el=>el.parentElement.previousElementSibling.querySelector('.darkmode_switchbutton')),'sponsor is next to appearance');
  const initialDock=await sponsor.boundingBox();
  await sponsor.click();
  await readQr();
  assert.equal(await sponsor.getAttribute('aria-expanded'),'true');
  assert(await theme.isVisible());
  assert.deepEqual(await sponsor.boundingBox(),initialDock,'the button dock stays in place');
  assert.deepEqual(await qr.evaluate(el=>{
   const css=getComputedStyle(el);
   return [css.backgroundColor,css.borderTopWidth,css.boxShadow,getComputedStyle(el.querySelector('img')).backgroundColor];
  }),['rgba(0, 0, 0, 0)','0px','none','rgb(255, 255, 255)']);
  await theme.click();
  await readQr();
  await theme.click(); // Restore the original preference for the rest of the suite.
  await sponsor.click();
  await sponsorPanelHidden();
  assert.equal(await sponsor.getAttribute('aria-expanded'),'false');
  await sponsor.click();
  await readQr();
  await overlay.getByRole('button',{name:'关闭中控台'}).click();
  await overlayClosed();
  await navConsole.click();
  await sponsorPanelHidden();
  assert.equal(await sponsor.getAttribute('aria-expanded'),'false');
  await sponsor.click();
  await readQr();
  await page.evaluate(()=>pjax.loadUrl('/projects/jmora/'));
  await page.waitForURL(origin+'/projects/jmora/');
  await overlayClosed();
  await navConsole.click();
  await sponsorPanelHidden();
  assert.equal(await sponsor.getAttribute('aria-expanded'),'false');
  await overlay.getByRole('button',{name:'关闭中控台'}).click();
  await overlayClosed();
  if(!empty){
   await page.evaluate(()=>pjax.loadUrl('/posts/building-this-blog/'));
   await page.waitForURL(origin+'/posts/building-this-blog/');
   const tip=page.getByRole('button',{name:'打赏作者',exact:true});
   const articleBox=await openReward(tip);
   for(const dimension of ['x','y','width','height'])assert(Math.abs(aboutBox[dimension]-articleBox[dimension])<1,'About and article use the same native overlay');
   await page.mouse.click(3,3);
   await overlayClosed();
   assert(await tip.evaluate(e=>document.activeElement===e));
   await openReward(tip);
   await page.evaluate(()=>pjax.loadUrl('/'));
   await page.waitForURL(origin+'/');
   await overlayClosed();
  }

  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth);
  assert.equal(overflow,false,name+' About has no horizontal overflow');
  await page.goto(origin+'/categories/');
  const categoryCards=page.locator('.category-cover-card');
  assert((await categoryCards.count())>=3);
  const tech=categoryCards.filter({has:page.getByRole('heading',{name:'技术教程',exact:true})});
  const expectedCount=await tech.locator('.category-count').innerText();
  await tech.click();
  await page.locator('.category-hero h1').waitFor({state:'visible'});
  assert.equal(await page.locator('.category-hero h1').innerText(),'技术教程');
  assert.equal(await page.locator('.category-hero .category-count').innerText(),expectedCount);
  assert(await page.locator('.category-hero .category-art').evaluate(e=>e.naturalWidth>0||!e.complete));
  await page.getByRole('link',{name:'← 全部分类'}).click();
  await page.locator('.category-cover-grid').waitFor({state:'visible'});
  await categoryCards.filter({has:page.getByRole('heading',{name:'AI相关',exact:true})}).click();
  await page.locator('.category-hero h1').waitFor({state:'visible'});
  assert.equal(await page.locator('.category-hero h1').innerText(),'AI相关');
  if((await page.locator('.category-hero .category-count').innerText())==='0 篇文章')assert(await page.locator('.site-collection-empty').isVisible());
  await page.goto(origin+'/tags/');if(empty)assert((await page.locator('.site-collection-empty').innerText()).includes('暂无标签'));
  assert.equal(await page.locator('.category-cover-grid,.category-hero').count(),0);
  await page.goto(origin+'/comments/');
  const wrap=page.locator('#giscus-wrap');await wrap.scrollIntoViewIfNeeded();
  await page.frameLocator('iframe.giscus-frame').locator('#messages').waitFor();
  assert.equal(await wrap.locator('iframe.giscus-frame').count(),1);
  assert.equal(await wrap.locator('script[data-repo]').getAttribute('data-mapping'),'pathname');
  for(const tone of ['dark','light']){
   await page.evaluate(t=>window.globalFn.themeChange.giscus(t),tone);
   await page.frameLocator('iframe.giscus-frame').getByText(themes[tone],{exact:true}).waitFor();
  }
  await page.evaluate(()=>pjax.loadUrl('/projects/jmora/'));await page.waitForURL(origin+'/projects/jmora/');
  assert.equal(await page.locator('#giscus-wrap').count(),0);
  await page.evaluate(()=>pjax.loadUrl('/comments/'));await page.waitForURL(origin+'/comments/');
  await wrap.scrollIntoViewIfNeeded();await wrap.frameLocator('iframe.giscus-frame').locator('#messages').waitFor();
  assert.equal(await wrap.locator('iframe.giscus-frame').count(),1);
  await page.unroute(loader);await page.route(loader,r=>r.abort('failed'));await page.reload();
  assert(await page.locator('#post-comment .giscus-links a').first().isVisible());
  assert.deepEqual(errors,[],name+' navigation JS');
  await page.close();console.log(name,'OK: zero-post compatibility, carousel, three Friends pages, native reward and console, Grok palette, search and comment lifecycle');
 }
 if(mode==='worker'){
  const page=await browser.newPage();
  await page.addInitScript(()=>{
   const observe=IntersectionObserver.prototype.observe;
   IntersectionObserver.prototype.observe=function(target){if(target.id!=='giscus-wrap')return observe.call(this,target);};
  });
  const comment=origin+'/comments/';
  await page.goto(comment);
  assert.equal(await page.locator('#giscus-wrap script[data-repo]').count(),0);
  let releaseLoader,loaderRequested;
  const waitForExecution=new Promise(r=>{releaseLoader=r});
  const waitForRequest=new Promise(r=>{loaderRequested=r});
  await page.route(worker+'/client.js',async r=>{
   loaderRequested();await waitForExecution;
   await r.fulfill({contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:'document.currentScript.dataset.observedCallback=String(new URLSearchParams(location.hash.slice(1)).has("giscus_code"));history.replaceState(history.state,"",location.pathname);'});
  });
  await page.route(worker+'/__contract_return',r=>r.fulfill({status:302,headers:{location:comment+'#giscus_code=fixture-only'}}));
  await page.goto(worker+'/__contract_return',{waitUntil:'domcontentloaded'});
  try{
   await Promise.race([waitForRequest,page.waitForFunction(()=>document.querySelector('#giscus-wrap script[data-repo]'))]);
   await page.evaluate(()=>anzhiyu.updateAnchor('#would-clobber-the-callback'));
   assert.equal(new URL(page.url()).hash,'#giscus_code=fixture-only');
  }finally{releaseLoader()}
  await page.locator('#giscus-wrap script[data-observed-callback="true"]').waitFor({state:'attached'});
  await page.close();
 }
 const tutorial=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true});
 await stubProvider(tutorial,providerOrigin);
 const labPage=origin+'/lab/grokbot/';
 await tutorial.goto(origin+'/posts/grok-bot-icon-tutorial/');
 const hero=tutorial.locator('#post-top-bg');
 assert.equal(await hero.getAttribute('src'),'/art/grok-tutorial/header.svg','mobile uses the independent, text-free header');
 await tutorial.waitForFunction(()=>document.querySelector('#post-top-bg')?.naturalWidth>0);
 const heading=tutorial.locator('#post-info .post-title');
 await heading.waitFor({state:'visible'});
 const headlineRect=await heading.boundingBox();
 const heroRect=await tutorial.locator('#page-header').boundingBox();
 assert(headlineRect && heroRect && headlineRect.x>=0 && headlineRect.x+headlineRect.width<=390 && headlineRect.y+headlineRect.height<=heroRect.y+heroRect.height,'full article title stays inside the mobile header');
 const embed=tutorial.locator('#article-container iframe[src="/lab/grokbot/"]');
 assert.equal(await embed.getAttribute('title'),'Grok Bot 图标交互实验室：姿态、眼孔、轮廓与关键帧');
 assert.equal(await embed.getAttribute('sandbox'),'allow-scripts allow-downloads');
 await embed.scrollIntoViewIfNeeded();
 const inner=tutorial.frameLocator('iframe[src="/lab/grokbot/"]');
 await inner.getByRole('heading',{name:'同一个姿态，两种画法'}).waitFor();
 const yaw=inner.locator('#yaw');
 const prev=Number(await yaw.inputValue());
 await yaw.press('ArrowRight');
 assert.equal(Number(await yaw.inputValue()),prev+1);
 await inner.getByRole('button',{name:'后一帧'}).click();
 assert.equal(await inner.locator('#timeline').inputValue(),'1');
 const [exported]=await Promise.all([tutorial.waitForEvent('download'),inner.getByRole('button',{name:'下载当前 SVG'}).press('Enter')]);
 assert.match(exported.suggestedFilename(),/\.svg$/);
 // The preceding browser download can move pointer focus on runner Chrome.
 // Use the tab's native keyboard activation and check the panel actually switched.
 const shapeTab=inner.getByRole('tab',{name:'凹口为什么会消失'});
 await shapeTab.press('Enter');
 await inner.getByRole('heading',{name:'同一组采样点，两种轮廓'}).waitFor({state:'visible'});
 assert.equal(await shapeTab.getAttribute('aria-selected'),'true');
 assert.equal(await inner.locator('#kind').inputValue(),'flower');
 assert(parseFloat(await inner.locator('#area-loss').textContent())>0);
 await inner.locator('#kind').selectOption('ellipse');
 assert.equal((await inner.locator('#area-loss').innerText()).trim(),'0.0%');
 assert(await tutorial.locator('#article-container').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'no article overflow at phone width');
 await tutorial.goto(labPage+'#shapes');
 assert(await tutorial.getByRole('heading',{name:'同一组采样点，两种轮廓'}).isVisible());
 await tutorial.close();
 console.log('Grok Bot tutorial and sandboxed demo: phone layout, keyframes, SVG export and shape controls');
 const launcherApi='https://dearlicy-edgetunnel.pages.dev';
 const launcherToken='cf_test_token_1234567890abcdef';
 const launcherUuid='123e4567-e89b-12d3-a456-426614174000';
 const launcherAccountA='a'.repeat(32);
 const launcherAccountB='b'.repeat(32);
 const launcherHost='dearlicy-edge-kit.pages.dev';
 const launcherProjects={
  [launcherAccountA]:[
   {name:'edge-managed',subdomain:'edge-managed.pages.dev',is_managed:true,managed_kind:'edgetunnel'},
   {name:'legacy-node',subdomain:'legacy-node.pages.dev',is_managed:true,managed_kind:'legacy'},
   {name:'ordinary-site',subdomain:'ordinary-site.pages.dev',is_managed:false,managed_kind:null},
  ],
  [launcherAccountB]:[
   {name:'backup-edge',subdomain:'backup-edge.pages.dev',is_managed:true,managed_kind:'edgetunnel'},
   {name:'unused-site',subdomain:'unused-site.pages.dev',is_managed:false,managed_kind:null},
  ],
 };
 const launcherSubscription=(host=launcherHost,uuid=launcherUuid)=>{
  const universal=`https://${host}/sub?token=${uuid}`;
  const nodes=[
   {id:1,label:'CF节点-默认直连',server:host,port:443,region:'默认入口',uri:`vless://${uuid}@${host}:443#default`},
   {id:2,label:'CF节点-香港01',server:'alpha.test',port:443,region:'香港',uri:`vless://${uuid}@alpha.test:443#hk`},
   {id:3,label:'CF节点-日本01',server:'beta.test',port:8443,region:'日本',uri:`vless://${uuid}@beta.test:8443#jp`},
   {id:4,label:'CF节点-美国01',server:'gamma.test',port:443,region:'美国',uri:`vless://${uuid}@gamma.test:443#us`},
   {id:5,label:'CF节点-超时测试',server:'dead.test',port:443,region:'测试',uri:`vless://${uuid}@dead.test:443#dead`},
  ];
  return {
   host,uuid,ws_path:'/',admin_url:`https://${host}/admin`,universal_url:universal,
   clash_url:`${universal}&target=clash`,singbox_url:`${universal}&target=singbox`,base64_url:`${universal}&target=base64`,
   deep_links:{clash:`clash://install-config?url=${encodeURIComponent(universal+'&target=clash')}`,shadowrocket:'shadowrocket://add/sub://ZmFrZQ==?remark=CF',v2rayng:`v2rayng://install-sub?url=${encodeURIComponent(universal+'&target=base64')}`},
   clash_yaml:`proxies:\n  - name: "CF节点-默认直连"\n    type: vless\n    server: ${host}\n`,
   singbox_json:JSON.stringify({outbounds:nodes.map(n=>({type:'vless',tag:n.label,server:n.server}))},null,2),
   base64_content:Buffer.from(nodes.map(n=>n.uri).join('\n')).toString('base64'),
   nodes,
  };
 };
 const launcherDeployment=(projectName='dearlicy-edge-kit',{accountId=launcherAccountA,uuid=launcherUuid}={})=>{
  const host=`${projectName}.pages.dev`;
  return {
   ok:true,account_id:accountId,project_name:projectName,kv_namespace_id:'k'.repeat(32),
   deployment_id:'dep-fixture',pages_host:host,active_host:host,custom_domain_result:null,
   uuid,admin_password:'FixturePass123',ws_path:'/',proxy_ip:'',outbound_proxy:'',
   subscription:launcherSubscription(host,uuid),
  };
 };
 const launcherCalls=[];
 async function stubLauncherApi(page){
  const cors={'access-control-allow-origin':origin,'access-control-allow-methods':'GET, POST, OPTIONS','access-control-allow-headers':'Content-Type'};
  const json=(route,payload,status=200)=>route.fulfill({status,contentType:'application/json',headers:cors,body:JSON.stringify(payload)});
  await page.route(launcherApi+'/api/**',async route=>{
   const req=route.request(),url=new URL(req.url()),path=url.pathname;
   if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:cors});
   if(req.method()==='GET'&&path==='/api/health')return json(route,{ok:true,mode:'worker',version:'1.1.0',default_endpoints:30});
   let body={};try{body=req.postDataJSON()||{}}catch{}
   launcherCalls.push({path,body});
   if(path==='/api/verify-token'){
    assert.equal(body.token,launcherToken);
    return json(route,{ok:true,token_status:'active',accounts:[{id:launcherAccountA,name:'Fixture Main'},{id:launcherAccountB,name:'Fixture Backup'}],default_account_id:launcherAccountA,has_dns_permission:true,zones:[{id:'z'.repeat(32),name:'example.com'}],existing_projects:launcherProjects[launcherAccountA]});
   }
   if(path==='/api/list-projects')return json(route,{ok:true,projects:launcherProjects[body.account_id]||[]});
   if(path==='/api/inspect-project'){
    const name=body.project_name;
    const known=[...launcherProjects[launcherAccountA],...launcherProjects[launcherAccountB]].find(project=>project.name===name);
    if(known){
     return json(route,{
      ok:true,exists:true,project_name:name,is_managed:known.is_managed,managed_kind:known.managed_kind,
      reason:known.is_managed?'managed':'not_managed',project:known,
      message:known.is_managed
       ?'这是本工具创建的 EdgeTunnel 节点项目，可直接恢复订阅或继续更新部署。'
       :'该项目已存在，但不是本工具创建的节点项目，本工具不会修改它。请换一个项目名。',
     });
    }
    return json(route,{ok:true,exists:false,project_name:name,is_managed:false,managed_kind:null,reason:'not_found',message:`未找到名为「${name}」的 Pages 项目，可以使用这个名称部署新节点。`});
   }
   if(path==='/api/deploy'){
    assert.notEqual(body.project_name,'ordinary-site','unrelated Pages projects must never reach deploy');
    return json(route,launcherDeployment(body.project_name,{accountId:body.account_id,uuid:body.uuid||launcherUuid}));
   }
   if(path==='/api/recover-pages')return json(route,launcherDeployment(body.project_name,{accountId:body.account_id}));
   if(path==='/api/quick-sub')return json(route,{ok:true,subscription:launcherSubscription(body.host,body.uuid)});
   if(path==='/api/update-kv-config')return json(route,{ok:true,proxy_ip:body.proxy_ip||'',outbound_proxy:body.outbound_proxy||'',endpoints_count:Array.isArray(body.endpoints)?body.endpoints.length:16,subscription:launcherSubscription(`${body.project_name||'dearlicy-edge-kit'}.pages.dev`,launcherUuid)});
   if(path==='/api/check-domain')return json(route,{ok:true,host:body.host,ready:true,http_code:200,latency_ms:42});
   if(path==='/api/bind-domain'){
    const hostname=body.domain||'node.example.com';
    return json(route,{ok:true,hostname,status:'pending',pages_target:`${body.project_name}.pages.dev`,subscription:launcherSubscription(hostname,body.uuid||launcherUuid)});
   }
   if(path==='/api/auto-hunt-proxyips')return json(route,{ok:true,mode:'auto_cached',region:body.region||'ALL',region_label:'全球全池',updated_at_cst:'2026-12-21 00:10 CST',harvested_total:5,cf_verified_count:3,residential_count:2,total:4,results:[
    {raw:'1.1.1.1:443',host:'1.1.1.1',port:443,country_code:'HK',city:'Hong Kong',isp:'Residential ISP',reachable:true,cf_proxy_ok:true,grade:'RESIDENTIAL_STRONG',grade_label:'真反代·高置信家宽',latency_ms:18,cf_colo:'HKG',reverse_dns:'home.example'},
    {raw:'2.2.2.2:443',host:'2.2.2.2',port:443,country_code:'US',isp:'Cable ISP',reachable:true,cf_proxy_ok:true,grade:'RESIDENTIAL_CANDIDATE',grade_label:'真反代·家宽候选',latency_ms:120},
    {raw:'3.3.3.3:443',host:'3.3.3.3',port:443,country_code:'DE',isp:'Datacenter',reachable:true,cf_proxy_ok:true,grade:'DATACENTER',grade_label:'真反代·机房 IP',latency_ms:40},
    {raw:'4.4.4.4:443',host:'4.4.4.4',port:443,country_code:'JP',reachable:false,cf_proxy_ok:false,grade:'UNREACHABLE',grade_label:'不可达',conn_error:'timeout'},
   ]});
   return json(route,{ok:false,error:'unexpected fixture path '+path},404);
  });
  await page.route(/^https:\/\/[^/]+\.test(?::\d+)?\//,route=>{
   const host=new URL(route.request().url()).hostname;
   if(host==='dead.test')return route.abort('failed');
   return route.fulfill({status:204,headers:{'access-control-allow-origin':'*'}});
  });
  await page.route(`https://${launcherHost}/**`,route=>{
   if(new URL(route.request().url()).pathname.startsWith('/api/'))return route.fallback();
   return route.fulfill({status:204,headers:{'access-control-allow-origin':'*'}});
  });
 }
 const launcherPage=await browser.newPage({viewport:{width:1280,height:900},acceptDownloads:true});
 const launcherErrors=[],launcherRequests=[];
 launcherPage.on('pageerror',e=>launcherErrors.push(e.message));
 launcherPage.on('request',req=>launcherRequests.push({url:req.url(),method:req.method(),postData:req.postData()}));
 await stubLauncherApi(launcherPage);
 await launcherPage.goto(origin+'/lab/edgetunnel/');
 await launcherPage.waitForFunction(()=>document.querySelector('#apiStatus')?.dataset.state==='ok');
 assert.equal(await launcherPage.locator('title').innerText(),'EdgeTunnel 节点部署 | DearLicy');
 assert.equal(await launcherPage.locator('#nav').count(),1,'launcher keeps the blog navigation');
 assert.equal(await launcherPage.locator('#footer').count(),1,'launcher keeps the blog footer');
 assert.equal(await launcherPage.locator('#article-container #edgetunnel').count(),1,'launcher is embedded inside the article shell');
 const launcherTitle=launcherPage.locator('#page > .page-title');
 assert.equal(await launcherTitle.count(),1,'launcher keeps the native page title');
 assert.equal(await launcherTitle.innerText(),'EdgeTunnel 节点部署');
 assert.equal(await launcherTitle.isVisible(),true);
 assert.equal(await launcherPage.locator('#giscus-wrap,#aside-content,.topbar,.page-foot,#themeToggle').count(),0,'launcher has no standalone shell, aside or comments');
 assert.equal(await launcherPage.locator('#step1View').isVisible(),true);
 assert.equal(await launcherPage.locator('#step2View').isVisible(),false);
 assert.equal(await launcherPage.locator('#step3View').isVisible(),false);
 assert.equal(await launcherPage.locator('#guide').isVisible(),true);
 assert.equal(await launcherPage.locator('#guide .et-guide-card').count(),4);
 assert.equal(await launcherPage.locator('#guide .et-faq').count(),6);
 assert.equal(await launcherPage.locator('#apiStatusText').innerText(),'部署 API 在线');
 assert((await launcherPage.locator('#apiStatus').getAttribute('title')||'').includes('v1.1.0'));
 const launcherPalette=await launcherPage.evaluate(()=>{
  const root=document.documentElement,previous=root.dataset.theme,card=document.querySelector('#edgetunnel .et-card'),pageShell=document.querySelector('#page'),webBg=document.querySelector('#web_bg');
  const probe=document.createElement('div');probe.style.cssText='position:absolute;visibility:hidden;pointer-events:none;background:var(--anzhiyu-card-bg);border:1px solid var(--anzhiyu-card-border)';document.body.appendChild(probe);
  const priorTransition=card.style.transition;card.style.transition='none';
  const sample=theme=>{root.dataset.theme=theme;const page=getComputedStyle(pageShell),box=getComputedStyle(card),expected=getComputedStyle(probe);return {bg:getComputedStyle(webBg).backgroundColor,pageBg:page.backgroundColor,pageBorder:page.borderTopWidth,pageShadow:page.boxShadow,pageRadius:page.borderRadius,pagePadding:page.paddingTop,card:box.backgroundColor,themeCard:expected.backgroundColor,border:box.borderTopColor,themeBorder:expected.borderTopColor,cardRadius:box.borderRadius};};
  const light=sample('light'),dark=sample('dark');root.dataset.theme=previous||'light';card.style.transition=priorTransition;probe.remove();return {light,dark};
 });
 for(const mode of ['light','dark']){
  assert.equal(launcherPalette[mode].card,launcherPalette[mode].themeCard,'launcher card uses the blog card background in '+mode+' mode');
  assert.equal(launcherPalette[mode].border,launcherPalette[mode].themeBorder,'launcher card uses the blog card border in '+mode+' mode');
  assert.equal(launcherPalette[mode].cardRadius,'20px','launcher follows the 20px blog card radius');
  assert.equal(launcherPalette[mode].pageBg,'rgba(0, 0, 0, 0)','launcher page has no background frame in '+mode+' mode');
  assert.equal(launcherPalette[mode].pageBorder,'0px');
  assert.equal(launcherPalette[mode].pageShadow,'none');
  assert.equal(launcherPalette[mode].pageRadius,'0px');
  assert.equal(launcherPalette[mode].pagePadding,'0px');
 }
 assert.notEqual(launcherPalette.light.card,launcherPalette.dark.card,'launcher card follows light and dark themes');
 const themeBefore=await launcherPage.locator('html').getAttribute('data-theme');
 await launcherPage.evaluate(()=>document.querySelector('#rightside #darkmode')?.click());
 await launcherPage.waitForFunction(previous=>document.documentElement.getAttribute('data-theme')!==previous,themeBefore);
 const themeAfter=await launcherPage.locator('html').getAttribute('data-theme');
 assert.notEqual(themeAfter,themeBefore);
 assert.equal(await launcherPage.evaluate(()=>localStorage.getItem('edgetunnel-theme')),null,'launcher does not keep a separate theme preference');
 assert.equal(await launcherPage.locator('#edgetunnel .et-card').first().evaluate(el=>getComputedStyle(el).backgroundColor),launcherPalette[themeAfter==='dark'?'dark':'light'].card,'launcher card follows the blog theme toggle');
 await launcherPage.evaluate(()=>document.querySelector('#rightside #darkmode')?.click());
 await launcherPage.waitForFunction(previous=>document.documentElement.getAttribute('data-theme')===previous,themeBefore);
 const launcherMotion=await launcherPage.evaluate(()=>({
  hero:getComputedStyle(document.querySelector('.et-hero-copy')).animationName,
  flow:getComputedStyle(document.querySelector('.et-flow-connector i')).animationName,
  bloom:getComputedStyle(document.querySelector('.et-bloom')).animationName,
  gradient:getComputedStyle(document.querySelector('.et-grad-text')).animationName,
  panel:getComputedStyle(document.querySelector('.et-step-panel')).animationName,
  pulse:getComputedStyle(document.querySelector('.et-eyebrow-dot')).animationName,
  button:getComputedStyle(document.querySelector('.btn')).transitionDuration,
 }));
 assert.equal(launcherMotion.hero,'edgetunnel-rise-in');
 assert.equal(launcherMotion.flow,'edgetunnel-flow-travel');
 assert.equal(launcherMotion.bloom,'edgetunnel-bloom-drift');
 assert.equal(launcherMotion.gradient,'edgetunnel-gradient-shift');
 assert.equal(launcherMotion.panel,'edgetunnel-panel-in');
 assert.equal(launcherMotion.pulse,'edgetunnel-pulse-dot');
 assert.notEqual(launcherMotion.button,'0s','normal motion keeps button transitions');
 const basicHref=await launcherPage.locator('#cfTokenLink').getAttribute('href');
 const basicPermissions=JSON.parse(new URL(basicHref).searchParams.get('permissionGroupKeys'));
 assert.deepEqual(basicPermissions.map(item=>item.key),['account_settings','page','workers_kv_storage']);
 await launcherPage.locator('#chkIncludeDns').check();
 const fullHref=await launcherPage.locator('#cfTokenLink').getAttribute('href');
 const fullPermissions=JSON.parse(new URL(fullHref).searchParams.get('permissionGroupKeys'));
 assert.deepEqual(fullPermissions.map(item=>item.key),['account_settings','page','workers_kv_storage','zone','dns']);
 await launcherPage.locator('#chkIncludeDns').uncheck();
 await launcherPage.locator('#cfTokenInput').fill(launcherToken);
 await launcherPage.locator('#btnToggleEye').click();
 assert.equal(await launcherPage.locator('#cfTokenInput').getAttribute('type'),'text');
 assert.equal(await launcherPage.locator('#btnToggleEye').getAttribute('aria-pressed'),'true');
 await launcherPage.locator('#btnToggleEye').click();
 assert.equal(await launcherPage.locator('#cfTokenInput').getAttribute('type'),'password');
 await launcherPage.locator('#btnVerify').click();
 await launcherPage.locator('#step2View').waitFor({state:'visible'});
 assert.equal(await launcherPage.locator('#accountSelect option').count(),2);
 assert((await launcherPage.locator('#step2Ok').innerText()).includes('Fixture Main'));
 assert.equal(await launcherPage.locator('#recoverChips .chip').count(),2,'only managed EdgeTunnel projects become recovery chips');
 const mainChips=await launcherPage.locator('#recoverChips .chip').allInnerTexts();
 assert(mainChips.some(text=>text.includes('edge-managed')&&text.includes('EdgeTunnel · 可恢复')));
 assert(mainChips.some(text=>text.includes('legacy-node')&&text.includes('旧版节点 · 可恢复')));
 assert((await launcherPage.locator('#otherProjectsHint').innerText()).includes('ordinary-site'));
 assert.equal(await launcherPage.locator('#projectNameInput').inputValue(),'dearlicy-edge-kit','default project name');
 assert.equal(await launcherPage.locator('#customDomainInput').isDisabled(),false);
 assert((await launcherPage.locator('#dnsHint').innerText()).includes('example.com'));
 await launcherPage.locator('#accountSelect').selectOption(launcherAccountB);
 await launcherPage.waitForFunction(account=>document.querySelector('#accountSelect')?.value===account&&!document.querySelector('#accountSelect')?.disabled&&[...document.querySelectorAll('#recoverChips .chip')].some(el=>el.textContent.includes('backup-edge')),launcherAccountB);
 assert.equal(await launcherPage.locator('#recoverChips .chip').count(),1,'switching accounts updates managed project chips');
 assert((await launcherPage.locator('#recoverChips .chip').innerText()).includes('backup-edge'));
 await launcherPage.locator('#accountSelect').selectOption(launcherAccountA);
 await launcherPage.waitForFunction(account=>document.querySelector('#accountSelect')?.value===account&&!document.querySelector('#accountSelect')?.disabled&&document.querySelectorAll('#recoverChips .chip').length===2,launcherAccountA);
 await launcherPage.locator('#projectNameInput').fill('edge-managed');
 await launcherPage.locator('#btnInspectProject').click();
 await launcherPage.locator('#btnRecoverDetected').waitFor({state:'visible'});
 assert((await launcherPage.locator('#projectInspectStatus').innerText()).includes('EdgeTunnel 节点项目'));
 await launcherPage.locator('#btnRecoverDetected').click();
 await launcherPage.locator('#step3View').waitFor({state:'visible'});
 assert((await launcherPage.locator('#resHost').innerText()).includes('edge-managed.pages.dev'));
 assert.equal(launcherCalls.filter(call=>call.path==='/api/recover-pages'&&call.body.project_name==='edge-managed').length,1);
 assert.equal(launcherCalls.filter(call=>call.path==='/api/deploy').length,0,'recovery does not redeploy the project');
 await launcherPage.locator('#btnReset').click();
 await launcherPage.locator('#step1View').waitFor({state:'visible'});
 assert.equal(await launcherPage.locator('#cfTokenInput').inputValue(),'');
 assert.equal(await launcherPage.locator('#rail2').isDisabled(),true);
 assert.equal(await launcherPage.locator('#projectNameInput').inputValue(),'dearlicy-edge-kit','reset restores the default project name');
 await launcherPage.locator('#cfTokenInput').fill(launcherToken);
 await launcherPage.locator('#btnVerify').click();
 await launcherPage.locator('#step2View').waitFor({state:'visible'});
 await launcherPage.locator('#projectNameInput').fill('ordinary-site');
 await launcherPage.locator('#btnInspectProject').click();
 await launcherPage.waitForFunction(()=>document.querySelector('#projectInspectStatus')?.textContent.includes('不是本工具创建的节点项目'));
 assert.equal(await launcherPage.locator('#btnRecoverDetected').isVisible(),false,'unrelated projects cannot be recovered');
 await launcherPage.locator('#btnDeploy').click();
 await launcherPage.waitForFunction(()=>document.querySelector('#step2Err')?.textContent.includes('已被其他 Pages 项目占用'));
 assert.equal(await launcherPage.locator('#step2View').isVisible(),true);
 assert.equal(launcherCalls.filter(call=>call.path==='/api/deploy'&&call.body.project_name==='ordinary-site').length,0,'same-name unrelated Pages project is never overwritten');
 await launcherPage.locator('#projectNameInput').fill('my-custom-node');
 await launcherPage.locator('#btnDeploy').click();
 await launcherPage.locator('#step3View').waitFor({state:'visible'});
 assert((await launcherPage.locator('#resHost').innerText()).includes('my-custom-node.pages.dev'));
 assert.equal(launcherCalls.filter(call=>call.path==='/api/deploy'&&call.body.project_name==='my-custom-node').length,1,'custom project name deploys');
 await launcherPage.locator('#btnReset').click();
 await launcherPage.locator('#step1View').waitFor({state:'visible'});
 assert.equal(await launcherPage.locator('#projectNameInput').inputValue(),'dearlicy-edge-kit');
 await launcherPage.locator('#cfTokenInput').fill(launcherToken);
 await launcherPage.locator('#btnVerify').click();
 await launcherPage.locator('#step2View').waitFor({state:'visible'});
 await launcherPage.locator('#btnDeploy').click();
 await launcherPage.locator('#step3View').waitFor({state:'visible'});
 assert((await launcherPage.locator('#resHost').innerText()).includes(launcherHost));
 assert((await launcherPage.locator('#resSubUrl').innerText()).includes('/sub?token='));
 assert.equal(launcherCalls.filter(call=>call.path==='/api/deploy'&&call.body.project_name==='dearlicy-edge-kit').length,1,'default project name deploys');
 assert.equal(await launcherPage.locator('#inlineQrPad svg').count(),1,'inline subscription QR is rendered locally');
 assert.equal(await launcherPage.locator('#tokenReminder').isVisible(),true,'token deletion reminder is visible after deploy');
 assert.equal(await launcherPage.locator('#btnDeleteToken').getAttribute('href'),'https://dash.cloudflare.com/profile/api-tokens');
 assert.equal(await launcherPage.locator('#btnDeleteToken').getAttribute('target'),'_blank');
 assert.equal(await launcherPage.locator('#btnForgetToken').isVisible(),true);
 assert.equal(await launcherPage.locator('#btnDeepClash').getAttribute('href').then(h=>h.startsWith('clash://')),true);
 await launcherPage.locator('#nodesDrawer summary').click();
 await launcherPage.locator('#btnTestNodes').click();
 await launcherPage.waitForFunction(()=>document.querySelector('#testMsg')?.textContent.includes('测速完成'));
 assert((await launcherPage.locator('#nodeList .ms-pill').count())>=4,'local node probes show latency pills');
 assert((await launcherPage.locator('#nodeList .ms-pill.ms-bad').count())>=1,'failed local probes are marked');
 assert.equal(await launcherPage.locator('#btnSaveFastestKv').isVisible(),true);
 await launcherPage.locator('#btnSaveFastestKv').click();
 await launcherPage.waitForFunction(()=>document.querySelector('#testMsg')?.textContent.includes('热写入 Workers KV'));
 await launcherPage.locator('#btnToggleCustomEps').click();
 await launcherPage.locator('#customEpsInput').fill('alpha.test:443#自选入口');
 await launcherPage.locator('#btnApplyCustomEps').click();
 await launcherPage.waitForFunction(()=>document.querySelector('#testMsg')?.textContent.includes('自定义优选入口热写入 KV'));
 await launcherPage.locator('#outboundDrawer summary').click();
 await launcherPage.locator('#kvProxyIpInput').fill('1.1.1.1:443');
 await launcherPage.locator('#btnSaveOutboundKv').click();
 await launcherPage.waitForFunction(()=>document.querySelector('#outboundMsg')?.textContent.includes('落地出口已热写入'));
 await launcherPage.locator('#bindDomainDrawer summary').click();
 await launcherPage.locator('#bindDomainInput').fill('node.example.com');
 await launcherPage.locator('#btnBindDomain').click();
 await launcherPage.waitForFunction(()=>document.querySelector('#bindMsg')?.textContent.includes('已绑定 node.example.com'));
 assert((await launcherPage.locator('#resHost').innerText()).includes('node.example.com'));
 await launcherPage.locator('#btnCheckReady').click();
 await launcherPage.waitForFunction(()=>document.querySelector('#readyMsg')?.textContent.includes('节点已连通'));
 await launcherPage.locator('#chkTokenDeleted').check();
 assert(await launcherPage.locator('#tokenReminder').evaluate(el=>el.classList.contains('is-confirmed')));
 await launcherPage.locator('#btnForgetToken').click();
 assert.equal(await launcherPage.locator('#cfTokenInput').inputValue(),'');
 assert.equal(await launcherPage.locator('#tokenReminder').evaluate(el=>el.classList.contains('is-forgotten')),true);
 assert.equal(await launcherPage.locator('#bindDomainDrawer').isVisible(),false,'forgetting the token disables token-only KV controls');
 assert.equal(await launcherPage.locator('#outboundDrawer').isVisible(),false);
 assert((await launcherPage.locator('#resSubUrl').innerText()).includes('/sub?token='),'subscription remains available after forgetting the token');
 const storedAfterForget=await launcherPage.evaluate(()=>({local:JSON.stringify(localStorage),session:JSON.stringify(sessionStorage),url:location.href}));
 assert(!storedAfterForget.local.includes(launcherToken)&&!storedAfterForget.session.includes(launcherToken)&&!storedAfterForget.url.includes(launcherToken),'token is never persisted');
 const tokenRequests=launcherRequests.filter(req=>req.postData&&req.postData.includes(launcherToken));
 assert(tokenRequests.length>=5,'verification, inspect, deploy, recovery and KV calls carry the in-memory token');
 assert(tokenRequests.every(req=>req.url.startsWith(launcherApi+'/api/')),'token is only sent to the stateless launcher API');
 assert(launcherRequests.every(req=>!req.url.includes(launcherToken)),'token never appears in request URLs or logs');
 assert.equal(launcherCalls.some(call=>call.path==='/api/health'&&call.body.token),false);
 await launcherPage.locator('#btnReset').click();
 await launcherPage.locator('#step1View').waitFor({state:'visible'});
 assert.equal(await launcherPage.locator('#cfTokenInput').inputValue(),'');
 assert.equal(await launcherPage.locator('#rail2').isDisabled(),true);
 assert.equal(await launcherPage.locator('#step3View').isVisible(),false);
 await launcherPage.locator('#btnOpenQuickSub').click();
 await launcherPage.locator('#quickModal').waitFor({state:'visible'});
 await launcherPage.locator('#qsHost').fill('existing.pages.dev');
 await launcherPage.locator('#qsUuid').fill(launcherUuid);
 await launcherPage.locator('#btnQuickSubmit').click();
 await launcherPage.locator('#step3View').waitFor({state:'visible'});
 assert.equal(await launcherPage.locator('#quickSubNote').isVisible(),true);
 assert.equal(await launcherPage.locator('#tokenReminder').isVisible(),false);
 assert((await launcherPage.locator('#resSubUrl').innerText()).includes('existing.pages.dev'));
 await launcherPage.locator('#nodeList .node-row').first().getByRole('button',{name:'扫码'}).click();
 await launcherPage.locator('#qrModal').waitFor({state:'visible'});
 assert.equal(await launcherPage.locator('#qrPad svg').count(),1);
 await launcherPage.keyboard.press('Escape');
 await launcherPage.locator('#qrModal').waitFor({state:'hidden'});
 await launcherPage.locator('#btnOpenScreener').click();
 await launcherPage.locator('#screenerModal').waitFor({state:'visible'});
 await launcherPage.locator('#screenerResults .screen-row').first().waitFor({state:'visible'});
 assert.equal(await launcherPage.locator('#screenerResults .screen-row').count(),3,'default filter hides unreachable rows');
 await launcherPage.locator('#chkOnlyRes').check();
 assert.equal(await launcherPage.locator('#screenerResults .screen-row').count(),2,'residential filter keeps strong and candidate rows');
 await launcherPage.locator('#chkOnlyRes').uncheck();
 await launcherPage.locator('#screenerResults .screen-row').first().getByRole('button',{name:'填入部署'}).click();
 await launcherPage.locator('#screenerModal').waitFor({state:'hidden'});
 assert.equal(await launcherPage.locator('#proxyIpInput').inputValue(),'1.1.1.1:443');
 assert.deepEqual(launcherErrors,[],'launcher has no page errors');
 await launcherPage.close();
 const legacyLauncher=await browser.newPage({viewport:{width:1280,height:900}});
 await stubLauncherApi(legacyLauncher);
 await legacyLauncher.route(launcherApi+'/api/inspect-project',route=>route.fulfill({status:404,contentType:'application/json',headers:{'access-control-allow-origin':origin},body:JSON.stringify({ok:false,error:'未知接口路径'})}));
 await legacyLauncher.goto(origin+'/lab/edgetunnel/');
 await legacyLauncher.waitForFunction(()=>document.querySelector('#apiStatus')?.dataset.state==='ok');
 await legacyLauncher.locator('#cfTokenInput').fill(launcherToken);
 await legacyLauncher.locator('#btnVerify').click();
 await legacyLauncher.locator('#step2View').waitFor({state:'visible'});
 await legacyLauncher.locator('#projectNameInput').fill('ordinary-site');
 await legacyLauncher.locator('#btnInspectProject').click();
 await legacyLauncher.waitForFunction(()=>document.querySelector('#projectInspectStatus')?.textContent.includes('不是本工具创建的节点项目'));
 assert.equal(await legacyLauncher.locator('#btnRecoverDetected').isVisible(),false,'legacy API fallback refuses unrelated projects');
 await legacyLauncher.locator('#projectNameInput').fill('edge-managed');
 await legacyLauncher.locator('#btnInspectProject').click();
 await legacyLauncher.waitForFunction(()=>document.querySelector('#projectInspectStatus')?.textContent.includes('EdgeTunnel 节点项目'));
 assert.equal(await legacyLauncher.locator('#btnRecoverDetected').isVisible(),true,'legacy API fallback finds managed projects');
 await legacyLauncher.locator('#projectNameInput').fill('dearlicy-edge-kit');
 await legacyLauncher.locator('#btnInspectProject').click();
 await legacyLauncher.waitForFunction(()=>document.querySelector('#projectInspectStatus')?.textContent.includes('未找到名为'));
 assert(launcherCalls.filter(call=>call.path==='/api/list-projects').length>=3,'legacy API fallback inspects through list-projects');
 await legacyLauncher.close();
 const launcherPjax=await browser.newPage({viewport:{width:1280,height:900}});
 const pjaxErrors=[];
 launcherPjax.on('pageerror',e=>pjaxErrors.push(e.message));
 await stubLauncherApi(launcherPjax);
 await launcherPjax.goto(origin+'/');
 await launcherPjax.waitForFunction(()=>document.querySelector('#home-project-deck')?.swiper?.initialized);
 await launcherPjax.evaluate(()=>{window.__dearNoReload='kept';});
 await launcherPjax.evaluate(()=>document.querySelector('#nav a[href="/lab/edgetunnel/"]').click());
 await launcherPjax.waitForURL('**/lab/edgetunnel/');
 await launcherPjax.waitForFunction(()=>document.querySelector('#apiStatus')?.dataset.state==='ok');
 assert.equal(await launcherPjax.evaluate(()=>window.__dearNoReload),'kept','launcher opens through PJAX without a full reload');
 assert.equal(await launcherPjax.locator('title').innerText(),'EdgeTunnel 节点部署 | DearLicy');
 assert.equal(await launcherPjax.locator('#nav').count(),1);
 assert.equal(await launcherPjax.locator('#footer').count(),1);
 assert.equal(await launcherPjax.locator('#giscus-wrap,#aside-content,.topbar,.page-foot').count(),0);
 assert.equal(await launcherPjax.locator('#article-container #edgetunnel').count(),1);
 await launcherPjax.locator('#btnOpenQuickSub').click();
 await launcherPjax.locator('#quickModal').waitFor({state:'visible'});
 await launcherPjax.locator('#qsHost').fill('pjax.pages.dev');
 await launcherPjax.locator('#qsUuid').fill(launcherUuid);
 await launcherPjax.locator('#btnQuickSubmit').click();
 await launcherPjax.locator('#step3View').waitFor({state:'visible'});
 assert.equal(await launcherPjax.locator('#inlineQrPad svg').count(),1,'PJAX-mounted launcher renders QR locally');
 await launcherPjax.locator('#btnOpenQuickSub').click();
 await launcherPjax.locator('#quickModal').waitFor({state:'visible'});
 assert.equal(await launcherPjax.evaluate(()=>document.body.classList.contains('modal-open')),true);
 assert.equal(await launcherPjax.evaluate(()=>document.querySelector('.edgetunnel-main').inert),true);
 await launcherPjax.evaluate(()=>pjax.loadUrl('/about/'));
 await launcherPjax.waitForFunction(()=>location.pathname==='/about/'&&!document.querySelector('#edgetunnel'));
 assert.equal(await launcherPjax.evaluate(()=>document.body.classList.contains('modal-open')),false,'PJAX teardown releases modal scroll lock');
 assert.equal(await launcherPjax.evaluate(()=>document.querySelector('#page-header')?.inert),false,'PJAX teardown restores background inert');
 assert.equal(await launcherPjax.evaluate(()=>window.__dearNoReload),'kept','leaving through PJAX does not reload');
 const huntsBefore=launcherCalls.filter(call=>call.path==='/api/auto-hunt-proxyips').length;
 await launcherPjax.evaluate(()=>document.querySelector('#nav a[href="/lab/edgetunnel/"]').click());
 await launcherPjax.waitForFunction(()=>location.pathname==='/lab/edgetunnel/'&&document.querySelector('#apiStatus')?.dataset.state==='ok');
 assert.equal(await launcherPjax.locator('#step1View').isVisible(),true);
 assert.equal(await launcherPjax.locator('#cfTokenInput').inputValue(),'');
 assert.equal(await launcherPjax.locator('#rail2').isDisabled(),true);
 await launcherPjax.locator('#btnOpenScreener').click();
 await launcherPjax.locator('#screenerResults .screen-row').first().waitFor({state:'visible'});
 const huntsAfter=launcherCalls.filter(call=>call.path==='/api/auto-hunt-proxyips').length;
 assert.equal(huntsAfter-huntsBefore,1,'PJAX re-entry binds launcher events once');
 await launcherPjax.keyboard.press('Escape');
 await launcherPjax.locator('#screenerModal').waitFor({state:'hidden'});
 assert.deepEqual(pjaxErrors,[],'PJAX launcher navigation has no page errors');
 await launcherPjax.close();
 const launcherMobile=await browser.newPage({viewport:{width:390,height:844}});
 await stubLauncherApi(launcherMobile);
 await launcherMobile.goto(origin+'/lab/edgetunnel/');
 await launcherMobile.waitForFunction(()=>document.querySelector('#apiStatus')?.dataset.state==='ok');
 assert.equal(await launcherMobile.locator('#nav').count(),1);
 assert.equal(await launcherMobile.locator('#footer').count(),1);
 assert.equal(await launcherMobile.locator('#page > .page-title').count(),1);
 assert.equal(await launcherMobile.locator('#article-container #edgetunnel').count(),1);
 const mobileLauncherLayout=await launcherMobile.evaluate(()=>{
  const page=document.querySelector('#page').getBoundingClientRect(),title=document.querySelector('#page > .page-title').getBoundingClientRect(),article=document.querySelector('#article-container').getBoundingClientRect();
  return {pageLeft:Math.round(page.left),pageRight:Math.round(innerWidth-page.right),titleLeft:Math.round(title.left),titleRight:Math.round(innerWidth-title.right),articleLeft:Math.round(article.left),articleRight:Math.round(innerWidth-article.right),pageBg:getComputedStyle(document.querySelector('#page')).backgroundColor};
 });
 assert.deepEqual(mobileLauncherLayout,{pageLeft:0,pageRight:0,titleLeft:12,titleRight:12,articleLeft:12,articleRight:12,pageBg:'rgba(0, 0, 0, 0)'},'mobile launcher uses open blog margins without a page background frame');
 assert.equal(await launcherMobile.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'launcher has no horizontal overflow at 390px');
 await launcherMobile.locator('#btnOpenQuickSub').click();
 const mobileModal=await launcherMobile.locator('#quickModal .et-modal-box').boundingBox();
 assert(mobileModal&&mobileModal.x>=0&&mobileModal.x+mobileModal.width<=390,'quick modal fits phone viewport');
 await launcherMobile.keyboard.press('Escape');
 await launcherMobile.close();
 const launcherQuiet=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 await stubLauncherApi(launcherQuiet);
 await launcherQuiet.goto(origin+'/lab/edgetunnel/');
 await launcherQuiet.waitForFunction(()=>document.querySelector('#apiStatus')?.dataset.state==='ok');
 const reducedMotion=await launcherQuiet.evaluate(()=>({
  hero:getComputedStyle(document.querySelector('.et-hero-copy')).animationName,
  flow:getComputedStyle(document.querySelector('.et-flow-connector i')).animationName,
  bloom:getComputedStyle(document.querySelector('.et-bloom')).animationName,
  gradient:getComputedStyle(document.querySelector('.et-grad-text')).animationName,
  panel:getComputedStyle(document.querySelector('.et-step-panel')).animationName,
  pulse:getComputedStyle(document.querySelector('.et-eyebrow-dot')).animationName,
  button:getComputedStyle(document.querySelector('.btn')).transitionDuration,
 }));
 assert.deepEqual(reducedMotion,{hero:'none',flow:'none',bloom:'none',gradient:'none',panel:'none',pulse:'none',button:'0s'});
 await launcherQuiet.close();
 console.log('EdgeTunnel: embedded theme parity, project ownership detection, custom/default project, PJAX lifecycle, token privacy, deploy, KV hot updates, domain binding, quick subscription, screener, mobile and reduced motion');
 const quiet=await browser.newPage({viewport:{width:320,height:844},reducedMotion:'reduce'});
 await quiet.goto(origin+'/');await quiet.waitForFunction(()=>document.querySelector('#home-project-deck')?.swiper?.initialized);
 if(!empty)assert(await quiet.locator('.home-topic-list a').evaluateAll(links=>links.length===4&&links.every(link=>link.getBoundingClientRect().right<=innerWidth)));
 assert.equal(await quiet.locator('#home-project-deck').evaluate(e=>e.swiper.autoplay.running),false);
 await quiet.waitForFunction(()=>document.querySelector('.grok-marquee')?.dataset.grokMotion==='reduced');
 assert.equal(await quiet.locator('.grok-marquee .tags-group-wrapper').evaluate(el=>getComputedStyle(el).animationName),'none');

 const quietBot=quiet.locator('.grokbot-mark');
 await quietBot.scrollIntoViewIfNeeded();
 await quiet.waitForFunction(()=>document.querySelector('.grokbot-mark')?.dataset.grokMotion==='reduced');
 const still=await quietBot.locator('mask .grokbot-eye').evaluateAll(paths=>paths.map(p=>p.getAttribute('d')));
 assert.equal(still.length,2);
 assert.equal(await quietBot.getAttribute('data-grok-clip'),null);
 assert.deepEqual(await quietBot.locator('mask .grokbot-eye').evaluateAll(paths=>paths.map(p=>p.getAttribute('d'))),still);
 await quiet.close();
 const basic=await browser.newPage({javaScriptEnabled:false});await basic.goto(origin+'/');
 assert.equal(await basic.locator('#todayCard').getAttribute('href'),'/projects/dramora/');
 await basic.goto(origin+'/comments/');assert.equal(await basic.locator('iframe.giscus-frame').count(),0);assert(await basic.locator('#post-comment .giscus-links a').first().isVisible());
 await basic.close();
}finally{await browser.close();await new Promise(r=>server.close(r));}
