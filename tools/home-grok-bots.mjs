import fs from 'node:fs';
const footerBot=fs.readFileSync(new URL('../source/art/brand/grokbot.svg',import.meta.url),'utf8');
const variants=[
 ['circle','#0a0a0c','#dadbe1',null],
 ['tall','#176d77','#d7f2f0','M0-.99C.53-.99 .78-.59 .78 0S.53 .99 0 .99-.78 .6-.78 0-.53-.99 0-.99Z'],
 ['wide','#2549a4','#dce7ff','M.99 0C.99 .48 .55 .74 0 .74S-.99 .48-.99 0-.55-.74 0-.74 .99-.48 .99 0Z'],
 ['soft-square','#873764','#f4ddeb','M-.24-.83C.62-.87 .86-.67 .87-.15S.79 .83 .21 .86C-.65 .89-.87 .66-.88 .15S-.83-.81-.24-.83Z'],
 ['diamond','#6545af','#eae1fb','M-.31-.86Q0-1.045 .29-.85L.83-.29Q1.05 0 .83 .28L.3 .84Q0 1.05-.29 .84L-.84 .31Q-1.05 .01-.84-.28Z'],
 ['bean','#a84626','#ffead6','M-.19-.92C.5-1.04 .94-.51 .91 .13S.61 .98-.01 .91C-.65 .85-.98 .51-.91-.05S-.66-.82-.19-.92Z'],
];

export function renderHomeGrokBots($,banner){
 const marquee=banner.find('#skills-tags-group-all').addClass('grok-marquee').attr('aria-hidden','true');
 const nativeRail=marquee.find('.tags-group-wrapper');
 const sample=nativeRail.children('.tags-group-icon-pair').slice(0,3);
 if(sample.length!==3)throw Error('Expected the three pairs of Grok Bot variants');
 const angle=$('<div class="grok-marquee-angle">');
 const rail=$('<div class="tags-group-wrapper">');
 for(let cycle=0;cycle<4;cycle++){
  const repeat=$('<div class="grok-marquee-cycle">');
  repeat.append(sample.clone());rail.append(repeat);
 }
 marquee.empty().append(angle.append(rail));
 rail.find('.tags-group-icon').each((i,el)=>{
  const [shape,ink,tile,outline]=variants[i%variants.length];
  const id='home-grok-eyes-'+i;
  const svg=$(footerBot.replaceAll('footer-grok-eye-holes',id)).filter('svg')
   .attr({class:'grok-marquee-bot','data-grok-variant':shape,focusable:'false','aria-hidden':'true',width:'76',height:'76'});
  const body=svg.find('.grokbot-body');
  if(outline)body.replaceWith($('<path>').attr({class:'grokbot-body',d:outline,fill:ink,mask:'url(#'+id+')'}));
  else body.attr('fill',ink);
  $(el).attr('style','--grok-tile:'+tile).empty().append(svg);
 });
 return marquee;
}
