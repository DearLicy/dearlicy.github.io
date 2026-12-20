// Keep the theme's single, site-wide payment card. Fail the build if the configured payee files change.
export function retainRewardConsole($){
 const console=$('#console');
 const card=console.find('.console-card-group-reward > .reward-all');
 const images=card.find('img');
 const themeAction=console.find('.button-group .darkmode_switchbutton').parent();
 const qrSource=el=>$(el).attr('data-lazy-src') || $(el).attr('src');
 if(console.length!==1||card.length!==1||images.map((_,el)=>qrSource(el)).get().join('|')!=='/art/support/wechat.png|/art/support/alipay.png')
  throw Error('Unexpected upstream console payment configuration');
 if(themeAction.length!==1)throw Error('Expected the native console theme action');
 card.parent().attr({id:'site-console-payment','aria-label':'赞赏收款码','role':'region'});
 themeAction.after('<div class="console-btn-item"><button type="button" class="site-console-sponsor" aria-label="打赏" title="打赏" aria-expanded="false" aria-controls="site-console-payment" data-console-sponsor><i class="anzhiyufont anzhiyu-icon-hand-heart-fill" aria-hidden="true"></i></button></div>');
 images.each((_,el)=>$(el).attr({src:qrSource(el),loading:'eager'}).removeAttr('data-lazy-src').removeAttr('onerror').addClass('no-lightbox'));
 card.find('a').attr({rel:'noopener noreferrer','data-no-instant':''});
 console.attr({role:'dialog','aria-label':'中控台','aria-modal':'true','aria-hidden':'true',inert:''});
 console.prepend('<button type="button" class="site-console-close" aria-label="关闭中控台" data-console-close>×</button>');
 $('#nav label[for="center-console"]').attr({role:'button',tabindex:'0','aria-label':'打开中控台','aria-controls':'console'});
}

export function renderArticleSupport($,file){
 // Keep all upstream visibility rules and button handlers; label the icon-only controls.
 $('#rightside :is(a,button)[title]').each((_,el)=>$(el).attr('aria-label',$(el).attr('title')));
 if(!/^posts\/[^/]+\/index\.html$/.test(file))return;
 const native=$('.post-reward').first().remove();
 $('#quit-box').remove();
 const card=$('#post .post-copyright').first();
 if(!card.length)return; // Honor a post opting out of the theme's copyright section.
 const author=card.find('.post-copyright__author_name').text().trim();
 const nativeAvatar=card.find('.post-copyright__author_img_front');
 const avatar=nativeAvatar.attr('data-lazy-src') || nativeAvatar.attr('src') || '/art/avatar.jpg';
 const badge=card.find('.post-copyright__original,.post-copyright__reprint').first();
 const original=badge.text().trim();
 const title=card.find('.post-copyright-title').text().trim() || $('#post-title').text().trim();
 const canonical=$('link[rel="canonical"]').attr('href') || new URL(file.replace(/index\.html$/,''),'https://dearlicy.github.io/').href;
 const source=badge.attr('href') || canonical;
 card.empty().addClass('site-editorial site-support').attr({id:'support-article',role:'region','aria-labelledby':'support-article-heading'}).append(`
  <header class="ed-head">
   <a class="ed-avatar" href="/about/"><img alt="" width="56" height="56"></a>
   <div class="ed-byline"><div class="ed-labels"><span class="ed-kind"></span><span class="ed-author"></span></div>
    <h2 id="support-article-heading"><a class="ed-title"></a></h2>
   </div>
  </header>
  <div class="ed-foot">
   <div class="ed-share-tools">
    <details class="ed-share" name="ed-panel"><summary><i aria-hidden="true" class="anzhiyufont anzhiyu-icon-qrcode"></i> 扫码阅读</summary>
     <div class="ed-share-panel"><div id="qrcode" role="img" aria-label="本文阅读二维码"></div><small>用手机打开本文</small></div></details>
    <button type="button" class="ed-copy" id="post-share-url" onclick="rm.copyPageUrl(this.dataset.permalink)"><i aria-hidden="true" class="anzhiyufont anzhiyu-icon-link"></i> 复制链接</button>
   </div>
   <small class="ed-notice"><span class="post-copyright-info"></span></small>
  </div>`);
 if(native.length)card.find('.ed-head').after(
  $('<button type="button" class="ed-reward-trigger reward-button button--animated" data-reward-console aria-controls="console" aria-haspopup="dialog" onclick="anzhiyu.rewardShowConsole()"><i class="anzhiyufont anzhiyu-icon-hand-heart-fill" aria-hidden="true"></i> 打赏作者</button>'));
 card.find('.ed-kind').text(original || '文章');
 card.find('.ed-author').text(author);
 card.find('.ed-avatar').attr('aria-label','关于'+author).find('img').attr('src',avatar);
 card.find('.ed-title').attr({href:source,title:'查看原文'}).text(title);
 card.find('.ed-copy').attr('data-permalink',canonical);
}
