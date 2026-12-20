// Build input can select a mode, never an arbitrary script URL.
import fs from 'node:fs';
export const stock='https://giscus.app';
export const worker='https://dearlicy-comments.dearlicy.workers.dev';
const pages='https://dearlicy.github.io';
const setting=JSON.parse(fs.readFileSync(new URL('../comments.config.json',import.meta.url),'utf8'));
export const mode=process.env.BLOG_COMMENTS_MODE ?? setting.provider;
if(!['hosted','preview','worker'].includes(mode))throw Error('BLOG_COMMENTS_MODE must be hosted, preview, or worker');
export const origin=mode==='worker'?worker:stock;
export const hostedThemes={light:pages+'/assets/giscus-anzhiyu-light.css',dark:pages+'/assets/giscus-anzhiyu-dark.css'};
export const workerThemes={light:'light',dark:'dark'};
export const themes=mode==='worker'?workerThemes:hostedThemes;
export const previewKey='dearlicy:comments-preview';

const workerNotice='文章和留言板由本站自托管的 Giscus 表单连接 GitHub Discussions。表单从 Cloudflare Workers 加载，评论与回复保存在 GitHub；静态文章继续由 GitHub Pages 提供。登录时只在 GitHub 官方页面授权，以你自己的 GitHub 身份发言。评论会话会过期，可随时退出。本站不读取 GitHub 密码，也不建立独立的用户或邮箱数据库。';
export const legacyNoticeInSearch='查看评论时，浏览器会连接 giscus 和 GitHub';
const previewNotice='文章和留言板默认使用托管 Giscus 连接 GitHub Discussions。主动启用测试的标签页会改从 Cloudflare Workers 加载本站自托管表单，并在此标签页暂存一个选择标记。两者都将评论与回复保存在 GitHub；登录只在 GitHub 官方页面授权，以你自己的 GitHub 身份发言。本站不读取 GitHub 密码，也不建立独立的用户或邮箱数据库。';

const noticeCopy=mode==='worker'?workerNotice:previewNotice;

function replaceOnce(source,needle,replacement){
 if(source.split(needle).length!==2)throw Error('Pinned AnZhiYu integration changed: '+needle);
 return source.replace(needle,replacement);
}
function previewBootstrap(code,file){
 if(file!=='comments/index.html'&&!/^posts\/[A-Za-z0-9_-]+\/index\.html$/.test(file))throw Error('Unexpected preview comment route: '+file);
 const expectedPath='/'+file.replace(/index\.html$/,'');
 const preamble=`
    // This explicitly selected tab uses a different presentation, not a different permission model.
    const previewKey = ${JSON.stringify(previewKey)};
    const readPreview = () => { try { return sessionStorage.getItem(previewKey) === '1'; } catch { return false; } };
    const exactControl = location.pathname === ${JSON.stringify(expectedPath)} &&
        (location.search === '?comments-preview=1' || location.search === '?comments-preview=0');
    if (exactControl) {
      const enable = location.search === '?comments-preview=1';
      try {
        if (!enable) sessionStorage.removeItem(previewKey);
        const canonical = location.pathname + location.hash;
        const state = history.state;
        history.replaceState(typeof state?.url === 'string' ? {...state, url: new URL(canonical, location.origin).href} : state, '', canonical);
        if (enable) sessionStorage.setItem(previewKey, '1');
      } catch { /* If storage is unavailable, the normal provider remains selected. */ }
    }
    const previewActive = readPreview();
    const commentOrigin = previewActive ? '${worker}' : '${stock}';
    wrap.dataset.discussionProvider = previewActive ? 'worker' : 'hosted';
    // Back/forward cache can restore an old DOM after a tab changes its own selection.
    if (!window.dearlicyCommentPreviewRestore) {
      window.dearlicyCommentPreviewRestore = true;
      window.addEventListener('pageshow', event => {
        const restored = document.getElementById('giscus-wrap')?.dataset.discussionProvider;
        if (event.persisted && restored && (restored === 'worker') !== readPreview()) location.reload();
      });
    }
`;
 // PJAX evaluates the incoming page script before it updates location and its history state.
 // Defer exactly one task, then use only the originally mounted wrap.
 code=replaceOnce(code,'(()=>{',`(()=>{
    const wrap = document.getElementById('giscus-wrap');
    setTimeout(() => {
      if (!wrap?.isConnected) return;
${preamble}`);
 code=replaceOnce(code,'})()',`    }, 0)
  })()`);
 code=replaceOnce(code,`src: '${stock}/client.js'`,`src: commentOrigin + '/client.js'`);
 code=replaceOnce(code,`}, '${stock}')`,'}, commentOrigin)');
 for(const tone of ['light','dark']){
  code=replaceOnce(code,`'${hostedThemes[tone]}'`,`(previewActive ? '${workerThemes[tone]}' : '${hostedThemes[tone]}')`);
 }
 // A page mounts at most one provider. PJAX replaces the wrap, allowing a new mount on the next page.
 return replaceOnce(code,'const loadGiscus = () => {',`const loadGiscus = () => {
      if (!wrap.isConnected || wrap.querySelector('script[data-repo]')) return;`);
}
export function configureComments($,file){
 if(mode==='hosted')return;
 if(file==='privacy/index.html'){
  const notice=$('#article-container p').filter((_,p)=>$(p).find('a[href="https://giscus.app/zh-CN"]').length>0);
  if(notice.length!==1)throw Error('Expected one hosted provider notice on privacy page');
  notice.attr('data-discussion-provider',mode).text(noticeCopy);
  // Hexo also excerpts the source text into previews; keep descriptions in sync.
  $('meta[name=description],meta[property="og:description"],meta[name="twitter:description"],meta[property="twitter:description"]').attr('content',noticeCopy);
 }
 const wrap=$('#giscus-wrap');if(!wrap.length)return;
 if(wrap.length!==1)throw Error('Expected one comment area: '+file);
 const scripts=$('script:not([src])').filter((_,s)=>$(s).text().includes(stock+'/client.js')&&$(s).text().includes('changeGiscusTheme'));
 if(scripts.length!==1)throw Error('Expected one original Giscus bootstrap: '+file);
 let code=scripts.text();
 if(mode==='preview'){scripts.text(previewBootstrap(code,file));return;}
 for(const [a,b] of [[stock+'/client.js',worker+'/client.js'],[stock,worker],[hostedThemes.light,'light'],[hostedThemes.dark,'dark']]){
  code=replaceOnce(code,a,b);
 }
 // Time-limited OAuth return proofs must be handed to the client on entry,
 // even if the reader never scrolls far enough for the theme's lazy observer.
 const lazy="if (true) anzhiyu.loadComment(document.getElementById('giscus-wrap'), loadGiscus)";
 code=replaceOnce(code,'  const loadGiscus = () => {',`  const wrap = document.getElementById('giscus-wrap');
  const pathname = location.pathname;
  const oauthReturn = new URLSearchParams(location.hash.slice(1)).has('giscus_code');
  const loadGiscus = () => {
    if (!wrap?.isConnected || wrap.querySelector('script[data-repo]')) return;`);
 code=replaceOnce(code,"    document.getElementById('giscus-wrap').appendChild(ele)",`    if (oauthReturn) {
      // AnZhiYu's article TOC also changes the fragment while scrolling. Let
      // the async auth loader consume the original fragment before any such update.
      const updateAnchor = anzhiyu.updateAnchor;
      const protectAnchor = (...args) => {
        if (!wrap.isConnected || location.pathname !== pathname ||
            !new URLSearchParams(location.hash.slice(1)).has('giscus_code')) return updateAnchor(...args);
      };
      anzhiyu.updateAnchor = protectAnchor;
      const restore = () => {
        if (anzhiyu.updateAnchor === protectAnchor) anzhiyu.updateAnchor = updateAnchor;
      };
      ele.addEventListener('load', () => {
        restore();
        if (wrap.isConnected && location.pathname === pathname)
          document.getElementById('post-comment')?.scrollIntoView({block:'start', behavior:'instant'});
      }, {once:true});
      ele.addEventListener('error', restore, {once:true});
    }
    wrap.appendChild(ele)`);
 code=replaceOnce(code,lazy,`if (oauthReturn) loadGiscus()
    else anzhiyu.loadComment(wrap, loadGiscus)`);
 code=replaceOnce(code,'    else loadGiscus()','');
 scripts.text(code);
 wrap.attr('data-discussion-provider','worker');
}

export function configureCommentSearch(filename){
 if(mode==='hosted')return;
 // Hexo builds the public text search index before HTML finalization. Keep all other entries byte-for-byte.
 const xml=fs.readFileSync(filename,'utf8');
 const entries=(xml.match(/<entry>[\s\S]*?<\/entry>/g)??[]).filter(entry=>entry.includes('<url>/privacy/index.html</url>'));
 if(entries.length!==1)throw Error('Expected one indexed privacy page');
 const entry=entries[0];
 const previous=entry.split('\n').filter(line=>line.includes(legacyNoticeInSearch)&&line.startsWith('参与讨论'));
 if(previous.length!==1)throw Error('Expected one legacy privacy excerpt in the search index');
 const updated=replaceOnce(entry,previous[0],'参与讨论'+noticeCopy);
 fs.writeFileSync(filename,replaceOnce(xml,entry,updated));
}
