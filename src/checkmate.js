import {isoCenter,ISO_W,ISO_H} from './angled-board.js';

const crown='<path d="M5 28 2 10l10 7 8-13 8 13 10-7-3 18Z"/><rect x="6" y="30" width="28" height="4" rx="2"/>';
const fallenKing='<g transform="rotate(60 20 20)"><path d="M18 1h4v4h4v4h-4v4h-4V9h-4V5h4Z"/><path d="M20 16C11 7 1 15 7 23l4 6h18l4-6c6-8-4-16-13-7Z"/><rect x="8" y="31" width="24" height="6" rx="2"/></g>';

export function mateMarkers(position,flipped,angled){
  const kings=position.board().flat().filter(p=>p?.type==='k');
  if(kings.length!==2)return [];
  const markers=kings.map(({square,color})=>{
    const {col,row,x,y}=isoCenter(square,flipped,angled);
    return {square,winner:color!==position.turn(),
      x:angled?100*x/ISO_W:(col+.5)*12.5,
      y:angled?100*y/ISO_H:(row+.5)*12.5};
  });
  // Keep both labels inside the board, including mates on the same edge.
  const [upper,lower]=markers.sort((a,b)=>a.y-b.y);
  upper.below=upper.y<13;
  const close=Math.abs(upper.x-lower.x)<25&&lower.y-upper.y<25;
  lower.below=lower.y<13||(close&&lower.y<=87);
  return markers;
}

export function mateMarkup(position,flipped,angled,playing){
  const markers=mateMarkers(position,flipped,angled);
  const badges=markers.map(({square,winner,x,y,below})=>{
    const label=winner?'Winner':'Checkmate';
    const side=x>86?'right':x<14?'left':'center';
    return `<div class="mate-mark ${winner?'victor':'defeated'} ${side} ${below?'below':''}" data-king="${square}" style="left:${x}%;top:${y}%">
      <span class="mate-seal"><svg viewBox="0 0 40 40" fill="currentColor" aria-hidden="true">${winner?crown:fallenKing}</svg></span>
      <span class="mate-label">${label}</span>
    </div>`;
  }).join('');
  return `<div class="mate-stage ${playing?'playing':''} ${angled?'angled':''}" role="img" aria-label="Checkmate. ${position.turn()==='w'?'Black':'White'} wins.">${badges}</div>`;
}
