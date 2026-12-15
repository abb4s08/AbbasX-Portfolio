const events = [
  // Image, role, date, title, description, image description
  ["masterclass", "Hosted", "28 Sep 2026", "Prompt Engineering Masterclass", "I co-presented Intellexa REC’s online session on writing prompts, checking AI responses and using them responsibly.", "Prompt Engineering Masterclass title slide naming speakers Siddhartha Balaji and Mohamed Abbas", true],
  ["sapiens", "Attended", "2026", "Sapiens Campus · Class 102", "I joined a discussion on student life and heard Kevin DS explain how he built his portfolio and chose which work to show.", "Class 102 group photo"],
  ["game", "Hosted", "Nov 2026", "Game On Night", "As a Google Student Ambassador, I led a workshop where students designed game missions with Gemini, made visuals with Nano Banana and pitched their ideas in 60 seconds.", "November Team Gemini event artwork", true],
  ["grafana", "Attended", "21 Nov 2026", "Grafana & Friends Chennai", "At ZoomInfo, I heard engineers explain why a healthy dashboard can hide failures and how logs and traces help uncover them.", "Grafana meetup group at ZoomInfo"],
  ["workday", "Attended", "Oct 2026", "Hacktoberfest at Workday", "I explored open-weight models, AI agents and how improving documentation can help new developers contribute to open source.", "Mohamed at the Workday venue"],
  ["career-group", "Attended", "Aug 2026", "Cracking MAANG & Career Growth with AI", "I attended a session on technical hiring, building a résumé and using AI tools to prepare for placements.", "Group photo at Cracking MAANG and Career Growth with AI"],
];

const gallery = document.querySelector("#events");
const rail = gallery.querySelector(".event-rail");
const eventModal = document.querySelector("#event-modal");
const auto = gallery.querySelector(".play-events");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
let playing = !reduceMotion.matches, visible = false, timer, active = 0;
const entries = events.map(([file, role, date, title, copy, alt, fit]) => {
  const card = document.createElement("article");
  card.dataset.group = role.toLowerCase();
  card.dataset.photo = file;
  card.innerHTML = `<button class="event-picture" aria-haspopup="dialog" aria-label="Enlarge image for ${title}">
    <img loading="lazy" class="${fit ? 'fit' : ''}" src="assets/events/${file}.jpg" alt="${alt}">
    <span><svg class="icon" aria-hidden="true"><use href="#zoom"/></svg></span></button>
    <div class="event-meta"><b>${role}</b><span>${date}</span></div>
    <h3>${title}</h3><p>${copy}</p>`;
  card.querySelector("button").onclick = () => {
    pauseEvents();
    const image = eventModal.querySelector("img");
    image.src = card.querySelector("img").src;
    image.alt = alt;
    eventModal.querySelector("h2").textContent = title;
    eventModal.showModal();
  };
  rail.append(card);
  return card;
});
function selectRole(role) {
  return entries.filter(card => {
    card.hidden = card.dataset.group !== role;
    return !card.hidden;
  });
}
if (new URLSearchParams(location.search).get("events") === "hosted") {
  gallery.querySelectorAll("[data-events]").forEach(button =>
    button.setAttribute("aria-pressed", String(button.dataset.events === "hosted"))
  );
}
let showing = selectRole(gallery.querySelector('[data-events][aria-pressed="true"]').dataset.events);

const progressBar = gallery.querySelector(".event-progress");
const statusLabel = gallery.querySelector(".event-status");
const still = () => reduceMotion.matches || document.documentElement.classList.contains("paused");

// One unit of travel is one event. Keep fractional positions during a drag.
let position=0, destination=0, frame=0, drag=null, width=1, narrow=false;
const wrap=(n)=>((n%showing.length)+showing.length)%showing.length;
const bound=n=>showing.length===2?Math.max(0,Math.min(1,n)):n;
function paint(){
  active=wrap(Math.round(position));
  const pair=showing.length===2, duo=pair&&!narrow;
  showing.forEach((card,i)=>{
    let d=i-position;
    if(!pair)d=wrap(d+2)-2;
    const distance=Math.abs(d), depth=Math.min(1,distance);
    const x=duo?(i-.5)*101-d*3:d*(narrow?85:94);
    const angle=-Math.sign(d)*depth*(duo?23:34);
    const scale=1-(duo ? .095 : .145)*depth;
    const alpha=(1-depth*.23)*Math.max(0,Math.min(1,(1.78-distance)*2));
    card.style.setProperty('--pose','translateX('+x+'%) perspective('+Math.round(width*2.5)+'px) rotateY('+angle+'deg) scale('+scale+')');
    card.style.setProperty('--visibility',alpha);
    card.style.zIndex=String(100-Math.round(distance*40));
    card.style.pointerEvents=distance>1.45?'none':'';
    card.classList.toggle('current-event',i===active);
    card.querySelector('button').tabIndex=i===active?0:-1;
  });
  const label=String(active+1).padStart(2,'0')+' / '+String(showing.length).padStart(2,'0');
  if(statusLabel.textContent!==label){
    statusLabel.textContent=label;
    progressBar.style.transform='scaleX('+((active+1)/showing.length)+')';
  }
}
function schedule(){
  clearTimeout(timer);
  auto.textContent=playing?'Pause':'Play';
  auto.setAttribute('aria-label',auto.textContent+' event slideshow');
  if(playing&&visible&&!document.hidden&&!frame&&!drag&&!(matchMedia("(hover:hover)").matches&&rail.matches(":hover")))
    timer=setTimeout(()=>moveEvent(1),6500);
}
function settle(){
  cancelAnimationFrame(frame);frame=0;
  position=destination=wrap(Math.round(position));
  paint();
}
function pauseEvents(){
  playing=false;
  if(frame)settle();
  schedule();
}
function glide(to){
  clearTimeout(timer);cancelAnimationFrame(frame);
  const from=position, start=performance.now();
  destination=bound(to);
  const duration=still()?0:Math.min(580,240+Math.abs(destination-from)*300);
  function animate(now){
    const t=duration?Math.max(0,Math.min(1,(now-start)/duration)):1;
    position=from+(destination-from)*t*t*t*(10+t*(-15+6*t));
    if(t<1){paint();frame=requestAnimationFrame(animate)}
    else{settle();schedule()}
  }
  animate(start);
}
function moveEvent(dir){
  glide(showing.length===2?1-destination:destination+dir);
}
function measure(){
  rail.dataset.role=showing[0].dataset.group;
  width=showing[0].offsetWidth||1;
  narrow=matchMedia('(max-width:680px)').matches;
  paint();
}
auto.onclick=()=>{
  if(playing)pauseEvents();
  else{playing=true;moveEvent(1);schedule()}
};
gallery.querySelectorAll('[data-step]').forEach(button=>button.onclick=()=>{
  playing=false;schedule();moveEvent(Number(button.dataset.step));
});
gallery.querySelectorAll('[data-events]').forEach(button=>button.onclick=()=>{
  cancelAnimationFrame(frame);frame=0;drag=null;
  gallery.querySelectorAll('[data-events]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  showing=selectRole(button.dataset.events);
  position=destination=0;
  measure();schedule();
});
rail.addEventListener('keydown',e=>{
  if(!['ArrowRight','ArrowLeft'].includes(e.key))return;
  e.preventDefault();playing=false;schedule();
  moveEvent(e.key==='ArrowRight'?1:-1);
  if(e.target!==rail)showing[wrap(destination)].querySelector('button').focus({preventScroll:true});
});
rail.addEventListener('focusin',()=>{playing=false;schedule()});
rail.addEventListener('mouseenter',()=>clearTimeout(timer));
rail.addEventListener('mouseleave',schedule);
rail.addEventListener('dragstart',e=>e.preventDefault());
rail.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return;
  pauseEvents();
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,origin:position,moved:false};
});
rail.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  const dx=drag.x-e.clientX;
  if(!drag.moved){
    if(Math.abs(dx)<7||Math.abs(dx)<Math.abs(drag.y-e.clientY))return;
    drag.moved=true;
    rail.setPointerCapture(e.pointerId);
    rail.classList.add('dragging');
  }
  position=bound(drag.origin+Math.max(-1,Math.min(1,dx/(width*.82))));
  paint();
});
for(const type of ['pointerup','pointercancel'])window.addEventListener(type,e=>{
  if(drag?.id!==e.pointerId)return;
  const {origin,moved}=drag;drag=null;
  rail.classList.remove('dragging');
  if(moved){
    const delta=position-origin;
    glide(origin+(Math.abs(delta)>.16?Math.sign(delta):0));
  }
});
let lastWheel=-Infinity;
rail.addEventListener('wheel',e=>{
  if(Math.abs(e.deltaX)<=Math.abs(e.deltaY)||Math.abs(e.deltaX)<3)return;
  e.preventDefault();
  if(e.timeStamp-lastWheel>220){playing=false;schedule();moveEvent(Math.sign(e.deltaX))}
  lastWheel=e.timeStamp;
},{passive:false});
document.addEventListener('visibilitychange',schedule);
reduceMotion.addEventListener('change',pauseEvents);
new ResizeObserver(measure).observe(rail);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()},{threshold:.15}).observe(rail);
const photo=new URLSearchParams(location.search).get('photo');
const selected=showing.findIndex(card=>card.dataset.photo===photo);
if(selected>=0){position=destination=selected;playing=false}
measure();schedule();
