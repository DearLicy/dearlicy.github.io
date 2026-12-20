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
 const $=load('<html><head></head><body><div id="nav-right"></div><section id="friend-apply"><aside class="friend-site-info"><dl></dl></aside><form data-friend-apply></form></section><footer><div id="footer-wrap"></div><div id="footer-bar"></div></footer></body></html>');
 renderSiteNavigation($,'link/index.html',{name:'Test',friends});
 const ride=$('#dear-depart a');
 assert.equal(ride.attr('href'),'/link/');
 assert.deepEqual(JSON.parse(ride.attr('data-dear-depart')),friends.map(x=>x.url));
 assert.equal($('.dear-foot-friends a[href^="https:"]').length,friends.length);
 assert.equal($('.dear-foot a[href="/atom.xml"],.dear-foot a[href="/rss.xml"]').length,2);
 assert.equal($('.dear-foot [href="https://offline.example/"]').length,0);
 assert.equal($('#friend-apply form[data-friend-apply]').length,1);
 assert($('#dear-exchange-yaml').text().includes('https://dearlicy.github.io/art/avatar.jpg'));
}
console.log('Verified friend routing, footer, reciprocal metadata and application form.');
