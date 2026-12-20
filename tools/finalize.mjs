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
 template('title').text('归档 | 李初一');
 template('link[rel=canonical],meta[property="og:url"]').each((_,el)=>{
   const item=template(el);item.attr(el.name==='link'?'href':'content','https://dearlicy.github.io/archives/');
 });
 template('meta[property="og:title"]').attr('content','归档 | 李初一');
 template('#page h1').first().text('归档');
 template('#article-container').html('<p>暂无已发布文章。</p>');
 fs.mkdirSync(dest('archives'),{recursive:true});fs.writeFileSync(dest('archives/index.html'),template.html());
}
// Keep the three native home shortcuts useful without publishing placeholder articles.
for(const category of ['技术教程','项目推荐','AI相关']){
 const rel='categories/'+category+'/index.html';
 if(fs.existsSync(dest(rel)))continue;
 const template=load(fs.readFileSync(dest('categories/index.html'),'utf8'));
 template('title').text(category+' | 李初一');
 const url='https://dearlicy.github.io/categories/'+encodeURIComponent(category)+'/';
 template('link[rel=canonical]').attr('href',url);
 template('meta[property="og:url"]').attr('content',url);
 template('meta[property="og:title"]').attr('content',category+' | 李初一');
 template('#page h1').first().text(category);
 template('#page').addClass('site-empty-page');
 template('#tag-page-tags').empty().append(emptyState('此分类暂无文章','articles','','<a href="/">回到首页</a>','site-collection-empty'));
 fs.mkdirSync(path.dirname(dest(rel)),{recursive:true});fs.writeFileSync(dest(rel),template.html());
}
if(!sample&&!fs.existsSync(dest('atom.xml'))){
 fs.writeFileSync(dest('atom.xml'),`<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom"><title>李初一</title><id>https://dearlicy.github.io/</id><link href="https://dearlicy.github.io/"/><link rel="self" href="https://dearlicy.github.io/atom.xml"/><updated>2026-12-20T00:00:00Z</updated><author><name>李初一</name></author></feed>
`);
}
const catalog=categoryCatalog(fs.readFileSync(dest('categories/index.html'),'utf8'));
const pinnedGithub=JSON.parse(fs.readFileSync('source/_data/github-profile.json','utf8'));
const freshGithub=process.env.GITHUB_ACTIONS==='true'?await refreshGithubProfile():null;
const profile=freshGithub?.login==='DearLicy'?freshGithub:pinnedGithub;
const profileName=typeof profile.name==='string'&&profile.name.trim()?profile.name.trim().slice(0,64):'DearLicy';
const profileBio=typeof profile.bio==='string'?profile.bio.trim().slice(0,180):'';
const friendPosts=await loadFriendPosts();
const friendAssets=Object.fromEntries(['friend-links-native.css','friend-links-native.js','about-profile.css','site-support.css','reward-console.js','grok-palette.css','a11y.css','project-pages.css','category-pages.css','cf-node-launcher.css','cf-node-launcher.js','cf-node-launcher-qrcode.js'].map(name=>{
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
    $('<link>').attr({rel:'stylesheet',href:friendAssets['cf-node-launcher.css']}),
    $('<meta>').attr({name:'cf-launcher-api',content:'https://dearlicy-edge-kit.pages.dev'}),
    $('<script>').attr({defer:'',src:friendAssets['cf-node-launcher-qrcode.js']}),
    $('<script>').attr({defer:'',src:friendAssets['cf-node-launcher.js']})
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
  if(file==='lab/cf-node-launcher/index.html'){
    $('#content-inner').addClass('cf-node-launcher-layout');
    $('#page').addClass('cf-node-launcher-page');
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
