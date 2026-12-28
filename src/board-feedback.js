// Short synthesized cues keep live games readable without competing with other audio.
const cues = {
  focus:[[0,390,885,.12,.018]],
  pulse:[[0,330,690,.09,.02],[.065,480,810,.09,.012]],
  slide:[[0,140,435,.2,.026],[.14,380,160,.16,.012]],
  orbit:[[0,280,1240,.24,.019],[.28,940,380,.25,.019],[.49,640,870,.13,.01]],
  swords:[[0,240,85,.16,.036],[0,1820,1340,.27,.019],[.008,2780,2250,.19,.012]],
  shatter:[[0,1220,760,.09,.023],[.032,1890,810,.14,.014],[.06,820,400,.14,.013]],
  burst:[[0,245,48,.23,.061],[.008,500,72,.095,.027]],
  ascend:[[0,590,1120,.24,.018],[.07,850,1550,.36,.012]],
  select: [[0, 630, 540, .038, .016]],
  deselect: [[0, 440, 380, .032, .009]],
  move: [[0, 490, 245, .075, .033]],
  capture: [[0, 310, 135, .095, .037], [.018, 490, 280, .065, .014]],
  castle: [[0, 445, 250, .075, .025], [.07, 390, 205, .07, .02]],
  drop: [[0, 540, 280, .084, .028]],
  check: [[0, 440, 315, .065, .025], [.06, 610, 560, .076, .018]],
  promote: [[0, 390, 510, .085, .02], [.06, 640, 740, .11, .016]],
  transform: [[0, 360, 720, .13, .024]],
  laser: [[0, 860, 180, .16, .028], [.055, 320, 135, .11, .02]],
  finish: [[0, 392, 392, .12, .024], [.08, 523, 523, .17, .019]]
};
let context;
export function unlockBoardAudio() {
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    context ||= new Audio();
    if (context.state === 'suspended') void context.resume().catch(() => {});
  } catch {}
}

export function playBoardCue(type) {
  if (context?.state !== 'running') return;
  const start = context.currentTime;
  for (const [delay, from, to, duration, volume] of cues[type] || cues.move) {
    const time = start + delay, oscillator = context.createOscillator(), gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(from, time);
    oscillator.frequency.exponentialRampToValueAtTime(to, time + duration);
    gain.gain.setValueAtTime(.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(time);
    oscillator.stop(time + duration);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }
}

const pieceAt = (board, square, custom) => square == null ? null : board?.querySelector(
  custom ? `[data-custom-square="${square}"] .custom-piece` : `[data-piece="${square}"]`);
const moving = new WeakMap();
const landings = new WeakMap();
const ease = 'cubic-bezier(.24,.55,.32,1)';
const seatColors = ['#dc7069','#78aef2','#e6c35f','#81c98f'];

export function clonePieceVisual(piece, rect=piece.getBoundingClientRect()) {
  const computed=getComputedStyle(piece);
  const clone=piece.cloneNode(false);
  for(const attr of [...clone.attributes])if(!['src','alt'].includes(attr.name))clone.removeAttribute(attr.name);
  clone.className='board-piece-visual';
  clone.setAttribute('aria-hidden','true');
  if(clone instanceof HTMLImageElement){clone.alt='';clone.draggable=false;}
  Object.assign(clone.style,{
    width:rect.width+'px',height:rect.height+'px',
    objectFit:computed.objectFit,filter:computed.filter,
    backgroundImage:computed.backgroundImage,backgroundSize:computed.backgroundSize,
    backgroundPosition:computed.backgroundPosition,backgroundRepeat:computed.backgroundRepeat
  });
  return clone;
}

export function rememberDragLanding(board,from,to,rect) {
  landings.set(board,{from,to,rect,expires:performance.now()+2500});
}

function boardCoords(board,rect) {
  const bounds=board.getBoundingClientRect(),sx=board.clientWidth/bounds.width||1,sy=board.clientHeight/bounds.height||1;
  return {left:(rect.left-bounds.left)*sx,top:(rect.top-bounds.top)*sy,width:rect.width*sx,height:rect.height*sy};
}
const artworkColors=new Map();
export function trailColor(piece) {
  const seat=seatColors.find((_,i)=>piece.classList.contains('seat-'+i));
  if(seat)return seat;
  const fallback=piece.classList.contains('b')?'#293039':'#fff6df';
  if(!(piece instanceof HTMLImageElement)||!piece.complete||!piece.naturalWidth)return fallback;
  const key=piece.currentSrc||piece.src;
  if(artworkColors.has(key))return artworkColors.get(key);
  // The themed pieces are same-origin artwork. Sample the opaque interior pixels
  // so a blue, gold or other themed army leaves a matching-colored trace.
  try{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=24;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    if(!ctx)return fallback;
    ctx.drawImage(piece,0,0,24,24);
    const pixels=ctx.getImageData(0,0,24,24).data,buckets=new Map();
    for(let y=5;y<20;y++)for(let x=5;x<19;x++){
      const i=(y*24+x)*4;
      if(pixels[i+3]<195)continue;
      const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
      const bucket=(r>>5)*64+(g>>5)*8+(b>>5);
      const sum=buckets.get(bucket)||[0,0,0,0];
      sum[0]++;sum[1]+=r;sum[2]+=g;sum[3]+=b;buckets.set(bucket,sum);
    }
    const top=[...buckets.values()].sort((a,b)=>b[0]-a[0])[0];
    if(top){
      const [n,r,g,b]=top,color=`rgb(${Math.round(r/n)}, ${Math.round(g/n)}, ${Math.round(b/n)})`;
      artworkColors.set(key,color);return color;
    }
  }catch{}
  return fallback;
}
// Keep one tapered bar behind the piece. Size it from the artwork so
// touch, desktop and smaller variant boards have comparable visibility.
export function sizeTrail(line,width,color,distance=Infinity){
  const height=Math.max(5,Math.min(13,width*.16));
  const length=Math.min(distance,width*1.48,145);
  Object.assign(line.style,{width:length+'px',height:height+'px',marginTop:-height/2+'px'});
  line.style.setProperty('--trail-color',color);
  return length;
}

function moveTrail(board,piece,origin,target,duration,color) {
  if(!origin||!target)return;
  const a=boardCoords(board,origin),b=boardCoords(board,target);
  const x=a.left+a.width/2,y=a.top+a.height/2,dx=b.left+b.width/2-x,dy=b.top+b.height/2-y,d=Math.hypot(dx,dy);
  if(d<6)return;
  const line=document.createElement('i');
  line.className='board-move-trail';
  line.setAttribute('aria-hidden','true');
  const length=sizeTrail(line,a.width,color||trailColor(piece),d);
  Object.assign(line.style,{left:(x-length)+'px',top:y+'px'});
  board.append(line);
  const angle='rotate('+Math.atan2(dy,dx)+'rad)';
  const fade=115,total=duration+fade;
  // Match the glide exactly, then retract toward the landing square.
  const animation=line.animate([
    {translate:'0px 0px',transform:angle+' scaleX(0)',opacity:.88,easing:ease},
    {translate:dx+'px '+dy+'px',transform:angle+' scaleX(1)',opacity:.84,offset:duration/total,easing:'ease-out'},
    {translate:dx+'px '+dy+'px',transform:angle+' scaleX(.24)',opacity:0}
  ],{duration:total,fill:'both'});
  animation.finished.catch(()=>{}).finally(()=>line.remove());
}

function capturedVisual(board,piece) {
  if(!piece)return null;
  const rect=piece.getBoundingClientRect();
  if(!rect.width||!rect.height)return null;
  const ghost=clonePieceVisual(piece,rect);
  return {ghost,rect};
}
export function captureArt(ghost,style,delay=0){
 if(!['shatter','ascend','burst'].includes(style))return false;
 const run=(el,frames,duration)=>el.animate(frames,{delay,duration,easing:'cubic-bezier(.18,.72,.3,1)',fill:'both'}).finished.catch(()=>{}).finally(()=>el.remove());
 if(style==='shatter'){
  for(let i=0;i<9;i++){
   const bit=ghost.cloneNode(false),x=i%3,y=Math.floor(i/3);
   const point=(u,v)=>[
    u*100/3+(u===1||u===2?Math.sin(9*u+4*v)*10:0),
    v*100/3+(v===1||v===2?Math.cos(5*u+v)*11:0)
   ].map(n=>n+'%').join(' ');
   bit.style.clipPath='polygon('+[point(x,y),point(x+1,y),point(x+1,y+1),point(x,y+1)].join(',')+')';
   ghost.after(bit);
   run(bit,[{transform:'none',opacity:1},{transform:`translate(${(x-1)*45+y*5}%,${y*42-34}%) rotate(${i*11-39}deg)`,opacity:0}],280+i*9);
  }
  ghost.remove();
 }else{
  const rise=style==='ascend';
  run(ghost,rise?[{opacity:1},{filter:'brightness(2) drop-shadow(0 0 6px #fff4bc)',opacity:.94,offset:.35},{transform:'translateY(-105%) scale(.68)',opacity:0}]:[{opacity:1},{transform:'scale(1.34)',filter:'brightness(3)',opacity:0}],rise?470:185);
  for(let i=0;i<12;i++){
   const dot=document.createElement('i'),a=i*Math.PI/6;
   const d=parseFloat(ghost.style.width),r=d*(.44+.32*(i%3)/2);
   Object.assign(dot.style,{position:'absolute',pointerEvents:'none',zIndex:8,background:rise?'#fffada':i%2?'#ffb456':'#fff0a6',borderRadius:'50%',width:d*.085+'px',height:d*.085+'px',left:parseFloat(ghost.style.left)+d*.48+'px',top:parseFloat(ghost.style.top)+d*.48+'px'});
   ghost.after(dot);
   run(dot,[{opacity:0},{opacity:1,offset:.16},{opacity:0,transform:`translate(${r*Math.cos(a)}px,${rise?-d*(.6+i*.07):r*Math.sin(a)}px) scale(.35)`}],rise?480:325);
  }
 }
 return true;
}
function showCapture(board,capture,delay,style) {
  if(!capture)return;
  const {ghost,rect}=capture, p=boardCoords(board,rect);
  ghost.classList.add('board-capture-ghost');
  Object.assign(ghost.style,{left:p.left+'px',top:p.top+'px',width:p.width+'px',height:p.height+'px'});
  board.append(ghost);
  if(captureArt(ghost,style,delay))return;
  const animation=ghost.animate([
    {transform:'translate(0,0) rotate(0deg)',opacity:1},
    {transform:'translate(-3%,-2%) rotate(-3deg)',opacity:.97,offset:.18},
    {transform:'translate(3%,-6%) rotate(3deg)',opacity:.78,offset:.36},
    {transform:'translate(0,-28%) rotate(0deg) scale(.88)',opacity:0}
  ],{delay,duration:145,easing:'ease-out',fill:'both'});
  animation.finished.catch(()=>{}).finally(()=>ghost.remove());
}
// Distances are relative to the piece so timing is stable across screen sizes.
export function moveTiming(origin,target,base,dragged){
  if(dragged)return Math.round(base*.46);
  if(!origin||!target?.width)return base;
  const distance=Math.hypot(origin.left-target.left,origin.top-target.top)/target.width;
  return Math.round(base*Math.min(1,.56+.085*distance));
}
export function glideFrames(origin,target,dragged){
  if(!origin)return [{opacity:.48,scale:.86},{opacity:1,scale:1}];
  const dx=origin.left-target.left+(origin.width-target.width)/2;
  const dy=origin.top-target.top+(origin.height-target.height)/2;
  const scale=dragged&&target.width?origin.width/target.width:1;
  return [{translate:`${dx}px ${dy}px`,scale,zIndex:5},{translate:'0px 0px',scale:1,zIndex:5}];
}
function glide(piece, origin, duration, board, trail=false, color, dragged=false) {
  if (!piece) return;
  moving.get(piece)?.cancel();
  const target = piece.getBoundingClientRect();
  if(trail)moveTrail(board,piece,origin,target,duration,color);
  const frames=glideFrames(origin,target,dragged);
  moving.set(piece, piece.animate(frames, {duration, easing:ease}));
}

export function prepareBoardEffect(root, before, after, {animate, sound, duration, style, liftStyle}) {
  if (!before || before.key !== after.key) return null;
  const board = root.querySelector(after.selector);
  const changed = after.stamp !== before.stamp;
  const move = changed ? after.move : null;
  const contiguous = after.ply == null || before.ply == null || after.ply - before.ply === 1;
  const transfers = move ? [{from: move.from, to: move.to}, ...(move.rook ? [move.rook] : [])] : [];
  const canAnimate = animate && board && contiguous && before.orientation === after.orientation;
  const originPieces = canAnimate ? transfers.map(({from}) => pieceAt(board, from, after.custom)) : [];
  const origins = originPieces.map(piece=>piece?.getBoundingClientRect());
  const colors = originPieces.map(piece=>piece?trailColor(piece):null);
  const landing=board&&landings.get(board);
  let dragged=false;
  if(move&&landing){
    if(origins.length&&landing.from===move.from&&landing.to===move.to&&landing.expires>performance.now()){
      origins[0]=landing.rect;
      dragged=true;
    }
    landings.delete(board);
  }
  let capture=null;
  if(canAnimate&&move?.capture){
    let victim=pieceAt(board,move.captureSquare??move.to,after.custom);
    // Older spectator snapshots may not include the en passant victim square.
    if(!victim&&!after.custom&&typeof move.from==='string'&&typeof move.to==='string')
      victim=pieceAt(board,move.to[0]+move.from[1],false);
    capture=capturedVisual(board,victim);
  }
  const previousSelection = before.selection;
  const selectionChanged = previousSelection !== after.selection;
  const finished = !before.result && after.result;
  const effect = after.laser?.id !== before.laser?.id ? after.laser : null;
  const lift = animate && selectionChanged && previousSelection != null && board?.matches('[data-iso-board]')
    ? pieceAt(board, previousSelection, false)?.getBoundingClientRect() : null;

  return (laserEffect) => {
    const nextBoard = root.querySelector(after.selector);
    if (animate && nextBoard) {
      if (move && origins.length && (origins[0] || move.from == null)) {
        const pieces=transfers.map(({to})=>pieceAt(nextBoard,to,after.custom));
        const ms=moveTiming(origins[0],pieces[0]?.getBoundingClientRect(),duration,dragged);
        if(capture)showCapture(nextBoard,capture,dragged?0:Math.round(ms*.44),style);
        pieces.forEach((piece,index)=>{
          const released=dragged&&index===0;
          glide(piece,origins[index],ms,nextBoard,!released,colors[index],released);
        });
      }
      if (selectionChanged && !move && previousSelection != null) {
        const piece = lift && pieceAt(nextBoard, previousSelection, false);
        if (piece) glide(piece, lift, 165,nextBoard);
      }
      if (finished) nextBoard.animate([{outline: '2px solid #c4dc8970'}, {outline: '2px solid #c4dc8900'}], {duration: 320});
    }
    if (effect) laserEffect(effect, nextBoard, after.orientation === 'flipped');
    if (!sound) return;
    if (effect && (!move || effect.kind === 'fire')) playBoardCue(effect.kind === 'fire' ? 'laser' : 'transform');
    else if(move?.capture&&style&&style!=='classic')playBoardCue(style);
    else if (finished) playBoardCue('finish');
    else if (move) playBoardCue(move.promotion ? 'promote' : move.check ? 'check' : move.castle ? 'castle' : move.drop ? 'drop' : move.capture ? 'capture' : 'move');
    else if (selectionChanged) playBoardCue(after.selection == null ? 'deselect' : liftStyle&&liftStyle!=='classic'?liftStyle:'select');
  };
}
