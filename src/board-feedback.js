// Short synthesized cues keep live games readable without competing with other audio.
const cues = {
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
const ease = 'cubic-bezier(.2,.78,.25,1)';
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
function moveTrail(board,piece,origin,target,duration,color) {
  if(!origin||!target)return;
  const a=boardCoords(board,origin),b=boardCoords(board,target);
  const x=a.left+a.width/2,y=a.top+a.height/2,dx=b.left+b.width/2-x,dy=b.top+b.height/2-y,d=Math.hypot(dx,dy);
  if(d<6)return;
  const length=Math.min(d*.55,a.width*.64,55);
  const line=document.createElement('i');
  line.className='board-move-trail';
  line.setAttribute('aria-hidden','true');
  Object.assign(line.style,{left:(x-length)+'px',top:y+'px',width:length+'px',
    height:Math.max(3,Math.min(6,a.width*.075))+'px',
    transform:`rotate(${Math.atan2(dy,dx)}rad)`});
  line.style.setProperty('--trail-color',color||trailColor(piece));
  board.append(line);
  const animation=line.animate([
    {translate:'0px 0px',opacity:0},
    {translate:`${dx*.12}px ${dy*.12}px`,opacity:.54,offset:.12},
    {translate:`${dx*.68}px ${dy*.68}px`,opacity:.34,offset:.68},
    {translate:`${dx}px ${dy}px`,opacity:0}],{duration,easing:ease});
  animation.finished.catch(()=>{}).finally(()=>line.remove());
}

function capturedVisual(board,piece) {
  if(!piece)return null;
  const rect=piece.getBoundingClientRect();
  if(!rect.width||!rect.height)return null;
  const ghost=clonePieceVisual(piece,rect);
  return {ghost,rect};
}
function showCapture(board,capture) {
  if(!capture)return;
  const {ghost,rect}=capture, p=boardCoords(board,rect);
  ghost.classList.add('board-capture-ghost');
  Object.assign(ghost.style,{left:p.left+'px',top:p.top+'px',width:p.width+'px',height:p.height+'px'});
  board.append(ghost);
  const animation=ghost.animate([
    {transform:'translate(0,0) rotate(0deg)',opacity:1},
    {transform:'translate(-4px,-1px) rotate(-5deg)',opacity:1,offset:.15},
    {transform:'translate(4px,-3px) rotate(5deg)',opacity:.95,offset:.30},
    {transform:'translate(-2px,-6px) rotate(-3deg)',opacity:.85,offset:.44},
    {transform:`translate(0,-${Math.min(24,p.height*.28)}px) rotate(0deg) scale(.88)`,opacity:0}
  ],{duration:210,easing:'ease-out',fill:'forwards'});
  animation.finished.catch(()=>{}).finally(()=>ghost.remove());
}
function glide(piece, origin, duration, board, trail=false, color) {
  if (!piece) return;
  moving.get(piece)?.cancel();
  const target = piece.getBoundingClientRect();
  if(trail)moveTrail(board,piece,origin,target,duration,color);
  const frames = origin ? [
    {translate: `${origin.left-target.left}px ${origin.top-target.top}px`},
    {translate: '0px 0px'}
  ] : [{opacity: .48, scale: .86}, {opacity: 1, scale: 1}];
  moving.set(piece, piece.animate(frames, {duration, easing:ease}));
}

export function prepareBoardEffect(root, before, after, {animate, sound, duration}) {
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
  if(move&&landing){
    if(origins.length&&landing.from===move.from&&landing.to===move.to&&landing.expires>performance.now())origins[0]=landing.rect;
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
      if(capture)showCapture(nextBoard,capture);
      if (move && origins.length && (origins[0] || move.from == null)) {
        transfers.forEach(({to}, index) => glide(pieceAt(nextBoard, to, after.custom), origins[index], duration,nextBoard,true,colors[index]));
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
    else if (finished) playBoardCue('finish');
    else if (move) playBoardCue(move.promotion ? 'promote' : move.check ? 'check' : move.castle ? 'castle' : move.drop ? 'drop' : move.capture ? 'capture' : 'move');
    else if (selectionChanged) playBoardCue(after.selection == null ? 'deselect' : 'select');
  };
}
