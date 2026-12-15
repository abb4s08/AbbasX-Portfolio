(() => {
  const enabled = matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference) and (forced-colors:none)');
  const root = document.documentElement;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.setAttribute('aria-hidden','true');
  canvas.style.cssText = 'position:fixed;inset:0 auto auto 0;translate:none;width:160px;height:160px;pointer-events:none;z-index:2147483647;will-change:transform';
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = canvas.height = Math.round(160*scale);
  ctx.scale(scale,scale);
  ctx.translate(80,80);

  const {sin,cos,PI} = Math;
  // Keep the wake in viewport coordinates so old flames stay where they were lit.
  const wake = canvas.cloneNode();
  wake.style.cssText = 'position:fixed;inset:0;translate:none;width:100%;height:100%;pointer-events:none;z-index:2147483646';
  const fire = wake.getContext('2d');
  if (!fire) return;
  const trail = [];
  const lifetime = 460;
  let remainder = 0, dirty;
  const glow = document.createElement('canvas');
  glow.width = glow.height = 48;
  const brush = glow.getContext('2d');
  const gradient = brush.createRadialGradient(24,24,0,24,24,24);
  gradient.addColorStop(0,'#bcffff');
  gradient.addColorStop(.22,'#17dfffba');
  gradient.addColorStop(.5,'#006eff68');
  gradient.addColorStop(1,'#2300ff00');
  brush.fillStyle = gradient;
  brush.fillRect(0,0,48,48);

  function leaveTrail(toX,toY){
    const vx=toX-x, vy=toY-y, distance=Math.hypot(vx,vy);
    if(!distance) return;
    const born=performance.now();
    // Even spacing at both slow and fast mouse speeds.
    for(let d=4-remainder;d<=distance;d+=4){
      trail.push({x:x+vx*d/distance,y:y+vy*d/distance,born,phase:Math.random()*2*PI});
    }
    remainder=(remainder+distance)%4;
    if(trail.length>320) trail.splice(0,trail.length-320);
  }
  function drawTrail(now){
    if(dirty) fire.clearRect(...dirty);
    dirty=null;
    while(trail.length && now-trail[0].born>=lifetime) trail.shift();
    if(!trail.length) return;
    if(wake.width!==innerWidth || wake.height!==innerHeight){
      wake.width=innerWidth;
      wake.height=innerHeight;
    }
    fire.globalCompositeOperation='lighter';
    let left=innerWidth,top=innerHeight,right=0,bottom=0;
    for(const p of trail){
      const age=Math.max(0,now-p.born)/lifetime, heat=1-age;
      const sway=sin(p.x*.06+p.y*.04+age*8);
      const px=p.x+age*(sway*7+cos(p.phase)*4);
      const py=p.y-4-age*(20+sin(p.phase)*9);
      const r=3+heat*12;
      fire.globalAlpha=heat*heat*.44;
      fire.drawImage(glow,px-r,py-r,r*2,r*2);
      // Narrow rising blue tongues break away from the brighter center.
      const tip=py-(12+8*cos(p.phase+age*6))*heat;
      fire.globalAlpha=heat*.48;
      fire.drawImage(glow,px+sway*4-r*.35,tip-r*.85,r*.7,r*1.7);
      left=Math.min(left,px-18);right=Math.max(right,px+18);
      top=Math.min(top,tip-18);bottom=Math.max(bottom,py+18);
    }
    dirty=[left,top,right-left,bottom-top];
  }
  const sparks = [];
  let x,y,layer,frame=0,last=0,dx=0,dy=0,burst=0,nextSpark=0,hover=false;
  function stop(){
    cancelAnimationFrame(frame);
    frame=last=dx=dy=burst=0;
    sparks.length=0;
    trail.length=remainder=0;
    drawTrail(0);
    wake.remove();
    layer?.classList.remove('flaming');
    canvas.remove();
  }
  function track(e){
    const path=e.composedPath();
    if (!enabled.matches || root.classList.contains('paused') || e.pointerType!=='mouse' ||
        path.some(el=>el.matches?.('input,textarea,select,[contenteditable],.dragging,#proof-image,iframe'))) return stop();
    const parent=path.find(el=>el instanceof HTMLDialogElement) || document.body;
    if(parent!==layer || !canvas.isConnected){
      layer?.classList.remove('flaming');
      layer=parent;
      layer.append(wake,canvas);
      layer.classList.add('flaming');
    }
    hover=path.some(el=>el.matches?.('a,button,[role=button],summary'));
    if(frame){
      leaveTrail(e.clientX,e.clientY);
      dx+=x-e.clientX;
      dy+=y-e.clientY;
      const limit=Math.max(1,Math.hypot(dx,dy)/44);
      dx/=limit; dy/=limit;
    }
    x=e.clientX; y=e.clientY;
    canvas.style.transform='translate3d('+(x-80)+'px,'+(y-80)+'px,0)';
    if(e.type==='pointerdown'){
      burst=1;
      for(let i=0;i<14;i++) emit(true);
    }
    if(!frame) draw(performance.now());
  }
  function emit(blast){
    const a=Math.random()*2*PI;
    const speed=blast?105+Math.random()*55:12+Math.random()*16;
    sparks.push({x:0,y:-3,z:sin(a*3)*10,vx:cos(a)*speed,vy:sin(a)*speed-57,life:1});
  }
  const halo=ctx.createRadialGradient(0,-10,0,0,-10,30);
  halo.addColorStop(0,'#22eaffb0');
  halo.addColorStop(.48,'#0077ff49');
  halo.addColorStop(1,'#0040ff00');

  function draw(now){
    if(!canvas.isConnected || root.classList.contains('paused')) return stop();
    const dt=Math.min(.05,(now-last)/1000), t=now/1000;
    last=now;
    drawTrail(now);
    dx*=Math.exp(-dt*10); dy*=Math.exp(-dt*10);
    burst=Math.max(0,burst-dt*3);
    const lift=hover?1.14:1;
    const height=(31+sin(t*9)*2+sin(t*16))*lift+burst*11;
    ctx.clearRect(-80,-80,160,160);
    ctx.globalCompositeOperation='lighter';
    ctx.fillStyle=halo;
    ctx.fillRect(-32,-42,64,64);
    // Twisting filaments around a tapered 3D core. Project each sample
    // through a short perspective lens before blending the emitted light.
    for(let strand=0;strand<12;strand++){
      const phase=strand*2.4;
      const core=strand<3;
      const length=core?.54+.07*sin(t*12+phase):.79+.21*sin(t*6+phase);
      ctx.fillStyle=core?'#77faff':strand%2?'#00bdff':'#174bff';
      for(let j=0;j<42;j++){
        const u=j/42, h=u*length;
        const twist=phase+t*3.3-h*6+sin(t*7-h*8+phase)*.7;
        const radius=(core?1.6:6.7)*Math.pow(1-u,.68)*Math.min(1,.25+u*6)*lift;
        const z=sin(twist)*radius;
        const perspective=32/(32-z);
        const wave=sin(h*9-t*7)*4+sin(h*14-t*10)*2;
        const px=(cos(twist)*radius+wave*h+dx*h*h)*perspective;
        const py=(-height*h+dy*h*h)*perspective;
        ctx.globalAlpha=(core?.31:.17)*(1-u*.74)*perspective;
        ctx.beginPath();
        ctx.arc(px,py,(core?2.3:2.7)*(1-u*.91)*perspective,0,2*PI);
        ctx.fill();
      }
    }
    if(now>=nextSpark){emit(false);nextSpark=now+45;}
    for(let i=sparks.length-1;i>=0;i--){
      const s=sparks[i];
      s.life-=dt*2.6;
      if(s.life<=0){sparks.splice(i,1);continue;}
      s.x+=dt*(s.vx+dx*2); s.y+=dt*s.vy;
      const p=48/(48-s.z);
      ctx.globalAlpha=s.life;
      ctx.fillStyle=s.z>0?'#a2ffff':'#268aff';
      ctx.beginPath();
      ctx.arc(s.x*p,s.y*p,p*s.life*1.55,0,2*PI);
      ctx.fill();
    }
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='source-over';
    ctx.fillStyle='white';
    ctx.strokeStyle='#0361ad';
    ctx.beginPath(); ctx.arc(0,0,2.6,0,2*PI); ctx.stroke(); ctx.fill();
    frame=requestAnimationFrame(draw);
  }
  for(const type of ['pointermove','pointerdown','pointerover']) document.addEventListener(type,track,{passive:true,capture:true});
  root.addEventListener('pointerleave',stop);
  window.addEventListener('blur',stop);
  document.addEventListener('visibilitychange',stop);
  enabled.addEventListener('change',stop);
})();
