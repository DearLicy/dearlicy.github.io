// Enhance the actual Hexo HomeTop, article feed and category markup; no second theme.
import fs from 'node:fs';
import {load} from 'cheerio';
const file = 'public/index.html', $ = load(fs.readFileSync(file, 'utf8'));
const hero = $('#home_top').attr('aria-label','首页推荐'), shell = $('#blog-container').addClass('dear-home');
if (!hero.length || !$('#recent-posts').length) throw new Error('AnZhiYu home markup changed');
hero.prepend('<link rel="stylesheet" href="/assets/home-layout.css">');
const panel = $('#swiper_container_blog'), rail = $('#topPostGroup');
panel.attr('data-mode','cover');
rail.attr({role:'region','aria-label':'推荐文章',tabindex:'-1'});
rail.children('.top-group-list-none').remove();
const controls = $('<div class="dear-hero-controls"><button type="button" data-hero="prev" aria-label="上一个推荐">‹</button><button type="button" data-hero="next" aria-label="下一个推荐">›</button><button type="button" data-hero="more" aria-controls="topPostGroup" aria-expanded="false">更多推荐 <span aria-hidden="true">↗</span></button></div>');
panel.append(controls).append('<button type="button" class="dear-back" data-hero="back" aria-label="收起推荐文章">返回封面 ↩</button>');
const projects = new Map([
  ['dramora',{art:'cinema', title:'果幕 Dramora', href:'/projects/dramora/', kicker:'项目推荐 · 短剧客户端'}],
  ['jmora',{art:'reader', title:'JMora 阅读手记', href:'/projects/jmora/', kicker:'项目推荐 · 阅读客户端'}]
]);
$('#swiper_container .blog-slider__item').each((_,s)=>{
  const $s=$(s), a=$s.find('.blog-slider__title'), slug=a.attr('href').split('/').filter(Boolean).at(-1);
  const project=projects.get(slug);
  if (!project) { $s.remove(); return; }
  $s.find('.blog-slider__img').attr({href:project.href,title:project.title,tabindex:'-1','aria-hidden':'true'}).find('img').attr({src:'/art/home-'+project.art+'.svg','data-lazy-src':'/art/home-'+project.art+'.svg',alt:''}).removeAttr('onerror');
  $s.find('.blog-slider__code').text(project.kicker);
  a.attr('href',project.href).text(project.title);
  $s.find('.blog-slider__text,.blog-slider__button').remove();
});
$('#random-hover').attr('aria-label','随便逛逛：阅读随机文章');
$('#skills-tags-group-all').attr('aria-hidden','true');
// Small, legible technology marks rather than article thumbnails shrunk into icons.
const marks = ['{ }','M↓','⌘','▤','Aa','▶'];
$('#skills-tags-group-all .tags-group-icon').each((idx,el)=>{
  const mark=idx%marks.length;
  $(el).empty().attr('data-mark',mark).append($('<span>').text(marks[mark]));
});

$('#bbTimeList').insertAfter(hero);
const list=$('#catalog-list');
for(const label of ['首页','技术教程','项目推荐','AI相关']){
  const i=list.children().filter((_,el)=>$(el).find('a').text().trim()===label);
  if (!i.length) continue;
  i.find('a').attr('data-topic',label==='首页'?'':label).text(label==='首页'?'全部':label);
  list.append(i);
}
list.find('a[data-topic=""]').attr('aria-current','true');
$('#categoryBar').attr('aria-label','按分类浏览文章');
// Assets live in the PJAX-replaced body as well, so deep-link → homepage works.
$('script').filter((_,s)=>$(s).text().includes('function initBlogSlider()')).remove();
shell.append('<script src="/assets/home-layout.js" defer data-pjax></script>');
fs.writeFileSync(file,$.html());
