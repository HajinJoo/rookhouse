// Rookhouse angled board: CC0 artwork by Polyy.AI and Screaming Brain Studios.
export const angledSets = {deco:'Art Deco',bauhaus:'Bauhaus',scifi:'Sci-fi',egypt:'Egyptian'};
export const angledBoards = Object.fromEntries([
  'wood-wood','wood-stone','wood-marble','marble-marble','marble-stone','marble-wood',
  'glass-marble','glass-metal','glass-wood','plastic-marble','plastic-stone','plastic-wood'
].map(id=>[id,id.split('-').map(s=>s[0].toUpperCase()+s.slice(1)).join(' / ')]));
export const ISO_W=1024, ISO_H=650, ISO_TOP=70;
const typeIndex={k:0,q:1,r:2,b:3,n:4,p:5};
const typeSize={k:102,q:98,r:82,b:88,n:88,p:72};
const safeSet=id=>Object.hasOwn(angledSets,id)?id:'deco';
const safeBoard=id=>Object.hasOwn(angledBoards,id)?id:'wood-wood';
export function isoCenter(square,flip=false,board='wood-wood'){
  const file=square.charCodeAt(0)-97,rank=Number(square[1]);
  const col=flip?7-file:file,row=flip?rank-1:8-rank;
  const top=safeBoard(board).startsWith('wood-')?8:0;
  return {x:512+(col-row)*64,y:ISO_TOP+top+(col+row+1)*32,col,row};
}
export function isoSquareAt(x,y,flip=false,board='wood-wood'){
  const top=safeBoard(board).startsWith('wood-')?8:0;
  const h=(x-512)/64,v=(y-ISO_TOP-top)/32;
  const col=Math.floor((v+h)/2),row=Math.floor((v-h)/2);
  if(col<0||col>7||row<0||row>7)return null;
  return 'abcdefgh'[flip?7-col:col]+(flip?row+1:8-row);
}
export function isoDiamond({x,y}){return `${x},${y-32} ${x+64},${y} ${x},${y+32} ${x-64},${y}`;}
const pct=(n,d)=>`${(n/d*100).toFixed(4)}%`;
const pos=(x,y)=>`left:${pct(x,ISO_W)};top:${pct(y,ISO_H)}`;
export function angledMarkup(position,{board='wood-wood',set='deco',flip=false,selected=null,dest=[],last=null,check=null,queued=null,coords=true,interactive=false,animate=true,id='',annotations=false,reviewBadge=null}={}){
  board=safeBoard(board);set=safeSet(set);
  const tiles=[],pieces=[],labels=[];
  for(let i=0;i<64;i++){
    const col=i%8,row=Math.floor(i/8),sq='abcdefgh'[flip?7-col:col]+(flip?row+1:8-row);
    const pc=position.get(sq),p=isoCenter(sq,flip,board),active=interactive&&selected===sq;
    const prev=last&&(last.from===sq||last.to===sq),pre=queued?.has(sq);
    const target=dest.includes(sq);
    const label=sq+(pc?' '+(pc.color==='w'?'white ':'black ')+({k:'king',q:'queen',r:'rook',b:'bishop',n:'knight',p:'pawn'}[pc.type]||'piece'):'');
    tiles.push(`<button type="button" class="iso-square ${active?'iso-selected':''} ${prev?'iso-last':''} ${pre?'iso-premove':''} ${check===sq?'iso-check':''} ${target&&pc?'iso-capture':''}" data-square="${sq}" aria-label="${label}" style="${pos(p.x,p.y)}" ${interactive?'':'disabled'}>${target?'<span class="iso-dot"></span>':''}</button>`);
    if(coords&&col===0)labels.push(`<span class="iso-coord" style="${pos(p.x-38,p.y-10)}">${sq[1]}</span>`);
    if(coords&&row===7)labels.push(`<span class="iso-coord" style="${pos(p.x+38,p.y+19)}">${sq[0]}</span>`);
    if(pc&&Object.hasOwn(typeIndex,pc.type)){
      const index=typeIndex[pc.type]+(pc.color==='b'?6:0),size=typeSize[pc.type];
      const style=`${pos(p.x,p.y)};--sprite-size:${pct(size,ISO_W)};--sheet-y:${pct(index,11)};z-index:${active?90:3+row+col}`;
      pieces.push(`<button type="button" class="iso-piece-control ${active?'iso-held':''} ${active&&animate?'iso-spinning':''}" style="${style}" data-square="${sq}" aria-label="${label}" ${interactive?'':'disabled'}><span class="iso-shadow"></span><span class="piece iso-sprite ${pc.color}" data-piece="${sq}" draggable="false" aria-hidden="true"></span></button>`);
    }
  }
  return `<div ${id?'id="'+id+'"':''} class="iso-board" data-iso-board="${board}" style="--iso-atlas:url('/angled/${set}.webp');--iso-ratio:${ISO_W}/${ISO_H};--iso-art-top:${pct(ISO_TOP,ISO_H)};--iso-art-height:${pct(560,ISO_H)};--iso-tile-height:${pct(64,ISO_H)}" role="group" aria-label="Angled chessboard"><img class="iso-art" src="/angled/${board}.webp" alt="" draggable="false">${tiles.join('')}${labels.join('')}${pieces.join('')}${reviewBadge&&/^[a-h][1-8]$/.test(reviewBadge.square)?`<span class="iso-review-marker" style="${pos(isoCenter(reviewBadge.square,flip,board).x+26,isoCenter(reviewBadge.square,flip,board).y-42)}">${reviewBadge.markup}</span>`:''}${annotations?`<svg id="board-annotations" class="board-annotations iso-annotations" viewBox="0 0 ${ISO_W} ${ISO_H}" preserveAspectRatio="none" aria-hidden="true"></svg>`:''}</div>`;
}
