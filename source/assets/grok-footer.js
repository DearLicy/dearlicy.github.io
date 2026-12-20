/* Original footer animation: a small spherical SVG renderer, not the Grok Bot app engine. */
(() => {
  const tau=2*Math.PI, rest=[.18,-.21,-.38,0,0,1,1];
  // yaw, pitch, roll; x, y; horizontal and vertical body scale. Each clip starts and ends at rest.
  const clips=[
    {name:'settle',duration:4.7,keys:[[0,rest],[1.2,[.27,-.25,-.33,0,-.005,.965,.975]],[2.4,[.08,-.17,-.40,0,.018,.972,.95]],[4.7,rest]],blinks:[2.9]},
    {name:'peek',duration:3.95,keys:[[0,rest],[.62,[-.38,-.13,-.19,.013,.018,.96,.96]],[1.38,[-.35,-.17,-.22,.01,.006,.965,.96]],[2.45,[.44,-.28,-.51,-.006,-.017,.96,.97]],[3.22,[.32,-.20,-.44,0,.004,.963,.954]],[3.95,rest]],blinks:[1.69,2.12]},
    {name:'drowse',duration:4.25,keys:[[0,rest],[1.0,[.13,-.06,-.23,0,.043,.975,.92]],[2.05,[.14,-.05,-.27,0,.045,.974,.92]],[2.81,[.30,-.31,-.42,0,-.022,.945,.967]],[3.27,[.20,-.19,-.37,0,.009,.966,.936]],[4.25,rest]],blinks:[1.31],sleep:[.64,2.2]},
    {name:'smile',duration:4.2,keys:[[0,rest],[.74,[.24,-.24,-.45,.014,.015,.966,.953]],[1.59,[.23,-.36,-.53,.009,-.019,.951,.968]],[2.4,[.11,-.25,-.42,0,.016,.971,.945]],[4.2,rest]],blinks:[.97,2.66],smile:[1.08,2.77]}
  ];
  const lerp=(a,b,w)=>a+(b-a)*w;
  const weight=x=>x*x*(3-2*x);
  const cap=x=>Math.max(0,Math.min(1,x));
  const poseAt=(clip,t)=>{
    const keys=clip.keys;
    for(let i=1;i<keys.length;i++)if(t<=keys[i][0]){
      const [a,previous]=keys[i-1],[b,next]=keys[i];
      const w=weight(cap((t-a)/(b-a)));return previous.map((v,k)=>lerp(v,next[k],w));
    }
    return rest;
  };
  const lidAt=(clip,t)=>{
    let open=1;
    if(clip.sleep){const [a,b]=clip.sleep; open=1-.55*weight(cap((t-a)/.68))*weight(cap((b-t)/.36));}
    for(const start of clip.blinks){
      const d=t-start;
      if(d>=0&&d<=.247)open=Math.min(open,d<.108?lerp(1,.055,weight(d/.108)):lerp(.055,1,weight((d-.108)/.139)));
    }
    return open;
  };
  const samples=Array.from({length:34},(_,i)=>[Math.cos(i*tau/34),Math.sin(i*tau/34)]);
  const eyes=[-.27,.31].map(a=>({n:[Math.sin(a),0,Math.cos(a)],t:[Math.cos(a),0,-Math.sin(a)]}));
  const fmt=n=>n.toFixed(4);
  function renderEye(eye,lid,smile,cy,sy,cp,sp,cr,sr){
    // The local outline sits on a tangent plane; normalize each point onto the sphere.
    const points=samples.map(([c,s])=>{
      const u=smile ? .127*c : .083*lid**.16*c;
      const v=smile?(-.05*(1-c*c)+.029*s)*Math.max(.19,lid):(.083*s+.115*Math.sign(s))*lid;
      const x=eye.n[0]+u*eye.t[0],z=eye.n[2]+u*eye.t[2],r=Math.hypot(x,v,z);
      const X=(x*cy+z*sy)/r,Z=(-x*sy+z*cy)/r,Y=v/r;
      const V=Y*cp+Z*sp;
      return [X*cr-V*sr, X*sr+V*cr, Z*cp-Y*sp];
    });
    // Clip polygons at the front hemisphere, rather than letting the back eye show through.
    const visible=[];
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length];
      if(a[2]>=0)visible.push(a);
      if((a[2]<0)!==(b[2]<0)){const w=a[2]/(a[2]-b[2]);visible.push([lerp(a[0],b[0],w),lerp(a[1],b[1],w),0]);}
    }
    return visible.length>2?'M'+visible.map(([x,y])=>fmt(x)+' '+fmt(y)).join('L')+'Z':'';
  }
  function draw(body,holes,pose,lid,smile){
    const [yaw,pitch,roll,x,y,w,h]=pose;
    const angle=[Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch),Math.cos(roll),Math.sin(roll)];
    body.setAttribute('transform',`translate(${fmt(x)} ${fmt(y)}) scale(${fmt(w)} ${fmt(h)})`);
    for(let i=0;i<2;i++)holes[i].setAttribute('d',renderEye(eyes[i],Array.isArray(lid)?lid[i]:lid,smile,...angle));
  }
  if(typeof module!=='undefined'&&module.exports){module.exports={renderEye,eyes,poseAt,lidAt,rest,clips};return;}
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let dispose;
  function mount(){
    dispose?.();
    const mark=document.querySelector('#footer_deal .grokbot-mark');
    if(!mark)return;
    const body=mark.querySelector('.grokbot-body'),holes=[...mark.querySelectorAll('.grokbot-eye')];
    if(!body||holes.length!==2)return;
    let frame=null,last=0,t=0,seen=false,bag=[],current;
    const next=()=>{
      if(!bag.length){
        bag=clips.slice();
        for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}
        if(bag[0]===current)[bag[0],bag[1]]=[bag[1],bag[0]];
      }
      current=bag.shift();mark.dataset.grokClip=current.name;
    };
    const stop=()=>{if(frame!==null)cancelAnimationFrame(frame);frame=null;last=0;};
    function tick(now){
      if(last)t+=Math.min(.06,(now-last)/1000);
      last=now;
      if(!current)next();
      if(t>=current.duration){t-=current.duration;next();}
      const smile=current.smile&&t>=current.smile[0]&&t<current.smile[1];
      draw(body,holes,poseAt(current,t),lidAt(current,t),smile);
      frame=requestAnimationFrame(tick);
    }
    const sync=()=>{
      if(reduced.matches){stop();mark.dataset.grokMotion='reduced';draw(body,holes,rest,1,false);}
      else if(document.hidden||!seen){stop();mark.dataset.grokMotion='paused';}
      else if(frame===null){mark.dataset.grokMotion='running';frame=requestAnimationFrame(tick);}
    };
    draw(body,holes,rest,1,false);
    const observer=new IntersectionObserver(entries=>{seen=entries.some(e=>e.isIntersecting);sync();},{threshold:.01});
    observer.observe(mark);
    document.addEventListener('visibilitychange',sync);
    reduced.addEventListener('change',sync);
    sync();
    dispose=()=>{observer.disconnect();stop();document.removeEventListener('visibilitychange',sync);reduced.removeEventListener('change',sync);};
  }
  let disposeMarquee;
  const marqueeClips=[
    ...clips,
    {name:'wink',duration:3.6,keys:[[0,rest],[.74,[.29,-.27,-.44,0,.013,.955,.962]],[1.65,[.19,-.21,-.34,0,.005,.97,.97]],[3.6,rest]],blinks:[],wink:[.89,0]},
    {name:'surprise',duration:3.9,keys:[[0,rest],[.66,[.16,-.20,-.35,0,.008,.97,.93]],[1.03,[.20,-.36,-.30,0,-.03,.94,1.04]],[2.22,[.32,-.30,-.32,0,-.015,.95,.99]],[3.9,rest]],blinks:[2.52],wide:[1,2.15]},
  ];
  function mountMarquee(){
    disposeMarquee?.();disposeMarquee=undefined;
    const rack=document.querySelector('#random-banner .grok-marquee');
    if(!rack)return;
    const groups=new Map();
    for(const mark of rack.querySelectorAll('.grok-marquee-bot')){
      const id=mark.dataset.grokVariant,body=mark.querySelector('.grokbot-body'),holes=[...mark.querySelectorAll('.grokbot-eye')];
      if(!body||holes.length!==2)continue;
      if(!groups.has(id))groups.set(id,{arts:[],clip:null,t:0,bag:[]});
      groups.get(id).arts.push({mark,body,holes});
    }
    // Seed different expressions across the six designs; a repeated conveyor tile
    // uses the same state as its twin so there is no jump at the loop seam.
    const initial=marqueeClips.slice();
    const shuffle=list=>{for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}return list;};
    shuffle(initial);
    const pick=group=>{
      if(!group.bag.length){
        group.bag=shuffle(marqueeClips.slice());
        if(group.bag[0]===group.clip)[group.bag[0],group.bag[1]]=[group.bag[1],group.bag[0]];
      }
      group.clip=group.bag.shift();
    };
    for(const group of groups.values()){
      group.clip=initial.shift()||marqueeClips[0];
      group.t=group.clip.duration*(.18+Math.random()*.43);
      group.bag=shuffle(marqueeClips.filter(c=>c!==group.clip));
    }
    const paint=group=>{
      const {clip,t}=group;
      let lid=lidAt(clip,t);
      if(clip.wide&&t>clip.wide[0]&&t<clip.wide[1])lid*=1+.17*Math.sin(Math.PI*(t-clip.wide[0])/(clip.wide[1]-clip.wide[0]));
      if(clip.wink){const [when,eye]=clip.wink,w=(t-when)/.32;if(w>=0&&w<=1){
        const both=[lid,lid];both[eye]=lerp(lid,.06,Math.sin(w*Math.PI)**2);lid=both;
      }}
      const pose=poseAt(clip,t),smile=clip.smile&&t>=clip.smile[0]&&t<clip.smile[1];
      const [first,...copies]=group.arts;
      draw(first.body,first.holes,pose,lid,smile);
      first.mark.dataset.grokClip=clip.name;
      const matrix=first.body.getAttribute('transform');
      const apertures=first.holes.map(eye=>eye.getAttribute('d'));
      for(const {mark,body,holes} of copies){
        mark.dataset.grokClip=clip.name;
        body.setAttribute('transform',matrix);
        holes.forEach((eye,i)=>eye.setAttribute('d',apertures[i]));
      }
    };
    for(const group of groups.values())paint(group);
    let seen=false,frame=null,last=0;
    function tick(now){
      if(!last)last=now;
      if(now-last>=37){
        const step=Math.min(.08,(now-last)/1000);last=now;
        for(const group of groups.values()){
          group.t+=step;
          if(group.t>=group.clip.duration){group.t-=group.clip.duration;pick(group);}
          paint(group);
        }
      }
      frame=requestAnimationFrame(tick);
    }
    const stop=()=>{if(frame!==null)cancelAnimationFrame(frame);frame=null;last=0;};
    const sync=()=>{
      const running=seen&&!document.hidden&&!reduced.matches;
      rack.dataset.grokMotion=reduced.matches?'reduced':running?'running':'paused';
      if(running&&frame===null)frame=requestAnimationFrame(tick);
      else if(!running)stop();
    };
    const observer=new IntersectionObserver(([entry])=>{seen=entry.isIntersecting;sync();},{threshold:.02});
    observer.observe(rack.closest('#random-banner')||rack);
    document.addEventListener('visibilitychange',sync);
    reduced.addEventListener('change',sync);
    sync();
    disposeMarquee=()=>{observer.disconnect();stop();document.removeEventListener('visibilitychange',sync);reduced.removeEventListener('change',sync);};
  }
  const mountBoth=()=>{mount();mountMarquee();};
  mountBoth();
  document.addEventListener('pjax:send',()=>{dispose?.();disposeMarquee?.();});
  document.addEventListener('pjax:complete',mountBoth);
})();
