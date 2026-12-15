// Reuse one player for the entire visit, including hash navigation.
(() => {
  const player = new Audio('assets/ambient.mp3');
  player.loop = true;
  player.preload = 'metadata';
  let button, entered = false, enabled = true, pending = false, fading;
  function display(){
    if (!button) return;
    const audible = enabled && !player.paused;
    button.setAttribute('aria-pressed',String(audible));
    button.title = audible ? 'Mute background music' : 'Play background music';
  }
  function play(){
    if(!entered || !enabled || document.hidden || pending || !player.paused)return;
    pending = true;
    player.volume = 0;
    player.play().then(()=>{
      if(!enabled || document.hidden){player.pause();return}
      const start=performance.now();
      function fade(now){
        const t=Math.min(1,(now-start)/1700);
        player.volume=.62*t*t*(3-2*t);
        if(t<1)fading=requestAnimationFrame(fade);
      }
      fading=requestAnimationFrame(fade);
    }).catch(()=>{}).finally(()=>{pending=false;display()});
  }
  function stop(){
    cancelAnimationFrame(fading);
    player.pause();
    display();
  }
  function enter(on){
    if(entered)return;
    entered=true;enabled=on;display();play();
  }
  window.addEventListener('portfolio-entry',event=>enter(event.detail),{once:true});
  document.addEventListener('DOMContentLoaded',()=>{
    button=document.getElementById('music-toggle');
    button.onclick=()=>{
      if(!player.paused){enabled=false;stop()}
      else {enabled=true;play()}
    };
    display();
    if(!window.HTMLDialogElement)enter(true);
  },{once:true});
  player.addEventListener('playing',display);
  player.addEventListener('pause',display);
  document.addEventListener('visibilitychange',()=>document.hidden?stop():play());
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',play);
  function retry(event){
    if(!event.isTrusted || event.composedPath().includes(button))return;
    play();
  }
  document.addEventListener('click',retry);
  document.addEventListener('keydown',retry);
})();
