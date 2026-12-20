import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { load } from 'cheerio';
import { XMLValidator } from 'fast-xml-parser';
import { buildReadingFormats, bodyMarkdown } from './reading-formats.mjs';
const publicDir='public', site=JSON.parse(fs.readFileSync('_config.yml','utf8'));
const base=new URL(site.url);
const read=r=>fs.readFileSync(path.join(publicDir,r),'utf8');
const hrefPath=href=>decodeURIComponent(new URL(href,base).pathname).replace(/^\//,'');
const $home=load(read('index.html'));
for(const [type,file,tag] of [['application/atom+xml','atom.xml','feed'],['application/rss+xml','rss.xml','rss']]){
 const matched=$home('link[rel~="alternate"]').toArray().filter(n=>$home(n).attr('type')===type&&hrefPath($home(n).attr('href'))===file);
 assert.equal(matched.length,1,'homepage should advertise '+file+' exactly once');
 const xml=read(file); assert.equal(XMLValidator.validate(xml),true,file+' valid XML');
 const doc=load(xml,{xmlMode:true});assert.equal(doc(tag).length,1,file+' format');
 for(const entry of (tag==='rss'?doc('channel > item > link'):doc('entry > link[rel="alternate"]')).toArray()){
  const url=tag==='rss'?doc(entry).text():doc(entry).attr('href');
  assert.equal(new URL(url).origin,base.origin); assert.ok(fs.existsSync(path.join(publicDir,hrefPath(url),'index.md')),'subscribed entry can open a Markdown article');
 }
}
assert.equal(read('feed.xml'),read('rss.xml'),'alias returns the same RSS document');
const index=read('llms.txt');assert.match(index,/^# .+\n\n> /);assert.ok(!index.includes('/_drafts/'));
const files=fs.readdirSync(publicDir,{recursive:true}).filter(f=>String(f).startsWith('posts/') && String(f).endsWith('/index.md'));
for(const md of files){
 const url=new URL(md,base.href);
 const doc=load(read(md.replace(/index.md$/,'index.html')));
 assert.ok(index.includes('('+url.href+')'),'llms index points at published article '+md);
 assert.equal(new URL(doc('head link[type="text/markdown"]').attr('href'),base).href,url.href);
 const body=read(md);assert.match(body,/^# .+\n\n原文：<https:\/\//);assert.ok(!body.includes('data:image/'));
}
const articleSample=load('<article id="article-container"><p>Visible <strong>article</strong></p><figure class="highlight js"><table><tr><td class="gutter">12345</td><td class="code"><pre>one<br>two</pre></td></tr></table></figure><img data-lazy-src="/image.png" src="data:image/gif" alt="sample"><div hidden>HiddenNotes</div><script>HiddenNotes</script><!--HiddenNotes--></article><footer>OutsideNotes</footer>');
const slim=bodyMarkdown(articleSample,base.href); assert.ok(slim.includes('**article**'));assert.ok(slim.includes('```js\none\ntwo\n```'));assert.ok(slim.includes('!\[sample\]('+new URL('/image.png',base).href+')'));assert.ok(!/HiddenNotes|OutsideNotes|12345/.test(slim));
const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'dear-reading-'));
try{
 fs.writeFileSync(path.join(scratch,'index.html'),'<html><head></head><body></body></html>');
 fs.mkdirSync(path.join(scratch,'posts/hidden'),{recursive:true});
 fs.writeFileSync(path.join(scratch,'posts/hidden/index.html'),'<html><head><meta name="robots" content="noindex"></head><body><div id="post-info"><h1 class="post-title">Private</h1></div><article id="article-container">Secret</article></body></html>');
 buildReadingFormats(scratch,site);
 assert.ok(!fs.existsSync(path.join(scratch,'posts/hidden/index.md')));
 assert.ok(!fs.readFileSync(path.join(scratch,'llms.txt'),'utf8').includes('Private'));
 assert.equal(XMLValidator.validate(fs.readFileSync(path.join(scratch,'rss.xml'),'utf8')),true);
}finally{fs.rmSync(scratch,{recursive:true,force:true});}
console.log('Reading formats checked: links, XML, Markdown, code blocks, empty-site and noindex exclusions.');
