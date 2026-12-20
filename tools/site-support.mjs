const lightning='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 10-12h-7z"/></svg>';

const paymentOptions=`   <div class="site-support-qrs">
    <figure><img class="no-lightbox" src="/art/support/wechat.png" width="408" height="408" loading="lazy" alt="微信支付收款二维码"><figcaption>微信支付</figcaption></figure>
    <figure><img class="no-lightbox" src="/art/support/alipay.png" width="630" height="630" loading="lazy" alt="支付宝收款二维码"><figcaption>支付宝</figcaption></figure>
   </div>
   <p class="site-support-note">请用对应 App 扫码，付款前请核对收款方。金额自愿，阅读不受影响。</p>`;

export function supportPanel(id, title, copy){
 return `<section class="site-support" id="${id}" aria-labelledby="${id}-heading">
  <div class="site-support-copy">
   <span class="site-support-emblem">${lightning}</span>
   <div><p class="site-support-kicker">支持原创</p><h2 id="${id}-heading">${title}</h2><p>${copy}</p></div>
  </div>
  <details class="site-support-options">
   <summary>${lightning}<span>查看收款码</span></summary>
   ${paymentOptions}
  </details>
 </section>`;
}

export function renderArticleSupport($,file){
 // Keep all upstream visibility rules and button handlers; label the icon-only controls.
 $('#rightside :is(a,button)[title]').each((_,el)=>$(el).attr('aria-label',$(el).attr('title')));
 if(!/^posts\/[^/]+\/index\.html$/.test(file))return;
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
  <details class="ed-support" name="ed-panel">
   <summary>${lightning}<span>为作者充电</span></summary>
   <div class="ed-panel"><p class="ed-intro">谢谢你对这篇文章的支持。</p>${paymentOptions}</div>
  </details>
  <div class="ed-foot">
   <div class="ed-share-tools">
    <details class="ed-share" name="ed-panel"><summary><i aria-hidden="true" class="anzhiyufont anzhiyu-icon-qrcode"></i> 扫码阅读</summary>
     <div class="ed-share-panel"><div id="qrcode" role="img" aria-label="本文阅读二维码"></div><small>用手机打开本文</small></div></details>
    <button type="button" class="ed-copy" id="post-share-url" onclick="rm.copyPageUrl(this.dataset.permalink)"><i aria-hidden="true" class="anzhiyufont anzhiyu-icon-link"></i> 复制链接</button>
   </div>
   <small class="ed-notice"><span class="post-copyright-info"></span></small>
  </div>`);
 card.find('.ed-kind').text(original || '文章');
 card.find('.ed-author').text(author);
 card.find('.ed-avatar').attr('aria-label','关于'+author).find('img').attr('src',avatar);
 card.find('.ed-title').attr({href:source,title:'查看原文'}).text(title);
 card.find('.ed-copy').attr('data-permalink',canonical);
}
