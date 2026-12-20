// Build-time, public GitHub data only. No browser request or account credential is needed.
const number=value=>Number.isSafeInteger(value)&&value>=0?new Intl.NumberFormat('zh-CN').format(value):'—';
const icons={
 people:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm7-7.87a4 4 0 0 1 0 7.75"/>',
 star:'<path d="M12 3l2.75 5.57 6.15.9-4.45 4.33 1.05 6.13L12 17.04l-5.5 2.89 1.05-6.13L3.1 9.47l6.15-.9L12 3z"/>',
 repo:'<path d="M5 19V5a2 2 0 0 1 2-2h12v16H7a2 2 0 1 1 0-4h12M9 7h6m-6 3h4"/>',
 fork:'<circle cx="6" cy="5" r="2"/><circle cx="18" cy="5" r="2"/><circle cx="12" cy="19" r="2"/><path d="M6 7v2a5 5 0 0 0 5 5h1m6-7v2a5 5 0 0 1-5 5h-1v3"/>',
 tag:'<path d="M3 4h8l9 9-7 7-9-9V4z"/><circle cx="8" cy="8" r="1"/>',
};
const icon=id=>`<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${icons[id]}</svg>`;
export function renderProjectProfile($,{profile,snapshot,name,bio}){
 const owner=$('#article-container .project-owner');
 if(owner.length!==1)return;
 const head=$('<div class="project-owner-identity"><img class="project-owner-avatar nolazyload" src="/art/avatar.jpg" alt="" width="108" height="108"><p class="project-eyebrow">开源作者</p><h2></h2><p class="project-owner-handle">@DearLicy</p></div>');
 head.find('h2').text(name);
 owner.append(head);
 if(bio)head.append($('<p class="project-owner-bio">').text(bio));
 head.append('<a class="project-owner-link no-text-decoration" href="https://github.com/DearLicy">查看 GitHub 主页 <span aria-hidden="true">↗</span></a>');
 const foot=$('<div class="project-owner-footprint"><p class="project-eyebrow">公开数据</p><p class="project-footprint-title">GitHub 足迹</p></div>');
 owner.append(foot);
 function metric(label,value,glyph){
  const x=$('<div class="project-stat"><dt></dt><dd></dd></div>');
  x.find('dt').append(icon(glyph),$('<span>').text(label));
  x.find('dd').text(value);
  return x;
 }
 foot.append($('<dl class="project-owner-stats">').append(
  metric('粉丝',number(profile.followers),'people'),
  metric('公开仓库累计 Star',number(profile.public_stars??snapshot.public_stars),'star'),
  metric('公开仓库',number(profile.public_repos),'repo'),
 ));
 foot.append('<p class="project-data-note">随站点构建更新</p>');
 for(const slug of ['dramora','jmora']){
  const item={...snapshot.projects?.[slug],...profile.projects?.[slug]};
  const release=typeof item.release==='string'&&item.release?item.release:item.release===null?'未发布':'—';
  const stats=$(`#article-container [data-project="${slug}"] .project-repo-stats`).append(
   metric('Star',number(item.stars),'star'),
   metric('Fork',number(item.forks),'fork'),
   metric('最新正式版',release,'tag'),
  );
  stats.find('.project-stat:last-child dd').addClass('project-release');
 }
}


export function renderProjectArticle($){
 const page=$('#page').addClass('project-detail-page');
 const content=page.find('#article-container'), hero=content.find('.project-detail-hero').first();
 if(hero.length!==1)return;
 const heading=page.children('h1,.page-title').first().remove();
 if(heading.length)hero.find('.project-eyebrow').after(heading.addClass('project-article-title'));
 hero.children('.project-poster').wrap('<div class="project-article-media"></div>');
 const full=$('<div class="project-article-layout">');
 const body=$('<article class="project-article-body" aria-label="项目正文">');
 const menu=$('<nav class="project-article-toc" aria-label="项目目录"><div><p>目录</p><ol></ol></div></nav>');
 for(const el of content.contents().toArray()){
  if(el!==hero[0])body.append(el);
 }
 body.find('h2[id]').each((_,el)=>{
  const h=$(el),id=h.attr('id'),name=h.text().trim();
  menu.find('ol').append($('<li>').append($('<a class="no-text-decoration">').attr('href','#'+encodeURIComponent(id)).text(name)));
 });
 hero.find('.project-detail-summary').append('<a class="project-article-back no-text-decoration" href="/projects/">← 全部项目</a>');
 content.append(full.append(body,menu));
}
