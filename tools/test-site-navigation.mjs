import assert from 'node:assert/strict';
import {load} from 'cheerio';
import {approvedDestinations,renderSiteNavigation} from './site-navigation.mjs';

const record=(name,issue)=>({name,issue,link:'https://'+name+'.example/'});
const fixture=[
 {class_name:'建站工具',link_list:[record('seed',4)]},
 {class_name:'友情链接',link_list:[record('active',2),record('draft',null),record('offline',7)]}
];
const members=approvedDestinations(fixture,['https://offline.example']);
assert.deepEqual(members,[{name:'active',url:'https://active.example/'}]);
for(const friends of [[],members]){
 const $=load('<html><head></head><body><div id="nav-right"></div><section id="friend-apply"><aside class="friend-site-info"><dl></dl></aside><form data-friend-apply></form></section><footer><div id="footer-wrap"><div id="footer_deal"><a class="deal_link" href="/archives/" title="文章归档"><i class="anzhiyufont anzhiyu-icon-box-archive"></i></a><img class="footer_mini_logo" src="/art/avatar.jpg"><a class="deal_link" href="https://github.com/DearLicy" title="GitHub"><i class="anzhiyufont anzhiyu-icon-github"></i></a></div></div><div id="footer-bar"></div></footer></body></html>');
 renderSiteNavigation($,'link/index.html',{name:'Test',friends});
 const ride=$('#travellings_button a');
 assert.equal(ride.find('i.anzhiyufont.anzhiyu-icon-train').length,1);
 assert.equal(ride.find('svg,span').length,0);
 assert.equal(ride.attr('href'),'/link/');
 assert.deepEqual(JSON.parse(ride.attr('data-dear-depart')),friends.map(x=>x.url));
 assert.equal($('.dear-foot-friends a[href^="https:"]').length,friends.length);
 assert.equal($('.dear-foot a[href="/atom.xml"],.dear-foot a[href="/rss.xml"]').length,2);
 assert.equal($('.dear-foot [href="https://offline.example/"]').length,0);
 assert.equal($('.dear-foot a[href="/llms.txt"]').text(),'LLMS.TXT');
 assert.equal($('.dear-foot-brand').length,0);
 const rail=$('#footer_deal').children();
 assert.equal(rail.length,3);
 assert.equal(rail.eq(1).attr('data-dear-top'),'');
 const mark=rail.eq(1).find('svg.footer_mini_logo.grokbot-mark');
 assert.equal(mark.attr('viewBox'),'-1 -1 2 2');
 assert.equal(mark.find('mask .grokbot-eye').length,2);
 assert.equal(mark.attr('aria-hidden'),'true');
 assert.equal(mark.find('script,image,use').length,0);
 assert.equal(rail.eq(2).attr('href'),'https://github.com/DearLicy');
 assert.equal($('#friend-apply form[data-friend-apply]').length,1);
 assert($('#dear-exchange-yaml').text().includes('https://dearlicy.github.io/art/avatar.jpg'));
}
console.log('Verified friend routing, footer, reciprocal metadata and application form.');

const {renderEye,eyes,poseAt,lidAt,rest,clips}=await import('../source/assets/grok-footer.js').then(m=>m.default);
const project=(eye,yaw,lid=1,smile=false)=>renderEye(eye,lid,smile,Math.cos(yaw),Math.sin(yaw),1,0,1,0);
const dimensions=path=>{
 const points=path.replace(/^[M]|Z$/g,'').split('L').map(x=>x.split(' ').map(Number));
 const span=i=>Math.max(...points.map(p=>p[i]))-Math.min(...points.map(p=>p[i]));
 return [span(0),span(1)];
};
const spans=yaw=>eyes.map(e=>dimensions(project(e,yaw))[0]);
let [near,far]=spans(.50);assert(far<near*.86,'right eye foreshortens on a right turn');
[far,near]=spans(-.50);assert(far<near*.86,'left eye foreshortens on a left turn');
assert.equal(project(eyes[1],1.53),'','an eye fully behind the horizon disappears');
assert(dimensions(project(eyes[0],0,.055))[1]<.06,'the blink collapses the eye');
assert.notEqual(project(eyes[0],0,.04,false),project(eyes[0],0,.04,true),'the smile uses a deformed cutout');
assert.equal(new Set(clips.map(c=>c.name)).size,4);
for(const clip of clips){
 assert.deepEqual(poseAt(clip,0),rest);assert.deepEqual(poseAt(clip,clip.duration),rest);
 for(const blink of clip.blinks)assert(lidAt(clip,blink+.108)<.065);
}
console.log('Verified spherical eye projection, horizon, blink and compatible idle starts/ends.');
