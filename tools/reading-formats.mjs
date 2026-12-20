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
 const root = $('#article-container').first().clone();
 root.find('script,style,template,iframe,form,button,[hidden],[aria-hidden=true],.headerlink,.gutter,.post-reward,.site-support,#post-comment').remove();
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

export function buildReadingFormats(root='public',config=JSON.parse(fs.readFileSync('_config.yml','utf8'))){
 const origin=new URL(config.url), all=articleFiles(root), posts=[];
 for(const file of all){
  const rel=path.relative(root,file).split(path.sep).join('/');if(!rel.startsWith('posts/')||!rel.endsWith('/index.html'))continue;
  const $=load(fs.readFileSync(file,'utf8'));if(!$('#article-container').length||!$('#post-info .post-title').length)continue;
  if($('meta[name="robots"]').toArray().some(n=>/\b(noindex|none)\b/i.test($(n).attr('content')||'')))continue;
  const url=new URL(rel.replace(/index\.html$/,''),origin.href);const md=new URL('index.md',url);
  const title=$('#post-info .post-title').first().text().replace(/\s+/g,' ').trim();
  const desc=($('meta[name="description"]').attr('content')||'').replace(/\s+/g,' ').trim();
  const date=$('meta[property="article:published_time"]').attr('content')||'';
  fs.writeFileSync(file.replace(/index\.html$/,'index.md'),'# '+label(title)+'\n\n原文：<'+url.href+'>\n\n'+bodyMarkdown($,url)+'\n');
  posts.push({file,url,md,title,desc,date});
 }
 posts.sort((a,b)=>b.date.localeCompare(a.date)||a.url.href.localeCompare(b.url.href));
 const info=['# '+config.title,'> '+config.description,'## 公开文章',posts.length?posts.map(p=>'- ['+label(p.title)+']('+p.md.href+')'+(p.desc?': '+p.desc:'')).join('\n'):'暂无已发布文章。','## 订阅',`- [Atom](${new URL('/atom.xml',origin)})\n- [RSS 2.0](${new URL('/rss.xml',origin)})`].join('\n\n')+'\n';
 fs.writeFileSync(path.join(root,'llms.txt'),info);
 // The native feed generator skips empty collections. finalize creates empty Atom; RSS stays valid too.
 const rss=path.join(root,'rss.xml');
 if(!fs.existsSync(rss)){
  if(posts.length)throw Error('Native RSS generator did not emit rss.xml for published posts');
  fs.writeFileSync(rss,'<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>'+xml(config.title)+'</title><link>'+xml(origin.href)+'</link><description>'+xml(config.description)+'</description><atom:link href="'+xml(new URL('/rss.xml',origin).href)+'" rel="self" type="application/rss+xml"/></channel></rss>\n');
 }
 fs.copyFileSync(rss,path.join(root,'feed.xml'));
 const byFile=new Map(posts.map(p=>[p.file,p]));
 for(const file of all){
  const html=fs.readFileSync(file,'utf8'),$=load(html),tags=[];
  if(['lab/grokbot/index.html','lab/cf-node-launcher/index.html'].includes(path.relative(root,file)))continue;
  for(const [type,href,title] of [['application/atom+xml','/atom.xml','Atom'],['application/rss+xml','/rss.xml','RSS 2.0'],...(byFile.has(file)?[['text/markdown',byFile.get(file).md.pathname,'Markdown']]:[])]){
   if(!$('head link[rel~="alternate"]').toArray().some(n=>$(n).attr('type')===type&&safeURL($(n).attr('href'),origin)===new URL(href,origin).href))tags.push(`<link rel="alternate" type="${type}" href="${xml(href)}" title="${title}">`);
  }
  if(tags.length)fs.writeFileSync(file,html.replace(/<\/head>/i,tags.join('')+'</head>'));
 }
 console.log('Reading formats: Atom + RSS, '+posts.length+' public Markdown article(s) in llms.txt');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)buildReadingFormats();
