// A modal in its own shadow tree keeps portfolio selectors and dialog handlers separate.
(() => {
  if (!window.HTMLDialogElement) return;
  // Begin at Home before the browser resolves a saved section fragment.
  if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
  const host = document.createElement('div');
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `
    <link rel="stylesheet" href="knight-intro/intro.css?v=14">
    <dialog aria-label="Knight introduction" style="background-color:#020611">
      <div id="haze"></div><canvas id="dust"></canvas><div id="halo"></div>
      <div id="corona"></div><canvas id="fire"></canvas><div id="pool"></div>
      <div id="stage"><img id="original" src="knight-intro/emblem.svg" alt="Knight emblem"><canvas id="eyes" width="400" height="112"></canvas></div>
      <div id="visor"></div><canvas id="sparks"></canvas><div id="energy"></div>
      <button id="enter" hidden aria-label="Continue"><canvas id="wick" width="190" height="42" aria-hidden="true"></canvas><span class="ember-word">Cont<span class="ember-i">i</span>nue<canvas id="tips" width="224" height="64" aria-hidden="true"></canvas></span><svg viewBox="0 0 22 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M0 8H20M13 1L20 8 13 15"/></svg></button>
      <span id="unlock-hint" hidden>Tap to play audio</span>
      <button id="sound" aria-label="Intro sound" aria-pressed="true" title="Mute intro sound">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M3 9h4l5-4v14l-5-4H3Z"/><path class="waves" d="M15.5 8.5a5 5 0 010 7M18 5a9 9 0 010 14"/><path class="mute" d="m16 10 5 5m0-5-5 5"/>
        </svg>
        <span>Mute</span>
      </button>
    </dialog>`;
  const get = id => root.getElementById(id);
  const modal = root.querySelector('dialog'), button = get('enter');
  const stage = get('stage'), original = get('original');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const previous = document.documentElement.style.overflow;
  let frame, entrance, ended = false, leaving = false, started, fireStart, fireDraw;
  let W,H,cx,cy,size,previousFire = -100;
  const clamp = t => Math.min(1,Math.max(0,t));
  const css = root.querySelector('link');
  const loaded = new Promise((resolve,reject) => {css.onload=resolve; css.onerror=reject});
  // Keep the screen dark while the component stylesheet arrives.
  host.style.cssText = 'position:fixed;inset:0;background:#020611;z-index:2147483647';
  document.body.append(host);
  document.documentElement.classList.add('knight-active');
  document.documentElement.style.overflow='hidden';
  const timeout = setTimeout(finish,10000);
  function finish(){
    if (ended) return;
    ended=true;
    if(!leaving)score.enterPortfolio();
    score.close();
    clearTimeout(timeout);
    cancelAnimationFrame(frame);
    removeEventListener('resize',resize);
    reduced.removeEventListener('change',still);
    if (modal.open) modal.close();
    host.remove();
    document.documentElement.classList.remove('knight-active');
    window.dispatchEvent(new Event('knight-finished'));
    document.documentElement.style.overflow=previous;
    window.scrollTo({top:0, left:0, behavior:'instant'});
    if (entrance?.paused()) entrance.play();
  }
  // Preserve the site's own entrance timeline, including its original stagger.
  document.addEventListener('DOMContentLoaded',()=>{
    if (ended || reduced.matches || !window.gsap) return;
    const tween = gsap.getTweensOf('.header').find(t => t.parent && t.parent !== gsap.globalTimeline);
    if (tween) entrance=tween.parent.pause(0);
  },{once:true});
  modal.addEventListener('cancel',event=>{event.preventDefault(); finish()});
  const dust = get('dust').getContext('2d'), sparks = get('sparks').getContext('2d');
  function resize(){
    const rect=stage.getBoundingClientRect();
    W=modal.clientWidth; H=modal.clientHeight;
    cx=W/2; cy=rect.y+rect.height/2; size=rect.width;
    const ratio=Math.min(1.5,devicePixelRatio,1800/Math.max(W,H));
    for (const ctx of [dust,sparks]){
      ctx.canvas.width=W*ratio;ctx.canvas.height=H*ratio;
      ctx.setTransform(ratio,0,0,ratio,0,0);
    }
  }
  // Seams in the source's 505 x 499 pixel coordinate system, mirrored at the crest.
  const half=[
    [[0,0],[208,0],[230,55],[206,116],[164,92],[0,102]],
    [[0,102],[164,92],[156,140],[126,158],[0,209]],
    [[164,92],[206,116],[230,55],[238,155],[220,200],[156,140]],
    [[208,0],[252.5,0],[252.5,221],[220,200],[238,155],[230,55]],
    [[0,209],[126,158],[134,199],[140,246],[137,286],[0,315]],
    [[126,158],[156,140],[220,200],[252.5,221],[252.5,264],[167,221],[134,199]],
    [[134,199],[167,221],[252.5,264],[252.5,281],[188,257],[140,246]],
    [[140,246],[188,257],[252.5,281],[252.5,389],[221,359],[207,309],[157,274]],
    [[140,246],[157,274],[207,309],[221,359],[228,403],[192,348],[137,286]],
    [[0,315],[137,286],[192,348],[0,330]],
    [[0,330],[192,348],[228,403],[0,385]],
    [[0,385],[228,403],[252.5,423],[252.5,499],[0,499]],
    [[221,359],[252.5,389],[252.5,423],[228,403]]
  ];
  const plates=half.flatMap(poly=>[poly,poly.map(([x,y])=>[505-x,y])]);
  // Visible centers from the supplied alpha mask, excluding transparent margins.
  const pivots=[[204, 86], [148, 130], [203, 135], [241, 123], [125, 229], [186, 200], [185, 243], [214, 303], [183, 318], [151, 324], [184, 372], [229, 420], [237, 391]];
  const landings=[];
  function assemble(){
    const animations=plates.map((points,i)=>{
      const piece=original.cloneNode(false);
      piece.removeAttribute('id');piece.alt='';piece.className='plate';
      piece.style.clipPath='polygon('+points.map(([x,y])=>x/5.05+'% '+y/4.99+'%').join(',')+')';
      const [px,py]=pivots[i>>1];
      const x=i%2 ? 1-px/505 : px/505, y=py/499;
      piece.style.transformOrigin=x*100+'% '+y*100+'%';
      stage.append(piece);
      // Step around a rectangle in a coprime order, alternating near and distant starts.
      const angle=((i*11)%plates.length)/plates.length*Math.PI*2;
      const u=Math.cos(angle),v=Math.sin(angle), edge=Math.max(Math.abs(u),Math.abs(v));
      const distance=.88+.2*(i%4)/3;
      const dx=(W*.5*u/edge)*distance+(0.5-x)*size;
      const dy=(H*.5*v/edge)*distance+H/2-cy+(.5-y)*size;
      const bend=(i%2 ? 1:-1)*Math.min(size,W)*(.12+.24*(i%5)/4);
      const spin=(i%2?-1:1)*(42+i*41%128);
      const tilt=(i*79%145)-72;
      const depth=(i%3-1)*190;
      // Brake in an exploded view, then lock paired plates from the outside in.
      const delay=40+(i*7%26)*24;
      const arrival=delay+930+i*157%405;
      const lock=2020+[3,1,4,11,0,9,10,7,5,2,6,8,9][i>>1]*47+i%2*9;
      const duration=lock-delay;
      const sx=(x-.5)*size*.45+(i%2?1:-1)*size*.044;
      const sy=(y-.5)*size*.47;
      landings.push({x,y,time:lock,delay,arrival,u,spin,speed:Math.hypot(dx,dy)/(arrival-delay)});
      const keys=Array.from({length:33},(_,k)=>{
        const t=k/32, f=t*t*(3-2*t), a=1-f, curve=4*f*a;
        const tx=dx*a+sx*f-v*curve*bend, ty=dy*a+sy*f+u*curve*bend;
        return {offset:t*(arrival-delay)/duration,
          transform:`translate3d(${tx}px,${ty}px,${depth*a}px) rotateZ(${spin*(a+.045*f)}deg) rotateY(${tilt*(a+.16*f)}deg) rotateX(${40*curve}deg) scale(${1+a*(i%2 ? .45 : -.32)})`,
          opacity:clamp(t*7),filter:`brightness(${1.3+.8*curve})`};
      });
      keys.push({offset:1-158/duration,transform:`translate3d(${sx*.86}px,${sy*.86}px,0px) rotateZ(0deg) rotateY(0deg) rotateX(0deg) scale(1)`,filter:'brightness(1.6)',easing:'cubic-bezier(.65,0,.85,.36)'},
        {offset:1,transform:'none',filter:'brightness(1)'});
      return piece.animate(keys,{duration,delay,fill:'both'}).finished;
    });
    score.track(started,landings);
    return Promise.all(animations);
  }
  function join(){
    modal.classList.add('formed');
    stage.querySelectorAll('.plate').forEach(p=>p.remove());
  }
  let exitLayers;
  function ready(){
    if(ended || !button.hidden)return;
    if(!reduced.matches && stage.animate) exitLayers=prepareExit();
    button.hidden=false;
    score.appear();
    if(!reduced.matches) button.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'});

  }
  function still(){
    if (!reduced.matches || ended) return;
    if(leaving) return finish();
    modal.getAnimations({subtree:true}).forEach(anim=>{if(anim.effect.getTiming().iterations!==Infinity) anim.finish()});
    cancelAnimationFrame(frame);
    score.quiet();
    join();modal.classList.add('live');ready();
  }

  // Advect layered noise up the silhouette. Only the small local flame texture is
  // recomputed per frame. The high-resolution original stays on its own layer.
  function makeFire(){
    const canvas=get('fire'), ctx=canvas.getContext('2d',{willReadFrequently:true});
    const n=canvas.width=canvas.height=W<620?224:320;
    const buffer=ctx.createImageData(n,n), pixels=buffer.data;
    const mask=new Path2D('M252 13L216 66L170 104L163 94L126 158L108 204L118 264L137 288L122 330L157 374L252 456L348 374L383 330L368 288L387 264L397 204L379 158L342 94L335 104L289 66Z');
    const edge=new Float32Array(n*n);
    for(const [blur,weight] of [[.012,.52],[.045,.36],[.10,.12]]){
      ctx.clearRect(0,0,n,n);
      ctx.save();ctx.filter='blur('+n*blur+'px)';
      ctx.translate(n/2,n/2);ctx.scale(n/833,n/833);ctx.translate(-252.5,-249.5);
      ctx.fill(mask);ctx.restore();
      const data=ctx.getImageData(0,0,n,n).data;
      for(let j=0;j<edge.length;j++)edge[j]+=weight*data[j*4+3]/255;
    }
    ctx.clearRect(0,0,n,n);
    const field=Float32Array.from({length:65536},()=>Math.random());
    function noise(x,y){
      const ix=Math.floor(x),iy=Math.floor(y);
      let a=x-ix,b=y-iy;
      a*=a*(3-2*a);b*=b*(3-2*b);
      const r=(iy&255)*256,s=((iy+1)&255)*256,l=ix&255,h=(ix+1)&255;
      return (field[r+l]*(1-a)+field[r+h]*a)*(1-b)+(field[s+l]*(1-a)+field[s+h]*a)*b;
    }
    // A separate, small foreground texture follows the two sloped visor openings.
    const eyes=get('eyes').getContext('2d');
    const strip=eyes.createImageData(400,112);
    function visor(t,power){
      for(let j=0;j<44800;j++){
        const i=j*4, x=(j%400+.5)/400-.5, y=(j/400|0)/400+.26;
        const r=Math.abs(x)-.066;
        if(r<0 || r>.36){strip.data[i+3]=0;continue}
        const trail=clamp((r-.046)/.28);
        const a=r*13-t*3.2+(x<0?19:0);
        const b=y*21+t*2.3;
        const swirl=noise(a,b)-.5;
        const f=noise(a*2.4+swirl,b*1.5+swirl)*.63+noise(a*5,b*3)*.37;
        const line=.501-.33*r;
        const offset=y-line+trail*(.045+swirl*.14);
        const width=.012+trail*.047;
        const attenuation=clamp(r*68)*clamp(1.22-trail*1.25);
        const gas=clamp(1.08+f*.91-.31-Math.abs(offset)/width);
        const core=clamp(1-Math.abs(y-line)/.008)*clamp(1.75-r*13);
        const h=clamp((gas*attenuation+core)*power);
        strip.data[i]=215*h**5;
        strip.data[i+1]=244*h*h;
        strip.data[i+2]=255*clamp(h*2.3);
        strip.data[i+3]=255*clamp(h*1.85);
      }
      eyes.putImageData(strip,0,0);
    }
    // A small flame strip shares the helmet's noise field and render clock.
    const wick=get('wick').getContext('2d'), stripFire=wick.createImageData(190,42);
    const tips=get('tips').getContext('2d'), crown=tips.createImageData(224,64);
    // Use the top ink edge of each glyph as the base of its flame.
    tips.font='800 44px "DM Sans", sans-serif';
    tips.scale(224/tips.measureText('Continue').width,1);
    tips.fillText('Continue',0,59);
    const ink=tips.getImageData(0,0,224,64).data;
    const tops=Array.from({length:224},(_,x)=>{
      let y=0;
      while(y<64 && ink[(224*y+x)*4+3]<90)y++;
      return y;
    });
    function letterFire(t){
      const pixels=crown.data;
      for(let x=0;x<224;x++){
        const flicker=noise(x*.055,t*2.3);
        for(let y=0;y<64;y++){
          const i=(224*y+x)*4;
          const wave=noise(x*.08,y*.04+t*3)-.5;
          const base=tops[Math.round(x+wave*10)];
          const h=base-y;
          if(!base||base===64||h<0){pixels[i+3]=0;continue}
          const f=noise(x*.13+wave,y*.075+t*5);
          const heat=clamp(1-h/(3+flicker*27*f)+.12*f);
          pixels[i]=100*heat**3;
          pixels[i+1]=70+175*heat**2;
          pixels[i+2]=255;
          pixels[i+3]=205*heat;
        }
      }
      tips.putImageData(crown,0,0);
    }
    function drawWick(t){
      const data=stripFire.data;
      for(let y=0;y<42;y++)for(let x=0;x<190;x++){
        const i=(y*190+x)*4, h=36-y, edge=Math.abs(x-95)/95;
        const wind=noise(x*.055,t*2+y*.05)-.5;
        const f=noise(x*.12+wind*1.4,y*.08+t*4)*.68+noise(x*.28,t*6+y*.15)*.32;
        const length=(9+27*edge)*(1-edge**6);
        const heat=clamp(1.06+f*.58-.25-(h<0?-h/5:h/(1+length*(.18+f*f*1.6))));
        data[i]=155*heat**5;
        data[i+1]=225*heat**2;
        data[i+2]=255;
        data[i+3]=255*heat*clamp((1-edge)*6);
      }
      wick.putImageData(stripFire,0,0);
    }
    return (time,power)=>{
      const t=time*.001;
      visor(t,power);
      if(!button.hidden && !leaving){drawWick(t);letterFire(t)}
      for(let j=0;j<n*n;j++){
        const i=j*4;
        if(edge[j]<.0001||edge[j]>.96){pixels[i+3]=0;continue}
        const x=(j%n)/n,y=(j/n|0)/n;
        const curl=noise(x*10+t*.52,y*7+t*1.6)-.5;
        const a=x+curl*.075,b=y+t*.31;
        const f=noise(a*23,b*9)*.54+noise(a*49+t,b*21)*.27+noise(a*94,b*41)*.14+noise(a*193,b*84)*.05;
        const dx=(curl*.085+(f-.5)*.092+(.5-x)*.14)*power;
        const dy=(.017+Math.max(0,f-.29)*.25)*power;
        const heat=edge[Math.min(n-1,(y*n+dy*n)|0)*n+((x+dx)*n|0)] || 0;
        const hot=clamp((heat*.73+edge[j]*.22+f*.79-.46)*1.19);
        const flame=hot*hot*power;
        const smoke=clamp(edge[j]*7)*(.24+curl*.24)*power;
        pixels[i]=163*flame**6+smoke*42;
        pixels[i+1]=Math.min(255,flame*246)+smoke*94;
        pixels[i+2]=Math.min(255,Math.sqrt(flame)*375)+smoke*190;
        pixels[i+3]=255*clamp(flame*4+smoke);
      }
      ctx.putImageData(buffer,0,0);
    };
  }
  const motes=Array.from({length:145},()=>[Math.random(),Math.random(),Math.random(),Math.random()*6.28]);
  // Traces travel behind the armor, so even the initial discharge leaves the face readable.
  function discharge(t){
    if(t<0 || t>1150)return;
    const r=t/1150, spread=1-(1-r)**3;
    dust.save();
    dust.globalCompositeOperation='lighter';
    dust.translate(cx,cy);
    const radius=size*.24+spread*Math.hypot(W,H)*.55;
    dust.globalAlpha=(1-r)**3;
    dust.strokeStyle='#5cdfff';
    dust.lineWidth=1.5;
    dust.shadowColor='#147aff';dust.shadowBlur=16;
    dust.beginPath();dust.ellipse(0,0,radius,radius*.62,0,0,Math.PI*2);dust.stroke();
    if(t<570){
      for(const side of [-1,1]){
        dust.beginPath();
        const seed=Math.floor(t/75)+side*17;
        for(let j=0;j<=72;j++){
          const k=j/72, x=side*(size*.17+k*W*.47);
          const y=size*(.02+Math.sin(k*14+seed)*.042+Math.sin(k*39+seed)*.022+Math.sin(j*79.21+seed)*.018)*Math.sin(k*2.6);
          dust.lineTo(x,y);
        }
        dust.globalAlpha=(1-t/570)*.7;
        dust.lineWidth=5;dust.strokeStyle='#064fcd';dust.stroke();
        dust.lineWidth=1.2;dust.strokeStyle='#bafeff';dust.stroke();
      }
    }
    dust.shadowBlur=0;
    for(const [x,y,z,angle] of motes){
      const d=size*.24+spread*size*(.24+1.52*x);
      const u=Math.cos(angle),v=Math.sin(angle);
      const length=(1-r)**4*size*(.04+.28*z);
      dust.globalAlpha=(1-r)**2*(.4+y*.6);
      dust.strokeStyle=z>.7?'#acffff':'#298cff';
      dust.lineWidth=.6+z*1.6;
      dust.beginPath();dust.moveTo(u*d,v*d);dust.lineTo(u*(d+length),v*(d+length));dust.stroke();
    }
    dust.restore();
  }
  function render(now){
    if(ended || reduced.matches)return;
    const elapsed=now-started;
    const power=fireStart ? clamp((now-fireStart)/215):0;
    dust.clearRect(0,0,W,H);sparks.clearRect(0,0,W,H);
    dust.fillStyle='#8fcfff';
    for (const [x,y,z,phase] of motes){
      const r=.48+z*z*1.5;
      dust.globalAlpha=(.28+.20*Math.sin(now*.001+phase))*z;
      dust.beginPath();dust.arc(x*W+12*Math.sin(phase+now*.00045),((y+1-(elapsed*.00002*(1+z))%1)%1)*H,r,0,6.29);dust.fill();
    }
    if(fireStart)discharge(now-fireStart);
    sparks.strokeStyle='#a1f4ff';
    sparks.lineWidth=1.3;
    for(const point of landings){
      const life=(elapsed-point.time)/290;
      if(life<0||life>1)continue;
      sparks.globalAlpha=(1-life)**2;
      const x=cx+(point.x-.5)*size,y=cy+(point.y-.5)*size;
      sparks.beginPath();sparks.moveTo(x-12*life,y);sparks.lineTo(x+12*life,y);sparks.stroke();
    }
    if(power>0){
      if(now-previousFire>32){fireDraw(now,power);previousFire=now}
      for(const [x,y,z,phase] of motes){
        const life=(y+(now-fireStart)*(.0004+.00055*z))%1;
        const u=Math.cos(phase),v=Math.sin(phase);
        const span=size*(.26+life*(.09+x*.36));
        const px=cx+u*span,py=cy+v*span*1.28-size*.25*life;
        const tail=1+z*z*7;
        sparks.globalAlpha=power*(1-life)*(.35+.65*x);
        sparks.lineWidth=.5+z*1.5;sparks.strokeStyle=z>.75?'#bafaff':z>.42?'#41caff':'#2278ff';
        sparks.beginPath();sparks.moveTo(px,py);sparks.lineTo(px-u*tail,py-v*tail+1);sparks.stroke();
      }
    }
    frame=requestAnimationFrame(render);
  }
  const sound=get('sound');
  const score=createKnightAudio(sound);
  button.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')score.hover()});
  button.addEventListener('focus',()=>{if(button.matches(':focus-visible'))score.hover()});
  button.addEventListener('click',()=>{
    if(leaving)return;
    // Reveal the hero behind the fade even after a browser scroll restoration.
    window.scrollTo({top:0, left:0, behavior:'instant'});
    score.exit();
    if(reduced.matches)return finish();
    leaving=true;
    button.disabled=true;
    sound.hidden=true;
    // Reuse the last rendered fire and spark frames during the crossfade.
    cancelAnimationFrame(frame);
    removeEventListener('resize',resize);
    // Scale fixed-resolution textures instead of magnifying live SVG filters,
    // masks and screen blends into several viewport-sized render surfaces.
    const zoom='scale('+Math.max(6,Math.hypot(W,H)/size*2.6)+')';
    const fly={duration:950,fill:'forwards',easing:'cubic-bezier(.48,.04,.52,.95)'};
    button.animate([{opacity:1},{opacity:0}],{duration:155,fill:'forwards'});
    const {aura,helmet,wave}=exitLayers || prepareExit();
    aura.canvas.style.width=size*1.65+'px';
    helmet.canvas.style.width=size+'px';
    wave.canvas.style.width=Math.max(W,H)*1.5+'px';
    aura.globalCompositeOperation='screen';
    aura.drawImage(get('fire'),-192,-192,384,384);
    aura.strokeStyle='#67cfff66';
    aura.setLineDash([24,7,2,4]);
    aura.beginPath();aura.arc(0,0,120,0,Math.PI*2);aura.stroke();
    modal.insertBefore(aura.canvas,stage);
    helmet.globalCompositeOperation='screen';
    helmet.drawImage(get('eyes'),-320,-152,640,178);
    modal.insertBefore(helmet.canvas,stage);
    modal.append(wave.canvas);
    for(const id of ['stage','fire','halo','corona','sparks','visor','pool']) get(id).style.display='none';
    dust.clearRect(0,0,W,H);
    discharge(35);
    dust.canvas.style.transformOrigin=cx+'px '+cy+'px';
    dust.canvas.animate([{transform:'scale(1)',opacity:1},{transform:'scale(2.6)',opacity:0}],
      {duration:620,easing:'cubic-bezier(.12,.65,.3,1)',fill:'forwards'});
    aura.canvas.animate([{transform:'scale(1)'},{transform:'scale(.94)',offset:.19},{transform:zoom,opacity:0}],fly);
    wave.canvas.animate([{opacity:0,transform:'scale(.03)'},{opacity:.88,offset:.52},{opacity:0,transform:'scale(1.4)'}],fly);
    helmet.canvas.animate([{transform:'scale(1)'},{transform:'scale(.96)',offset:.22},{transform:'scale(4)',opacity:0}],fly);
    // Overlap the hero stagger with the reveal instead of waiting for dialog removal.
    setTimeout(()=>{if(!ended) entrance?.play(0)},350);
    modal.animate([{opacity:1},{opacity:1,offset:.54},{opacity:0}],
      {duration:1070,fill:'forwards'}).finished.then(finish,finish);
    setTimeout(finish,1250);
  });
  function prepareExit(){
    const aura=texture(384,1.65);
    const glow=aura.createRadialGradient(0,0,0,0,0,192);
    glow.addColorStop(0,'#76faff98');
    glow.addColorStop(.48,'#0087ff60');
    glow.addColorStop(1,'#005eff00');
    aura.fillStyle=glow;
    aura.fillRect(-192,-192,384,384);
    const helmet=texture(640,1);
    helmet.drawImage(original,-320,-317,640,634);
    const wave=texture(512,Math.max(W,H)*1.5/size);
    const ring=wave.createRadialGradient(0,0,0,0,0,256);
    for(const [r,color] of [[.3,'#006eff00'],[.49,'#006eff33'],[.58,'#139bffb0'],[.61,'#a1f8ff'],[.63,'#087aff'],[.7,'#004aff38'],[.83,'#004aff00']]){
      ring.addColorStop(r,color);
    }
    wave.fillStyle=ring;
    wave.fillRect(-256,-256,512,512);
    return {aura,helmet,wave};
  }
  function texture(resolution,ratio){
    const layer=document.createElement('canvas');
    layer.width=layer.height=resolution;
    layer.style.cssText='width:'+size*ratio+'px;will-change:transform,opacity';
    const context=layer.getContext('2d');
    context.translate(resolution/2,resolution/2);
    return context;
  }
  async function start(){
    await Promise.all([loaded,original.decode()]);
    if(ended)return;
    host.style.cssText='';
    sound.hidden=true;
    modal.showModal();resize();
    sound.hidden=!(window.AudioContext || window.webkitAudioContext);
    addEventListener('resize',resize);
    reduced.addEventListener('change',still);
    clearTimeout(timeout);
    if(reduced.matches || !stage.animate){score.quiet();join();modal.classList.add('live');ready();return}
    fireDraw=makeFire();
    started=performance.now();frame=requestAnimationFrame(render);
    await assemble();
    if(ended||reduced.matches)return;
    join();score.lock();
    stage.animate([{transform:'scale(1)'},{transform:'scale(.965)',offset:.16},{transform:'scale(1.035)',offset:.52},{transform:'scale(1)'}],{duration:380,easing:'ease-out'});
    await new Promise(resolve=>setTimeout(resolve,380));
    if(ended||reduced.matches)return;
    fireStart=performance.now();modal.classList.add('live');score.ignite();
    get('visor').animate([{opacity:0,transform:'scaleX(.08)'},{opacity:1,transform:'scaleX(1.1)',offset:.18},{opacity:.22,transform:'scaleX(.72)'}],{duration:930,fill:'forwards'});
    get('fire').animate([{transform:'scale(.93)'},{transform:'scale(1.22)',offset:.27},{transform:'scale(1)'}],{duration:1050,easing:'ease-out'});
    setTimeout(ready,970);
  }
  start().catch(finish);

  // Original Web Audio score. All timestamps coming from the renderer are milliseconds.
  function createKnightAudio(control) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    let preference='on';
    const hint=get('unlock-hint');
    let ctx, noise, master, bus, sparkTimer, cueStart, pieces = [];
    const forgeBytes=fetch('knight-intro/forge.mp3')
      .then(response=>response.ok ? response.arrayBuffer() : null).catch(()=>null);
    const lockBytes=fetch('knight-intro/lock.mp3')
      .then(response=>response.ok ? response.arrayBuffer() : null).catch(()=>null);
    let forgeBuffer,scheduledForge,lockBuffer;
    function tap(at,volume,pan){
      const hit=ctx.createBufferSource(), level=ctx.createGain(), position=ctx.createStereoPanner();
      hit.buffer=forgeBuffer;
      hit.playbackRate.value=random(1.08,1.48);
      position.pan.value=pan;
      level.gain.setValueAtTime(0,at);
      level.gain.linearRampToValueAtTime(volume,at+.001);
      level.gain.exponentialRampToValueAtTime(.0001,at+.112);
      hit.connect(level).connect(position).connect(bus);
      hit.start(at);
      hit.stop(at+.115);
    }
    function scheduleForge(){
      if(!active || !forgeBuffer || !pieces.length || scheduledForge===ctx)return;
      scheduledForge=ctx;
      const elapsed=performance.now()-cueStart, clock=now()-elapsed/1000;
      // Keep close pairs together as one tap, with a quicker rhythm on lock-in.
      const cues=pieces.flatMap(({arrival,time,x})=>[
        {ms:arrival,x,lock:false},{ms:time,x,lock:true}
      ]).sort((a,b)=>a.ms-b.ms);
      const last=cues[cues.length-1].ms;
      let previous=-Infinity;
      for(const {ms,x,lock} of cues){
        if(ms<elapsed || ms-previous<(lock?80:105))continue;
        const fadeOut=.35+.65*clamp((last-ms)/220);
        tap(clock+ms/1000,(lock ? .49 : .36)*random(.83,1.12)*fadeOut,(x-.5)*1.6);
        previous=ms;
      }
    }
    let active=false, burning=false, exiting=false, disposed=false, hoverAt=-Infinity;
    const random=(a,b)=>a+(b-a)*Math.random();
    const now=()=>ctx.currentTime;
    function label(){
      const on=preference==='on';
      hint.hidden=!Audio||!on||active||exiting||disposed;
      control.setAttribute('aria-pressed',String(on));
      control.title=on?'Mute intro sound':'Enable intro sound';
      control.querySelector('span').textContent=on?'Mute':'Unmute';
    }
    function setup(){
      ctx=new Audio({latencyHint:'interactive'});
      const decoding=ctx;
      if(!lockBuffer)lockBytes.then(async bytes=>{
        if(!bytes || ctx!==decoding)return;
        const buffer=await decoding.decodeAudioData(bytes.slice(0));
        if(ctx===decoding)lockBuffer=buffer;
      }).catch(()=>{}); // Keep the original lock as a fallback.
      if(!forgeBuffer)forgeBytes.then(async bytes=>{
        if(!bytes || ctx!==decoding)return;
        const buffer=await decoding.decodeAudioData(bytes.slice(0));
        if(ctx!==decoding)return;
        forgeBuffer=buffer;
        scheduleForge();
      }).catch(()=>{}); // Retain synthesized impacts if decoding is unavailable.
      const limiter=ctx.createDynamicsCompressor();
      limiter.threshold.value=-14;limiter.knee.value=9;limiter.ratio.value=8;
      limiter.attack.value=.002;limiter.release.value=.16;
      master=ctx.createGain();master.gain.value=.72;
      limiter.connect(master).connect(ctx.destination);
      bus=ctx.createGain();bus.connect(limiter);
      noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    }
    // Shared envelope and stereo path for pitched partials and filtered air.
    function voice(at,len,level,hz,end,attack,pan=0,filter='',q=1,to=pan){
      const source=filter?ctx.createBufferSource():ctx.createOscillator();
      let node=source;
      if(filter){
        source.buffer=noise;source.loop=true;
        node=ctx.createBiquadFilter();node.type=filter;node.Q.value=q;source.connect(node);
      }
      node.frequency.setValueAtTime(hz,at);
      node.frequency.exponentialRampToValueAtTime(end,at+len);
      const amp=ctx.createGain(), position=ctx.createStereoPanner();
      position.pan.setValueAtTime(pan,at);
      position.pan.linearRampToValueAtTime(to,at+len);
      amp.gain.setValueAtTime(0,at);
      amp.gain.linearRampToValueAtTime(level,at+attack);
      amp.gain.exponentialRampToValueAtTime(.00001,at+len);
      node.connect(amp).connect(position).connect(bus);
      if(filter)source.start(at,random(0,2.9));else source.start(at);
      source.stop(at+len+.005);
    }
    function metal(at,hz,gain,pan,length){
      voice(at,.055,gain*1.65,5400,900,.0015,pan,'bandpass',.8);
      for(const [ratio,weight,decay] of [[1,1,1],[2.73,.42,.67],[4.18,.24,.43]]){
        const pitch=hz*ratio;
        voice(at,length*decay,gain*weight,pitch,pitch*.97,.002,pan);
      }
    }
    function assembly(){
      scheduleForge();
      const elapsed=performance.now()-cueStart;
      const clock=now()-elapsed/1000;
      for(const {delay,arrival,time,x,u,spin,speed} of pieces){
        const pan=(x-.5)*1.6, pitch=random(.86,1.14), power=random(.7,1.12);
        if(arrival>elapsed+55){
          const at=Math.max(now(),clock+delay/1000);
          const len=clock+arrival/1000-at;
          const fast=speed>.54;
          const level=power*(fast ? .053 : .034);
          const peak=(fast?3700:1750)*pitch;
          const startPan=u*.85*clamp(len*1000/(arrival-delay));
          voice(at,len,level,peak,370,len*.49,startPan,'bandpass',1.25,pan);
          voice(at,len,.029*power,720*pitch,100,len*.43,startPan,'lowpass',.8,pan);
          // Narrow metallic overtones travel with the rotating edge of each plate.
          const turns=Math.abs(spin)/170;
          voice(at,len,.013*turns,1460*pitch,330*pitch,len*.50,startPan,'bandpass',12,pan);
          if(turns>.65)voice(at+len*.38,len*.45,.003*power,1120*pitch,560*pitch,len*.11,pan);
        }
        if(time>elapsed){
          const hit=clock+time/1000;
          if(time-elapsed>85)voice(hit-.085,.10,.048,390,2400,.074,pan,'bandpass',1.7);
          if(!forgeBuffer)metal(hit,(215+Math.abs(spin)*2.9)*pitch,.023*power,pan,.17);
        }
      }
    }
    function lock(){
      pieces=[];
      if(!active)return;
      const t=now();
      if(lockBuffer){
        const hit=ctx.createBufferSource();
        hit.buffer=lockBuffer;
        hit.connect(bus);
        hit.start(t);
        return;
      }
      if(!forgeBuffer)metal(t,139,.038,-.08,.25);
      voice(t,.68,.26,124,36,.009);
      voice(t,.32,.27,820,96,.007,0,'lowpass');
    }
    function fireBed(){
      // Crossfaded, decorrelated noise layers avoid a short repeating fire loop.
      const tick=()=>{
        if(!active||!burning||exiting)return;
        const t=now();
        for(const side of [-1,1]){
          voice(t,3.8,.29,random(220,380),120,.48,side*.61,'lowpass',1.2);
          voice(t,3.5,.033,random(750,1200),420,.53,side*.8,'bandpass',1.3);
          voice(t,3.8,.019,81+side*.6,78+side*.6,.58,side*.42);
        }
        voice(t,3.9,.042,46,40,.52);
        for(let i=0;i<6;i++){
          const at=t+i*.15+random(0,.08), pan=random(-.8,.8);
          voice(at,random(.026,.10),random(.012,.036),random(2600,5700),800,.002,pan,'highpass');
          if(Math.random()<.15)voice(at,.12,.012,random(1300,2500),165,.004,pan);
        }
        if(Math.random()<.35)voice(t+.36,.68,.045,112,49,.048);
        sparkTimer=setTimeout(tick,960);
      };
      tick();
    }
    function ignite(){
      if(burning)return;
      burning=true;
      if(!active)return;
      const t=now();
      voice(t,.87,.24,137,34,.015);
      voice(t,.82,.19,550,3350,.18,0,'bandpass',1.1);
      voice(t+.04,.52,.043,143,1180,.082);
      metal(t+.014,196,.082,0,1.54);
      voice(t+.19,1.25,.066,97,68,.045);
      fireBed();
    }
    function appear(){
      if(!active)return;
      const t=now();
      voice(t,.24,.03,660,682,.012);
      voice(t+.052,.35,.023,990,988,.014);
    }
    function hover(){
      if(!active||exiting||now()-hoverAt<.45)return;
      hoverAt=now();voice(hoverAt,.125,.021,545,810,.018);
    }
    function fade(seconds){
      if(!bus)return;
      const t=now();
      bus.gain.cancelScheduledValues(t);
      bus.gain.setTargetAtTime(0,t,seconds/5);
    }
    // Keep the one-shot independent so the final decay survives dialog removal.
    const exitClip=new window.Audio();
    exitClip.preload='auto';
    exitClip.src='knight-intro/mr_tinystark-iron-man-repulsor-157371.mp3';
    exitClip.volume=.72;
    function enterPortfolio(){
      window.dispatchEvent(new CustomEvent('portfolio-entry',{detail:preference==='on'}));
    }
    function exit(){
      if(exiting)return;
      enterPortfolio();
      exiting=true;
      hint.hidden=true;
      clearTimeout(sparkTimer);
      fade(.18);
      if(preference==='on')exitClip.play().catch(()=>{});
    }
    let attempt=0;
    function silence(){
      attempt++;
      active=false;label();
      clearTimeout(sparkTimer);
      if(!ctx)return;
      fade(.045);
      const previous=ctx;
      ctx=bus=master=noise=scheduledForge=null;
      hoverAt=-Infinity;
      setTimeout(()=>previous.close().catch(()=>{}),65);
    }
    function enable(gesture){
      if(!Audio||disposed||exiting||active||document.hidden)return;
      const id=++attempt;
      try{
        if(!ctx)setup();
        const begin=()=>{
          if(attempt!==id||disposed||exiting||active||ctx.state!=='running')return;
          active=true;label();
          if(burning)fireBed();
          else if(pieces.length)assembly();
        };
        if(ctx.state==='running')begin();
        else {
          ctx.onstatechange=begin;
          ctx.resume().then(begin).catch(()=>{if(gesture && id===attempt)silence()});
        }
      }catch{silence()}
    }
    control.onclick=()=>{
      preference=preference==='on'?'off':'on';
      label();
      if(preference==='off')silence();else enable(true);
    };
    const unlockEvents=['pointerdown','pointerup','keydown','click'];
    function unlock(event){
      if(!event.isTrusted || preference!=='on' || active || event.composedPath().includes(control))return;
      if(event.key==='Escape'||event.repeat)return;
      enable(true);
    }
    function visibility(){
      if(document.hidden)silence();
      else if(preference==='on')enable(false);
    }
    function close(){
      if(disposed)return;
      disposed=true;
      for(const type of unlockEvents)modal.removeEventListener(type,unlock,true);
      document.removeEventListener('visibilitychange',visibility);
      removeEventListener('pagehide',silence);
      removeEventListener('pageshow',visibility);
      silence();
    }
    label();
    for(const type of unlockEvents)modal.addEventListener(type,unlock,true);
    document.addEventListener('visibilitychange',visibility);
    addEventListener('pagehide',silence);
    addEventListener('pageshow',visibility);
    if(preference==='on')enable(false);
    return {
      track(start,events){cueStart=start;pieces=events;if(active)assembly()},
      lock,ignite,appear,hover,exit,close,enterPortfolio,
      quiet(){pieces=[];burning=true;if(active){silence();enable(false)}}
    };
  }


})();

