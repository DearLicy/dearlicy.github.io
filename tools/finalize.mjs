// Upstream remains unmodified. Only apply documented integration fixes to generated output.
import fs from 'node:fs';import path from 'node:path';import {load} from 'cheerio';
import {createHash} from 'node:crypto';
import {emptyState} from './empty-state.mjs';
import {renderArticleSupport,retainRewardConsole} from './site-support.mjs';
import {renderSiteNavigation} from './site-navigation.mjs';
import {loadFriendPosts} from './friend-feeds.mjs';
import {renderAbout,renderCircle} from './personal-pages.mjs';
import {renderFriendLinks} from './friend-links-style.mjs';
import {refreshGithubProfile} from './refresh-github-profile.mjs';
import {renderProjectProfile,renderProjectArticle} from './project-profile.mjs';
import {categoryCatalog,renderCategoryPages} from './category-pages.mjs';
import {configureComments,configureCommentSearch} from './comment-provider.mjs';
const out='public',dest=(p)=>path.join(out,p),copy=(src,p)=>{fs.mkdirSync(path.dirname(dest(p)),{recursive:true});fs.copyFileSync(src,dest(p));};
const siteConfig=JSON.parse(fs.readFileSync('_config.yml','utf8'));
const siteOrigin=new URL(siteConfig.url);
const siteTitle=String(siteConfig.title||'').trim();
const siteSubtitle=String(siteConfig.subtitle||'').trim();
const siteFullTitle=siteSubtitle?`${siteTitle} - ${siteSubtitle}`:siteTitle;
const siteDescription=String(siteConfig.description||'').trim();
const siteAuthor=String(siteConfig.author||siteTitle).trim();
const siteLanguage=String(siteConfig.language||'zh-CN').trim();
const siteKeywords=(Array.isArray(siteConfig.keywords)?siteConfig.keywords:String(siteConfig.keywords||'').split(','))
  .map(value=>String(value).trim()).filter(Boolean);
const defaultSocialImage=new URL('/art/avatar.jpg',siteOrigin).href;
const socialImageOverrides={
  'projects/index.html':'/art/project-posters/dramora-editorial.webp',
  'projects/dramora/index.html':'/art/project-posters/dramora-editorial.webp',
  'projects/jmora/index.html':'/art/project-posters/jmora-editorial.webp',
};
const cleanText=(value,max=160)=>{
  const text=String(value||'').replace(/\s+/g,' ').trim();
  return text.length>max?text.slice(0,max-1).trim()+'…':text;
};
const decodeEntities=value=>String(value||'')
  .replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'")
  .replace(/&lt;/g,'<').replace(/&gt;/g,'>');
const uniqueList=items=>[...new Set(items.map(value=>String(value||'').replace(/\s+/g,' ').trim()).filter(Boolean))];
const splitKeywords=value=>uniqueList(decodeEntities(value).split(/[,，]/));
const decodeSegment=value=>{try{return decodeURIComponent(value)}catch{return value}};
const postCategoryNames=$=>uniqueList($('a.post-meta-categories[href^="/categories/"], #post-meta a[href^="/categories/"]').map((_,el)=>decodeEntities($(el).text())).get());
const canonicalFor=file=>file==='index.html'
  ?new URL('/',siteOrigin).href
  :file.endsWith('/index.html')
    ?new URL('/'+file.slice(0,-'index.html'.length),siteOrigin).href
    :new URL('/'+file,siteOrigin).href;
const setHeadMeta=($,key,value,attribute='name')=>{
  const matches=$('meta').filter((_,el)=>$(el).attr(attribute)===key);
  if(!value){matches.remove();return;}
  if(matches.length){matches.first().attr('content',value);matches.slice(1).remove();}
  else $('head').append($('<meta>').attr(attribute,key).attr('content',value));
};
function tdkKeywords(file,$){
  const existing=splitKeywords($('meta[name="keywords"]').first().attr('content')||'');
  let values=[];
  if(file==='index.html'||/^page\/\d+\/index\.html$/.test(file))values=[...siteKeywords];
  else if(file==='404.html')values=['404','页面不存在',siteTitle,siteAuthor];
  else if(file==='archives/index.html')values=['文章归档','技术教程','开源项目','AI 工具',siteTitle,siteAuthor];
  else if(file==='categories/index.html')values=['文章分类','技术教程','项目推荐','AI 相关',siteTitle];
  else if(file==='tags/index.html')values=['文章标签','技术教程','开源项目','AI 工具',siteTitle];
  else if(file.startsWith('categories/'))values=[decodeSegment(file.split('/')[1]),'文章分类',siteTitle,...existing];
  else if(file.startsWith('tags/'))values=[decodeSegment(file.split('/')[1]),'文章标签',siteTitle,...existing];
  else{
    values=[...existing];
    if(file.startsWith('posts/')){
      values.push(...postCategoryNames($),siteTitle,siteAuthor);
    }else if(file.startsWith('projects/'))values.push(siteTitle,'开源项目','Flutter');
    else if(file.startsWith('lab/'))values.push(siteTitle,'实用工具');
    else values.push(siteTitle);
  }
  if(!values.length)values=[...siteKeywords,siteTitle];
  return uniqueList(values).slice(0,12);
}
function tdkDescription(file,$){
  const existing=cleanText(decodeEntities($('meta[name="description"]').first().attr('content')||''),160);
  if(file==='index.html'||/^page\/\d+\/index\.html$/.test(file))return cleanText(siteDescription,160);
  if(file==='404.html')return cleanText(`页面不存在或已移动，返回 ${siteTitle} 首页继续浏览项目、技术教程与实用工具。`,160);
  if(file==='archives/index.html')return cleanText(`${siteTitle} 的文章归档，按发布时间浏览全部公开教程、项目与 AI 笔记。`,160);
  if(file==='categories/index.html')return cleanText(`${siteTitle} 的文章分类索引，涵盖技术教程、项目推荐与 AI 相关内容。`,160);
  if(file==='tags/index.html')return cleanText(`${siteTitle} 的文章标签索引，按主题快速查找技术教程与项目笔记。`,160);
  if(file.startsWith('categories/'))return cleanText(`浏览 ${siteTitle}「${decodeSegment(file.split('/')[1])}」分类下的公开文章与教程。`,160);
  if(file.startsWith('tags/'))return cleanText(`浏览 ${siteTitle}「${decodeSegment(file.split('/')[1])}」标签下的公开文章与教程。`,160);
  if(existing)return existing;
  return cleanText(siteDescription,160);
}
function applyTdk($,file){
  $('meta[name="google-site-verification"],meta[name="baidu-site-verification"],meta[name="msvalidate.01"]').each((_,el)=>{
    const content=($(el).attr('content')||'').trim();
    if(!content||/^(xxx|code-xxx)$/i.test(content))$(el).remove();
  });
  $('meta').filter((_,el)=>$(el).attr('name')&&!$(el).attr('content')).remove();
  const isHome=file==='index.html'||/^page\/\d+\/index\.html$/.test(file);
  const isPost=file.startsWith('posts/');
  const is404=file==='404.html';
  let title=cleanText($('title').first().text(),160);
  if(isHome)title=siteFullTitle;
  else if(!title)title=siteTitle;
  else if(!title.includes(siteTitle))title=`${title} | ${siteTitle}`;
  if($('title').length){$('title').first().text(title);$('title').slice(1).remove();}
  else $('head').prepend($('<title>').text(title));

  const description=tdkDescription(file,$);
  const keywords=tdkKeywords(file,$);
  const sourceTags=splitKeywords($('meta[name="keywords"]').first().attr('content')||'');
  const canonical=canonicalFor(file);
  setHeadMeta($,'description',description);
  setHeadMeta($,'keywords',keywords.join(','));
  setHeadMeta($,'referrer','strict-origin-when-cross-origin');
  const existingRobots=cleanText($('meta[name="robots"]').first().attr('content')||'');
  const robots=is404?'noindex, follow':/noindex|none/i.test(existingRobots)
    ?existingRobots
    :'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  setHeadMeta($,'robots',robots);

  const canonicals=$('link[rel="canonical"]');
  if(canonicals.length){canonicals.first().attr('href',canonical);canonicals.slice(1).remove();}
  else $('head').append($('<link>').attr({rel:'canonical',href:canonical}));

  const rawImage=socialImageOverrides[file]||decodeEntities($('meta[property="og:image"]').first().attr('content')||'')||defaultSocialImage;
  let socialImage=defaultSocialImage;
  try{
    const resolved=new URL(rawImage,siteOrigin).href;
    socialImage=/\.svg(?:\?|$)/i.test(resolved)?defaultSocialImage:resolved;
  }catch{}
  const categories=postCategoryNames($).map(value=>cleanText(value,40));
  let published='';let modified='';
  if(isPost){
    const times=uniqueList($('#post-meta time[datetime]').map((_,el)=>$(el).attr('datetime')||'').get()).sort();
    published=cleanText($('meta[property="article:published_time"]').first().attr('content')||times[0]||'',40);
    modified=cleanText($('meta[property="article:modified_time"]').first().attr('content')||times[times.length-1]||published,40);
  }

  setHeadMeta($,'og:type',isPost?'article':'website','property');
  setHeadMeta($,'og:title',title,'property');
  setHeadMeta($,'og:description',description,'property');
  setHeadMeta($,'og:url',canonical,'property');
  setHeadMeta($,'og:site_name',siteTitle,'property');
  setHeadMeta($,'og:locale','zh_CN','property');
  setHeadMeta($,'og:image',socialImage,'property');
  setHeadMeta($,'twitter:card',isPost||socialImageOverrides[file]?'summary_large_image':'summary');
  setHeadMeta($,'twitter:title',title);
  setHeadMeta($,'twitter:description',description);
  setHeadMeta($,'twitter:image',socialImage);
  setHeadMeta($,'twitter:url',canonical);

  $('meta[property^="article:"]').filter((_,el)=>!$(el).attr('content')).remove();
  if(isPost){
    setHeadMeta($,'article:author',siteAuthor,'property');
    if(published)setHeadMeta($,'article:published_time',published,'property');
    if(modified)setHeadMeta($,'article:modified_time',modified,'property');
    if(categories[0])setHeadMeta($,'article:section',categories[0],'property');
    $('meta[property="article:tag"]').remove();
    const tags=(sourceTags.length?sourceTags:keywords).filter(tag=>tag!==siteTitle&&tag!==siteAuthor).slice(0,8);
    for(const tag of tags)$('head').append($('<meta>').attr({property:'article:tag',content:tag}));
  }else{
    ['article:author','article:published_time','article:modified_time','article:section','article:tag'].forEach(key=>setHeadMeta($,key,'','property'));
  }

  $('script[data-tdk-jsonld]').remove();
  const pageHeading=cleanText($('#post-info .post-title,.page-title,h1').first().text()||title.replace(/\s*\|\s*[^|]+$/,''),120);
  let structured;
  if(isHome){
    structured={
      '@context':'https://schema.org','@type':'WebSite',name:siteFullTitle,alternateName:siteTitle,
      url:siteOrigin.href,description,image:socialImage,inLanguage:siteLanguage,
      author:{'@type':'Person',name:siteAuthor,url:new URL('/about/',siteOrigin).href},
    };
  }else if(isPost){
    structured={
      '@context':'https://schema.org','@type':'BlogPosting',headline:pageHeading,description,
      url:canonical,mainEntityOfPage:{'@type':'WebPage','@id':canonical},
      datePublished:published||undefined,dateModified:modified||published||undefined,
      author:{'@type':'Person',name:siteAuthor,url:new URL('/about/',siteOrigin).href},
      publisher:{'@type':'Person',name:siteTitle,url:siteOrigin.href},
      image:[socialImage],keywords:sourceTags.join(', '),articleSection:categories[0]||undefined,
      inLanguage:siteLanguage,
    };
  }else{
    structured={
      '@context':'https://schema.org','@type':'WebPage',name:title,description,url:canonical,
      inLanguage:siteLanguage,isPartOf:{'@type':'WebSite',name:siteFullTitle,url:siteOrigin.href},
      about:file.startsWith('projects/')?{'@type':'SoftwareApplication',name:pageHeading,applicationCategory:'UtilitiesApplication'}:undefined,
    };
  }
  $('head').append($('<script>').attr({type:'application/ld+json','data-tdk-jsonld':''}).text(JSON.stringify(structured).replace(/</g,'\\u003c')));
}
// The theme also ships a legacy favicon.ico; serve our brand at both compatibility URLs.
copy('source/favicon.ico','favicon.ico');copy('source/favicon.ico','img/favicon.ico');
const list=['pjax/pjax.min.js','vanilla-lazyload/dist/lazyload.iife.min.js','medium-zoom/dist/medium-zoom.min.js','node-snackbar/dist/snackbar.min.css','node-snackbar/dist/snackbar.min.js','flickr-justified-gallery/dist/fjGallery.min.js','flickr-justified-gallery/dist/fjGallery.css','anzhiyu-theme-static/waterfall/waterfall.js','anzhiyu-theme-static/accesskey/accesskey.js','anzhiyu-theme-static/gsap/gsap.min.js','anzhiyu-theme-static/countup/countup.js','mermaid/dist/mermaid.min.js','katex/dist/katex.min.css','katex/dist/contrib/copy-tex.min.js'];
for(const file of list){copy('node_modules/'+file,'pluginsSrc/'+file);}
const icon='anzhiyu-theme-static/icon';for(const file of fs.readdirSync('node_modules/'+icon)){if(fs.statSync('node_modules/'+icon+'/'+file).isFile())copy('node_modules/'+icon+'/'+file,'pluginsSrc/'+icon+'/'+file);}
for(const name of fs.readdirSync('node_modules/katex/dist/fonts'))copy('node_modules/katex/dist/fonts/'+name,'pluginsSrc/katex/dist/fonts/'+name);
copy('node_modules/qrcodejs/qrcode.min.js','vendor/qrcode.js');copy('node_modules/anzhiyu-theme-static/swiper/swiper.min.css','vendor/swiper.css');copy('node_modules/anzhiyu-theme-static/swiper/swiper.min.js','vendor/swiper.js');
for(const name of ['pjax','vanilla-lazyload','medium-zoom','node-snackbar','flickr-justified-gallery','qrcodejs','katex','mermaid','anzhiyu-theme-static','hexo-theme-anzhiyu'])for(const fn of fs.readdirSync('node_modules/'+name).filter(x=>/^(license|licence|copying|notice)(\.|$)/i.test(x)))copy('node_modules/'+name+'/'+fn,'licenses/'+name+'/'+fn);
const sample=(fs.existsSync(dest('posts'))?fs.readdirSync(dest('posts')):[]).map(slug=>dest('posts/'+slug+'/index.html')).find(file=>fs.existsSync(file));
// Hexo's archive generator can omit the index while there are no published articles.
if(!sample&&!fs.existsSync(dest('archives/index.html'))){
 const template=load(fs.readFileSync(dest('categories/index.html'),'utf8'));
 template('title').text('归档 | '+siteTitle);
 template('link[rel=canonical],meta[property="og:url"]').each((_,el)=>{
   const item=template(el);item.attr(el.name==='link'?'href':'content','https://dearlicy.github.io/archives/');
 });
 template('meta[property="og:title"]').attr('content','归档 | '+siteTitle);
 template('#page h1').first().text('归档');
 template('#article-container').html('<p>暂无已发布文章。</p>');
 fs.mkdirSync(dest('archives'),{recursive:true});fs.writeFileSync(dest('archives/index.html'),template.html());
}
// Keep the three native home shortcuts useful without publishing placeholder articles.
for(const category of ['技术教程','项目推荐','AI相关']){
 const rel='categories/'+category+'/index.html';
 if(fs.existsSync(dest(rel)))continue;
 const template=load(fs.readFileSync(dest('categories/index.html'),'utf8'));
 template('title').text(category+' | '+siteTitle);
 const url='https://dearlicy.github.io/categories/'+encodeURIComponent(category)+'/';
 template('link[rel=canonical]').attr('href',url);
 template('meta[property="og:url"]').attr('content',url);
 template('meta[property="og:title"]').attr('content',category+' | '+siteTitle);
 template('#page h1').first().text(category);
 template('#page').addClass('site-empty-page');
 template('#tag-page-tags').empty().append(emptyState('此分类暂无文章','articles','','<a href="/">回到首页</a>','site-collection-empty'));
 fs.mkdirSync(path.dirname(dest(rel)),{recursive:true});fs.writeFileSync(dest(rel),template.html());
}
if(!sample&&!fs.existsSync(dest('atom.xml'))){
 fs.writeFileSync(dest('atom.xml'),`<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom"><title>${siteTitle}</title><id>https://dearlicy.github.io/</id><link href="https://dearlicy.github.io/"/><link rel="self" href="https://dearlicy.github.io/atom.xml"/><updated>2026-12-20T00:00:00Z</updated><author><name>${siteAuthor}</name></author></feed>
`);
}
const catalog=categoryCatalog(fs.readFileSync(dest('categories/index.html'),'utf8'));
const pinnedGithub=JSON.parse(fs.readFileSync('source/_data/github-profile.json','utf8'));
const freshGithub=process.env.GITHUB_ACTIONS==='true'?await refreshGithubProfile():null;
const profile=freshGithub?.login==='DearLicy'?freshGithub:pinnedGithub;
const profileName=typeof profile.name==='string'&&profile.name.trim()?profile.name.trim().slice(0,64):'DearLicy';
const profileBio=typeof profile.bio==='string'?profile.bio.trim().slice(0,180):'';
const friendPosts=await loadFriendPosts();
const friendAssets=Object.fromEntries(['friend-links-native.css','friend-links-native.js','about-profile.css','site-support.css','reward-console.js','grok-palette.css','a11y.css','project-pages.css','category-pages.css','edgetunnel.css','edgetunnel.js','edgetunnel-qrcode.js'].map(name=>{
 const version=createHash('sha256').update(fs.readFileSync(dest('assets/'+name))).digest('hex').slice(0,12);
 return [name,'/assets/'+name+'?v='+version];
}));
const recentCard=sample?load(fs.readFileSync(sample,'utf8'))('.card-recent-post').first().toString():'';
for(const file of fs.readdirSync(out,{recursive:true}).filter(x=>x.endsWith('.html'))){
  if(file==='lab/grokbot/index.html')continue; // The dependency-free lab has its own complete document.
  let html=fs.readFileSync(dest(file),'utf8');const $=load(html,{decodeEntities:false});
  $('meta[name=viewport]').attr('content','width=device-width, initial-scale=1');
  // Full navigation is required: the self-contained demo does not have Hexo PJAX roots.
  $('a[href="/lab/grokbot/"],a[href^="/lab/grokbot/#"]').attr({target:'_blank',rel:'noopener noreferrer','data-no-instant':''});
  $('head link[href="/assets/a11y.css"]').attr('href',friendAssets['a11y.css']);
  // Load CountUp before PJAX can mount /about/, whose inline script calls it on pjax:complete.
  if(!$('script[src="/pluginsSrc/anzhiyu-theme-static/countup/countup.js"]').length){
    $('head').append($('<script>').attr({defer:'',src:'/pluginsSrc/anzhiyu-theme-static/countup/countup.js'}));
  }
  // Keep the embedded launcher available when the visitor arrives through PJAX.
  $('head').append(
    $('<link>').attr({rel:'stylesheet',href:friendAssets['edgetunnel.css']}),
    $('<meta>').attr({name:'edgetunnel-api',content:'https://dearlicy-edgetunnel.pages.dev'}),
    $('<script>').attr({defer:'',src:friendAssets['edgetunnel-qrcode.js']}),
    $('<script>').attr({defer:'',src:friendAssets['edgetunnel.js']})
  );
  $('script[src="/js/utils.js"]').attr('src','/js/utils.js?v=essay-swiper-ready');
  $('head link[rel="icon"],head link[rel="shortcut icon"],head link[rel="apple-touch-icon"]').remove();
  $('head').append('<link rel="icon" type="image/png" sizes="32x32" href="/art/brand/icon-32.png"><link rel="icon" type="image/svg+xml" href="/art/brand/dearlicy.svg"><link rel="apple-touch-icon" sizes="180x180" href="/art/brand/apple-touch-icon.png">');
  $('script[src="https://cdn.cbd.int/qrcodejs@1.0.0/qrcode.min.js"]').attr('src','/vendor/qrcode.js');
  $('link[rel=preconnect]').filter((_,el)=>!$(el).attr('href')||/^\/\//.test($(el).attr('href'))).remove();
  $('.bber-reply,.album-reply').remove(); // upstream links to a comment service not used by these collections
  if($('#swiper_container').length&&!$('script[src="/vendor/swiper.js"]').length)$('head').append('<script src="/vendor/swiper.js"></script>');
  $('a[href="/tags"]').attr('href','/tags/');$('.search-close-button').attr('aria-label','关闭搜索');$('#local-search-input input').attr('aria-label','搜索本站');
  // Leave out personal cards where no actual data was supplied.
  $('.personalities,.myphoto,.game-yuanshen,.comic-content,.like-music').remove();
  $('#about-page > .author-content').filter((_, item)=>!$(item).children().length).remove();
  if(file==='index.html'&&recentCard)$('#aside-content .card-announcement').after(recentCard);
  // GitHub bio is plain text, not trusted HTML. Keep one description instead of a second site slogan.
  const profileCard=$('.card-info');
  // Keep this in the head even when PJAX starts on a page without an author card.
  $('head').append('<link rel="stylesheet" href="/assets/profile-card.css"><link rel="stylesheet" href="/assets/empty-state.css"><link rel="stylesheet" href="/assets/friend-circle.css"><script defer src="/assets/friend-circle.js"></script>'); 
  $('head').append($('<link>').attr({rel:'stylesheet',href:friendAssets['friend-links-native.css']}), $('<script>').attr({defer:'',src:friendAssets['friend-links-native.js']}));
  for(const name of ['about-profile.css','site-support.css'])$('head').append($('<link>').attr({rel:'stylesheet',href:friendAssets[name]}));
  // Keep project styles available when the visitor arrives through PJAX.
  $('head').append($('<link>').attr({rel:'stylesheet',href:friendAssets['project-pages.css']}));
  if(file==='projects/index.html'){
    $('#page').addClass('project-index-page');
    renderProjectProfile($,{profile,snapshot:pinnedGithub,name:profileName,bio:profileBio});
  } else if(/^projects\/(?:dramora|jmora)\/index\.html$/.test(file))renderProjectArticle($);
  // There are at most two visible project covers. Load them directly, including after PJAX.
  if(file.startsWith('projects/'))$('#article-container .project-poster[data-lazy-src]').each((_,el)=>{
    const img=$(el);img.attr('src',img.attr('data-lazy-src')).addClass('nolazyload').removeAttr('data-lazy-src onerror');
  });


  if(file==='about/index.html')renderAbout($,{...profile,name:profileName,bio:profileBio,hasBlogGuide:fs.existsSync(dest('posts/building-this-blog/index.html'))});
  renderArticleSupport($,file);
  retainRewardConsole($);
  $('head').append($('<link>').attr({rel:'stylesheet',href:friendAssets['grok-palette.css']}),
    $('<script>').attr({defer:'',src:friendAssets['reward-console.js']}));
  if(file==='fcircle/index.html')renderCircle($,friendPosts);
  // Leave article and home sidebars native. Also covers synthesized taxonomy pages and future standalone pages.
  if($('#content-inner').length&&!$('#recent-posts,#post').length){
    $('#content-inner').addClass('hide-aside');
    $('#aside-content,#hide-aside-btn').remove();
  }
  if(file==='lab/edgetunnel/index.html'){
    $('#content-inner').addClass('edgetunnel-layout');
    $('#page').addClass('edgetunnel-page');
  }
  if(file==='link/index.html')renderFriendLinks($,friendPosts);
  profileCard.find('.author-info__description').remove();
  profileCard.find('.author-info__name').text(profileName);
  profileCard.find('.author-info__desc').text(profileBio);
  profileCard.find('.author-info-avatar img.avatar-img').attr('alt',profileName+' 的 GitHub 头像');
  const interaction=$('#card-newest-comments');
  interaction.find('.author-content-item-title').text('留言与讨论');
  interaction.find('.aside-list').empty().append('<p>文章评论由 GitHub Discussions 提供。</p><a href="/comments/">打开留言板</a> · <a href="https://github.com/DearLicy/dearlicy.github.io/discussions?discussions_q=sort%3Aupdated">在 GitHub 查看讨论</a>');
  $('#keyboard-tips .keybordItem').each((_, item)=>{const key=$(item).find('.key').text().trim().split(' ').pop();if(key==='M')$(item).remove();if(key==='F')$(item).find('.keyContent .content').text('朋友圈');});
  const digest=$('#bbTimeList');
  if(digest.length){digest.find('a').attr('href','/essay/');digest.find('.bber-gotobb').attr('aria-label','查看全部站点短记');digest.find('.bber-logo').attr('title','站点短记');}
  if($('.mermaid-wrap').length){$('script').filter((_,el)=>$(el).text().includes('const mermaidDefinition')).each((_,el)=>{$(el).text($(el).text().replace("const mermaidSrc = item.firstElementChild","item.querySelectorAll('svg').forEach(svg=>svg.remove());\n        const mermaidSrc = item.firstElementChild"));});}
  if($('#about-page').length)$('script').filter((_,el)=>$(el).text().includes('function initAboutPage()')).attr('data-pjax','');
  $('.post-copyright-info').html('本站文章的作者与原文链接以本页标注为准。转用前请查看 <a href="/privacy/">站点说明</a>。');
  // Null upstream image fallback is sometimes rendered as href="undefined" in catalog pages.
  $('link:not([href]),link[href=undefined]').remove();
  if($('#giscus-wrap').length){
    const url='https://github.com/DearLicy/dearlicy.github.io/discussions';
    const term=file.replace(/index\.html$/,'');
    const links=$('#post-comment .comment-randomInfo').addClass('giscus-links').empty();
    links.append($('<a>').attr({href:url+'?discussions_q='+encodeURIComponent('in:title "'+term+'"'),title:'到 GitHub 查看这个页面的讨论'}).text('GitHub 讨论'));
    links.append($('<a>').attr('href','/privacy/').text('隐私'));
  }
  if(!sample){
   const notice={'archives/index.html':'暂无已发布文章。','tags/index.html':'暂无标签。','categories/index.html':'暂无分类。'}[file];
   if(notice){
     const box=$('#article-container,#tag-page-tags').first();
     $('#page').addClass('site-empty-page');
     (box.length?box.empty():$('#page')).append(emptyState(notice.replace(/。$/,''),file==='tags/index.html'?'tags':'articles','','<a href="/projects/">看看项目</a>','site-collection-empty'));
   }
   $('#randomPost_button,#nav [title*="随机"],#rightMenu a[onclick*="toRandomPost"]').remove();
  }
  $('head').append($('<link>').attr({rel:'stylesheet',href:friendAssets['category-pages.css']}));
  renderCategoryPages($,file,catalog);
  // Configured home topics are available when they have real posts.
  $('a[href^="/categories/"]').each((_,el)=>{
    const link=$(el), value=link.attr('href');
    if(value==='/categories/')return;
    let local;try{local=decodeURIComponent(value)}catch{return}
    if(!fs.existsSync(dest(local.replace(/^\//,'')+'index.html')))link.closest('.categoryBar-list-item,.categoryItem').remove(),link.remove();
  });
  configureComments($,file);
  renderSiteNavigation($,file,{name:profileName});
  fs.writeFileSync(dest(file),$.html());
}
for(const file of fs.readdirSync(out,{recursive:true}).filter(x=>x.endsWith('.html'))){
  const html=fs.readFileSync(dest(file),'utf8');
  const $=load(html,{decodeEntities:false});
  applyTdk($,file);
  fs.writeFileSync(dest(file),$.html());
}
const sitemapFile=dest('sitemap.xml');
if(fs.existsSync(sitemapFile)){
  let sitemapXml=fs.readFileSync(sitemapFile,'utf8');
  sitemapXml=sitemapXml.replace(/<loc>([^<]+)<\/loc>/g,(full,loc)=>{
    try{
      const target=new URL(loc);
      if(target.origin===siteOrigin.origin&&target.pathname.endsWith('/index.html')){
        target.pathname=target.pathname.slice(0,-'index.html'.length);
        return `<loc>${target.href}</loc>`;
      }
      if(target.origin===siteOrigin.origin&&target.pathname==='/index.html')return `<loc>${siteOrigin.href}</loc>`;
    }catch{}
    return full;
  });
  sitemapXml=sitemapXml.replace(/\s*<url>\s*<loc>https:\/\/dearlicy\.github\.io\/404\.html<\/loc>[\s\S]*?<\/url>/g,'');
  const grokUrl=new URL('/lab/grokbot/',siteOrigin).href;
  if(fs.existsSync(dest('lab/grokbot/index.html'))&&!sitemapXml.includes(`<loc>${grokUrl}</loc>`)){
    const today=new Intl.DateTimeFormat('en-CA',{timeZone:siteConfig.timezone||'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    const entry=`  <url>\n    <loc>${grokUrl}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>\n`;
    sitemapXml=sitemapXml.replace('</urlset>',entry+'</urlset>');
  }
  fs.writeFileSync(sitemapFile,sitemapXml);
}
configureCommentSearch(dest('search.xml'));
const main=fs.readFileSync(dest('js/main.js'),'utf8');
fs.writeFileSync(dest('js/main.js'),main
  .replace('anzhiyu.musicToggle();\n              break;','if (GLOBAL_CONFIG.navMusic) anzhiyu.musicToggle();\n              break;'));
const utils=fs.readFileSync(dest('js/utils.js'),'utf8');
// PJAX can reach the homepage before its on-demand Swiper script has loaded.
fs.writeFileSync(dest('js/utils.js'),utils
 .replace('document.getElementById("loading-box").classList.add("loaded");','document.getElementById("loading-box")?.classList.add("loaded");')
 .replace('let essay_bar_swiper = new Swiper(".essay_bar_swiper_container", {',
  'const essay = document.querySelector(".essay_bar_swiper_container");\n      if (!essay || essay.swiper || typeof window.Swiper !== "function") return;\n      let essay_bar_swiper = new window.Swiper(essay, {'));
fs.writeFileSync(dest('.nojekyll'),'');
