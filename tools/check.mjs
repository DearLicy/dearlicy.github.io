import {mode,origin,stock,worker,themes,previewKey,legacyNoticeInSearch} from './comment-provider.mjs';
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {load} from 'cheerio';
const root='public',site='https://dearlicy.github.io';const routes=['','about/','toolbox/','privacy/','comments/','projects/','projects/dramora/','projects/jmora/','tags/','archives/','categories/','categories/技术教程/','categories/项目推荐/','categories/AI相关/','posts/publishing/','posts/dramora/','posts/jmora/','posts/checking-ai-notes/','link/','album/','album/covers/','essay/','404.html','atom.xml','sitemap.xml','search.xml','assets/comment-shell.css','assets/giscus-anzhiyu-light.css','assets/giscus-anzhiyu-dark.css','robots.txt','.nojekyll'];
function exists(str){return fs.existsSync(path.join(root,str))||fs.existsSync(path.join(root,str,'index.html'))}for(const route of routes)assert(exists(route),route);
const pages=fs.readdirSync(root,{recursive:true}).filter(x=>x.endsWith('.html'));const broken=new Set();for(const file of pages){const html=fs.readFileSync(path.join(root,file),'utf8'),$=load(html);
assert($('meta[name=viewport]').length===1,file);assert(!/qrcode-weichat|qrcode-alipay|cdn\.cbd\.int\/qrcodejs|安知鱼图床/.test(html),file+' contains demo payment or external script');assert($('html').attr('lang'),file); const shouldComment=file.startsWith('posts/') || file==='comments/index.html';assert.equal($('#giscus-wrap').length,shouldComment?1:0,file+' comment scope');if(shouldComment)for(const setting of ['R_kgDOWaD1jg','DIC_kwDOWaD1js4DN4bM','pathname','Announcements',themes.light,themes.dark,'giscus-links'])assert(html.includes(setting),file+' missing '+setting);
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
assert.equal(broken.size,0,[...broken].join('\n'));assert(fs.readFileSync(root+'/search.xml','utf8').includes('GitHub Pages'));assert(fs.readFileSync(root+'/atom.xml','utf8').includes('<entry>'));console.log('Verified',pages.length,'HTML pages, all mapped internal href/src, taxonomy, feed, sitemap and search.');