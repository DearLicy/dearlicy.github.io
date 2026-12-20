// Upstream remains unmodified. Only apply documented integration fixes to generated output.
import fs from 'node:fs';import path from 'node:path';import {load} from 'cheerio';
import {configureComments,configureCommentSearch} from './comment-provider.mjs';
const out='public',dest=(p)=>path.join(out,p),copy=(src,p)=>{fs.mkdirSync(path.dirname(dest(p)),{recursive:true});fs.copyFileSync(src,dest(p));};
const list=['pjax/pjax.min.js','vanilla-lazyload/dist/lazyload.iife.min.js','medium-zoom/dist/medium-zoom.min.js','node-snackbar/dist/snackbar.min.css','node-snackbar/dist/snackbar.min.js','flickr-justified-gallery/dist/fjGallery.min.js','flickr-justified-gallery/dist/fjGallery.css','anzhiyu-theme-static/waterfall/waterfall.js','anzhiyu-theme-static/accesskey/accesskey.js','anzhiyu-theme-static/gsap/gsap.min.js','anzhiyu-theme-static/countup/countup.js','mermaid/dist/mermaid.min.js','katex/dist/katex.min.css','katex/dist/contrib/copy-tex.min.js'];
for(const file of list){copy('node_modules/'+file,'pluginsSrc/'+file);}
const icon='anzhiyu-theme-static/icon';for(const file of fs.readdirSync('node_modules/'+icon)){if(fs.statSync('node_modules/'+icon+'/'+file).isFile())copy('node_modules/'+icon+'/'+file,'pluginsSrc/'+icon+'/'+file);}
for(const name of fs.readdirSync('node_modules/katex/dist/fonts'))copy('node_modules/katex/dist/fonts/'+name,'pluginsSrc/katex/dist/fonts/'+name);
copy('node_modules/qrcodejs/qrcode.min.js','vendor/qrcode.js');copy('node_modules/anzhiyu-theme-static/swiper/swiper.min.css','vendor/swiper.css');copy('node_modules/anzhiyu-theme-static/swiper/swiper.min.js','vendor/swiper.js');
for(const name of ['pjax','vanilla-lazyload','medium-zoom','node-snackbar','flickr-justified-gallery','qrcodejs','katex','mermaid','anzhiyu-theme-static','hexo-theme-anzhiyu'])for(const fn of fs.readdirSync('node_modules/'+name).filter(x=>/^(license|licence|copying|notice)(\.|$)/i.test(x)))copy('node_modules/'+name+'/'+fn,'licenses/'+name+'/'+fn);
const sample=fs.readdirSync(dest('posts')).map(slug=>dest('posts/'+slug+'/index.html')).find(file=>fs.existsSync(file));
const recentCard=sample?load(fs.readFileSync(sample,'utf8'))('.card-recent-post').first().toString():'';
for(const file of fs.readdirSync(out,{recursive:true}).filter(x=>x.endsWith('.html'))){let html=fs.readFileSync(dest(file),'utf8');const $=load(html,{decodeEntities:false});
  $('meta[name=viewport]').attr('content','width=device-width, initial-scale=1');
  $('script[src="https://cdn.cbd.int/qrcodejs@1.0.0/qrcode.min.js"]').attr('src','/vendor/qrcode.js');
  $('link[rel=preconnect]').filter((_,el)=>!$(el).attr('href')||/^\/\//.test($(el).attr('href'))).remove();
  // Console renders upstream payment QR entries independently of reward.enable; never show demo accounts.
  $('.console-card-group-reward,.post-reward,.rewardMain').remove();
  $('.bber-reply,.album-reply').remove(); // upstream links to a comment service not used by these collections
  if($('#swiper_container').length&&!$('script[src="/vendor/swiper.js"]').length)$('head').append('<script src="/vendor/swiper.js"></script>');
  $('a[href="/tags"]').attr('href','/tags/');$('.search-close-button').attr('aria-label','关闭搜索');$('#local-search-input input').attr('aria-label','搜索本站');
  // Leave out personal cards where no actual data was supplied.
  $('.personalities,.myphoto,.game-yuanshen,.comic-content,.like-music').remove();
  $('#about-page > .author-content').filter((_, item)=>!$(item).children().length).remove();
  if(file==='index.html'&&recentCard)$('#aside-content .card-announcement').after(recentCard);
  const interaction=$('#card-newest-comments');
  interaction.find('.author-content-item-title').text('留言与讨论');
  interaction.find('.aside-list').empty().append('<p>文章评论由 GitHub Discussions 提供。</p><a href="/comments/">打开留言板</a> · <a href="https://github.com/DearLicy/dearlicy.github.io/discussions?discussions_q=sort%3Aupdated">在 GitHub 查看讨论</a>');
  $('#keyboard-tips .keybordItem').each((_, item)=>{const key=$(item).find('.key').text().trim().split(' ').pop();if(key==='M')$(item).remove();if(key==='F')$(item).find('.keyContent .content').text('站点短记');});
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
  configureComments($,file);
  fs.writeFileSync(dest(file),$.html());
}
configureCommentSearch(dest('search.xml'));
const main=fs.readFileSync(dest('js/main.js'),'utf8');
fs.writeFileSync(dest('js/main.js'),main
  .replace('pjax.loadUrl("/fcircle/");','pjax.loadUrl("/essay/");')
  .replace('anzhiyu.musicToggle();\n              break;','if (GLOBAL_CONFIG.navMusic) anzhiyu.musicToggle();\n              break;')
  .replace('if (GLOBAL_CONFIG_SITE.postMainColor) {\n        let value = GLOBAL_CONFIG_SITE.postMainColor;',
  'if (GLOBAL_CONFIG_SITE.postMainColor || GLOBAL_CONFIG.mainTone.mode === "local") {\n        let value = GLOBAL_CONFIG_SITE.postMainColor || "#425aef";'));
const utils=fs.readFileSync(dest('js/utils.js'),'utf8');
fs.writeFileSync(dest('js/utils.js'),utils.replace('document.getElementById("loading-box").classList.add("loaded");','document.getElementById("loading-box")?.classList.add("loaded");'));
fs.writeFileSync(dest('.nojekyll'),'');