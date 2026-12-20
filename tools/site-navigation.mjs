import fs from 'node:fs';
import {createHash} from 'node:crypto';
import status from './friend-link-status.cjs';

const json=file=>JSON.parse(fs.readFileSync(new URL('../'+file,import.meta.url),'utf8'));
const config=json('_config.yml'), site=new URL(config.url), avatar=new URL('/art/avatar.jpg',site).href;
const desc=config.description;
export function approvedDestinations(groups,reviewed) {
  const friends=new Map();
  for(const group of status.partition(groups,reviewed)){
    if(group.lost_contact||group.class_name!=='友情链接')continue;
    for(const item of group.link_list){
      const url=status.normalize(item.link), name=String(item.name||'').trim();
      if(new URL(url).origin!==site.origin && Number.isSafeInteger(item.issue)&&item.issue>0 && name)
        friends.set(url,{url,name});
    }
  }
  return [...friends.values()];
}
const approved=approvedDestinations(json('source/_data/link.yml'),json('source/_data/friend-link-status.json'));
const versioned=file=>file+'?v='+createHash('sha256').update(fs.readFileSync(new URL('../source'+file,import.meta.url))).digest('hex').slice(0,12);
const css=versioned('/assets/site-navigation.css'), js=versioned('/assets/site-navigation.js'), motion=versioned('/assets/grok-footer.js');
const grokMark=fs.readFileSync(new URL('../source/art/brand/grokbot.svg',import.meta.url),'utf8');

export function renderSiteNavigation($,file,{name=config.title,friends=approved}={}) {
  const href=(label,url)=>{
    const a=$('<a>').attr('href',url).text(label);
    // Feed documents and external sites aren't internal PJAX views.
    if((url.endsWith('.xml')||url.endsWith('.txt'))||(/^https:/.test(url)&&new URL(url).origin!==site.origin))a.attr({target:'_blank',rel:'noopener noreferrer','data-no-instant':''});
    return a;
  };
  const wrap=$('#footer-wrap').addClass('dear-foot');
  // Keep the original AnZhiYu rail and the site's own configured destinations.
  const rail=wrap.find('#footer_deal').first().remove();
  rail.find('a.deal_link').each((_,el)=>{
    const link=$(el);
    link.attr('aria-label',link.attr('title'));
    link.find('i').attr('aria-hidden','true');
    if(link.attr('href')?.endsWith('.xml'))link.attr({target:'_blank',rel:'noopener noreferrer','data-no-instant':''});
  });
  rail.find('img.footer_mini_logo').replaceWith(
    $('<button type="button" class="dear-foot-top" data-dear-top aria-label="返回顶部" title="返回顶部">').append(
      $(grokMark).filter('svg').attr({class:'footer_mini_logo grokbot-mark','aria-hidden':'true',focusable:'false',width:'50',height:'50'})));
  wrap.empty();
  const grid=$('<div class="dear-foot-grid">');
  for(const [heading,items] of [
    ['站内',[['项目','/projects/'],['文章归档','/archives/'],['关于','/about/']]],
    ['邻里',[['友人帐','/link/'],['朋友圈','/fcircle/'],['留言板','/comments/']]],
    ['阅读与订阅',[['Atom','/atom.xml'],['RSS','/rss.xml'],['LLMS.TXT','/llms.txt']]]
  ]){
    const itemsNav=$('<nav class="dear-foot-group">').attr('aria-label','页脚 · '+heading).append($('<strong>').text(heading));
    for(const [label,url] of items)itemsNav.append(href(label,url));
    grid.append(itemsNav);
  }
  const friendsRow=$('<div class="dear-foot-friends">').append($('<strong>').text('友链'));
  for(const friend of friends.slice(0,6))friendsRow.append(href(friend.name,friend.url).attr({rel:'external noopener noreferrer','data-no-instant':''}));
  if(friends.length)friendsRow.append(href('查看全部 →','/link/'));
  else friendsRow.append($('<span>').text('还没有收录的朋友。'),href('交换友链 →','/link/#friend-apply'));
  const colophon=$('<div class="dear-foot-bottom">').append($('<span>').text('© '+new Date().getUTCFullYear()+' '+name),
    href('隐私说明','/privacy/'),href('本站源码','https://github.com/DearLicy/dearlicy.github.io').attr('rel','noopener'),
    href('主题 AnZhiYu','https://github.com/anzhiyu-c/hexo-theme-anzhiyu').attr('rel','noopener'));
  wrap.append(rail,grid,friendsRow,colophon);
  $('#footer-bar').remove();
  const title=friends.length?'开往：随机前往一位友人的网站':'开往：暂无可访问的友链，查看友人帐';
  const routing={'href':'/link/','data-dear-depart':JSON.stringify(friends.map(f=>f.url)),'aria-label':title,'title':title,'data-no-instant':''};
  const depart=$('<a class="site-page">').attr(routing).append(
    $('<i class="anzhiyufont anzhiyu-icon-train" aria-hidden="true">'));
  const railButton=$('#nav-right #travellings_button');
  if(railButton.length)railButton.removeClass('only-home').attr('title',title).empty().append(depart);
  else $('#nav-right').prepend($('<div id="travellings_button" class="nav-button">').attr('title',title).append(depart));
  $('head').append($('<link>').attr({rel:'stylesheet',href:css}),$('<script>').attr({src:js,defer:''}));
  $('head').append($('<script>').attr({src:motion,defer:''}));
  if(file!=='link/index.html')return;
  const random=$('[data-dear-random-friend]').removeAttr('data-dear-random-friend');
  if(friends.length)random.attr(routing);
  else random.remove();
  const info=$('.friend-site-info');
  const rows=[['名称',name],['网址',site.href],['简介',desc],['头像',avatar]];
  const data={name,link:site.href,avatar,descr:desc};
  const listing=info.find('dl').empty();
  for(const [label,value] of rows){
    const detail=$('<dd>');
    if(label==='网址'||label==='头像')detail.append(href(value,value).attr({target:'_blank',rel:'noopener'}));else detail.text(value);
    listing.append($('<dt>').text(label),detail);
  }
  const pretty=Object.entries(data).map(([key,value],i)=>(i?'  ':'- ')+key+': '+JSON.stringify(value)).join('\n');
  info.append($('<details class="dear-exchange">').append(
    $('<summary>').text('复制本站友链资料'),
    $('<pre>').append($('<code>').attr('id','dear-exchange-yaml').text(pretty)),
    $('<button type="button" data-dear-copy hidden>').text('复制 YAML'),
    $('<span role="status" aria-live="polite">')));
}
