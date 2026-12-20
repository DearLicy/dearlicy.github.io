const lightning='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 10-12h-7z"/></svg>';

export function supportPanel(id, title, copy){
 return `<section class="site-support" id="${id}" aria-labelledby="${id}-heading">
  <div class="site-support-copy">
   <span class="site-support-emblem">${lightning}</span>
   <div><p class="site-support-kicker">支持原创</p><h2 id="${id}-heading">${title}</h2><p>${copy}</p></div>
  </div>
  <details class="site-support-options">
   <summary>${lightning}<span>查看收款码</span></summary>
   <div class="site-support-qrs">
    <figure><img class="no-lightbox" src="/art/support/wechat.png" width="408" height="408" loading="lazy" alt="微信支付收款二维码"><figcaption>微信支付</figcaption></figure>
    <figure><img class="no-lightbox" src="/art/support/alipay.png" width="630" height="630" loading="lazy" alt="支付宝收款二维码"><figcaption>支付宝</figcaption></figure>
   </div>
   <p class="site-support-note">请用对应 App 扫码，付款前请核对收款方。金额自愿，阅读不受影响。</p>
  </details>
 </section>`;
}

export function renderArticleSupport($,file){
 if(!/^posts\/[A-Za-z0-9_-]+\/index\.html$/.test(file))return;
 const article=$('#post #article-container');
 if(article.length!==1)throw Error('Expected the article body for '+file);
 article.after(supportPanel('support-article','给这篇文章充电','如果这篇文章帮到了你，欢迎请我喝杯咖啡。'));
}
