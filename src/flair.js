import {boardAsset,pieceAsset} from './appearance.js';
import {playBoardCue} from './board-feedback.js';
import {matchStyle} from './match-style.js';
const colors=p=>['#b1ea7b','#6dcfff','#c697ff'].map((d,i)=>/^#[\da-f]{6}$/i.test(p['glow'+i])?p['glow'+i]:d);
// Each pickup style keeps its own values when the player switches between them.
const clamp=(value,fallback,max)=>Number.isFinite(value)?Math.max(0,Math.min(max,Math.round(value))):fallback;
export function pickupGlow(p){
 const prefix=p.lift==='pulse'?'pulse':'focus';
 return {transparency:clamp(p[prefix+'GlowTransparency'],0,100),radius:clamp(p[prefix+'GlowRadius'],7,30)};
}
function glowControls(p){
 const prefix=p.lift==='pulse'?'pulse':'focus', values=pickupGlow(p);
 const range=(key,label,value,max,unit)=>`<label class="fx-range"><span>${label} <output data-fx-output="${key}">${value}${unit}</output></span><input type="range" min="0" max="${max}" step="1" value="${value}" data-fx-range="${key}" data-unit="${unit}" aria-label="${label}"></label>`;
 return `<div class="fx-ranges">${range(prefix+'GlowRadius','Glow radius',values.radius,30,'px')}${range(prefix+'GlowTransparency','Glow transparency',values.transparency,100,'%')}</div>`;
}
export function flairSettings(p,boards=false){
 const group=(key,title,options)=>`<div class="fx-group"><div><h3>${title}</h3></div><div class="fx-options">${Object.entries(options).map(([id,label])=>`<button data-fx="${key}" data-value="${id}" aria-pressed="${p[key]===id}">${label}</button>`).join('')}</div></div>`;
 if(!boards)return `<section class="fx-settings"><h2>Layout</h2>
 ${group('dock','Navigation',{left:'Left',right:'Right',top:'Top',bottom:'Bottom dock'})}
 <small>On phones, sidebars move to the bottom.</small></section>`;
 const tile=(kind,title,options,extra='')=>{
  const squares=kind==='intro'?'rnbqkbnrpppppppp'+' '.repeat(32)+'PPPPPPPPRNBQKBNR':kind==='lift'?' p  N    ':'    p B  ';
  const pieces=[...squares].map(t=>t===' '?'<span></span>':`<img draggable="false" alt="" src="${pieceAsset({color:t===t.toLowerCase()?'b':'w',type:t.toLowerCase()},p.pieces)}">`).join('');
  return `<div class="fx-row"><div>${group(kind,title,options)}${extra}
   <button class="fx-replay subdued-btn" data-demo="${kind}" ${p[kind]==='off'?'disabled':''} aria-label="Preview ${title}">Preview</button></div>
   <div class="fx-board fx-${kind}" data-stage="${kind}" aria-hidden="true" style="background-image:url('${boardAsset(p.board)}')">${pieces}</div></div>`;
 };
 const glow=`${p.lift==='classic'?'':group('glow','Glow',{single:'Single',multi:'Blend',rainbow:'Rainbow'})+(p.glow==='rainbow'?'':`<div class="fx-colors">${colors(p).slice(0,p.glow==='multi'?3:1).map((color,i)=>`<label><input type="color" aria-label="Glow color ${i+1}" data-hue="glow${i}" value="${color}">${color.toUpperCase()}</label>`).join('')}</div>`)}`;
 return `<section class="fx-settings fx-effects"><h2>Board effects</h2>
 ${tile('lift','Piece pickup',{classic:'Classic',focus:'Spotlight',pulse:'Pulse'},glow+(p.lift==='classic'?'':glowControls(p)))}
 ${tile('capture','Captures',{classic:'Classic',shatter:'Shatter',burst:'Blast',ascend:'Ascend'})}
 ${tile('intro','Match entrance',{slide:'Face-off',swords:'Duel',orbit:'UFO',off:'Off'},'<small>Friends see your captures and your half of the entrance.</small>')}
 <div class="appearance-actions"><button class="subdued-btn" data-do="cancelAppearance">Cancel</button><button class="primary" data-do="saveAppearance">Save</button></div></section>`;
}
export function applyFlair(p,motion){
 const body=document.body;
 body.dataset.dock=p.dock;
 body.dataset.lift=motion?p.lift:'classic';
 body.dataset.glow=p.glow;
 const {transparency,radius}=pickupGlow(p);
 const opacity=1-transparency/100;
 body.style.setProperty('--glow-radius',radius+'px');
 body.style.setProperty('--glow-opacity',opacity);
 const alpha=Math.round(opacity*255).toString(16).padStart(2,'0');
 const [a,b,c]=colors(p).map(color=>color+alpha);
 const offset=radius*3/7;
 body.style.setProperty('--aura',!radius||!opacity?'none':p.glow==='single'?`drop-shadow(0 0 ${radius}px ${a}) drop-shadow(0 0 ${offset}px ${a})`:`drop-shadow(-${offset}px 0 ${radius*4/7}px ${a}) drop-shadow(${offset}px 0 ${radius*4/7}px ${b}) drop-shadow(0 ${offset}px ${radius*5/7}px ${c})`);
}
export function dockMotion(app,motion){
 let active=[];
 function reset(){for(const b of active)b.style.removeProperty('--zoom');active=[];}
 app.addEventListener('pointermove',e=>{
  const nav=e.target.closest('.sidebar-links,.mobile-nav');
  if(!nav||e.pointerType==='touch'||!motion()||document.body.dataset.dock!=='bottom'){if(active.length)reset();return;}
  active=[...nav.querySelectorAll('button')];
  for(const b of active){
   const r=b.getBoundingClientRect(),d=Math.abs(e.clientX-r.left-r.width/2)/r.width;
   b.style.setProperty('--zoom',Math.max(0,1-d/2.4)**1.45);
  }
 });
 app.addEventListener('pointerleave',reset);
}
const seen=new Set();
let stop,activeKey;
export const entranceActive=key=>activeKey===key;
export function entrance({key,players,sound,preview=false,board}){
 if(!board||!key){stop?.();return;}
 if(!preview&&seen.has(key))return;
 stop?.();
 const rect=board.getBoundingClientRect(),size=Math.min(rect.width,rect.height);
 if(!size)return;
 if(!preview)seen.add(key);
 const root=document.createElement('div');
 root.className='vs-root';root.ariaHidden='true';
 Object.assign(root.style,{left:rect.left+'px',top:rect.top+'px',width:size+'px',height:size+'px'});
 if(preview){
  Object.assign(root.style,{position:'absolute',inset:'0',width:'100%',height:'100%'});
  board.append(root);
 }else document.body.append(root);
 const timers=[],hidden=[];
 function close(){
  timers.forEach(clearTimeout);root.remove();hidden.forEach(el=>el.style.removeProperty('visibility'));
  for(const event of ['pointerdown','keydown'])window.removeEventListener(event,close,true);
  for(const event of ['scroll','resize'])window.removeEventListener(event,reposition,true);
  stop=null;activeKey=null;
 }
 stop=close;activeKey=preview?null:key;
 function reposition(){
  if(!board.isConnected)return close();
  const r=board.getBoundingClientRect(),s=Math.min(r.width,r.height);
  Object.assign(root.style,{left:r.left+'px',top:r.top+'px',width:s+'px',height:s+'px'});
 }
 for(const event of ['pointerdown','keydown'])window.addEventListener(event,close,true);
 if(!preview)for(const event of ['scroll','resize'])window.addEventListener(event,reposition,true);
 const later=(fn,t)=>timers.push(setTimeout(fn,t));
 const cue=(id,delay)=>{if(sound)later(()=>playBoardCue(id),delay);};
 const child=(parent,cls,tag='div')=>{const el=document.createElement(tag);el.className=cls;parent.append(el);return el;};
 const curtain=child(root,'vs-curtain');
 const intros=new Set();
 players.forEach(({name,elo,style,color,target,avatar},i)=>{
  const s=matchStyle(style),side=child(curtain,'vs-side');
  const intro=s.intro==='off'?'slide':s.intro;
  intros.add(intro);
  side.style.backgroundImage=`url("${boardAsset(s.board)}")`;
  const row=child(side,'vs-army');
  const pieces=color==='b'&&!i||color==='w'&&i?'rnbqkbnr':'rnbkqbnr';
  for(const type of (i?'pppppppp'+pieces:pieces+'pppppppp')){
   const img=child(row,'','img');img.src=pieceAsset({type,color},s.pieces);
  }
  const badge=child(root,'vs-id');
  badge.style.top=i?'68%':'19%';
  if(avatar)badge.append(avatar.cloneNode(true));
  const copy=child(badge,'vs-copy'),title=child(copy,'','strong');
  title.style.setProperty("--letters",Math.max(1,name.length));
  for(const [n,ch] of [...name].entries()){
   const letter=child(title,'','span');letter.textContent=ch;
   if(intro==='orbit')letter.animate([{opacity:0,transform:'translateY(-26px) scale(.6)'},{opacity:1,transform:'none'}],{duration:245,delay:280+n*520/name.length,fill:'both',easing:'ease-out'});
  }
  child(copy,'','small').textContent=elo+' Elo';
  if(intro==='orbit'){
   const ship=child(badge,'vs-ufo');ship.innerHTML='<i></i>';
  }
  const box=badge.getBoundingClientRect(),dest=target?.getBoundingClientRect();
  const dx=dest?dest.left-box.left:0,dy=dest?dest.top-box.top:(i?1:-1)*size*.24;
  if(target){target.style.visibility='hidden';hidden.push(target);}
  badge.animate([{transform:`translateY(${i?75:-75}%) scale(.9)`,opacity:0},{transform:'none',opacity:1,offset:.22},{transform:'none',opacity:1,offset:.73},{transform:`translate(${dx}px,${dy}px) scale(.85)`,opacity:1,offset:.97},{transform:`translate(${dx}px,${dy}px) scale(.85)`,opacity:0}],{duration:1680,easing:'linear',fill:'both'});
 });
 child(curtain,'vs-mark').textContent='VS';
 cue('slide',0);
 if(intros.has('orbit'))cue('orbit',260);
 if(intros.has('swords')){
  for(const dir of [-1,1]){
   const blade=child(curtain,'vs-blade');blade.style.setProperty('--dir',dir);
   blade.innerHTML='<i></i>';
  }
  for(let j=0;j<16;j++){
   const spark=child(curtain,'vs-spark'),angle=j*Math.PI/8;
   spark.animate([{opacity:0},{opacity:1,offset:.08},{transform:`translate(${Math.cos(angle)*size*.22}px,${Math.sin(angle)*size*.13}px)`,opacity:0}],{duration:300+j*8,delay:580,fill:'both',easing:'ease-out'});
  }
  cue('swords',580);
 }
 later(close,1680);
}
