// Reuse the upstream reward templates' rendered panels, including their theme translations.
export function rewardDialog($,id,label,body,style){
 const images=body.find('img');
 const qrSource=el=>$(el).attr('data-lazy-src') || $(el).attr('src');
 if(images.map((_,el)=>qrSource(el)).get().join('|')!=='/art/support/wechat.png|/art/support/alipay.png')
  throw Error('Unexpected payment QR configuration');
 images.each((_,el)=>$(el).attr({src:qrSource(el),loading:'lazy'}).removeAttr('data-lazy-src').removeAttr('onerror').addClass('no-lightbox'));
 body.find('a[target="_blank"]').attr({rel:'noopener noreferrer','data-no-instant':''});
 return $('<dialog class="site-reward-dialog">').addClass(style).attr({id,'aria-label':label}).append(
  $('<form method="dialog" class="site-reward-close"><button type="submit" aria-label="关闭打赏窗口" autofocus>×</button></form>'),body);
}

export function renderArticleSupport($,file){
 // Keep all upstream visibility rules and button handlers; label the icon-only controls.
 $('#rightside :is(a,button)[title]').each((_,el)=>$(el).attr('aria-label',$(el).attr('title')));
 if(!/^posts\/[^/]+\/index\.html$/.test(file))return;
 const native=$('.post-reward').first().remove();
 const contents=native.find('.reward-all').remove();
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
 if(contents.length){
  const dialog=rewardDialog($,'post-reward-dialog','打赏作者',contents,'site-article-reward');
  dialog.find('.reward-main-btn').attr({href:'/about/#about-reward','data-no-instant':''}).removeAttr('target');
  card.find('.ed-head').after(
   $('<button type="button" class="ed-reward-trigger reward-button button--animated" data-reward-dialog="post-reward-dialog" aria-haspopup="dialog"><i class="anzhiyufont anzhiyu-icon-hand-heart-fill" aria-hidden="true"></i> 打赏作者</button>'), dialog);
 }
 card.find('.ed-kind').text(original || '文章');
 card.find('.ed-author').text(author);
 card.find('.ed-avatar').attr('aria-label','关于'+author).find('img').attr('src',avatar);
 card.find('.ed-title').attr({href:source,title:'查看原文'}).text(title);
 card.find('.ed-copy').attr('data-permalink',canonical);
}
