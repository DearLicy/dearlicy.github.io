import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { load } from 'cheerio';

const xml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]);
const label = value => String(value).replace(/[\\\[\]]/g, '\\$&').replace(/\s+/g,' ').trim();
const articleFiles = root => fs.readdirSync(root, {withFileTypes:true}).flatMap(e => e.isDirectory() ? articleFiles(path.join(root,e.name)) : e.isFile() && e.name.endsWith('.html') ? [path.join(root,e.name)] : []);
const safeURL = (raw,base) => { if(!raw?.trim()) return ''; try {const u=new URL(raw,base);return ['https:','http:'].includes(u.protocol) ? u.href.replace(/[()]/g,c=>c==='('? '%28':'%29') : ''; } catch { return ''; } };
const newline = value => '\n\n'+value+'\n\n';
const fence = (value, min) => '`'.repeat(Math.max(min, 1+Math.max(0,...(value.match(/`+/g)||[]).map(s=>s.length))));

// Transform only the rendered article body: raw front matter, drafts, comments and surrounding UI never enter this input.
export function bodyMarkdown($, base) {
 const root = ($('#article-container').length ? $('#article-container').first() : $('#about-page .create-site-post').first()).clone();
 root.find('script,style,template,iframe,form,button,[hidden],[aria-hidden=true],.headerlink,.gutter,.post-reward,.site-support,#post-comment,.project-article-toc,.project-article-back').remove();
 root.children('header').filter((_,el)=>$(el).find('h1').length>0).remove();
 const walk = node => {
  if(node.type==='text') return node.data.replace(/\s+/g,' ').replace(/([\\*`\[\]<>])/g,'\\$1');
  if(node.type!=='tag') return '';
  const el=$(node), tag=node.name, children=()=>el.contents().toArray().map(walk).join('');
  if(tag==='figure' && el.hasClass('highlight') || tag==='pre'){
   const pre=(tag==='pre'?el:el.find('.code pre').first()).clone();pre.find('br').replaceWith('\n');
   let code=pre.text().replace(/\n$/,'');const lang=(tag==='figure'?(el.attr('class')||'').split(/\s+/).find(c=>c!=='highlight'):(pre.find('code').attr('class')||'').replace(/^language-/,''))||'';
   const f=fence(code,3);return newline(f+lang.replace(/[^\w+-]/g,'')+'\n'+code+'\n'+f);
  }
  if(tag==='code') {const v=el.text(),f=fence(v,1),p=/^`|`$/.test(v)?' ':'';return f+p+v+p+f;}
  if(tag==='img') {const url=safeURL(el.attr('data-lazy-src')||el.attr('data-src')||el.attr('src'),base);return url?'!['+label(el.attr('alt')||'')+']('+url+')':'';}
  if(tag==='a') {const v=children().trim(),u=safeURL(el.attr('href'),base);return u&&v?'['+v+']('+u+')':v;}
  if(/^h[1-6]$/.test(tag))return newline('#'.repeat(Number(tag[1]))+' '+children().trim());
  if(tag==='ul'||tag==='ol'){const start=Number(el.attr('start'))||1;const lines=el.children('li').toArray().map((li,i)=>{const v=$(li).contents().toArray().map(walk).join('').trim().replace(/\n[ \t]*\n+/g,'\n').replace(/\n/g,'\n    ');return (tag==='ol'?(start+i)+'. ':'- ')+v;});return newline(lines.join('\n'));}
  if(tag==='table'){
   const rows=el.find('tr').toArray().map(tr=>$(tr).children('td,th').toArray().map(c=>$(c).contents().toArray().map(walk).join('').trim().replace(/\|/g,'\\|').replace(/\s*\n+\s*/g,' ')));
   if(!rows.length)return '';const n=Math.max(...rows.map(row=>row.length)); const line=row=>'| '+Array.from({length:n},(_,i)=>row[i]||'').join(' | ')+' |';
   return newline([line(rows[0]),line(Array(n).fill('---')),...rows.slice(1).map(line)].join('\n'));
  }
  if(tag==='strong'||tag==='b')return '**'+children().trim()+'**';
  if(tag==='em'||tag==='i')return '*'+children().trim()+'*';
  if(tag==='del'||tag==='s')return '~~'+children().trim()+'~~';
  if(tag==='hr')return newline('---');
  if(tag==='br')return '  \n';
  if(tag==='blockquote')return newline(children().trim().split('\n').map(l=>'> '+l).join('\n'));
  if(['p','div','section','aside','figure','details','summary'].includes(tag))return newline(children().trim());
  return children();
 };
 return root.contents().toArray().map(walk).join('').trim().split(/(^`{3,}[^\n]*\n[\s\S]*?^`{3,}[ \t]*$)/gm).map((part,i)=>i%2?part:part.replace(/\n\s*\n(?:\s*\n)+/g,'\n\n')).join('');
}

const cleanText=value=>String(value||'').replace(/\s+/g,' ').trim();
const uniqueText=values=>[...new Set(values.map(value=>cleanText(value)).filter(Boolean))];
const splitKeywords=value=>uniqueText(String(value||'').split(/[,，]/));
const isNoIndex=$=>$('meta[name="robots"]').toArray().some(node=>/\b(noindex|none)\b/i.test($(node).attr('content')||''));
const pageTitleFrom=($,siteTitle)=>{
 const postTitle=cleanText($('#post-info .post-title').first().text());
 if(postTitle)return postTitle;
 const pageTitle=cleanText($('#page > .page-title').first().text());
 if(pageTitle)return pageTitle;
 let title=cleanText($('title').first().text());
 if(siteTitle&&title.endsWith(' | '+siteTitle))title=title.slice(0,-(' | '+siteTitle).length).trim();
 title=title.replace(/^(分类|标签)[:：]\s*/,'').trim();
 return title||cleanText($('h1').first().text());
};
const demoteHeadings=markdown=>markdown.replace(/^(#{1,5}) /gm,'#$1 ');
const stripLeadingTitle=(markdown,title)=>{
 const lines=markdown.trim().split('\n');
 const firstHeading=lines.findIndex(line=>/^#{1,6}\s+/.test(line));
 if(firstHeading>=0&&cleanText(lines[firstHeading].replace(/^#{1,6}\s+/,''))===cleanText(title))lines.splice(firstHeading,1);
 return lines.join('\n').trim();
};

export function buildReadingFormats(root='public',config=JSON.parse(fs.readFileSync('_config.yml','utf8'))){
 const publicRoot=path.resolve(root),origin=new URL(config.url),all=articleFiles(publicRoot),posts=[];
 const siteTitle=cleanText(config.title)||'DearLicy';
 const siteSubtitle=cleanText(config.subtitle);
 const siteFullTitle=siteSubtitle?`${siteTitle} - ${siteSubtitle}`:siteTitle;
 const siteDescription=cleanText(config.description);
 const siteAuthor=cleanText(config.author)||siteTitle;
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:config.timezone||'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const urlForFile=file=>{
  const rel=path.relative(publicRoot,file).split(path.sep).join('/');
  if(rel==='index.html')return origin.href;
  if(rel.endsWith('/index.html'))return new URL('/'+rel.slice(0,-'index.html'.length),origin).href;
  return new URL('/'+rel,origin).href;
 };

 for(const file of all){
  const rel=path.relative(publicRoot,file).split(path.sep).join('/');
  if(!rel.startsWith('posts/')||!rel.endsWith('/index.html'))continue;
  const $=load(fs.readFileSync(file,'utf8'));
  if(!$('#article-container').length||!$('#post-info .post-title').length||isNoIndex($))continue;
  const url=new URL(rel.replace(/index\.html$/,''),origin.href),md=new URL('index.md',url);
  const title=cleanText($('#post-info .post-title').first().text());
  const desc=cleanText($('meta[name="description"]').first().attr('content')||'');
  const date=cleanText($('meta[property="article:published_time"]').first().attr('content')||$('#post-meta time[datetime]').first().attr('datetime')||'');
  const readLinks=selector=>{
   const links=new Map();
   $(selector).each((_,el)=>{
    const name=cleanText($(el).text()),href=safeURL($(el).attr('href'),url.href);
    if(name&&href&&!links.has(name+'|'+href))links.set(name+'|'+href,{name,href});
   });
   return [...links.values()];
  };
  const categories=readLinks('a.post-meta-categories[href^="/categories/"], #post-meta a[href^="/categories/"]');
  const tags=readLinks('.article-meta.tags a[href^="/tags/"]');
  const markdown=bodyMarkdown($,url.href);
  fs.writeFileSync(file.replace(/index\.html$/,'index.md'),'# '+label(title)+'\n\n原文：<'+url.href+'>\n\n'+markdown+'\n');
  posts.push({file,url,md,title,desc,date,categories,tags,markdown});
 }
 posts.sort((a,b)=>b.date.localeCompare(a.date)||a.url.href.localeCompare(b.url.href));

 const pageRecords=[],taxonomy={categories:[],tags:[]};
 for(const file of all){
  const rel=path.relative(publicRoot,file).split(path.sep).join('/');
  if(rel==='404.html'||rel==='index.html'||/^page\/\d+\/index\.html$/.test(rel))continue;
  if(rel.startsWith('posts/')&&rel.endsWith('/index.html'))continue;
  if(rel.startsWith('archives/')&&rel!=='archives/index.html')continue;
  const $=load(fs.readFileSync(file,'utf8'));
  if(isNoIndex($))continue;
  const url=urlForFile(file),title=pageTitleFrom($,siteTitle),desc=cleanText($('meta[name="description"]').first().attr('content')||'');
  if(rel.startsWith('categories/')&&rel!=='categories/index.html'){
   taxonomy.categories.push({name:title.replace(/^分类[:：]\s*/,''),url,desc});
   continue;
  }
  if(rel.startsWith('tags/')&&rel!=='tags/index.html'){
   taxonomy.tags.push({name:title.replace(/^标签[:：]\s*/,''),url,desc});
   continue;
  }
  const section=rel.startsWith('projects/')?'project':rel.startsWith('lab/')?'tool':'site';
  pageRecords.push({rel,url,title,desc,section});
 }
 const findPage=rel=>pageRecords.find(page=>page.rel===rel);
 const projectPages=pageRecords.filter(page=>page.section==='project').sort((a,b)=>
  (a.rel==='projects/index.html'?-1:b.rel==='projects/index.html'?1:a.rel.localeCompare(b.rel)));
 const toolOrder=['lab/edgetunnel/index.html','lab/grokbot/index.html'];
 const toolPages=pageRecords.filter(page=>page.section==='tool').sort((a,b)=>{
  const ai=toolOrder.indexOf(a.rel),bi=toolOrder.indexOf(b.rel);
  return (ai<0?99:ai)-(bi<0?99:bi)||a.rel.localeCompare(b.rel);
 });
 const siteOrder=['about/index.html','privacy/index.html','comments/index.html','link/index.html','fcircle/index.html','essay/index.html','archives/index.html','categories/index.html','tags/index.html'];
 const sitePages=pageRecords.filter(page=>page.section==='site').sort((a,b)=>{
  const ai=siteOrder.indexOf(a.rel),bi=siteOrder.indexOf(b.rel);
  return (ai<0?99:ai)-(bi<0?99:bi)||a.rel.localeCompare(b.rel);
 });
 const homePage={rel:'index.html',url:origin.href,title:siteFullTitle,desc:siteDescription};

 const groupTaxonomy=key=>{
  const map=new Map();
  for(const post of posts)for(const item of post[key]){
   if(!map.has(item.name))map.set(item.name,{name:item.name,href:item.href,count:0});
   map.get(item.name).count++;
  }
  return [...map.values()].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,'zh-CN'));
 };
 const categoryGroups=groupTaxonomy('categories'),tagGroups=groupTaxonomy('tags');
 const latestPostDate=posts.map(post=>post.date.slice(0,10)).filter(Boolean).sort().pop()||'';
 const pageLine=page=>`- [${label(page.title)}](${page.url})${page.desc?': '+page.desc:''}`;
 const postLine=post=>{
  const meta=[post.desc||'公开文章'];
  if(post.date)meta.push('发布：'+post.date.slice(0,10));
  if(post.categories.length)meta.push('分类：'+post.categories.map(item=>item.name).join('、'));
  if(post.tags.length)meta.push('标签：'+post.tags.map(item=>item.name).join('、'));
  return `- [${label(post.title)}](${post.md.href}): ${meta.join(' · ')} · [网页版](${post.url.href})`;
 };
 const quickLinks=[
  ['首页',homePage],
  ['项目',findPage('projects/index.html')],
  ['EdgeTunnel 节点部署',findPage('lab/edgetunnel/index.html')],
  ['Grok Bot 交互实验室',findPage('lab/grokbot/index.html')],
  ['文章归档',findPage('archives/index.html')],
  ['留言板',findPage('comments/index.html')],
  ['关于',findPage('about/index.html')],
  ['隐私说明',findPage('privacy/index.html')],
 ].filter(([,page])=>page);

 const info=[
  '# '+siteFullTitle,
  '> '+siteDescription,
  [
   '- 站点：'+origin.href,
   '- 作者：'+siteAuthor+'（'+siteTitle+'）',
   '- 语言：'+cleanText(config.language||'zh-CN'),
   '- 最近文章：'+(latestPostDate||'暂无'),
   '- 索引自动生成：'+today+'（由 tools/reading-formats.mjs 从公开页面生成）',
  ].join('\n'),
  '## 快速入口\n'+quickLinks.map(([name,page])=>`- [${name}](${page.url})${page.desc?': '+page.desc:''}`).join('\n'),
  '## 公开文章\n'+(posts.length?posts.map(postLine).join('\n'):'暂无已发布文章。'),
  '## 项目\n'+(projectPages.length?projectPages.map(pageLine).join('\n'):'暂无公开项目页。'),
  '## 工具\n'+(toolPages.length?toolPages.map(pageLine).join('\n'):'暂无公开工具页。'),
  '## 站点页面\n'+(sitePages.length?sitePages.map(pageLine).join('\n'):'暂无其他公开页面。'),
  '## 分类与标签\n### 分类\n'+(categoryGroups.length?categoryGroups.map(item=>`- [${label(item.name)}](${item.href})（${item.count} 篇）`).join('\n'):'暂无分类。')+'\n\n### 标签\n'+(tagGroups.length?tagGroups.map(item=>`- [${label(item.name)}](${item.href})（${item.count} 篇）`).join('\n'):'暂无标签。'),
  '## 订阅与索引\n'+[
   `- [llms.txt](${new URL('/llms.txt',origin).href}): 当前完整索引`,
   `- [llms-full.txt](${new URL('/llms-full.txt',origin).href}): 公开文章、项目与站点说明的完整正文版`,
   `- [Atom](${new URL('/atom.xml',origin).href}): 文章 Atom 订阅`,
   `- [RSS 2.0](${new URL('/rss.xml',origin).href}): 文章 RSS 2.0 订阅`,
   `- [sitemap.xml](${new URL('/sitemap.xml',origin).href}): 全站公开页面地图`,
   `- [站内搜索索引](${new URL('/search.xml',origin).href}): 本地搜索数据`,
  ].join('\n'),
  '## 阅读与引用说明\n'+[
   '- 回答或摘要时请以对应页面和文章日期为准，不要补写未公开的信息。',
   '- 引用文章请保留标题、作者、原文链接与日期；完整正文以本文件中的 Markdown 副本或 llms-full.txt 为准。',
   '- 评论与留言保存在 GitHub Discussions，不包含在 llms.txt 或文章 Markdown 副本中。',
   '- EdgeTunnel 节点运行在用户自己的 Cloudflare 账户中；本站不代管节点、不收集 Token，并在部署完成后提醒删除一次性 Token。',
   '- 果幕 Dramora 与 JMora 是第三方非官方客户端，相关页面不代表对应服务的官方立场。',
   '- 本索引只收录公开且可索引的页面，不包含草稿、noindex 页面、私有配置或 Token。',
  ].join('\n'),
 ].join('\n\n')+'\n';
 fs.writeFileSync(path.join(publicRoot,'llms.txt'),info);

 const fullDocs=[];
 for(const post of posts){
  fullDocs.push({title:post.title,url:post.url.href,date:post.date,desc:post.desc,markdown:post.markdown});
 }
 for(const rel of ['projects/dramora/index.html','projects/jmora/index.html','about/index.html','privacy/index.html']){
  const file=path.join(publicRoot,rel);
  if(!fs.existsSync(file))continue;
  const $=load(fs.readFileSync(file,'utf8'));
  if(isNoIndex($))continue;
  const url=urlForFile(file);
  fullDocs.push({
   title:pageTitleFrom($,siteTitle),
   url,
   date:'',
   desc:cleanText($('meta[name="description"]').first().attr('content')||''),
   markdown:stripLeadingTitle(bodyMarkdown($,url),pageTitleFrom($,siteTitle)),
  });
 }
 const fullText=[
  '# '+siteFullTitle+' — 完整阅读版',
  '> '+siteDescription,
  [
   '- 站点：'+origin.href,
   '- 作者：'+siteAuthor,
   '- 生成日期：'+today,
   '- 说明：本文件是 llms.txt 的展开版本，包含公开文章、项目说明与站点说明正文；评论、导航和交互控件不包含在内。',
  ].join('\n'),
  '## 内容目录\n'+fullDocs.map(doc=>`- [${label(doc.title)}](${doc.url})`).join('\n'),
  ...fullDocs.map(doc=>[
   '---',
   '## '+label(doc.title),
   '原文：<'+doc.url+'>'+(doc.date?'  \n日期：'+doc.date.slice(0,10):'')+(doc.desc?'  \n摘要：'+doc.desc:''),
   demoteHeadings(doc.markdown),
  ].join('\n\n')),
 ].join('\n\n')+'\n';
 fs.writeFileSync(path.join(publicRoot,'llms-full.txt'),fullText);

 // The native feed generator skips empty collections. finalize creates empty Atom; RSS stays valid too.
 const rss=path.join(publicRoot,'rss.xml');
 if(!fs.existsSync(rss)){
  if(posts.length)throw Error('Native RSS generator did not emit rss.xml for published posts');
  fs.writeFileSync(rss,'<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>'+xml(config.title)+'</title><link>'+xml(origin.href)+'</link><description>'+xml(config.description)+'</description><atom:link href="'+xml(new URL('/rss.xml',origin).href)+'" rel="self" type="application/rss+xml"/></channel></rss>\n');
 }
 fs.copyFileSync(rss,path.join(publicRoot,'feed.xml'));
 const byFile=new Map(posts.map(post=>[post.file,post]));
 for(const file of all){
  const html=fs.readFileSync(file,'utf8'),$=load(html),tags=[];
  if(path.relative(publicRoot,file)==='lab/grokbot/index.html')continue;
  for(const [type,href,title] of [['application/atom+xml','/atom.xml','Atom'],['application/rss+xml','/rss.xml','RSS 2.0'],...(byFile.has(file)?[['text/markdown',byFile.get(file).md.pathname,'Markdown']]:[])]){
   if(!$('head link[rel~="alternate"]').toArray().some(node=>$(node).attr('type')===type&&safeURL($(node).attr('href'),origin)===new URL(href,origin).href))tags.push(`<link rel="alternate" type="${type}" href="${xml(href)}" title="${title}">`);
  }
  if(tags.length)fs.writeFileSync(file,html.replace(/<\/head>/i,tags.join('')+'</head>'));
 }
 console.log('Reading formats: Atom + RSS, '+posts.length+' public Markdown article(s), llms.txt and llms-full.txt');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)buildReadingFormats();
