const checks = [...document.querySelectorAll('.checks input')];
const count = document.querySelector('.check-title output');
const key = 'bb-creator:delivery:v1';
function updateChecks() {
  const values = checks.map(box => box.checked);
  const ready = values.filter(Boolean).length;
  count.querySelector('b').textContent = ready;
  count.style.setProperty('--progress', (ready/values.length*360)+'deg');
  count.classList.toggle('complete', ready===values.length);
  try { localStorage.setItem(key, JSON.stringify(values)); } catch {}
}
try {
  const stored = JSON.parse(localStorage.getItem(key));
  if (Array.isArray(stored)) checks.forEach((box, i) => box.checked = stored[i] === true);
} catch {}
checks.forEach(box => box.addEventListener('change', updateChecks));
updateChecks();

const menu = document.querySelector('.menu');
const nav = document.getElementById('sections');
const expanded = () => menu.getAttribute('aria-expanded') === 'true';
function closeMenu() { menu.setAttribute('aria-expanded', 'false'); }
menu.addEventListener('click', () => menu.setAttribute('aria-expanded', String(!expanded())));
nav.addEventListener('click', closeMenu);
document.addEventListener('keydown', event => {
  if (expanded() && event.key === 'Escape') {
    closeMenu();
    menu.focus();
  }
});
function dismiss(event) {
  if (expanded() && !menu.contains(event.target) && !nav.contains(event.target)) closeMenu();
}
document.addEventListener('pointerdown', dismiss);
document.addEventListener('focusin', dismiss);
matchMedia('(max-width: 840px)').addEventListener('change', closeMenu);


const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
function react(origin, distance) {
  if (reducedMotion.matches) return;
  for (const [index,angle] of [-150,-102,-54,-16,28,144].entries()) {
    const item = document.createElement('img');
    item.alt = '';
    item.className = 'reaction';
    item.src = index % 2 ? 'media/mark.svg' : 'media/boom-sm.webp';
    const x = Math.cos(angle*Math.PI/180)*distance;
    const y = Math.sin(angle*Math.PI/180)*distance;
    origin.append(item);
    const flight = item.animate([
      {transform:'translate(-50%,-50%) translate('+x*.32+'px,'+y*.32+'px) rotate(0deg) scale(.1)',opacity:0},
      {opacity:1,offset:.12},
      {opacity:1,offset:.64},
      {transform:'translate(-50%,-50%) translate('+x+'px,'+y+'px) rotate('+angle+'deg) scale(1.2)',opacity:0}
    ], {duration:560+index*32,easing:'cubic-bezier(.15,.55,.25,1)',fill:'both'});
    flight.onfinish = flight.oncancel = () => item.remove();
  }
}
checks.forEach(box=>box.addEventListener('change',()=>{
  if(box.checked && checks.every(el=>el.checked)) react(count,92);
}));

const ballControl = document.querySelector('#score');
const stage = ballControl.parentElement;
const crowd = ['Гооол! 🔥', 'Вот это удар! ⚽', 'Болеем за тебя! 📣', 'Давай ещё! 🙌'];
const support = ['Есть начало! ⚡', 'Половина готова 🙌', 'Остался один пункт 👀', 'Всё готово! 💛'];
const cheerDuration = 1820, emojiDelay = 165;
let turn = 0, lastCheer = -Infinity;

function cheer(anchor, text, emoji = false, duration = cheerDuration) {
  const item = document.createElement('span');
  item.className = emoji ? 'cheer emoji' : 'cheer';
  item.textContent = text;
  item.setAttribute('aria-hidden','true');
  if(anchor===progressTitle && anchor.getBoundingClientRect().top<80) item.classList.add('in-view');
  anchor.append(item);
  const still = reducedMotion.matches;
  const frames = still ? [{opacity:0},{opacity:1,offset:.08},{opacity:1,offset:.9},{opacity:0}] : [
    {opacity:0,transform:'translateY(12px) scale(.86)',easing:'cubic-bezier(.15,.83,.2,1)'},
    {opacity:1,transform:'translateY(0) scale(1)',offset:.15},
    {opacity:1,transform:'translateY(-5px)',offset:.74,easing:'cubic-bezier(.45,0,.7,.5)'},
    {opacity:0,transform:'translateY(-39px) scale(.96)'}
  ];
  const anim = item.animate(frames,{duration,delay:emoji?emojiDelay:0,fill:'both'});
  anim.onfinish=anim.oncancel=()=>item.remove();
}
function crowdReaction(){
  if(performance.now()-lastCheer < cheerDuration+emojiDelay+50)return;
  lastCheer=performance.now();
  cheer(stage,crowd[turn%crowd.length]);
  if(!reducedMotion.matches)cheer(stage,['👏','🤯','💛','⚡'][turn%4],true);
  turn++;
}

let timerId, onScreen=false;
function scheduleReaction(){
  clearTimeout(timerId);
  if(!onScreen || document.hidden)resetTaps();
  if(goalLayer && (!onScreen || document.hidden))return goalLayer.dismiss();
  if(goalLayer || !onScreen || document.hidden || reducedMotion.matches){
    if(!onScreen || document.hidden) stage.querySelectorAll('.cheer').forEach(item=>item.remove());
    return;
  }
  const delay=turn===0 ? 6000 : 14000 + Math.random()*10000;
  timerId=setTimeout(()=>{
    if(onScreen && !document.hidden && !reducedMotion.matches &&
      !stage.matches(':active') && !stage.querySelector('.primary:hover, .primary:focus-visible')){
      crowdReaction();
    }
    scheduleReaction();
  },delay);
}
// Reactions also work on the poster when WebGL is unavailable.
ballControl.disabled=false;
try {
  if(ballControl.querySelector('canvas').getContext('webgl2',{alpha:true,antialias:true})){
    const script=document.createElement('script');
    script.src='board.min.js?v=audit1';
    document.head.append(script);
  }
} catch { /* The poster remains visible. */ }
const taps=[];
let goalLayer=null, tapTimer;
function resetTaps(){
  clearTimeout(tapTimer);
  taps.length=0;
}
document.addEventListener('keydown',event=>{
  if(event.key==='Escape')resetTaps();
});
ballControl.addEventListener('click',()=>{
  if(goalLayer)return;
  const now=performance.now();
  if(taps.length<5){
    while(taps.length && now-taps[0]>1600)taps.shift();
  }
  taps.push(now);
  // Wait for a pause after five taps so the first clip never flashes before the bonus.
  if(taps.length>=5){
    clearTimeout(tapTimer);
    if(taps.length===10){
      resetTaps();
      celebrateGoal(true);
    }else{
      tapTimer=setTimeout(()=>{
        resetTaps();
        celebrateGoal();
      },500);
    }
    return;
  }
  crowdReaction();
  scheduleReaction();
});
const visibility=new IntersectionObserver(([entry])=>{
  onScreen=entry.intersectionRatio>=.6;
  scheduleReaction();
},{threshold:.6});
visibility.observe(stage);
document.addEventListener('visibilitychange',scheduleReaction);
reducedMotion.addEventListener('change',scheduleReaction);
const progressTitle=count.parentElement;
checks.forEach(box=>box.addEventListener('change',()=>{
  progressTitle.querySelectorAll('.cheer').forEach(el=>el.remove());
  if(box.checked)cheer(progressTitle,support[checks.filter(el=>el.checked).length-1]);
}));

// Secondary objects respond to the pointer within their own section.
for(const section of document.querySelectorAll('.story-grid,.rules-grid')){
  const object=section.querySelector('.horn,.heading-mark');
  const reset=()=>['--mx','--my','--angle'].forEach(key=>object.style.removeProperty(key));
  section.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse'||reducedMotion.matches)return;
    const rect=section.getBoundingClientRect();
    const x=(event.clientX-rect.left)/rect.width*2-1;
    const y=(event.clientY-rect.top)/rect.height*2-1;
    const distance=object.matches('.heading-mark')?5:10;
    object.style.setProperty('--mx',x*distance+'px');
    object.style.setProperty('--my',y*distance+'px');
    object.style.setProperty('--angle',x*6+'deg');
  },{passive:true});
  section.addEventListener('pointerleave',reset);
  reducedMotion.addEventListener('change',reset);
}
const horn=document.querySelector('.horn');
horn.addEventListener('click',()=>{
  if(horn.parentElement.querySelector('.cheer'))return;
  if(!reducedMotion.matches)horn.animate([{transform:'none'},{transform:'rotate(-9deg) scale(1.09)'},{transform:'rotate(4deg)'},{transform:'none'}],{duration:480,easing:'ease-out'});
  cheer(horn.parentElement,'Вперёд! 📣');
});
// Timings refer to the trimmed 24 fps reaction.
function celebrateGoal(bonus=false){
  clearTimeout(timerId);
  stage.querySelectorAll('.cheer').forEach(el=>el.remove());
  const popup=document.createElement('div');
  popup.className='cheer goal-popup';
  popup.setAttribute('role','img');
  popup.classList.toggle('bonus',bonus);
  popup.setAttribute('aria-label',bonus?'Болельщик на трибуне':'Goal God please Gooooooooal');
  popup.innerHTML=`
    <video muted playsinline src="media/${bonus?"bonus.mp4?v=2":"goal.mp4"}" aria-hidden="true"></video>
    ${bonus?'':'<p aria-hidden="true"></p>'}`;
  const video=popup.querySelector('video');
  const still=reducedMotion.matches;
  let timeout;
  function dismiss(){
    if(goalLayer!==popup)return;
    clearTimeout(timeout);
    video.pause();
    popup.remove();
    goalLayer=null;
    reducedMotion.removeEventListener('change',dismiss);
    document.removeEventListener('keydown',escape);
    scheduleReaction();
  }
  function escape(e){if(e.key==='Escape')dismiss()}
  function leave(){
    clearTimeout(timeout);
    if(still)return dismiss();
    popup.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-32px) scale(.96)'}],
      {duration:350,easing:'ease-in',fill:'forwards'}).onfinish=dismiss;
  }
  popup.dismiss=dismiss;
  goalLayer=popup;
  stage.append(popup);
  document.addEventListener('keydown',escape);
  reducedMotion.addEventListener('change',dismiss);
  timeout=setTimeout(leave,still?4000:14000);
  if(still){
    video.currentTime=bonus ? .6 : 9.4;
    if(!bonus)popup.querySelector('p').textContent='Goal God please Gooooooooal';
    return;
  }
  if(!bonus)attachGoalCaptions(video,popup);
  popup.animate([{opacity:0,transform:'translateY(12px) scale(.86)'},{opacity:1,transform:'translateY(0) scale(1)'}],
    {duration:275,easing:'cubic-bezier(.15,.83,.2,1)'});
  let plays=bonus?3:1;
  video.onended=()=>{
    if(--plays===0)return leave();
    video.currentTime=0;
    video.play().catch(dismiss);
  };

  video.play().catch(()=>{dismiss()});
}

function attachGoalCaptions(video,popup){
  const caption=popup.querySelector('p');
  const track=video.addTextTrack('captions','Goal','en');
  track.mode='hidden';
  for(const [start,end,text] of [
    [.45,1.35,'Goal'],[1.65,2.38,'God'],[3.91,4.43,'Goal'],[4.47,4.93,'God'],
    [5.02,5.51,'please'],[5.55,5.97,'Goal'],[6.03,6.56,'Goal'],[7.21,7.86,'Goal']
  ])track.addCue(new VTTCue(start,end,text));
  // Drive the chant from the media clock so stalls and seeks keep it in sync.
  const shout=8.98;
  for(let n=1;n<=19;n++){
    const cue=new VTTCue(shout+(n-1)/22,n===19?10.1:shout+n/22,'G'+'o'.repeat(n)+'al');
    cue.id='shout';
    track.addCue(cue);
  }
  track.oncuechange=()=>{
    const cue=track.activeCues[0];
    caption.textContent=cue?.text || '';
    popup.classList.toggle('shout',cue?.id==='shout');
  };
}

// Move only the decorative layers. The link keeps a fixed hit area.
const library=document.querySelector('.library');
const guideArt=library.querySelector('.guide-art');
function centerGuide(){
  guideArt.style.removeProperty('--x');
  guideArt.style.removeProperty('--y');
}
library.addEventListener('pointermove',event=>{
  if(reducedMotion.matches || event.pointerType!=='mouse')return;
  const rect=library.getBoundingClientRect();
  guideArt.style.setProperty('--x',((event.clientX-rect.left)/rect.width-.5)*3+'%');
  guideArt.style.setProperty('--y',((event.clientY-rect.top)/rect.height-.5)*3+'%');
},{passive:true});
library.addEventListener('pointerleave',centerGuide);
reducedMotion.addEventListener('change',centerGuide);

// One message at a time, only while the guide is on screen.
const encouragements=[
  'Верим в тебя 💛',
  'Удачного сида 🤞',
  'Болеем за тебя 📣',
  'Дай жару 🔥',
  'Всё получится 🫶'
];
let guideTimer, guideVisible=false, lastMessage;
const remaining=[];
function nextGuideMessage(){
  if(!remaining.length) remaining.push(...encouragements);
  const choices=remaining.filter(message=>message!==lastMessage);
  lastMessage=choices[Math.floor(Math.random()*choices.length)];
  remaining.splice(remaining.indexOf(lastMessage),1);
  return lastMessage;
}
function scheduleGuideCheer(delay=1300){
  clearTimeout(guideTimer);
  if(!guideVisible || document.hidden || reducedMotion.matches){
    guideArt.querySelector('.cheer')?.remove();
    return;
  }
  guideTimer=setTimeout(()=>{
    cheer(guideArt,nextGuideMessage(),false,3100);
    scheduleGuideCheer(8000+Math.random()*2000);
  },delay);
}
new IntersectionObserver(([entry])=>{
  guideVisible=entry.intersectionRatio>=.55;
  scheduleGuideCheer();
},{threshold:.55}).observe(guideArt);
document.addEventListener('visibilitychange',()=>scheduleGuideCheer());
reducedMotion.addEventListener('change',()=>scheduleGuideCheer());

// A mouse previews the tip. Touch and keyboard users can toggle it.
const creditAnchor=document.querySelector('.credit-anchor');
const creditButton=creditAnchor.querySelector('button');
const setCreditOpen=open=>creditButton.setAttribute('aria-expanded',String(open));
creditAnchor.addEventListener('pointerenter',event=>{
  if(event.pointerType==='mouse')setCreditOpen(true);
});
creditAnchor.addEventListener('pointerleave',event=>{
  if(event.pointerType==='mouse')setCreditOpen(false);
});
creditButton.addEventListener('focus',()=>{
  if(creditButton.matches(':focus-visible'))setCreditOpen(true);
});
creditButton.addEventListener('blur',()=>setCreditOpen(false));
creditButton.addEventListener('click',()=>{
  setCreditOpen(creditButton.getAttribute('aria-expanded')!=='true');
});
document.addEventListener('pointerdown',event=>{
  if(!creditAnchor.contains(event.target))setCreditOpen(false);
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape')setCreditOpen(false);
});
new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting)setCreditOpen(false);
}).observe(creditAnchor);
