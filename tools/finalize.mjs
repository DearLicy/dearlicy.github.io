// Upstream remains unmodified. Only apply documented integration fixes to generated output.
import fs from 'node:fs';import path from 'node:path';import {load} from 'cheerio';
const out='public',dest=(p)=>path.join(out,p),copy=(src,p)=>{fs.mkdirSync(path.dirname(dest(p)),{recursive:true});fs.copyFileSync(src,dest(p));};
const list=['pjax/pjax.min.js','vanilla-lazyload/dist/lazyload.iife.min.js','medium-zoom/dist/medium-zoom.min.js','node-snackbar/dist/snackbar.min.css','node-snackbar/dist/snackbar.min.js','flickr-justified-gallery/dist/fjGallery.min.js','flickr-justified-gallery/dist/fjGallery.css','anzhiyu-theme-static/waterfall/waterfall.js','anzhiyu-theme-static/accesskey/accesskey.js'];
for(const file of list){copy('node_modules/'+file,'pluginsSrc/'+file);}
const icon='anzhiyu-theme-static/icon';for(const file of fs.readdirSync('node_modules/'+icon)){if(fs.statSync('node_modules/'+icon+'/'+file).isFile())copy('node_modules/'+icon+'/'+file,'pluginsSrc/'+icon+'/'+file);}
copy('node_modules/qrcodejs/qrcode.min.js','vendor/qrcode.js');copy('node_modules/anzhiyu-theme-static/swiper/swiper.min.css','vendor/swiper.css');copy('node_modules/anzhiyu-theme-static/swiper/swiper.min.js','vendor/swiper.js');
for(const name of ['pjax','vanilla-lazyload','medium-zoom','node-snackbar','flickr-justified-gallery','qrcodejs','anzhiyu-theme-static','hexo-theme-anzhiyu'])for(const fn of fs.readdirSync('node_modules/'+name).filter(x=>/^(license|licence|copying|notice)(\.|$)/i.test(x)))copy('node_modules/'+name+'/'+fn,'licenses/'+name+'/'+fn);
for(const file of fs.readdirSync(out,{recursive:true}).filter(x=>x.endsWith('.html'))){let html=fs.readFileSync(dest(file),'utf8');const $=load(html,{decodeEntities:false});
  $('meta[name=viewport]').attr('content','width=device-width, initial-scale=1');
  $('script[src="https://cdn.cbd.int/qrcodejs@1.0.0/qrcode.min.js"]').attr('src','/vendor/qrcode.js');
  $('link[rel=preconnect]').filter((_,el)=>!$(el).attr('href')||/^\/\//.test($(el).attr('href'))).remove();
  // Console renders upstream payment QR entries independently of reward.enable; never show demo accounts.
  $('.console-card-group-reward,.post-reward,.rewardMain').remove();
  $('.bber-reply,.album-reply').remove(); // upstream links to a comment service not used by these collections
  if($('#swiper_container').length&&!$('script[src="/vendor/swiper.js"]').length)$('head').append('<script src="/vendor/swiper.js"></script>');
  $('a[href="/tags"]').attr('href','/tags/');$('.search-close-button').attr('aria-label','关闭搜索');$('#local-search-input input').attr('aria-label','搜索本站');
  // Null upstream image fallback is sometimes rendered as href="undefined" in catalog pages.
  $('link:not([href]),link[href=undefined]').remove();
  if(file.startsWith('posts/')){const title=$('meta[property="og:title"]').attr('content')||$('title').text().split(' | ')[0];const url='https://github.com/DearLicy/dearlicy.github.io/discussions';const nav=$('<aside class="site-discuss" aria-label="本文讨论"></aside>');nav.append($('<strong>').text('读完这篇文章？'));nav.append($('<p>').text('使用 GitHub 账号参与留言、回复或订阅通知。'));nav.append($('<a>').attr('href',url+'?discussions_q='+encodeURIComponent('in:title '+title)).text('查看本文讨论'));nav.append(' · ');nav.append($('<a>').attr('href',url+'/new/choose').text('发起讨论'));$('#article-container').after(nav);}
  fs.writeFileSync(dest(file),$.html());
}
fs.writeFileSync(dest('.nojekyll'),'');