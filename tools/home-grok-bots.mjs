// Six original silhouettes and six independent expression tracks. No repeated marquee clones.
const designs=[
 {id:'mango',emotion:'惊喜',shape:'M50 7C73 6 92 23 93 46 95 74 78 93 52 93 26 94 8 78 7 54 6 28 23 10 50 7Z',eyes:['M32 36a8 11 0 1 0 16 0 8 11 0 1 0-16 0','M59 35a8 11 0 1 0 16 0 8 11 0 1 0-16 0'],mouth:'M48 58a5 6 0 1 0 10 0 5 6 0 1 0-10 0',colors:['#ffd57e','#ef8636','#954222','#341334']},
 {id:'mint',emotion:'眨眼',shape:'M22 18Q28 9 48 9L70 10Q88 11 91 28L92 69Q91 89 73 91L29 92Q10 90 8 73L8 40Q8 25 22 18Z',eyes:['M27 43Q36 31 46 40Q49 43 45 47Q37 43 31 49Q27 50 27 43Z','M59 34a7 11 0 1 0 14 0 7 11 0 1 0-14 0'],mouth:'M44 61Q51 66 61 57Q64 55 65 59Q59 70 47 67Q43 65 44 61Z',colors:['#b8f5a8','#4cbf88','#1b725d','#103347']},
 {id:'lilac',emotion:'偷笑',shape:'M45 8Q50 5 56 9L90 37Q100 46 92 56L62 91Q51 102 39 90L9 61Q0 50 10 39Z',eyes:['M27 46Q29 30 43 32Q50 34 48 42Q41 36 33 48Q28 51 27 46Z','M57 40Q61 26 73 29Q80 32 77 39Q70 33 63 42Q58 46 57 40Z'],mouth:'M44 56Q52 61 65 51Q64 64 55 66Q47 68 44 56Z',colors:['#edc7ff','#a478f0','#6545ae','#312249']},
 {id:'coral',emotion:'得意',shape:'M50 13C62 4 83 13 83 25 94 31 98 47 89 60 91 75 76 86 63 85 54 95 36 94 27 85 11 85 4 73 8 63-1 49 7 34 19 30 16 17 35 8 50 13Z',eyes:['M27 37Q28 32 33 33L44 36Q49 39 45 45Q41 51 34 48Q28 45 27 37Z','M56 35Q56 31 62 31L73 29Q79 31 76 38Q73 47 64 46Q58 44 56 35Z'],mouth:'M45 63Q55 65 65 58Q68 57 68 61Q60 70 47 68Q44 67 45 63Z',colors:['#ffb7bb','#ed6979','#a93e65','#492037']},
 {id:'blue',emotion:'好奇',shape:'M19 19Q50 5 80 17Q91 22 92 36L90 66Q90 84 74 91Q45 99 20 85Q8 78 8 61L7 40Q7 26 19 19Z',eyes:['M27 33Q24 40 30 49Q35 56 42 52Q48 47 42 36Q36 25 27 33Z','M57 29Q54 36 61 45Q66 50 72 45Q77 41 71 32Q65 23 57 29Z'],mouth:'M47 64Q52 61 58 61Q61 62 59 66Q52 69 48 68Q45 67 47 64Z',colors:['#b9e7ff','#57a8ed','#325cc2','#16264c']},
 {id:'rose',emotion:'犯困',shape:'M49 11Q68 7 84 26Q96 42 94 64Q92 81 75 85L68 91Q59 99 52 88Q27 96 14 78Q5 67 8 46Q9 24 30 14Z',eyes:['M26 42Q33 49 45 43Q49 43 48 47Q39 56 28 50Q25 47 26 42Z','M58 42Q64 48 75 40Q79 40 79 45Q72 53 60 49Q56 47 58 42Z'],mouth:'M48 63a6 4 0 1 0 12 0 6 4 0 1 0-12 0',colors:['#ffc9ea','#dc77aa','#a44e97','#542858']},
];
export function renderHomeGrokBots(){
 return '<div class="home-grok-cast" aria-hidden="true">'+designs.map(({id,emotion,shape,eyes,mouth,colors:[highlight,mid,shadow,ink]})=>{
  const key='home-grok-'+id;
  return `<svg class="home-grok-bot home-grok-${id}" data-expression="${emotion}" viewBox="-4 -4 108 108" focusable="false" aria-hidden="true">
    <defs>
      <radialGradient id="${key}-surface" cx="29%" cy="17%" r="90%"><stop stop-color="${highlight}"/><stop offset=".63" stop-color="${mid}"/><stop offset="1" stop-color="${shadow}"/></radialGradient>
      <mask id="${key}-cut" maskUnits="userSpaceOnUse" x="-4" y="-4" width="108" height="108" style="mask-type:luminance">
        <path d="${shape}" fill="#fff"/>
        <g class="home-grok-face" fill="#000">
          <path class="home-grok-eye eye-one" d="${eyes[0]}"/>
          <path class="home-grok-eye eye-two" d="${eyes[1]}"/>
          <path class="home-grok-mouth" d="${mouth}"/>
        </g>
      </mask>
    </defs>
    <g class="home-grok-body">
      <path d="${shape}" fill="${ink}"/>
      <path d="${shape}" fill="url(#${key}-surface)" mask="url(#${key}-cut)"/>
      <path d="${shape}" fill="none" stroke="${highlight}" stroke-opacity=".45" stroke-width="1.1"/>
      <path d="M21 28Q34 15 53 17" fill="none" stroke="${highlight}" stroke-opacity=".28" stroke-width="1.8" stroke-linecap="round"/>
    </g>
  </svg>`;
 }).join('')+'</div>';
}
