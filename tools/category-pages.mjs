import {load} from 'cheerio';

const themed=[
 {name:'技术教程',key:'tutorials',blurb:'从原理到实作，把步骤讲清楚。',tone:'#0b1730'},
 {name:'项目推荐',key:'projects',blurb:'值得动手试试的项目和工具。',tone:'#29180d'},
 {name:'AI相关',key:'ai',blurb:'AI 工具、实验与实践记录。',tone:'#241531'},
];
const hrefFor=name=>'/categories/'+encodeURIComponent(name)+'/';
const canonical=href=>{try{return decodeURIComponent(href)}catch{return ''}};
const imageFor=x=>x.key?'/art/categories/'+x.key+'.webp':null;

export function categoryCatalog(raw){
 const $=load(raw);
 const byPath=new Map();
 $('#tag-page-tags a[href^="/categories/"]').each((_,el)=>{
  const link=$(el),href=link.attr('href');
  const count=Number(link.find('.tagsPageCount').first().text().trim());
  const copy=link.clone();copy.find('.tags-punctuation,.tagsPageCount').remove();
  const name=copy.text().trim(),path=canonical(href);
  if(path&&name&&Number.isSafeInteger(count)&&count>=0)byPath.set(path,{name,href,count});
 });
 const curated=themed.map(def=>{
  const href=hrefFor(def.name),path=canonical(href),entry=byPath.get(path);
  byPath.delete(path);
  return {...def,href,count:entry?.count??0};
 });
 return curated.concat([...byPath.values()].map(x=>({...x,tone:'#182027',blurb:'浏览这个分类的文章。'})));
}
function image($,item,index=false){
 const src=imageFor(item);if(!src)return null;
 return $('<img class="category-art nolazyload" alt="">').attr({src,width:1440,height:640,decoding:'async',...(index?{}:{fetchpriority:'high'})});
}
function visualBase($,node,item,index=false){
 node.attr('style','--category-tone:'+item.tone);
 const art=image($,item,index);if(art)node.append(art);
 return node;
}
export function renderCategoryPages($,file,catalog){
 if(file==='categories/index.html'){
  const page=$('#page').addClass('category-index');
  const grid=$('<div class="category-cover-grid" aria-label="文章分类">');
  for(const item of catalog){
   const card=visualBase($,$('<a class="category-cover-card no-text-decoration">').attr('href',item.href),item,true);
   const copy=$('<div class="category-card-copy">').append(
    $('<p class="category-count">').text(item.count+' 篇文章'),
    $('<h2>').text(item.name),
    $('<p class="category-card-desc">').text(item.blurb)
   );
   card.append(copy,'<span class="category-card-arrow" aria-hidden="true">↗</span>');grid.append(card);
  }
  page.children().not('.page-title').remove();
  page.children('.page-title').first().text('文章分类');
  page.append(grid);
  return;
 }
 if(!file.startsWith('categories/')||!file.endsWith('/index.html'))return;
 const root='/'+file.replace(/(?:\/page\/\d+)?\/index\.html$/,'/');
 const item=catalog.find(x=>canonical(x.href)===root);
 if(!item)return;
 const node=$('#category,#page').first().addClass('category-detail');
 if(!node.length)return;
 node.children('.page-title,.article-sort-title,#catalog-bar').remove();
 // The cover is the category navigation; keep real article links and multi-page navigation.
 const pager=node.find('#pagination');
 if(!pager.find('a.page-number,a.extend,a[href*="/page/"]').length)pager.remove();
 const hero=visualBase($,$('<header class="category-hero">'),item);
 const heading=$('<div class="category-hero-copy">').append(
  $('<a class="category-all no-text-decoration" href="/categories/">').text('← 全部分类'),
  $('<h1>').text(item.name),
  $('<p class="category-count">').text(item.count+' 篇文章')
 );
 hero.append(heading);node.prepend(hero);
}
